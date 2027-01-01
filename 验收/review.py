from preview import *
from collections import Counter
import math, struct

def mesh(data, width):
    n,=struct.unpack_from('<I',data,80)
    assert len(data)==84+50*n
    edges=Counter()
    volume=0
    heights=set()
    for face in struct.iter_unpack('<12fH',data[84:]):
        normal,a,b,c=face[:3],face[3:6],face[6:9],face[9:12]
        assert abs(math.hypot(*normal)-1)<1e-5
        for u,v in ((a,b),(b,c),(c,a)):
            edges[u,v]+=1
            heights.add(u[2])
        cross=[(b[i]-a[i])*(c[j]-a[j])-(c[i]-a[i])*(b[j]-a[j]) for i,j in [(1,2),(2,0),(0,1)]]
        assert sum(x*y for x,y in zip(normal,cross))>0
        volume+=sum(x*y for x,y in zip(a,cross))/6
    assert volume>0 and min(heights)==-width/2 and max(heights)==width/2
    assert all(k==1 and edges[v,u]==1 for (u,v),k in edges.items())
    return n

with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
    page=b.new_context(offline=True,viewport={'width':1366,'height':800}).new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(5500)
    page.goto((root.parent/'齿研台-交付版'/'齿研台.html').as_uri())
    ev=page.evaluate
    def click(action):page.locator('[data-do="'+action+'"]').first.click()
    ev("startCase('parallel',false)")
    click('part:s2')
    click('critical:2')
    assert ev("selectedSegment(2)===4&&$('sectionReview').open&&!!document.querySelector('.shaftMarks .current.weak')")
    field=page.locator('[data-field="kfB25"]')
    field.fill('8')
    field.press('Enter')
    assert ev("s.kfB25===8&&c.complete&&Review.assess(s,c,2).lowest<1.8")
    page.locator('summary',has_text='整机疲劳条件').click()
    page.locator('[data-field="fatigueMode"]').select_option('参与校核')
    assert ev("!c.complete&&c.issues.some(t=>t.title.includes('疲劳'))&&stressReport().includes('1.11')")
    click('undo')
    click('undo')
    assert ev("s.kfB25===2.8&&s.fatigueMode==='仅试算'&&c.complete")
    ev("startCase('parallel',false)")
    before=ev('Solver.metrics(s,c).life')
    click('solve')
    page.locator('#priority').select_option('life')
    page.locator('[data-lock="power"]').check()
    click('solveRun')
    click('usePlan:0')
    assert ev('c.complete && Solver.metrics(s,c).life')>before
    click('undo')
    assert ev('Solver.metrics(s,c).life')==before
    for mode,gears in [('demo',[1,2]),('parallel',[1,2,3,4]),('bevel',[3,4]),('worm',[])]:
        ev('mode=>startCase(mode,false)',mode)
        if mode in ('bevel','worm'):
            click('part:g1')
            assert page.locator('[data-do^="gearSTL:"]').count()==0
        for j in gears:
            click('part:g'+str(j))
            page.locator('summary',has_text='导出圆柱齿轮').click()
            def getfile(ext):
                with page.expect_download() as d:click('gear'+ext+':'+str(j))
                assert d.value.suggested_filename.endswith('.'+ext.lower())
                return Path(d.value.path()).read_bytes()
            dxf=getfile('DXF').decode('ascii').splitlines()
            assert dxf.count('LWPOLYLINE')==2 and dxf[-1]=='EOF' and 'KEYWAY' in dxf
            assert all(dxf[i+9:i+11]==['70','1'] for i,v in enumerate(dxf) if v=='LWPOLYLINE')
            print(mode,j,mesh(getfile('STL'),ev('i=>c.dual?c.gears[i].w:s.w',j)))
    assert not errors,errors
    b.close()
    print('PASS offline review, undo, ranking and watertight gears')
