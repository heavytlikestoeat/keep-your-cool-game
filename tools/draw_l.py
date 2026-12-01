"""The L: an elevated steel structure running behind the Milwaukee Ave block, and a 4-car CTA train
with one holiday car (string lights, garland, wreath). Hand-drawn pixel art.
Outputs bg-l-track.png (720x216, rail at DECK) and l-train.png (2 frames stacked: the lights blink)."""
from PIL import Image, ImageDraw
W, H, DECK, STREET = 720, 216, 106, 184
STEEL, STEEL2, STEEL3, RUST = (44, 52, 46, 255), (64, 74, 64, 255), (30, 34, 32, 255), (96, 66, 52, 255)
im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
d.rectangle([0, DECK, W, DECK + 10], fill=STEEL)
d.line([(0, DECK), (W, DECK)], fill=STEEL2); d.line([(0, DECK + 10), (W, DECK + 10)], fill=STEEL3)
for x in range(0, W, 8):
    d.line([(x, DECK + 2), (x + 4, DECK + 9)], fill=STEEL2); d.line([(x + 4, DECK + 2), (x, DECK + 9)], fill=STEEL3)
for x in range(0, W, 3): im.putpixel((x, DECK - 1), RUST)
for x in range(0, W): im.putpixel((x, DECK - 2), (120, 118, 112, 255))
for x in range(12, W, 64):
    for cx in (x, x + 20):
        d.rectangle([cx, DECK + 11, cx + 3, STREET], fill=STEEL); d.line([(cx + 3, DECK + 11), (cx + 3, STREET)], fill=STEEL3)
        d.rectangle([cx - 1, STREET - 3, cx + 4, STREET], fill=STEEL3)
    d.rectangle([x + 4, DECK + 11, x + 19, DECK + 12], fill=STEEL2)
    for y in range(DECK + 14, STREET - 16, 26):
        d.line([(x + 4, y), (x + 19, y + 24)], fill=STEEL2); d.line([(x + 19, y), (x + 4, y + 24)], fill=STEEL2)
im.save('assets/backdrops/bg-l-track.png')

CAR, GAP, CH = 72, 3, 26
SIL, SIL2, SIL3, DARK = (196, 200, 206, 255), (228, 232, 236, 255), (138, 144, 154, 255), (28, 30, 40, 255)
LIT, BLUE = (255, 214, 140, 255), (48, 110, 196, 255)
BULBS = [(255, 70, 70, 255), (80, 220, 110, 255), (255, 210, 70, 255), (90, 150, 255, 255)]
KINDS = ['car', 'car', 'holiday', 'santa', 'car']
def santa_car(t, P, x, frame):
    """The flatcar: Santa in his sleigh with a sack of gifts, three reindeer out front, lights strung over it."""
    RED, RED2, GOLD, WHITE, SKIN = (204, 36, 44, 255), (150, 24, 34, 255), (240, 196, 80, 255), (246, 246, 246, 255), (240, 190, 150, 255)
    BROWN, BROWN2, ANT = (132, 84, 52, 255), (98, 60, 38, 255), (200, 170, 120, 255)
    t.rectangle([x, 18, x + CAR - 1, 20], fill=(70, 70, 76, 255)); t.line([(x, 18), (x + CAR - 1, 18)], fill=(110, 110, 118, 255))
    for k, bx in enumerate(range(x + 1, x + CAR - 1, 4)):                 # lights along the deck edge
        c = BULBS[(k + frame) % 4]; P[bx, 19] = c; P[bx + 1, 19] = c
    # sleigh (back half of the car): a curled red body with gold trim and runners
    sx = x + 42
    t.rectangle([sx, 10, sx + 22, 16], fill=RED); t.rectangle([sx + 18, 5, sx + 22, 10], fill=RED)   # body + high back
    t.line([(sx, 10), (sx + 22, 10)], fill=GOLD); t.line([(sx + 18, 5), (sx + 22, 5)], fill=GOLD)
    t.line([(sx - 2, 17), (sx + 22, 17)], fill=GOLD); P[sx - 3, 16] = GOLD; P[sx - 3, 15] = GOLD    # runner with a curl
    t.rectangle([sx, 11, sx + 1, 16], fill=RED2)
    # sack of gifts in the back
    t.rectangle([sx + 12, 5, sx + 17, 10], fill=(150, 110, 70, 255)); P[sx + 13, 4] = (120, 86, 54, 255)
    P[sx + 14, 4] = (90, 160, 220, 255); P[sx + 16, 4] = (240, 90, 160, 255)
    # Santa: red suit, white fur, beard, hat with a pom-pom
    t.rectangle([sx + 5, 4, sx + 10, 10], fill=RED); t.line([(sx + 5, 10), (sx + 10, 10)], fill=WHITE)
    t.rectangle([sx + 6, 1, sx + 9, 3], fill=SKIN); t.rectangle([sx + 6, 3, sx + 9, 5], fill=WHITE)   # face + beard
    t.line([(sx + 5, 0), (sx + 10, 0)], fill=RED); P[sx + 11, 1] = WHITE; t.line([(sx + 5, 1), (sx + 5, 1)], fill=WHITE)
    P[sx + 4, 6] = RED; P[sx + 3, 6] = WHITE                                     # waving arm
    # reindeer: three in a line, pulling toward the front of the train
    for k, rx in enumerate((x + 6, x + 18, x + 30)):
        t.rectangle([rx, 10, rx + 7, 13], fill=BROWN)                              # body
        for lx in (rx, rx + 2, rx + 5, rx + 7): t.line([(lx, 14), (lx, 17)], fill=BROWN2)   # legs
        t.rectangle([rx - 2, 7, rx, 10], fill=BROWN); P[rx - 3, 8] = BROWN2       # neck + head
        P[rx - 3, 7] = (230, 50, 50, 255) if k == 0 else BROWN2                    # the lead one's red nose
        P[rx - 1, 6] = ANT; P[rx - 1, 5] = ANT; P[rx - 2, 4] = ANT; P[rx, 4] = ANT # antlers
        P[rx + 8, 10] = WHITE                                                      # tail
    t.line([(x + 6, 11), (sx - 1, 12)], fill=GOLD)                                 # reins
    for tx in (x + 7, x + CAR - 17):
        t.rectangle([tx, 21, tx + 10, 22], fill=(40, 40, 44, 255))
        for wx in (tx + 1, tx + 7): t.rectangle([wx, 23, wx + 2, 25], fill=(30, 30, 34, 255))

def train(frame):
    T = Image.new('RGBA', (len(KINDS) * CAR + (len(KINDS) - 1) * GAP, CH), (0, 0, 0, 0)); t = ImageDraw.Draw(T); P = T.load()
    for i, kind in enumerate(KINDS):
        x = i * (CAR + GAP)
        if kind == 'santa':
            santa_car(t, P, x, frame)
            t.rectangle([x + CAR, 17, x + CAR + GAP - 1, 18], fill=(60, 60, 66, 255))
            continue
        t.rectangle([x, 3, x + CAR - 1, 20], fill=SIL)
        t.line([(x, 3), (x + CAR - 1, 3)], fill=SIL2); t.line([(x, 20), (x + CAR - 1, 20)], fill=SIL3)
        for rx in (x + 14, x + CAR - 24): t.rectangle([rx, 1, rx + 9, 2], fill=SIL3)      # roof units
        t.rectangle([x + 3, 7, x + CAR - 4, 11], fill=DARK)                             # window band
        for wx in range(x + 5, x + CAR - 5, 6): t.rectangle([wx, 8, wx + 3, 10], fill=LIT)
        t.rectangle([x + 1, 14, x + CAR - 2, 15], fill=BLUE)                            # Blue Line stripe
        for dx in (10, CAR - 17):                                                       # doors
            t.rectangle([x + dx, 6, x + dx + 6, 19], outline=SIL3); t.line([(x + dx + 3, 6), (x + dx + 3, 19)], fill=SIL3)
        for tx in (x + 7, x + CAR - 17):                                                # trucks + wheels
            t.rectangle([tx, 21, tx + 10, 22], fill=(40, 40, 44, 255))
            for wx in (tx + 1, tx + 7): t.rectangle([wx, 23, wx + 2, 25], fill=(30, 30, 34, 255))
        if i < len(KINDS) - 1: t.rectangle([x + CAR, 9, x + CAR + GAP - 1, 11], fill=(60, 60, 66, 255))
        if kind == 'holiday':  # the holiday car: garland and big bulbs along the roof, candy-cane doors, wreaths, a red stripe
            GREEN, GREEN2, RED = (34, 112, 54, 255), (58, 150, 74, 255), (214, 40, 50, 255)
            t.rectangle([x, 3, x + CAR - 1, 5], fill=GREEN)                        # roof garland
            for gx in range(x, x + CAR, 2): P[gx, 3 + (gx // 2) % 2] = GREEN2
            for k, bx in enumerate(range(x + 1, x + CAR - 1, 4)):                   # big bulbs hanging off it
                c = BULBS[(k + frame) % 4]; P[bx, 6] = c; P[bx + 1, 6] = c
            t.rectangle([x + 1, 14, x + CAR - 2, 15], fill=RED)                    # red stripe instead of blue
            for k, bx in enumerate(range(x + 1, x + CAR - 1, 4)):                   # bulbs along the skirt
                c = BULBS[(k + 2 + frame) % 4]; P[bx, 18] = c; P[bx + 1, 18] = c
            for dx in (10, CAR - 17):                                               # candy-cane door frames
                for yy in range(6, 20):
                    c = RED if (yy // 2) % 2 else (250, 250, 250, 255)
                    P[x + dx, yy] = c; P[x + dx + 6, yy] = c
            for cx in (x + 30, x + 42):                                             # two wreaths between the doors
                ring = [(-1, -3), (0, -3), (1, -3), (2, -2), (3, -1), (3, 0), (3, 1), (2, 2), (1, 3), (0, 3), (-1, 3), (-2, 2), (-3, 1), (-3, 0), (-3, -1), (-2, -2)]
                for (a2, b2) in ring: P[cx + a2, 13 + b2 - 3] = GREEN
                for (a2, b2) in [(-2, -1), (2, -1), (0, -2)]: P[cx + a2, 10 + b2] = GREEN2
                P[cx - 1, 13], P[cx, 13], P[cx + 1, 13] = RED, RED, RED
    t.rectangle([0, 7, 2, 11], fill=DARK); P[0, 17] = (255, 240, 190, 255); P[1, 17] = (255, 240, 190, 255)   # cab + headlight
    x = (len(KINDS) - 1) * (CAR + GAP); P[x + CAR - 1, 17] = (220, 50, 50, 255)
    return T
f0, f1 = train(0), train(1)
sheet = Image.new('RGBA', (f0.width, CH * 2), (0, 0, 0, 0)); sheet.alpha_composite(f0, (0, 0)); sheet.alpha_composite(f1, (0, CH))
sheet.save('assets/backdrops/l-train.png')
f0.resize((f0.width * 3, CH * 3), Image.NEAREST).save('/tmp/train3x.png')
print('ok', f0.size)
