"""The butcher counter, rebuilt: a full-height subway tile wall with a dark fascia and dark returns at
both ends (where the butcher starts and stops), steel doors to the back room; the cases in layers
(back, contents go between, glass on top): stainless rail, glass, price rail, brushed steel front,
kick plate; a puddle."""
from PIL import Image, ImageDraw
W, H = 372, 142  # the wall: from under the ceiling (y 34) to where the wall meets the floor (y 176)
im = Image.new('RGBA', (W, H), (236, 234, 226, 255)); d = ImageDraw.Draw(im); P = im.load()
for y in range(H):
    for x in range(W):
        row = y // 6
        if y % 6 == 5 or (x + (6 if row % 2 else 0)) % 12 == 11: P[x, y] = (196, 192, 182, 255)
        elif y % 6 == 0: P[x, y] = (250, 249, 244, 255)
DARK, DARK2, HI = (52, 54, 58, 255), (36, 38, 42, 255), (92, 96, 102, 255)
d.rectangle([0, 0, W - 1, 15], fill=DARK); d.line([(0, 15), (W, 15)], fill=DARK2); d.line([(0, 0), (W, 0)], fill=HI)  # fascia
d.rectangle([0, 16, W - 1, 18], fill=(150, 40, 36, 255))  # red trim under it
for x0 in (0, W - 9):  # the returns: the butcher's frame, top to bottom
    d.rectangle([x0, 0, x0 + 8, H - 1], fill=DARK); d.line([(x0 + 1, 0), (x0 + 1, H - 1)], fill=HI); d.line([(x0 + 8, 0), (x0 + 8, H - 1)], fill=DARK2)
d.rectangle([9, H - 4, W - 10, H - 1], fill=(120, 118, 112, 255))  # cove base where the tile meets the floor
# the back room: steel double doors with round windows
DX, DW, DT = 262, 44, 62
d.rectangle([DX - 3, DT - 3, DX + DW + 2, H - 1], fill=(90, 92, 96, 255))
for k in (0, 1):
    x0 = DX + k * (DW // 2); x1 = x0 + DW // 2 - 1
    d.rectangle([x0, DT, x1, H - 1], fill=(176, 182, 188, 255), outline=(70, 74, 80, 255))
    d.line([(x0 + 1, DT + 1), (x0 + 1, H - 2)], fill=(214, 220, 226, 255))
    cx = (x0 + x1) // 2
    d.ellipse([cx - 5, DT + 10, cx + 5, DT + 20], fill=(70, 86, 100, 255), outline=(50, 54, 60, 255))
    d.line([(cx - 2, DT + 12), (cx + 1, DT + 15)], fill=(190, 210, 224, 255))
    d.rectangle([x0 + 2, H - 14, x1 - 2, H - 3], fill=(140, 146, 152, 255), outline=(90, 94, 100, 255))
im.save('assets/backdrops/butcher-wall.png')

# a case: 118 x 76, standing on the floor
CW, CH = 118, 98
GT, GB = 5, 38  # the glass window, top to bottom
def case(bed, out):
    c = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); d = ImageDraw.Draw(c)
    d.rectangle([0, 0, CW - 1, 4], fill=(196, 200, 206, 255)); d.line([(0, 0), (CW, 0)], fill=(230, 234, 238, 255)); d.line([(0, 4), (CW, 4)], fill=(120, 124, 130, 255))
    d.rectangle([2, GT, CW - 3, GB], fill=(214, 224, 230, 255))  # inside, lit
    d.line([(2, GT), (CW - 3, GT)], fill=(250, 252, 255, 255))     # the case light
    bed(d)
    d.rectangle([0, GB + 1, CW - 1, GB + 4], fill=(170, 176, 182, 255))  # price rail
    for tx in range(10, CW - 10, 22): d.rectangle([tx, GB + 2, tx + 5, GB + 3], fill=(250, 250, 250, 255))
    for x in range(CW):  # brushed steel front
        v = 158 + (8 if x % 3 == 0 else 0) - (6 if x % 7 == 0 else 0)
        d.line([(x, GB + 5), (x, CH - 7)], fill=(v, v + 4, v + 8, 255))
    d.line([(0, GB + 18), (CW, GB + 18)], fill=(128, 132, 138, 255))
    for vx in range(16, CW - 16, 6): d.line([(vx, CH - 11), (vx + 3, CH - 11)], fill=(90, 94, 100, 255))
    d.rectangle([0, CH - 6, CW - 1, CH - 1], fill=(48, 50, 54, 255))
    d.rectangle([0, 0, CW - 1, CH - 1], outline=(70, 74, 80, 255))
    c.save(out)
def straw(d): d.rectangle([2, GB - 5, CW - 3, GB], fill=(214, 186, 112, 255)); [d.point((x, GB - 5 + (x * 7) % 5), fill=(240, 214, 140, 255)) for x in range(2, CW - 2)]
def trays(d): d.rectangle([2, GB - 4, CW - 3, GB], fill=(244, 244, 240, 255)); d.line([(2, GB - 4), (CW - 3, GB - 4)], fill=(200, 200, 196, 255))
def ice(d):
    d.rectangle([2, GB - 7, CW - 3, GB], fill=(226, 240, 248, 255))
    for x in range(2, CW - 2, 3): d.point((x, GB - 7 + (x * 5) % 6), fill=(255, 255, 255, 255)); d.point((x + 1, GB - 3 + (x * 3) % 3), fill=(190, 214, 230, 255))
case(straw, 'assets/backdrops/butcher-case-poultry.png')
case(trays, 'assets/backdrops/butcher-case-meat.png')
case(ice, 'assets/backdrops/butcher-case-fish.png')
# the glass, drawn over what's in the case: a breath of tint, glare, the end posts
g = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); d = ImageDraw.Draw(g)
d.rectangle([2, GT, CW - 3, GB], fill=(200, 230, 245, 34))
for ox in (14, 60, 92):
    for i in range(18):
        for w_ in range(2):
            x, y = ox + i + w_, GB - 2 - i
            if GT < y < GB: g.putpixel((x, y), (255, 255, 255, 70))
d.rectangle([0, GT, 2, GB], fill=(120, 124, 130, 255)); d.rectangle([CW - 3, GT, CW - 1, GB], fill=(120, 124, 130, 255))
g.save('assets/backdrops/butcher-case-glass.png')
# the puddle: flat, a soft blue with a shine
p = Image.new('RGBA', (36, 7), (0, 0, 0, 0)); d = ImageDraw.Draw(p)
d.ellipse([0, 0, 35, 6], fill=(120, 180, 220, 150)); d.ellipse([3, 1, 32, 5], fill=(160, 210, 240, 170))
d.line([(8, 2), (15, 2)], fill=(255, 255, 255, 220)); d.line([(20, 4), (24, 4)], fill=(255, 255, 255, 180))
p.save('assets/sprites/puddle.png'); print('ok')
# (the wet floor A-frame, front view, is drawn by hand in assets/sprites/aframe-up.png: warning triangle with a slipping figure, WET)
