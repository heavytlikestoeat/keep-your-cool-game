"""The store's hanging layer, drawn by hand: a copper pendant lamp on a long cord (with its warm light
cone as a separate soft image), and the big hanging section signs (PRODUCE, BAKERY): a wood-framed
dark green board with cream lettering in a chunky 5x7 face at 2x, a little flourish each side, two chains."""
from PIL import Image, ImageDraw
G = {  # 5x7 bold-ish capitals
 'F':['11111','11000','11000','11110','11000','11000','11000'],
 'A':['01110','11011','11011','11111','11011','11011','11011'],'B':['11110','11011','11011','11110','11011','11011','11110'],
 'C':['01111','11000','11000','11000','11000','11000','01111'],'D':['11110','11011','11011','11011','11011','11011','11110'],
 'E':['11111','11000','11000','11110','11000','11000','11111'],'K':['11011','11011','11110','11100','11110','11011','11011'],
 'O':['01110','11011','11011','11011','11011','11011','01110'],'P':['11110','11011','11011','11110','11000','11000','11000'],
 'R':['11110','11011','11011','11110','11110','11011','11011'],'U':['11011','11011','11011','11011','11011','11011','01110'],
 'Y':['11011','11011','11011','01110','00110','00110','00110'],'L':['11000','11000','11000','11000','11000','11000','11111'],
 'I':['11111','00110','00110','00110','00110','00110','11111'],'T':['11111','00110','00110','00110','00110','00110','00110'],
 'S':['01111','11000','11000','01110','00011','00011','11110'],'H':['11011','11011','11011','11111','11011','11011','11011'],
 'M':['10001','11011','11111','11111','11011','11011','11011'],'N':['11011','11111','11111','11111','11011','11011','11011'],
 'G':['01111','11000','11000','11011','11001','11001','01111'],'W':['11011','11011','11011','11111','11111','11011','10001'],
 '1':['00110','01110','00110','00110','00110','00110','01111'],'2':['01110','11011','00011','00110','01100','11000','11111'],
 '3':['11110','00011','00011','01110','00011','00011','11110'],'4':['11011','11011','11011','11111','00011','00011','00011'],
 ' ':['000','000','000','000','000','000','000'],
}
CREAM, GREEN, GREEN2, WOOD, WOOD2, CHAIN = (242, 230, 196, 255), (30, 72, 50, 255), (40, 88, 62, 255), (112, 72, 46, 255), (74, 46, 30, 255), (70, 66, 62, 255)
def sign(word, out, flourish, S=2, board=None, ink=None):
    tw = sum(len(G[c][0]) * S + S for c in word) - S
    W, BH = tw + 40, 7 * S + 12
    if S == 1: BH = 7 + 12
    H = BH + 22
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); P = im.load()
    for cx in (10, W - 11):                                   # chains from the ceiling
        for y in range(0, 22): P[cx, y] = CHAIN if y % 3 else (110, 104, 96, 255)
    y0 = 22
    d.rectangle([0, y0, W - 1, y0 + BH - 1], fill=WOOD)       # wood frame
    d.rectangle([0, y0 + BH - 2, W - 1, y0 + BH - 1], fill=WOOD2)
    d.rectangle([3, y0 + 3, W - 4, y0 + BH - 4], fill=board or GREEN)  # board
    d.line([(3, y0 + 3), (W - 4, y0 + 3)], fill=GREEN2 if not board else tuple(min(255, v + 18) for v in board[:3]) + (255,))
    x = 20
    for c in word:                                             # lettering, with a soft shadow
        g = G[c]
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b == '1':
                    for a in range(S):
                        for bb in range(S):
                            P[x + i * S + a + 1, y0 + 6 + j * S + bb + 1] = (18, 44, 30, 255)
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b == '1':
                    for a in range(S):
                        for bb in range(S): P[x + i * S + a, y0 + 6 + j * S + bb] = ink or CREAM
        x += len(g[0]) * S + S
    flourish(P, 9, y0 + BH // 2); flourish(P, W - 10, y0 + BH // 2)
    im.save(out); print(out, im.size)
def leaf(P, cx, cy):   # a little leaf sprig
    for (a, b) in [(0, -3), (-1, -2), (1, -2), (-1, -1), (0, -1), (1, -1), (0, 0), (-2, 0), (2, 0), (0, 1), (0, 2), (0, 3)]:
        P[cx + a, cy + b] = (120, 186, 96, 255) if b < 1 else CREAM
def wheat(P, cx, cy):  # a wheat stalk
    for b in range(-4, 5): P[cx, cy + b] = (230, 196, 120, 255)
    for b in (-4, -2, 0): P[cx - 1, cy + b] = (230, 196, 120, 255); P[cx + 1, cy + b + 1] = (230, 196, 120, 255)
sign('PRODUCE', 'assets/backdrops/sign-produce.png', leaf)
sign('BAKERY', 'assets/backdrops/sign-bakery.png', wheat)
def bow(P, cx, cy):    # a little red bow
    for (a, b) in [(-2, -1), (-1, 0), (0, 0), (1, 0), (2, -1), (-2, 1), (2, 1), (0, 1), (-1, 2), (1, 2)]: P[cx + a, cy + b] = (220, 40, 50, 255)


# pendant lamp: a big copper bell shade on a cord; the bulb peeks out of the bottom of the bell.
# The cord is long (the game crops it to hang the lamp at different heights): the rim is 6 px from
# the bottom of the image, so the light pool starts right there.
LW, LH = 30, 120
L = Image.new('RGBA', (LW, LH), (0, 0, 0, 0)); d = ImageDraw.Draw(L); P = L.load()
cx = LW // 2
for y in range(0, LH - 24): P[cx, y] = (40, 32, 30, 255)
COP, COP2, COP3, COPD = (196, 120, 70, 255), (150, 84, 50, 255), (236, 170, 110, 255), (110, 60, 36, 255)
top = LH - 26
d.rectangle([cx - 2, top, cx + 2, top + 3], fill=COP2)                                 # the cap
bell = [(cx - 4, top + 3), (cx + 4, top + 3), (cx + 6, top + 8), (cx + 7, top + 13), (cx + 9, top + 16),
        (cx + 13, top + 19), (cx + 14, top + 20), (cx - 14, top + 20), (cx - 13, top + 19), (cx - 9, top + 16),
        (cx - 7, top + 13), (cx - 6, top + 8)]
d.polygon(bell, fill=COP)
d.line([(cx - 14, top + 20), (cx + 14, top + 20)], fill=COPD)                         # rim
d.line([(cx - 4, top + 5), (cx - 6, top + 12)], fill=COP3); d.line([(cx - 8, top + 15), (cx - 11, top + 18)], fill=COP3)  # shine
d.line([(cx + 5, top + 6), (cx + 6, top + 12)], fill=COP2)
for x in range(cx - 4, cx + 5): P[x, top + 21] = (255, 236, 170, 255)                 # the bulb under the rim
for x in range(cx - 2, cx + 3): P[x, top + 22] = (255, 250, 220, 255)
L.save('assets/backdrops/hang-lamp.png')
# the light pool: starts as wide as the rim, warm and bright at the bell, fading as it falls
C = Image.new('RGBA', (110, 120), (0, 0, 0, 0)); P = C.load()
for y in range(120):
    half = 13 + y * 0.36
    for x in range(110):
        dx = abs(x - 55)
        if dx <= half:
            a = int(85 * (1 - y / 120) ** 1.3 * (1 - (dx / half) ** 2))
            P[x, y] = (255, 196, 120, max(0, a))
C.save('assets/backdrops/hang-glow.png')
print('ok')

sign('1 CEREAL', 'assets/backdrops/sign-aisle-1.png', leaf)
sign('2 BAKING', 'assets/backdrops/sign-aisle-2.png', wheat)
def cleaver(P, cx, cy):  # a little cleaver
    for a in range(-2, 2):
        for b in range(-2, 1): P[cx + a, cy + b] = (200, 204, 210, 255)
    for b in range(1, 4): P[cx + 1, cy + b] = (112, 72, 46, 255)
sign('BUTCHER', 'assets/backdrops/sign-butcher.png', cleaver, board=(150, 40, 36, 255))
sign('3 SNACKS', 'assets/backdrops/sign-aisle-3.png', leaf)
sign('4 HOLIDAY', 'assets/backdrops/sign-aisle-4.png', bow)
def scanner(P, cx, cy):  # a little barcode
    for i, on in enumerate([1,0,1,1,0,1,0,1]):
        if on:
            for b in range(-3, 4): P[cx - 4 + i, cy + b] = CREAM
sign('SELF CHECKOUT', 'assets/backdrops/sign-selfcheckout.png', scanner, board=(40, 70, 130, 255))
