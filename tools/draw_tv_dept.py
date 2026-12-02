"""The Costmore TV department's props (the TVs themselves are drawn in code: their screens play video):

  cm-tvbox-l/m/s.png   TV boxes, big to small (85", 65", 50"), brown cardboard, a TV printed on the side,
                       parody brands (SAMSUNK, SONNY, VIZZY): stacked on pallets, they're platforms
  cm-pallet.png        a wood pallet, the stacks stand on them
  cm-flatbed.png       a flatbed cart (steel deck, four casters, a U handle at the back) carrying an 85"
                       box lying flat: pushed down the floor at you

Run from the repo root: python3 tools/draw_tv_dept.py"""
import sys
from PIL import Image, ImageDraw
sys.path.insert(0, 'tools')
from letter_signs import F as GLYPH
GLYPH = dict(GLYPH, M=['10001', '11011', '10101', '10001', '10001'], W=['10001', '10001', '10101', '11011', '10001'])
GLYPH['"'] = ['101', '101', '000', '000', '000']

INK = (36, 30, 28, 255)
CARD, CARD_D, CARD_L = (184, 142, 96, 255), (150, 112, 74, 255), (204, 166, 120, 255)

def tw(t): return sum(len(GLYPH[c][0]) + 1 for c in t) - 1
def text(im, x, y, t, col):
    P = im.load()
    for ch in t:
        for j, row in enumerate(GLYPH[ch]):
            for i, b in enumerate(row):
                if b == '1': P[x + i, y + j] = col
        x += len(GLYPH[ch][0]) + 1

def tvbox(w, h, brand, size):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w - 1, h - 1], fill=CARD_D)
    d.rectangle([1, 1, w - 2, h - 2], fill=CARD)
    d.line([(1, 1), (w - 2, 1)], fill=CARD_L)                         # the top edge catching the light
    d.rectangle([1, h - 4, w - 2, h - 2], fill=CARD_D)                # shade at the foot
    # the TV printed on the side: a black panel, a bright screen with a sunset on it
    sx0, sy0, sx1, sy1 = 5, 5, w - 6, h - 12
    d.rectangle([sx0, sy0, sx1, sy1], fill=(22, 20, 26, 255))
    for y in range(sy0 + 1, sy1):
        t = (y - sy0) / max(1, sy1 - sy0)
        d.line([(sx0 + 1, y), (sx1 - 1, y)], fill=(int(60 + 190 * t), int(80 + 60 * t), int(200 - 90 * t), 255))
    d.ellipse([w // 2 - 4, sy1 - 7, w // 2 + 4, sy1 + 1], fill=(255, 220, 120, 255))  # the sun going down
    d.rectangle([sx0 + 1, sy1 - 2, sx1 - 1, sy1 - 1], fill=(40, 30, 60, 255))
    # the brand and the size along the bottom
    text(im, 5, h - 9, brand, INK)
    text(im, w - 5 - tw(size), h - 9, size, (190, 40, 36, 255))
    # tape across the top
    d.rectangle([w // 2 - 3, 0, w // 2 + 3, 3], fill=(214, 196, 150, 255))
    return im

tvbox(96, 58, 'SAMSUNK', '85"').save('assets/backdrops/cm-tvbox-l.png')
tvbox(76, 46, 'SONNY', '65"').save('assets/backdrops/cm-tvbox-m.png')
tvbox(58, 36, 'VIZZY', '50"').save('assets/backdrops/cm-tvbox-s.png')

# the pallet: slats over three stringers
pal = Image.new('RGBA', (104, 8), (0, 0, 0, 0)); d = ImageDraw.Draw(pal)
WOOD, WOOD_D = (176, 140, 92, 255), (122, 94, 60, 255)
d.rectangle([0, 0, 103, 2], fill=WOOD); d.line([(0, 2), (103, 2)], fill=WOOD_D)
for x in (0, 48, 96): d.rectangle([x, 3, x + 7, 7], fill=WOOD_D); d.rectangle([x + 1, 3, x + 6, 6], fill=WOOD)
for x in range(9, 96, 13): d.line([(x, 0), (x, 1)], fill=WOOD_D)
pal.save('assets/backdrops/cm-pallet.png')

# the flatbed with an 85" box lying on it (the handle at the back, on the right: it comes at you leftward)
fb = Image.new('RGBA', (132, 44), (0, 0, 0, 0)); d = ImageDraw.Draw(fb)
STEEL, STEEL_D = (88, 92, 104, 255), (52, 54, 62, 255)
box = tvbox(96, 58, 'SAMSUNK', '85"').rotate(0)
flat = Image.new('RGBA', (110, 20), (0, 0, 0, 0)); fd = ImageDraw.Draw(flat)   # the box on its back: you see its long edge
fd.rectangle([0, 0, 109, 19], fill=CARD_D); fd.rectangle([1, 1, 108, 18], fill=CARD); fd.line([(1, 1), (108, 1)], fill=CARD_L)
text(flat, 4, 8, 'SAMSUNK', INK); text(flat, 106 - tw('85"'), 8, '85"', (190, 40, 36, 255))
text(flat, 44, 8, 'THIS SIDE UP', INK)
fd.rectangle([60, 0, 64, 2], fill=(214, 196, 150, 255))
fb.alpha_composite(flat, (6, 12))
d.rectangle([2, 32, 117, 35], fill=STEEL); d.line([(2, 35), (117, 35)], fill=STEEL_D)           # the deck
for x in (10, 30, 88, 108): d.rectangle([x - 1, 36, x + 1, 38], fill=STEEL_D); d.ellipse([x - 3, 38, x + 3, 43], fill=(30, 30, 34, 255)); d.point((x, 40), fill=(150, 150, 160, 255))  # casters
d.rectangle([118, 2, 120, 35], fill=STEEL); d.rectangle([128, 2, 130, 35], fill=STEEL)       # the U handle
d.rectangle([118, 2, 130, 4], fill=STEEL); d.line([(121, 2), (121, 35)], fill=STEEL_D)
d.rectangle([117, 30, 130, 33], fill=STEEL_D)
fb.save('assets/backdrops/cm-flatbed.png')

pv = Image.new('RGBA', (360, 80), (90, 86, 100, 255))
x = 4
for k in ('l', 'm', 's'):
    b = Image.open(f'assets/backdrops/cm-tvbox-{k}.png'); pv.alpha_composite(b, (x, 4)); x += b.width + 6
pv.alpha_composite(pal, (4, 66)); pv.alpha_composite(fb, (x - 6 - 132 + 120, 30)) if False else None
pv2 = Image.new('RGBA', (360, 130), (90, 86, 100, 255)); pv2.alpha_composite(pv, (0, 0)); pv2.alpha_composite(fb, (120, 82)); pv2.alpha_composite(pal, (4, 100))
pv2.resize((360 * 3, 130 * 3), Image.NEAREST).save('/tmp/tvdept.png')
print('ok')
