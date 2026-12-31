"""三种机型离线装配、运动、选配、撤销、方案和报告回归。"""
from preview import *
import json
prod=root.parent/'齿研台-交付版'/'齿研台.html'
with sync_playwright() as p:
 for channel in sys.argv[1:] or ['chrome','msedge']:
    errors=[]
    browser=p.chromium.launch(channel=channel,args=['--enable-unsafe-swiftshader'])
    ctx=browser.new_context(offline=True,viewport={'width':1440,'height':900})
    page=ctx.new_page()
    page.set_default_timeout(6500)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda msg:errors.append(msg.text[:200]) if msg.type=='error' else None)
    page.on('request',lambda req:errors.append(req.url[:100]) if req.url.startswith('http') else None)
    page.goto(prod.as_uri())
    ev=page.evaluate
    def click(a):
        page.locator('[data-do="'+a+'"]').first.click()
    def shot(name):
        page.wait_for_timeout(300)
        if channel=='chrome':page.screenshot(path=str(screenshots/(name+'.png')))
    def start(m):
        click('new');click('start:'+m)
        if ev('modal.open'):click('close')
    def phase():
        return ev('[s.mode,c.stop,c.warn,s.installed.length,run]')
    def value(key,val):
        el=page.locator('[data-field="'+key+'"]')
        if el.evaluate('e=>e.tagName')=='SELECT':el.select_option(str(val))
        else:el.fill(str(val));el.press('Enter')
    assert ev('document.querySelectorAll("#models button").length===4')
    for model,name,amount in [('demo','一级直齿',14),('bevel','二级锥斜',23),('parallel','二级展开',22)]:
        click('model:'+model)
        assert phase()==[model,0,int(model=='bevel'),amount,False],phase()
        if model=='bevel':
            value('midKey',22)
            assert ev('c.complete')
            click('jump:0')
        assert ev('document.querySelectorAll(".node").length===ids.length')
        shot(name)
        click('play');page.wait_for_timeout(430)
        assert ev('run&&bench.angle>0')
        click('play');click('step');click('reset')
        assert ev('!run&&bench.angle===0')
        click('cut:train');click('dim');click('view:top');shot(name+'辅助')
        click('dim');click('view:iso');click('cut:all')
        page.locator('#explode').fill('74');shot(name+'拆解')
        click('reset');click('cut:open')
        for j in range(1,3 if model=='demo' else 4):
            key='k'+str(j)
            click('part:'+key);click('remove:'+key)
            assert ev('c.stop===1 && solo==="seat'+str(j)+'" && !run')
            if j==2:shot(name+'键槽')
            click('play');assert ev('!run')
            click('tab:params');click('install:'+key)
            assert ev('c.complete&&bench.angle===0')
        if model=='demo':continue
        click('overview');click('diagram');click('close')
        click('compare');click('markRef')
        if model=='bevel':
            assert ev('c.original && c.i1===2.5 && c.i2===3.9')
            value('beta',19)
            assert ev('!c.original && c.stop>0')
            click('solveBeta');assert ev('c.original&&c.complete')
            value('hand',-1);assert ev('!c.original && c.gears[3].helix<0&&c.gears[4].helix>0')
            click('original')
        else:
            value('z2',65);assert ev('c.warn>0 && s.z2===65')
        click('choose');click('pair:0')
        assert ev('!c.stop && Math.abs(c.err)<=s.tol')
        click('compare');click('clearRef');click('close')
        click('tab:check');click('formula');click('close')
        for item in ev('ids'):
            click('part:'+item);click('tab:learn');click('tab:params')
        click('overview');click('removeAll')
        assert ev('s.installed.length===0 && c.stop>0')
        for k in ev('ids'):
            click('part:'+k);click('install:'+k)
        assert ev('!c.stop')
        click('undo');assert ev('s.installed.length===ids.length-1')
        click('redo');assert ev('s.installed.length===ids.length')
        click('report')
        page.locator('#notes').fill('两级传动试验')
        with page.expect_download() as dl:click('export')
        fn=exports/(name+'报告.html')
        dl.value.save_as(fn)
        report=ctx.new_page();report.goto(fn.as_uri())
        assert report.locator('img').evaluate('img=>img.naturalWidth>0')
        assert '两级传动试验' in report.inner_text('body')
        assert '中间轴' in report.inner_text('body')
        report.close();click('close')
        with page.expect_download() as dl:click('save')
        state=ev('JSON.stringify(s)')
        click('model:demo');click('model:'+model)
        assert ev('JSON.stringify(s)')==state
        start('demo')
        page.locator('#upload').set_input_files(dl.value.path())
        page.locator('#models [data-do="model:'+model+'"].on').wait_for()
        assert ev('JSON.stringify(s)')==state
        print(channel,name,'PASS')
    assert not errors,errors
    browser.close()
