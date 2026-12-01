"""The Costmore lot's world, at Clybourn & Diversey at dusk: the evening sky, and the block across the
lot in one strip (river lofts, Lathrop Homes, the Diversey bridge over the North Branch, a big-box
neighbor), with the street sign at the corner."""
import random
from PIL import Image, ImageDraw
import importlib.util
spec = importlib.util.spec_from_file_location('ls', 'tools/letter_signs.py'); ls = importlib.util.module_from_spec(spec); spec.loader.exec_module(ls)
random.seed(11)
# --- dusk sky: deep blue up top, violet, a low band of orange where the sun went down; a few stars
W, H = 478, 216
sky = Image.new('RGBA', (W, H)); P = sky.load()
stops = [(0, (28, 30, 66)), (70, (58, 48, 98)), (120, (122, 76, 124)), (150, (214, 118, 108)), (176, (246, 168, 112)), (216, (250, 190, 130))]
for y in range(H):
    for i in range(len(stops) - 1):
        (y0, c0), (y1, c1) = stops[i], stops[i + 1]
        if y0 <= y <= y1:
            t = (y - y0) / max(1, y1 - y0); c = tuple(round(c0[k] + (c1[k] - c0[k]) * t) for k in range(3)); break
    for x in range(W): P[x, y] = c + (255,)
for _ in range(40):
    x, y = random.randrange(W), random.randrange(0, 80)
    P[x, y] = (236, 232, 250, 255) if random.random() < 0.6 else (180, 178, 210, 255)
sky.save('assets/backdrops/bg-sky-dusk.png')
# --- the street sign on the corner
GREEN, WHITE, POLE, POLE2 = (22, 110, 66, 255), (240, 240, 232, 255), (110, 116, 122, 255), (70, 74, 80, 255)
s = Image.new('RGBA', (72, 56), (0, 0, 0, 0)); d = ImageDraw.Draw(s); Q = s.load()
d.rectangle([35, 6, 36, 55], fill=POLE); d.line([(36, 6), (36, 55)], fill=POLE2)
def blade(y, big, small=None):
    w = ls.text_w(big) + (ls.text_w(small) + 3 if small else 0) + 4
    x0 = 36 - w // 2
    d.rectangle([x0, y, x0 + w - 1, y + 7], fill=GREEN); d.rectangle([x0, y, x0 + w - 1, y + 7], outline=WHITE)
    ls.draw_text(Q, x0 + 2, y + 2, big, WHITE)
    if small: ls.draw_text(Q, x0 + 2 + ls.text_w(big) + 3, y + 2, small, WHITE)
blade(0, 'N CLYBOURN AV')
blade(9, 'W DIVERSEY', '2800N')
s.save('art/neighborhood/prop-streetsign-clybourn.png')
# --- the big box gets its name: BEST BYE, on the blue band
bb = Image.open('art/neighborhood/cm-bigbox.png').convert('RGBA'); B = bb.load()
blue = [(x, y) for y in range(bb.height) for x in range(bb.width) if B[x, y][3] and B[x, y][2] > B[x, y][0] + 30 and B[x, y][2] > 70]
if blue:
    xs = [p[0] for p in blue]; ys = [p[1] for p in blue]
    cx, cy = (min(xs) + max(xs)) // 2, (min(ys) + max(ys)) // 2
    t = 'BEST BYE'; ls.draw_text(B, cx - ls.text_w(t) // 2, cy - 2, t, (250, 222, 60, 255))
bb.save('art/neighborhood/cm-bigbox-named.png')
# --- the strip: lofts, Lathrop Homes x2, (Diversey: the corner, the sign), the bridge over the river,
# the big box, more Lathrop, the lofts again
order = ['cm-lofts', 'cm-lathrop', 'cm-lathrop', None, 'cm-bridge', 'cm-bigbox-named', 'cm-lathrop', 'cm-lofts']
GAP, BASE = 58, 182
ims = {k: Image.open(f'art/neighborhood/{k}.png').convert('RGBA') for k in order if k}
Wd = sum(ims[k].width if k else GAP for k in order)
row = Image.new('RGBA', (Wd, 216), (0, 0, 0, 0)); x = 0
for i, k in enumerate(order):
    if k:
        im = ims[k].transpose(Image.FLIP_LEFT_RIGHT) if (k == 'cm-lathrop' and i == 2) else ims[k]
        row.alpha_composite(im, (x, BASE - im.height)); x += im.width
    else:
        row.alpha_composite(s, (x + GAP // 2 - 36, BASE - s.height)); x += GAP
row.save('art/neighborhood/bg-clybourn.png'); row.save('assets/backdrops/bg-clybourn.png'); print('strip', Wd)
