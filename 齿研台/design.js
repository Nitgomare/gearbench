// 各轴的功率取本轴支承损失之后。外传动效率已含滑动损耗。
const Design=(()=>{
 // 原总装中间轴锥齿侧。轮毂覆盖 Z=25.5 至 54.5，轴肩将键长限制在 25 mm。
 const midSeat={start:25.5,end:50.5,get width(){return this.end-this.start}};
 const names={direct:'联轴器',belt:'带传动',chain:'链传动'};
 const R=typeof module!=="undefined"?require("./review.js"):Review;
 const P=typeof module!=="undefined"?require("./plan.js"):Plan;
 const defaults=mode=>({...P.common,reachIn:mode==='bevel'?100:66,reachOut:mode==='bevel'?114.5:66,input:'direct',joint:'pin',dSmall:90,dLarge:135,slip:1.5,teethA:20,teethB:30,pitch:12.7,spacing:260,
   etaDirect:99,etaBelt:95,etaChain:96,etaA:mode==='bevel'?96:98,etaB:98,etaBearing:99,
   demand:2.5,hours:12000,press:mode==='parallel'?140:90,contact:650,combined:110,shear:65,rating:63,beltCount:2,beltKW:2.2,chainN:1800});
 const ranges={...P.ranges,reachIn:[40,200],reachOut:[40,200],spacing:[200,650],slip:[0,5],teethA:[17,26],teethB:[26,44],dSmall:[75,110],dLarge:[110,180],
   demand:[.1,15],hours:[500,100000],press:[30,200],contact:[200,1500],combined:[40,350],shear:[15,180],rating:[10,1000],beltKW:[.1,15],chainN:[100,20000]};
 for(const k of ['etaDirect','etaBelt','etaChain','etaA','etaB','etaBearing'])ranges[k]=[70,100];
 const choices={...P.choices,input:Object.keys(names),joint:['pin','flange'],pitch:[9.525,12.7,15.875,19.05],beltCount:[1,2,3]};
 const etaKey=s=>({direct:'etaDirect',belt:'etaBelt',chain:'etaChain'})[s.input];
 function upgrade(s){
   const legacy=s.mode==='bevel'&&s.input===undefined&&s.installed?.length;
   return P.task({...defaults(s.mode),...(s.mode==="bevel"?{splitRatio:2.5}:{}),...s,...(legacy&&Array.isArray(s.installed)?{installed:[...new Set(['motor','coupling',...s.installed])]}:{} )});
 }
 // 教材第 9 章表 9-1，单排滚子链。节距、滚子外径、内宽、销轴直径、内板高度均为 mm。
 const chains={
   9.525:['06B',6.35,5.72,3.28,8.26],12.7:['08A',7.92,7.85,3.98,12.07],
   15.875:['10A',10.16,9.4,5.09,15.09],19.05:['12A',11.91,12.57,5.96,18.08]
 };
 function chainSpec(p){
   const [code,roller,inside,pin,height]=chains[p];
   return {code,roller,inside,pin,height,face:inside*(p<=12.7?.93:.95)};
 }
 function drive(s){
   const belt=s.input==='belt',chain=s.input==='chain',direct=!belt&&!chain;
   const ratio=belt?s.dLarge/s.dSmall/(1-s.slip/100):chain?s.teethB/s.teethA:1;
   const eta=s[etaKey(s)]/100,rpm=s.rpm/ratio,torque=9550*s.power/s.rpm;
   const base={belt,chain,direct,ratio,eta,rpm,torque,side:0,name:names[s.input]};
   if(direct)return {...base,spec:s.joint==='pin'?'弹性柱销式':'凸缘式',load:torque*s.factor,limit:s.rating,unit:'N·m'};
   const p=s.pitch,d=belt?s.dSmall:p/Math.sin(Math.PI/s.teethA),D=belt?s.dLarge:p/Math.sin(Math.PI/s.teethB);
   const z=s.teethB-s.teethA,sum=(s.teethA+s.teethB)/2,B=(z/(2*Math.PI))**2;
   const links=2*Math.ceil((2*s.spacing/p+sum+B*p/s.spacing)/2);
   const C=belt?s.spacing:p*((links-sum)+Math.sqrt((links-sum)**2-8*B))/4;
   const angle=Math.asin((D-d)/(2*C)),wrap=180-angle*360/Math.PI;
   const length=belt?2*C*Math.cos(angle)+Math.PI*(D+d)/2+(D-d)*angle:links*p;
   const speed=s.rpm*(belt?Math.PI*d:p*s.teethA)/60000,pull=1000*s.power/speed;
   return {...base,d,D,C,wrap,length,links,speed,pull,stock:chain?chainSpec(p):null,side:pull*(belt?2:1.2),
    spec:belt?'Ø'+d+' / '+D+' mm，'+s.beltCount+' 根':chains[p][0]+'，'+s.teethA+' / '+s.teethB+' 齿，'+links+' 节',
    load:(belt?s.power:pull)*s.factor,limit:belt?s.beltCount*s.beltKW:s.chainN,unit:belt?'kW':'N'};
 }
 function flow(s,ratios){
   const input=drive(s),bear=s.etaBearing/100;
   let power=s.power*input.eta,rpm=input.rpm;
   const axes=[null];
   for(const [i,r] of [1,...ratios].entries()){
     rpm/=r;power*=bear*(i===0?1:i===1?s.etaA/100:s.etaB/100);
     axes.push({rpm,power,t:9550*power/rpm});
   }
   const efficiency=power/s.power,required=s.demand/efficiency;
   const motor=[.55,.75,1.1,1.5,2.2,3,4,5.5,7.5,11,15].find(v=>v>=required-1e-10);
   return {input,efficiency,required,motor,total:s.rpm/rpm,output:power,axes};
 }
 // 在每个候选截面累加集中力的弯矩绝对值，不假定不同方向的力相互抵消。
 function support(s,c,j){
   const a=c.axes[j],right=c.dual&&c.right,K=s.factor,loads=[];
   const L0=a.span||s.span,[A,B]=[-L0/2,L0/2];
   const L=B-A;
   if(j===1&&c.input.side)loads.push([A-(right?69.87:55)-(s.reachIn-(right?100:66)),c.input.side*K,0]);
   if(c.worm){const g=c.gears[j];loads.push([a.where,Math.hypot(g.ft,g.fr)*K,g.fa*K,g.r])}
   else if(!c.dual)loads.push([s.offset,Math.hypot(c.ft,c.fr)*K,0]);
   else for(const g of c.gears.slice(1))if(g.shaft===j){
     const x=g.j===3?s.second:a.where;
     loads.push([x,Math.hypot(g.ft,g.fr)*K,g.fa*K,g.r*(g.cone?1-g.w/(2*c.R):1)]);
   }
   let Ra=0,Rb=0,axial=0,couple=0;
   for(const [x,F,fa,r=0] of loads){
     Ra+=F*Math.abs(B-x)/L+fa*r/L;Rb+=F*Math.abs(x-A)/L+fa*r/L;
     axial+=fa;couple+=fa*r;
   }
   // 同一中间轴上，两斜齿轮同旋向、转矩相反。锥齿级与蜗杆按轴向力上界。
   if(c.dual&&!right&&j===2)axial=Math.abs(loads[0][2]-loads[1][2]);
   const moment0=Math.max(...[A,B,...loads.map(q=>q[0])].map(y=>loads.reduce((sum,[x,F])=>
    sum+Math.abs(F*((B-x)/L*Math.max(0,y-A)+(x-A)/L*Math.max(0,y-B)-Math.max(0,y-x))),0)))/1000;
   const moment=moment0+couple/1000;
   const C=a.b.C,roller=a.b.roller;
   // 正装圆锥滚子。两个受力方向取较不利值，并保留分端寿命。
   const pair=sign=>{
     const y=a.b.Y||0,da=y?Ra/(2*y):0,db=y?Rb/(2*y):0;
     const Pa=Math.max(da,db-sign*axial),Pb=Math.max(db,da+sign*axial);
     return [Ra,Rb].map((R,i)=>{
       const F=i?Pb:Pa;
       const load=roller?(F<=a.b.e*R?R:.4*R+y*F):R+1.5*F;
       return {R,F,load,h:1e6/(60*a.rpm)*(1000*C/load)**(roller?10/3:3)};
     });
   };
   const plus=pair(1),minus=pair(-1),ends=plus.map((t,i)=>t.h<minus[i].h?t:minus[i]);
   const equiv=Math.max(...ends.map(t=>t.load));
   const life=1e6/(60*a.rpm)*(1000*C/equiv)**(roller?10/3:3);
   const stress=Math.hypot(32000*moment/(Math.PI*a.d**3),Math.sqrt(3)*a.tau);
   const [kw,kh]=c.dual||c.worm?P.dims(a.seat):[a.kw,a.kh];
   const len=c.dual&&j===2?Math.min(right?s.midKey:s.keyLen2,right?s.keyLen2:s.secondKey):c.dual||c.worm?s['keyLen'+j]:a.len;
   const work=Math.max(0.01,len-kw);
   const shear=2000*K*a.t/(a.seat*kw*work),pressure=4000*K*a.t/(a.seat*kh*work);
   const minKey=kw+Math.max(2000*K*a.t/(a.seat*kw*s.shear),4000*K*a.t/(a.seat*kh*s.press));
   Object.assign(a,{ends,loads,pre:Math.cbrt(16000*K*a.t/(Math.PI*s.tau)),minKey,keyLower:Math.ceil(minKey*100-1e-8)/100,keyShort:minKey>len+1e-9,Ra,Rb,axial,C,equiv,moment,stress,life,shear,pressure,kw,kh,len,
    minDia:a.d*Math.max(Math.cbrt(a.tau/s.tau),Math.cbrt(stress/s.combined))});
 }
 function keyAdvice(s,c,j,choices){
   const a=c.axes[j],mid=c.dual&&c.right&&j===2;
   const field=mid?'midKey':c.dual||c.worm?'keyLen'+j:'l'+j;
   const cap=c.dual||c.worm?P.keySpace(s,c,j):s.w;
   const lengths=choices[field].filter(v=>v<=cap&&v>a.kw);
   if(!lengths.length)return {msg:'没有能装入且工作长度为正的平键，请加长轮座并核对轴径。',patch:null};
   if(c.dual&&j===2&&lengths.at(-1)>=a.minKey-1e-9&&(mid?s.keyLen2:s.secondKey)<a.minKey-1e-9){
     const next=choices[mid?'keyLen2':'secondKey'].find(v=>v>=a.minKey-1e-9&&v<=s.width2-s.relief2);
     if(next==null)return {msg:'低速侧键长不足，检查低速轮座长度和轴径。',patch:null};
     return {msg:'先试换低速侧 '+next+' mm 键，再核对高速侧。',patch:{[mid?'keyLen2':'secondKey']:next}};
   }
   const max=lengths.at(-1);
   // 直接用强度校核的条件筛选，不把理论下限取整成未提供的规格。
   const fit=lengths.find(v=>v>=a.minKey-1e-9);
   if(fit!=null){
     return {msg:'计算下限 '+a.keyLower+' mm，可选 '+fit+' mm。',patch:{[field]:fit}};
   }
   const limit=Math.floor(100*a.t*(max-a.kw)/(a.minKey-a.kw))/100;
   const where=mid?'锥齿侧轴段最长可装 ':c.dual?'配套键长 ':'当前齿宽下最长可选 ';
   const how=c.dual||c.worm?'减小该轴转矩，或重新设计轴和轮毂。':s.w<choices[field].at(-1)?'增大齿宽后重选键长，或增大轴径。':'增大轴径或减小传递转矩。';
   return {msg:where+max+' mm，强度不足。按当前条件可传递约 '+limit+' N·m。'+how,patch:null};
 }
 function finish(s,c,flow,choices){
   const {input,efficiency,required,motor,output,total}=flow;
   Object.assign(c,{input,efficiency,required,motor,output,total,outputT:c.axes.at(-1).t});
   const warn=(id,title,msg,patch)=>c.issues.push({id,title,msg,level:'warn',patch});
   if(output+1e-8<s.demand)warn('motor','输出功率不足','增加电机功率或提高传动效率。',motor?{power:motor}:null);
   if(input.load>input.limit)warn('coupling',input.name+'容量不足',input.belt?'增加带根数或提高单根修正功率。':input.chain?'核对链条许用拉力与节距。':'提高额定转矩或降低负荷。');
   if(input.belt&&(input.speed<5||input.speed>25||input.wrap<120))warn('coupling','带速或包角超出课堂范围','参考带速 5 至 25 m/s，小轮包角至少 120°。');
   if(input.chain&&input.speed>15)warn('coupling','链速超过课堂限值','参考上限 15 m/s，请降低电机转速或减小节距。');
   for(const q of c.issues)if(q.id==='coupling'&&q.patch?.install)q.title=input.name+'未安装';
   for(let j=1;j<c.axes.length;j++){
     support(s,c,j);if(c.dual||c.worm)P.check(s,c,j);
     const a=c.axes[j],tag=j===1?'输入':j===2&&c.dual?'中间':'输出';
     if(s.fatigueMode==='参与校核'){
       const review=R.assess(s,c,j);
       if(review.error)warn('s'+j,tag+'轴段尺寸无效',review.error);
       else if(review.lowest!==null&&review.lowest<s.fatigueTarget)
         warn('s'+j,tag+'轴疲劳安全系数不足','第 '+(review.critical+1)+' 段 S = '+review.lowest.toFixed(2)+'，要求至少 '+s.fatigueTarget+'。复核段径和应力集中。');
     }
     if(a.stress>s.combined)warn('s'+j,tag+'轴弯扭合成应力超限','检查悬臂载荷、轴径和功率。');
     if(a.life<s.hours){
       const req=a.equiv*Math.pow(60*a.rpm*s.hours/1e6,a.b.roller?.3:1/3)/1000;
       const opt=(c.dual||c.worm)&&P.bearings.find(b=>b.d===a.d&&b.roller===a.b.roller&&b.C>=req&&b.C>a.C);
       warn('b'+j,tag+'轴承寿命不足','所需 C 约 '+req.toFixed(2)+' kN。'+(opt?'试换 '+opt.id+' 后重新验算。':'复查跨距、载荷或加大轴承。'),opt?{['bearing'+j]:opt.id}:null);
     }
     if(a.keyShort){
       const {msg,patch}=keyAdvice(s,c,j,choices);
       warn('k'+j,tag+'轴平键强度不足',msg,patch);
     }
   }
   if(!c.worm)c.stages=(c.dual?[1,3]:[1]).map((j,i)=>{
     const g=c.dual?c.gears:c.axes,u=g[j],v=g[j+1],m=s['m'+(i+1)],w=u.w||s.w;
     const d=2*u.r*(u.cone?1-w/(2*c.R):1),ratio=v.z/u.z;
     const sigma=Math.max(u.lewis,v.lewis),Ft=u.ft||c.ft;
     // 钢对钢节点评估，等效直齿线接触。
     const contact=189.8*Math.sqrt(2*s.factor*Ft*(1+1/ratio)/(w*d*Math.sin(Math.PI/9)*Math.cos(Math.PI/9)));
     const min=m*Math.max(Math.sqrt(sigma/s.bend),contact/s.contact);
     const modules=c.dual?[2.5,3,3.5,4]:[2,2.5,3,4,5];
     if(contact>s.contact)warn('g'+j,(c.dual?(i?'低速级':'高速级'):'齿轮副')+'接触应力偏高','增大模数、齿宽或调整载荷。');
     return {ratio,m,w,d,sigma,contact,min,suggest:modules.find(x=>x>=min-1e-9),speed:Math.PI*d*c.axes[i+1].rpm/60000};
   });
   if(c.dual&&!c.right){
     const conflict=R.clearance(s,c);
     if(conflict){
       const [id,title,msg]=conflict;
       c.issues.push({id,title,msg,level:'stop'});
     }
   }
   c.stages.forEach((stage,i)=>{
     stage.mesh=R.mesh(s,c,i);
     const m=stage.mesh;
     if(!m||m.error)return;
     if(m.total<1||m.tip<=0||m.virtual<m.limit)warn(i?'g3':'g1','圆柱齿轮啮合条件不足','请检查重合度、齿顶厚度和根切风险。');
   });
   c.stop=c.issues.filter(q=>q.level==="stop").length;c.warn=c.issues.filter(q=>q.level==='warn').length;c.complete=!c.issues.length;
   return c;
 }
 return {midSeat,chainSpec,defaults,ranges,choices,names,etaKey,upgrade,drive,flow,finish};
})();
if(typeof module!=='undefined')module.exports=Design;
