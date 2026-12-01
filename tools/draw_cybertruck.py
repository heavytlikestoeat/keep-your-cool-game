"""The square-wheeled cyber truck parody, side view facing right (the game flips it), 176x52, no logo.
Flat brushed-steel wedge, dark windows following the roofline, wheel arches, a light bar on the nose."""
from PIL import Image, ImageDraw
W, H = 176, 52
im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); P = im.load()
APEX = 108
def roof(x): return 24 - 24 * x / APEX if x <= APEX else 22 * (x - APEX) / (W - 1 - APEX)
body = [(0, 24), (APEX, 0), (W - 1, 22), (W - 1, 36), (W - 8, 51), (3, 51), (0, 45)]
d.polygon(body, fill=(170, 174, 182, 255))
for x in range(W):                      # shading: a bright edge on the roof, darker lower panels
    for y in range(H):
        if P[x, y][3] == 0: continue
        r = roof(x)
        if y < r + 2: P[x, y] = (214, 218, 224, 255)
        elif y > 39: P[x, y] = (128, 132, 140, 255)
        elif y > 37: P[x, y] = (110, 114, 122, 255)
        if 40 <= x <= 152 and r + 4 <= y <= r + 11: P[x, y] = (30, 32, 42, 255)       # window band
        if 40 <= x <= 152 and abs(y - (r + 5)) < 1 and x % 3 == 0: P[x, y] = (70, 76, 92, 255)  # glare
for sx in (72, 114):                    # door seams
    for y in range(int(roof(sx)) + 12, 50): P[sx, y] = (120, 124, 132, 255)
for cx in (38, 136):                    # wheel arches
    d.polygon([(cx - 18, 51), (cx - 13, 33), (cx + 13, 33), (cx + 18, 51)], fill=(26, 26, 30, 255))
for x in range(150, W):                 # the light bar across the nose
    y = int(roof(x)) + 1
    if 0 <= y < H: P[x, y] = (248, 250, 255, 255); P[x, min(H - 1, y + 1)] = (200, 220, 255, 255)
for y in range(25, 31): P[0, y] = (230, 40, 40, 255); P[1, y] = (180, 30, 34, 255)   # tail light bar
d.line(body + [body[0]], fill=(52, 54, 62, 255))   # a hard outline, slightly MS Paint
im.save('assets/sprites/cybertruck.png')
im.resize((W * 3, H * 3), Image.NEAREST).save('/tmp/truck3x.png')
print('ok')
