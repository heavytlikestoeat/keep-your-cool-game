"""Parking-lot island pieces, front-on at dusk: a grass top with a few tufts, a concrete curb face.
cm-island-tile.png (16 wide, tiles) and cm-island-cap.png (the rounded left end; flip it for the right).
Also crops the PixelLab tree (dropping its planter) and stop sign: cm-tree.png, cm-stop.png.
usage: python3 -I tools/draw_island.py <tree.png> <stop.png>"""
import sys, random
from PIL import Image
random.seed(7)
H = 16
GR = [(58, 92, 62), (66, 104, 68), (74, 114, 72), (52, 84, 58)]
CURB_T, CURB, CURB_D, SH = (196, 192, 198), (150, 146, 156), (118, 114, 126), (40, 36, 52)

def tile(w, cap=False):
    im = Image.new('RGBA', (w, H), (0, 0, 0, 0)); px = im.load()
    for x in range(w):
        # (a cap rounds the corner: the first columns start lower)
        r = 0 if not cap else max(0, 4 - x) if x < 4 else 0
        for y in range(2 + r, 10):
            px[x, y] = GR[(x * 7 + y * 3 + random.randint(0, 3)) % 4] + (255,)
        if 2 + r < 10: px[x, 2 + r] = (90, 128, 80, 255)  # far edge catching the light
        px[x, 10] = CURB_T + (255,)
        for y in range(11, 14): px[x, y] = (CURB if y < 13 else CURB_D) + (255,)
        px[x, 14] = SH + (255,)
        if cap and x == 0:
            for y in range(2 + r, 15): px[x, y] = SH + (255,)
    # tufts above the grass
    for _ in range(w // 5):
        x = random.randint(1 if cap else 0, w - 1)
        px[x, 1] = GR[2] + (255,)
        if random.random() < 0.5: px[x, 0] = GR[1] + (255,)
    return im

tile(16).save('assets/backdrops/cm-island-tile.png')
tile(8, cap=True).save('assets/backdrops/cm-island-cap.png')
t = Image.open(sys.argv[1]).convert('RGBA')
# drop the planter the tree came with: cut at the first row from the bottom that's mostly trunk
bb = t.getbbox(); t = t.crop(bb); px = t.load(); W, Hh = t.size
cut = Hh
for y in range(Hh - 1, 0, -1):
    n = sum(1 for x in range(W) if px[x, y][3])
    if n <= 4: cut = y + 1; break
t.crop((0, 0, W, cut)).save('assets/backdrops/cm-tree.png')
s = Image.open(sys.argv[2]).convert('RGBA'); s.crop(s.getbbox()).save('assets/backdrops/cm-stop.png')
print('tree', t.crop((0, 0, W, cut)).size, 'stop', s.crop(s.getbbox()).size)
