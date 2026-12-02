"""The Costmore gas price pylon, big: a lit cabinet with the Costmore mark on top, a lattice, the
price board (REG 8.99 / MBR 8.98 in red / SAVE 1¢), two steel posts and a concrete base. Drawn at
the game's own pixel size so it matches everything around it. Writes cm-gas-sign.png.
usage: python3 tools/draw_gas_pylon.py"""
import sys
from PIL import Image, ImageDraw
sys.path.insert(0, 'tools')
from draw_costmore_logo import mark
from letter_signs import F as GLYPH
G = dict(GLYPH, M=['10001', '11011', '10101', '10001', '10001'])
G['¢'] = ['010', '111', '100', '111', '010']

OUT, STEEL, STEEL_D, STEEL_L = (30, 28, 38, 255), (78, 82, 92, 255), (54, 56, 66, 255), (112, 116, 128, 255)
RED_LIT, RED_LIT2 = (236, 64, 60, 255), (255, 120, 104, 255)
INK, PRICE_RED, BOARD = (24, 32, 56, 255), (206, 34, 34, 255), (240, 244, 246, 255)
CONC, CONC_D, CONC_L = (128, 126, 120, 255), (96, 94, 90, 255), (156, 154, 148, 255)

def text2(d, x, y, t, col, s=2):
    for ch in t:
        g = G[ch]
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b == '1': d.rectangle([x + i * s, y + j * s, x + i * s + s - 1, y + j * s + s - 1], fill=col)
        x += (len(g[0]) + 1) * s
def tw2(t, s=2): return sum((len(G[c][0]) + 1) * s for c in t) - s

logo = mark(16, 1, pad=3)
LW, LH = logo.size
W = LW + 14
POSTS_H = 46
H = (LH + 12) + 10 + 46 + POSTS_H + 12
im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
cx = W // 2

# the header cabinet: dark shell, a lit red frame, the mark on its white face
y = 0
d.rectangle([0, y, W - 1, y + LH + 11], fill=OUT)
d.rectangle([2, y + 2, W - 3, y + LH + 9], fill=RED_LIT)
d.rectangle([3, y + 3, W - 4, y + 3], fill=RED_LIT2)
im.alpha_composite(logo, ((W - LW) // 2, y + 6))
d.rectangle([W - 3, y + 2, W - 2, y + LH + 10], fill=(150, 30, 30, 255))  # its shaded side
hy = y + LH + 12

# a lattice between the header and the board
lw = 60
for k in range(0, 10):
    d.line([cx - lw // 2 + k * 6, hy, cx - lw // 2 + k * 6 + 6, hy + 9], fill=STEEL)
    d.line([cx - lw // 2 + k * 6 + 6, hy, cx - lw // 2 + k * 6, hy + 9], fill=STEEL_D)
d.rectangle([cx - lw // 2, hy, cx + lw // 2, hy], fill=STEEL_L); d.rectangle([cx - lw // 2, hy + 9, cx + lw // 2, hy + 9], fill=STEEL_D)
by = hy + 10

# the price board: two-size pixel letters, the member price in red
BW = 78
d.rectangle([cx - BW // 2 - 4, by, cx + BW // 2 + 4, by + 45], fill=OUT)
d.rectangle([cx - BW // 2 - 2, by + 2, cx + BW // 2 + 2, by + 43], fill=STEEL_D)
d.rectangle([cx - BW // 2, by + 4, cx + BW // 2, by + 41], fill=BOARD)
lines = [('REG ', '8.99', INK), ('MBR ', '8.98', PRICE_RED), ('SAVE 1¢', '', INK)]
for i, (a, b, col) in enumerate(lines):
    full = a + b
    x = cx - tw2(full) // 2
    yy = by + 7 + i * 12
    text2(d, x, yy, a, INK)
    if b: text2(d, x + tw2(a) + 2, yy, b, col)
py = by + 46

# two steel posts, lit from the left, down to a concrete base
for px in (cx - 22, cx + 14):
    d.rectangle([px, py, px + 7, py + POSTS_H - 1], fill=STEEL)
    d.rectangle([px, py, px + 1, py + POSTS_H - 1], fill=STEEL_L)
    d.rectangle([px + 6, py, px + 7, py + POSTS_H - 1], fill=STEEL_D)
    d.rectangle([px - 1, py + POSTS_H - 4, px + 8, py + POSTS_H - 1], fill=STEEL_D)
gy = py + POSTS_H
d.rectangle([cx - 34, gy, cx + 34, gy + 11], fill=OUT)
d.rectangle([cx - 33, gy + 1, cx + 33, gy + 10], fill=CONC)
d.rectangle([cx - 33, gy + 1, cx + 33, gy + 2], fill=CONC_L)
d.rectangle([cx - 33, gy + 8, cx + 33, gy + 10], fill=CONC_D)
im = im.crop(im.getbbox())
im.save('assets/backdrops/cm-gas-sign.png')
pv = Image.new('RGBA', (im.width + 10, im.height + 10), (70, 64, 84, 255)); pv.alpha_composite(im, (5, 5))
pv.resize((pv.width * 3, pv.height * 3), Image.NEAREST).save('/tmp/pylon.png')
print('pylon', im.size)
