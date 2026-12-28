from preview import *
with sync_playwright() as p:
 page=openpage(p)
 # 只在测试页捕获实际渲染场景，不在产品中暴露调试接口。
 page.evaluate("""()=>{
  const render=THREE.Scene.prototype.onBeforeRender;
  THREE.Scene.prototype.onBeforeRender=function(...args){
    if(this.children.some(o=>o.isGridHelper||o.type==='GridHelper'))window.sample=this;
    render.apply(this,args)
  };
  window.inspectModel=()=>{
    bench.picture();
    let mesh=[];
    sample.traverseVisible(o=>{if(o.isMesh&&o.userData.id)mesh.push(o)});
    function depths(id,x,z,dir=-1){
     const ray=new THREE.Raycaster(new THREE.Vector3(x,-500*dir,z),new THREE.Vector3(0,dir,0));
     return ray.intersectObjects(mesh.filter(o=>o.userData.id===id),false).map(t=>t.point.y);
    }
    return {mesh,depths};
  };
 }""")
 for model in ['demo','parallel','bevel']:
    page.evaluate('m=>startCase(m,false)',model)
    status=page.evaluate("""()=>{
      action('cut:all');bench.reset();
      const {mesh,depths}=inspectModel(),holes=[];
      if(!c.right||!c.dual){
        let rods=mesh.filter(o=>o.userData.id==='bolts'&&o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop===3.5);
        if(rods.length!==4)throw Error('tie rods missing');
        rods.forEach(o=>{
          const {x,z}=o.getWorldPosition(new THREE.Vector3());
          for(let k=0;k<8;k++){
            const i=x+3.51*Math.cos(Math.PI*k/4),j=z+3.51*Math.sin(Math.PI*k/4);
            for(const id of ['lid','base']){
              if(depths(id,i,j).some(y=>Math.abs(y)<8.1))throw Error('穿模 '+id);
            }
          }
          for(const id of ['lid','base'])if(!depths(id,x+6,z).some(y=>Math.abs(Math.abs(y)-8)<.01))throw Error('缺少支承面');
          holes.push([x,z]);
        });
      }
      if(c.dual&&c.right){
        for(let raw of Object.keys(ReferenceMeshes)){
          const id=+raw;
          if(!(id>=171&&id<=219||id>=285&&id<=303||id>=327&&id<=411))continue;
          const o=mesh.find(o=>o.geometry.userData.reference===id);
          const p=o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld);
          const vertical=id<327,axial=id>=363&&id<=375;
          const dir=new THREE.Vector3(axial?1:0,vertical?-1:0,vertical||axial?0:-Math.sign(p.z));
          const ids=vertical?[3,9]:[id<345?129:id<363?117:id<381?135:id<399?111:123];
          const walls=mesh.filter(o=>ids.some(k=>o.geometry.userData.reference===k));
          const length=o.geometry.boundingBox.getSize(new THREE.Vector3()).length();
          const ray=new THREE.Raycaster(p.clone().addScaledVector(dir,-length/2),dir,0,length);
          if(ray.intersectObjects(walls,false).length)throw Error('原图紧固件与安装孔错位 '+id);
          holes.push(id);
        }
        if(holes.length!==28)throw Error('紧固件检查不全');
      }
      return [mesh.length,holes]
    }""")
    print(model,status)
    for j in range(1,3 if model=='demo' else 4):
        page.evaluate("j=>{action('part:k'+j);action('remove:k'+j)}",j)
        result=page.evaluate("""j=>{
           const {mesh,depths}=inspectModel();
           if(c.dual&&c.right){
             const centers=[null,[-97,0],[0,-18.5],[150,-18.5]];
             const [x,z]=centers[j];
             return [depths('s'+j,x,z)[0],c.axes[j].seat/2];
           }
           const x=c.dual?[0,0,c.a1,c.a1+c.a][j]:j===1?0:c.a;
           const z=c.dual?(j===3?35:-35):s.offset;
           const seat=c.axes[j].seat;
           return [depths('s'+j,x,z)[0],seat/2];
        }""",j)
        print('  slot',j,result)
        assert result[1]-result[0]>2
        page.evaluate("j=>action('install:k'+j)",j)
    # 轴系旋转前后，各组几何半径必须稳定，套筒不能飞出。
    result=page.evaluate("""()=>{
      action('cut:train');bench.reset();const {mesh}=inspectModel();
      const ctr=()=>mesh.map(o=>{const v=o.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(o.matrixWorld);return [v.x,v.y,v.z]});
      const before=ctr();bench.step(137);bench.picture();const after=ctr();
      return Math.max(...after.map(([x,y,z],i)=>Math.hypot(x-before[i][0],y-before[i][1],z-before[i][2])));
    }""")
    print('  max displacement',result)
    assert result<80
    for input_mode in ['direct','belt','chain']:
        measured=page.evaluate("""input=>{
          change({input});action('cut:train');
          const {mesh}=inspectModel();
          const motor=mesh.find(o=>o.userData.id==='motor'&&o.geometry.parameters?.radiusTop===9).parent;
          const shaft=mesh.find(o=>o.userData.id==='s1'&&(!c.dual||!c.right||o.geometry.userData.modifiedReference===57)).parent;
          const k=c.dual&&c.right?'x':'z',a=shaft.rotation[k];
          bench.step(45);
          return [motor.rotation.z,(shaft.rotation[k]-a)*c.input.ratio]
        }""",input_mode)
        assert all(abs(x-.78539816)<1e-6 for x in measured),measured
    if model=='bevel':
        pinion=page.evaluate('''()=>{
          action('cut:train');bench.reset();
          const {mesh}=inspectModel();
          const ray=new THREE.Raycaster(new THREE.Vector3(-45,0,0),new THREE.Vector3(-1,0,0));
          const at=(id,y)=>{ray.ray.origin.y=y;return ray.intersectObjects(mesh.filter(o=>o.userData.id===id),false)[0]?.point.x};
          return [at('s1',0),at('s1',8),at('sp1',0),at('sp1',-17),at('g1',-17)];
        }''')
        print('轴端盲孔、螺钉与挡板',pinion)
        assert all(abs(a-b)<.1 for a,b in zip(pinion,[-92.26,-71.26,-57.68,-64.18,-69.18]))
        for size in [14,22,24,25]:
            depths=page.evaluate("""midKey=>{
               change({midKey});bench.reset();
               const {depths}=inspectModel();
               return [0,9,11.5,12.2,-12.2,12.7].map(delta=>depths('s2',0,38+delta)[0]);
            }""",size)
            print('short key seat',size,depths)
            assert depths[0]<16 and (depths[1]<16)==(size>18) and (depths[2]<16)==(size>=24)
            assert all((y<16)==(size==25) for y in depths[3:5]) and depths[5]>15.8
 print('Geometry PASS')
