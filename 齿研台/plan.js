// 课程设计共用参数与选型。尺寸 mm，动载荷 kN。王军等第十四章表 14-1、圆锥滚子表。
const Plan=(()=>{
 const bearings=[];
 const rows=[
 [20,47,14,12.8,52,15,15.8,47,15.25,28.2,.35,1.7,52,16.25,33,.3,2],
 [25,52,15,14,62,17,22.2,52,16.25,32.2,.37,1.6,62,18.25,46.8,.3,2],
 [30,62,16,19.5,72,19,27,62,17.25,43.2,.37,1.6,72,20.75,59,.31,1.9],
 [35,72,17,25.5,80,21,33.4,72,18.25,54.2,.37,1.6,80,22.75,75.2,.31,1.9],
 [40,80,18,29.5,90,23,40.8,80,19.75,63,.37,1.6,90,25.25,90.8,.35,1.7],
 [45,85,19,31.5,100,25,52.8,85,20.75,67.8,.4,1.5,100,27.25,108,.35,1.7],
 [50,90,20,35,110,27,61.8,90,21.75,73.2,.42,1.4,110,29.25,130,.35,1.7],
 [55,100,21,43.2,120,29,71.5,100,22.75,90.8,.4,1.5,120,31.5,152,.35,1.7],
 [60,110,22,47.8,130,31,81.8,110,23.75,102,.4,1.5,130,33.5,170,.35,1.7]];
 for(const [d,...row] of rows)for(const [series,i] of [[62,0],[63,3],[302,6],[303,11]]){
   const [D,B,C,e,Y]=row.slice(i);
   bearings.push({series,id:String(series*100+d/5),d,D,B,C,e,Y,roller:series>100});
 }
 // 表 14-1，60 系列深沟球。放在原系列之后，保持原有自动匹配顺序。
 for(const [code,D,B,C] of [[4,42,12,9.38],[5,47,12,10],[6,55,13,13.2],[7,62,14,16.2],[8,68,15,17],[9,75,16,21],[10,80,16,22],[11,90,18,30.2],[12,95,18,31.5]]){
   bearings.push({series:60,id:String(6000+code),d:code*5,D,B,C,roller:false});
 }
 // 原总装的非整五轴颈。C 和系数只作同系列插值试算。
 bearings.push({id:'302/32',series:302,d:32,D:65,B:18.25,C:42,e:.37,Y:1.6,roller:true,approx:true});
 // 教材表 10-1 的硬度范围用于查表，不能直接替代疲劳许用应力。
 const hardness={'45 钢调质':'217–255 HBW','40Cr 调质':'241–286 HBW','20CrMnTi 渗碳淬火':'58–62 HRC',
   '45 钢正火':'162–217 HBW','45 钢调质后表面淬火':'40–50 HRC','40Cr 调质后表面淬火':'48–55 HRC'};
 const common={taskType:'已知功率与转速',pull:2000,velocity:1.25,drum:200,years:5,days:300,daily:8,duty:100,
  dutyMode:'指定小时数',loadKind:'一般波动',starts:'平稳起动',direction:'单向',ambient:25,service:'室内清洁',shaftMat:'45 钢调质',
  gearMat:'45 钢调质',keyMat:'45 钢',grade:'8 级',wall:10,flange:16,fastener:'M12',oil:'油浴飞溅',seal:'唇形密封',viscosity:'ISO VG 220',splitRatio:3};
 const ranges={pull:[10,100000],velocity:[.05,12],drum:[50,1200],years:[1,40],days:[1,366],daily:[1,24],duty:[1,100],ambient:[-20,65],wall:[6,35],flange:[8,65],splitRatio:[1,8]};
 const choices={taskType:['已知功率与转速','带式输送机'],dutyMode:['指定小时数','按班制折算'],loadKind:['均匀','一般波动','较大冲击'],starts:['平稳起动','频繁起动'],direction:['单向','正反转'],service:['室内清洁','多尘','潮湿'],shaftMat:['45 钢调质','40Cr 调质'],gearMat:Object.keys(hardness),keyMat:['45 钢','45 钢调质','40Cr 调质'],grade:['6 级','7 级','8 级','9 级'],fastener:['M10','M12','M16','M20'],oil:['油浴飞溅','循环供油'],seal:['唇形密封','迷宫密封'],viscosity:['ISO VG 150','ISO VG 220','ISO VG 320','ISO VG 460']};
 for(const [base,keys] of [['gearMat',['1','2','3','4']],['keyMat',['1','2','3','Low']]]){
   for(const suffix of keys){
     common[base+suffix]='沿用默认';
     choices[base+suffix]=['沿用默认',...choices[base]];
   }
 }
 function material(s,id){
   const j=id[1];
   if(id==='s1'&&s.mode==='worm')return s.wormMat;
   if(/^s[123]$/.test(id))return s.shaftMat;
   if(id[0]==='g'&&s.mode==='worm')return j==='1'?s.wormMat:s.wheelMat;
   if(!/^[gk][1-4]$/.test(id))return '—';
   const base=id[0]==='g'?'gearMat':'keyMat';
   const read=key=>s[key]&&s[key]!=='沿用默认'?s[key]:s[base];
   const first=read(base+j);
   if(id==='k2'&&['bevel','parallel'].includes(s.mode)){
     const low=read('keyMatLow');
     if(first!==low)return '高速侧 '+first+' / 低速侧 '+low;
   }
   return first;
 }
 function task(s){
   if(s.taskType==='带式输送机'){
     s.demand=s.pull*s.velocity/1000;s.goal=60000*s.velocity/(Math.PI*s.drum);
   }
   if(s.dutyMode==='按班制折算')s.hours=s.years*s.days*s.daily*s.duty/100;
   return s;
 }
 // 逐段综合系数。新旧方案均由 common 补齐，校核和求解共享同一组输入。
 Object.assign(common,{fatigueMode:'仅试算',fatigueTarget:1.8,meanShear:.05});
 choices.fatigueMode=['仅试算','参与校核'];
 Object.assign(ranges,{fatigueTarget:[1,5],meanShear:[0,1]});
 for(let j=1;j<=3;j++)for(let i=1;i<=7;i++){
   for(const [k,v] of [['kfB',2.8],['kfT',1.62]]){
     common[k+j+i]=v;ranges[k+j+i]=[1,10];
   }
 }
 const diam=[20,25,30,32,35,40,45,50,55,60],lengths=[16,18,20,22,25,28,32,36,40,45,50,56,63,70,80];
 const dims=d=>d<=17?[5,5]:d<=22?[6,6]:d<=30?[8,7]:d<=38?[10,8]:d<=44?[12,8]:d<=50?[14,9]:d<=58?[16,10]:[18,11];
 function axisOptions(n){
   const choices={},ranges={};
   for(let j=1;j<=n;j++){
    choices['journal'+j]=diam;choices['bearing'+j]=bearings.map(b=>b.id);
    choices['keyLen'+j]=lengths;
    if(j!==1||n===3){ranges['shoulder'+j]=[1,8];ranges['relief'+j]=[.2,2]}
    ranges['seat'+j]=[18,65];ranges['span'+j]=[65,440];ranges['where'+j]=[-120,120];
   }
   return {choices,ranges};
 }
 function axes(mode){
   const tuples=mode==='parallel'?[[20,'6204',25,28,180,-35],[30,'6306',35,28,180,-35],[40,'6208',45,36,180,35]]:
    mode==='worm'?[[30,'30206',24,32,264,0],[45,'30209',52,45,148,0]]:
    [[32,'302/32',26,32,120.26,109.75],[32,'302/32',40,40,170.24,44.5],[45,'30209',60,50,154.76,-20]];
   const extra={};
   tuples.forEach((_,i)=>{
     if(mode!=='worm'||i!==0){extra['shoulder'+(i+1)]=mode==='bevel'&&i===0?4:3;extra['relief'+(i+1)]=.8}
   });
   return Object.assign(extra,Object.fromEntries(tuples.flatMap((row,i)=>row.map((x,k)=>[['journal','bearing','seat','keyLen','span','where'][k]+(i+1),x]))));
 }
 function axle(s,j,flow){
   const d=s['journal'+j],b=bearings.find(v=>v.id===s['bearing'+j]),seat=s['seat'+j],span=s['span'+j],where=s['where'+j];
   return {...flow,d,b,seat,span,where,tau:16000*flow.t*s.factor/(Math.PI*d**3)};
 }
 function match(s,j,d=s['journal'+j]){
   const b=bearings.find(b=>b.id===s['bearing'+j]);
   return (bearings.find(t=>t.series===b.series&&t.d===d)||bearings.find(t=>t.roller===b.roller&&t.d===d)||bearings.find(t=>t.d===d)).id;
 }
 function keySpace(s,c,j){
   if(c.worm)return j===1?46:s.hubWidth-s.relief2;
   const gap=s['relief'+j];
   if(c.right&&j===1)return 40;
   const w=(j===3?s.width2:s.width1)-gap;
   return c.right&&j===2?Math.min(w,25):w;
 }
 function check(s,c,j){
   const a=c.axes[j],b=a.b,name=j===1?'输入':j===2&&c.dual?'中间':'输出';
   const issue=(kind,title,msg,patch,level='stop')=>c.issues.push({id:kind+j,title:name+title,msg,level,patch});
   if(b.d!==a.d)issue('b','轴承与轴颈不匹配','内径 '+b.d+' mm，轴颈 '+a.d+' mm。建议匹配当前轴颈。',{['bearing'+j]:match(s,j)});
   const end=j===1&&(c.right||c.worm),width=c.worm?(j===1?46:s.hubWidth):c.right?[0,40,s.width1,s.width2][j]:j===3?s.width2:s.width1;
   const fit=end?a.seat<a.d:a.seat>a.d;
   if(!fit)issue('s','轴段次序不合理',end?'外伸段应小于轴承安装段。':'本例从轴端装轮，轮座应大于轴颈。',{['seat'+j]:a.d+(end?-5:5)});
   const cap=keySpace(s,c,j),key=c.dual&&j===2&&c.right?s.midKey:s['keyLen'+j];
   if(key<=a.kw||key>cap)issue('k','键长与轮毂不匹配','键长须大于键宽，且不超过 '+Number(cap.toFixed(2))+' mm。');
   if(c.dual&&j===2&&((c.right?s.keyLen2:s.secondKey)>s.width2-s.relief2||(c.right?s.keyLen2:s.secondKey)<=a.kw))issue('k','低速小轮键长不合','检查第二把键的工作长度与低速轮座长度。');
   if(!end&&Math.abs(a.where)+(width+b.B)/2+3>a.span/2)issue('s','轴向空间不足','增大跨距或调整轮位，给轴肩、套筒留出空间。');
   if(c.dual&&j===2&&(Math.abs(s.second)+(s.width2+b.B)/2+3>a.span/2||(c.right?a.where-s.second:s.second-a.where)<(s.width1+s.width2)/2+5))issue('s','两轮或支承间距不足','核对两轮中心位置和宽度，预留中间定位肩。');
   if(c.right&&j===1&&a.where<=a.span/2+b.B/2+s.width1/2)issue('s','悬臂锥齿轮位置不合','小锥齿轮应位于两支承外。');
   if(b.approx||b.roller!==(s.mode!=='parallel'))a.referenceOnly=true;
 }
 function interp(t,x){
   const k=t.findIndex(([v])=>v>=x);
   if(k<=0)return t[k===0?0:t.length-1][1];
   const [a,b]=t[k-1],[d,e]=t[k];return b+(e-b)*(x-a)/(d-a);
 }
 return {common,choices,hardness,material,ranges,axes,axle,axisOptions,task,check,keySpace,match,diam,dims,bearings,lengths,interp};
})();
if(typeof module!=='undefined')module.exports=Plan;
