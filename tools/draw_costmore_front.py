"""The Costmore warehouse front, in pieces:

  cm-logo.png / cm-logo-sm.png  COSTMORE in red over a blue rule and BULKSALE (the Costco-style mark),
                                big (canopy, foyer) and small (the price pylon's header)
  cmf-front/back.png            the foyer's front wall seen from inside at an angle (like the SP
                                entrance): tan split-face block, an open doorway, windows with muntins
  cmg-front/back.png            the ENTRANCE wall from the foyer side, angled the other way (like the
                                SP exit): a big roll-up door, half down, so you duck under it
  cm-pillar-near.png, cm-corner.png  tan versions of the wall-end pieces

Wall images are 120 x 216. The foyer wall's base runs (0,216) -> (120,176); the ENTRANCE wall's
runs (0,176) -> (120,216). Each is split where its base crosses your lane (y 200): the part on the
near side is drawn over Heavy T, the rest behind him."""
import random
from PIL import Image, ImageDraw
import sys
sys.path.insert(0, 'tools')
from letter_signs import F as GLYPH
GLYPH = dict(GLYPH, M=['10001', '11011', '10101', '10001', '10001'])
random.seed(11)
W, H = 120, 216

RED, RED_D = (214, 44, 40, 255), (150, 28, 28, 255)
BLUE = (28, 62, 140, 255)
WHITE = (246, 244, 240, 255)

def text(img, x, y, t, col, s=1, slope=0.0):
    """Pixel letters; slope shifts each column down by slope px per px (to lie along an angled wall)."""
    P = img.load()
    for ch in t:
        g = GLYPH[ch]
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b != '1': continue
                for dx in range(s):
                    for dy in range(s):
                        px = x + i * s + dx
                        py = y + j * s + dy + int(round(px * slope))
                        if 0 <= px < img.width and 0 <= py < img.height: P[px, py] = col
        x += (len(g[0]) + 1) * s
def tw(t, s=1): return sum((len(GLYPH[c][0]) + 1) * s for c in t) - s

# ---- the logo -----------------------------------------------------------------------------------
def logo(s):
    w = tw('COSTMORE', s) + 6 * s
    h = 5 * s + 3 + 5 + 4 + 3
    im = Image.new('RGBA', (w + 2, h + 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w + 1, h + 1], fill=(40, 36, 52, 255))
    d.rectangle([1, 1, w, h], fill=WHITE)
    text(im, 1 + (w - tw('COSTMORE', s)) // 2, 3, 'COSTMORE', RED, s)
    y = 3 + 5 * s + 2
    d.rectangle([4, y, w - 3, y], fill=BLUE)                       # the line under it
    text(im, 1 + (w - tw('BULKSALE')) // 2, y + 3, 'BULKSALE', BLUE, 1)
    return im
logo(2).save('assets/backdrops/cm-logo.png')
logo(1).save('assets/backdrops/cm-logo-sm.png')

# ---- tan split-face block -----------------------------------------------------------------------
TAN = [(204, 192, 166), (194, 182, 156), (212, 200, 176), (186, 174, 150)]
MORTAR = (158, 148, 128, 255)
def block(P, x, y, up):
    """Colour a wall pixel: 7 px courses along the wall's slope, 16 px blocks, a little rough."""
    course = int(up) // 7
    if int(up) % 7 == 0: return MORTAR
    if int(x + (course % 2) * 8) % 16 == 0: return MORTAR
    c = TAN[(course * 3 + int(x + (course % 2) * 8) // 16) % 4]
    n = random.randint(-6, 6)
    return (c[0] + n, c[1] + n, c[2] + n, 255)

FRAME, FRAME2 = (66, 58, 52, 255), (96, 86, 78, 255)
GLASS = (150, 176, 200, 70)
SHINE = (255, 255, 255, 100)

def wall(base, holes, extra):
    """base(t) -> (x, y) along the wall's foot; holes: (t0, t1, h0, h1) cut out of the block."""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); P = im.load()
    y0, y1 = base(0)[1], base(1)[1]
    for x in range(W):
        t = x / (W - 1)
        by = y0 + (y1 - y0) * t
        for y in range(H):
            up = by - y
            if up < 0: continue
            if any(a <= t <= b and h0 <= up < h1 for a, b, h0, h1 in holes): continue
            P[x, y] = block(P, x, y, up)
    extra(im, base)
    return im

def quad(base, t0, t1, h0, h1):
    (xa, ya), (xb, yb) = base(t0), base(t1)
    return [(xa, ya - h0), (xb, yb - h0), (xb, yb - h1), (xa, ya - h1)]

def split(im, near_left, at):
    front, back = im.copy(), im.copy()
    for y in range(H):
        for x in range(W):
            if (x < at) == near_left: back.putpixel((x, y), (0, 0, 0, 0))
            else: front.putpixel((x, y), (0, 0, 0, 0))
    return front, back

# ---- the foyer's front wall, from inside: an open doorway, two muntin windows ---------------------
def fb(t): return (W * t, 216 - 40 * t)
DOOR_H = 110
WIN = [(0.06, 0.27), (0.73, 0.94)]
def foyer_extra(im, base):
    d = ImageDraw.Draw(im)
    # the doorway's frame: jambs and a header, no doors (it just stands open)
    for a, b in ((0.335, 0.35), (0.65, 0.665)): d.polygon(quad(base, a, b, 0, DOOR_H), fill=FRAME)
    d.polygon(quad(base, 0.335, 0.665, DOOR_H, DOOR_H + 5), fill=FRAME)
    d.line([base(0.335)[0], base(0.335)[1] - DOOR_H - 5, base(0.665)[0], base(0.665)[1] - DOOR_H - 5], fill=FRAME2)
    # the windows: glass (the lot shows through), a frame, and muntins dividing it into small panes
    for a, b in WIN:
        d.polygon(quad(base, a, b, 24, 98), fill=GLASS)
        for h in (24, 97): d.polygon(quad(base, a, b, h, h + 2), fill=FRAME)
        for tt in (a, b - 0.012): d.polygon(quad(base, tt, tt + 0.012, 24, 99), fill=FRAME)
        for k in (1, 2): # muntins: two across...
            tt = a + (b - a) * k / 3; d.polygon(quad(base, tt - 0.004, tt + 0.004, 24, 98), fill=FRAME2)
        for h in (48, 73): d.polygon(quad(base, a, b, h, h + 1), fill=FRAME2)  # ...and two up
        (x0, y0) = base(a + 0.03); d.line([(x0, y0 - 34), (x0 + 5, y0 - 80)], fill=SHINE)
        d.polygon(quad(base, a - 0.01, b + 0.01, 22, 24), fill=(170, 160, 140, 255))  # the sill
fw = wall(fb, [(0.35, 0.65, 0, DOOR_H)] + [(a, b, 24, 98) for a, b in WIN], foyer_extra)
f, b_ = split(fw, True, 48)
f.save('assets/backdrops/cmf-front.png'); b_.save('assets/backdrops/cmf-back.png')

# ---- the ENTRANCE wall, from the foyer: a big roll-up door, half down ------------------------------
def gb(t): return (W * t, 176 + 40 * t)
OPEN = (0.1, 0.9); OPEN_H = 150; DOOR_BOTTOM = 76  # (rolled up a little more: you see the membership checker right inside)
def garage_extra(im, base):
    d = ImageDraw.Draw(im)
    a, b = OPEN
    # the door: slats from the housing down to where it stopped, a heavy bottom bar
    for h in range(DOOR_BOTTOM, OPEN_H):
        col = (204, 206, 210, 255) if (h - DOOR_BOTTOM) % 5 else (150, 152, 160, 255)
        d.polygon(quad(base, a, b, h, h + 1), fill=col)
    d.polygon(quad(base, a, b, DOOR_BOTTOM - 3, DOOR_BOTTOM), fill=(40, 40, 46, 255))   # the rubber edge
    d.polygon(quad(base, a, b, DOOR_BOTTOM, DOOR_BOTTOM + 2), fill=(120, 122, 130, 255))
    # the yellow-and-black hazard stripe along the bottom bar
    for k in range(24):
        tt = a + (b - a) * k / 24
        if k % 2 == 0: d.polygon(quad(base, tt, tt + (b - a) / 48, DOOR_BOTTOM + 2, DOOR_BOTTOM + 5), fill=(240, 196, 40, 255))
    # steel jambs (the tracks the door runs in) and the housing over the opening
    for tt in (a - 0.02, b): d.polygon(quad(base, tt, tt + 0.02, 0, OPEN_H + 6), fill=(150, 154, 162, 255))
    d.polygon(quad(base, a - 0.02, b + 0.02, OPEN_H, OPEN_H + 8), fill=(112, 116, 126, 255))
    # ENTRANCE in big red letters across the block above it, along the wall's slope
    t = 'ENTRANCE'
    s = 2
    x0 = (W - tw(t, s)) // 2
    y0 = int(base(0)[1] - OPEN_H - 30)
    text(im, x0 + 1, y0 + 1, t, RED_D, s, slope=40 / W)
    text(im, x0, y0, t, RED, s, slope=40 / W)
gw = wall(gb, [(OPEN[0], OPEN[1], 0, DOOR_BOTTOM - 3)], garage_extra)
f, b_ = split(gw, False, 72)
f.save('assets/backdrops/cmg-front.png'); b_.save('assets/backdrops/cmg-back.png')

# ---- the wall ends, in the same block -----------------------------------------------------------
for name, w, dark in (('cm-pillar-near', 22, 0.82), ('cm-corner', 18, 0.9)):
    im = Image.new('RGBA', (w, H), (0, 0, 0, 0)); P = im.load()
    for y in range(H):
        for x in range(w):
            c = block(P, x, y, H - y)
            k = dark if x > w * 0.6 else 1.0
            P[x, y] = (int(c[0] * k), int(c[1] * k), int(c[2] * k), 255)
        P[0, y] = (90, 82, 70, 255); P[w - 1, y] = (90, 82, 70, 255)
    im.save(f'assets/backdrops/{name}.png')

# preview
bg = Image.new('RGBA', (W * 2 + 20, H), (70, 64, 84, 255))
bg.alpha_composite(fw, (0, 0)); bg.alpha_composite(gw, (W + 20, 0))
bg.resize((bg.width * 3, H * 3), Image.NEAREST).save('/tmp/cm-front.png')
lg = Image.open('assets/backdrops/cm-logo.png'); sm = Image.open('assets/backdrops/cm-logo-sm.png')
pv = Image.new('RGBA', (lg.width + sm.width + 12, lg.height + 4), (70, 64, 84, 255)); pv.alpha_composite(lg, (2, 2)); pv.alpha_composite(sm, (lg.width + 8, 2))
pv.resize((pv.width * 5, pv.height * 5), Image.NEAREST).save('/tmp/cm-logo.png')
print('ok', Image.open('assets/backdrops/cm-logo.png').size, sm.size)

# ---- the foyer's back wall (the warehouse front, under the covered patio): flat block, tiles across ----
tile = Image.new('RGBA', (64, 176), (0, 0, 0, 0)); P = tile.load()
for y in range(176):
    for x in range(64):
        c = block(P, x, y, 176 - y)
        k = 0.78 + 0.22 * (y / 176)  # darker up under the roof
        P[x, y] = (int(c[0] * k), int(c[1] * k), int(c[2] * k), 255)
tile.save('assets/backdrops/cm-block-tile.png')
print('tile ok')
