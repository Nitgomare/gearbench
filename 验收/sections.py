"""离线验收。检查各轴的投影、段长反算、求解和撤销。"""
from preview import *

with sync_playwright() as pw:
    page=openpage(pw,1366,768)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto((root.parent/'齿研台-交付版'/'齿研台.html').as_uri())
    page.set_default_timeout(8000)
    ev=page.evaluate
    def click(k):
        page.locator('[data-do="'+k+'"]').first.click()
    for mode in ['demo','parallel','worm','bevel']:
        ev('m=>startCase(m,false)',mode)
        for j in range(1,ev('c.axes.length')):
            ev('j=>action("part:s"+j)',j)
            assert ev("""!!$('sectionFields')&&!$('sectionFields').closest('details').open"""),(mode,j)
            ev('action("tab:learn")')
            assert ev("""!$('sectionFields')&&!$('editor').querySelector('input,select,[data-do^="segment:"]')&&$('editor').textContent.includes('逐段看定位')""")
            ev('j=>action("locate:"+j)',j)
            page.wait_for_timeout(420)
            assert ev("""j=>{
              const buttons=[...document.querySelectorAll('.shaftMarks button')];
              const rows=shaftRows(j);
              if(buttons.length!==rows.length||!buttons.every(b=>{
                const r=b.getBoundingClientRect();
                return document.elementFromPoint(r.x+12,r.y+12)===b;
              }))return false;
              const original=s;
              try{
                for(const [i,r] of rows.entries()){
                  if(!r.kind){if(r.l!==c.axes[j].b.B)return false;continue}
                  const patch=editSection(j,i,r.l+1);
                  s=E.validate({...s,...patch});c=E.compute(s);
                  if(shaftRows(j).some((t,k)=>Math.abs(t.l-rows[k].l-(i===k?1:0))>1e-6))return false;
                  s=original;c=E.compute(s);
                }
              }finally{s=original;c=E.compute(s)}
              return true
            }""",j),(mode,j)
        print(mode,'投影和长度反算通过')
    ev("action('part:s2');action('tab:learn');action('locate:2')")
    click('segment:2,3')
    assert ev('''tab==="params"&&active==="s2"&&$('sectionFields').closest('details').open&&$('segmentLength').value==="12.5"''')
    page.locator('#segmentLength').fill('16')
    click('length:2,3')
    assert ev("s.span2===173.74&&s.second===-14.75&&s.where2===46.25&&shaftRows(2)[3].l===16")
    assert ev("parse(JSON.parse(JSON.stringify(snap()))).state.span2===173.74")
    page.wait_for_timeout(480)
    assert ev('bench.sectionShaft===2&&planeAxis==="y"')
    page.screenshot(path=str(screenshots/'七段定位与编辑.png'))
    click('undo')
    assert ev('s.span2===170.24')
    ev("startCase('bevel',false);action('part:s2')")
    page.locator('summary',has_text='轴段长度').click()
    page.locator('#sectionFields [data-do="segment:2,0"]').click()
    assert ev("!$('segmentLength')&&$('sectionFields').textContent.includes('标准宽度')")
    page.locator('#sectionFields [data-do="segment:2,3"]').click()
    page.locator('#segmentLength').fill('16')
    page.locator('#segmentLength').press('Enter')
    assert ev("s.span2===173.74&&!bench.detailActive&&!planeAxis&&tab==='params'")
    click('tab:learn')
    assert ev("!$('segmentLength')&&$('editor').textContent.includes('中部轴环')")
    ev("startCase('bevel',false)")
    click('solve')
    for k in ['journal2','z1','bearing2','m1']:
        page.locator('[data-lock="'+k+'"]').check()
    click('solveRun')
    assert ev('solutions[0].patch.midKey===22 && s.midKey===14')
    click('usePlan:0')
    assert ev('s.midKey===22&&c.complete')
    click('undo')
    assert ev('s.midKey===14')
    click('solve')
    assert ev("document.querySelectorAll('[data-lock]:checked').length===4")
    ev("document.querySelectorAll('[data-lock]').forEach(b=>b.checked=true)")
    click('solveRun')
    assert ev("!solutions.length&&s.midKey===14&&$('contents').textContent.includes('中间轴平键强度不足')")
    click('close')
    assert not errors,errors
    print('段长编辑、求解、冲突提示和撤销通过')
    page.context.browser.close()
