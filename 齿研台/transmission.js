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
   hub.rotation.z=Machines.cadPose[1]+2.122;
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
 const {d,D,C,chain}=u,small=d/2,big=D/2,pitch=s.pitch;
 const path=group(holder);if(right)path.rotation.z=PI;
 const lane=chain?0:(s.beltCount-1)*5;
 for(const driven of [true,false]){
   const p=spin(group(holder,driven?0:offset),driven?4:0),r=driven?big:small;
   const z=driven?s.teethB:s.teethA,inner=(driven?bore:9)+6;
   if(driven)hub(p,inner,right?38:c.dual||c.worm?42:36,0);else ring(p,'steel',9,inner,36);
   const root=r-(chain?pitch*.34:5);
   ring(p,'edge',inner,root-5,6);
   ring(p,'polish',root-5,root,chain?6:2*lane+10);
   if(chain){
     for(let k=0;k<z;k++){
       const t=tau*k/z;
       box(p,'steel',pitch*.38,pitch*.48,5.8,-Math.sin(t)*(root+pitch*.22),Math.cos(t)*(root+pitch*.22),0).rotation.z=t;
     }
   }else{
     for(let k=0;k<=s.beltCount;k++)ring(p,'steel',root,r+1,2,-lane-5+k*10);
   }
   for(let k=0;k<6;k++){
     const t=k*PI/3;
     box(p,'blue',3,root-5-inner,10,-Math.sin(t)*(inner+root-5)/2,Math.cos(t)*(inner+root-5)/2,0).rotation.z=t;
   }
   box(p,'key',3,4,1,0,root-2,chain?3.6:lane+6.4);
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
 const count=chain?u.links:Math.ceil(total/4),step=total/count;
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
 const link=batch(new T.BoxGeometry(step+(chain?pitch*.42:.4),chain?pitch*.65:7,chain?1.6:7),'dark',count*(chain?2:s.beltCount));
 const pin=chain?batch(new T.CylinderGeometry(pitch*.22,pitch*.22,15,10).rotateX(PI/2),'polish',count):null;
 const marks=chain?null:batch(new T.BoxGeometry(6,7.2,7.2),'amber',4*s.beltCount);
 function move(angle){
   const delta=angle/tau*(chain?total*s.teethA/count:tau*small);
   if(chain||angle===0){
     for(let k=0;k<count;k++){
       const t=k*step+delta,[x,y]=point(t),[X,Y]=point(t+step),q=Math.atan2(Y-y,X-x);
       for(let j=0;j<(chain?2:s.beltCount);j++){
         place(link,k+j*count,(x+X)/2,(y+Y)/2,chain?(j?1:-1)*(4.2+1.8*(k%2)):j*10-lane,q);
       }
       if(pin)place(pin,k,x,y,0,0);
     }
     for(const obj of [link,pin])if(obj){obj.instanceMatrix.needsUpdate=true;obj.computeBoundingBox();obj.computeBoundingSphere()}
   }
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
