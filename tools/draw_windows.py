"""The front windows (the far side of Stole Paycheck after the end cap turn): the brick wall with big
steel-framed storefront windows cut in (glass see-through, a little tint and glare), the store name in
gold leaf seen backwards from inside, and the out-of-focus pane shown mid-turn."""
import random
from PIL import Image, ImageDraw, ImageFilter
src = open('tools/letter_signs.py').read().split("def board_bbox")[0]; ns = {}; exec(src, ns)
text_w, draw_text = ns['text_w'], ns['draw_text']

brick = Image.open('assets/backdrops/bg-sp-brick.png').convert('RGBA')
W = brick.width
win = brick.copy(); d = ImageDraw.Draw(win)
X0, X1, Y0, Y1 = 12, W - 13, 46, 152
STEEL, STEEL_HI, STONE, STONE_SH = (36, 46, 40, 255), (78, 92, 82, 255), (192, 182, 160, 255), (120, 108, 92, 255)
d.rectangle([X0 - 3, Y0 - 5, X1 + 3, Y0 - 2], fill=STONE); d.line([(X0 - 3, Y0 - 2), (X1 + 3, Y0 - 2)], fill=STONE_SH)  # lintel
d.rectangle([X0 - 4, Y1 + 1, X1 + 4, Y1 + 4], fill=STONE); d.line([(X0 - 4, Y1 + 5), (X1 + 4, Y1 + 5)], fill=STONE_SH)  # sill
d.rectangle([X0 - 2, Y0 - 1, X1 + 2, Y1], fill=STEEL)
P = win.load()
mid = (X0 + X1) // 2
for y in range(Y0 + 1, Y1 - 1):
    for x in range(X0 + 1, X1):
        if x in (mid, mid + 1) or y in (74, 75):
            continue  # the mullion and the transom
        P[x, y] = (196, 214, 224, 26)  # glass: see-through with a breath of tint
# glare: a couple of soft diagonal streaks on each pane
for (ox, oy) in ((X0 + 6, Y0 + 30), (mid + 8, Y0 + 50), (X0 + 18, 80)):
    for i in range(14):
        for w_ in range(2):
            x, y = ox + i + w_, oy - i
            if X0 < x < X1 and Y0 < y < Y1 and P[x, y][3] < 100: P[x, y] = (255, 255, 255, 60)
d.line([(X0 - 1, Y0), (X0 - 1, Y1 - 1)], fill=STEEL_HI); d.line([(mid, Y0), (mid, Y1 - 1)], fill=STEEL_HI)
win.save('assets/backdrops/bg-sp-windows.png')

# STOLE PAYCHECK in gold leaf, read from inside: mirrored
lines = ['STOLE', 'PAYCHECK']
tw = max(text_w(l) for l in lines)
im = Image.new('RGBA', (tw + 4, 7 * 2 + 4), (0, 0, 0, 0)); Q = im.load()
for i, l in enumerate(lines): draw_text(Q, 2 + (tw - text_w(l)) // 2, 2 + i * 7, l, (232, 192, 96, 255))
o = im.copy(); O = o.load()
for y in range(im.height):
    for x in range(im.width):
        if Q[x, y][3] == 0 and any(0 <= x + a < im.width and 0 <= y + b < im.height and Q[x + a, y + b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            O[x, y] = (70, 50, 20, 200)
o.transpose(Image.FLIP_LEFT_RIGHT).save('assets/backdrops/win-letters.png')

# the out-of-focus pane: the aisle whipping past, shelf colors and lamp light, soft and stretched sideways
random.seed(7)
BW, BH = 384, 216
b = Image.new('RGBA', (BW, BH), (0, 0, 0, 255)); bd = ImageDraw.Draw(b)
for y in range(BH):
    t = y / BH
    bd.line([(0, y), (BW, y)], fill=(int(70 + 30 * t), int(44 + 20 * t), int(36 + 14 * t), 255))
blobs = Image.new('RGBA', (BW, BH), (0, 0, 0, 0)); gd = ImageDraw.Draw(blobs)
cols = [(200, 70, 50), (230, 190, 80), (70, 110, 180), (90, 150, 80), (190, 120, 170), (240, 210, 150), (255, 220, 160)]
for i in range(130):
    c = random.choice(cols); c = tuple(int(v * 0.6 + b0 * 0.4) for v, b0 in zip(c, (110, 72, 56))); r = random.randint(3, 11); x = random.randint(0, BW); y = random.randint(30, 175)
    if c[0] > 235: y = random.randint(28, 70)  # lamp light up high
    a = random.randint(60, 140)
    for dx in (-BW, 0, BW):
        gd.ellipse([x + dx - r * 1.8, y - r, x + dx + r * 1.8, y + r], fill=c + (a,))
blobs = blobs.filter(ImageFilter.GaussianBlur(3))
b.alpha_composite(blobs)
b.save('assets/backdrops/bokeh-pane.png')
print('ok', win.size, o.size, b.size)
