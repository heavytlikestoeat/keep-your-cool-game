"""Letter the parody shop names onto the neighborhood buildings' blank sign boards (3x5 pixel font).
Finds each board by flood-filling from a point inside it, then redraws it big enough for the text."""
from PIL import Image
from collections import deque
import sys
F = {  # 3x5 glyphs, rows top to bottom
 'A':['010','101','111','101','101'],'B':['110','101','110','101','110'],'C':['011','100','100','100','011'],
 'D':['110','101','101','101','110'],'E':['111','100','110','100','111'],'F':['111','100','110','100','100'],
 'G':['011','100','101','101','011'],'H':['101','101','111','101','101'],'I':['111','010','010','010','111'],
 'J':['001','001','001','101','010'],'K':['101','101','110','101','101'],'L':['100','100','100','100','111'],
 'M':['101','111','111','101','101'],'N':['110','101','101','101','101'],'O':['010','101','101','101','010'],
 'P':['110','101','110','100','100'],'Q':['010','101','101','110','011'],'R':['110','101','110','101','101'],
 'S':['011','100','010','001','110'],'T':['111','010','010','010','010'],'U':['101','101','101','101','111'],
 'V':['101','101','101','101','010'],'W':['101','101','111','111','101'],'X':['101','101','010','101','101'],
 'Y':['101','101','010','010','010'],
 '0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['110','001','010','100','111'],'3':['110','001','010','001','110'],
 '4':['101','101','111','001','001'],'5':['111','100','110','001','110'],'6':['011','100','111','101','111'],'7':['111','001','010','010','010'],
 '8':['111','101','111','101','111'],'9':['111','101','111','001','110'],'Z':['111','001','010','100','111'],"'":['1','1','0','0','0'],'-':['000','000','111','000','000'],'.':['0','0','0','0','1'],'*':['101','010','101','000','000'],'$':['011','110','010','011','110'],'!':['1','1','1','0','1'],',':['0','0','0','1','1'],' ':['00','00','00','00','00'],
}
def text_w(t): return sum(len(F[c][0]) + 1 for c in t) - 1
def draw_text(px, x, y, t, col):
    for c in t:
        g = F[c]
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b == '1': px[x + i, y + j] = col
        x += len(g[0]) + 1

def board_bbox(im, x, y, tol=18):
    px = im.load(); c0 = px[x, y]; W, H = im.size
    seen = set(); q = deque([(x, y)]); xs = []; ys = []
    while q:
        a, b = q.popleft()
        if (a, b) in seen or not (0 <= a < W and 0 <= b < H): continue
        c = px[a, b]
        if c[3] == 0 or sum(abs(c[k] - c0[k]) for k in range(3)) > tol: continue
        seen.add((a, b)); xs.append(a); ys.append(b)
        q.extend([(a + 1, b), (a - 1, b), (a, b + 1), (a, b - 1)])
    return min(xs), min(ys), max(xs), max(ys), c0

def sign(key, pt, lines, out=None, bg_override=None, ink_override=None, glow=None):
    im = Image.open(f'assets/backdrops/{key}.png').convert('RGBA'); px = im.load()
    x0, y0, x1, y1, bg = board_bbox(im, *pt)
    bg = bg_override or bg
    lum = 0.3 * bg[0] + 0.59 * bg[1] + 0.11 * bg[2]
    ink = (58, 34, 26, 255) if lum > 140 else (246, 226, 170, 255)
    ink = ink_override or ink
    edge = tuple(max(0, int(v * 0.55)) for v in bg[:3]) + (255,)
    tw = max(text_w(l) for l in lines); th = len(lines) * 6 - 1
    w = max(x1 - x0 + 1, tw + 4); h = max(y1 - y0 + 1, th + 4)
    cx = (x0 + x1) // 2; cy = (y0 + y1) // 2
    bx0 = max(0, cx - w // 2); by0 = cy - h // 2
    for yy in range(by0 - 1, by0 + h + 1):
        for xx in range(bx0 - 1, min(im.width, bx0 + w + 1)):
            px[xx, yy] = edge if (yy in (by0 - 1, by0 + h) or xx in (bx0 - 1, bx0 + w)) else bg
    ty = by0 + (h - th) // 2
    for l in lines:
        tx = bx0 + (w - text_w(l)) // 2
        if glow:  # neon: a soft halo around the tube letters
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): draw_text(px, tx + dx, ty + dy, l, glow)
        draw_text(px, tx, ty, l, ink); ty += 6
    im.save(f'assets/backdrops/{out or key}.png')
    print(key, (x0, y0, x1, y1), '->', (bx0, by0, w, h))

def blade(key, word):
    """A classic Chicago neon blade sign up the side of the building: letters stacked, red tubes,
    a bulb-lit border, hung off the building's right edge on a bracket (so the canvas grows to fit)."""
    im = Image.open(f'assets/backdrops/{key}.png').convert('RGBA')
    letters = [c for c in word]
    pw, ph = 13, len(letters) * 7 + 7
    W = im.width + 5
    out = Image.new('RGBA', (W, im.height), (0, 0, 0, 0)); out.alpha_composite(im, (0, 0))
    px = out.load()
    x0 = im.width - 9; y0 = 18
    BULB, BULB2, PANEL, EDGE = (255, 224, 140, 255), (190, 120, 60, 255), (30, 16, 24, 255), (70, 40, 46, 255)
    for yy in range(y0, y0 + ph):
        for xx in range(x0, x0 + pw):
            border = yy in (y0, y0 + ph - 1) or xx in (x0, x0 + pw - 1)
            px[xx, yy] = ((BULB if (xx + yy) % 2 else BULB2) if border else PANEL)
    # a pointed cap and the bracket to the wall
    for i in range(4):
        for xx in range(x0 + i, x0 + pw - i): px[xx, y0 - 1 - i] = EDGE if i < 3 else BULB
    for yy in (y0 + 4, y0 + ph - 5):
        for xx in range(x0 - 3, x0): px[xx, yy] = (60, 52, 56, 255)
    RED, GLOW = (255, 74, 74, 255), (130, 34, 44, 255)
    ty = y0 + 4
    for c in letters:
        tx = x0 + (pw - len(F[c][0])) // 2
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): draw_text(px, tx + dx, ty + dy, c, GLOW)
        draw_text(px, tx, ty, c, RED); ty += 7
    out.save(f'assets/backdrops/{key}.png')
    print('blade', key, (x0, y0, pw, ph))

if __name__ == '__main__':
    # start from the clean (unlettered) buildings each time
    import shutil, os
    for k in ['nb-tavern', 'nb-taqueria', 'nb-coffee', 'nb-salon', 'nb-resale', 'nb-taqueria2']:
        clean = f'art/neighborhood/{k}.png'
        if not os.path.exists(clean): os.makedirs('art/neighborhood', exist_ok=True); shutil.copy(f'art/neighborhood/{k}.png', clean)
        shutil.copy(clean, f'art/neighborhood/{k}.png')
    sign('nb-tavern', (51, 88), ['HALFWAY INN'], out='nb-tavern-dicks', bg_override=(34, 18, 26, 255),
         ink_override=(255, 120, 150, 255), glow=(120, 40, 70, 255))
    blade('nb-tavern-dicks', "DICK'S")
    sign('nb-taqueria', (47, 77), ['TAQUERIA', 'GRINGO'])
    sign('nb-coffee', (33, 59), ['PRETENSIA'])
    sign('nb-salon', (40, 63), ['CURL UP', 'AND CRY'])
    sign('nb-resale', (52, 72), ['THRIFT HAPPENS'])
    sign('nb-taqueria2', (44, 76), ['MAISON DE', 'MARKUP'], out='nb-maison')
