"""One-off sprites: shoppers knocked flat (shoppers-down.png, one 64x64 frame per shopper, same order as
shoppers.png), the supervisor's scarf pull (scarf-pull.png: Stole Paycheck green, Costmore navy) and the
tech bro's truck body (cybertruck.png). Usage: python3 tools/build_extras.py <blob dir>"""
import glob, json, sys, colorsys
from PIL import Image
src = sys.argv[1]
m = json.load(open('art/extras/frames.json'))
def frame(key):
    g = glob.glob(f'{src}/*-{key}-*.png'); assert len(g) == 1, (key, g)
    return Image.open(g[0]).convert('RGBA')
order = json.load(open('assets/sprites/shoppers.json'))['rows']
down = Image.new('RGBA', (64 * len(order), 64))
sys.path.insert(0, 'tools')
from recolor import recolor, skin_palette
variants = {k: v for k, v in json.load(open('art/shoppers/variants.json')).items() if not k.startswith('_')}
def down_frame(who):
    if who in variants:
        v = variants[who]; f = frame(m['down'][v['from']])
        band = tuple(v['skinBand'])
        return recolor(f, skin_palette(f, band=band), tuple(v['skin']), v['hue'], keep_hues=[(band[0] - 0.03, band[1] + 0.02), (0.93, 1.0)], band=band)
    return frame(m['down'][who])
for i, who in enumerate(order):
    f = down_frame(who)
    # sit the body on the floor line: bottom of the art on the bottom row
    b = f.getbbox(); cell = Image.new('RGBA', (64, 64)); cell.paste(f, (32 - (b[0] + b[2]) // 2, 63 - b[3] + 1), f)
    down.alpha_composite(cell, (i * 64, 0))
down.save('assets/sprites/shoppers-down.png')
def navy(im):
    im = im.copy(); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if 0.25 < h < 0.5 and s > 0.3 and v > 0.12:
                nr, ng, nb = colorsys.hsv_to_rgb(0.625, min(1, s * 0.85), min(1, v * 1.05))
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
    return im
sc = frame(m['scarf']); pull = Image.new('RGBA', (128, 64)); pull.alpha_composite(sc, (0, 0)); pull.alpha_composite(frame(m['scarfCm']), (64, 0))  # Costmore: the navy supervisor
pull.save('assets/sprites/scarf-pull.png')
frame(m['truck']).save('assets/sprites/cybertruck.png')
# the Wide Family's cart (kayak on top); the second family's in other colors
cart = frame(m['wfCart']); cart.save('assets/sprites/wf-cart.png')
recolor(cart, [], None, 0.4).save('assets/sprites/wf-cart2.png')
# the butcher crowd, backs to us, waving (4-frame loops), one row per shopper
back = m['back']
cb = Image.new('RGBA', (64 * 4, 64 * len(back)))
for r, keys in enumerate(back.values()):
    for c, k in enumerate(keys):
        cb.alpha_composite(frame(k), (c * 64, r * 64))
cb.save('assets/sprites/crowd-back.png')
# self-checkout: shoppers at the background kiosks, backs to us, scanning; and the same people filming
for name in ('scan', 'film'):
    if name not in m: continue
    keys = m[name]
    sh = Image.new('RGBA', (64 * len(keys), 64))
    for c, k in enumerate(keys.values()):
        sh.alpha_composite(frame(k), (c * 64, 0))
    sh.save(f'assets/sprites/kiosk-{name}.png')
json.dump({'back': list(back.keys()), 'scan': list(m.get('scan', {}).keys()), 'film': list(m.get('film', {}).keys())}, open('assets/sprites/extras.json', 'w'))
print('ok')
import subprocess
subprocess.run([sys.executable, 'tools/mute.py', 'assets/sprites/crowd-back.png', 'assets/sprites/crowd-back-muted.png'], check=True)
