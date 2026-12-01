"""Hand-drawn Chicago skyline layer (far background): Hancock, One Chicago, St. Regis, Trump, Willis,
left to right, over a haze of lower buildings. Transparent, base at y=BASE. Run: python3 tools/draw_skyline.py"""
from PIL import Image, ImageDraw
import random
random.seed(7)
W, H, BASE = 560, 216, 172
im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
HAZE = (139, 92, 108, 255)      # far filler, sunset haze
HAZE2 = (112, 72, 92, 255)      # nearer filler
TOWER = (74, 48, 70, 255)       # landmark body
EDGE = (236, 150, 104, 255)     # sunset glint on glass edges
LIT = (255, 210, 128, 255)
LIT2 = (226, 170, 112, 255)
RED = (232, 64, 60, 255)

def rect(x0, y0, x1, y1, c): d.rectangle([x0, y0, x1, y1], fill=c)
def windows(x0, y0, x1, y1, p, colors=(LIT, LIT2), step=(2, 3)):
    for y in range(y0 + 2, y1 - 1, step[1]):
        for x in range(x0 + 1, x1, step[0]):
            if im.getpixel((x, y))[3] and random.random() < p: im.putpixel((x, y), random.choice(colors))

# --- mid-rise high-rises: in FRONT of the flagships (the lakefront towers have only sky behind them)
def filler():
    x = -4
    while x < W:
        w = random.randint(9, 20); h = random.randint(14, 34)
        c = random.choice([(124, 82, 100, 255), (112, 74, 94, 255), (132, 90, 106, 255)])
        rect(x, BASE - h, x + w, BASE + 44, c)
        if random.random() < 0.4:  # a setback crown or a rooftop box
            rect(x + 2, BASE - h - random.randint(3, 8), x + w - 2, BASE - h, c)
        d.line([(x + w, BASE - h), (x + w, BASE + 44)], fill=(150, 100, 104, 255))
        for yy in range(BASE - h + 2, BASE + 40, 3):
            for xx in range(x + 1, x + w, 2):
                if random.random() < 0.05: im.putpixel((min(W - 1, xx), yy), random.choice((LIT, LIT2)))
        x += w + random.randint(-2, 4)
    x = -6
    while x < W:   # a lower row nearer still
        w = random.randint(12, 28); h = random.randint(6, 20)
        rect(x, BASE - h, x + w, BASE + 44, (98, 64, 84, 255))
        x += w + random.randint(0, 5)

# --- John Hancock Center: tapered, X-braced, two antennas
def hancock(cx):
    h, wb, wt = 80, 26, 16
    top = BASE - h
    d.polygon([(cx - wb // 2, BASE + 44), (cx - wb // 2, BASE), (cx - wt // 2, top), (cx + wt // 2, top), (cx + wb // 2, BASE), (cx + wb // 2, BASE + 44)], fill=TOWER)
    windows(cx - wb // 2, top, cx + wb // 2, BASE, 0.08)
    tiers = 5
    for t in range(tiers):  # the X-bracing, one X per tier
        ya, yb = top + t * h // tiers, top + (t + 1) * h // tiers
        def half(y): return (wt + (wb - wt) * (y - top) / h) / 2
        d.line([(cx - half(ya) + 1, ya), (cx + half(yb) - 1, yb)], fill=(110, 76, 96, 255))
        d.line([(cx + half(ya) - 1, ya), (cx - half(yb) + 1, yb)], fill=(110, 76, 96, 255))
        d.line([(cx - half(yb) + 1, yb), (cx + half(yb) - 1, yb)], fill=(98, 66, 88, 255))
    rect(cx - wt // 2 + 1, top - 2, cx + wt // 2 - 1, top - 1, TOWER)
    d.line([(cx - 4, top - 2), (cx - 4, top - 27)], fill=TOWER); d.line([(cx + 4, top - 2), (cx + 4, top - 23)], fill=TOWER)
    im.putpixel((cx - 4, top - 27), RED); im.putpixel((cx + 4, top - 23), RED)
    d.line([(cx + wb // 2, BASE), (cx + wt // 2, top)], fill=EDGE)

# --- One Chicago: slim glass tower on a podium, slanted crown
def one_chicago(cx):
    rect(cx - 15, BASE - 26, cx + 15, BASE + 44, (92, 62, 84, 255))
    windows(cx - 15, BASE - 26, cx + 15, BASE, 0.06)
    h, w = 70, 18
    rect(cx - w // 2, BASE - h, cx + w // 2, BASE, (66, 58, 88, 255))
    d.polygon([(cx - w // 2, BASE - h), (cx + w // 2, BASE - h - 6), (cx + w // 2, BASE - h)], fill=(66, 58, 88, 255))
    for xx in range(cx - w // 2 + 3, cx + w // 2, 4): d.line([(xx, BASE - h + 2), (xx, BASE)], fill=(84, 76, 108, 255))
    windows(cx - w // 2, BASE - h, cx + w // 2, BASE, 0.05)
    d.line([(cx + w // 2, BASE - h - 6), (cx + w // 2, BASE)], fill=EDGE)

# --- St. Regis: three stacked frustums, each flaring outward as it rises
def st_regis(cx):
    segs = [(34, 16, 21), (30, 15, 20), (26, 13, 18)]
    y = BASE
    for i, (sh, wb, wt) in enumerate(segs):
        d.polygon([(cx - wb // 2, y), (cx - wt // 2, y - sh), (cx + wt // 2, y - sh), (cx + wb // 2, y)], fill=(70, 74, 104, 255))
        for k in range(1, 4):  # the wavy glass bands
            yy = y - sh * k // 4
            d.line([(cx - wt // 2 + 1, yy), (cx + wt // 2 - 1, yy)], fill=(96, 104, 132, 255))
        d.line([(cx + wb // 2, y), (cx + wt // 2, y - sh)], fill=EDGE)
        if i: d.line([(cx - wb // 2, y), (cx + wb // 2, y)], fill=(44, 40, 66, 255))  # the notch between sections
        y -= sh
    rect(cx - 15, BASE, cx + 15, BASE + 44, (70, 74, 104, 255))
    windows(cx - 10, y, cx + 10, BASE, 0.04)

# --- Trump Tower: glass setbacks and a spire
def trump(cx):
    steps = [(26, 40), (21, 60), (16, 74), (11, 80)]
    for w, h in steps:
        rect(cx - w // 2, BASE - h, cx + w // 2, BASE + 44, (88, 96, 126, 255))
        d.line([(cx + w // 2, BASE - h), (cx + w // 2, BASE)], fill=EDGE)
        d.line([(cx - w // 2, BASE - h), (cx + w // 2, BASE - h)], fill=(120, 128, 156, 255))
    for xx in range(cx - 12, cx + 13, 3): d.line([(xx, BASE - 38), (xx, BASE)], fill=(100, 108, 138, 255))
    d.line([(cx, BASE - 80), (cx, BASE - 100)], fill=(120, 128, 156, 255)); d.line([(cx + 1, BASE - 80), (cx + 1, BASE - 90)], fill=(120, 128, 156, 255))
    windows(cx - 12, BASE - 80, cx + 12, BASE, 0.05)

# --- Willis Tower: black bundled tubes at stepped heights, two antennas
def willis(cx):
    cols = [(7, 54), (8, 100), (8, 88), (6, 70)]
    x = cx - sum(c[0] for c in cols) // 2
    for i, (w, h) in enumerate(cols):
        rect(x, BASE - h, x + w - 1, BASE + 44, (40, 28, 40, 255))
        d.line([(x + w - 1, BASE - h), (x + w - 1, BASE)], fill=(66, 46, 62, 255))
        if i == 1:
            top = BASE - h
            d.line([(x + 1, top), (x + 1, top - 24)], fill=(40, 28, 40, 255)); d.line([(x + 6, top), (x + 6, top - 21)], fill=(40, 28, 40, 255))
            im.putpixel((x + 1, top - 24), RED); im.putpixel((x + 6, top - 21), RED)
        x += w
    windows(cx - 14, BASE - 100, cx + 15, BASE, 0.07, colors=(LIT, (150, 120, 96, 255)))

hancock(112); one_chicago(176); st_regis(238); trump(306); willis(430); filler()
im.save('assets/backdrops/bg-skyline.png')
im.resize((W * 2, H * 2), Image.NEAREST).save('/tmp/skyline2x.png')
print('ok')
