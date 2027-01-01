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
    ev('''()=>{
      const before=THREE.Scene.prototype.onBeforeRender;
      THREE.Scene.prototype.onBeforeRender=function(...args){
        if(this.getObjectByName('选轴预览')){window.viewScene=this;window.viewCamera=args[2]}
        before.apply(this,args);
      };
      window.shownParts=()=>{
        bench.picture();
        const ids=new Set();
        viewScene.traverseVisible(m=>{if(m.isMesh&&m.userData.id)ids.add(m.userData.id)});
        return [...ids].sort();
      };
      window.highlighted=()=>{
        bench.picture();
        const meshes=viewScene.getObjectByName('选轴预览').children;
        const ids=new Set();
        viewScene.traverseVisible(m=>{if(m.isMesh&&meshes.some(x=>x.matrixWorld===m.matrixWorld))ids.add(m.userData.id)});
        return [...ids].sort();
      };
    }''')
    x,y=ev('''()=>{
      startCase('demo',false);action('cut:train');action('view:top');bench.picture();
      const r=$('view').getBoundingClientRect();
      const p=new THREE.Vector3(c.a,0,s.span/2+45).project(viewCamera);
      return [r.left+(1+p.x)*r.width/2,r.top+(1-p.y)*r.height/2]
    }''')
    page.mouse.move(x,y)
    page.wait_for_timeout(300)
    assert ev("!active&&highlighted().includes('s2')"),ev('highlighted()')
    page.mouse.move(12,12)
    assert not ev('highlighted()')
    for mode in ['demo','parallel','worm','bevel']:
        ev('m=>startCase(m,false)',mode)
        for j in range(1,ev('c.axes.length')):
            row=page.locator('[data-part="s'+str(j)+'"]')
            row.hover()
            assert 's'+str(j) in ev('highlighted()'),(mode,j)
            row.click()
            page.locator('#rightnav').hover()
            assert 's'+str(j) in ev('highlighted()')
            assert ev("!$('editor').textContent.includes('零件设计手册')&&!$('editor').textContent.includes('查看键槽')")
            assert ev("""!!$('sectionFields')&&!$('sectionFields').closest('details').open"""),(mode,j)
            page.locator('#shaftSection > summary').click()
            assert ev("tab==='params'&&$('shaftParts').checked&&!!planeAxis&&bench.detailActive")
            assert 'b'+str(j) in ev('shownParts()')
            page.locator('#shaftParts').uncheck()
            expected=['g1','s1'] if mode=='worm' and j==1 else ['s'+str(j)]
            assert ev('shownParts()')==expected,(mode,j,ev('shownParts()'))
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
            page.locator('#shaftParts').check()
            assert 'b'+str(j) in ev('shownParts()')
            click('tab:learn')
            assert ev("""!$('sectionFields')&&!$('editor').querySelector('input,select,[data-do^="segment:"],[data-do^="locate:"],[data-do^="keyCut:"]')&&$('editor').textContent.includes('逐段看定位')&&!planeAxis""")
        print(mode,'选轴、显隐、投影和长度反算通过')
    ev("action('part:s2');action('locate:2')")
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
    assert ev("s.span2===173.74&&bench.sectionShaft===2&&planeAxis==='y'&&tab==='params'")
    page.locator('#shaftParts').uncheck()
    click('keyCut:2')
    assert ev("planeAxis==='x'&&!bench.withShaftParts&&$('segmentLength').value==='16'")
    click('undo')
    assert ev("planeAxis==='x'&&!bench.withShaftParts&&$('segmentLength').value==='12.5'")
    click('axial:2')
    assert ev("planeAxis==='y'&&bench.sectionShaft===2")
    click('seat:2')
    assert ev("solo==='seat2'&&!planeAxis")
    click('axial:2')
    assert ev("!solo&&planeAxis==='y'&&bench.sectionShaft===2")
    page.locator('#shaftSection > summary').click()
    assert ev("!planeAxis&&!bench.detailActive&&!$('shaftSection').open")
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
