"""The L: an elevated steel structure running behind the Milwaukee Ave block, and a 4-car CTA train.
Hand-drawn pixel art. Outputs bg-l-track.png (720x216, deck at DECK) and l-train.png."""
from PIL import Image, ImageDraw
W, H, DECK, STREET = 720, 216, 72, 184
STEEL, STEEL2, STEEL3, RUST = (44, 52, 46, 255), (64, 74, 64, 255), (30, 34, 32, 255), (96, 66, 52, 255)
im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
# deck: a plate girder with a lattice along it, the ties and rail on top
d.rectangle([0, DECK, W, DECK + 7], fill=STEEL)
d.line([(0, DECK), (W, DECK)], fill=STEEL2); d.line([(0, DECK + 7), (W, DECK + 7)], fill=STEEL3)
for x in range(0, W, 6):
    d.line([(x, DECK + 1), (x + 3, DECK + 6)], fill=STEEL2); d.line([(x + 3, DECK + 1), (x, DECK + 6)], fill=STEEL3)
for x in range(0, W, 3): im.putpixel((x, DECK - 1), RUST)          # ties
d.line([(0, DECK - 2), (W, DECK - 2)], fill=(120, 118, 112, 255))   # rail
# bents: twin columns with X-bracing every 48 px, down to the street
for x in range(10, W, 48):
    for cx in (x, x + 14):
        d.rectangle([cx, DECK + 8, cx + 2, STREET], fill=STEEL); d.line([(cx + 2, DECK + 8), (cx + 2, STREET)], fill=STEEL3)
        d.rectangle([cx - 1, STREET - 2, cx + 3, STREET], fill=STEEL3)   # footing
    d.line([(x + 3, DECK + 8), (x + 13, DECK + 8)], fill=STEEL2)
    for y in range(DECK + 10, STREET - 12, 22):
        d.line([(x + 3, y), (x + 13, y + 20)], fill=STEEL2); d.line([(x + 13, y), (x + 3, y + 20)], fill=STEEL2)
im.save('assets/backdrops/bg-l-track.png')

# the train: 4 stainless cars, black window band, blue stripe, trucks; the lead car has a headlight
CAR, GAP = 44, 2
T = Image.new('RGBA', (4 * CAR + 3 * GAP, 14), (0, 0, 0, 0)); t = ImageDraw.Draw(T)
SIL, SIL2, SIL3 = (196, 200, 206, 255), (226, 230, 234, 255), (140, 146, 156, 255)
for i in range(4):
    x = i * (CAR + GAP)
    t.rectangle([x, 1, x + CAR - 1, 10], fill=SIL)
    t.line([(x, 1), (x + CAR - 1, 1)], fill=SIL2); t.line([(x, 10), (x + CAR - 1, 10)], fill=SIL3)
    t.rectangle([x + 2, 3, x + CAR - 3, 5], fill=(28, 30, 40, 255))          # window band
    for wx in range(x + 3, x + CAR - 3, 4): T.putpixel((wx, 4), (255, 214, 140, 255))  # lit windows
    t.line([(x + 1, 7), (x + CAR - 2, 7)], fill=(48, 110, 196, 255))         # Blue Line stripe
    for dx in (4, CAR - 9):                                                   # doors
        t.rectangle([x + dx + 1, 3, x + dx + 3, 9], outline=SIL3)
    for tx in (x + 5, x + CAR - 10):                                          # trucks
        t.rectangle([tx, 11, tx + 5, 12], fill=(40, 40, 44, 255)); T.putpixel((tx + 1, 13), (40, 40, 44, 255)); T.putpixel((tx + 4, 13), (40, 40, 44, 255))
    if i < 3: t.line([(x + CAR, 5), (x + CAR + GAP - 1, 5)], fill=(60, 60, 66, 255))
t.rectangle([0, 3, 1, 5], fill=(28, 30, 40, 255)); T.putpixel((0, 8), (255, 240, 190, 255))  # cab + headlight
x = 3 * (CAR + GAP); T.putpixel((x + CAR - 1, 8), (220, 50, 50, 255))                     # tail light
T.save('assets/backdrops/l-train.png')
print('ok', T.size)
