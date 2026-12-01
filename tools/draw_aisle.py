"""Aisle pieces drawn by hand: the EMPTY shelf (three slices so it stretches to any width: you can
stand on it) and the hanging aisle signs."""
from PIL import Image, ImageDraw
H = 62                       # top shelf 2 px down = world y 140 when the base sits on the floor (200)
UP, UP2, SHELF, SHELF2, PEG, PEGH, TAG = (14, 14, 16, 255), (70, 72, 76, 255), (206, 208, 210, 255), (150, 152, 156, 255), (58, 56, 62, 255), (76, 74, 80, 255), (250, 248, 236, 255)
SHELVES = (2, 24, 46)
def middle(w=16, tags=True):
    im = Image.new('RGBA', (w, H), (0, 0, 0, 0)); P = im.load()
    for y in range(H):
        for x in range(w):
            P[x, y] = PEG if not (x % 4 == 1 and y % 4 == 1) else PEGH   # pegboard back, bare
    for sy in SHELVES:
        for x in range(w):
            P[x, sy] = SHELF; P[x, sy + 1] = SHELF; P[x, sy + 2] = SHELF2
            P[x, sy + 3] = TAG if tags else SHELF2                       # the empty price-tag strip
        P[w // 2, sy + 4] = (0, 0, 0, 0)
    for y in range(56, H):
        for x in range(w): P[x, y] = (18, 18, 20, 255)                  # kick plate
    return im
def cap(right):
    im = Image.new('RGBA', (4, H), (0, 0, 0, 0)); P = im.load()
    for y in range(H):
        for x in range(4): P[x, y] = UP if (x == 0) != right else UP2
    return im
middle().save('assets/backdrops/shelf-empty-mid.png')
cap(False).save('assets/backdrops/shelf-empty-l.png'); cap(True).save('assets/backdrops/shelf-empty-r.png')
# the out-of-stock tag that gets stuck on an empty section
t = Image.new('RGBA', (22, 9), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
d.rectangle([0, 0, 21, 8], fill=(240, 120, 40, 255)); d.rectangle([1, 1, 20, 7], fill=(252, 150, 60, 255))
src = open('tools/letter_signs.py').read().split("def text_w")[0]; ns = {}; exec(src, ns); F = ns['F']
x = 2
for c in 'SOLD':
    for j, row in enumerate(F[c]):
        for i, b in enumerate(row):
            if b == '1': t.putpixel((x + i, 2 + j), (255, 255, 255, 255))
    x += len(F[c][0]) + 1
t.save('assets/backdrops/tag-soldout.png')
print('ok')
