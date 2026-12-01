"""A bold, readable pothole for the front lane: a deep dark pit with a bright broken-asphalt rim,
chunks of rubble kicked out, cracks running off both sides, a sliver of slush in the bottom.
54x18 (a 38 px hole plus its rim and cracks); its top edge sits on the floor line."""
from PIL import Image, ImageDraw
import math, random
random.seed(5)
W, H, HOLE = 54, 18, 38
im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); P = im.load()
cx, cy, rx, ry = W / 2, 8.5, HOLE / 2 + 1, 7.0
RIM, RIM2, DARK, DEEP, SLUSH = (196, 190, 182, 255), (150, 144, 140, 255), (40, 38, 46, 255), (14, 12, 20, 255), (120, 150, 176, 255)
for y in range(H):
    for x in range(W):
        e = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2
        jag = 0.12 * math.sin(x * 1.7) + 0.08 * math.sin(x * 3.1 + 1)
        if e < 0.62 + jag * 0.5: P[x, y] = DEEP if y > 4 else DARK
        elif e < 0.82 + jag: P[x, y] = DARK
        elif e < 1.22 + jag: P[x, y] = (232, 226, 214, 255) if y < cy - 3 else (RIM if y < cy else RIM2)
for x in range(int(cx - 8), int(cx + 6)):          # a sliver of slush catching the light
    if P[x, 13][3]: P[x, 13] = SLUSH
for side in (-1, 1):                                 # cracks running off along the lane
    x, y = cx + side * (rx - 1), cy + random.choice((-1, 0, 1))
    for _ in range(7):
        x += side; y += random.choice((-1, 0, 0, 1)); y = max(1, min(H - 2, y))
        if 0 <= int(x) < W: P[int(x), int(y)] = DARK
for _ in range(6):                                   # rubble chunks
    x = random.choice((random.randint(1, 6), random.randint(W - 7, W - 2))); y = random.randint(9, H - 2)
    P[x, y] = RIM; P[min(W - 1, x + 1), y] = RIM2
im.save('assets/sprites/pothole.png')
im.resize((W * 6, H * 6), Image.NEAREST).save('/tmp/pothole6x.png')
print('ok')
