import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 960, 'height': 540}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    for i,x in enumerate((13460, 13880, 14380, 14820, 15060)):
        pg.goto(f'http://localhost:4173/?x={x}&notut'); time.sleep(2); pg.keyboard.press('Space'); time.sleep(3.5)
        pg.screenshot(path=f'shots/tv4-{i}.png')
    print(errs[:5]); b.close()
