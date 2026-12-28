"""离线单页课程设计，含两种外传动的模型、就地选配和报告。"""
from preview import *
with sync_playwright() as p:
 for channel in sys.argv[1:] or ['chrome','msedge']:
    b=p.chromium.launch(channel=channel,args=['--enable-unsafe-swiftshader'])
    pg=b.new_page(offline=True,viewport={'width':1440,'height':900})
    pg.set_default_timeout(6500)
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('console',lambda e:errors.append(e.text[:220]) if e.type=='error' else None)
    pg.goto((root.parent/'齿研台-交付版'/'齿研台.html').as_uri())
    ev=pg.evaluate
    def click(k):pg.locator('[data-do="'+k+'"]').first.click()
    def field(k):return pg.locator('[data-field="'+k+'"]')
    def shot(name):
        if channel!='chrome':return
        pg.wait_for_timeout(240)
        pg.screenshot(path=str(root/(name+'.png')))
    for m in ['bevel','demo','parallel']:
        click('model:'+m)
        click('cut:train')
        click('jump:1')
        if m=='bevel':shot('锥斜直联')
        for d in ['belt','chain']:
            field('input').select_option(d)
            assert ev("!modal.open && !c.stop && s.input==='"+d+"' && document.querySelectorAll('.calcStep').length===6")
            assert ev("document.querySelector('#editor').scrollWidth<=document.querySelector('#editor').clientWidth")
            click('play');pg.wait_for_timeout(220);assert ev("bench.angle>0")
            click('reset')
            if m=='bevel' or (m=='demo' and d=='belt'):shot(m+d)
            if d=='belt':
                click('detail:motor,coupling')
                field('dLarge').fill('140');field('dLarge').press('Enter')
                assert ev("s.dLarge===140 && c.input.D===140 && lastStep===1")
                click('undo')
                assert ev('s.dLarge===135')
            click('jump:2')
            click('choose')
            assert ev('!modal.open && proposals.length>0')
            click(('apply:' if m=='demo' else 'pair:')+'0')
            assert ev('!modal.open && Math.abs(c.err)<=s.tol && !c.stop')
            click('jump:3')
            before=ev('c.outputT')
            field('etaBearing').fill('98');field('etaBearing').press('Enter')
            assert ev('c.outputT')<before and ev('lastStep===3')
            if m=='bevel':shot('效率分配')
            click('undo')
            click('jump:4')
            if m=='bevel':
                field('midKey').select_option('22')
                click('detail:s2,b2,k2')
                shot('中间轴复核')
            click('jump:5')
            click('report')
            assert ev("['输入传动与功率分配','轴系与连接校核',c.input.name].every(x=>$('preview').innerText.includes(x))")
            click('close')
            click('jump:1')
        print(channel,m,'PASS')
    assert not errors,errors
    b.close()
