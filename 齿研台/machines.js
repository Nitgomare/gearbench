// 总装图节点号映射到教学工位，所有位置都以锥齿节锥顶点为原点。
const Machines=(()=>{
 const cache=new Map();
 // 在分度圆中面折算齿顶方位。两级相位余量由原模型的齿顶点统计得到。
 const base2=-2.596, tau=2*Math.PI;
 const cadPose=[0,(18*tau+65*base2+.428)/26,base2,(9.5*tau+1.407-20*base2)/78];
 function referenceGeometry(id){
  if(cache.has(id))return cache.get(id);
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
   const map={3:'base',9:'lid',15:'b3',21:'b3',27:'s3',33:'b2',39:'b1',45:'b2',51:'b1',57:'s1',63:'s2',69:'s2',75:'s3',81:'s3',87:'s2',93:'s2',99:'cap',105:'s1',141:'cap',147:'g2',153:'g1',159:'g3',165:'g4',417:'aux',477:'lid',483:'aux',489:'aux',495:'cap',501:'cap',507:'cap',513:'cap',519:'k1',525:'k1',531:'k2',537:'k2',543:'k3'};
   return map[id]||(id>=423?'lid':id>=327||id<141?'cap':'bolts');
 }
 function cad(s,c,{part,group,split,spin,mesh,gear}){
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
       shaft=Number(key[1]);color=key[0]==='k'?'key':'steel';
       if(key[0]==='k')v=[0,65,0];
     }
     if(key[0]==='g'){
       shaft=c.gears[Number(key[1])].shaft;
       color=key==='g4'?'bronze':key==='g2'?'gold':'polish';
       v=({g1:[-38,0,0],g2:[0,0,55],g3:[0,0,-60],g4:[0,0,-60]})[key];
     }
     const off=split(group(g),...v),x=shaft===3?150:0;
     const rotor=shaft?spin(group(off,x,0,0),shaft):off;
     if(id===63||id===531){
       const seat=group(rotor,0,0,Design.midSeat.start+Design.midSeat.width/2);seat.rotation.z=5*Math.PI/6;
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
       gear(shape,{...u,w:j===3?60:72,keyAngle:(j===3?2.619:-1.425)-turn},j===3?1:2);
     }
   }
 }
 function parallel(s,c,{part,group,split,spin,mesh,gear,cyl,ring,box}){
   const H=90;
   for(let j=1;j<=3;j++){
    const x=[0,0,c.a1,c.a1+c.a][j],{d,b,seat}=c.axes[j];
    const shaft=spin(part('s'+j,x),j),keys=part('k'+j,x),balls=part('b'+j,x);
    const wheels=j===1?[1]:j===2?[2,3]:[4];
    let last=-H-b.B/2;
    for(const i of wheels){
      const u=c.gears[i],z=i<3?-35:35,l=i<3?28:36;
      const g=split(part('g'+i,x,0,z),0,0,i<3?-54:54);
      const mount=spin(group(g),j),shape=group(mount),phi=i%2?0:Math.PI-Math.PI/u.z;
      shape.rotation.z=phi;gear(shape,{...u,keyAngle:-phi},i%2?1:2);
      const {b:kw,h,t1}=KeySeats.dimensions(seat);
      const key=spin(split(group(keys,0,0,z),0,60,0),j);
      mesh(key,KeySeats.key(kw,h,l),'key',0,seat/2-t1+h/2,0);
      const start=z-u.w/2;
      cyl(shaft,'steel',d/2,start-last,(start+last)/2);
      ring(shaft,'steel',d/2,seat/2+3,6,start-3);
      KeySeats.shaft(seat,u.w,l).forEach((geo,k)=>mesh(shaft,geo,k?'dark':'polish',0,0,z));
      last=z+u.w/2;
    }
    cyl(shaft,'steel',d/2,H+b.B/2-last,(last+H+b.B/2)/2);
    if(j!==2){
      const side=j===1?-1:1;
      cyl(shaft,'polish',d*.4,76-b.B/2,side*(H+38+b.B/4));
      cyl(shaft,'dark',d*.12,.55,side*(H+76));
    }
    for(const side of [-1,1]){
      const g=split(group(balls,0,0,side*H),0,0,side*104);
      const r=b.D/2,a=d/2,q=(r-a)*.26;
      ring(spin(group(g),j),'polish',a,a+q,b.B);ring(g,'steel',r-q,r,b.B);
      const cage=spin(group(g),j,.38);
      ring(cage,'amber',a+q+.6,r-q-.6,1.3);
      for(let i=0;i<10;i++){
        const t=i*Math.PI/5;
        mesh(cage,new THREE.SphereGeometry((r-a)*.24,14,10),'polish',Math.cos(t)*(a+r)/2,Math.sin(t)*(a+r)/2,0);
      }
    }
   }
 }
 return {cad,parallel,classify,cadPose};
})();
