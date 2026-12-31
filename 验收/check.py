from preview import *
import json,math,re
with sync_playwright() as p:
 page=openpage(p,1366,768)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_default_timeout(7000)
 ev=page.evaluate
 def click(a):page.locator('[data-do="'+a+'"]').first.click()
 def shot(name):
    page.wait_for_timeout(350)
    page.screenshot(path=str(screenshots/(name+'.png')))
 def field(k,v):
    el=page.locator('[data-field="'+k+'"]')
    if el.evaluate('e=>e.tagName')=='INPUT':
      el.fill(str(v));el.press('Enter')
    else:el.select_option(str(v))
 def start(name):
    click('new');click('start:'+name)
    if ev('modal.open'):click('close')
 def status():return ev('[s.mode,c.stop,c.warn,s.installed.length,run]')
 assert status()==['demo',0,0,14,False]
 click('cut:all');shot('整机')
 click('cut:train');click('dim');shot('传动链')
 click('play');page.wait_for_timeout(500);assert ev('bench.angle')>0
 click('play');click('step');click('reverse');click('reset');click('dim')
 click('cut:open');click('part:b2');click('solo');shot('轴承')
 click('bearings');click('bearing:6306');assert ev('s.b2')==6306
 click('undo');assert ev('s.b2')==6206
 click('redo');assert ev('s.b2')==6306
 click('overview');field('power',6);assert abs(ev('c.T')-38.9998)<.02
 field('z1',-5);assert ev('s.z1')==20
 start('task');print(status());click('play');assert not ev('run');shot('任务')
 click('choose');click('apply:0');assert ev('c.complete&&c.n===480&&c.a===150')
 start('fix');assert ev('c.stop')==4
 click('tab:check')
 for i in range(4):click('fix:0')
 assert ev('c.complete')
 start('empty');assert ev('s.installed.length')==0
 page.locator('[data-part="motor"]').drag_to(page.locator('#stage'),target_position={'x':30,'y':80})
 assert ev('s.installed.includes("motor")')
 for a in ev('ids.slice(1)'):
    click('part:'+a);click('install:'+a)
 assert ev('c.complete');shot('搭建')
 click('part:k2');click('remove:k2');assert ev('c.stop')==1
 click('undo');click('tab:learn');shot('原理')
 click('diagram');click('close')
 page.locator('#explode').fill('65');shot('爆炸')
 click('play');assert ev('run&&explode===0')
 click('report');page.locator('#notes').fill('轴系与选型 <script>window.BAD=true</script>')
 shot('报告')
 for a in ['export','csv','save','shot']:
    if a=='save':click('close')
    with page.expect_download() as dl:click(a)
    file=dl.value
    path1=exports/file.suggested_filename
    file.save_as(path1)
    print(a,path1.stat().st_size)
    if a=='save':scheme=path1
    if a=='export':
      pg=page.context.new_page();pg.goto(path1.as_uri());assert not pg.evaluate('window.BAD');assert pg.locator('img').evaluate('e=>e.naturalWidth>0');pg.close()
 start('task')
 page.locator('#upload').set_input_files(scheme)
 assert ev('s.mode==="empty"&&c.complete&&note.includes("选型")')
 for a in ev('ids'):
    click('part:'+a);click('tab:learn');click('tab:params')
 for w,h in [(1280,720),(1024,768),(390,850)]:
    page.set_viewport_size(dict(width=w,height=h))
    page.wait_for_timeout(150)
    print(w,ev('[document.body.scrollWidth,document.body.clientWidth, ...["tools","transport","editor","tree","meters"].map(k=>[$(k).scrollWidth,$(k).clientWidth])]'))
 assert not errors,errors
 print('PASS')

