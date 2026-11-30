"""Stole Paycheck shoppers -> assets/sprites/shoppers.png (64x64, one row per person, 8 walk frames)
and assets/sprites/cartfam.png (96x64, one row per cart family, 8 frames: mom loads, baby throws).
Each shopper row is shifted so the person stands at the frame's center (they turn around by flipping).
Usage: python3 tools/build_shopper_sheets.py <dir with the downloaded frame pngs>"""
import glob, json, sys
from PIL import Image
src = sys.argv[1]
def frame(key):
    g = glob.glob(f'{src}/*-{key}-*.png'); assert len(g) == 1, (key, g)
    return Image.open(g[0]).convert('RGBA')
people = json.load(open('art/shoppers/frames.json'))
sheet = Image.new('RGBA', (64 * 8, 64 * len(people)))
for r, (who, keys) in enumerate(people.items()):
    frames = [frame(k) for k in keys]
    l, _, rr, _ = frames[0].getbbox()
    dx = 32 - (l + rr) // 2
    for c, f in enumerate(frames):
        cell = Image.new('RGBA', (64, 64))
        cell.paste(f, (dx, 0), f)
        sheet.alpha_composite(cell, (c * 64, r * 64))
sheet.save('assets/sprites/shoppers.png')
carts = json.load(open('art/shoppers/carts.json'))
cartLen = max(len(k) for k in carts.values())
cs = Image.new('RGBA', (96 * cartLen, 64 * len(carts)))
for r, keys in enumerate(carts.values()):
    for c, k in enumerate(keys):
        cs.alpha_composite(frame(k), (c * 96, r * 64))
# the generated cart frames clip mom's hat (and a reaching hand) at the top edge: give the sheet
# headroom and round off every clipped top with a little cap in the colors just below it
PAD = 6
def cap(frame):
    out = Image.new('RGBA', (frame.width, frame.height + PAD)); out.paste(frame, (0, PAD))
    px = out.load()
    ink = (31, 35, 64, 255)
    xs = [x for x in range(frame.width) if px[x, PAD][3] > 0]
    runs, cur = [], []
    for x in xs:
        if cur and x > cur[-1] + 4: runs.append(cur); cur = []  # small gaps are the same hat
        cur.append(x)
    if cur: runs.append(cur)
    for run in runs:
        a, b = run[0], run[-1]
        w = b - a + 1
        steps = [1, 1, 2, 3] if w > 6 else [1, 2]
        # close small gaps in the clipped row first, so a split pom becomes one shape
        painted = [x for x in range(a, b + 1) if px[x, PAD][3] > 0]
        for x in range(a, b + 1):
            if px[x, PAD][3] == 0:
                px[x, PAD] = px[min(painted, key=lambda xx: abs(xx - x)), PAD]
        lo, hi = a, b
        for i, st in enumerate(steps):
            lo, hi = lo + st, hi - st
            if hi < lo: break
            y = PAD - 1 - i
            for x in range(lo, hi + 1):
                px[x, y] = px[x, PAD + 1] if px[x, PAD + 1][3] > 0 else px[x, PAD]
            px[lo, y] = ink; px[hi, y] = ink
        # outline the cap's top and the old edge
        top = PAD - len(steps)
        for x in range(0, frame.width):
            for y in range(max(0, top - 1), PAD):
                if px[x, y][3] > 0 and (y == 0 or px[x, y - 1][3] == 0):
                    px[x, y] = ink
    return out
capped = Image.new('RGBA', (cs.width, cs.height + PAD * len(carts)))
for r in range(len(carts)):
    for c in range(cartLen):
        capped.alpha_composite(cap(cs.crop((c * 96, r * 64, c * 96 + 96, r * 64 + 64))), (c * 96, r * (64 + PAD)))
capped.save('assets/sprites/cartfam.png')
json.dump({'rows': list(people.keys()), 'columns': 8, 'lengths': [len(k) for k in people.values()], 'carts': len(carts), 'cartFrames': cartLen, 'cartHeight': 64 + PAD, 'cartPad': PAD}, open('assets/sprites/shoppers.json', 'w'))
print('ok', list(people.keys()))
import subprocess
subprocess.run([sys.executable, 'tools/mute.py', 'assets/sprites/shoppers.png', 'assets/sprites/shoppers-muted.png'], check=True)
