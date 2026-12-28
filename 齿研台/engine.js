/* 正常齿制、无变位、外啮合。长度 mm，力 N，功率 kW，转速 r/min。 */
const Engine = (() => {
  const bearings = [
    [6004,20,42,12,9.4],[6204,20,47,14,12.8],[6304,20,52,15,15.9],
    [6005,25,47,12,10.1],[6205,25,52,15,14],[6305,25,62,17,20.6],
    [6006,30,55,13,13.2],[6206,30,62,16,19.5],[6306,30,72,19,26.6],
    [6007,35,62,14,15.9],[6207,35,72,17,25.7],[6307,35,80,21,33.4],
    [6008,40,68,15,16.8],[6208,40,80,18,29.5],[6308,40,90,23,40.7]
  ].map(([id,d,D,B,C])=>({id,d,D,B,C}));
  const keys = [[8,7],[10,8],[12,8],[14,9]];
  const keyIndex = seat=>seat<=30?0:seat<=38?1:seat<=44?2:3;
  const mods=[2,2.5,3,4,5], diam=[20,25,30,35,40], lens=[18,20,22,25,28,32,36,40,45,50];
  const parts={motor:'电动机',coupling:'联轴器',s1:'输入轴',k1:'输入平键',g1:'主动齿轮',b1:'输入轴承组',s2:'输出轴',k2:'输出平键',g2:'从动齿轮',b2:'输出轴承组',base:'下箱体',lid:'上箱盖',cap:'轴承端盖组',bolts:'紧固件组'};
  const ids=Object.keys(parts);
  const groups=[['动力输入',['motor','coupling']],['高速轴系',['s1','g1','k1','b1']],['低速轴系',['s2','g2','k2','b2']],['箱体与附件',['base','lid','cap','bolts']]];
  const names={demo:'一级直齿减速器',task:'定轴距选配',fix:'装配改错',empty:'自由装配'};
  const D=typeof module!=="undefined"?require("./design.js"):Design;
 const ranges={...D.ranges,power:[0.5,15],rpm:[100,3600],goal:[20,3600],tol:[0,20],a:[60,400],z1:[18,50],z2:[18,120],w:[22,60],span:[100,220],offset:[-25,25],hours:[1,400000],factor:[1,3],tau:[10,100],press:[30,200],bend:[40,400]};
  const choices={...D.choices,m1:mods,m2:mods,d1:diam,d2:diam,b1:bearings.map(x=>x.id),b2:bearings.map(x=>x.id),k1:[0,1,2,3],k2:[0,1,2,3],l1:lens,l2:lens,style:['web','solid'],joint:['pin','flange'],fixed:[true,false]};
  function initial(mode='demo'){
    const s={...D.defaults(mode),mode,power:3,rpm:1440,goal:360,tol:2,a:150,fixed:false,m1:3,m2:3,z1:20,z2:80,w:36,d1:20,d2:30,b1:6204,b2:6206,k1:0,k2:1,l1:28,l2:32,style:'web',joint:'pin',span:126,offset:0,hours:12000,factor:1.3,tau:35,press:90,bend:150,installed:ids.slice()};
    if(mode==='task') Object.assign(s,{fixed:true,z2:60,goal:480});
    if(mode==='fix') Object.assign(s,{b2:6205,m2:2.5,k1:1,installed:ids.filter(id=>id!=='k2')});
    if(mode==='empty') s.installed=[];
    return s;
  }
  function validate(s){
    s=D.upgrade(s);
    if(![s.teethA,s.teethB].every(Number.isInteger))throw Error("链轮齿数应为整数");
    if(!s||!Object.hasOwn(names,s.mode)||!Array.isArray(s.installed)||s.installed.some(id=>!ids.includes(id))||new Set(s.installed).size!==s.installed.length)throw Error('方案结构不完整');
    for(const [key,[lo,hi]] of Object.entries(ranges)){
      if((s.taskType==='带式输送机'&&['goal','demand'].includes(key))||key==='hours'&&s.dutyMode==='按班制折算')continue;
      if(!Number.isFinite(s[key])||s[key]<lo||s[key]>hi||(['z1','z2'].includes(key)&&!Number.isInteger(s[key]))) throw Error('参数越界 '+key);
    }
    for(const [key,list] of Object.entries(choices)) if(!list.includes(s[key])) throw Error('未知规格 '+key);
    return Object.fromEntries(Object.keys(initial()).map(k=>[k,s[k]]));
  }
  function compute(s){
    const has=id=>s.installed.includes(id), issues=[];
    function add(id,title,msg,level='stop',patch=null){issues.push({id,title,msg,level,patch})}
    const ratio=s.z2/s.z1, flow=D.flow(s,[ratio]),n=flow.axes[2].rpm,T=flow.axes[1].t;
    const err=100*(n/s.goal-1), nominal=(s.z1*s.m1+s.z2*s.m2)/2, a=s.fixed?s.a:nominal;
    const ft=2000*T/(s.m1*s.z1), fr=ft*Math.tan(Math.PI/9), F=Math.hypot(ft,fr)*s.factor;
    const L=s.span/2+s.offset, R=s.span-L, left=F*R/s.span,right=F*L/s.span;
    const axes=[null];
    for(let j=1;j<=2;j++){
      const z=s['z'+j],m=s['m'+j],d=s['d'+j],seat=d+5,r=z*m/2,root=r-1.25*m;
      const b=bearings.find(b=>b.id===s['b'+j]), [kw,kh]=keys[s['k'+j]],len=s['l'+j],{rpm,t,power}=flow.axes[j];
      const tau=16000*t*s.factor/(Math.PI*d**3);
      const lewis=ft*s.factor/(s.w*m*Math.PI*(0.154-0.912/z));
      axes.push({z,m,d,seat,r,root,b,kw,kh,len,rpm,t,power,tau,lewis});
    }
    const required=['motor','coupling','s1','k1','g1','b1','s2','k2','g2','b2'];
    const missing=required.filter(id=>!has(id));
    for(const id of missing) add(id,parts[id]+'未安装',id[0]==='k'?'轮毂缺少周向连接，无法按键连接传递转矩。':'在零件库中选择该件，装入对应工位。','stop',{install:id});
    if(has('g1')&&has('g2')){
      if(s.m1!==s.m2) add('g2','齿轮模数不同','统一两轮模数，才能得到相同的齿距。','stop',{m2:s.m1});
      else if(Math.abs(a-nominal)>1e-6) add('g2','中心距偏差 '+fmt(a-nominal)+' mm','轴距锁定在 '+a+' mm。这对齿轮需要 '+nominal+' mm，请重选齿数或模数。');
      if(ratio<=1) add('g2','未实现减速','从动轮齿数应多于主动轮。','warn');
      if(Math.abs(err)>s.tol+1e-8) add('motor','输出转速超差','目标 '+s.goal+' r/min，按总传动比试算为 '+fmt(n)+' r/min，允许偏差 ±'+s.tol+'%。','warn');
    }
    for(let j=1;j<=2;j++){
      const {b,d,seat,kw,kh,root,len,tau,lewis}=axes[j], prefix=j===1?'输入':'输出';
      const k=keyIndex(seat),g='g'+j;
      if(has('b'+j)&&has('s'+j)&&b.d!==d) add('b'+j,prefix+'轴承内径不匹配','内圈孔径 '+b.d+' mm，轴颈 '+d+' mm。换用同系列匹配规格。','stop',{['b'+j]:Math.floor(b.id/100)*100+d/5});
      if(has(g)&&root-seat/2<kh/2+2) add(g,prefix+'轮齿根余量不足','为键槽和轮缘留出空间，增大齿数、模数或减小轴径。按键高一半加 2 mm 预警。');
      if(has('k'+j)&&has('s'+j)&&s['k'+j]!==k) add('k'+j,prefix+'平键截面不匹配','轮座直径 '+seat+' mm，参考截面 '+keys[k].join(' × ')+' mm。','stop',{['k'+j]:k});
      if(has('k'+j)&&has(g)&&len>s.w) add('k'+j,prefix+'平键超出轮毂','键长应在轮毂宽度内。','stop',{['l'+j]:lens.filter(x=>x<=s.w).at(-1)});
      if(has('b'+j)&&has(g)&&Math.min(L,R)<(b.B+s.w)/2+8) add('b'+j,prefix+'轴向空间不足','轴肩与轴承空间冲突，请增大支点跨距或减小偏移。','stop',{offset:0,span:Math.max(s.span,126)});
      if(has('s'+j)&&tau>s.tau)add('s'+j,prefix+'轴扭转应力偏高','增大轴颈，或减小载荷。','warn');
      if(has(g)&&lewis>s.bend)add(g,prefix+'轮齿弯曲估算超限','增大齿宽或模数，再检查中心距。','warn');
    }
    if(has('b1')&&has('b2')&&a<(axes[1].b.D+axes[2].b.D)/2+4)add('b1','两组轴承过近','两外圈间预留 4 mm，需增大轴距或换小外径系列。');
    if(has('cap')&&a<(axes[1].b.D+axes[2].b.D)/2+18)add('cap','端盖外缘相交','调整轴距或轴承系列。');
    for(const id of ['base','lid','cap','bolts'])if(!has(id)) add(id,parts[id]+'未安装','允许开式运动演示，完成整机前请补装。','note',{install:id});
    if(s.mode==='task'&&(!s.fixed||s.a!==150||s.goal!==480||s.rpm!==1440||s.tol>2||s.input!=='direct'))
      add('base','偏离任务条件','练习要求轴距 150 mm、输入 1440 r/min、目标 480 r/min，偏差不超过 2%。','warn',{fixed:true,a:150,rpm:1440,goal:480,tol:2,input:'direct'});
    const stop=issues.filter(i=>i.level==='stop').length, warn=issues.filter(i=>i.level==='warn').length;
    return D.finish(s,{axes,ratio,n,T,err,nominal,a,ft,fr,left,right,issues,stop,warn,complete:!issues.length},flow,choices);
  }
  function fmt(n,p=2){return Number(n.toFixed(p)).toLocaleString('zh-CN',{maximumFractionDigits:p})}
  function spec(s,c,id){
    const x=c.axes[Number(id[1])];
    switch(id){
      case 'motor':return s.power+' kW / '+s.rpm+' r/min';
      case 'coupling':return c.input.spec;
      case 'base':return '轴距 '+fmt(c.a)+' mm';
      case 'lid':return '剖分式箱盖';
      case 'cap':return '透盖、闷盖各 2';
      case 'bolts':return '箱体连接螺栓';
    }
    if(id[0]==='k')return [x.kw,x.kh,x.len].join(' × ')+' mm';
    if(id[0]==='s')return 'Ø'+x.d+' / Ø'+x.seat+' mm';
    if(id[0]==='b')return x.b.id+' × 2';
    return 'm '+x.m+' / '+x.z+' 齿';
  }
  function candidates(s){
   const inputRPM=D.drive(s).rpm;
    const list=[];
    const selected={...s,installed:ids};
    for(const m of mods)for(let z1=18;z1<=50;z1++){
      for(let z2=z1+1;z2<=120;z2++){
        const n=inputRPM*z1/z2, err=Math.abs(n/s.goal-1)*100, a=(z1+z2)*m/2;
        if(err>s.tol+1e-8||s.fixed&&Math.abs(a-s.a)>1e-6)continue;
        const c=compute({...selected,m1:m,m2:m,z1,z2});
        if(c.issues.some(i=>i.level==='stop'&&['g1','g2','cap'].includes(i.id)))continue;
        list.push({m,z1,z2,n,err,a,score:err*100+Math.abs(m-s.m1)*3+Math.abs(z1-s.z1)*.1+c.warn*20});
      }
    }
    return list.sort((a,b)=>a.score-b.score).slice(0,8);
  }
  return {initial,compute,validate,candidates,fmt,spec,parts,groups,ids,names,bearings,keys,keyIndex,ranges,choices,mods,diam,lens};
})();
if(typeof module!=='undefined')module.exports=Engine;
