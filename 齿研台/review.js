// 机械设计第十版表 15-1、式 15-6 至 15-8。长度 mm，力 N，力矩 N m，应力 MPa。
const Review=(()=>{
// 分段按 A 到 B 排列。尺寸表来自设计参数，剖面投影使用各示意模型自己的边界。
function rows(s,c,j){
 const a=c.axes[j],single=!c.dual&&!c.worm,mid=c.dual&&j===2,over=c.dual&&c.right&&j===1;
 const L=single?s.span:a.span,B=a.b.B,x=single?s.offset:a.where,H=(L-B)/2;
 const h=s['shoulder'+j]||3,gap=s['relief'+j]||0,rows=[];
 const add=(name,d,l,text,kind='',key='')=>rows.push({name,d,l,text,kind,key});
 const bearing=side=>add(side+' 端轴承段',a.d,B,'内圈装在轴颈上。外圈装入箱体座孔，由端盖止口或座孔挡肩限位。'+(a.b.roller?'两端相对安装，配合垫片调整游隙。':'需按支承方案留出热伸长余量。'));
 const left='套筒一端抵 A 端轴承内圈，另一端压住轮毂端面。检查套筒与轮毂端面有接触环带。';
 const right='套筒从轮毂端面接到 B 端轴承内圈。让轮毂端面略伸出轮座，防止套筒先顶到轴的台阶。';
 if(j===1)add('输入轴伸',over||c.worm?a.seat:a.d*.8,s.reachIn,'输入件装在轴伸上。外传动载荷的力臂随伸长量同步调整。','reach','reachIn');
 bearing('A');
 if(over){
   add('两支承间轴身',a.d+2*h,L-B,'轴身两端形成挡肩。调整跨距会改变支承反力。','body');
   bearing('B');
   add('挡油套段',a.d,x-L/2-B/2-s.width1/2+gap,'挡油套端面抵住小锥齿轮。改变此段长度会改变悬臂力点，需复核安装距。','over');
   add('悬伸轮座',a.seat,s.width1-gap,'小锥齿轮由内侧挡油套和外侧轴端挡板限位。挡板螺钉拧入轴端。','nose','width1');
 }else{
   const addGap=(side,len,sleeve=true)=>{
     const A=side==='A';
     add(side+(sleeve?' 侧套筒段':' 侧轴身及轴肩'),sleeve?a.d:a.seat+2*h,len,
       c.worm&&j===1?'隔套夹在螺纹段台阶与 '+side+' 端轴承内圈之间。':sleeve?(A?left:right):'靠轮毂的一端形成定位肩，另一端抵轴承内圈。检查圆角与配合件倒角，避免端面悬空。','space');
   };
   if(c.worm&&j===1){
     addGap('A',H+x-s.wormLength/2);
     add('螺纹段',c.d1-2.4*s.m1,s.wormLength,'蜗杆和轴制成一体。两端隔套把轴向力传到相应的轴承内圈。','where1','wormLength');
     addGap('B',H-x-s.wormLength/2);
   }else{
     const k=single?'w':c.worm?'hubWidth':j===3?'width2':'width1';
     const levels=[{x,k,at:single?'offset':'where'+j}];
     if(mid){
       levels.push({x:s.second,k:'width2',at:'second'});
       if(c.right)levels.reverse();
     }
     const first=levels[0],last=levels.at(-1);
     const sleeveA=!!(mid||c.dual&&(j===1||c.right)),sleeveB=mid||!sleeveA;
     addGap('A',H+first.x-s[first.k]/2+(sleeveA?gap:0),sleeveA);
     for(const [i,u] of levels.entries()){
       if(i)add('中部轴环',a.seat+2*h,last.x-first.x-(s.width1+s.width2)/2,
          '轴环两侧分别抵住两个轮毂的内端面。两轮从相反方向装入，外端各用套筒限位。','space');
       const name=mid?(u.k==='width2'?'低速小斜齿轮座':c.right?'大锥齿轮座':'高速大轮座'):c.worm?'蜗轮轮座':'齿轮轮座';
       add(name,a.seat,s[u.k]-gap,'轮毂由 '+(i||!sleeveA?'A 侧'+(mid?'轴环':'轴肩')+'和 B 侧套筒':'A 侧套筒和 B 侧'+(mid?'轴环':'轴肩'))+'限位。平键的两侧面传递转矩。',u.at,u.k);
     }
     addGap('B',H-last.x-s[last.k]/2+(sleeveB?gap:0),sleeveB);
   }
   bearing('B');
 }
 if(j===c.axes.length-1)add('输出轴伸',c.worm?36:c.dual&&c.right?44:a.d*.8,s.reachOut,'轴伸穿过透盖与密封件。外接件还要核对轮毂长度及轴端紧固方式。','reach','reachOut');
 return rows;
}
const stock={'45 钢调质':[355,275,155],'40Cr 调质':[540,355,200]};
function assess(s,c,j){
 const a=c.axes[j],L=a.span||s.span,A=-L/2,B=-A,profile=rows(s,c,j);
 if(profile.some(q=>q.l<=0||q.d<=0))return {error:'轴段长度或直径不足，请先核对轮位和跨距。'};
 const start=A-a.b.B/2-(j===1?s.reachIn:0);
 const end=B+a.b.B/2+(j===c.axes.length-1?s.reachOut:0);
 const gear=c.dual&&j===2?[a.where,s.second]:[a.where??s.offset];
 // 轴伸按端部传扭，齿轮在轮心传扭。中间轴只在两轮之间传递扭矩。
 const path=j===1?[start,...gear]:j===c.axes.length-1?[...gear,end]:gear;
 const lo=Math.min(...path),hi=Math.max(...path);
 const pos=v=>Math.max(0,v);
 function moment(x,side){
   const u=pos(x-A)/L,v=pos(x-B)/L;
   return a.loads.reduce((m,[at,F,fa,r=0])=>{
     const passed=x>at||x===at&&side>0;
     return m+Math.abs(F*((B-at)*u+(at-A)*v-pos(x-at)))+Math.abs(fa*r*(u-v-Number(passed)));
   },0)/1000;
 }
 const inputWorm=c.worm&&j===1,mat=inputWorm?null:stock[s.shaftMat];
 const [sy,bend,shear]=mat||[];
 const reverse=s.direction==='正反转';
 const points=[A,B,lo,hi,...a.loads.map(t=>t[0])];
 let x0=start;
 const list=profile.map(({name,d,l},i)=>{
   const left=x0,right=x0+=l;
   const suffix=String(j)+(i+1),kb=s['kfB'+suffix],kt=s['kfT'+suffix];
   const cuts=[left,...points.filter(x=>x>left&&x<right),right];
   let peak=null,staticMax=0;
   // 逐段检查两端及集中力左右侧，不将齿轮的扭矩延伸到整根轴。
   for(const x of cuts)for(const side of [-1,1]){
     if(x===left&&side<0||x===right&&side>0)continue;
     const M=moment(x,side);
     const T=(x>lo||x===lo&&side>0)&&(x<hi||x===hi&&side<0)?a.t*s.factor:0;
     const b=32000*M/(Math.PI*d**3),t=16000*T/(Math.PI*d**3);
     const eq=Math.hypot(b,Math.sqrt(3)*t);
     const amp=reverse?t:t/2,mean=reverse?0:t/2;
     const use=mat?Math.hypot(kb*b/bend,(kt*amp+s.meanShear*mean)/shear):eq;
     staticMax=Math.max(eq,staticMax);
     if(!peak||use>peak.use)peak={M,T,b,t,eq,use,x,side};
   }
   return {...peak,name,d,left,right,kb,kt,staticMax,staticSF:mat&&staticMax>1e-9?sy/staticMax:null,
     sf:mat&&peak.use>1e-10?1/peak.use:null};
 });
 const critical=list.reduce((k,q,i)=>q.use>list[k].use?i:k,0);
 return {list,critical,mat,reverse,lowest:list[critical].sf};
}
// 标准、零变位、法向压力角 20° 的外啮合圆柱副。
function mesh(s,c,i){
 if(c.worm||c.dual&&c.right&&!i)return null;
 const z=i?[s.z3,s.z4]:[s.z1,s.z2],mn=i?s.m2:s.m1;
 const beta=c.dual?(i?c.beta:s.beta1*Math.PI/180):0;
 const width=c.dual?(i?s.width2:s.width1):s.w;
 const cos=Math.cos(beta),an=Math.PI/9,at=Math.atan(Math.tan(an)/cos);
 const mt=mn/cos,inv=x=>Math.tan(x)-x;
 const wheels=z.map(n=>{
   const r=mt*n/2,rb=r*Math.cos(at),ra=r+mn,aa=Math.acos(rb/ra);
   return {r,rb,ra,tip:2*ra*(Math.PI/(2*n)+inv(at)-inv(aa)),virtual:n/cos**3};
 });
 const a=wheels[0].r+wheels[1].r;
 const ok=c.dual?(!c.right||Math.abs(c.nominal-c.a)<=.01):s.m1===s.m2&&Math.abs(a-c.a)<1e-6;
 if(!ok)return {error:'先匹配模数和安装中心距，再评估啮合。'};
 const transverse=(wheels.reduce((t,w)=>t+Math.sqrt(w.ra**2-w.rb**2),0)-a*Math.sin(at))/(Math.PI*mt*Math.cos(at));
 const overlap=width*Math.abs(Math.sin(beta))/(Math.PI*mn);
 return {transverse,overlap,total:transverse+overlap,tip:Math.min(...wheels.map(w=>w.tip)),
   virtual:Math.min(...wheels.map(w=>w.virtual)),limit:2/Math.sin(an)**2};
}
// 展开式按两对轮的齿宽中面分别对齐。只对轴向区间有交集的圆柱包络作径向比较。
function clearance(s,c){
 const center=[0,s.where2-s.where1,0,s.second-s.where3],name=['','输入轴','中间轴','输出轴'];
 const part=[null];
 for(let j=1;j<=3;j++){
   const a=c.axes[j];
   let x=center[j]-(a.span+a.b.B)/2-(j===1?s.reachIn:0);
   part[j]=rows(s,c,j).map(q=>{
     const l=x,r=x+=q.l,bearing=q.name.endsWith('轴承段');
     return {l,r,radius:(bearing?a.b.D:q.d)/2,bearing,label:name[j]+'的'+q.name};
   });
 }
 const limits=[0,0,c.a1,c.a1+c.a];
 const overlap=(a,b)=>Math.min(a.r,b.r)-Math.max(a.l,b.l)>1e-7;
 for(const j of [1,2])for(const a of part[j])for(const b of part[j+1]){
   if(a.bearing&&b.bearing&&overlap(a,b)&&limits[j+1]-limits[j]<a.radius+b.radius)
     return ['b'+j,'相邻轴承外圈包络重叠',a.label+'与'+b.label+'相交，请核对轴承外径、跨距和中心距。'];
 }
 for(const g of c.gears.slice(1)){
   const pos=g.j<=2?s.where2:s.second,gear={l:pos-g.w/2,r:pos+g.w/2};
   const j=g.j<=2?3:1,dist=Math.abs(limits[g.shaft]-limits[j]);
   const hit=part[j].find(x=>overlap(x,gear)&&g.r+g.m+x.radius>dist+1e-7);
   if(hit)return ['g'+g.j,'齿轮与邻轴空间不足',['','高速小轮','高速大轮','低速小轮','低速大轮'][g.j]+'齿顶包络与'+hit.label+'重叠，请复核轴径、轮位及中心距。'];
 }
}
return {rows,assess,mesh,stock,clearance};
})();
if(typeof module!=='undefined')module.exports=Review;
