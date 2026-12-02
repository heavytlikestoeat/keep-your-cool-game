"""Find each painted car's light clusters (left and right) so turn signals sit on the real lamps.
Rear views: the taillights (the reddest pixels). Front views: the headlights (the brightest pixels).
Writes src/config/carLights.json: { textureKey: [[lx, ly], [rx, ry]] } in texture pixels."""
import json, glob, os
from PIL import Image

def lights(path, kind):
    im = Image.open(path).convert('RGBA'); W, H = im.size; px = im.load()
    pts = []
    for y in range(int(H * (0.45 if kind == 'front' else 0.2)), int(H * 0.85)):
        for x in range(W):
            r, g, b, a = px[x, y]
            if not a: continue
            if kind == 'rear' and r > 150 and g < 95 and b < 95 and r - g > 80: pts.append((x, y))
            if kind == 'front' and r + g + b > 640: pts.append((x, y))
    out = []
    for side in (lambda p: p[0] < W / 2, lambda p: p[0] >= W / 2):
        s = [p for p in pts if side(p)]
        if not s: return None
        # the outer edge of the lamp: where a signal would be
        xs = sorted(p[0] for p in s)
        ox = xs[len(xs) // 8] if side((0, 0)) else xs[-1 - len(xs) // 8]
        oy = sorted(p[1] for p in s)[len(s) // 2]
        out.append([ox, oy])
    return out

res = {}
for f in sorted(glob.glob('assets/backdrops/cm-car-*.png')) + ['assets/sprites/car-douche-front.png', 'assets/backdrops/car-douche-front.png']:
    if not os.path.exists(f): continue
    key = os.path.basename(f)[:-4]
    if 'side' in key: continue
    kind = 'front' if 'front' in key else 'rear'
    L = lights(f, kind)
    if L: res[key] = L
    else: print('no lights found:', key)
json.dump(res, open('src/config/carLights.json', 'w'), indent=0)
print(len(res), 'cars;', {k: res[k] for k in list(res)[:4]})
