"""The SP interior's far layer: a flat brick wall under a wood plank ceiling with a big beam, drawn
by hand so it tiles seamlessly (96 px wide, the brick bond and beam spacing both repeat at 96).
Wall base at y=176, where the floor band starts."""
from PIL import Image, ImageDraw
import random
W, H, BASE = 96, 216, 176
CEIL, BEAM_TOP, BEAM_BOT = 30, 30, 40
im = Image.new('RGBA', (W, H), (0, 0, 0, 255)); d = ImageDraw.Draw(im); P = im.load()
# wood plank ceiling, boards running across, a little darker toward the top
for y in range(CEIL):
    for x in range(W):
        board = y // 5
        base = [(92, 58, 40), (100, 64, 44), (86, 54, 38)][board % 3]
        shade = 0.72 + 0.28 * (y / CEIL)
        c = tuple(int(v * shade) for v in base)
        if y % 5 == 4: c = (52, 32, 24)                       # gaps between boards
        if (x * 7 + board * 13) % 37 == 0: c = tuple(max(0, v - 14) for v in c)  # grain flecks
        P[x, y] = c + (255,)
# the big ceiling beam, with joist ends poking down every 48 px
for y in range(BEAM_TOP, BEAM_BOT):
    for x in range(W):
        c = (116, 74, 50) if y == BEAM_TOP else (96, 60, 42) if y < BEAM_BOT - 2 else (60, 38, 28)
        P[x, y] = c + (255,)
for jx in (8, 56):
    d.rectangle([jx, BEAM_TOP - 8, jx + 9, BEAM_TOP - 1], fill=(76, 48, 34, 255))
    d.line([(jx, BEAM_TOP - 8), (jx + 9, BEAM_TOP - 8)], fill=(110, 72, 50, 255))
# brick, running bond: 12x5 bricks (11x4 + 1 px mortar), rows offset by 6
random.seed(4)
MORTAR = (96, 74, 66, 255)
tones = [(150, 74, 56), (140, 68, 52), (158, 82, 60), (130, 62, 48), (146, 80, 64), (122, 60, 50)]
row_tones = {}
for y in range(BEAM_BOT, BASE):
    r = (y - BEAM_BOT) // 5
    off = 6 if r % 2 else 0
    for x in range(W):
        bx = (x + off) % W
        col = bx // 12
        if (y - BEAM_BOT) % 5 == 4 or bx % 12 == 11:
            P[x, y] = MORTAR; continue
        key = (r % 26, col)
        if key not in row_tones: row_tones[key] = random.choice(tones)
        c = row_tones[key]
        if (y - BEAM_BOT) % 5 == 0: c = tuple(min(255, v + 12) for v in c)   # a lit top edge on each brick
        # darker up high, warmer down low where the lights are
        k = 0.78 + 0.22 * ((y - BEAM_BOT) / (BASE - BEAM_BOT))
        P[x, y] = tuple(int(v * k) for v in c) + (255,)
# baseboard where the wall meets the floor
d.rectangle([0, BASE - 5, W, BASE - 1], fill=(62, 40, 30, 255)); d.line([(0, BASE - 5), (W, BASE - 5)], fill=(98, 66, 48, 255))
im.save('assets/backdrops/bg-sp-brick.png')
# preview: four tiles side by side, 2x
strip = Image.new('RGBA', (W * 4, H)); [strip.paste(im, (i * W, 0)) for i in range(4)]
strip.resize((W * 8, H * 2), Image.NEAREST).save('/tmp/brick.png')
print('ok')
