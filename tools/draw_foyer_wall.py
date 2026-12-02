"""The foyer's back wall (its windows are cut out in code, Chicago showing through) (the warehouse front under the covered patio), front-on:

  cm-welcome.png       the big welcome sign: WELCOME TO / the Costmore mark / HOURS / RULES

Run from the repo root: python3 tools/draw_foyer_wall.py"""
import random
import sys
from PIL import Image, ImageDraw
sys.path.insert(0, 'tools')
from letter_signs import F as GLYPH
GLYPH = dict(GLYPH, M=['10001', '11011', '10101', '10001', '10001'], W=['10001', '10001', '10101', '11011', '10001'])
GLYPH[':'] = ['0', '1', '0', '1', '0']
random.seed(5)

RED, RED_D = (214, 44, 40, 255), (150, 28, 28, 255)
BLUE = (28, 62, 140, 255)
WHITE = (246, 244, 240, 255)
INK = (40, 36, 52, 255)
FRAME, FRAME2 = (66, 58, 52, 255), (96, 86, 78, 255)
SILL = (170, 160, 140, 255)

def tw(t, s=1): return sum((len(GLYPH[c][0]) + 1) * s for c in t) - s
def text(im, x, y, t, col, s=1):
    P = im.load()
    for ch in t:
        g = GLYPH[ch]
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b != '1': continue
                for dx in range(s):
                    for dy in range(s): P[x + i * s + dx, y + j * s + dy] = col
        x += (len(g[0]) + 1) * s
def centered(im, y, t, col, s=1, cx=None):
    cx = im.width // 2 if cx is None else cx
    text(im, cx - tw(t, s) // 2, y, t, col, s)

# ---- the welcome sign ------------------------------------------------------------------------------
lines = [  # (text, colour, scale, gap before)
    ('WELCOME TO', INK, 1, 0),
    ('COSTMORE', RED, 3, 4),
    ('RULE', None, 0, 3),
    ('BULKSALE', BLUE, 1, 3),
    ('HOURS:', BLUE, 1, 9),
    ('7AM FOR OLD PEOPLE', INK, 1, 4),
    ('8AM FOR EVERYONE ELSE', INK, 1, 3),
    ('RULES:', BLUE, 1, 9),
    ('FREE-FOR-ALL.', INK, 1, 4),
    ('EVERY MAN FOR HIMSELF.', INK, 1, 3),
]
SW = max(tw(t, s) for t, _, s, _ in lines if s) + 22
SH = 8 + sum(g + (5 * s if s else 1) for _, _, s, g in lines) + 9
sign = Image.new('RGBA', (SW, SH), (0, 0, 0, 0)); d = ImageDraw.Draw(sign)
d.rectangle([0, 0, SW - 1, SH - 1], fill=INK)                        # the dark frame
d.rectangle([2, 2, SW - 3, SH - 3], fill=(222, 218, 210, 255))
d.rectangle([3, 3, SW - 4, SH - 4], fill=WHITE)
d.rectangle([3, SH - 6, SW - 4, SH - 4], fill=(226, 222, 214, 255))  # a little shade along the bottom
for bx, by in ((6, 6), (SW - 7, 6), (6, SH - 8), (SW - 7, SH - 8)):  # bolts
    d.point((bx, by), fill=(150, 146, 140, 255))
y = 8
for t, col, s, g in lines:
    y += g
    if t == 'RULE':
        d.rectangle([14, y, SW - 15, y], fill=BLUE); y += 1; continue
    if col == RED: centered(sign, y + 1, t, RED_D, s, SW // 2 + 1)  # the mark's drop shadow
    centered(sign, y, t, col, s)
    y += 5 * s
sign.save('assets/backdrops/cm-welcome.png')

print('sign', sign.size)
