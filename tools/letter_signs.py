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
 'Y':['101','101','010','010','010'],'Z':['111','001','010','100','111'],"'":['1','1','0','0','0'],' ':['00','00','00','00','00'],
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

def sign(key, pt, lines, out=None):
    im = Image.open(f'assets/backdrops/{key}.png').convert('RGBA'); px = im.load()
    x0, y0, x1, y1, bg = board_bbox(im, *pt)
    lum = 0.3 * bg[0] + 0.59 * bg[1] + 0.11 * bg[2]
    ink = (58, 34, 26, 255) if lum > 140 else (246, 226, 170, 255)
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
        draw_text(px, bx0 + (w - text_w(l)) // 2, ty, l, ink); ty += 6
    im.save(f'assets/backdrops/{out or key}.png')
    print(key, (x0, y0, x1, y1), '->', (bx0, by0, w, h))

if __name__ == '__main__':
    # start from the clean (unlettered) buildings each time
    import shutil, os
    for k in ['nb-tavern', 'nb-taqueria', 'nb-coffee', 'nb-salon', 'nb-resale', 'nb-taqueria2']:
        clean = f'art/neighborhood/{k}.png'
        if not os.path.exists(clean): os.makedirs('art/neighborhood', exist_ok=True); shutil.copy(f'assets/backdrops/{k}.png', clean)
        shutil.copy(clean, f'assets/backdrops/{k}.png')
    sign('nb-tavern', (51, 88), ["DICK'S", 'HALFWAY INN'], out='nb-tavern-dicks')
    sign('nb-tavern', (51, 88), ['THE TIPSY', 'BEAVER'], out='nb-tavern-beaver')
    sign('nb-taqueria', (47, 77), ['TAQUERIA', 'GRINGO'])
    sign('nb-coffee', (33, 59), ['GROUNDS FOR', 'DIVORCE'])
    sign('nb-salon', (40, 63), ['CURL UP', 'AND CRY'])
    sign('nb-resale', (52, 72), ['THRIFT HAPPENS'])
    sign('nb-taqueria2', (44, 76), ['MAISON DE', 'MARKUP'], out='nb-maison')
