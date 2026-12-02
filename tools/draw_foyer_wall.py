"""The foyer's back wall (the warehouse front under the covered patio), front-on:

  cm-foyer-window.png  a muntin window like the doorway wall's (same frame, sill and muntins), seen
                       straight on; through it, the warehouse: dim, steel racking, lights up top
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

# ---- the window: 46 x 76, three panes across, three up (the doorway wall's are 74 tall, 2 muntins each way)
WW, WH = 46, 76
win = Image.new('RGBA', (WW, WH + 3), (0, 0, 0, 0)); d = ImageDraw.Draw(win)
# the warehouse through the glass: dark, a band of light up top, racking (orange beams, grey uprights) below
for y in range(WH):
    t = y / WH
    c = (int(58 + 40 * (1 - t) ** 3), int(54 + 34 * (1 - t) ** 3), int(62 + 18 * (1 - t) ** 3), 255)
    d.line([(0, y), (WW, y)], fill=c)
for x in (8, 26, 44):
    d.rectangle([x, 14, x + 1, WH], fill=(84, 92, 110, 255))        # rack uprights
for y in (30, 46, 62):
    d.rectangle([0, y, WW, y + 1], fill=(196, 104, 40, 255))         # orange beams
    for x in range(1, WW, 6):                                         # boxes on the shelves
        h = random.randint(4, 9)
        col = random.choice([(150, 118, 80), (128, 100, 70), (170, 140, 96), (92, 110, 150), (176, 60, 56)])
        d.rectangle([x, y - h, x + random.randint(3, 5), y - 1], fill=col + (255,))
for x in (10, 34): d.rectangle([x, 4, x + 5, 5], fill=(255, 240, 200, 255))  # lights
# the glass: a cool sheen, a highlight streak
glass = Image.new('RGBA', win.size, (150, 176, 200, 46)); win.alpha_composite(glass)
d = ImageDraw.Draw(win)
d.line([(6, 52), (14, 10)], fill=(255, 255, 255, 90)); d.line([(8, 54), (16, 12)], fill=(255, 255, 255, 50))
# frame, muntins (two across, two up), the sill
d.rectangle([0, 0, WW - 1, WH - 1], outline=FRAME, width=2)
for k in (1, 2): x = round(WW * k / 3); d.rectangle([x - 1, 0, x, WH - 1], fill=FRAME2)
for k in (1, 2): y = round(WH * k / 3); d.rectangle([0, y, WW - 1, y], fill=FRAME2)
d.rectangle([-1, WH, WW, WH + 2], fill=SILL); d.line([(0, WH + 2), (WW - 1, WH + 2)], fill=(140, 130, 112, 255))
win.save('assets/backdrops/cm-foyer-window.png')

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

pv = Image.new('RGBA', (SW + WW * 2 + 40, max(SH, WH) + 10), (190, 178, 152, 255))
pv.alpha_composite(win, (5, 5)); pv.alpha_composite(sign, (WW + 20, 5)); pv.alpha_composite(win, (WW + SW + 35, 5))
pv.resize((pv.width * 4, pv.height * 4), Image.NEAREST).save('/tmp/foyer-wall.png')
print('window', win.size, 'sign', sign.size)
