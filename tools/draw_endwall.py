"""The store's end wall (seen halfway round the end cap turn): painted cinderblock under the same wood
ceiling and baseboard as the brick, EMPLOYEES ONLY swinging doors, a restrooms sign, a wall clock and a
fire extinguisher. One screen wide."""
from PIL import Image, ImageDraw
src = open('tools/letter_signs.py').read().split("def board_bbox")[0]; ns = {}; exec(src, ns)
text_w, draw_text = ns['text_w'], ns['draw_text']
brick = Image.open('assets/backdrops/bg-sp-brick.png').convert('RGBA')
W, H = 384, 216
im = Image.new('RGBA', (W, H), (0, 0, 0, 255))
for x in range(0, W, brick.width):  # ceiling and baseboard from the brick wall, so the room stays one room
    im.alpha_composite(brick.crop((0, 0, brick.width, 30)), (x, 0))
    im.alpha_composite(brick.crop((0, 170, brick.width, H)), (x, 170))
d = ImageDraw.Draw(im); P = im.load()
BLK, MORT, SH = (200, 194, 180, 255), (168, 160, 146, 255), (184, 178, 164, 255)
for y in range(30, 170):
    row = (y - 30) // 9
    for x in range(W):
        bx = (x + (8 if row % 2 else 0)) % 18
        P[x, y] = MORT if (y - 30) % 9 == 8 or bx == 17 else (SH if (y - 30) % 9 == 0 else BLK)
# a painted stripe along the wall, store green
d.rectangle([0, 118, W, 123], fill=(60, 110, 70, 255))
# EMPLOYEES ONLY: double swinging doors, steel, round windows, kick plates
DX, DW, DT = 128, 64, 92
d.rectangle([DX - 4, DT - 4, DX + DW + 3, 171], fill=(90, 86, 80, 255))  # frame
for k in (0, 1):
    x0 = DX + k * (DW // 2); x1 = x0 + DW // 2 - 1
    d.rectangle([x0, DT, x1, 170], fill=(176, 182, 188, 255), outline=(70, 74, 80, 255))
    d.line([(x0 + 1, DT + 1), (x0 + 1, 169)], fill=(214, 220, 226, 255))
    cx = (x0 + x1) // 2
    d.ellipse([cx - 6, DT + 14, cx + 6, DT + 26], fill=(120, 150, 170, 255), outline=(60, 64, 70, 255))
    d.line([(cx - 3, DT + 17), (cx + 1, DT + 21)], fill=(220, 236, 244, 255))
    d.rectangle([x0 + 2, 156, x1 - 2, 169], fill=(140, 146, 152, 255), outline=(90, 94, 100, 255))
def plate(txt, x, y, board, ink, pad=3):
    w = text_w(txt) + pad * 2
    d.rectangle([x, y, x + w - 1, y + 10], fill=board, outline=(30, 30, 30, 255))
    draw_text(P, x + pad, y + 3, txt, ink); return w
w = text_w('EMPLOYEES ONLY') + 6
plate('EMPLOYEES ONLY', DX + DW // 2 - w // 2, DT - 20, (180, 40, 36, 255), (255, 240, 220, 255))
# restrooms, with an arrow
rx = 238
rw = plate('RESTROOMS', rx, 70, (40, 80, 150, 255), (240, 244, 255, 255))
d.polygon([(rx + rw + 1, 71), (rx + rw + 8, 75), (rx + rw + 1, 79)], fill=(40, 80, 150, 255), outline=(30, 30, 30, 255))
# the clock
cx, cy = 300, 46
d.ellipse([cx - 9, cy - 9, cx + 9, cy + 9], fill=(30, 30, 30, 255)); d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], fill=(244, 240, 228, 255))
d.line([(cx, cy), (cx, cy - 5)], fill=(30, 30, 30, 255)); d.line([(cx, cy), (cx + 4, cy + 2)], fill=(30, 30, 30, 255))
# fire extinguisher on its hook, and its sign
fx = 72
d.rectangle([fx - 9, 98, fx + 8, 107], fill=(200, 40, 36, 255), outline=(30, 30, 30, 255)); draw_text(P, fx - 7, 100, 'FIRE', (255, 255, 255, 255))
d.rounded_rectangle([fx - 4, 120, fx + 4, 146], 3, fill=(196, 36, 32, 255), outline=(60, 10, 10, 255))
d.rectangle([fx - 2, 114, fx + 2, 120], fill=(40, 40, 40, 255)); d.line([(fx + 2, 116), (fx + 7, 124)], fill=(40, 40, 40, 255))
d.line([(fx - 2, 124), (fx - 2, 142)], fill=(236, 110, 100, 255))
im.save('assets/backdrops/bg-sp-endwall.png'); print('ok')
