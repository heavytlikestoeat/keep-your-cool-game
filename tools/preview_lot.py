"""Render the layered SP lot (no game needed): sky, skyline, L + train, the block, the asphalt, the
parked car row with stall lines, Heavy T for scale. Writes /tmp/lot.gif and /tmp/lot-still.png."""
from PIL import Image, ImageDraw
import random, sys
VW, VH = 384, 216
NB_BASE, CAR_BASE, FLOOR = int(sys.argv[1]) if len(sys.argv) > 1 else 168, 188, 200
SKY_DY, L_DY = -64, NB_BASE - 182
F = dict(sky=0.05, skyline=0.15, l=0.32, nb=0.45, cars=0.8)
sky = Image.open('assets/backdrops/bg-sky.png').convert('RGBA'); sk = Image.open('assets/backdrops/bg-skyline.png')
L = Image.open('assets/backdrops/bg-l-track.png'); trs = Image.open('assets/backdrops/l-train.png')
tr = [trs.crop((0, 0, trs.width, 26)), trs.crop((0, 26, trs.width, 52))]
nb = Image.open('art/neighborhood/bg-neighborhood.png')
cars = [Image.open(f'assets/backdrops/car-{i}.png') for i in range(12)] + [Image.open('assets/backdrops/prop-dibs.png')]
random.seed(3); order = [0, 7, 4, 2, 9, 12, 5, 1, 10, 3, 8, 6, 11, 0, 4, 7, 2, 9, 1]
PITCH = 70
ht = Image.open('assets/sprites/heavy-t.png').crop((0, 0, 48, 64))
def asphalt(f):
    d = ImageDraw.Draw(f)
    top, bot = NB_BASE - 2, VH
    c0, c1 = (132, 120, 122), (70, 64, 72)
    for y in range(top, bot):
        t = (y - top) / (bot - top)
        c = tuple(int(c0[k] + (c1[k] - c0[k]) * t) for k in range(3))
        d.line([(0, y), (VW, y)], fill=c + (255,))
    d.line([(0, NB_BASE - 2), (VW, NB_BASE - 2)], fill=(150, 136, 134, 255))   # far curb
def frame(s, n):
    f = Image.new('RGBA', (VW, VH))
    f.paste(sky.crop((int(s * F['sky']), 0, int(s * F['sky']) + VW, VH)), (0, 0))
    lay = Image.new('RGBA', (VW, VH)); lay.alpha_composite(sk.crop((int(s * F['skyline']), 0, int(s * F['skyline']) + VW, VH)), (0, SKY_DY)); f.alpha_composite(lay)
    lay = Image.new('RGBA', (VW, VH)); lay.alpha_composite(L.crop((int(s * F['l']), 0, int(s * F['l']) + VW, VH)), (0, L_DY))
    t = tr[(n // 4) % 2]; tx = (-300 + n * 7) - int(s * F['l'])
    if -t.width < tx < VW: lay.alpha_composite(t if tx >= 0 else t.crop((-tx, 0, t.width, 26)), (max(0, tx), 106 - 27 + L_DY))
    f.alpha_composite(lay)
    asphalt(f)
    lay = Image.new('RGBA', (VW, VH)); lay.alpha_composite(nb.crop((int(s * F['nb']), 0, int(s * F['nb']) + VW, VH)), (0, NB_BASE - 182)); f.alpha_composite(lay)
    # re-lay the asphalt below the buildings' sidewalk line so the lot runs right up to them
    d = ImageDraw.Draw(f)
    # stall lines: the top end sits with the car row (0.8), the bottom with you (1.0)
    for i in range(-2, 20):
        gx = i * PITCH - 6
        xt = gx - s * F['cars']; xb = gx * 1.0 + (gx - s * F['cars'] - VW / 2) * 0.35 - s * F['cars'] + s * F['cars']
        xb = xt + (xt - VW / 2) * 0.35
        d.line([(xt, CAR_BASE - 6), (xb, FLOOR - 2)], fill=(214, 206, 192, 255), width=1)
    # the car row, tails out
    for i, ci in enumerate(order):
        c = cars[ci]; x = int(i * PITCH + (PITCH - c.width) // 2 - s * F['cars'])
        if -c.width < x < VW:
            sh = Image.new('RGBA', (c.width + 4, 3), (20, 16, 24, 110)); f.alpha_composite(sh, (max(0, x - 2), CAR_BASE - 2)) if x - 2 >= 0 else None
            f.alpha_composite(c, (x, CAR_BASE - c.height)) if x >= 0 else f.alpha_composite(c.crop((-x, 0, c.width, c.height)), (0, CAR_BASE - c.height))
    # Heavy T for scale, with a soft shadow
    f.alpha_composite(Image.new('RGBA', (22, 3), (20, 16, 24, 120)), (VW // 2 - 11, FLOOR - 2))
    f.alpha_composite(ht, (VW // 2 - 24, FLOOR - 64))
    return f
frames = []
for n, s in enumerate(range(0, 517, 6)):
    frames.append(frame(s, n).convert('RGB').resize((768, 432), Image.NEAREST))
frames[0].save('/tmp/lot.gif', save_all=True, append_images=frames[1:], duration=60, loop=0)
frames[int(sys.argv[2]) if len(sys.argv) > 2 else 30].save('/tmp/lot-still.png')
print('ok')
