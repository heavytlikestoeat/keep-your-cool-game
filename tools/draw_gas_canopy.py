"""The Costmore gas canopy, seen from just below at dusk: a red fascia with COSTMORE GAS lettered in
white (blue pinstripe under it), the lit underside with a recessed light over each pump lane, and the
columns. Writes cm-canopy.png (the whole span) and cm-canopy-col.png (one column).

usage: python3 tools/draw_gas_canopy.py <width> <lanes> <spacing>"""
import sys
from PIL import Image
sys.path.insert(0, 'tools')
from letter_signs import F as GLYPH
GLYPH = dict(GLYPH, M=['10001', '11011', '10101', '10001', '10001'])  # a wider M reads better at this size

W, LANES, SP = (int(a) for a in sys.argv[1:4])
H = 30
im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
px = im.load()

def rect(x0, y0, x1, y1, c):
    for y in range(max(0, y0), min(H, y1)):
        for x in range(max(0, x0), min(W, x1)):
            px[x, y] = c

RED, RED_HI, RED_LO = (214, 64, 50, 255), (236, 92, 70, 255), (150, 40, 36, 255)
BLUE = (46, 62, 112, 255)
WHITE = (240, 236, 226, 255)
CAP, CAP_LO = (206, 210, 216, 255), (150, 156, 166, 255)
SOFFIT, SOFFIT_LO = (122, 118, 128, 255), (92, 88, 102, 255)
LAMP, LAMP_HI = (255, 236, 190, 255), (255, 252, 236, 255)
OUT = (34, 30, 44, 255)

# top cap (the roof edge catching the last light), the red fascia, a blue pinstripe, the bottom lip
rect(0, 0, W, 2, CAP)
rect(0, 2, W, 3, CAP_LO)
rect(0, 3, W, 16, RED)
rect(0, 3, W, 4, RED_HI)
rect(0, 15, W, 16, RED_LO)
rect(0, 16, W, 18, BLUE)
rect(0, 18, W, 19, CAP)
rect(0, 19, W, 20, CAP_LO)
# the underside, seen from below: darker toward the back, a recessed light over each lane
for y in range(20, H):
    t = (y - 20) / (H - 20)
    c = tuple(int(SOFFIT[k] * (1 - t) + SOFFIT_LO[k] * t) for k in range(3)) + (255,)
    rect(0, y, W, y + 1, c)
rect(0, H - 1, W, H, OUT)
# outline ends
rect(0, 0, 1, H, OUT); rect(W - 1, 0, W, H, OUT)
rect(0, 0, W, 1, OUT)
x0 = (W - (LANES - 1) * SP) // 2
for i in range(LANES):
    cx = x0 + i * SP
    rect(cx - 14, 22, cx + 14, 26, LAMP)
    rect(cx - 12, 23, cx + 12, 25, LAMP_HI)
    rect(cx - 15, 21, cx + 15, 22, OUT)
    rect(cx - 15, 26, cx + 15, 27, OUT)

# lettering, 2x: COSTMORE GAS centered, repeated toward each end on a long canopy
def text(x, y, t, c, s=2):
    for ch in t:
        g = GLYPH[ch]
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b == '1':
                    rect(x + i * s, y + j * s, x + i * s + s, y + j * s + s, c)
        x += (len(g[0]) + 1) * s
def tw(t, s=2): return sum((len(GLYPH[c][0]) + 1) * s for c in t) - s
# the Costmore mark goes on as separate panels (cm-logo.png, mounted in the game); GAS beside each
label = 'GAS'
for cx in ([W // 2] if W < 420 else [W // 4, 3 * W // 4]):
    gx = cx + 46
    text(gx + 1, 5, label, RED_LO)   # a 1 px drop shadow
    text(gx, 4, label, WHITE)
im.save('assets/backdrops/cm-canopy.png')

# one column: brushed steel, lit from the left, with a red-banded base collar
CH = 104
col = Image.new('RGBA', (8, CH), (0, 0, 0, 0))
cp = col.load()
shades = [OUT, (226, 228, 232, 255), (204, 208, 214, 255), (186, 190, 198, 255), (168, 172, 182, 255), (146, 150, 162, 255), (120, 124, 138, 255), OUT]
for y in range(CH):
    for x in range(8):
        cp[x, y] = shades[x]
for y in range(CH - 14, CH - 10):
    for x in range(1, 7): cp[x, y] = RED
for y in range(CH - 10, CH):
    for x in range(1, 7): cp[x, y] = (110, 112, 120, 255) if x > 3 else (140, 142, 150, 255)
for x in range(8): cp[x, CH - 1] = OUT
col.save('assets/backdrops/cm-canopy-col.png')
print('canopy', im.size, 'column', col.size)
