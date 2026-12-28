// 典型轴系示意。局部 Z 沿轴线，A 在负端，B 在正端。
const Training=(()=>{
 const T=THREE,pi=Math.PI,turn=2*pi;
 function bearing(o,g,b,j,side,taper=false){
   const {group,spin,mesh,ring}=o,ri=b.d/2,ro=b.D/2,w=b.B,h=ro-ri,pitch=(ro+ri)/2;
   const inner=spin(group(g),j),cage=spin(group(g),j,.38);
   if(!taper){
     // 滚道凹槽在球的两侧留肩。保持架两边环用窗间梁相连。
     for(const k of [-1,1]){
       const edge=k<0?ri:ro,points=[new T.Vector2(edge,-w/2)];
       for(let i=0;i<=24;i++){
         const z=w*(i/24-.5),v=Math.max(.2*h,Math.sqrt(Math.max(0,(h*.264)**2-z*z)));
         points.push(new T.Vector2(pitch+k*v,z));
       }
       points.push(new T.Vector2(edge,w/2),points[0]);
       mesh(k<0?inner:g,new T.LatheGeometry(points,56),k<0?'polish':'steel').rotation.x=pi/2;
       ring(cage,'amber',pitch-.65,pitch+.65,1,k*(h*.265+.65));
     }
     for(let i=0;i<10;i++){
       const t=i*turn/10;
       mesh(cage,new T.SphereGeometry(h*.26,16,12),'polish',pitch*Math.cos(t),pitch*Math.sin(t));
       const u=t+pi/10;o.cyl(cage,'amber',.75,h*.53,0,pitch*Math.cos(u),pitch*Math.sin(u),10);
     }
   }else{
     // 面对面，内圈大挡边朝轴肩。滚子大端在箱内侧。
     const rim=(p,list,col)=>{const pts=list.concat([list[0]]).map(([r,z])=>new T.Vector2(r,z*w*side));mesh(p,new T.LatheGeometry(pts,60),col).rotation.x=pi/2};
     rim(inner,[[ri,-.5],[ri+.48*h,-.5],[ri+.48*h,-.37],[ri+.32*h,-.37],[ri+.21*h,.36],[ri+.28*h,.36],[ri+.28*h,.44],[ri,.44]],'polish');
     rim(g,[[ro,-.4],[ro-.16*h,-.4],[ro-.39*h,.5],[ro,.5]],'steel');
     for(let i=0;i<14;i++){
       const p=group(cage);p.rotation.z=i*turn/14;
       const roller=mesh(p,new T.CylinderGeometry(h*.182,h*.24,w*.67,16),'polish',0,pitch,-side*w*.01);
       roller.rotation.x=side*(pi/2+Math.atan(.16*h/w));
     }
     ring(cage,'amber',pitch+h*.04,pitch+h*.09,.7,-side*w*.365);
     ring(cage,'amber',pitch-h*.12,pitch-h*.07,.7,side*w*.345);
   }
 }
 function keySeat(o,p,k,d,w,l,z){
   const {b,h,t1}=KeySeats.dimensions(d);
   KeySeats.shaft(d,w,l).forEach((geo,i)=>o.mesh(p,geo,i?'dark':'polish',0,0,z));
   o.mesh(k,KeySeats.key(b,h,l),'key',0,d/2-t1+h/2,z);
 }
 function shaft(o,j,x,levels,b,H,worm=false){
   const {part,group,split,spin,cyl,ring}=o,output=j===(worm?2:3);
   function base(id){
     const p=part(id+j,worm?0:x,worm?x:0);
     if(worm&&output)p.rotation.y=pi/2;
     return p;
   }
   const sh=spin(group(base('s')),j),keys=spin(split(group(base('k')),0,65,0),j);
   const sleeves=base('sp'),balls=base('b'),d=b.d;
   const solid=(dia,l,r)=>{if(r>l)cyl(sh,'steel',dia/2,r-l,(l+r)/2)};
   const shoulder=(a,b)=>solid(d+6,a,b);
   for(const side of [-1,1]){
     const g=split(group(balls,0,0,side*H),0,0,side*107);
     bearing(o,g,b,j,side,worm);
     const out=H+b.B/2,inn=H-b.B/2;
     if(side===(j===1?-1:output?1:0)){
       const ext=worm?(output?36:24):d*.8;
       solid(ext+2,Math.min(side*out,side*(H+29)),Math.max(side*out,side*(H+29)));
       const extKey=group(keys,0,0,side*(H+51));
       const {b:kw,h,t1}=KeySeats.dimensions(ext),l=output?36:32;
       KeySeats.shaft(ext,47,l).forEach((geo,i)=>o.mesh(sh,geo,i?'dark':'polish',0,0,side*(H+51)));
       o.mesh(extKey,KeySeats.key(kw,h,l),'key',0,ext/2-t1+h/2,0);
     }
     const level=levels.find(v=>v.side===side);
     const end=level?Math.abs(level.z)+level.w/2:worm&&j===1?52:null;
     if(end!==null){
       const gap=inn-end;
       solid(d,Math.min(side*(end-(level?.8:0)),side*out),Math.max(side*(end-(level?.8:0)),side*out));
       const sleeve=spin(group(split(group(sleeves),0,0,side*72)),j);
       const size=level?level.d:d+2;
       ring(sleeve,'amber',d/2+.06,size/2+2,gap-4,side*(end+(gap-4)/2));
       ring(sleeve,'amber',d/2+.06,d/2+Math.min(3.5,(b.D-d)*.125),4,side*(inn-2));
     }else{
       solid(d,Math.min(side*inn,side*out),Math.max(side*inn,side*out));
       const u=levels[0],edge=u.z+side*u.w/2;
       solid(u.d+6,Math.min(edge,edge+side*7),Math.max(edge,edge+side*7));
       shoulder(Math.min(side*inn,edge+side*7),Math.max(side*inn,edge+side*7));
     }
   }
   for(const u of levels)keySeat(o,sh,keys,u.d,u.w-.8,u.l,u.z-.4*u.side);
   if(levels.length===2)solid(levels[0].d+6,levels[0].z+levels[0].w/2,levels[1].z-levels[1].w/2);
 }
 function parallel(s,c,o){
   for(let j=1;j<=3;j++){
     const x=[0,0,c.a1,c.a1+c.a][j],a=c.axes[j],levels=[];
     for(const i of (j===2?[2,3]:j===1?[1]:[4])){
       const u=c.gears[i],side=i<3?-1:1,z=side*35,w=i<3?34:42;
       const phi=i%2?0:pi-pi/u.z;
       const g=o.split(o.part('g'+i,x,0,z),0,0,side*58),p=o.group(o.spin(o.group(g),j));
       p.rotation.z=phi;
       o.gear(p,{...u,w,keyAngle:-phi},i%2?1:2);
       levels.push({z,w,side,d:a.seat,l:side<0?28:36});
     }
     shaft(o,j,x,levels,a.b,90);
   }
 }
 // 螺旋面和蜗轮包络共用导程和相位，型面在局部 Z 方向逐截面封闭。
 const surfaces=new Map();
 function meshGrid(rows,cols,point,closeBore=false){
   const pos=[],idx=[];
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
     pos.push(...point(i,j));
     if(j){const a=j*cols+i,b=j*cols+(i+1)%cols;idx.push(a-cols,b-cols,b,b,a,a-cols)}
   }
   if(closeBore)for(let i=0;i<cols;i++){
     const a=i,b=(i+1)%cols,k=(rows-1)*cols;idx.push(a,b,k+b,a,k+b,k+a);
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();return geo;
 }
 function screw(teeth){
   const N=64,M=144,pitch=5*pi,k=teeth*2.5;
   return meshGrid(M+3,N,(i,j)=>{
     const z=104*Math.max(0,Math.min(1,(j-1)/M))-52,t=i*turn/N+pi/2+z/k;
     const p=Math.abs(((i*teeth/N+.5)%1)-.5)*pitch;
     const r=j===0||j===M+2?.001:25+Math.max(-6,Math.min(5,(pitch/4-p)/Math.tan(pi/9)));
     return [r*Math.cos(t),r*Math.sin(t),z];
   });
 }
 function wheel(teeth,z2){
   // 蜗轮转过 u 时，右旋蜗杆转过 u·z2/z1。取扫掠刀具外侧可保留的半径。
   const N=40,M=24,R=z2*2.5,A=R+25,pitch=5*pi,k=teeth*2.5;
   const sample=[];
   for(let i=-60;i<=60;i++){const u=i*.58/60;sample.push([u,Math.cos(u),Math.sin(u)])}
   const grid=[];
   for(let j=0;j<=M;j++){
     const x=40*(j/M-.5);
     for(let i=0;i<N;i++){
       const p=pitch*i/N;
       let lo=R-6.5,hi=R+Math.min(7,5+x*x/42);
       for(let step=0;step<10;step++){
         const r=(lo+hi)/2;
         let hit=false;
         for(const [u,co,si] of sample){
           const y=A-r*co,rho=Math.hypot(x,y);
           if(rho>30.45)continue;
           const v=(R*u-r*si+k*Math.atan2(x,y)-p)/pitch;
           const flank=(pitch/4-Math.abs(v-Math.round(v))*pitch)/Math.tan(pi/9);
           if(rho<25.38+Math.min(5,Math.max(-6,flank))){hit=true;break}
         }
         if(hit)hi=r;else lo=r;
       }
       grid.push(lo);
     }
   }
   return meshGrid(M+3,N*z2,(i,j)=>{
     const x=40*(Math.max(0,Math.min(1,(j-1)/M))-.5),t=i*turn/(N*z2)-pi/2;
     const r=j===0||j===M+2?36:grid[(j-1)*N+i%N];
     return [r*Math.cos(t),r*Math.sin(t),x];
   },true);
 }
 function worm(s,c,o){
   const {part,group,spin,split,mesh,box,ring,cyl,bolt}=o;
   const A=25+2.5*s.z2,H=A+7,B=74;
   const input=Plan.bearings.find(b=>b.id==='30206'),out=Plan.bearings.find(b=>b.id==='30209');
   shaft(o,1,0,[],input,H,true);
   shaft(o,2,A,[{z:0,d:52,w:54,l:45,side:1}],out,B,true);
   const code=s.z1+'/'+s.z2;
   if(!surfaces.has(code)){
     if(surfaces.size>=3){const key=surfaces.keys().next().value;surfaces.get(key).forEach(g=>g.dispose());surfaces.delete(key)}
     const pair=[screw(s.z1),wheel(s.z1,s.z2)];
     pair.forEach(g=>g.userData.reference='worm');surfaces.set(code,pair);
   }
   const [thread,rim]=surfaces.get(code);
   mesh(spin(part('g1'),1),thread,'polish');
   const p=split(part('g2',0,A),112,0,0);p.rotation.y=pi/2;
   const w=spin(group(p),2);
   mesh(w,rim,'bronze');mesh(w,KeySeats.hub(52,36,54),'gold');
   const base=part('base'),lid=split(part('lid'),0,A+125,0),caps=part('cap'),bolts=part('bolts'),aux=part('aux');
   const top=A*2-4,bottom=-58;
   box(base,'paint',164,10,H*2+16,0,bottom+5,0);box(lid,'blue',164,10,H*2+16,0,top-5,0);
   const wall=(p,min,max,bot,high,r,cy,depth,x,y,z,rotate)=>{
     let sh=new T.Shape(),h=new T.Path();
     sh.moveTo(min,bot);sh.lineTo(max,bot);
     if(cy===bot||cy===high){
       if(cy===bot){
        sh=new T.Shape();sh.moveTo(min,bot);sh.lineTo(-r,bot);sh.absarc(0,bot,r,pi,0,true);sh.lineTo(max,bot);sh.lineTo(max,high);sh.lineTo(min,high);
       }else{sh.lineTo(max,high);sh.lineTo(r,high);sh.absarc(0,high,r,0,-pi,true);sh.lineTo(min,high)}
     }else{
       sh.lineTo(max,high);sh.lineTo(min,high);h.absarc(0,cy,r,0,turn,true);sh.holes.push(h);
     }
     sh.closePath();const g=mesh(p,new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false,curveSegments:48}),'paint',x,y,z);
     if(rotate)g.rotation.y=pi/2;
   };
   for(const side of [-1,1]){
     wall(base,-82,82,bottom+10,A,input.D/2,0,16,0,0,side*H-8,false);
     box(lid,'blue',164,top-A-10,16,0,(top+A-10)/2,side*H);
     for(const half of [-1,1]){
       const g=half<0?base:lid;
       wall(g,8-H,H-8,half<0?bottom+10:A,half<0?A:top-10,out.D/2,A,16,side*B-8,0,0,true);
       for(const k of [-1,1])box(g,'edge',22,8,H-43,side*93,A+half*4,k*(H+59)/2);
     }
     for(const k of [-1,1]){
       const screw=split(group(bolts,side*93,A,k*(H-8)),0,A+160,0);screw.rotation.x=-pi/2;
       cyl(screw,'polish',6,6,11,0,0,6);cyl(screw,'dark',4,20,-2);
       box(base,'inner',37,9,50,side*69,bottom-4.5,k*(H-10));
     }
     for(const j of [1,2]){
       const isOut=j===2,t=isOut?out:input,m=group(caps,0,isOut?A:0);
       m.userData.shaft=j;if(isOut)m.rotation.y=pi/2;
       ring(m,'paint',t.D/2,t.D/2+9,t.B/2-8+2.2,side*((isOut?B:H)+8+(t.B/2-8+2.2)/2));
       endCover(o,m,t,isOut?B:H,side,side===(isOut?1:-1)?(isOut?19:13):0);
     }
   }
   box(lid,'edge',88,7,76,0,top+3.5,0);
   const plug=group(lid,0,top+7);plug.rotation.x=-pi/2;cyl(plug,'steel',8,16,8);cyl(plug,'dark',12,6,17);
   cyl(aux,'amber',6,8,H+12,48,-40,6);cyl(aux,'dark',10,4,H+10,-48,-19);cyl(aux,'gold',7,2,H+13,-48,-19);
   return {A,H,bottom};
 }
 function endCover(o,p,b,H,side,bore){
   const {group,split,ring,bolt}=o,r=b.D/2,z=H+b.B/2,g=split(group(p,0,0,side*z),0,0,side*148);
   // 止口只接触外圈，盖腔避让内圈及轴端。
   ring(g,'blue',r-2.3,r-.1,3,side*1.5);
   ring(g,'amber',r+.1,r+8,.8,side*2.6);
   ring(g,'edge',r-3,r+10,6,side*6);
   ring(g,'blue',bore?bore+4:.01,r-2.9,5,side*6.5);
   if(bore)ring(g,'dark',bore,bore+4,5,side*6.5);
   for(let i=0;i<6;i++)bolt(g,(r+5)*Math.cos(i*pi/3),(r+5)*Math.sin(i*pi/3),9*side,3,side);
 }
 return {parallel,worm,endCover};
})();
// 对每个零件的截线作奇偶扫描填充。相交环中的孔保留为空白。
function sectionFill(T,lines,start,axis,id,out,colors){
 const k='xyz'.indexOf(axis),a=(k+1)%3,b=(k+2)%3,events=[];
 const fixed=lines[start+k];
 if(!Number.isFinite(fixed))return;
 for(let i=start;i+5<lines.length;i+=6){
   let x=lines[i+a],y=lines[i+b],X=lines[i+3+a],Y=lines[i+3+b];
   if(x>X){[x,X]=[X,x];[y,Y]=[Y,y]}
   if(X-x<1e-6)continue;
   const e={x,y,m:(Y-y)/(X-x)};
   events.push([x,e,1],[X,e,0]);
 }
 events.sort((l,r)=>l[0]-r[0]);
 const active=new Set(),point=[0,0,0];
 const color=new T.Color(id.startsWith('sp')?0xe6b06d:id.startsWith('s')?0x7196b8:id.startsWith('k')?0xf2773e:id.startsWith('g')?0xe7c589:/^b\d/.test(id)?0xb6ccd8:0x739eb0);
 const push=(x,e)=>{
   point[k]=fixed;point[a]=x;point[b]=e.y+(x-e.x)*e.m;
   out.push(...point);colors.push(color.r,color.g,color.b);
 };
 for(let i=0;i<events.length-1;i++){
   const [x,e,on]=events[i],X=events[i+1][0];
   if(on)active.add(e);else active.delete(e);
   if(X-x<1e-6||!active.size||active.size%2||active.size>300)continue;
   const mid=(x+X)/2,ys=[...active].sort((l,r)=>l.y+l.m*(mid-l.x)-r.y-r.m*(mid-r.x));
   for(let j=0;j<ys.length;j+=2){
     const l=ys[j],r=ys[j+1];
     push(x,l);push(X,l);push(X,r);push(X,r);push(x,r);push(x,l);
   }
 }
}
