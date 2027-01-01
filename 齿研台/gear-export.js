// 由选型尺寸生成实心轮。齿廓按齿向扭转，键槽沿轴向直通。
const GearExport=(()=>{
 const pi=Math.PI,tau=pi*2,inv=x=>Math.tan(x)-x;
 function profile({r,m,root,z,seat,helix=0}){
   const alpha=Math.atan(Math.tan(pi/9)/Math.cos(helix));
   const rb=r*Math.cos(alpha),start=Math.max(root,rb),tip=r+m;
   const {b,t2,r:hole}=KeySeats.dimensions(seat);
   if(Math.hypot(hole+t2,b/2)>=root)throw Error('键槽与齿根相交，请先调整轴孔或模数');
   const half=d=>pi/(2*z)+inv(alpha)-inv(Math.acos(Math.min(1,rb/d)));
   const outer=[],inner=[],point=(radius,t)=>[radius*Math.cos(t),radius*Math.sin(t)];
   if(half(tip)<=0||half(start)>=pi/z)throw Error('齿形相交，请先复核参数');
   for(let k=0;k<z;k++){
     const phi=k*tau/z;
     if(start-root>1e-5)outer.push(point(root,phi-half(start)));
     for(let i=0;i<=12;i++){
       const d=start+(tip-start)*i/12;
       outer.push(point(d,phi-half(d)));
     }
     outer.push(point(tip,phi));
     for(let i=12;i>=0;i--){
       const d=start+(tip-start)*i/12;
       outer.push(point(d,phi+half(d)));
     }
     if(start-root>1e-5)outer.push(point(root,phi+half(start)));
     outer.push(point(root,phi+pi/z));
   }
   const lip=Math.asin(b/(2*hole));
   for(let i=0;i<=128;i++)inner.push(point(hole,pi/2-lip-(tau-2*lip)*i/128));
   inner.push([-b/2,hole+t2],[b/2,hole+t2]);
   return {outer,inner};
 }
 function dxf(u){
   const {outer,inner}=profile(u);
   const codes=[0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES'];
   for(const [layer,pts] of [['TOOTH',outer],['KEYWAY',inner]]){
     codes.push(0,'LWPOLYLINE',100,'AcDbEntity',8,layer,100,'AcDbPolyline',90,pts.length,70,1);
     for(const [x,y] of pts)codes.push(10,x.toFixed(7),20,y.toFixed(7));
   }
   return [...codes,0,'ENDSEC',0,'EOF',''].join('\r\n');
 }
 function stl(u){
   const {outer,inner}=profile(u),w=u.w,twist=w*Math.tan(u.helix||0)/u.r;
   const layers=Math.max(1,Math.ceil(Math.abs(twist)*u.z*8/tau));
   const n=outer.length,h=inner.length,vertices=[];
   for(let i=0;i<=layers;i++){
     const t=twist*(i/layers-.5),co=Math.cos(t),si=Math.sin(t);
     for(const [x,y] of outer)vertices.push(new THREE.Vector3(x*co-y*si,x*si+y*co,w*(i/layers-.5)));
   }
   const base=vertices.length;
   for(const z of [-w/2,w/2])for(const [x,y] of inner)vertices.push(new THREE.Vector3(x,y,z));
   const faces=2*(n*layers+h+n+h),data=new ArrayBuffer(84+50*faces),view=new DataView(data);
   view.setUint32(80,faces,true);
   let p=84;
   const put=x=>{view.setFloat32(p,x,true);p+=4};
   const normal=new THREE.Vector3();
   function triangle(i,j,k){
     const a=vertices[i],b=vertices[j],c=vertices[k];
     THREE.Triangle.getNormal(a,b,c,normal);
     for(const v of [normal,a,b,c]){put(v.x);put(v.y);put(v.z)}
     p+=2;
   }
   function wall(start,count){
     for(let i=0;i<count;i++){
       const l=start+i,r=start+(i+1)%count;
       triangle(l,r,r+count);triangle(l,r+count,l+count);
     }
   }
   for(let i=0;i<layers;i++)wall(i*n,n);
   wall(base,h);
   for(const top of [0,1]){
     const index=i=>i<n?i+top*layers*n:base+top*h+i-n;
     const at=i=>new THREE.Vector2().copy(vertices[index(i)]);
     const cap=THREE.ShapeUtils.triangulateShape(outer.map((_,i)=>at(i)),[inner.map((_,i)=>at(n+i))]);
     if(cap.length!==n+h)throw Error('端面三角化未闭合，请调整参数');
     for(const [i,j,k] of cap)triangle(index(i),index(top?j:k),index(top?k:j));
   }
   return data;
 }
 return {dxf,stl};
})();
function gearFiles(j){
 if(c.worm||c.dual&&c.gears[j].cone)return '';
 return reveal('导出圆柱齿轮',tip('按当前参数生成带键槽的实心轮，单位 mm。DXF 为齿宽中截面，STL 为三角网格。齿根过渡简化，仅供教学。')+
 '<div class="wide">'+btn('gearDXF:'+j,'轮廓 DXF','down','line')+btn('gearSTL:'+j,'模型 STL','down','line')+'</div>','gearFiles'+j);
}
function saveGear(j,format){
 const u=c.dual?c.gears[j]:{...c.axes[j],w:s.w};
 if(c.worm||u.cone)return;
 try{
   const out=GearExport[format](u);
   download(parts['g'+j]+'-'+u.z+'齿.'+format,out,format==='stl'?'model/stl':'application/dxf');
 }catch(e){toast(e.message)}
}
