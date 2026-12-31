// 总装图节点号映射到教学工位，所有位置都以锥齿节锥顶点为原点。
const Machines=(()=>{
 const cache=new Map();
 // 在分度圆中面折算齿顶方位。两级相位余量由原模型的齿顶点统计得到。
 const base2=-2.596, tau=2*Math.PI;
 const cadPose=[0,(18*tau+65*base2+.428)/26,base2,(9.5*tau+1.407-20*base2)/78];
 // 相对局部正 Y 的槽中心角，按三根原轴的槽底和键侧面测得。两把中间轴键同向。
 const keyAngle=[0,2.12154,2.61943,-1.42505];
 // 总装图中三只套筒的外径等于轮孔直径，端部伸入轮孔。保留原轴和轮毂，
 // 按轮毂端面至相邻挡油件或轴承内圈的实际净距重建套筒。坐标为 [半径, Z]。
 const sleeves={
   69:{bore:16.05,outer:[[20,-61.5],[20,-58],[24,-58],[24,-48.5]]},
   93:{bore:16.05,outer:[[24,54.5],[24,58],[25.5,58],[27.5,59],[25.5,60],
     [27.5,61],[25.5,62],[27.5,63],[20,63],[20,70.5]]},
   75:{bore:22.55,outer:[[30,-65.5],[30,-60.5],[40.5,-60.5],[42.5,-59.5],
     [40.5,-58.5],[42.5,-57.5],[40.5,-56.5],[42.5,-55.5],[35,-55.5],[35,-54.5]]}
 };
 function sleeveGeometry(id){
   const {bore,outer}=sleeves[id],lo=outer[0][1],hi=outer.at(-1)[1];
   const profile=[[bore,lo],...outer,[bore,hi],[bore,lo]];
   const geo=new THREE.LatheGeometry(profile.map(([r,z])=>new THREE.Vector2(r,z)),96);
   geo.rotateX(Math.PI/2);
   if(id===75)geo.translate(150,0,0);
   return geo;
 }
 function referenceGeometry(id){
  if(cache.has(id))return cache.get(id);
  if(sleeves[id]){
    const geo=sleeveGeometry(id);
    geo.computeBoundingBox();geo.userData.reference=id;cache.set(id,geo);return geo;
  }
  const [count,data]=ReferenceMeshes[id],bytes=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0));
  const dv=new DataView(bytes.buffer),pos=new Float32Array(count*3),normal=new Float32Array(count*3);
  for(let i=0;i<count;i++)for(let k=0;k<3;k++){
    pos[3*i+k]=dv.getInt16(i*9+k*2,true)/50;
    normal[3*i+k]=dv.getInt8(i*9+6+k)/127;
  }
  const idx=new Uint16Array((bytes.length-count*9)/2);
  for(let i=0;i<idx.length;i++)idx[i]=dv.getUint16(count*9+i*2,true);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(normal,3));
  geo.setIndex(new THREE.BufferAttribute(idx,1));geo.computeBoundingBox();geo.userData.reference=id;cache.set(id,geo);return geo;
 }
 // 63 号轴在 z=25.5 和 50.5 两个轴肩之间无跨界三角形。只替换此段外圆与键槽。
 function openSeat(geo){
   const copy=geo.clone(),p=geo.attributes.position,idx=geo.index.array,keep=[];
   for(let i=0;i<idx.length;i+=3){
     const a=p.getZ(idx[i]),b=p.getZ(idx[i+1]),c=p.getZ(idx[i+2]);
     if(Math.max(a,b,c)<=Design.midSeat.start||Math.min(a,b,c)>=Design.midSeat.end)keep.push(idx[i],idx[i+1],idx[i+2]);
   }
   copy.setIndex(keep);copy.userData={};return copy;
 }
 function classify(id){
   const map={3:'base',9:'lid',15:'b3',21:'b3',27:'s3',33:'b2',39:'b1',45:'b2',51:'b1',57:'s1',63:'s2',69:'sp2',75:'sp3',81:'sp3',87:'sp2',93:'sp2',99:'cap',105:'sp1',141:'cap',147:'g2',153:'g1',159:'g3',165:'g4',417:'aux',477:'lid',483:'aux',489:'aux',495:'cap',501:'cap',507:'cap',513:'cap',519:'k1',525:'k1',531:'k2',537:'k2',543:'k3'};
   return map[id]||(id>=423?'lid':id>=327||id<141?'cap':'bolts');
 }
 function cad(s,c,{part,group,split,spin,mesh,gear,ring,cyl}){
   const groups={};
   for(const id of Dual.catalog('bevel').ids)if(!['motor','coupling'].includes(id))groups[id]=part(id);
   for(const k of Object.keys(ReferenceMeshes)){
     const id=Number(k),key=classify(id);
     if(!c.original&&(id===159||id===165))continue;
     const geo=referenceGeometry(id),mid=geo.boundingBox.getCenter(new THREE.Vector3());
     const sign=Math.sign(mid.z)||1;
     const g=groups[key];
     let color='steel',v=[0,0,0],shaft=0;
     if(key==='lid'){color=id===9?'blue':id===423?'edge':'polish';v=[0,355,0]}
     if(key==='base')color='paint';
     if(key==='cap'){
       color=id>=327?'polish':id===99?'inner':'blue';
       v=mid.x<-140?[-(id>=327?310:id===99?142:id===141?153:240),0,0]:[0,0,sign*(id>=327?245:id>=495?112:185)];
     }
     if(key==='bolts'){color='polish';v=[0,[225,231,237,243,249,255,261,267,273,279,309,315,321].includes(id)?-90:565,0]}
     if(key==='aux'){color='amber';v=[80,0,0]}
     if(key[0]==='b'&&key.length===2){
       color='polish';v=key==='b1'?[id===39?-112:-51,0,0]:[0,0,sign*90];
     }
     if(key[0]==='k'||key[0]==='s'){
       shaft=Number(key.at(-1));color=key[0]==='k'?'key':'steel';
       if(key.startsWith('sp')){color='amber';v=[id===105?-65:0,0,id===105?0:sign*65]}
       if(key[0]==='k')v=[0,65,0];
     }
     if(key[0]==='g'){
       shaft=c.gears[Number(key[1])].shaft;
       color=key==='g4'?'bronze':key==='g2'?'gold':'polish';
       v=({g1:[-38,0,0],g2:[0,0,55],g3:[0,0,-60],g4:[0,0,-60]})[key];
     }
     const off=split(group(g),...v),x=shaft===3?150:0;
     if(key==='cap')off.userData.shaft=mid.x<-140?1:mid.x>75?3:2;
     const rotor=shaft?spin(group(off,x,0,0),shaft):off;
     if(id===27)g.userData.axisOrigin=rotor.position.clone();
     if(id===165){
       // 原装大轮的毂槽在输出平键对面。绕轮心转 39 个齿距，保留 78 齿的啮合相位。
       const wheel=group(rotor);wheel.rotation.z=Math.PI;
       mesh(wheel,geo,color,-x);
     }else if(id===57){
       // 原轴端为实心平面。教学挡板采用中心盲孔，移去原端面后补环面和孔壁。
       const cut=geo.clone(),p=geo.attributes.position,idx=geo.index.array,keep=[];
       for(let n=0;n<idx.length;n+=3){
         if([0,1,2].every(k=>p.getX(idx[n+k])>-71.27))continue;
         keep.push(idx[n],idx[n+1],idx[n+2]);
       }
       cut.setIndex(keep);cut.userData={modifiedReference:57};mesh(rotor,cut,'steel');
       const end=group(rotor,-71.26);end.rotation.y=Math.PI/2;
       mesh(end,new THREE.RingGeometry(4,11,72),'steel');
       mesh(end,new THREE.CylinderGeometry(4,4,21,48,1,true),'dark',0,0,-10.5).rotation.x=Math.PI/2;
       mesh(end,new THREE.CircleGeometry(4,48),'dark',0,0,-21);
       const fastener=spin(group(split(group(groups.sp1),60,0,0)),1);
       const stop=group(fastener,-69.18);stop.rotation.y=Math.PI/2;
       ring(stop,'amber',4.4,19,5,2.5);ring(stop,'dark',4.1,8,1.5,5.75);
       cyl(stop,'polish',3.96,24,-5.5);cyl(stop,'polish',7,5,9,0,0,6);
     }else if(id===63||id===531){
       const seat=group(rotor,0,0,Design.midSeat.start+Design.midSeat.width/2);seat.rotation.z=keyAngle[2];
       if(id===63){
         mesh(rotor,openSeat(geo),color);
         KeySeats.shaft(40,Design.midSeat.width,s.midKey,false).forEach((shape,k)=>mesh(seat,shape,k?'dark':'polish'));
       }else mesh(seat,KeySeats.key(12,8,s.midKey),'key',0,19,0);
     }else mesh(rotor,geo,color,-x);
   }
   if(!c.original){
     for(const j of [3,4]){
       const u=c.gears[j],x=j===4?150:0;
       const q=split(group(groups['g'+j],x,0,-18.5),0,0,-60);
       const carrier=spin(group(q),u.shaft);
       const turn=(j===4?Math.PI-Math.PI/s.z4:0)-cadPose[u.shaft];
       const shape=group(carrier);shape.rotation.z=turn;
       gear(shape,{...u,w:j===3?60:72,keyAngle:keyAngle[u.shaft]-turn},j===3?1:2);
     }
   }
 }
 function parallel(s,c,ops){Training.parallel(s,c,ops)}
 return {cad,parallel,classify,cadPose,keyAngle};
})();
