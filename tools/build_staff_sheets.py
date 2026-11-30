"""Build the store-staff sprite sheets from PixelLab frames.

Stole Paycheck (green aprons) and Costmore (the same people, aprons recolored navy).
Rows: a = ponytail and glasses, b = lanky buzz cut, c = shift supervisor (clipboard), d = box braids bun.
Usage: python3 tools/build_staff_sheets.py <dir with the downloaded frame pngs>
"""
import glob, json, colorsys, sys
from PIL import Image

src = sys.argv[1]
m = json.load(open('art/staff/frames.json'))
def frame(key):
    g = glob.glob(f'{src}/*-{key}-*.png'); assert len(g) == 1, (key, g)
    return Image.open(g[0]).convert('RGBA')
order = [('idle', None), ('run', slice(1, 9)), ('grab', slice(1, 7)), ('stum', slice(1, 7)), ('look', slice(0, 5))]
tags, rows = {}, []
for L in 'ABCD':
    frames, t = [], {}
    for name, sl in order:
        keys = [m['run' + L][0]] if name == 'idle' else m[name + L][sl]
        t[name] = [len(frames), len(frames) + len(keys) - 1]
        frames += [frame(k) for k in keys]
    tags[L.lower()] = t
    rows.append(frames)
cols = max(len(r) for r in rows)
assert all(len(r) == cols for r in rows), [len(r) for r in rows]

def navy(im):
    im = im.copy(); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if 0.25 < h < 0.5 and s > 0.3 and v > 0.12:  # green apron -> Costmore navy
                nr, ng, nb = colorsys.hsv_to_rgb(0.625, min(1, s * 0.85), min(1, v * 1.05))
                px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
    return im

def sheet(recolor=None):
    s = Image.new('RGBA', (64 * cols, 64 * 4))
    for r, fr in enumerate(rows):
        for c, im in enumerate(fr):
            s.alpha_composite(recolor(im) if recolor else im, (64 * c, 64 * r))
    return s

sheet().save('assets/sprites/staff-sp.png')
sheet(navy).save('assets/sprites/staff-cm.png')
json.dump({'frameWidth': 64, 'frameHeight': 64, 'columns': cols, 'tags': tags}, open('assets/sprites/staff.json', 'w'))
print('ok', cols, tags['a'])
