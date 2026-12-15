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
 const sun=new T.DirectionalLight(0xfff8ec,2.1),rim=new T.DirectionalLight(0xe3f4ff,1.8);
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
 function bolt(p,x,y,z,r,sign=1){
   cyl(p,'dark',r*1.28,1.5,z+sign*.75,x,y,20);cyl(p,'polish',r,r,z+sign*(1.5+r/2),x,y,6);
 }
 // 对渐开线两侧分段采样，直接拼接轮缘，腹板单独挖孔。
 function gear(p,u,j){
   const {m,z,r,root,seat}=u,h=s.w/2,alpha=PI/9,rb=r*Math.cos(alpha),start=Math.max(root,rb);
   const web=j===2&&s.style==='web'&&root>seat*1.65;
   const hub=Math.min(root-1,seat*.83),inner=web?root-2.5*m:Math.min(seat/2,root-1);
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
     quad([x,y,h],[x,y,-h],[X,Y,-h],[X,Y,h]);quad([l,t,h],[L,U,h],[L,U,-h],[l,t,-h]);
     quad([x,y,h],[X,Y,h],[L,U,h],[l,t,h]);quad([x,y,-h],[l,t,-h],[L,U,-h],[X,Y,-h]);
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
   mesh(p,geo,j===2?'bronze':'polish');
   if(web){
     const sh=new T.Shape();sh.absarc(0,0,inner+.05,0,TAU,false);
     const hole=(x,y,r)=>{let path=new T.Path();path.absarc(x,y,r,0,TAU,true);sh.holes.push(path)};
     hole(0,hub-.3);
     for(let i=0;i<6;i++){const a=i*PI/3,r=(inner+hub)/2;hole(r*Math.cos(a),r*Math.sin(a),Math.min(r*.34,(inner-hub)*.32))}
     mesh(p,new T.ExtrudeGeometry(sh,{depth:s.w*.42,bevelEnabled:true,bevelThickness:.8,bevelSize:.8,bevelSegments:2,curveSegments:16}),'bronze',0,0,-s.w*.21);
     ring(p,'gold',seat/2,hub,s.w);for(const sign of [-1,1])ring(p,'gold',inner,inner+1.5,1,sign*h);
   }
   if(root>seat/2+3)for(const sign of [-1,1])ring(p,j===2?'amber':'steel',root-2,root-.8,.45,sign*h);
 }
 function shaftSet(j){
   const x=j===1?0:c.a,sign=j===1?-1:1,u=c.axes[j],{d,b,seat,kw,kh,len}=u,H=s.span/2,w=s.w/2,o=s.offset;
   const shaft=spin(part('s'+j,x),j),gearRoot=split(part('g'+j,x,0,o),0,0,j===1?-44:44);
   gear(spin(gearRoot,j),u,j);
   const key=spin(split(part('k'+j,x,0,o),0,82,0),j);
   box(key,'key',kw,kh,len-kw,0,seat/2,0);
   for(const side of [-1,1])cyl(key,'key',kw/2,kh,side*(len-kw)/2,0,seat/2).rotation.x=0;
   cyl(shaft,'steel',d/2,s.span+b.B);ring(shaft,'polish',d/2-.1,seat/2,s.w,o);
   ring(shaft,'steel',d/2-.1,seat/2+3,7,o-w-3.5);
   for(const side of [-1,1]){
     const e=side===1?o+w:o-w-7,edge=side*(H-b.B/2);
     if((edge-e)*side>.1)ring(shaft,'steel',d/2-.1,side===1?seat/2+1:seat/2-.5,Math.abs(edge-e),(edge+e)/2);
   }
   const end=sign*(H+41);cyl(shaft,'polish',d*.4,70,end);cyl(shaft,'dark',d*.12,1,end+sign*35);
   box(shaft,'dark',d*.18,2,25,0,d*.39,end+sign*17);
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
 function drive(){
   const H=s.span/2,radius=36+Math.sqrt(s.power)*3;
   const motor=split(part('motor',0,0,-H-181),0,0,-210);
   cyl(motor,'blue',radius,111);
   for(let k=0;k<24;k++){const t=k*PI/12;box(motor,'edge',2.5,7,91,-Math.sin(t)*(radius+2),Math.cos(t)*(radius+2),0).rotation.z=t}
   for(const side of [-1,1]){
     cyl(motor,'paint',radius+2,8,side*55);cyl(motor,'blue',radius-4,9,side*62);cyl(motor,'edge',radius*.62,6,side*69);
     for(let i=0;i<6;i++)bolt(motor,(radius-10)*Math.cos(i*PI/3),(radius-10)*Math.sin(i*PI/3),side*67,3,side);
   }
   cyl(spin(group(motor),1),'polish',9,33,88);
   box(motor,'paint',39,19,40,0,radius+10,0);box(motor,'edge',43,3,43,0,radius+20,0);
   for(let i of [-1,1])box(motor,'paint',radius*1.95,7,17,0,-radius-4,34*i);
   const coupling=spin(split(part('coupling',0,0,-H-76),0,0,-110),1),r=Math.max(s.d1*.4,9)+12;
   for(const side of [-1,1]){
     ring(coupling,'steel',side<0?9:s.d1*.4,r-5,19,side*10);ring(coupling,'dark',side<0?9:s.d1*.4,r+4,7,side*5);
   }
   if(s.joint==='pin')cyl(coupling,'red',r+1,3);
   for(let i=0;i<6;i++)bolt(coupling,r*Math.cos(i*PI/3),r*Math.sin(i*PI/3),8.5,3);
 }
 function housing(){
   const a=c.a,H=s.span/2,B=c.axes[1].b,C=c.axes[2].b;
   const margin=j=>Math.max(c.axes[j].r+c.axes[j].m+19,c.axes[j].b.D/2+20);
   const min=Math.min(-margin(1),a-margin(2)),max=Math.max(margin(1),a+margin(2));
   const W=max-min,X=(max+min)/2,D=s.span+20,Y=Math.max(margin(1),margin(2),66),base=part('base'),lid=split(part('lid'),0,2*Y+95,-50);
   const mount=group(base,0,0,-H-181);
   const radius=36+Math.sqrt(s.power)*3,top=-radius-7.5,height=Y+top-5;
   box(mount,'inner',radius*2+18,7,116,0,-Y-6.5,0);
   box(mount,'paint',radius*2+8,7,103,0,top-3.5,0);
   for(const side of [-1,1]){
     box(mount,'paint',6,height,84,side*(radius-7),-Y-3+height/2,0);
     box(mount,'blue',radius*2-14,height,5,0,-Y-3+height/2,side*34);
     for(const v of [-1,1]){
       const foot=group(mount,side*(radius-2),-Y-3,v*49);
       foot.rotation.x=-PI/2;bolt(foot,0,0,0,4);
     }
   }
   box(mount,'inner',4,height,76,0,-Y-3+height/2,0);
   base.userData.mountName='motorStand';mount.name='motorStand';
   for(const [g,sign] of [[base,-1],[lid,1]]){
     const y=sign*(Y-6)/2;
     box(g,'paint',W,10,D,X,sign*(Y-5),0);
     for(const side of [-1,1]){
       const x=X+side*(W/2-5);
       box(g,'paint',10,Y-6,D,x,y,0);box(g,'edge',16,8,D+20,x+side*5,4*sign,0);
       const wall=new T.Shape();wall.moveTo(min,0);
       for(const [p,b] of [[0,B],[a,C]]){
         wall.lineTo(p-b.D/2,0);wall.absarc(p,0,b.D/2,PI,sign>0?0:TAU,sign>0);
       }
       wall.lineTo(max,0);wall.lineTo(max,sign*(Y-4));wall.lineTo(min,sign*(Y-4));wall.closePath();
       mesh(g,new T.ExtrudeGeometry(wall,{depth:13,bevelEnabled:false,curveSegments:24}),'paint',0,0,side*H-6.5);
       for(const [l,r] of [[min,-B.D/2-10],[B.D/2+10,a-C.D/2-10],[a+C.D/2+10,max]]){
         if(r-l<1)continue;
         box(g,'edge',r-l,8,11,(l+r)/2,4*sign,side*(H+12));
         box(g,'blue',6,Y-15,7,(l+r)/2,sign*(Y/2+1),side*(H+9));
       }
     }
   }
   for(const side of [-1,1]){
     const x=X+side*(W/2-10);box(base,'inner',49,10,D+42,x,-Y-5,0);
     for(const v of [-1,1]){const p=group(base,x,-Y,v*(D/2+10));p.rotation.x=-PI/2;bolt(p,0,0,0,6)}
   }
   box(lid,'inner',Math.min(W*.52,130),8,86,X,Y+4,0);box(lid,'edge',Math.min(W*.5,125),4,82,X,Y+10,0);
   const plug=group(lid,X,Y+12,0);plug.rotation.x=-PI/2;cyl(plug,'steel',10,12,6);cyl(plug,'dark',13,6,13,0,0,6);
   for(const side of [-1,1]){
     for(const v of [-1,1]){
       const g=group(lid,X+side*(Math.min(W*.5,125)/2-9),Y+12,32*v);
       g.rotation.x=-PI/2;bolt(g,0,0,0,3.5);
     }
   }
   const caps=part('cap'),bolts=split(part('bolts'),0,2*Y+135,-50);
   for(const side of [-1,1]){
     for(const j of [1,2]){
       const u=c.axes[j],x=j===1?0:a,g=split(group(caps,x,0,side*(H+13)),0,0,side*143);
       const hole=(j===1?-1:1)===side?u.d*.41:.1,r=u.b.D/2;
       ring(g,'blue',hole,r+9,8);ring(g,'edge',hole,r-2,5,side*6);ring(g,'dark',hole,hole+4,2,side*9);
       for(let i=0;i<6;i++)bolt(g,(r+4)*Math.cos(i*PI/3),(r+4)*Math.sin(i*PI/3),side*4,3,side);
     }
     for(const v of [-1,1]){
       const g=group(bolts,X+side*(W/2+5),0,v*(H-8));g.rotation.x=-PI/2;
       cyl(g,'steel',3.5,26);bolt(g,0,0,8,6);cyl(g,'dark',6,6,-11,0,0,6);
     }
   }
   floor.position.y=-Y-10;grid.position.y=-Y-9.7;center.set(X,-Y*.06,-30);
 }

  function clear(g){
    g.traverse(o=>{o.geometry?.dispose();if(o.isLine)o.material.dispose()});g.clear();
  }
  function helpers(){
    clear(axis);
    function line(ps,color){
      const obj=new T.Line(new T.BufferGeometry().setFromPoints(ps),new T.LineDashedMaterial({color,dashSize:4,gapSize:2,depthTest:false}));
      obj.computeLineDistances();obj.renderOrder=100;axis.add(obj);
    }
    for(const j of [1,2]){
      const x=j===1?0:c.a,r=c.axes[j].r;
      line(Array.from({length:181},(_,i)=>V(x+r*Math.cos(i*PI/90),r*Math.sin(i*PI/90),s.offset+s.w/2+1)),0x005dd2);
      line([V(x,0,-s.span),V(x,0,s.span+50)],0xb44c00);
    }
    line([V(0,0,0),V(c.a,0,0)],0x005dd2);
  }
  function pose(){
    for(const {g,j,k} of rotors)g.rotation.z=k*(j===1?angle:PI-PI/s.z2-angle/c.ratio);
  }
  function visible(){
    for(const [id,g] of Object.entries(nodes)){
      g.visible=solo?id===solo:s.installed.includes(id)&&
        (cut==='all'||(cut==='open'&&id!=='lid'&&id!=='bolts')||(cut==='train'&&!['lid','base','cap','bolts'].includes(id)));
    }
    nodes.base.getObjectByName('motorStand').visible=s.installed.includes('motor')&&!solo;
    for(const item of pieces)item.g.position.copy(item.base).addScaledVector(item.v,solo?0:explode);
    for(const m of Object.values(mats)){
      const id=m.userData.id,err=c.issues.some(i=>i.level==='stop'&&i.id===id);
      m.emissive.set(err?0x9e2418:active===id?0x073962:0x000000);
    }
    floor.visible=!solo;grid.visible=!solo;axis.visible=dim&&!solo;invalidate();
  }
  function cameraPose(){
    const aspect=width/height,hy=extent/zoom/2;
    Object.assign(camera,{left:-hy*aspect,right:hy*aspect,bottom:-hy,top:hy});
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(2600).add(focus);
    camera.lookAt(focus);camera.updateProjectionMatrix();camera.updateMatrixWorld();invalidate();
  }
  function fit(){
    world.updateMatrixWorld(true);focus.copy(center);cameraPose();
    const bounds=new T.Box3(),p=V();
    world.traverseVisible(o=>{
      if(!o.isMesh)return;
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      const b=o.geometry.boundingBox;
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
    [yaw,pitch]=({iso:[-.73,.51],front:[0,0],top:[0,PI/2-.00001],side:[PI/2,0]})[id];
    fit();
  }
  function resize(){
    width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight);
    renderer.setSize(width,height,false);if(world)fit();
  }
  new ResizeObserver(resize).observe(host);resize();
  function rebuild(state,calc,reset=false){
    playing=false;s=state;c=calc;
    if(world){scene.remove(world);clear(world)}
    pieces=[];nodes={};rotors=[];world=new T.Group();scene.add(world);
    drive();shaftSet(1);shaftSet(2);housing();pose();helpers();visible();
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
    renderer.setRenderTarget(rt);renderer.render(temp,cam);
    const pixels=new Uint8Array(40000);renderer.readRenderTargetPixels(rt,0,0,100,100,pixels);
    renderer.setRenderTarget(null);rt.dispose();
    const cv=document.createElement('canvas');cv.width=cv.height=100;
    const ctx=cv.getContext('2d'),img=ctx.createImageData(100,100);
    for(let i=0;i<100;i++)img.data.set(pixels.subarray(i*400,i*400+400),(99-i)*400);
    ctx.putImageData(img,0,0);thumbs[id]=cv.toDataURL();invalidate();return thumbs[id];
  }
  let last=0;
  function draw(now){
    if(playing){angle+=TAU*rate/60*Math.min(.06,(now-last)/1000);pose();dirty=true}
    last=now;
    if(dirty&&world){renderer.render(scene,camera);dirty=false}
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
  let drag=null;
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,moved:0,pan:e.button!==0||e.shiftKey};canvas.setPointerCapture(e.pointerId)};
  canvas.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.moved+=Math.abs(dx)+Math.abs(dy);drag.x=e.clientX;drag.y=e.clientY;
    if(drag.pan)focus.add(V(-dx,dy,0).applyQuaternion(camera.quaternion).multiplyScalar(extent/height/zoom));
    else{yaw-=dx*.008;pitch=T.MathUtils.clamp(pitch+dy*.008,-1.55,1.55)}
    cameraPose();
  };
  canvas.onpointercancel=()=>drag=null;
  canvas.onpointerup=e=>{
    if(drag&&drag.moved<5&&!drag.pan){
      const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster();
      ray.setFromCamera({x:2*(e.clientX-rect.left)/width-1,y:1-2*(e.clientY-rect.top)/height},camera);
      const hit=ray.intersectObjects(Object.values(nodes).filter(g=>g.visible),true)[0];
      if(hit)onPick(hit.object.userData.id);
    }
    drag=null;
  };
  function scale(f){zoom=T.MathUtils.clamp(zoom*f,.23,10);cameraPose()}
  canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0013))};
  return {rebuild,view,fit,scale,thumbnail,
    select(id){active=id;visible()},
    show(mode,id,amount,guide){cut=mode;solo=id;explode=amount;dim=guide;visible();fit()},
    play(flag,rpm){rate=rpm;playing=flag},
    step(deg){angle+=deg*PI/180;pose();invalidate()},
    reset(){angle=0;pose();invalidate()},
    picture(){renderer.render(scene,camera);return canvas.toDataURL('image/png')},
    get angle(){return angle}
  };
}

