// A 型平键槽在轴与轮毂上独立建模。键槽截面由轮座直径决定，不跟随误选的平键截面。
const KeySeats=(()=>{
 const T=THREE;
 function dimensions(d){
   const [b,h,t1,t2]=d<=17?[5,5,3,2.3]:d<=22?[6,6,3.5,2.8]:d<=30?[8,7,4,3.3]:d<=38?[10,8,5,3.3]:d<=44?[12,8,5,3.3]:d<=50?[14,9,5.5,3.8]:d<=58?[16,10,6,4.3]:[18,11,7,4.4];
   return {b,h,t1,t2,r:d/2};
 }
 function solid(sh,h){
   const geo=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:48});
   return geo.translate(0,0,-h/2);
 }
 function hub(d,ro,w){
   const {b,r,t2}=dimensions(d),a=Math.asin(b/(2*r)),sh=new T.Shape(),hole=new T.Path();
   sh.absarc(0,0,ro,0,2*Math.PI,false);
   hole.absarc(0,0,r,Math.PI/2-a,-Math.PI*1.5+a,true);
   hole.lineTo(-b/2,r+t2);hole.lineTo(b/2,r+t2);hole.closePath();
   sh.holes.push(hole);return solid(sh,w);
 }
 function key(b,h,l){
   const sh=new T.Shape(),t=(l-b)/2;
   sh.absarc(0,t,b/2,0,Math.PI,false);sh.absarc(0,-t,b/2,Math.PI,2*Math.PI,false);
   sh.closePath();return solid(sh,h).rotateX(Math.PI/2);
 }
 function shaft(d,w,l,closed=true){
   const {b,r,t1}=dimensions(d),half=w/2,y0=r-t1,rad=b/2,t=Math.max(0,(Math.min(w,l)-b)/2);
   const outside=[],slot=[],lip=Math.asin(rad/r),pi=Math.PI;
   function quad(p,a,b,c,d){p.push(...a,...b,...c,...a,...c,...d)}
   function caps(x,y,X,Y){
     if(!closed)return;
     for(const k of [1,-1])outside.push(0,0,k*half,x,y,k*half,X,Y,k*half);
   }
   // 剩余圆柱面
   for(let i=0;i<96;i++){
     const angle=j=>pi/2+lip+(2*pi-2*lip)*j/96;
     const x=r*Math.cos(angle(i)),y=r*Math.sin(angle(i)),X=r*Math.cos(angle(i+1)),Y=r*Math.sin(angle(i+1));
     quad(outside,[x,y,-half],[X,Y,-half],[X,Y,half],[x,y,half]);caps(x,y,X,Y);
   }
   // 槽底、两个半圆端及其与外圆面的交线
   for(let i=0;i<36;i++){
     const u=-pi/2+pi*i/36,v=u+pi/36,x=rad*Math.sin(u),X=rad*Math.sin(v);
     const y=Math.sqrt(r*r-x*x),Y=Math.sqrt(r*r-X*X),z=t+rad*Math.cos(u),Z=t+rad*Math.cos(v);
     caps(x,y,X,Y);
     for(const k of [1,-1]){
       quad(outside,[x,y,k*z],[X,Y,k*Z],[X,Y,k*half],[x,y,k*half]);
       quad(slot,[x,y0,k*z],[X,y0,k*Z],[X,Y,k*Z],[x,y,k*z]);
     }
     quad(slot,[x,y0,-z],[X,y0,-Z],[X,y0,Z],[x,y0,z]);
   }
   for(const x of [-rad,rad]){
     const y=Math.sqrt(r*r-x*x);quad(slot,[x,y0,-t],[x,y,-t],[x,y,t],[x,y0,t]);
   }
   return [outside,slot].map(arr=>{
     const geo=new T.BufferGeometry();
     geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));geo.computeVertexNormals();return geo;
   });
 }
 return {shaft,hub,key,dimensions};
})();
