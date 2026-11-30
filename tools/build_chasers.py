"""Chicken chasers: three people (puffer-vest mom, jersey dad, bathrobe grandpa), each in a few
skin-tone / outfit variants so the mob doesn't look cloned. Same move layout as the store staff:
idle 0, run 1-8, grab 9-14, stum 15-20, look 21-24. Usage: build_chasers.py <blob dir>"""
import colorsys, glob, json, sys
from PIL import Image
src = sys.argv[1]
m = json.load(open('art/chasers/frames.json'))
def frame(key):
    g = glob.glob(f'{src}/*-{key}-*.png'); assert len(g) == 1, (key, g)
    return Image.open(g[0]).convert('RGBA')
ORDER = [('idle', 1), ('run', 8), ('grab', 6), ('stum', 6), ('look', 4)]

def is_skin(r, g, b):
    """Skin in these sprites: a narrow orange-pink band (blonde hair, orange stripes and red plaid fall outside)."""
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    return 0.035 <= h <= 0.08 and 0.38 <= s <= 0.72 and v > 0.25

def skin_palette(base, _face_box=None):
    px = base.load()
    return [px[x, y][:3] for y in range(base.height) for x in range(base.width) if px[x, y][3] > 200 and is_skin(*px[x, y][:3])]

def lum(c): return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]

def recolor(im, skin, tone, hue_shift, keep_hues=(), hair=None, hair_band=None, sat_min=0.28):
    """Swap skin to `tone` (keeping shading by luminance) and rotate clothing hues by `hue_shift`."""
    if not tone and not hue_shift: return im
    im = im.copy(); px = im.load()
    ref = sum(lum(c) for c in skin) / max(1, len(skin)) if skin else 1
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0: continue
            if hair and hair_band:
                hh, hs, hv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                if hair_band[0] <= hh <= hair_band[1] and hs > 0.3 and not is_skin(r, g, b):
                    k = (0.299 * r + 0.587 * g + 0.114 * b) / 170
                    px[x, y] = tuple(max(0, min(255, int(t * k))) for t in hair) + (a,)
                    continue
            if tone and is_skin(r, g, b):
                k = lum((r, g, b)) / ref
                px[x, y] = tuple(max(0, min(255, int(t * k))) for t in tone) + (a,)
                continue
            if hue_shift:
                h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                if s > sat_min and v > 0.15 and not any(lo <= h <= hi for lo, hi in keep_hues):
                    nr, ng, nb = colorsys.hsv_to_rgb((h + hue_shift) % 1, s, v)
                    px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
    return im

rows, names = [], []
for who, spec in m['people'].items():
    frames = [frame(spec['run'][0])]
    for move, n in ORDER[1:]:
        keys = spec[move]
        assert len(keys) == n, (who, move, len(keys))
        frames += [frame(k) for k in keys]
    skin = skin_palette(frames[0])
    for v in spec['variants']:
        rows.append([recolor(f, skin, tuple(v['skin']) if v.get('skin') else None, v.get('hue', 0), [tuple(h) for h in spec.get('keepHues', [])],
                             tuple(v['hair']) if v.get('hair') else None, spec.get('hairBand'), spec.get('satMin', 0.28)) for f in frames])
        names.append(f"{who}-{v['name']}")
sheet = Image.new('RGBA', (64 * 25, 64 * len(rows)))
for r, fr in enumerate(rows):
    # stand everyone at the frame's center line (their first frame's middle)
    b = fr[0].getbbox(); dx = 32 - (b[0] + b[2]) // 2
    for c, f in enumerate(fr):
        cell = Image.new('RGBA', (64, 64)); cell.paste(f, (dx, 0), f)
        sheet.alpha_composite(cell, (c * 64, r * 64))
sheet.save('assets/sprites/chasers.png')
tags, i = {}, 0
for move, n in ORDER: tags[move] = [i, i + n - 1]; i += n
json.dump({'columns': 25, 'rows': names, 'tags': tags}, open('assets/sprites/chasers.json', 'w'))
import subprocess
subprocess.run([sys.executable, 'tools/mute.py', 'assets/sprites/chasers.png', 'assets/sprites/chasers-muted.png'], check=True)
print('ok', names)
