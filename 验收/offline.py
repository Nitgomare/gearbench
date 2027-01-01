from preview import *
import json,sys
out=root.parent/'齿研台-交付版'
with sync_playwright() as p:
 for browser_name in sys.argv[1:] or ['msedge','chrome']:
    print(browser_name)
    b=p.chromium.launch(channel=browser_name,args=['--enable-unsafe-swiftshader'])
    context=b.new_context(offline=True,viewport={'width':1440,'height':900})
    pg=context.new_page();pg.set_default_timeout(4500)
    err=[];external=[]
    pg.on('pageerror',lambda e:err.append(str(e)))
    pg.on('console',lambda m:print(m.text[:240]) if m.type=='error' else None)
    pg.on('request',lambda q:external.append(q.url) if q.url.startswith('http') else None)
    pg.goto((out/'齿研台.html').as_uri())
    ev=pg.evaluate
    def click(n):pg.locator('[data-do="'+n+'"]').first.click()
    pg.wait_for_timeout(600)
    assert ev("typeof bench==='object' && $('view').querySelector('canvas')!==null && c.complete"),err
    pg.screenshot(path=str(screenshots/'交付预览.png'))
    click('diagram');click('load');pg.locator('#trial').fill('15')
    pg.screenshot(path=str(screenshots/'偏载.png'))
    click('applyOffset');assert ev('s.offset===15 && c.right>c.left')
    click('compare');click('markRef')
    click('left:library');click('catalog');click('stock:2:6306')
    assert ev('s.b2===6306 && baseline.b2===6206')
    click('compare');click('clearRef');click('close')
    click('play');pg.wait_for_timeout(400);assert ev('bench.angle>0')
    pg.reload();click('draft');assert ev('s.offset===15 && s.b2===6306')
    pg.set_viewport_size({'width':1024,'height':768})
    for case in sorted((out/'课堂案例').glob('*.json')):
        pg.locator('#upload').set_input_files(case)
        pg.wait_for_timeout(250)
        print(case.name,ev('[s.mode,c.stop,c.warn]'))
        if case.name.startswith('01'):
            click('choose');click('apply:0');assert ev('c.complete && c.n===480')
        if case.name.startswith('02'):
            assert ev('c.stop===4')
            click('tab:check')
            for i in range(4):click('fix:0')
            assert ev('c.complete')
        if case.name.startswith('03'):assert ev('c.warn===6 && c.axes[1].life<s.hours')
        if case.name.startswith('04'):assert ev('c.complete')
        if case.name.startswith('05'):assert ev('c.right && c.warn===1 && c.issues[0].id==="k2" && c.original')
        if case.name.startswith('08'):
            assert ev("s.bearing2==='6011'&&s.bearing3==='6012'&&c.stop===1&&Math.abs(c.ratio-6.7)<1e-9")
            assert ev("E.compute({...s,m1:3}).issues.some(t=>t.id==='g2'&&t.msg.includes('输出轴'))")
            assert ev("E.compute({...s,m1:3,m2:3}).complete")
        if case.name.startswith('07'):assert ev('c.worm && c.complete && c.n===72 && c.temp<s.oilLimit')
        if case.name.startswith('06'):assert ev('c.dual && !c.right && c.complete')
    pg.locator('#upload').set_input_files(next((out/'课堂案例').glob('04*.json')))
    pg.locator('[data-field="z1"][value="25"]').wait_for()
    click('report');pg.locator('#notes').fill('定轴距下采用模数 3 mm 的 25 齿与 75 齿齿轮，输出转速达到目标。')
    with pg.expect_download() as outdoc:click('export')
    outdoc.value.save_as(exports/'报告样例.html')
    pg2=context.new_page();pg2.goto((exports/'报告样例.html').as_uri())
    assert pg2.locator('img').evaluate('e=>e.naturalWidth>0')
    pg2.close();click('close')
    pg.locator('#upload').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':b'{"version":1}'})
    pg.wait_for_timeout(200);assert ev('c.complete && s.z1===25')
    assert not err and not external,(err,external)
    print('PASS offline');b.close()
