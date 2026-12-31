function createBench(host,onPick){
 const T=THREE, PI=Math.PI,TAU=PI*2,V=(...v)=>new T.Vector3(...v);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,10000);
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}),canvas=renderer.domElement;
 canvas.setAttribute('aria-label','三维装配区，左键旋转，右键平移，滚轮缩放');host.prepend(canvas);
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio||1));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const env=document.createElement('canvas');env.width=768;env.height=384;
 const ctx=env.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,384);
 for(const [y,color] of [[0,'#fff'],[.26,'#bac8dc'],[.42,'#fff'],[.49,'#273448'],[.6,'#758395'],[.72,'#eee'],[1,'#626978']])gradient.addColorStop(y,color);
 ctx.fillStyle=gradient;ctx.fillRect(0,0,768,384);
 for(let i=0;i<6;i++){ctx.fillStyle=i%2?'#faffff':'#364058';ctx.fillRect(i*126+10,50,44,156)}
 const envTex=new T.CanvasTexture(env);envTex.mapping=T.EquirectangularReflectionMapping;envTex.colorSpace=T.SRGBColorSpace;scene.environment=envTex;
 const sun=new T.DirectionalLight(0xfff8ec,1.8),rim=new T.DirectionalLight(0xe3f4ff,1.45);
 sun.position.set(-260,700,420);rim.position.set(200,200,-320);sun.castShadow=true;
 Object.assign(sun.shadow.camera,{near:1,far:2800,left:-550,right:550,top:550,bottom:-550});
 sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0002;sun.shadow.normalBias=.45;
 scene.add(sun,sun.target,rim,new T.HemisphereLight(0xf4faff,0xc0ccdf,1.1));
 const floor=new T.Mesh(new T.PlaneGeometry(3500,3500),new T.ShadowMaterial({opacity:.14}));
 floor.rotation.x=-PI/2;floor.receiveShadow=true;scene.add(floor);
 const grid=new T.GridHelper(2200,88,0x89a0b5,0x9caec2);
 grid.material.transparent=true;grid.material.opacity=.18;grid.material.depthWrite=false;scene.add(grid);
 const palette={steel:[0x9baebe,.8,.28],polish:[0xd5e1ed,.9,.19],dark:[0x405066,.74,.34],paint:[0x265b80,.44,.33],edge:[0x427e9f,.48,.32],blue:[0x307293,.42,.32],inner:[0x19405d,.43,.4],bronze:[0xe0a14d,.76,.28],gold:[0xf7c26b,.76,.27],amber:[0xb5792f,.64,.33],key:[0xf27630,.4,.34],red:[0xe45531,.45,.4]};
 const mats={},thumbs={},axis=new T.Group();scene.add(axis);
 let nodes={},rotors=[],pieces=[],active='',solo='',cut='open',explode=0,dim=false,angle=0,playing=false,rate=6;
 let s,c,dirty=true,world,focus=V(),center=V(),yaw=-.73,pitch=.51,zoom=1,extent=480,width=1,height=1;
 const plane=new T.Plane(),sectionLines=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xe16924,depthTest:true}));
 const filled=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));
 filled.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= 1.0 - 0.21 * step(8.0, mod(gl_FragCoord.x + (outgoingLight.r>outgoingLight.b?1.0:-1.0)*gl_FragCoord.y, 9.0));\n#include <opaque_fragment>');
 };
 scene.add(sectionLines,filled);sectionLines.visible=filled.visible=false;
 let slicing=null,contourTimer,clipSet=[];
 function contours(){
   sectionLines.visible=filled.visible=false;
   if(!slicing||playing||!world)return;
   const lines=[],faces=[],colors=[],sections=new Map(),v=[V(),V(),V()],local=new T.Plane(),mat=new T.Matrix4(),q=V();
   world.updateMatrixWorld(true);
   world.traverseVisible(o=>{
     if(!o.isMesh||o.isInstancedMesh)return;
     const start=lines.length,geo=o.geometry,attr=geo.attributes.position,idx=geo.index?.array;
     if(!geo.boundingBox)geo.computeBoundingBox();
     local.copy(plane).applyMatrix4(mat.copy(o.matrixWorld).invert());
     if(!local.intersectsBox(geo.boundingBox))return;
     for(let i=0;i<(idx?.length||attr.count);i+=3){
       for(let j=0;j<3;j++)v[j].fromBufferAttribute(attr,idx?idx[i+j]:i+j);
       for(let k=0;k<3;k++){
         const a=v[k],b=v[(k+1)%3],x=local.distanceToPoint(a),y=local.distanceToPoint(b);
         if((x>=0)===(y>=0))continue;
         q.copy(a).lerp(b,x/(x-y)).applyMatrix4(o.matrixWorld).addScaledVector(plane.normal,-.06);
         lines.push(q.x,q.y,q.z);
       }
     }
     const id=o.userData.id;
     if(id[0]==='s'&&!id.startsWith('sp')||c.worm&&id==='g2'){
       if(!sections.has(id))sections.set(id,[]);
       for(let i=start;i<lines.length;i++)sections.get(id).push(lines[i]);
     }else sectionFill(T,lines,start,slicing,id,faces,colors);
   });
   sections.forEach((pts,id)=>sectionFill(T,pts,0,slicing,id,faces,colors));
   filled.geometry.dispose();filled.geometry=new T.BufferGeometry();
   filled.geometry.setAttribute('position',new T.Float32BufferAttribute(faces,3));
   filled.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));filled.visible=faces.length>0;
   sectionLines.geometry.dispose();sectionLines.geometry=new T.BufferGeometry();
   sectionLines.geometry.setAttribute('position',new T.Float32BufferAttribute(lines,3));
   sectionLines.visible=true;dirty=true;
 }
 function clip(axisName,amount=50,flip=false,origin=false){
   const switching=!!slicing!==!!axisName;slicing=axisName;if(switching&&world)paintSelection();clearTimeout(contourTimer);sectionLines.visible=filled.visible=false;
   if(axisName){
     const bounds=new T.Box3(),box=new T.Box3();
     world.updateMatrixWorld(true);
     world.traverseVisible(o=>{if(o.isMesh){
       if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
       bounds.union(box.copy(o.isInstancedMesh&&o.boundingBox||o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
     }});
     if(bounds.isEmpty())bounds.set(V(-1,-1,-1),V(1,1,1));
     const lo=bounds.min[axisName],hi=bounds.max[axisName],sign=flip?1:-1;
     const axle=detailShaft&&nodes['s'+detailShaft];
     const center=axle&&(axle.userData.axisOrigin||axle.position);
     const at=origin?(center?center[axisName]:0):lo+(hi-lo)*amount/100;
     plane.normal.set(0,0,0);plane.normal[axisName]=sign;plane.constant=-sign*at;
     clipSet=[plane];contourTimer=setTimeout(contours,90);
     amount=(at-lo)/(hi-lo)*100;
   }else clipSet=[];
   renderer.localClippingEnabled=!!slicing;
   for(const m of Object.values(mats)){m.clippingPlanes=clipSet;m.clipShadows=true}
   dirty=true;return amount;
 }
 const invalidate=()=>{dirty=true};
 function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);g.userData.id=p.userData.id;p.add(g);return g}
 function part(id,...pos){const g=group(world,...pos);g.userData.id=id;nodes[id]=g;return g}
 function split(g,x,y,z){pieces.push({g,base:g.position.clone(),v:V(x,y,z)});return g}
 function spin(g,j,k=1){rotors.push({g,j,k});return g}
 function mesh(p,geo,col,x=0,y=0,z=0){
   const id=p.userData.id,tag=id+col;
   if(!mats[tag]){
    const [color,metalness,roughness]=palette[col];
    mats[tag]=new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});mats[tag].userData.id=id;
   }
   const o=new T.Mesh(geo,mats[tag]);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;o.userData.id=id;p.add(o);return o;
 }
 function box(p,col,w,h,d,x,y,z){return mesh(p,new T.BoxGeometry(w,h,d),col,x,y,z)}
 function cyl(p,col,r,len,z=0,x=0,y=0,n=56){
   const o=mesh(p,new T.CylinderGeometry(r,r,Math.max(.1,len),n),col,x,y,z);o.rotation.x=PI/2;return o;
 }
 function ring(p,col,ri,ro,len,z=0){
   const a=Math.max(.01,ri), b=Math.max(a+.2,ro),h=Math.max(.1,len)/2,k=Math.min(1.1,(b-a)*.17,h*.3);
   const points=[[a,-h+k],[a+k,-h],[b-k,-h],[b,-h+k],[b,h-k],[b-k,h],[a+k,h],[a,h-k],[a,-h+k]];
   const geo=new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),72);
   const o=mesh(p,geo,col,0,0,z);o.rotation.x=PI/2;return o;
 }
 // 四个竖向紧固点共用法兰、通孔、垫圈和螺杆中心。
 function flange(p,sign,x,H){
   const profile=new T.Shape(),L=H+16;
   profile.moveTo(-11,-L);profile.lineTo(11,-L);profile.lineTo(11,L);profile.lineTo(-11,L);profile.closePath();
   for(const k of [-1,1]){
     const hole=new T.Path();hole.absarc(0,k*(H-8),3.85,0,TAU,true);profile.holes.push(hole);
   }
   mesh(p,new T.ExtrudeGeometry(profile,{depth:8,bevelEnabled:false,curveSegments:20}),'edge',x,sign>0?0:-8,0).rotation.x=-PI/2;
 }
 function tie(p,x,z,rise){
   const g=split(group(p,x,0,z),0,rise+32,0);g.rotation.x=-PI/2;
   cyl(g,'steel',3.5,27,-4);
   ring(g,'dark',3.65,7.8,1.5,8.75);cyl(g,'polish',6,5,12,0,0,6);
   const lower=split(group(p,x,0,z),0,-39,0);lower.rotation.x=-PI/2;
   ring(lower,'dark',3.65,7.8,1.5,-8.75);
   const sh=new T.Shape(),hole=new T.Path();
   for(let i=0;i<6;i++)sh[i?'lineTo':'moveTo'](6.6*Math.cos(i*PI/3),6.6*Math.sin(i*PI/3));
   sh.closePath();hole.absarc(0,0,3.65,0,TAU,true);sh.holes.push(hole);
   mesh(lower,new T.ExtrudeGeometry(sh,{depth:6,bevelEnabled:false}),'steel',0,0,-15.5);
 }
 function bolt(p,x,y,z,r,sign=1){
   cyl(p,'dark',r*1.28,1.5,z+sign*.75,x,y,20);cyl(p,'polish',r,r,z+sign*(1.5+r/2),x,y,6);
 }
 // 对渐开线两侧分段采样，直接拼接轮缘，腹板单独挖孔。
 function gear(p,u,j){
   const {m,z,r,root,seat}=u,h=(u.w||s.w)/2,alpha=Math.atan(Math.tan(PI/9)/Math.cos(u.helix||0)),rb=r*Math.cos(alpha),start=Math.max(root,rb);
   const web=j===2&&s.style==='web'&&root>seat*1.65;
   const {r:bore,t2,b:kb}=KeySeats.dimensions(seat);
   const minHub=Math.hypot(bore+t2,kb/2)+.5;
   const hub=web?Math.max(minHub,seat*.83):Math.min(root-.3,minHub+1);
   const inner=web?root-2.5*m:hub;
   if(hub>=minHub)mesh(p,KeySeats.hub(seat,hub,2*h),j===2?'gold':'polish').rotation.z=u.keyAngle||0;
   else ring(p,'red',Math.max(.5,hub-1),hub,2*h);
   const pts=[],inv=a=>Math.tan(a)-a;
   for(let k=0;k<z;k++){
     const phi=k*TAU/z;
     for(const sign of [-1,1])for(let i=-1;i<=8;i++){
       const ix=sign<0?i:7-i;
       const rho=start+(r+m-start)*Math.max(0,ix)/8;
       const t=phi+sign*(PI/(2*z)+inv(alpha)-inv(Math.acos(Math.min(1,rb/rho))));
       const a=ix===-1?root:rho;
       pts.push([a*Math.cos(t),a*Math.sin(t),inner*Math.cos(t),inner*Math.sin(t)]);
     }
   }
   const pos=[],quad=(a,b,c,d)=>pos.push(...a,...b,...c,...a,...c,...d);
   for(let i=0;i<pts.length;i++){
     const [x,y,l,t]=pts[i],[X,Y,L,U]=pts[(i+1)%pts.length];
     const twist=Math.tan(u.helix||0)/r;
     const slices=twist?Math.max(6,Math.ceil(2*h*Math.abs(twist)*26)):1;
     const at=(a,b,z)=>[a*Math.cos(z*twist)-b*Math.sin(z*twist),a*Math.sin(z*twist)+b*Math.cos(z*twist),z];
     for(let t=0;t<slices;t++){
       const lo=-h+2*h*t/slices,hi=-h+2*h*(t+1)/slices;
       quad(at(x,y,hi),at(x,y,lo),at(X,Y,lo),at(X,Y,hi));
     }
     quad([l,t,h],[L,U,h],[L,U,-h],[l,t,-h]);
     quad(at(x,y,h),at(X,Y,h),at(L,U,h),at(l,t,h));
     quad(at(x,y,-h),at(l,t,-h),at(L,U,-h),at(X,Y,-h));
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
   mesh(p,geo,j===2?'bronze':'polish');
   if(web){
     const sh=new T.Shape();sh.absarc(0,0,inner+.05,0,TAU,false);
     const hole=(x,y,r)=>{let path=new T.Path();path.absarc(x,y,r,0,TAU,true);sh.holes.push(path)};
     hole(0,hub-.3);
     for(let i=0;i<6;i++){const a=i*PI/3,r=(inner+hub)/2;hole(r*Math.cos(a),r*Math.sin(a),Math.min(r*.34,(inner-hub)*.32))}
     mesh(p,new T.ExtrudeGeometry(sh,{depth:2*h*.42,bevelEnabled:true,bevelThickness:.8,bevelSize:.8,bevelSegments:2,curveSegments:16}),'bronze',0,0,-2*h*.21);
     for(const sign of [-1,1])ring(p,'gold',inner,inner+1.5,1,sign*h);
   }
   if(root>seat/2+3)for(const sign of [-1,1])ring(p,j===2?'amber':'steel',root-2,root-.8,.45,sign*h);
 }
 function shaftSet(j){
   const x=j===1?0:c.a,sign=j===1?-1:1,u=c.axes[j],{d,b,seat,kw,kh,len}=u,H=s.span/2,w=s.w/2,o=s.offset;
   const shaft=spin(part('s'+j,x),j),gearRoot=split(part('g'+j,x,0,o),0,0,j===1?-44:44);
   const shape=spin(gearRoot,j),teeth=group(shape),phase=j===2?PI-PI/s.z2:0;
   teeth.rotation.z=phase;gear(teeth,{...u,keyAngle:-phase},j);
   const key=spin(split(part('k'+j,x,0,o),0,82,0),j);
   mesh(key,KeySeats.key(kw,kh,len),'key',0,seat/2-KeySeats.dimensions(seat).t1+kh/2,0);
   KeySeats.shaft(seat,s.w,len).forEach((geo,i)=>mesh(shaft,geo,i?'dark':'polish',0,0,o));
   for(const side of [-1,1]){
     const end=side*(H+b.B/2),edge=o+side*w;
     cyl(shaft,'steel',d/2,Math.abs(end-edge),(end+edge)/2);
   }
   ring(shaft,'steel',d/2-.1,seat/2+3,7,o-w-3.5);
   for(const side of [-1,1]){
     const e=side===1?o+w:o-w-7,edge=side*(H-b.B/2);
     if((edge-e)*side>.1)ring(shaft,'steel',d/2-.1,side===1?seat/2+1:seat/2-.5,Math.abs(edge-e),(edge+e)/2);
   }
   const end=sign*(H+38+b.B/4);cyl(shaft,'polish',d*.4,76-b.B/2,end);cyl(shaft,'dark',d*.12,1,sign*(H+76));

   const pair=part('b'+j,x);
   for(const side of [-1,1]){
     const g=split(group(pair,0,0,side*H),0,0,side*77),a=b.d/2,r=b.D/2,q=(r-a)*.26;
     ring(spin(group(g),j),'polish',a,a+q,b.B);ring(g,'steel',r-q,r,b.B);
     const cage=spin(group(g),j,.38);ring(cage,'amber',a+q+.6,r-q-.6,1.3);
     for(let i=0;i<10;i++){
       const t=i*TAU/10;mesh(cage,new T.SphereGeometry((r-a)*.24,14,10),'polish',Math.cos(t)*(a+r)/2,Math.sin(t)*(a+r)/2,0);
     }
   }
 }
 let withShaftParts=true,hovered='',showRollers=false,moveInput=()=>{},studyIds=[],detailIds=null,detailShaft=0;
 function stand(base,Y){
   const right=c.dual&&c.right,mount=group(base);
   mount.name='motorStand';
   if(right)mount.rotation.y=PI/2;
   const x=c.input.direct?0:right?c.input.C:-c.input.C;
   const frame=group(mount,x,0,(right?(c.input.direct?-378.26:-337.25):-s.span/2-(c.input.direct?76:55))-(c.input.direct?105:93));
   const radius=36+Math.sqrt(s.power)*3,top=-radius-7.5,height=Y+top-4;
   box(frame,'inner',radius*2+18,7,116,0,-Y-6.5,0);
   box(frame,'paint',radius*2+8,7,103,0,top-3.5,0);
   for(const side of [-1,1]){
     box(frame,'paint',6,height,84,side*(radius-7),-Y-3+height/2,0);
     box(frame,'blue',radius*2-14,height,5,0,-Y-3+height/2,side*34);
     for(const v of [-1,1]){
       const foot=group(frame,side*(radius-2),-Y-3,v*49);
       foot.rotation.x=-PI/2;bolt(foot,0,0,0,4);
     }
   }
 }
 function housing(){
   const a=c.dual?c.a+c.a1:c.a,H=s.span/2,B=c.axes[1].b,C=c.axes[c.dual?3:2].b;
   const stations=c.dual?[[0,B],[c.a1,c.axes[2].b],[a,C]]:[[0,B],[a,C]];
   const margin=j=>c.dual?Math.max(c.gears[j===1?1:4].r+c.gears[j===1?1:4].m+19,(j===1?B:C).D/2+20):Math.max(c.axes[j].r+c.axes[j].m+19,c.axes[j].b.D/2+20);
   const min=Math.min(-margin(1),a-margin(2)),max=Math.max(margin(1),a+margin(2));
   const W=max-min,X=(max+min)/2,D=s.span+20,Y=Math.max(margin(1),margin(2),76,(c.input.D||0)/2+6,c.dual?c.gears[2].r+s.m1+19:0),base=part('base'),lid=split(part('lid'),0,2*Y+120,0);
   stand(base,Y);
   for(const [g,sign] of [[base,-1],[lid,1]]){
     const y=sign*(Y-10)/2;
     box(g,'paint',W,10,D,X,sign*(Y-5),0);
     for(const side of [-1,1]){
       const x=X+side*(W/2-5);
       box(g,'paint',10,Y-10,D-33,x,y,0);flange(g,sign,X+side*(W/2+11),H);
       const wall=new T.Shape();wall.moveTo(min,0);
       for(const [p,b] of stations){
         wall.lineTo(p-b.D/2,0);wall.absarc(p,0,b.D/2,PI,sign>0?0:TAU,sign>0);
       }
       wall.lineTo(max,0);wall.lineTo(max,sign*(Y-10));wall.lineTo(min,sign*(Y-10));wall.closePath();
       mesh(g,new T.ExtrudeGeometry(wall,{depth:13,bevelEnabled:false,curveSegments:24}),'paint',0,0,side*H-6.5);
       for(const [l,r] of stations.map(([x,b],j)=>[j?stations[j-1][0]+stations[j-1][1].D/2+10:min,x-b.D/2-10]).concat([[a+C.D/2+10,max]])){
         if(r-l<1)continue;
         box(g,'edge',r-l,8,11,(l+r)/2,4*sign,side*(H+12));
         if(r-l>7)box(g,'blue',6,Y-18,7,(l+r)/2,sign*(Y/2-1),side*(H+10));
       }
     }
   }
   for(const side of [-1,1]){
     const x=X+side*(W/2-10);box(base,'inner',49,10,D+56,x,-Y-5,0);
     for(const v of [-1,1]){const p=group(base,x,-Y,v*(D/2+16));p.rotation.x=-PI/2;bolt(p,0,0,0,6)}
   }
   box(lid,'inner',Math.min(W*.52,130),8,86,X,Y+4,0);box(lid,'edge',Math.min(W*.5,125),4,82,X,Y+10,0);
   const plug=group(lid,X,Y+12,0);plug.rotation.x=-PI/2;cyl(plug,'steel',10,12,6);cyl(plug,'dark',13,6,13,0,0,6);
   for(const side of [-1,1]){
     for(const v of [-1,1]){
       const g=group(lid,X+side*(Math.min(W*.5,125)/2-9),Y+12,32*v);
       g.rotation.x=-PI/2;bolt(g,0,0,0,3.5);
     }
   }
   const caps=part('cap'),bolts=part('bolts');
   for(const side of [-1,1]){
     for(const j of (c.dual?[1,2,3]:[1,2])){
       const u=c.axes[j],x=stations[j-1][0];
       const reach=Math.max(6.5,u.b.B/2);
       if(c.dual){
         const mount=group(caps,x);mount.userData.shaft=j;
         const len=reach-6.5+2.2;
         ring(mount,'paint',u.b.D/2,u.b.D/2+9,len,side*(H+6.5+len/2));
         Training.endCover({group,split,ring,bolt},mount,u.b,H+(side>0?.25:0),side,(j===1?-1:j===3?1:0)===side?u.d*.4+1:0);
         continue;
       }
       const g=split(group(caps,x,0,side*(H+reach+4)),0,0,side*155);
       g.userData.shaft=j;
       if(reach>6.5)ring(g,'paint',u.b.D/2,u.b.D/2+9,reach-6.5,-side*(4+(reach-6.5)/2));
       const hole=(j===1?-1:j===stations.length?1:0)===side?u.d*.41:.1,r=u.b.D/2;
       ring(g,'blue',hole,r+9,8);ring(g,'edge',hole,r-2,5,side*6);ring(g,'dark',hole,hole+4,2,side*10);
       for(let i=0;i<6;i++)bolt(g,(r+4)*Math.cos(i*PI/3),(r+4)*Math.sin(i*PI/3),side*4,3,side);
     }
     for(const v of [-1,1]){
       tie(bolts,X+side*(W/2+11),v*(H-8),2*Y+120);
     }
   }
   floor.userData.rest=-Y-10;center.set(X,-Y*.06,-30);
 }

  function clear(g){
    g.traverse(o=>{if(!o.geometry?.userData.reference)o.geometry?.dispose();if(o.isInstancedMesh)o.dispose();if(o.isLine)o.material.dispose()});g.clear();
  }
  function helpers(){
    clear(axis);
    if(c.worm){
      const y=25+2.5*s.z2;
      const guide=(pts)=>axis.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x1455cb,depthTest:false})));
      guide([V(0,0,-s.span),V(0,0,s.span)]);guide([V(-180,y,0),V(180,y,0)]);
      guide(Array.from({length:181},(_,i)=>V(0,y+2.5*s.z2*Math.cos(i*PI/90),2.5*s.z2*Math.sin(i*PI/90))));return;
    }
    function line(ps,color){
      const obj=new T.Line(new T.BufferGeometry().setFromPoints(ps),new T.LineDashedMaterial({color,dashSize:4,gapSize:2,depthTest:false}));
      obj.computeLineDistances();obj.renderOrder=100;axis.add(obj);
    }
    if(c.dual){
      for(const u of c.gears.slice(1)){
        const x=(c.dual&&c.right)?(u.j===4?150:0):[0,0,c.a1,c.a1,c.a1+c.a][u.j];
        const z=(c.dual&&c.right)?(u.j===2?39:-18.5):u.j<3?-35:35;
        line(Array.from({length:181},(_,i)=>{
          const dx=u.r*Math.cos(i*PI/90),dy=u.r*Math.sin(i*PI/90);
          return (c.dual&&c.right)&&u.j===1?V(-97.5,dy,dx):V(x+dx,dy,z);
        }),0x005dd2);
        if((c.dual&&c.right)&&u.j===1)line([V(-400,0,0),V(0,0,0)],0xbc5300);
        else line([V(x,0,-130),V(x,0,195)],0xbc5300);
      }
      return;
    }
    for(const j of [1,2]){
      const x=j===1?0:c.a,r=c.axes[j].r;
      line(Array.from({length:181},(_,i)=>V(x+r*Math.cos(i*PI/90),r*Math.sin(i*PI/90),s.offset+s.w/2+1)),0x005dd2);
      line([V(x,0,-s.span),V(x,0,s.span+50)],0xb44c00);
    }
    line([V(0,0,0),V(c.a,0,0)],0x005dd2);
  }
  function pose(){
    // 轴的安装零位独立于齿槽相位。用总装图的齿顶相位计算啮合零位。
    const input=angle/c.input.ratio;
    moveInput(angle);
    const mid=c.worm?input/c.ratio:(c.dual&&c.right)?input/c.i1:-input/(c.dual?c.i1:c.ratio);
    const out=((c.dual&&c.right)?-1:1)*input/c.ratio;
    const phase=(c.dual&&c.right)?Machines.cadPose.slice():[0,0,0,0];
    const aligned=solo.startsWith('seat')?+solo[4]:detailShaft;
    if(c.dual&&c.right&&aligned)phase[aligned]=-Machines.keyAngle[aligned];
    for(const {g,j,k} of rotors){
      if(j===0||j===4){g.rotation.z=j===0?angle:input;continue}
      const a=k*((j===1?input:j===2?mid:out)+phase[j]);
      if((c.dual&&c.right)&&j===1)g.rotation.x=a;else g.rotation.z=a;
    }
  }
  // 仅为当前预览轴复用网格。只给被箱体等遮住的部分叠加半透明颜色。
  const highlight=new T.Group(),tint=new T.MeshBasicMaterial({color:0x178bff,transparent:true,opacity:.62,depthWrite:false,depthFunc:T.GreaterDepth});
  highlight.name='选轴预览';scene.add(highlight);
  let previewNode=null;
  function shaftId(id){
    return /^s[123]$/.test(id)?id:c?.worm&&id==='g1'?'s1':'';
  }
  function paintSelection(){
    const id=hovered||shaftId(active),node=id&&nodes[id]?.visible&&!solo&&!detailIds&&!slicing?nodes[id]:null;
    if(node!==previewNode){
      previewNode=node;highlight.clear();
      const copy=o=>{
        if(!o.isMesh)return;
        const g=new T.Mesh(o.geometry,tint);
        g.matrixAutoUpdate=g.matrixWorldAutoUpdate=false;g.matrixWorld=o.matrixWorld;
        highlight.add(g);
      };
      if(node){
        node.traverseVisible(copy);
        if(c.worm&&id==='s1')nodes.g1.traverseVisible(copy);
      }
    }
    for(const m of Object.values(mats)){
      const part=m.userData.id,err=c.issues.some(i=>i.level==='stop'&&i.id===part);
      const picked=id&&shaftId(part)===id&&!detailIds&&!solo&&!slicing;
      m.emissive.set(picked?(err?0xeb5720:0x0979e6):err?0x9e2418:hovered?0x000000:studyIds.includes(part)?0x164e88:active===part?0x073962:0x000000);
    }
    invalidate();
  }
  function preview(id){
    const next=shaftId(id);
    if(next!==hovered){hovered=next;paintSelection()}
  }
  function visible(){
    moveInput.inspect?.(detailIds?.length===1&&detailIds[0]==='coupling'&&showRollers);
    for(const [id,g] of Object.entries(nodes)){
      g.visible=detailIds?detailIds.includes(id)&&s.installed.includes(id)&&(!detailShaft||withShaftParts||shaftId(id)==='s'+detailShaft):solo.startsWith('seat')?(id==='s'+solo[4]||id==='k'+solo[4]&&s.installed.includes(id)):solo?id===solo:s.installed.includes(id)&&
        (cut==='all'||(cut==='open'&&id!=='lid'&&id!=='bolts')||(cut==='train'&&!['lid','base','cap','bolts','aux'].includes(id)));
    }
    if(nodes.cap)nodes.cap.children.forEach(o=>{o.visible=!detailShaft||o.userData.shaft===detailShaft});
    const mount=nodes.base.getObjectByName('motorStand');
    mount.visible=s.installed.includes('motor')&&!solo;
    mount.position[c.dual&&c.right?'x':'z']=-330*(solo?0:explode);
    // 分层展开。箱座先下移，避免齿轮沿轴向展开时切过箱壁。
    const amount=solo?0:explode,drop=(40-floor.userData.rest)*Math.min(1,amount*1.65);
    nodes.base.position.y=-drop;
    floor.position.y=floor.userData.rest-drop;grid.position.y=floor.position.y+.3;
    if(nodes.aux)nodes.aux.position.y=-drop;
    for(const {g,base,v} of pieces){
      const id=g.userData.id,key=id.startsWith('k');
      const shift=solo.startsWith('seat')&&key ? .48:amount;
      g.position.copy(base).addScaledVector(v,shift);
      if(id==='bolts'&&v.y<0)g.position.y-=drop;
    }
    if(slicing){clearTimeout(contourTimer);sectionLines.visible=filled.visible=false;contourTimer=setTimeout(contours,95)}
    paintSelection();
    floor.visible=!solo&&!detailIds;grid.visible=floor.visible;axis.visible=dim&&!solo&&!detailIds;invalidate();
  }
  function cameraPose(){
    const aspect=width/height,hy=extent/zoom/2;
    Object.assign(camera,{left:-hy*aspect,right:hy*aspect,bottom:-hy,top:hy});
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(2600).add(focus);
    camera.lookAt(focus);camera.updateProjectionMatrix();camera.updateMatrixWorld();invalidate();
  }
  function fit(detail=detailIds){
    world.updateMatrixWorld(true);focus.copy(center);cameraPose();
    const bounds=new T.Box3(),p=V();
    world.traverseVisible(o=>{
      if(!o.isMesh||detail&&!detail.includes(o.userData.id))return;
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      const b=o.isInstancedMesh&&o.boundingBox||o.geometry.boundingBox;
      for(let i=0;i<8;i++){
        p.set(i&1?b.min.x:b.max.x,i&2?b.min.y:b.max.y,i&4?b.min.z:b.max.z);
        bounds.expandByPoint(p.applyMatrix4(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse));
      }
    });
    if(!bounds.isEmpty()){
      const m=bounds.getCenter(V()),size=bounds.getSize(V());
      focus.add(V(m.x,m.y,0).applyQuaternion(camera.quaternion));
      extent=Math.max(size.y,size.x*height/width,25)*(solo?1.26:1.16);
    }else extent=480;
    zoom=1;cameraPose();
  }
  function view(id){
    [yaw,pitch]=({iso:(c.dual&&c.right)?[-.55,.68]:c.dual?[-.54,.68]:[-.73,.51],front:[0,0],top:[0,PI/2-.00001],side:[PI/2,0]})[id];
    fit();
  }
  function resize(){
    width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight);
    renderer.setSize(width,height,false);if(world)fit();
  }
  new ResizeObserver(resize).observe(host);resize();
  function rebuild(state,calc,reset=false){
    hovered='';playing=false;angle=0;
    if(reset||!calc.input.chain)showRollers=false;
    if(reset){detailIds=null;detailShaft=0;clip(null)}
    if(calc.dual||calc.worm){
      const ref=state.mode==='parallel'?Dual.initial('parallel'):calc.worm?Worm.initial():Dual.initial('bevel');
      const fixed=calc.worm?{...ref,z1:state.z1,z2:state.z2}:calc.right?{...ref,midKey:state.midKey,...(Math.abs(calc.nominal-150)<.01?{m2:state.m2,z3:state.z3,z4:state.z4,beta:state.beta,hand:state.hand}:{})}:{...ref,z1:state.z1,z2:state.z2,z3:state.z3,z4:state.z4,m1:state.m1,m2:state.m2,beta1:state.beta1,beta:state.beta,hand:state.hand};
      const model=calc.worm?Worm.compute(fixed):Dual.compute(fixed);
      calc={...model,input:calc.input,issues:calc.issues};
    }
    if(s?.mode!==state.mode){solo='';angle=0;for(const id of Object.keys(thumbs))delete thumbs[id]}
    if(s?.midKey!==state.midKey){delete thumbs.k2;delete thumbs.s2}
    if(!s||s.input!==state.input||s.joint!==state.joint||!calc.input.direct)delete thumbs.coupling;
    s=calc.worm?{...state,span:2*(32+2.5*state.z2),d1:30}:calc.dual?{...state,span:180,d1:20,style:'web'}:state;c=calc;
    if(world){scene.remove(world);clear(world)}
    pieces=[];nodes={};rotors=[];world=new T.Group();scene.add(world);
    const ops={part,group,split,spin,mesh,gear,cyl,ring,box,bolt};
    if((c.dual&&c.right)){
      Machines.cad({...s,m2:c.gears[3].m,z4:c.gears[4].z},c,ops);stand(nodes.base,191);
      center.set(-30,-10,25);floor.userData.rest=-201;
    }else if(c.worm){
      const {A,bottom}=Training.worm(s,c,ops);
      stand(nodes.base,57);center.set(0,A*.7,-30);floor.userData.rest=bottom-9;
    }else{
      if(c.dual)Machines.parallel(s,c,ops);else{shaftSet(1);shaftSet(2)}
      housing();
    }
    moveInput=inputDrive(s,c,ops);
    pose();helpers();visible();if(slicing)clip(slicing,50,plane.normal[slicing]>0);
    if(reset)view('iso');else fit();
  }
  function thumbnail(id){
    if(thumbs[id])return thumbs[id];
    const target=nodes[id],temp=new T.Scene(),obj=id==='bolts'?target.children[0].clone():target.clone();
    temp.environment=envTex;temp.add(rim.clone(),new T.HemisphereLight(0xffffff,0xdbeaff,1.5),obj);
    const light=new T.DirectionalLight(0xfff7e8,2);light.position.set(-2,3,4);temp.add(light);
    obj.visible=true;obj.position.set(0,0,0);
    const bounds=new T.Box3().setFromObject(obj),size=bounds.getSize(V()),r=Math.max(size.x,size.y,size.z)*.69;
    obj.position.sub(bounds.getCenter(V()));
    const cam=new T.OrthographicCamera(-r,r,r,-r,.1,3000);
    cam.position.set(-500,400,720);cam.lookAt(0,0,0);
    const rt=new T.WebGLRenderTarget(100,100,{samples:4});rt.texture.colorSpace=T.SRGBColorSpace;
    renderer.localClippingEnabled=false;renderer.setRenderTarget(rt);renderer.render(temp,cam);renderer.localClippingEnabled=!!slicing;
    const pixels=new Uint8Array(40000);renderer.readRenderTargetPixels(rt,0,0,100,100,pixels);
    renderer.setRenderTarget(null);rt.dispose();
    const cv=document.createElement('canvas');cv.width=cv.height=100;
    const ctx=cv.getContext('2d'),img=ctx.createImageData(100,100);
    for(let i=0;i<100;i++)img.data.set(pixels.subarray(i*400,i*400+400),(99-i)*400);
    ctx.putImageData(img,0,0);thumbs[id]=cv.toDataURL();invalidate();return thumbs[id];
  }
  const drawSections=segmentOverlay(host);
  let last=0;
  function draw(now){
    if(playing){angle+=TAU*rate/60*Math.min(.06,(now-last)/1000);pose();dirty=true}
    last=now;
    if(dirty&&world){renderer.render(scene,camera);drawSections(s,c,detailShaft,nodes['s'+detailShaft],camera,playing?null:slicing,width,height);dirty=false}
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
  let drag=null,hoverEvent=null;
  const ray=new T.Raycaster(),shaftBox=new T.Box3();
  function pickPart(e,hover=false){
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-rect.left)/width-1,y:1-2*(e.clientY-rect.top)/height},camera);
    // 只有射线经过轴的包围盒才检查整机遮挡。
    if(hover&&!Object.entries(nodes).some(([id,g])=>g.visible&&shaftId(id)&&ray.ray.intersectsBox(shaftBox.setFromObject(g))))return;
    const hit=ray.intersectObjects(Object.values(nodes).filter(g=>g.visible),true).find(h=>!slicing||plane.distanceToPoint(h.point)>=0);
    return hit?.object.userData.id;
  }
  function previewCanvas(){
    const e=hoverEvent;hoverEvent=null;
    if(e&&!drag&&!playing&&!solo&&!detailIds&&!slicing)preview(pickPart(e,true));
  }
  canvas.onpointerleave=()=>{hoverEvent=null;preview('')};
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{hoverEvent=null;preview('');drag={x:e.clientX,y:e.clientY,moved:0,pan:e.button!==0||e.shiftKey};canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{
    if(!drag){
      if(e.pointerType==='mouse'&&!playing&&!solo&&!detailIds&&!slicing){
        if(!hoverEvent)requestAnimationFrame(previewCanvas);
        hoverEvent=e;
      }
      return;
    }
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.moved+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;
    if(drag.pan)focus.add(V(-dx,dy,0).applyQuaternion(camera.quaternion).multiplyScalar(extent/height/zoom));
    else{yaw-=dx*.008;pitch=T.MathUtils.clamp(pitch+dy*.008,-1.55,1.55)}
    cameraPose();
  };
  canvas.onpointercancel=()=>drag=null;
  canvas.onpointerup=e=>{
    if(drag&&drag.moved<5&&!drag.pan){
      const id=pickPart(e);
      if(id)onPick(id);
    }
    drag=null;
  };
  function scale(f){zoom=T.MathUtils.clamp(zoom*f,.23,10);cameraPose()}
  canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0013))};
  function exitDetail(){
    if(!detailIds)return;
    showRollers=false;detailIds=null;detailShaft=0;pose();visible();view('iso');
  }
  return {clip,rebuild,view,fit,scale,thumbnail,exitDetail,preview,
    get withShaftParts(){return withShaftParts},
    shaftParts(flag){if(detailShaft&&flag!==withShaftParts){withShaftParts=flag;visible()}},
    get sectionShaft(){return detailShaft},get detailActive(){return !!detailIds},matchesDetail(ids){return detailIds?.some(id=>ids.includes(id))},
    get chainDetail(){return !!c.input.chain&&detailIds?.length===1&&detailIds[0]==='coupling'},
    get showRollers(){return showRollers},
    inspectChain(on){showRollers=on;visible()},
    detail(ids,j=0){
      withShaftParts=true;detailShaft=j;detailIds=ids;studyIds=ids;pose();
      if(ids[0][0]==='s'){yaw=c.dual&&c.right&&ids[0]==='s1'?-.15:-1.22;pitch=.6}
      visible();fit();
    },
    select(id){hovered='';if(id)exitDetail();active=id;studyIds=[];visible()},
    focusParts(ids){if(studyIds.join()===ids.join())return;studyIds=ids;visible()},
    show(mode,id,amount,guide){
      if(mode!==cut||id||amount||detailIds?.some(k=>!s.installed.includes(k)))exitDetail();
      const entering=id.startsWith('seat')&&solo!==id;
      cut=mode;solo=id;explode=amount;dim=guide;
      if(entering){
        const j=Number(id[4]);angle=0;
        yaw=(c.dual&&c.right)&&j===1?-.15:-1.22;pitch=.6;pose();
      }
      pose();visible();fit()
    },
    play(flag,rpm){rate=rpm;playing=flag;invalidate();if(slicing)contours()},
    step(deg){angle+=deg*PI/180;pose();invalidate();if(slicing)contours()},
    reset(){angle=0;pose();invalidate();if(slicing)contours()},
    picture(){renderer.render(scene,camera);return canvas.toDataURL('image/png')},
    get angle(){return angle}
  };
}
