import time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 960, 'height': 540}); logs=[]
    pg.on('console', lambda m: logs.append(m.text))
    S="game.scene.getScenes(true).find(s=>'turnPhis' in s && s.player)"
    pg.goto('http://localhost:4173/?x=14820&notut&debug'); time.sleep(2); pg.keyboard.press('Space'); time.sleep(0.5)
    pg.evaluate(f"(()=>{{const s={S}; s.cool.on('change',(v,d,r)=>console.log('COOL',v,d,r))}})()")
    for k in range(30):
        n = pg.evaluate(f"(()=>{{const s={S}; return s.movers.getChildren().filter(m=>m.texture.key==='shoppers' && m.body.enable).map(m=>Math.round(m.x))}})()")
        if n and n[0] < 15150: break
        time.sleep(0.5)
    st = pg.evaluate(f"(()=>{{const s={S}; const d=s.movers.getChildren().find(m=>m.texture.key==='shoppers'); s.player.body.reset(d.x+4, s.floorY-62); s.player.body.setVelocity(-64, 120); return [d.x, d.body.x, d.body.width, s.player.frozen, s.player.invulnerable, s.player.body.x, s.player.body.width]}})()")
    print(st)
    time.sleep(0.4)
    st2 = pg.evaluate(f"(()=>{{const s={S}; const d=s.movers.getChildren().find(m=>m.texture.key==='shoppers'); const f=s.movers.getChildren().find(m=>m.texture.key==='cm-flatbed'); return [Math.round(s.player.x), Math.round(d.x), 'dadGhost', d.getData('ghost'), 'boxGhost', f && f.getData('ghost')]}})()")
    print(st2)
    pg.screenshot(path='shots/tv6.png')
    print([l for l in logs if 'COOL' in l or 'cool' in l][:6]); b.close()
