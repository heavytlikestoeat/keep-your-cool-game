"""Costmore's door people and Heavy T's receipt victory.
assets/sprites/checkers.png (64x64, row 0 = membership checker: idle 0-3, stop 4-7;
row 1 = receipt checker: idle 0-3, mark 4-9) + checkers.json, and
assets/sprites/heavy-t-receipt.png (96x96 x 8: Heavy T waving his comically long receipt overhead).
Usage: python3 tools/build_checkers.py <blob dir>"""
import glob, json, sys
from PIL import Image
src = sys.argv[1]
m = json.load(open('art/checkers/frames.json'))
def frame(key):
    g = glob.glob(f'{src}/*-{key}-*.png'); assert len(g) == 1, (key, g)
    return Image.open(g[0]).convert('RGBA')
rows = [('door', ['idle', 'stop']), ('receipt', ['idle', 'mark'])]
cols = max(sum(len(m[w][t]) for t in ts) for w, ts in rows)
sheet = Image.new('RGBA', (64 * cols, 64 * len(rows)))
tags = {}
for r, (who, ts) in enumerate(rows):
    i = 0; tags[who] = {}
    for t in ts:
        tags[who][t] = [i, i + len(m[who][t]) - 1]
        for k in m[who][t]:
            sheet.alpha_composite(frame(k), (i * 64, r * 64)); i += 1
sheet.save('assets/sprites/checkers.png')
json.dump({'frameWidth': 64, 'frameHeight': 64, 'columns': cols, 'tags': tags}, open('assets/sprites/checkers.json', 'w'))
hr = m['heavyReceipt']
s = Image.new('RGBA', (96 * len(hr), 96))
for i, k in enumerate(hr): s.alpha_composite(frame(k), (i * 96, 0))
s.save('assets/sprites/heavy-t-receipt.png')
print('ok', tags)
