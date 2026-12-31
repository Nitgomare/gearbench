from preview import *
with sync_playwright() as p:
 page=openpage(p,1366,820)
 page.set_default_timeout(4000)
 def click(n):page.locator('[data-do="'+n+'"]').first.click()
 def shot(n):
    page.wait_for_timeout(400)
    page.screenshot(path=str(screenshots/(n+'.png')))
 shot('一级')
 click('part:k2');click('remove:k2');shot('键槽')
 click('model:bevel');shot('锥斜')
 click('cut:train');shot('锥斜传动')
 click('part:k2');click('remove:k2');shot('原件槽')
 click('model:parallel');shot('展开')
 click('cut:train');shot('展开传动')

