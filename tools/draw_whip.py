"""The pane shown mid-turn: the aisle whipping past. Real shelving, streaked sideways (horizontal motion
blur), a run of shelves, the bright gap of an aisle, more shelves; cool store light, not brown."""
import numpy as np
from PIL import Image
W, H = 640, 178
keys = ['aisle-back-0', 'aisle-back-1', 'aisle2-back-0', 'aisle-back-2', 'aisle2-back-1', 'aisle-back-3']
shelf = [Image.open(f'assets/backdrops/{k}.png').convert('RGBA') for k in keys]
TOP, BOT = 34, 176
canvas = Image.new('RGBA', (W, H), (0, 0, 0, 255))
# the ceiling and the wall above the shelves: cool, light
c = np.zeros((H, W, 3), float)
for y in range(H):
    t = y / H
    c[y, :] = (150 + 40 * t, 162 + 36 * t, 182 + 30 * t)
canvas = Image.fromarray(c.astype('uint8')).convert('RGBA')
# runs of shelving with aisle gaps between them
runs = [(0, 230), (300, 560)]  # the rest is the bright gap down an aisle
i = 0
for a, b in runs:
    x = a
    while x < b:
        s = shelf[i % len(shelf)]; i += 1
        sc = (BOT - TOP) / s.height
        s2 = s.resize((max(1, int(s.width * sc)), BOT - TOP), Image.NEAREST)
        crop = s2.crop((0, 0, min(s2.width, b - x), s2.height))
        canvas.alpha_composite(crop, (x, TOP))
        x += s2.width
# the aisle gaps: a glimpse down the aisle, brighter, the floor's light at the bottom
arr = np.array(canvas).astype(float)
for a, b in [(230, 300), (560, 640)]:
    for y in range(TOP - 6, H):
        t = (y - TOP) / (H - TOP)
        arr[y, a:b, :3] = (196 + 30 * t, 206 + 26 * t, 222 + 18 * t)
# streak it sideways: a wide box blur along x (wrapping, so the pane tiles), twice for softness
def hblur(a, r):
    k = 2 * r + 1
    pad = np.concatenate([a[:, -r:], a, a[:, :r]], axis=1)
    cs = np.cumsum(pad, axis=1)
    cs = np.concatenate([np.zeros_like(cs[:, :1]), cs], axis=1)
    return (cs[:, k:] - cs[:, :-k]) / k
rgb = arr[:, :, :3]
rgb = hblur(hblur(rgb, 18), 10)
# a touch of vertical softness so shelf lines smear but stay readable as rows
v = rgb.copy(); v[1:-1] = (rgb[:-2] + 2 * rgb[1:-1] + rgb[2:]) / 4; rgb = v
# brighter, cooler store light
rgb = rgb * 0.8 + np.array([170, 188, 214]) * 0.2
rgb = np.clip(rgb * 1.12 + 8, 0, 255)
out = np.dstack([rgb, np.full((H, W), 255)]).astype('uint8')
Image.fromarray(out, 'RGBA').save('assets/backdrops/bokeh-pane.png'); print('ok')
