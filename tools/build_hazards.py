"""Costmore hazards -> assets/sprites/couple.png (+ couple-muted.png for the background lane), holder.png,
holder-chair.png and hazards.json (tags). See art/hazards/frames.json. Usage: build_hazards.py <blob dir>"""
import glob, json, subprocess, sys
from PIL import Image
src = sys.argv[1]
m = json.load(open('art/hazards/frames.json'))
def frame(key):
    g = glob.glob(f'{src}/*-{key}-*.png'); assert len(g) == 1, (key, g)
    return Image.open(g[0]).convert('RGBA')
def strip(spec, w, h, out):
    keys = [k for t in spec.values() for k in t]
    s = Image.new('RGBA', (w * len(keys), h)); tags, i = {}, 0
    for t, ks in spec.items():
        tags[t] = [i, i + len(ks) - 1]
        for k in ks: s.alpha_composite(frame(k), (i * w, 0)); i += 1
    s.save(out); return tags
tags = {'couple': strip(m['couple'], 96, 128, 'assets/sprites/couple.png'),
        'holder': strip(m['holder'], 64, 64, 'assets/sprites/holder.png')}
frame(m['holderChair']).save('assets/sprites/holder-chair.png')
tags['bintosser'] = strip(m['bintosser'], 64, 64, 'assets/sprites/bintosser.png')
frame(m['bin']).save('assets/sprites/bin.png')
sw = frame(m['sweatshirt']); sw.crop(sw.getbbox()).save('assets/sprites/sweatshirt.png')
cs = m['clothslip']; s = Image.new('RGBA', (64 * len(cs), 64))
for i, k in enumerate(cs): s.alpha_composite(frame(k), (i * 64, 0))
s.save('assets/sprites/heavy-t-clothslip.png')
subprocess.run([sys.executable, 'tools/mute.py', 'assets/sprites/couple.png', 'assets/sprites/couple-muted.png'], check=True)
# how tall the couple stand in their back view (measured down her side, which the stack does not cover), so the game can scale them to everyone else's height
c = Image.open('assets/sprites/couple.png').crop((0, 0, 96, 128)); px = c.load()
rows = [y for y in range(128) if any(px[x, y][3] > 0 for x in range(74, 96))]  # the wife's side: clear of the stack
tags['coupleBodyHeight'] = (max(rows) - min(rows) + 1) if rows else 70
json.dump(tags, open('assets/sprites/hazards.json', 'w'))
print('ok', tags)
