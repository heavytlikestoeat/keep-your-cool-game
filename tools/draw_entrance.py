"""The SP entrance from inside: a wall at an angle across your path (near end low-left, far end
high-right, so you see its store-side face), with sliding glass doors you walk through. Drawn in
layers so the game can split it down the middle (front half over Heavy T, back half behind) and
slide the two middle panels apart. The glass is see-through: the lot shows through it.
Image space: 120 x 216; the wall's base runs from (0, 216) to (120, 176)."""
from PIL import Image, ImageDraw
W, H = 120, 216
def B(t): return (W * t, 216 - 40 * t)
def quad(t0, t1, h0, h1):
    (x0, y0), (x1, y1) = B(t0), B(t1)
    return [(x0, y0 - h0), (x1, y1 - h0), (x1, y1 - h1), (x0, y0 - h1)]
FRAME, FRAME2, GLASS, SHINE = (58, 48, 44, 255), (92, 78, 70, 255), (196, 224, 236, 54), (255, 255, 255, 110)
BRICK, BRICK2, MORTAR = (146, 74, 58, 255), (128, 64, 50, 255), (96, 72, 64, 255)
DOOR_H, HEADER, TRANSOM = 112, 124, 160
def wall_layer():
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); P = im.load()
    # brick everywhere the wall is solid: the two jambs, and above the transom up to the ceiling
    for poly in (quad(0, 0.08, 0, 260), quad(0.92, 1, 0, 260), quad(0.08, 0.92, TRANSOM, 260)):
        d.polygon(poly, fill=BRICK)
    for y in range(H):  # mortar courses run parallel to the base (they slope with the wall)
        for x in range(W):
            if P[x, y][3] == 0: continue
            t = x / W; up = (216 - 40 * t) - y
            if int(up) % 5 == 0: P[x, y] = MORTAR
            elif (int(x + (int(up) // 5 % 2) * 6) % 12) == 0: P[x, y] = MORTAR
            elif (int(up) // 5 + int(x) // 12) % 3 == 0: P[x, y] = BRICK2
    # the door frame: header, transom glass, the sidelites (fixed glass) and their mullions
    d.polygon(quad(0.08, 0.92, DOOR_H, HEADER), fill=FRAME)
    d.line([B(0.08)[0], B(0.08)[1] - HEADER, B(0.92)[0], B(0.92)[1] - HEADER], fill=FRAME2)
    for t0, t1 in ((0.08, 0.5), (0.5, 0.92)):
        d.polygon(quad(t0, t1, HEADER, TRANSOM), fill=GLASS)
    d.polygon(quad(0.49, 0.51, HEADER, TRANSOM), fill=FRAME)
    for t0, t1 in ((0.08, 0.25), (0.75, 0.92)):
        d.polygon(quad(t0, t1, 0, DOOR_H), fill=GLASS)
        d.polygon(quad(t0, t0 + 0.015, 0, DOOR_H), fill=FRAME); d.polygon(quad(t1 - 0.015, t1, 0, DOOR_H), fill=FRAME)
        d.polygon(quad(t0, t1, 0, 4), fill=FRAME)
    # a sensor box over the doors
    d.polygon(quad(0.45, 0.55, HEADER + 2, HEADER + 6), fill=(150, 150, 156, 255))
    # glass shine
    for t0 in (0.12, 0.8):
        (x0, y0) = B(t0); d.line([(x0, y0 - 30), (x0 + 6, y0 - 70)], fill=SHINE)
    return im
def panel(t0, t1):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.polygon(quad(t0, t1, 0, DOOR_H), fill=GLASS)
    for a, b in ((t0, t0 + 0.02), (t1 - 0.02, t1)): d.polygon(quad(a, b, 0, DOOR_H), fill=FRAME)
    d.polygon(quad(t0, t1, 0, 6), fill=FRAME); d.polygon(quad(t0, t1, DOOR_H - 3, DOOR_H), fill=FRAME)
    d.polygon(quad(t0 + 0.03, t1 - 0.03, 52, 54), fill=FRAME2)   # push bar
    (x0, y0) = B(t0 + 0.05); d.line([(x0, y0 - 40), (x0 + 5, y0 - 80)], fill=SHINE)
    return im
wall = wall_layer()
SPLIT = 48  # t = 0.4, where the base crosses your lane (y 200)
front, back = wall.copy(), wall.copy()
for y in range(H):
    for x in range(W):
        if x >= SPLIT: front.putpixel((x, y), (0, 0, 0, 0))
        else: back.putpixel((x, y), (0, 0, 0, 0))
front.save('assets/backdrops/door-front.png'); back.save('assets/backdrops/door-back.png')
panel(0.25, 0.5).save('assets/backdrops/door-panel-l.png')
panel(0.5, 0.75).save('assets/backdrops/door-panel-r.png')
# preview: closed and open over a stand-in lot color
for name, dt in (('closed', 0), ('open', 0.17)):
    bg = Image.new('RGBA', (W, H), (120, 100, 110, 255))
    bg.alpha_composite(wall)
    for k, s in (('l', -1), ('r', 1)):
        p = Image.open(f'assets/backdrops/door-panel-{k}.png'); off = Image.new('RGBA', (W, H)); off.alpha_composite(p, (int(s * W * dt), int(-s * 40 * dt)))
        bg.alpha_composite(off)
    bg.resize((W * 3, H * 3), Image.NEAREST).save(f'/tmp/door-{name}.png')
print('ok')
