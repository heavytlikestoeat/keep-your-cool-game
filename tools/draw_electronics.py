"""The Costmore electronics half of the TV department (sound, and Crapple):

  cm-speaker-tower.png  a floor-standing speaker: black cabinet, a tweeter and two woofer rings (the woofers'
                        cones are separate, cm-woofer.png, so they can pump to the bass)
  cm-woofer.png         a woofer cone (drawn over the tower's rings, scaled on the beat)
  cm-sub.png            a subwoofer cube, one big ring (its cone is cm-woofer too, bigger)
  cm-soundbar.png       a soundbar
  cm-crapple.png        the Crapple mark: an apple with a bite out of it and a worm poking out, white,
                        with CRAPPLE under it, for a backlit panel on the wall
  cm-laptop.png / cm-tablet.png / cm-phone.png   Crapple devices on the display tables; their screens are
                        left transparent: the video plays behind them

Run from the repo root: python3 tools/draw_electronics.py"""
import sys
from PIL import Image, ImageDraw
sys.path.insert(0, 'tools')
from letter_signs import F as GLYPH

CAB, CAB_L, CAB_D = (34, 32, 38, 255), (62, 60, 70, 255), (18, 17, 22, 255)
RING = (80, 78, 90, 255)

def save(im, name): im.save(f'assets/backdrops/{name}.png')

# speaker tower: 24 x 72
t = Image.new('RGBA', (24, 72), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
d.rectangle([0, 0, 23, 71], fill=CAB_D); d.rectangle([1, 1, 22, 70], fill=CAB); d.line([(1, 1), (1, 70)], fill=CAB_L)
d.ellipse([8, 5, 15, 12], fill=RING); d.ellipse([10, 7, 13, 10], fill=(150, 150, 160, 255))           # tweeter
for cy in (26, 48): d.ellipse([3, cy - 9, 20, cy + 8], fill=RING); d.ellipse([4, cy - 8, 19, cy + 7], fill=CAB_D)
d.rectangle([2, 66, 21, 69], fill=CAB_D)
save(t, 'cm-speaker-tower')

# woofer cone: 15 x 15
w = Image.new('RGBA', (15, 15), (0, 0, 0, 0)); d = ImageDraw.Draw(w)
d.ellipse([0, 0, 14, 14], fill=(46, 44, 52, 255)); d.ellipse([2, 2, 12, 12], fill=(58, 56, 66, 255))
d.ellipse([5, 5, 9, 9], fill=(96, 94, 108, 255)); d.point((6, 6), fill=(150, 150, 165, 255))
save(w, 'cm-woofer')

# subwoofer: 30 x 30
s = Image.new('RGBA', (30, 30), (0, 0, 0, 0)); d = ImageDraw.Draw(s)
d.rectangle([0, 0, 29, 29], fill=CAB_D); d.rectangle([1, 1, 28, 28], fill=CAB); d.line([(1, 1), (28, 1)], fill=CAB_L)
d.ellipse([3, 3, 26, 26], fill=RING); d.ellipse([4, 4, 25, 25], fill=CAB_D)
save(s, 'cm-sub')

# soundbar: 64 x 7
b = Image.new('RGBA', (64, 7), (0, 0, 0, 0)); d = ImageDraw.Draw(b)
d.rounded_rectangle([0, 0, 63, 6], radius=2, fill=CAB_D); d.rounded_rectangle([1, 1, 62, 5], radius=2, fill=CAB)
for x in range(4, 60, 2): d.point((x, 3), fill=(70, 68, 80, 255))
d.point((58, 2), fill=(120, 220, 255, 255))
save(b, 'cm-soundbar')

# the Crapple mark: 40 x 52
WHITE = (250, 250, 252, 255)
c = Image.new('RGBA', (40, 52), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
d.ellipse([4, 10, 22, 36], fill=WHITE); d.ellipse([16, 10, 34, 36], fill=WHITE)    # the apple's two lobes
d.ellipse([8, 24, 30, 40], fill=WHITE)
d.ellipse([28, 16, 40, 28], fill=(0, 0, 0, 0))                                        # the bite
d.polygon([(19, 9), (22, 2), (26, 0), (23, 7)], fill=WHITE)                          # the leaf
# the worm: out of the bite, a little wave and a face
for i, (x, y) in enumerate([(29, 22), (31, 20), (33, 19), (35, 20), (36, 18), (36, 16)]):
    d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=(236, 140, 160, 255))
d.point((37, 15), fill=(30, 30, 30, 255))
P = c.load()
x0 = (40 - (sum(len(GLYPH[ch][0]) + 1 for ch in 'CRAPPLE') - 1)) // 2
for ch in 'CRAPPLE':
    for j, row in enumerate(GLYPH[ch]):
        for i, bit in enumerate(row):
            if bit == '1': P[x0 + i, 45 + j] = WHITE
    x0 += len(GLYPH[ch][0]) + 1
save(c, 'cm-crapple')

# devices (screen pixels left transparent: the video plays behind)
SIL, SIL_D, SIL_L = (196, 198, 206, 255), (150, 152, 162, 255), (226, 228, 234, 255)
lap = Image.new('RGBA', (34, 24), (0, 0, 0, 0)); d = ImageDraw.Draw(lap)
d.rectangle([2, 0, 31, 18], fill=(20, 20, 24, 255)); d.rectangle([4, 2, 29, 16], fill=(0, 0, 0, 0))  # lid, screen hole
d.polygon([(0, 19), (33, 19), (31, 23), (2, 23)], fill=SIL); d.line([(0, 19), (33, 19)], fill=SIL_L)
d.line([(2, 23), (31, 23)], fill=SIL_D); d.rectangle([13, 20, 20, 21], fill=SIL_D)
save(lap, 'cm-laptop')
tab = Image.new('RGBA', (18, 24), (0, 0, 0, 0)); d = ImageDraw.Draw(tab)
d.rounded_rectangle([0, 0, 17, 23], radius=2, fill=(24, 24, 28, 255)); d.rectangle([2, 2, 15, 21], fill=(0, 0, 0, 0))
save(tab, 'cm-tablet')
ph = Image.new('RGBA', (9, 16), (0, 0, 0, 0)); d = ImageDraw.Draw(ph)
d.rounded_rectangle([0, 0, 8, 15], radius=2, fill=(24, 24, 28, 255)); d.rectangle([1, 2, 7, 13], fill=(0, 0, 0, 0))
save(ph, 'cm-phone')

pv = Image.new('RGBA', (240, 80), (40, 38, 50, 255))
x = 4
for name in ('cm-speaker-tower', 'cm-sub', 'cm-soundbar', 'cm-crapple', 'cm-laptop', 'cm-tablet', 'cm-phone'):
    im = Image.open(f'assets/backdrops/{name}.png'); pv.alpha_composite(im, (x, 76 - im.height)); x += im.width + 6
pv.alpha_composite(w, (8, 76 - 72 + 26 - 7 - 1)); pv.alpha_composite(w, (8, 76 - 72 + 48 - 7 - 1))
pv.resize((240 * 4, 80 * 4), Image.NEAREST).save('/tmp/elec.png')
print('ok')
