import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 960, 'height': 540}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    for i,x in enumerate((12250, 12560, 12800)):
        pg.goto(f'http://localhost:4173/?x={x}&notut'); time.sleep(2); pg.keyboard.press('Space'); time.sleep(1.2)
        pg.screenshot(path=f'shots/sg-{i}.png')
    print(errs); b.close()
