from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,time
root=Path(__file__).resolve().parent
screenshots=root/'结果'/'截图'
exports=root/'结果'/'导出'
for folder in (screenshots,exports):
    folder.mkdir(parents=True,exist_ok=True)
path=root.parent/'齿研台'/'index.html'
def openpage(p,w=1440,h=900):
    browser=p.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
    page=browser.new_context(viewport=dict(width=w,height=h)).new_page()
    page.on('pageerror',lambda e:print('ERROR',e,e.stack))
    page.on('console',lambda m:print(m.type,m.text[:250]) if m.type in ['error','warning'] else None)
    page.goto(path.as_uri())
    page.wait_for_timeout(800)
    return page
if __name__=='__main__':
 with sync_playwright() as p:
    page=openpage(p,*map(int,sys.argv[1:3]))
    print(page.evaluate('()=>[typeof bench,document.querySelectorAll("canvas").length,document.querySelectorAll(".node").length]'))
    page.screenshot(path=str(screenshots/'首页.png'))
