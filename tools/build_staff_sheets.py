"""Build the store-staff sprite sheets from PixelLab frames.

Stole Paycheck (green aprons): art/staff/frames.json.
  Rows: a = ponytail and glasses, b = lanky buzz cut, c = shift supervisor (clipboard), d = box braids bun.
Costmore (navy vests, their own crew): art/staff/frames-cm.json (row notes in its "_rows").
Both sheets share one layout (staff.json): idle, run, grab, stum, look.
Usage: python3 tools/build_staff_sheets.py <dir with the downloaded frame pngs>
"""
import glob, json, colorsys, sys
from PIL import Image

src = sys.argv[1]
def clean(im):
    """Drop stray bits the generator sometimes leaves floating beside the body: keep the body (the biggest
    piece) and anything at least a quarter its size."""
    im = im.copy(); px = im.load(); W, H = im.size; seen = set(); blobs = []
    for y in range(H):
        for x in range(W):
            if px[x, y][3] == 0 or (x, y) in seen: continue
            blob, stack = [], [(x, y)]; seen.add((x, y))
            while stack:
                cx, cy = stack.pop(); blob.append((cx, cy))
                for nx, ny in ((cx+1,cy),(cx-1,cy),(cx,cy+1),(cx,cy-1),(cx+1,cy+1),(cx-1,cy-1),(cx+1,cy-1),(cx-1,cy+1)):
                    if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in seen and px[nx, ny][3] > 0:
                        seen.add((nx, ny)); stack.append((nx, ny))
            blobs.append(blob)
    big = max((len(b) for b in blobs), default=0)
    for blob in blobs:
        if len(blob) < big / 4:
            for bx, by in blob: px[bx, by] = (0, 0, 0, 0)
    return im
def frame(key, tidy):
    g = glob.glob(f'{src}/*-{key}-*.png'); assert len(g) == 1, (key, g)
    im = Image.open(g[0]).convert('RGBA')
    return clean(im) if tidy else im
order = [('idle', None), ('run', slice(1, 9)), ('grab', slice(1, 7)), ('stum', slice(1, 7)), ('look', slice(0, 5))]
def load(path, tidy=False):
    m = json.load(open(path)); tags, rows = {}, []
    for L in 'ABCD':
        frames, t = [], {}
        for name, sl in order:
            keys = [m['run' + L][0]] if name == 'idle' else m[name + L][sl]
            t[name] = [len(frames), len(frames) + len(keys) - 1]
            frames += [frame(k, tidy) for k in keys]
        tags[L.lower()] = t
        rows.append(frames)
    return tags, rows
tags, rows = load('art/staff/frames.json')
tagsCm, rowsCm = load('art/staff/frames-cm.json', tidy=True)
assert tagsCm == tags, 'both stores share one sheet layout'
cols = max(len(r) for r in rows)
assert all(len(r) == cols for r in rows + rowsCm), [len(r) for r in rows + rowsCm]

def sheet(rows):
    s = Image.new('RGBA', (64 * cols, 64 * 4))
    for r, fr in enumerate(rows):
        for c, im in enumerate(fr):
            s.alpha_composite(im, (64 * c, 64 * r))
    return s

sheet(rows).save('assets/sprites/staff-sp.png')
sheet(rowsCm).save('assets/sprites/staff-cm.png')
json.dump({'frameWidth': 64, 'frameHeight': 64, 'columns': cols, 'tags': tags}, open('assets/sprites/staff.json', 'w'))
print('ok', cols, tags['a'])
