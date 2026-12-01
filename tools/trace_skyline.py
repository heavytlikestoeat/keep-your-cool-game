"""Pixel versions of Thai's traced skyline silhouettes (art/skyline/silhouettes-thai.png), shaded for
the far layer, placed into bg-skyline.png over the haze. Hancock stays the hand-drawn one."""
from PIL import Image, ImageDraw
import random, importlib.util, sys
random.seed(11)
S = 0.125                      # source px -> game px
src = Image.open('art/skyline/silhouettes-thai.png').convert('L')
groups = {'onechicago': (244, 354), 'stregis': (419, 605), 'trump': (697, 873), 'willis': (1018, 1227)}

def trace(x0, x1):
    ys = [y for y in range(src.height) if any(src.getpixel((x, y)) < 128 for x in range(x0, x1 + 1))]
    y0, y1 = ys[0], ys[-1]
    w, h = round((x1 - x0 + 1) * S), round((y1 - y0 + 1) * S)
    cov = [[0.0] * w for _ in range(h)]
    bw, bh = (x1 - x0 + 1) / w, (y1 - y0 + 1) / h
    for j in range(h):
        for i in range(w):
            n = dark = 0
            for yy in range(int(y0 + j * bh), int(y0 + (j + 1) * bh)):
                for xx in range(int(x0 + i * bw), int(x0 + (i + 1) * bw)):
                    n += 1; dark += src.getpixel((xx, yy)) < 128
            cov[j][i] = dark / max(n, 1)
    m = [[cov[j][i] >= 0.45 for i in range(w)] for j in range(h)]
    # antennas and spires: thin lines above the body stay one pixel wide
    body_top = next(j for j in range(h) if sum(m[j]) >= 3)
    for j in range(body_top):
        for i in range(w):
            if cov[j][i] > 0.03 and not m[j][i]:
                if not (i > 0 and m[j][i - 1]): m[j][i] = True
    return m, w, h

def place(canvas, m, w, h, cx, base, body, glint, kind):
    x0 = cx - w // 2; y0 = base - h
    px = canvas.load()
    for j in range(h):
        row = [i for i in range(w) if m[j][i]]
        for i in row: px[x0 + i, y0 + j] = body
        if len(row) >= 3:
            px[x0 + row[-1], y0 + j] = glint                      # sunset on the right-hand edges
            if kind == 'glass':
                for i in row[1:-1]:
                    if (i % 3) == 0: px[x0 + i, y0 + j] = tuple(min(255, c + 16) for c in body[:3]) + (255,)
            for i in row[1:-1]:
                if j % 3 == 1 and i % 2 == 1 and random.random() < 0.06: px[x0 + i, y0 + j] = (255, 210, 128, 255)
    # below the traced base, the tower carries on down behind the neighborhood
    for i in range(w):
        if m[h - 1][i]:
            for y in range(base, base + 44): px[x0 + i, y] = body
    # aircraft lights on the antenna tips
    for i in range(w):
        for j in range(h):
            if m[j][i]:
                if j < h * 0.3 and sum(m[j]) == 1: px[x0 + i, y0 + j] = (232, 64, 60, 255)
                break

if __name__ == '__main__':
    spec = importlib.util.spec_from_file_location('ds', 'tools/draw_skyline.py')
    # rebuild the haze + Hancock from the hand-drawn script, then swap the other four for the traces
    ds_src = open('tools/draw_skyline.py').read().replace("hancock(112); one_chicago(176); st_regis(238); trump(306); willis(430); filler()", "hancock(112)")
    ns = {'__name__': 'x'}; exec(ds_src, ns)
    im = ns['im']; BASE = ns['BASE']
    look = {
        'onechicago': ((70, 62, 92, 255), 'glass', 172),
        'stregis': ((72, 78, 108, 255), 'glass', 236),
        'trump': ((90, 98, 128, 255), 'glass', 306),
        'willis': ((40, 28, 40, 255), 'solid', 430),
    }
    for k, (x0, x1) in groups.items():
        m, w, h = trace(x0, x1)
        body, kind, cx = look[k]
        place(im, m, w, h, cx, BASE, body, (236, 150, 104, 255), kind)
        print(k, w, h)
    ns['filler']()  # the mid-rises go in front
    im.save('assets/backdrops/bg-skyline.png')
