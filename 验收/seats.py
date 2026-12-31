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
        if mode=='bevel':
            for j in (2,3):
                page.evaluate("""j=>{
                  action('part:s'+j);action('tab:learn');action('locate:'+j);bench.scale(j===2?1.38:1.45)
                }""",j)
                page.wait_for_timeout(600)
                page.locator('#view').screenshot(path=str(screenshots/('套筒修正'+str(j)+'.png')))
    page.context.browser.close()
