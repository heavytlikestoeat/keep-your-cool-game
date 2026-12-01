"""The turning fern over the end cap, in pieces: a terracotta pot in macrame, and single fronds that
get arranged round it in code (so it can turn for real)."""
import math
from PIL import Image, ImageDraw
OUT, DARK, MID, LIGHT, SPINE = (14, 51, 12, 255), (42, 92, 31, 255), (71, 120, 50, 255), (93, 141, 64, 255), (21, 60, 19, 255)

def outline(im):
    P = im.load(); w, h = im.size
    edge = [(x, y) for y in range(h) for x in range(w) if P[x, y][3] == 0 and any(
        0 <= x + dx < w and 0 <= y + dy < h and P[x + dx, y + dy][3] and P[x + dx, y + dy] != OUT
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for e in edge: P[e] = OUT
    return im

def frond(L, H, lift, name):
    """an arching frond: up and out from the pot, then down; leaflets both sides, shorter to the tip"""
    w, h, y0 = L + 6, H + lift + 8, lift + 3
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    pts = []
    for i in range(L * 3 + 1):
        t = i / (L * 3)
        pts.append((1 + L * t, y0 - lift * 4 * t * (1 - t) * 1.2 + H * t * t))
    for i, (x, y) in enumerate(pts):
        t = i / (len(pts) - 1)
        if i % 5 == 0 and t < 0.96:
            n = max(1, round(4 * (1 - t) + 1))
            # leaflets angle back toward the stem, one up-out, one down-out
            d.line([(x, y), (x + n * 0.6, y - n)], fill=LIGHT if i % 10 == 0 else MID)
            d.line([(x, y), (x + n * 0.4, y + n)], fill=MID if i % 10 == 0 else DARK)
    for x, y in pts: im.putpixel((int(x), int(round(y))), SPINE)
    outline(im).save(f'assets/backdrops/{name}.png'); print(name, im.size, 'origin y', y0)

frond(26, 30, 5, 'fern-frond-long')
frond(19, 21, 5, 'fern-frond-mid')
frond(12, 4, 7, 'fern-frond-up')
# the pot: terracotta, a band at the rim, the macrame net round it
pot = Image.new('RGBA', (14, 13), (0, 0, 0, 0)); d = ImageDraw.Draw(pot)
d.polygon([(0, 1), (13, 1), (11, 12), (2, 12)], fill=(184, 92, 54, 255), outline=(70, 30, 18, 255))
d.rectangle([1, 1, 12, 3], fill=(206, 112, 70, 255)); d.line([(1, 4), (12, 4)], fill=(120, 54, 30, 255))
d.line([(2, 2), (2, 10)], fill=(222, 140, 96, 255))
for x0 in (3, 7, 11): d.line([(x0, 4), (x0 - 2, 8), (x0, 12)], fill=(196, 164, 123, 255))
d.line([(9, 4), (11, 11)], fill=(150, 70, 40, 255))
pot.save('assets/backdrops/fern-pot.png'); print('pot', pot.size)
