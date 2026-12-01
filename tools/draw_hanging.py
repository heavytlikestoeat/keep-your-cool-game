"""The store's hanging layer, drawn by hand: a copper pendant lamp on a long cord (with its warm light
cone as a separate soft image), and the big hanging section signs (PRODUCE, BAKERY): a wood-framed
dark green board with cream lettering in a chunky 5x7 face at 2x, a little flourish each side, two chains."""
from PIL import Image, ImageDraw
G = {  # 5x7 bold-ish capitals
 'A':['01110','11011','11011','11111','11011','11011','11011'],'B':['11110','11011','11011','11110','11011','11011','11110'],
 'C':['01111','11000','11000','11000','11000','11000','01111'],'D':['11110','11011','11011','11011','11011','11011','11110'],
 'E':['11111','11000','11000','11110','11000','11000','11111'],'K':['11011','11011','11110','11100','11110','11011','11011'],
 'O':['01110','11011','11011','11011','11011','11011','01110'],'P':['11110','11011','11011','11110','11000','11000','11000'],
 'R':['11110','11011','11011','11110','11110','11011','11011'],'U':['11011','11011','11011','11011','11011','11011','01110'],
 'Y':['11011','11011','11011','01110','00110','00110','00110'],'L':['11000','11000','11000','11000','11000','11000','11111'],
 'I':['11111','00110','00110','00110','00110','00110','11111'],'T':['11111','00110','00110','00110','00110','00110','00110'],
 'S':['01111','11000','11000','01110','00011','00011','11110'],'H':['11011','11011','11011','11111','11011','11011','11011'],
 'M':['10001','11011','11111','11111','11011','11011','11011'],'N':['11011','11111','11111','11111','11011','11011','11011'],
 ' ':['000','000','000','000','000','000','000'],
}
CREAM, GREEN, GREEN2, WOOD, WOOD2, CHAIN = (242, 230, 196, 255), (30, 72, 50, 255), (40, 88, 62, 255), (112, 72, 46, 255), (74, 46, 30, 255), (70, 66, 62, 255)
def sign(word, out, flourish):
    S = 2
    tw = sum(len(G[c][0]) * S + S for c in word) - S
    W, BH = tw + 40, 7 * S + 12
    H = BH + 22
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); P = im.load()
    for cx in (10, W - 11):                                   # chains from the ceiling
        for y in range(0, 22): P[cx, y] = CHAIN if y % 3 else (110, 104, 96, 255)
    y0 = 22
    d.rectangle([0, y0, W - 1, y0 + BH - 1], fill=WOOD)       # wood frame
    d.rectangle([0, y0 + BH - 2, W - 1, y0 + BH - 1], fill=WOOD2)
    d.rectangle([3, y0 + 3, W - 4, y0 + BH - 4], fill=GREEN)  # board
    d.line([(3, y0 + 3), (W - 4, y0 + 3)], fill=GREEN2)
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
                        for bb in range(S): P[x + i * S + a, y0 + 6 + j * S + bb] = CREAM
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

# pendant lamp: a cord from the ceiling, a copper dome shade, a glowing bulb underneath
L = Image.new('RGBA', (18, 64), (0, 0, 0, 0)); d = ImageDraw.Draw(L); P = L.load()
for y in range(0, 50): P[9, y] = (40, 32, 30, 255)
COP, COP2, COP3 = (196, 120, 70, 255), (150, 84, 50, 255), (232, 164, 104, 255)
d.polygon([(4, 58), (6, 52), (8, 50), (10, 50), (12, 52), (14, 58)], fill=COP)
d.line([(3, 58), (15, 58)], fill=COP2); d.line([(7, 51), (8, 51)], fill=COP3); d.line([(6, 53), (6, 56)], fill=COP3)
for x in range(7, 12): P[x, 59] = (255, 236, 170, 255)
P[9, 60] = (255, 250, 220, 255)
L.save('assets/backdrops/hang-lamp.png')
# the light cone below it: soft, warm, mostly transparent (drawn additively in the game)
C = Image.new('RGBA', (90, 110), (0, 0, 0, 0)); P = C.load()
for y in range(110):
    half = 5 + y * 0.38
    for x in range(90):
        dx = abs(x - 45)
        if dx <= half:
            a = int(70 * (1 - y / 110) * (1 - (dx / half) ** 2))
            P[x, y] = (255, 196, 120, max(0, a))
C.save('assets/backdrops/hang-glow.png')
print('ok')
