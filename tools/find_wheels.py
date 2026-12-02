"""Find the two wheels in each side-view car (the tires reach the bottom of the drawing): center and
radius in texture pixels, for spinning wheel overlays. Writes src/config/carWheels.json."""
import json, sys
from PIL import Image
res = {}
for n in [0, 1, 3, 6, 9, 15]:
    key = f'cm-car-side-{n}'
    im = Image.open(f'assets/backdrops/{key}.png').convert('RGBA'); W, H = im.size; px = im.load()
    # columns whose bottom 3 rows hold tire (opaque and dark)
    dark = lambda c: c[3] and sum(c[:3]) < 200
    cols = [x for x in range(W) if any(dark(px[x, y]) for y in range(H - 3, H))]
    runs, cur = [], []
    for x in cols:
        if cur and x != cur[-1] + 1: runs.append(cur); cur = []
        cur.append(x)
    if cur: runs.append(cur)
    runs = sorted(sorted(runs, key=len)[-2:])
    wheels = []
    for r in runs:
        cx = (r[0] + r[-1]) / 2
        # the tire's full width is wider than where it touches the ground: grow to the widest dark span above
        best = (r[0], r[-1])
        for y in range(H - 1, H - 30, -1):
            x0 = int(cx)
            if not dark(px[x0, y]) and y < H - 6: pass
            l = int(cx); rr = int(cx)
            while l > 0 and px[l - 1, y][3] and (dark(px[l - 1, y]) or abs(l - 1 - cx) < 6): l -= 1
            while rr < W - 1 and px[rr + 1, y][3] and (dark(px[rr + 1, y]) or abs(rr + 1 - cx) < 6): rr += 1
            if rr - l > best[1] - best[0]: best = (l, rr)
            if rr - l < (best[1] - best[0]) * 0.7: break
        rad = (best[1] - best[0] + 1) / 2
        wheels.append([round(cx, 1), round(H - rad, 1), round(rad, 1)])
    res[key] = wheels
json.dump(res, open('src/config/carWheels.json', 'w'))
print(res)
