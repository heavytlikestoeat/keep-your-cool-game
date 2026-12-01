"""The aisle 3 end cap (the second turn): a round stack of party-size chip bags, then a tier of bags,
then tubs of dip on top, and its sign: 3 FOR $10 / 1 FOR $4 / DO THE MATH. WE DID NOT."""
from PIL import Image, ImageDraw
src = open('tools/letter_signs.py').read().split("def board_bbox")[0]; ns = {}; exec(src, ns)
text_w, draw_text = ns['text_w'], ns['draw_text']
OUT = (34, 28, 24, 255)
BAGS = [((214, 52, 44), (250, 210, 70)), ((40, 110, 190), (250, 250, 240)), ((250, 196, 40), (200, 40, 40)), ((70, 150, 70), (250, 240, 200)), ((140, 60, 150), (250, 220, 90))]
def bags(rows, kick, out):
    W = 60; H = rows * 12 + 1 + kick
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for r in range(rows):
        for c in range(6):
            body, band = BAGS[(c + r * 2) % len(BAGS)]
            x0, y0 = c * 10, r * 12
            d.rectangle([x0, y0 + 1, x0 + 9, y0 + 11], fill=body + (255,), outline=OUT)
            d.line([(x0 + 1, y0 + 1), (x0 + 8, y0 + 1)], fill=(255, 255, 255, 255))  # the crimped top
            d.rectangle([x0 + 2, y0 + 5, x0 + 7, y0 + 7], fill=band + (255,))
            d.point((x0 + 2, y0 + 3), fill=(255, 255, 255, 200))
    d.line([(0, rows * 12), (W, rows * 12)], fill=OUT)
    if kick: d.rectangle([0, rows * 12 + 1, W - 1, H - 1], fill=(70, 50, 36, 255))
    im.save(out)
bags(2, 5, 'assets/backdrops/endcap-chips-tier0.png')
bags(2, 0, 'assets/backdrops/endcap-chips-tier1.png')
# dip tubs on top
W, H = 42, 10
im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
for i in range(6):
    x = i * 7
    d.rectangle([x, 1, x + 6, H - 1], fill=(240, 236, 224, 255), outline=OUT)
    d.rectangle([x, 1, x + 6, 2], fill=(200, 60, 50, 255) if i % 2 else (60, 120, 60, 255))
    d.rectangle([x + 2, 5, x + 4, 6], fill=(230, 180, 80, 255))
im.save('assets/backdrops/endcap-chips-tier2.png')
# the sign board
lines = ['3 FOR $10', '1 FOR $4', 'DO THE MATH. WE DID NOT.']
tw = max(text_w(l) for l in lines)
CW, CH = tw + 10, len(lines) * 7 + 6
c = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); d = ImageDraw.Draw(c); P = c.load()
d.rectangle([0, 0, CW - 1, CH - 1], fill=(250, 246, 236, 255)); d.rectangle([2, 2, CW - 3, CH - 3], fill=(250, 204, 40, 255))
for i, l in enumerate(lines): draw_text(P, (CW - text_w(l)) // 2, 4 + i * 7, l, (196, 30, 30, 255) if i < 2 else (40, 30, 20, 255))
c.save('assets/backdrops/endcap-chips-sign.png'); print('ok', c.size)
