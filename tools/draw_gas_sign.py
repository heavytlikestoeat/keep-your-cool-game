"""Letter the Costmore gas price pylon (PixelLab art, blank boards) and crop the pump.
usage: python3 -I tools/draw_gas_sign.py <pylon.png> <pump.png>"""
import sys
from PIL import Image
sys.path.insert(0, 'tools')
from letter_signs import F as G, board_bbox, text_w, draw_text
G['¢'] = ['010', '111', '100', '111', '010']
G['M'] = ['10001', '11011', '10101', '10001', '10001']
import letter_signs
letter_signs.F.update(G)

im = Image.open(sys.argv[1]).convert('RGBA')
im = im.crop(im.getbbox())
px = im.load()
W, H = im.size
# the red header and the white board: flood-fill each from a point well inside it
def find(pred):
    for y in range(H):
        for x in range(W):
            if pred(px[x, y]) and all(pred(px[x + d, y]) for d in range(1, 8) if x + d < W):
                return x + 4, y + 3
hx, hy = find(lambda c: c[3] and c[0] > 180 and c[1] < 80)
x0, y0, x1, y1, _ = board_bbox(im, hx, hy, tol=60)
print('header', x0, y0, x1, y1)
# fill it flat again, letter it
for y in range(y0 + 1, y1):
    for x in range(x0 + 1, x1):
        px[x, y] = (226, 44, 40, 255)
t = 'COSTMORE'
draw_text(px, (x0 + x1 + 1) // 2 - text_w(t) // 2, (y0 + y1) // 2 - 2, t, (252, 246, 236, 255))
# (the board's white has streaks in it, so take every light pixel below the header instead)
light = [(x, y) for y in range(y1 + 4, H) for x in range(W) if px[x, y][3] and min(px[x, y][:3]) > 170]
x0, y0 = min(p[0] for p in light), min(p[1] for p in light)
x1, y1 = max(p[0] for p in light), max(p[1] for p in light)
print('board', x0, y0, x1, y1)
for y in range(y0, y1 + 1):
    for x in range(x0, x1 + 1):
        px[x, y] = (238, 244, 246, 255)
INK, RED = (26, 34, 56, 255), (200, 40, 36, 255)
lines = [('REG ', '8.99', INK), ('MBR ', '8.98', RED), ('SAVE 1¢', '', INK)]
lh = 6
top = (y0 + y1 + 1) // 2 - (len(lines) * lh - 1) // 2
for i, (a, b, col) in enumerate(lines):
    full = a + b
    x = (x0 + x1 + 1) // 2 - text_w(full) // 2
    draw_text(px, x, top + i * lh, a, INK)
    if b: draw_text(px, x + text_w(a) + 1, top + i * lh, b, col)
im.save('assets/backdrops/cm-gas-sign.png')
p = Image.open(sys.argv[2]).convert('RGBA')
p.crop(p.getbbox()).save('assets/backdrops/cm-pump.png')
print('sign', im.size, 'pump', p.crop(p.getbbox()).size)
