// 各轴的功率取本轴支承损失之后。外传动效率已含滑动损耗。
const Design=(()=>{
 // 原总装中间轴锥齿侧。轮毂覆盖 Z=25.5 至 54.5，轴肩将键长限制在 25 mm。
 const midSeat={start:25.5,end:50.5,get width(){return this.end-this.start}};
 const names={direct:'联轴器',belt:'带传动',chain:'链传动'};
 const defaults=mode=>({input:'direct',joint:'pin',dSmall:90,dLarge:135,slip:1.5,teethA:20,teethB:30,pitch:12.7,spacing:260,
   etaDirect:99,etaBelt:95,etaChain:96,etaA:mode==='bevel'?96:98,etaB:98,etaBearing:99,
   demand:2.5,hours:12000,press:mode==='parallel'?140:90,contact:650,combined:110,shear:65,rating:63,beltCount:2,beltKW:2.2,chainN:1800});
 const ranges={spacing:[200,650],slip:[0,5],teethA:[17,26],teethB:[26,44],dSmall:[75,110],dLarge:[110,180],
   demand:[.1,15],hours:[500,100000],press:[30,200],contact:[200,1500],combined:[40,350],shear:[15,180],rating:[10,1000],beltKW:[.1,15],chainN:[100,20000]};
 for(const k of ['etaDirect','etaBelt','etaChain','etaA','etaB','etaBearing'])ranges[k]=[70,100];
 const choices={input:Object.keys(names),joint:['pin','flange'],pitch:[9.525,12.7],beltCount:[1,2,3]};
 const etaKey=s=>({direct:'etaDirect',belt:'etaBelt',chain:'etaChain'})[s.input];
 function upgrade(s){
   const legacy=s.mode==='bevel'&&s.input===undefined&&s.installed?.length;
   return {...defaults(s.mode),...s,...(legacy&&Array.isArray(s.installed)?{installed:[...new Set(['motor','coupling',...s.installed])]}:{})};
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
   return {...base,d,D,C,wrap,length,links,speed,pull,side:pull*(belt?2:1.2),
    spec:belt?'Ø'+d+' / '+D+' mm，'+s.beltCount+' 根':s.teethA+' / '+s.teethB+' 齿，'+links+' 节',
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
   const [A,B]=right?[[0,0],[-267.38,-147.12],[-90.62,79.62],[-75.88,78.88]][j]:c.dual?[-90,90]:[-s.span/2,s.span/2];
   const L=B-A;
   if(j===1&&c.input.side)loads.push([right?-337.25:A-55,c.input.side*K,0]);
   if(!c.dual)loads.push([s.offset,Math.hypot(c.ft,c.fr)*K,0]);
   else for(const g of c.gears.slice(1))if(g.shaft===j){
     const x=right?[0,-97.5,39,-18.5,-18.5][g.j]:g.j<3?-35:35;
     loads.push([x,Math.hypot(g.ft,g.fr)*K,g.fa*K]);
   }
   let Ra=0,Rb=0,axial=0;
   for(const [x,F,fa] of loads){Ra+=F*Math.abs(B-x)/L;Rb+=F*Math.abs(x-A)/L;axial+=fa}
   const moment=Math.max(...[A,B,...loads.map(q=>q[0])].map(y=>loads.reduce((sum,[x,F])=>
    sum+Math.abs(F*((B-x)/L*Math.max(0,y-A)+(x-A)/L*Math.max(0,y-B)-Math.max(0,y-x))),0)))/1000;
   const equiv=Math.max(Ra,Rb)+1.5*axial,C=right?(j===3?65:42):a.b.C;
   const life=1e6/(60*a.rpm)*(1000*C/equiv)**(right?10/3:3);
   const stress=Math.hypot(32000*moment/(Math.PI*a.d**3),Math.sqrt(3)*a.tau);
   const [kw,kh,len]=!c.dual?[a.kw,a.kh,a.len]:right?[[8,7,32],[12,8,s.midKey],[18,11,50]][j-1]:[[8,7,28],[10,8,28],[14,9,36]][j-1];
   const shear=2000*K*a.t/(a.seat*kw*(len-kw)),pressure=4000*K*a.t/(a.seat*kh*(len-kw));
   const minKey=kw+Math.max(2000*K*a.t/(a.seat*kw*s.shear),4000*K*a.t/(a.seat*kh*s.press));
   Object.assign(a,{minKey,keyLower:Math.ceil(minKey*100-1e-8)/100,keyShort:minKey>len+1e-9,Ra,Rb,axial,C,equiv,moment,stress,life,shear,pressure,kw,kh,len,
    minDia:a.d*Math.max(Math.cbrt(a.tau/s.tau),Math.cbrt(stress/s.combined))});
 }
 function keyAdvice(s,c,j,choices){
   const a=c.axes[j],mid=c.dual&&c.right&&j===2;
   const field=mid?'midKey':c.dual?null:'l'+j;
   const lengths=field?choices[field].filter(v=>v<=(mid?midSeat.width:s.w)):[a.len];
   const max=lengths.at(-1);
   // 直接用强度校核的条件筛选，不把理论下限取整成未提供的规格。
   const fit=lengths.find(v=>v>=a.minKey-1e-9);
   if(fit!=null&&field){
     return {msg:'计算下限 '+a.keyLower+' mm，可选 '+fit+' mm。',patch:{[field]:fit}};
   }
   const limit=Math.floor(100*a.t*(max-a.kw)/(a.minKey-a.kw))/100;
   const where=mid?'锥齿侧轴段最长可装 ':c.dual?'配套键长 ':'当前齿宽下最长可选 ';
   const how=c.dual?'减小该轴转矩，或重新设计轴和轮毂。':s.w<choices[field].at(-1)?'增大齿宽后重选键长，或增大轴径。':'增大轴径或减小传递转矩。';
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
     support(s,c,j);
     const a=c.axes[j],tag=j===1?'输入':j===2&&c.dual?'中间':'输出';
     if(a.stress>s.combined)warn('s'+j,tag+'轴弯扭合成应力超限','检查悬臂载荷、轴径和功率。');
     if(a.life<s.hours)warn('b'+j,tag+'轴承寿命不足','检查支点载荷、动载荷与转速。');
     if(a.keyShort){
       const {msg,patch}=keyAdvice(s,c,j,choices);
       warn('k'+j,tag+'轴平键强度不足',msg,patch);
     }
   }
   c.stages=(c.dual?[1,3]:[1]).map((j,i)=>{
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
   c.warn=c.issues.filter(q=>q.level==='warn').length;c.complete=!c.issues.length;
   return c;
 }
 return {midSeat,defaults,ranges,choices,names,etaKey,upgrade,drive,flow,finish};
})();
if(typeof module!=='undefined')module.exports=Design;
