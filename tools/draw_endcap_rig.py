"""Pieces for the turning end cap: the case stack (tiles round the rounded front), the sign board, and
the metal end panel of the shelving the end cap is bolted to."""
from PIL import Image, ImageDraw
card = Image.open('assets/backdrops/endcap-doo-promo.png').convert('RGBA')
# the case stack: one 24-pack face from the card, 4 high, with a dark kick plate at the floor
case = card.crop((12, 83, 27, 93))
body = Image.new('RGBA', (60, 46), (0, 0, 0, 0))
for r in range(4):
    for c in range(4): body.alpha_composite(case, (c * 15, r * 10))
d = ImageDraw.Draw(body)
d.rectangle([0, 40, 59, 40], fill=(24, 22, 20, 255)); d.rectangle([0, 41, 59, 45], fill=(54, 48, 44, 255))
body.save('assets/backdrops/endcap-doo-side.png')
# the sign board on its own (the card's top, before the legs)
P = card.load(); y = 0
while any(P[x, y][3] for x in range(card.width)) and not (P[card.width // 2, y][3] == 0): y += 1
board = card.crop((0, 0, card.width, y)); board = board.crop(board.getbbox())
board.save('assets/backdrops/endcap-doo-sign.png')
# the end of the shelving: a steel end panel, pegboard down the middle
W, H = 64, 132
g = Image.new('RGBA', (W, H), (150, 154, 160, 255)); d = ImageDraw.Draw(g)
d.rectangle([0, 0, W - 1, H - 1], outline=(46, 48, 54, 255))
d.rectangle([1, 1, 4, H - 2], fill=(196, 200, 206, 255)); d.rectangle([W - 5, 1, W - 2, H - 2], fill=(112, 116, 124, 255))
d.rectangle([1, 1, W - 2, 3], fill=(206, 210, 216, 255))
for yy in range(10, H - 14, 6):
    for xx in range(10, W - 10, 6): d.point((xx, yy), fill=(84, 88, 96, 255))
d.rectangle([1, H - 10, W - 2, H - 2], fill=(70, 72, 80, 255))
g.save('assets/backdrops/gondola-end.png')
print(body.size, board.size, g.size)
