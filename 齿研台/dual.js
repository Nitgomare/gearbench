// 二级传动，索引 1、2、3 为三根轴。齿数依动力路径为 z1 到 z4。
const Dual=(()=>{
 const beta0=Math.acos(.98)*180/Math.PI;
 const is=m=>m==='bevel'||m==='parallel';
 const names={bevel:'锥齿—斜齿二级',parallel:'展开式二级'};
 const common={sp1:'输入轴套筒',sp2:'中间轴套筒',sp3:'输出轴套筒',s1:'输入轴',s2:'中间轴',s3:'输出轴',b1:'输入轴承组',b2:'中间轴承组',b3:'输出轴承组',k1:'输入平键组',k2:'中间平键组',k3:'输出平键',lid:'上箱盖',base:'下箱体',cap:'端盖与支座',bolts:'紧固件组'};
 const bevel={...common,motor:'电动机',coupling:'联轴器',g1:'小锥齿轮',g2:'大锥齿轮',g3:'小斜齿轮',g4:'大斜齿轮',aux:'润滑与密封件'};
 const parallel={...common,motor:'电动机',coupling:'联轴器',g1:'高速小齿轮',g2:'高速大齿轮',g3:'低速小齿轮',g4:'低速大齿轮'};
 function catalog(mode){
  const right=mode==='bevel',parts=right?bevel:parallel;
  const groups=[['动力输入',['motor','coupling']],['高速级',['g1','g2']],['低速级',['g3','g4']],['输入轴系',['s1','k1','sp1','b1']],['中间轴系',['s2','k2','sp2','b2']],['输出轴系',['s3','k3','sp3','b3']],['箱体及附件',['base','lid','cap','bolts',...(right?['aux']:[])]]];
  return {parts,groups,ids:groups.flatMap(g=>g[1])};
 }
 const D=typeof module!=="undefined"?require("./design.js"):Design;
 const P=typeof module!=="undefined"?require("./plan.js"):Plan,ao=P.axisOptions(3);
 const ranges={...D.ranges,...ao.ranges,width1:[16,70],width2:[20,85],beta1:[0,30],second:[-120,120],power:[.5,15],rpm:[100,3600],goal:[20,1500],tol:[0,20],z1:[18,36],z2:[40,84],z3:[18,36],z4:[45,100],beta:[0,30],factor:[1,3],tau:[10,100],bend:[40,400]};
 const choices={...D.choices,...ao.choices,secondKey:P.lengths,midKey:[14,16,18,20,22,24,D.midSeat.width],m1:[2.5,3,3.5,4],m2:[2.5,3,3.5,4],hand:[1,-1]};
 function initial(mode){
  const right=mode==='bevel';
  return {...D.defaults(mode),...P.axes(mode),beta1:right?0:14,second:right?-13:35,secondKey:36,width1:right?30:34,width2:right?60:42,splitRatio:right?2.5:3,midKey:14,mode,power:3,rpm:1440,goal:right?148:120,tol:2,z1:right?26:20,z2:right?65:60,z3:20,z4:right?78:80,
   m1:3,m2:3,beta:right?11.48:14,hand:1,factor:1.3,tau:35,bend:150,installed:catalog(mode).ids.slice()};
 }
 function validate(s){
    const old=s.journal1===undefined;
    if(old&&Array.isArray(s.installed)&&new Set(s.installed).size!==s.installed.length)throw Error('工位重复');
    s={...initial(s.mode),...D.upgrade(s)};
    if(old&&Array.isArray(s.installed))s.installed=catalog(s.mode).ids.filter(id=>s.installed.includes(id)||id.startsWith('sp')&&s.installed.includes('s'+id[2])).concat(s.installed.filter(id=>!catalog(s.mode).ids.includes(id)));
    if(![s.teethA,s.teethB].every(Number.isInteger))throw Error("链轮齿数应为整数");
  if(!is(s.mode)||!Array.isArray(s.installed)||new Set(s.installed).size!==s.installed.length||s.installed.some(k=>!catalog(s.mode).ids.includes(k)))throw Error('工位与机型不符');
  for(const [key,[lo,hi]] of Object.entries(ranges)){
    if((s.taskType==='带式输送机'&&['goal','demand'].includes(key))||key==='hours'&&s.dutyMode==='按班制折算')continue;
    const v=s[key];
    if(!Number.isFinite(v)||v<lo||v>hi||key.startsWith('z')&&!Number.isInteger(v))throw Error(key+' 超出范围');
  }
  for(const [k,arr] of Object.entries(choices))if(!arr.includes(s[k]))throw Error('参数选项无效');
  return Object.fromEntries(Object.keys(initial(s.mode)).map(k=>[k,s[k]]));
 }
 function compute(s){
  const right=s.mode==='bevel',cat=catalog(s.mode),{z1,z2,z3,z4,m1,m2}=s;
  const i1=z2/z1,i2=z4/z3,ratio=i1*i2,flow=D.flow(s,[i1,i2]),T=flow.axes[1].t,n=flow.axes[3].rpm,err=100*(n/s.goal-1);
  const original=right&&z1===26&&z2===65&&m1===3&&m2===3&&z3===20&&z4===78&&s.beta===11.48&&s.hand===1;
  const beta=(original||right&&s.beta===11.48?beta0:s.beta)*Math.PI/180;
  const cos=Math.cos(beta),alpha=Math.PI/9,delta=Math.atan(1/i1);
  const highBeta=right?0:s.beta1*Math.PI/180,ch=Math.cos(highBeta);
  const a1=m1*(z1+z2)/(2*ch),nominal=m2*(z3+z4)/(2*cos),a=right?150:nominal;
  const R=m1*Math.hypot(z1,z2)/2,w1=s.width1,w2=s.width2;
  const axes=[null];
  const gears=[null];
  for(let j=1;j<=3;j++)axes.push(P.axle(s,j,flow.axes[j]));
  const ft1=2000*T*ch/(m1*z1*(right?1-w1/(2*R):1)),ft2=2000*axes[2].t*cos/(m2*z3);
  for(let j=1;j<=4;j++){
    const high=j<3,cone=high&&right,shaft=[1,2,2,3][j-1],z=s['z'+j],m=high?m1:m2,w=high?w1:w2;
    const r=m*z/2/(high?ch:cos),ft=high?ft1:ft2,angle=j===1?delta:Math.PI/2-delta;
    const fa=cone?ft*Math.tan(alpha)*Math.sin(angle):ft*Math.tan(high?highBeta:beta);
    const fr=cone?ft*Math.tan(alpha)*Math.cos(angle):ft*Math.tan(alpha)/(high?ch:cos);
    const zv=cone?z/Math.cos(angle):z/(high?ch:cos)**3;
    const mean=cone?m*(1-w1/(2*R)):m;
    const lewis=ft*s.factor/(w*mean*Math.PI*(.154-.912/zv));
    gears.push({j,z,m,w,r,root:r-1.25*m,seat:axes[shaft].seat,shaft,ft,fr,fa,lewis,cone,helix:(j===1||j===4?-1:1)*s.hand*(high?highBeta:beta)});
  }
  const issues=[],has=id=>s.installed.includes(id);
  function issue(id,title,msg,level='stop',patch){issues.push({id,title,msg,level,patch})}
  for(const id of cat.ids)if(!has(id)){
    const optional=['base','lid','cap','bolts','aux'].includes(id);
    issue(id,cat.parts[id]+'未安装',optional?'开式演示允许缺少该组件。':'恢复该组件后检查传动链。',optional?'note':'stop',{install:id});
  }
  if(right&&w1>R/3)issue('g1','锥齿轮过宽','本例齿宽控制在锥距的三分之一以内。','warn');
  if(!right&&(!s.beta1||!s.beta))issue('g1','直齿对照','主案例两级都应采用斜齿。','warn');
  if(right&&Math.abs(nominal-150)>.01)issue('g4','末级轴距不合','原座孔相距 150 mm，当前齿轮需要 '+Engine.fmt(nominal,3)+' mm。可按轴距反算螺旋角。');
  if(right&&s.beta===0)issue('g3','螺旋角为零','此时为直齿对照，恢复斜齿请采用非零螺旋角。','warn');
  if(right&&gears[4].r+m2>124.5)issue('g4','大轮超出参考包络','请将大轮齿顶半径控制在 124.5 mm 内。');
  if(right&&gears[4].r+m2>150-24)issue('g4','大轮接近中间轴','减小从动轮尺寸。');
  if(!right&&(gears[2].r+m1+22>a||gears[4].r+m2+15>a1+a))issue('g2','齿轮与邻轴空间不足','高速大轮与输出轴的径向空间不足，请减小高速大轮或增大末级中心距。');
  for(let j=1;j<=4;j++){
    const u=gears[j],id='g'+j;
    if(!u.cone&&u.root<u.seat/2+(u.seat>40?7:5))issue(id,cat.parts[id]+'轮缘偏薄','扩大齿根圆，为轴孔与键槽留出余量。');
    if(u.lewis>s.bend)issue(id,cat.parts[id]+'齿根应力偏高','降低载荷或重新选配齿轮。','warn');
  }
  for(let j=1;j<=3;j++)if(axes[j].tau>s.tau)issue('s'+j,cat.parts['s'+j]+'扭转应力偏高','增大轴颈，并同步检查轴承孔径。','warn');
  if(Math.abs(err)>s.tol+1e-7)issue('g4','输出转速超差','目标 '+s.goal+' r/min，试算 '+Engine.fmt(n)+' r/min。','warn');
  const stop=issues.filter(i=>i.level==='stop').length,warn=issues.filter(i=>i.level==='warn').length;
  return D.finish(s,{dual:true,right,original,i1,i2,axes,gears,issues,stop,warn,complete:!issues.length,ratio,n,T,err,a,nominal,a1,R,w1,w2,beta,delta,ft1,ft2},flow,choices);
 }
 function spec(s,c,id){
  if(id.startsWith('sp'))return c.right&&id==='sp1'?'挡油套与轴端挡板':'内圈与轮毂定位';
  const j=Number(id[1]),u=c.gears[j];
  if(/^g\d$/.test(id))return u.z+' 齿 / '+(u.helix?(u.helix>0?'右旋':'左旋')+' '+(j<=2?s.beta1:s.beta)+'°':'m '+u.m);
  if(/^s\d$/.test(id))return '轴颈 Ø'+c.axes[j].d+' mm';
  if(/^b\d$/.test(id))return c.axes[j].b.id+' × 2';
  if(/^k\d$/.test(id))return [c.axes[j].kw,c.axes[j].kh,j===2?(c.right?s.midKey+' / '+s.keyLen2:s.keyLen2+' / '+s.secondKey):c.axes[j].len].join(' × ')+' mm';
  return {motor:s.power+' kW / '+s.rpm+' r/min',coupling:c.input.spec,base:'末级 '+Engine.fmt(c.a)+' mm',lid:'剖分式箱盖',bolts:'箱体连接',cap:'轴承定位',aux:'通气、油标与放油'}[id];
 }
 function candidates(s){
   const inputRPM=D.drive(s).rpm;
  const out=[],right=s.mode==='bevel';
  const high=right?[[s.z1,s.z2]]:[...new Map([[s.z1,s.z2],[20,50],[20,60],[20,64],[18,63],[20,80]].map(p=>[p.join('/'),p])).values()];
  for(const [z1,z2] of high)for(const m2 of choices.m2)for(let z3=18;z3<=36;z3++){
    const min=right?Math.ceil(300*Math.cos(Math.PI/6)/m2-z3):45;
    const max=right?Math.floor(300/m2-z3):100;
    for(let z4=Math.max(min,45);z4<=Math.min(100,max);z4++){
      const beta=right?+((Math.acos(Math.min(1,m2*(z3+z4)/300))*180/Math.PI).toFixed(2)):s.beta;
      const patch={z1,z2,z3,z4,m2,beta};
      const err=Math.abs(inputRPM*z1/z2*z3/z4/s.goal-1)*100;
      if(err>s.tol+1e-7||right&&beta===0)continue;
      const c=compute({...s,...patch,installed:catalog(s.mode).ids});
      if(c.stop)continue;
      out.push({patch,n:c.n,a:c.a,err,score:Math.abs(z2/z1-s.splitRatio)*3+err*10+Math.abs(s.m2-m2)+Math.abs(beta-s.beta)*.03+c.warn*3});
    }
  }
  return out.sort((a,b)=>a.score-b.score).slice(0,10);
 }
 return {is,names,catalog,initial,validate,compute,candidates,ranges,choices,spec};
})();
if(typeof module!=='undefined')module.exports=Dual;
