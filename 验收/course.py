"""以离线交付页检查三种案例、手册、可动剖面、输入选型及回算。"""
from preview import *
with sync_playwright() as driver:
 for channel in sys.argv[1:] or ['chrome','msedge']:
    browser=driver.chromium.launch(channel=channel,args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(offline=True,viewport={'width':1366,'height':768})
    page.set_default_timeout(9000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text[:180]) if e.type=='error' else None)
    page.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith('http') else None)
    page.goto((root.parent/'齿研台-交付版'/'齿研台.html').as_uri())
    ev=page.evaluate
    def click(key):page.locator('[data-do="'+key+'"]').first.click()
    def field(k):return page.locator('[data-field="'+k+'"]').first
    def shot(n):
        page.wait_for_timeout(350)
        if channel=='chrome':page.screenshot(path=str(screenshots/(n+'.png')))
    for mode in ['parallel','bevel','worm']:
        click('model:'+mode)
        assert ev('!c.stop && !document.body.innerText.includes("undefined")')
        assert ev("""()=>{
          for(const id of ids){
            active=id;
            if(/undefined|NaN|Infinity/.test(params()+handbook()+spec(s,c,id)))return false;
          }
          active='';return !/undefined|NaN|Infinity/.test(coursePage()+reportHTML().replace(/src="data:[^"]+"/g,""));
        }""")
        if mode=='worm':
            ev('''()=>{
              const old=THREE.Scene.prototype.onBeforeRender;
              THREE.Scene.prototype.onBeforeRender=function(...args){
                if(this.children.some(o=>o.type==='GridHelper'))window.crossScene=this;
                return old.apply(this,args);
              };
            }''')
        click('cut:train')
        shot(mode+'传动链')
        if mode=='worm':
            result=ev('''()=>{
              bench.picture();
              const sets={};
              crossScene.traverseVisible(m=>{if(m.isMesh&&m.userData.id)(sets[m.userData.id]??=[]).push(m)});
              const top=(id,x,z)=>new THREE.Raycaster(new THREE.Vector3(x,450,z),new THREE.Vector3(0,-1,0)).intersectObjects(sets[id],false)[0]?.point.y;
              const io=['g1','g2'].map(id=>sets[id][0]);
              const before=io.map(o=>o.getWorldQuaternion(new THREE.Quaternion()));
              const contact=[top('s1',0,-183),top('s2',0,0),top('k2',0,0)];
              bench.step(45);bench.picture();
              return [...contact,...io.map((o,i)=>o.getWorldQuaternion(new THREE.Quaternion()).angleTo(before[i])*180/Math.PI)];
            }''')
            assert all(abs(a-b)<.1 for a,b in zip(result,[8,145,155,45,2.25])),result
            click('reset')
        click('part:s2');click('tab:learn');click('locate:2')
        assert ev('!!planeAxis && bench.detailActive && !$("planeBox").hidden')
        shot(mode+'定位')
        click('keyCut:2')
        assert ev('planeAxis===(c.worm?"z":"x") && planeZero')
        click('slice:x');page.locator('#planeSlider').fill('45');click('slice:flip')
        assert ev('planeFlip && planeAxis==="x" && +$("planeSlider").value===45')
        click('slice:off');click('tab:params')
        field('shoulder2').fill('4.5');field('shoulder2').press('Enter')
        assert ev("s.shoulder2===4.5&&segments(2).includes('肩高 4.5')&&segments(2).includes('Ø'+f(s.seat2+9,1))")
        click('undo')
        field('journal2').select_option('35')
        assert ev('c.issues.some(t=>t.id==="b2"&&t.level==="stop")')
        click('match:2');assert ev('c.axes[2].b.d===35')
        click('undo');click('undo')
        click('overview');click('jump:0')
        field('taskType').select_option('带式输送机')
        field('dutyMode').select_option('按班制折算')
        field('years').fill('10');field('years').press('Enter')
        assert ev('Math.abs(s.goal-60000*1.25/(Math.PI*200))<1e-8&&s.hours===24000')
        ev("m=>startCase(m,false)",mode)
        if mode=='worm':
            click('part:g1');click('remove:g1')
            assert ev("!has('s1')&&!has('g1')&&c.stop>0")
            click('install:g1');assert ev("has('s1')&&has('g1')&&c.complete")
            click('overview');click('jump:1')
            for choice in ['belt','chain','direct']:
                field('input').select_option(choice)
                click('play');page.wait_for_timeout(300);assert ev('run&&bench.angle>0');click('reset')
                click('jump:2');click('choose');click('wormFit:0')
                assert ev('!c.stop && Math.abs(c.err)<=s.tol')
                click('jump:1')
            click('compare');click('close');click('diagram');click('close')
            click('report');assert '热平衡' in page.locator('#preview').inner_text();click('close')
        assert not errors,errors
        print(mode,channel,'PASS',flush=True)
    for mode in ['demo','bevel','parallel','worm']:
        ev("m=>startCase(m,false)",mode)
        limits=ev("[s.bend,s.contact,s.press,s.shear]")
        click('part:g2')
        gear='铸铝铁青铜' if mode=='worm' else '40Cr 调质'
        field('wheelMat' if mode=='worm' else 'gearMat2').select_option(gear)
        click('part:k2')
        field('keyMat2').select_option('45 钢调质')
        if mode in ('bevel','parallel'):
            field('keyMatLow').select_option('40Cr 调质')
            assert ev("Plan.material(s,'k2').includes('低速侧 40Cr 调质')")
        click('overview')
        field('keyMat').select_option('40Cr 调质')
        assert ev("Plan.material(s,'k1')==='40Cr 调质' && Plan.material(s,'k2').includes('45 钢调质')")
        assert ev("[s.bend,s.contact,s.press,s.shear]")==limits
        assert ev("Plan.material(s,'g2')")==gear
        assert ev("bomHead.includes('材料') && bomRows().every(r=>r.length===4)")
        click('report')
        report=page.locator('#preview').inner_text()
        assert gear in report and '45 钢调质' in report
        click('close')
        assert not errors,errors
    print('materials',channel,'PASS',flush=True)
    browser.close()
