"""从实际渲染网格测量定位面。运行 python 验收/seats.py，可加 --offline 检查交付页。"""
from preview import *

with sync_playwright() as pw:
    page=openpage(pw,1550,1030)
    if '--offline' in sys.argv:
        page.goto((root.parent/'齿研台-交付版'/'齿研台.html').as_uri())
    page.evaluate("""()=>{
      const render=THREE.Scene.prototype.onBeforeRender;
      THREE.Scene.prototype.onBeforeRender=function(...args){
        if(this.children.some(m=>m.type==='GridHelper'))window.model=this;
        render.apply(this,args);
      };
      window.checkChain=()=>{
        bench.picture();
        const wheels=[],pts=[],matrix=new THREE.Matrix4(),u=c.input;
        model.traverseVisible(o=>{
          if(o.userData.sprocket)wheels.push(o);
          if(o.name==='滚子')for(let i=0;i<o.count;i++){
            o.getMatrixAt(i,matrix);
            pts.push(new THREE.Vector3().setFromMatrixPosition(matrix).applyMatrix4(o.matrixWorld));
          }
        });
        if(wheels.length!==2||pts.length!==u.links||pts.length%2)throw Error('链节数或链轮数量不符');
        const err=Math.max(...pts.map((v,k)=>Math.abs(v.distanceTo(pts[(k+1)%pts.length])/s.pitch-1)));
        if(err>.015)throw Error('链节误差 '+err);
        for(const wheel of wheels){
          const z=wheel.userData.sprocket,r=s.pitch/(2*Math.sin(Math.PI/z));
          let count=0;
          for(const v of pts){
            const p=wheel.worldToLocal(v.clone());
            if(Math.abs(p.z)>.001||p.length()<r-.002)throw Error('链轮位置异常 '+[z,p.z,p.length(),r]);
            if(Math.abs(p.length()-r)<.0002){
              const q=Math.atan2(p.y,p.x)*z/(2*Math.PI);
              if(Math.abs(q-Math.round(q))>.001)throw Error('滚子未落齿槽 '+[z,q]);
              count++;
            }
          }
          if(count<z*.3)throw Error('包角不足');
        }
        return err;
      };
      // 沿平键中心向外测轴槽底、键顶、毂槽顶，再沿切向测两侧工作面。
      window.checkKeys=(isolated=0)=>{
        bench.picture();
        const V=THREE.Vector3, sets={};
        model.traverseVisible(o=>{if(o.isMesh&&o.userData.id)(sets[o.userData.id]??=[]).push(o)});
        const gaps=[];
        for(const [g,j,z,r,w,h,t] of [[1,1,-97,13,8,7,4],[2,2,38,20,12,8,5],[3,2,-18.5,20,12,8,5],[4,3,-16.5,30,18,11,7]]){
          if(isolated&&isolated!==j)continue;
          const origin=j===1?new V(z,0,0):new V(j===3?150:0,0,z);
          const shaft=j===1?new V(1,0,0):new V(0,0,1);
          const phase=isolated?0:Machines.cadPose[j]+[0,2.12154,2.61943,-1.42505][j];
          const delta=bench.angle/c.input.ratio*[0,1,1/c.i1,-1/c.ratio][j];
          const up=new V(0,1,0).applyAxisAngle(shaft,phase+delta);
          const side=up.clone().cross(shaft);
          const at=(id,y,dir,expected)=>{
            const p=origin.clone().addScaledVector(up,y);
            const hit=new THREE.Raycaster(p,dir).intersectObjects(sets[id],false)[0];
            if(!hit||Math.abs(hit.distance-expected)>.04)
              throw Error('gear '+g+' / '+id+' @ '+y+' expected '+expected+' measured '+hit?.distance);
            return hit.distance;
          };
          const top=r-t+h,key='k'+j,hub='g'+g;
          at('s'+j,r,up.clone().negate(),t);
          at(key,r,up.clone().negate(),t);
          const crown=at(key,r,up,top-r);
          const gap=at(hub,0,up,top+(j===3?.4:.3))-r-crown;
          gaps.push(gap.toFixed(2));
          for(const sign of [-1,1]){
            const dir=side.clone().multiplyScalar(sign);
            at('s'+j,r-2,dir,w/2);at(key,r-2,dir,w/2);
            at(hub,r+1,dir,w/2);at(key,r+1,dir,w/2);
          }
          if(isolated){
            const plane=sets[hub][0].material.clippingPlanes[0];
            if(!plane||Math.abs(plane.distanceToPoint(origin))>.01)throw Error('剖面偏离轴心 '+j);
          }
        }
        return gaps;
      };
      window.checkSeats=mode=>{
        startCase(mode==='replacement'?'bevel':mode,false);
        if(mode==='replacement')change({hand:-1});
        action('cut:train');bench.reset();bench.picture();
        const sets={},V=THREE.Vector3;
        model.traverseVisible(m=>{
          if(!m.isMesh||!m.userData.id)return;
          const id=m.userData.id;
          (sets[id]??=[]).push(m);
          const n=m.geometry.userData.reference;
          if(n)sets['part'+n]=[m];
        });
        const matches=[];
        // 轴向两侧相向发射射线，命中面必须重合。另检查整个套筒没有伸入轮孔。
        function contact(left,right,x,y,z,radii,axis='z'){
          for(const [id,dir] of [[left,1],[right,-1]]){
            const meshes=sets[id];
            if(!meshes?.length)throw Error('missing '+id);
            if(id.startsWith('sp')||['part69','part75','part87','part93'].includes(id)){
              for(const m of meshes){
                const box=new THREE.Box3().setFromObject(m,true);
                if((box.max[axis]-z)*dir>.03||(box.min[axis]-z)*dir>.03)
                  throw Error(id+' 穿过端面 '+z);
              }
            }
            for(const r of radii)for(const a of [-.45,3.5]){
              const p=new V(x+r*Math.cos(a),y+r*Math.sin(a),z+dir*5);
              if(axis==='x')p.set(z+dir*5,y+r*Math.sin(a),r*Math.cos(a));
              const ray=new THREE.Raycaster(p,new V().setComponent(axis==='x'?0:2,-dir));
              const hit=ray.intersectObjects(meshes,false)[0];
              if(!hit||Math.abs(hit.point[axis]-z)>.03||Math.abs(hit.face.normal.clone().transformDirection(hit.object.matrixWorld)[axis])<.99)
                throw Error([id,z,r,a,hit?.point[axis]].join(' / '));
            }
          }
          matches.push(left+'→'+right+' @ '+z);
        }
        if(c.worm)contact('g2','sp2',0,125,27,[26.3,26.9],'x');
        else if(c.dual&&c.right){
          if(mode==='replacement'&&sets.part159)throw Error('未使用替换轮');
          contact('part105','g1',0,0,-119.26,[17,19],'x');
          contact('part45','part87',0,0,-81.5,[18,19]);
          contact('part87','part69',0,0,-61.5,[17,19]);
          contact('part69','g3',0,0,-48.5,[20.5,23.5]);
          contact('g3','s2',0,0,11.5,[20.5,22.5]);
          contact('s2','g2',0,0,25.5,[20.5,22.5]);
          contact('g2','part93',0,0,54.5,[20.5,23.5]);
          contact('part93','part33',0,0,70.5,[18,19]);
          contact('part21','part75',150,0,-65.5,[25,29]);
          contact('part75','g4',150,0,-54.5,[30.5,34.5]);
          contact('g4','s3',150,0,17.5,[30.5,33.5]);
        }else if(c.dual){
          // 中间轴同一工位包含左右两只套筒，按厚度方向分开。
          for(const side of [-1,1])sets['sp2_'+side]=sets.sp2.filter(m=>m.getWorldPosition(new V()).z*side>0);
          contact('sp1','g1',0,0,-52,[12.8,13.4]);
          contact('sp2_-1','g2',c.a1,0,-52,[17.8,18.4]);
          contact('g3','sp2_1',c.a1,0,56,[17.8,18.4]);
          contact('g4','sp3',c.a1+c.a,0,56,[22.8,23.4]);
        }else{
          for(const j of [1,2]){
            const r=c.axes[j].seat/2;
            contact('g'+j,'s'+j,j===1?0:c.a,0,s.w/2,[r+.1,r+.28]);
          }
        }
        return matches;
      }
    }""")
    for mode in ['demo','parallel','worm','bevel','replacement']:
        print(mode,page.evaluate("mode=>checkSeats(mode)",mode))
        if mode in ('bevel','replacement'):
            print(mode,'键顶间隙',page.evaluate('checkKeys()'))
            page.evaluate('bench.step(137);checkKeys();bench.reset()')
            for j in (1,2,3):
                page.evaluate("j=>{action('keyCut:'+j);checkKeys(j)}",j)
                if mode=='bevel' and j==3:
                    page.wait_for_timeout(600)
                    page.locator('#view').screenshot(path=str(screenshots/'输出轴键槽.png'))
                page.evaluate("action('cut:train');checkKeys()")
        if mode=='bevel':
            for j in (2,3):
                page.evaluate("""j=>{
                  action('part:s'+j);action('tab:learn');action('locate:'+j);bench.scale(j===2?1.38:1.45)
                }""",j)
                page.wait_for_timeout(600)
                page.locator('#view').screenshot(path=str(screenshots/('套筒修正'+str(j)+'.png')))
    for mode,pitch in zip(['demo','parallel','bevel','worm'],[9.525,12.7,15.875,19.05]):
        print(mode,'链节最大相对误差',page.evaluate("""([m,pitch])=>{
          startCase(m,false);change({input:'chain',pitch,teethA:17,teethB:44,spacing:200});action('chainView');
          return Math.max(...[0,13,124,-291].map(t=>{bench.step(t);return checkChain()}))
        }""",[mode,pitch]))
    page.context.browser.close()
