"""Foyer pieces: the cream pie display with its promo card on stakes (an end-cap sign prototype), and
the brick corner where the angled entrance wall meets the store's back wall (matches bg-sp-brick)."""
from PIL import Image, ImageDraw
import importlib.util
spec = importlib.util.spec_from_file_location('h', 'tools/draw_hanging.py')
src = open('tools/draw_hanging.py').read().split("sign('PRODUCE'")[0]   # just the glyphs + helpers
ns = {}; exec(src, ns); G = ns['G']
def text_w(t): return sum(len(G[c][0]) + 1 for c in t) - 1
def draw(P, x, y, t, col):
    for c in t:
        for j, row in enumerate(G[c]):
            for i, b in enumerate(row):
                if b == '1': P[x + i, y + j] = col
        x += len(G[c][0]) + 1
# --- promo card: red board, cream lettering, a white border, a little burst, two stakes
lines = ['GET CREAM', 'PIES HERE']
tw = max(text_w(l) for l in lines)
CW, CH = tw + 12, 2 * 8 + 9
card = Image.new('RGBA', (CW, CH + 18), (0, 0, 0, 0)); d = ImageDraw.Draw(card); P = card.load()
for sx in (6, CW - 7): d.rectangle([sx, CH - 2, sx + 1, CH + 17], fill=(120, 84, 52, 255))    # stakes
d.rectangle([0, 0, CW - 1, CH - 1], fill=(250, 246, 236, 255))
d.rectangle([2, 2, CW - 3, CH - 3], fill=(176, 30, 42, 255))
d.line([(2, 2), (CW - 3, 2)], fill=(206, 60, 70, 255))
y = 6
for l in lines:
    draw(P, (CW - text_w(l)) // 2 + 1, y + 1, l, (110, 14, 24, 255))
    draw(P, (CW - text_w(l)) // 2, y, l, (252, 240, 214, 255)); y += 9
for (a, b) in [(0, -3), (0, 3), (-3, 0), (3, 0), (-2, -2), (2, 2), (-2, 2), (2, -2), (0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)]:
    P[CW - 4 + a, 3 + b] = (255, 214, 90, 255)                                       # a gold burst on the corner
pies = Image.open('art/foyer-pies.png')
out = Image.new('RGBA', (max(pies.width, CW), pies.height + 22), (0, 0, 0, 0))
out.alpha_composite(card, ((out.width - CW) // 2, 0))                               # stakes go down behind the top tier
out.alpha_composite(pies, ((out.width - pies.width) // 2, 22))
out.save('assets/backdrops/foyer-pies-promo.png'); print('pies', out.size)
# --- the brick corner: a square pillar in the store's brick, under the ceiling beam
brick = Image.open('assets/backdrops/bg-sp-brick.png').convert('RGBA')
col = Image.new('RGBA', (18, 216), (0, 0, 0, 0)); col.paste(brick.crop((0, 0, 18, 216)), (0, 0))
cd = ImageDraw.Draw(col)
for y in range(40, 176):
    col.putpixel((0, y), (70, 40, 32, 255)); col.putpixel((17, y), (92, 52, 40, 255)); col.putpixel((1, y), (172, 96, 74, 255))
cd.rectangle([0, 171, 17, 175], fill=(62, 40, 30, 255))
for y in range(176, 216):   # floor from the baseboard down
    for x in range(18): col.putpixel((x, y), (0, 0, 0, 0))
col.save('assets/backdrops/sp-corner.png'); print('corner', col.size)
# the near pillar (the wall's end closest to you): brick all the way to the bottom of the screen, a
# touch wider and darker on its outside face, with a stone base
near = Image.new('RGBA', (22, 216), (0, 0, 0, 0))
for y in range(216):
    for x in range(22):
        c = brick.getpixel((x % 96, 40 + (y % 130)))
        if y < 40: c = brick.getpixel((x, y))
        k = 0.82 if x < 8 else 1.0
        near.putpixel((x, y), tuple(int(v * k) for v in c[:3]) + (255,))
nd = ImageDraw.Draw(near)
nd.line([(8, 40), (8, 215)], fill=(70, 40, 32, 255)); nd.line([(21, 40), (21, 215)], fill=(92, 52, 40, 255)); nd.line([(9, 40), (9, 215)], fill=(172, 96, 74, 255))
nd.rectangle([0, 204, 21, 215], fill=(120, 112, 104, 255)); nd.line([(0, 204), (21, 204)], fill=(160, 152, 142, 255))
near.save('assets/backdrops/sp-pillar-near.png'); print('near', near.size)
