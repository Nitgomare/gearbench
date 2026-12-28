// 下置普通圆柱蜗杆。按主教材第 11 章，零变位。啮合、搅油、支承分别扣损。
const Worm=(()=>{
 const D=typeof module!=='undefined'?require('./design'):Design;
 const P=typeof module!=='undefined'?require('./plan'):Plan;
 const parts={sp1:'蜗杆隔套',sp2:'蜗轮定位套筒',motor:'电动机',coupling:'联轴器',s1:'蜗杆轴',g1:'蜗杆螺旋段',k1:'输入轴伸平键',b1:'蜗杆轴承组',s2:'蜗轮轴',g2:'蜗轮',k2:'蜗轮平键',b2:'蜗轮轴承组',base:'下箱体',lid:'上箱盖',cap:'端盖与调整垫片',bolts:'紧固件组',aux:'油标与放油螺塞'};
 const groups=[['动力输入',['motor','coupling']],['下置蜗杆',['s1','g1','k1','sp1','b1']],['蜗轮轴系',['s2','g2','k2','sp2','b2']],['箱体及附件',['lid','base','cap','bolts','aux']]];
 const ids=groups.flatMap(a=>a[1]),names={worm:'下置蜗杆减速器'},opt=P.axisOptions(2);
 const choices={...D.choices,...opt.choices,z1:[1,2,4],m1:[3.15,4,5,6.3,8],q:[8,10,12.5,16],wheelMat:['铸锡青铜','铸铝铁青铜'],wormMat:['45 钢表面淬火','合金钢渗碳淬火']};
 const ranges={...D.ranges,...opt.ranges,goal:[1,600],tol:[0,20],rpm:[100,3600],power:[.5,15],factor:[1,3],z2:[28,80],friction:[.01,.18],etaOil:[85,100],hubWidth:[32,96],width2:[15,85],wormLength:[45,240],heatArea:[.1,12],heatK:[5,60],oilLimit:[45,110],tau:[10,100],contact:[60,600],bend:[15,250]};
 const initial=()=>({...D.defaults('worm'),...P.axes('worm'),mode:'worm',power:1.5,rpm:1440,goal:72,tol:2,demand:1.1,factor:1.2,tau:35,contact:175,bend:55,m1:5,q:10,z1:2,z2:40,friction:.03,etaOil:98,hubWidth:54,width2:40,wormLength:104,heatArea:.65,heatK:16,oilLimit:80,wormMat:choices.wormMat[0],wheelMat:choices.wheelMat[0],installed:[...ids]});
 function validate(raw){
   const s=P.task({...initial(),...raw});
   if(s.mode!=='worm'||!Array.isArray(s.installed)||new Set(s.installed).size!==s.installed.length||s.installed.some(id=>!ids.includes(id)))throw Error('蜗杆工位无效');
   if(s.installed.includes('g1')!==s.installed.includes('s1'))throw Error('蜗杆与轴为一体，请一同装拆');
   for(const [k,[lo,hi]] of Object.entries(ranges)){
     if((s.taskType==='带式输送机'&&['goal','demand'].includes(k))||k==='hours'&&s.dutyMode==='按班制折算')continue;
     if(!Number.isFinite(s[k])||s[k]<lo||s[k]>hi)throw Error(k+' 超出范围');
   }
   for(const [k,v] of Object.entries(choices))if(!v.includes(s[k]))throw Error('无效选项 '+k);
   if(![s.teethA,s.teethB,s.z2].every(Number.isInteger))throw Error('齿数必须为整数');
   return Object.fromEntries(Object.keys(initial()).map(k=>[k,s[k]]));
 }
 function compute(s){
   const {m1:m,z1,z2,q,factor:K}=s,ratio=z2/z1,d1=m*q,d2=m*z2,a=(d1+d2)/2;
   const gamma=Math.atan(z1/q),eta=Math.tan(gamma)/Math.tan(gamma+Math.atan(s.friction)),etaA=eta*s.etaOil;
   const flow=D.flow({...s,etaA},[ratio]),axes=[null,...[1,2].map(j=>P.axle(s,j,flow.axes[j]))];
   const T=axes[1].t,n=axes[2].rpm,err=100*(n/s.goal-1),T2=1000*axes[2].t/(s.etaBearing/100);
   const ft1=2000*T/d1,ft2=2*T2/d2,fr=ft2*Math.tan(Math.PI/9);
   const zv=z2/Math.cos(gamma)**3,Y=P.interp([[28,2.62],[29,2.59],[30,2.57],[35,2.49],[40,2.44],[45,2.39],[50,2.36],[60,2.31],[70,2.27],[80,2.25],[90,2.23],[100,2.21],[200,2.17]],zv);
   const contact=480*Math.sqrt(K*T2/(d1*m*m*z2*z2)),sigma=1.53*K*T2/(d1*d2*m)*Y*(1-gamma*180/Math.PI/140);
   const vs=Math.PI*d1*axes[1].rpm/(60000*Math.cos(gamma));
   const loss=1000*(s.power*flow.input.eta-flow.output),temp=s.ambient+loss/(s.heatK*s.heatArea);
   const gears=[null,{j:1,r:d1/2,ft:ft1,fr,fa:ft2},{j:2,r:d2/2,ft:ft2,fr,fa:ft1}];
   const issues=[],warn=(id,title,msg,patch,level='warn')=>issues.push({id,title,msg,patch,level});
   for(const id of ids)if(id!=='g1'&&!s.installed.includes(id))warn(id,parts[id]+'未安装','恢复后检查装配。',{install:id},['lid','base','cap','bolts','aux'].includes(id)?'note':'stop');
   if(Math.abs(err)>s.tol)warn('g2','转速超差','按目标转速调整头数与齿数。');
   if(contact>s.contact||sigma>s.bend)warn('g2','蜗轮强度不足','增大模数或直径系数，再查许用值。');
   if(temp>s.oilLimit)warn('base','自然散热不足','增加散热面积或考虑强制冷却。');
   if(s.width2>.75*(d1+2*m))warn('g2','蜗轮齿宽偏大','核对包角和齿宽。');
   if(d1-2.4*m<=axes[1].d||s.wormLength+2*Math.abs(s.where1)+axes[1].b.B+10>s.span1||s.hubWidth<s.width2||s.hubWidth+axes[2].b.B+10>s.span2||d2-2.4*m<s.seat2+18)warn('g2','轴系空间不足','复查支承跨距、螺纹长度、轮毂宽度和轮缘。',null,'stop');
   if(s.wheelMat==='铸铝铁青铜'&&vs>4)warn('g2','滑动速度偏高','查胶合条件，复核材料与润滑。');
   for(const j of [1,2])if(axes[j].tau>s.tau)warn('s'+j,'轴扭转超限','增大轴径，再选配轴承。');
   const stages=[{m,w:s.width2,d:d1,ratio,sigma,contact}];
   return D.finish(s,{worm:true,issues,gears,axes,stages,etaA,ratio,T,T2,n,err,a,d1,d2,eta,gamma,vs,zv,Y,loss,temp},flow,choices);
 }
 function candidates(s){
   const out=[];
   for(const z1 of choices.z1)for(let z2=28;z2<=80;z2++){
    const patch={z1,z2},c=compute({...s,...patch,installed:ids});
    if(!c.stop&&Math.abs(c.err)<=s.tol)out.push({patch,n:c.n,score:c.warn*2+Math.abs(c.err)});
   }
   return out.sort((a,b)=>a.score-b.score).slice(0,8);
 }
 function spec(s,c,id){
   if(id.startsWith('sp'))return id==='sp1'?'两端隔套抵住内圈':'隔开轮座与内圈';
   const a=c.axes[+id[1]];
   if(/^s\d/.test(id))return '轴颈 Ø'+a.d+' mm';
   if(/^b\d/.test(id))return a.b.id+' × 2';
   if(/^k\d/.test(id))return [a.kw,a.kh,a.len].join(' × ')+' mm';
   return {motor:s.power+' kW / '+s.rpm+' r/min',coupling:c.input.spec,g1:s.z1+' 头，右旋，m '+s.m1,g2:s.z2+' 齿，Ø'+Number(c.d2.toFixed(2)),base:'中心距 '+Number(c.a.toFixed(2))+' mm',lid:'沿蜗轮轴剖分',cap:'两端调整',aux:'检查油位',bolts:'连接与定位'}[id];
 }
 return {parts,groups,ids,names,choices,ranges,initial,validate,compute,candidates,spec};
})();
if(typeof module!=='undefined')module.exports=Worm;
