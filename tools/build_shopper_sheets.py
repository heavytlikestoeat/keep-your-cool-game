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
cs.save('assets/sprites/cartfam.png')
json.dump({'rows': list(people.keys()), 'columns': 8, 'lengths': [len(k) for k in people.values()], 'carts': len(carts), 'cartFrames': cartLen}, open('assets/sprites/shoppers.json', 'w'))
print('ok', list(people.keys()))
