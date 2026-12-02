import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 960, 'height': 540}); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    S="game.scene.getScenes(true).find(s=>'turnPhis' in s && s.player)"
    pg.goto('http://localhost:4173/?x=12330&notut'); time.sleep(2); pg.keyboard.press('Space'); time.sleep(0.3)
    pg.evaluate(f"(()=>{{const s={S};s.time.timeScale=0.5;s.tweens.timeScale=0.5}})()")
    for i in range(16):
        pg.screenshot(path=f'shots/f5-{i:02d}.png', clip={'x':0,'y':250,'width':960,'height':290}); time.sleep(0.45)
    print(errs); b.close()
