// 轴向用局部 Z 表示。外传动两轮共面，用公切线与两段包角生成闭合路径。
function inputDrive(s,c,{part,group,split,spin,mesh,box,ring,cyl,bolt}){
 const T=THREE,PI=Math.PI,tau=2*PI,u=c.input,right=c.dual&&c.right;
 const end=right?-378.26:-s.span/2-76,plane=u.direct?end:right?-337.25:end+21;
 const offset=u.direct?0:right?u.C:-u.C,bore=right?13:s.d1*.4;
 const frame=(id,z,shift)=>{
   const g=part(id);if(right)g.rotation.y=PI/2;
   return split(group(g,0,0,z),0,0,shift);
 };
 const motor=frame('motor',plane-(u.direct?105:93),-330);

 const body=group(motor,offset),radius=36+Math.sqrt(s.power)*3;
 cyl(body,'blue',radius,111);
 for(let k=0;k<24;k++){
   const t=k*PI/12;box(body,'edge',2.5,7,91,-Math.sin(t)*(radius+2),Math.cos(t)*(radius+2),0).rotation.z=t;
 }
 for(const side of [-1,1]){
   cyl(body,'paint',radius+2,8,side*55);cyl(body,'blue',radius-4,9,side*62);cyl(body,'edge',radius*.62,6,side*69);
   for(let i=0;i<6;i++)bolt(body,(radius-10)*Math.cos(i*PI/3),(radius-10)*Math.sin(i*PI/3),side*67,3,side);
 }
 const len=u.direct?32:41;
 cyl(spin(group(body),0),'polish',9,len,72+len/2);
 box(body,'paint',39,19,40,0,radius+10,0);box(body,'edge',43,3,43,0,radius+20,0);
 for(const i of [-1,1])box(body,'paint',radius*1.95,7,17,0,-radius-4,34*i);
 const holder=frame('coupling',plane,right?-260:-183);
 // 原输入轴的外伸键位置相对于竖直方向有小角度偏差。
 function hub(p,r,w,z){
   if(!right){
     if(c.worm||c.dual)return mesh(p,KeySeats.hub(bore*2,r,w),'steel',0,0,z);
     return ring(p,'steel',bore,r,w,z);
   }
   const hub=mesh(p,KeySeats.hub(26,r,w),'steel',0,0,z);
   hub.rotation.z=Machines.cadPose[1]+Machines.keyAngle[1];
 }
 if(u.direct){
   const p=spin(group(holder),4),r=Math.max(bore,9)+14;
   ring(p,'steel',9,r-5,11,-14);
   hub(p,r-5,right?54:c.worm||c.dual?37:11,right?35.5:c.worm||c.dual?27:14);
   for(const side of [-1,1])ring(p,'dark',side<0?9:bore,r+4,s.joint==='pin'?7:8.5,side*(s.joint==='pin'?5:4.25));
   if(s.joint==='pin')ring(p,'red',Math.max(9,bore),r+1,3);
   for(let i=0;i<6;i++)bolt(p,r*Math.cos(i*PI/3),r*Math.sin(i*PI/3),8.5,3);
   return ()=>{};
 }
 if(u.chain)return rollerDrive(s,u,{group,spin,mesh,ring,hub},holder,bore,offset,right);
 const {d,D,C}=u,small=d/2,big=D/2;
 const path=group(holder);if(right)path.rotation.z=PI;
 const lane=(s.beltCount-1)*5;
 for(const driven of [true,false]){
   const p=spin(group(holder,driven?0:offset),driven?4:0),r=driven?big:small;
   const inner=(driven?bore:9)+6;
   if(driven)hub(p,inner,right?38:s.mode==="parallel"||s.mode==="worm"?42:36,0);else ring(p,'steel',9,inner,36);
   const root=r-5;
   ring(p,'edge',inner,root-5,6);
   ring(p,'polish',root-5,root,2*lane+10);
   for(let k=0;k<=s.beltCount;k++)ring(p,'steel',root,r+1,2,-lane-5+k*10);
   for(let k=0;k<6;k++){
     const t=k*PI/3;
     box(p,'blue',3,root-5-inner,10,-Math.sin(t)*(inner+root-5)/2,Math.cos(t)*(inner+root-5)/2,0).rotation.z=t;
   }
   box(p,'key',3,4,1,0,root-2,lane+6.4);
 }
 const a=Math.asin((big-small)/C),b=PI/2+a,L=C*Math.cos(a),arc=2*b*big,total=arc+2*L+(tau-2*b)*small;
 function point(distance){
   let t=((distance%total)+total)%total;
   if(t<=arc){const q=t/big-b;return [big*Math.cos(q),big*Math.sin(q)]}
   t-=arc;
   if(t<L)return [big*Math.cos(b)-t*Math.cos(a),big*Math.sin(b)-t*Math.sin(a)];
   t-=L;
   if(t<(tau-2*b)*small){const q=b+t/small;return [-C+small*Math.cos(q),small*Math.sin(q)]}
   t-=(tau-2*b)*small;
   return [-C+small*Math.cos(b)+t*Math.cos(a),-small*Math.sin(b)-t*Math.sin(a)];
 }
 const count=Math.ceil(total/4),step=total/count;
 const matrix=new T.Object3D();
 function batch(geometry,color,n){
   const o=mesh(path,geometry,color);path.remove(o);
   const inst=new T.InstancedMesh(geometry,o.material,n);
   inst.userData.id='coupling';inst.frustumCulled=false;path.add(inst);
   return inst;
 }
 function place(o,k,x,y,z,t){
   matrix.position.set(x,y,z);matrix.rotation.z=t;matrix.updateMatrix();o.setMatrixAt(k,matrix.matrix);
 }
 const link=batch(new T.BoxGeometry(step+.4,7,7),'dark',count*s.beltCount);
 const marks=batch(new T.BoxGeometry(6,7.2,7.2),'amber',4*s.beltCount);
 for(let k=0;k<count;k++){
   const t=k*step,[x,y]=point(t),[X,Y]=point(t+step);
   for(let j=0;j<s.beltCount;j++)place(link,k+j*count,(x+X)/2,(y+Y)/2,j*10-lane,Math.atan2(Y-y,X-x));
 }
 link.instanceMatrix.needsUpdate=true;link.computeBoundingBox();link.computeBoundingSphere();
 function move(angle){
   const delta=angle*small;
   if(marks){
     for(let k=0;k<4;k++){
       const t=k*total/4+delta,[x,y]=point(t),[X,Y]=point(t+1);
       for(let j=0;j<s.beltCount;j++)place(marks,4*j+k,x,y,j*10-lane,Math.atan2(Y-y,X-x));
     }
     marks.instanceMatrix.needsUpdate=true;marks.boundingSphere=null;
   }
 }
 move(0);return move;
}

// 啮合段用每齿一个节距的离散角度，直线段均分剩余节数。两段在公切点相接。
function rollerDrive(s,u,{group,spin,mesh,ring,hub},holder,bore,offset,right){
 const T=THREE,pi=Math.PI,tau=2*pi,p=s.pitch,N=u.links;
 const {roller,inside,pin,height,face}=u.stock;
 const big=u.D/2,small=u.d/2,C=u.C,a=Math.asin((big-small)/C),b=pi/2+a;
 const bigArc=s.teethB*b/pi,smallArc=s.teethA*(pi-b)/pi,run=(N-bigArc-smallArc)/2;
 const startSmall=bigArc+run,L=C*Math.cos(a),phase=right?pi:0;
 const path=group(holder);path.rotation.z=phase;
 const hole=(shape,x,y,r)=>{
   const h=new T.Path();h.absarc(x,y,r,0,tau,true);shape.holes.push(h);
 };
 const solid=(shape,w,n=10)=>new T.ExtrudeGeometry(shape,{depth:w,bevelEnabled:false,curveSegments:n}).translate(0,0,-w/2);
 function sprocket(driven){
   const z=driven?s.teethB:s.teethA,R=driven?big:small,step=tau/z;
   const carrier=spin(group(holder,driven?0:offset),driven?4:0);
   const hubR=(driven?bore:9)+6;
   if(driven)hub(carrier,hubR,right?38:s.mode==="parallel"||s.mode==="worm"?42:36,0);
   else ring(carrier,'steel',9,hubR,36);
   // 只调齿圈相位。轮毂键槽仍取轴上的实际角度。
   const rim=group(carrier);
   rim.rotation.z=phase+(driven?-b:b-startSmall*step);
   const shape=new T.Shape(),seat=roller/2+p*.018,tip=R+.27*p;
   // 滚子座为内凹圆弧。与两侧圆滑齿廓相切，齿顶在相邻滚子之间。
   for(let k=0;k<z;k++){
     const t=k*step,co=Math.cos(t),si=Math.sin(t);
     const add=(x,y)=>shape.lineTo(x*co-y*si,x*si+y*co);
     const beta=1.10,x0=R-seat*Math.cos(beta),y0=seat*Math.sin(beta);
     const xt=tip*Math.cos(step/2),yt=tip*Math.sin(step/2);
     const shoulder=(v,sign)=>{
       const w=1-v;
       const x=w**3*x0+3*w*w*v*(x0+.19*p*Math.sin(beta))+3*w*v*v*(xt+.095*p*Math.sin(step/2))+v**3*xt;
       const y=w**3*y0+3*w*w*v*(y0+.19*p*Math.cos(beta))+3*w*v*v*(yt-.095*p*Math.cos(step/2))+v**3*yt;
       add(x,sign*y);
     };
     if(!k)shape.moveTo(xt,-yt);
     for(let j=4;j>0;j--)shoulder(j/5,-1);
     for(let j=-6;j<=6;j++)add(R-seat*Math.cos(j*beta/6),seat*Math.sin(j*beta/6));
     for(let j=1;j<=5;j++)shoulder(j/5,1);
   }
   shape.closePath();hole(shape,0,0,hubR);
   const rimR=R-seat-p*.46,mid=(rimR+hubR)/2;
   if(rimR-hubR>p*.9){
     const count=z>=36?8:6,hr=Math.min((rimR-hubR)*.35,mid*Math.sin(pi/count)*.62);
     for(let k=0;k<count;k++)hole(shape,mid*Math.cos(k*tau/count),mid*Math.sin(k*tau/count),hr);
   }
   const wheel=mesh(rim,solid(shape,face,16),'steel');
   wheel.userData.sprocket=z;
   ring(carrier,'polish',hubR-.12,hubR+1.4,face+1.4);
 }
 sprocket(false);sprocket(true);
 function point(index){
   let t=((index%N)+N)%N;
   if(t<bigArc){const q=t*tau/s.teethB-b;return [big*Math.cos(q),big*Math.sin(q)]}
   t-=bigArc;
   if(t<run)return [big*Math.cos(b)-L*t/run*Math.cos(a),big*Math.sin(b)-L*t/run*Math.sin(a)];
   t-=run;
   if(t<smallArc){const q=b+t*tau/s.teethA;return [-C+small*Math.cos(q),small*Math.sin(q)]}
   t-=smallArc;
   return [-C+small*Math.cos(b)+L*t/run*Math.cos(a),-small*Math.sin(b)-L*t/run*Math.sin(a)];
 }
 // 每类零件共享几何与材质，内外链板交替错层，套筒贯穿内链板。
 const thick=p*.118,shell=pin*.70,front=[],batches=[];
 function batch(geo,color,n,name){
   const src=mesh(path,geo,color);path.remove(src);
   const inst=new T.InstancedMesh(geo,src.material,n);
   inst.name=name;inst.userData.id='coupling';inst.frustumCulled=false;
   inst.instanceMatrix.setUsage(T.DynamicDrawUsage);path.add(inst);batches.push(inst);return inst;
 }
 function plate(rad,holeR){
   const sh=new T.Shape(),q=p/2;
   sh.moveTo(-q,rad);
   sh.bezierCurveTo(-q*.42,rad*.64,q*.42,rad*.64,q,rad);
   sh.absarc(q,0,rad,pi/2,-pi/2,true);
   sh.bezierCurveTo(q*.42,-rad*.64,-q*.42,-rad*.64,-q,-rad);
   sh.absarc(-q,0,rad,-pi/2,pi/2,true);
   hole(sh,-q,0,holeR);hole(sh,q,0,holeR);
   return solid(sh,thick,8);
 }
 const plates=[0,1].map(outer=>{
   const g=plate(height*(outer?.47:.5),outer?pin/2:shell);
   const pair=[-1,1].map(side=>batch(g,outer?'edge':'dark',N/2,outer?'外链板':'内链板'));
   front.push(pair[1]);return pair;
 });
 const tube=(ro,ri,w)=>new T.LatheGeometry([[ri,-w/2],[ro,-w/2],[ro,w/2],[ri,w/2],[ri,-w/2]].map(v=>new T.Vector2(...v)),20).rotateX(pi/2);
 const rollers=batch(tube(roller/2,shell+.035,inside-.16),'amber',N,'滚子');
 const bushes=batch(tube(shell,pin/2+.02,inside+thick*2),'steel',N,'套筒');
 const pins=batch(new T.CylinderGeometry(pin/2,pin/2,inside+thick*5,16).rotateX(pi/2),'polish',N,'销轴');
 const m=new T.Matrix4(),scale=new T.Vector3();
 function move(angle){
   const advance=angle*s.teethA/tau;
   let [x,y]=point(advance);
   for(let k=0;k<N;k++){
     const [X,Y]=point(k+1+advance),odd=k%2;
     m.makeTranslation(x,y,0);
     for(const obj of [rollers,bushes,pins])obj.setMatrixAt(k,m);
     m.makeRotationZ(Math.atan2(Y-y,X-x));m.scale(scale.set(Math.hypot(Y-y,X-x)/p,1,1));
     for(let i=0;i<2;i++){
       m.setPosition((x+X)/2,(y+Y)/2,(i?1:-1)*(inside/2+thick*(odd?1.5:.5)+odd*.04));
       plates[odd][i].setMatrixAt(k>>1,m);
     }
     x=X;y=Y;
   }
   for(const obj of batches){
     obj.instanceMatrix.needsUpdate=true;obj.computeBoundingBox();obj.computeBoundingSphere();
   }
 }
 move.inspect=on=>front.forEach(o=>o.visible=!on);
 move(0);return move;
}
