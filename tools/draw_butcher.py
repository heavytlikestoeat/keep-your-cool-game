"""The butcher counter's back: white subway tile with a red trim (tiles), and two chalkboards."""
from PIL import Image, ImageDraw
src = open('tools/letter_signs.py').read().split("def board_bbox")[0]; ns = {}; exec(src, ns)
text_w, draw_text = ns['text_w'], ns['draw_text']
W, H = 48, 84
im = Image.new('RGBA', (W, H), (236, 234, 226, 255)); d = ImageDraw.Draw(im); P = im.load()
for y in range(H):
    for x in range(W):
        row = y // 6
        if y % 6 == 5 or (x + (6 if row % 2 else 0)) % 12 == 11: P[x, y] = (196, 192, 182, 255)
        elif y % 6 == 0: P[x, y] = (250, 249, 244, 255)
d.rectangle([0, 0, W, 3], fill=(150, 40, 36, 255)); d.line([(0, 4), (W, 4)], fill=(96, 24, 22, 255))
d.rectangle([0, H - 4, W, H - 1], fill=(150, 40, 36, 255))
im.save('assets/backdrops/butcher-tile.png')
def board(lines, out):
    tw = max(text_w(l) for l in lines)
    w, h = tw + 12, len(lines) * 7 + 10
    b = Image.new('RGBA', (w, h), (0, 0, 0, 0)); bd = ImageDraw.Draw(b); Q = b.load()
    bd.rectangle([0, 0, w - 1, h - 1], fill=(112, 72, 46, 255)); bd.rectangle([2, 2, w - 3, h - 3], fill=(40, 46, 42, 255))
    for i, l in enumerate(lines):
        draw_text(Q, (w - text_w(l)) // 2, 5 + i * 7, l, (236, 232, 214, 255) if i else (240, 196, 96, 255))
    b.save(out); print(out, b.size)
board(['TODAY', 'PRIME RIB', 'TURKEY', 'FISH'], 'assets/backdrops/butcher-board-l.png')
board(['TAKE A NUMBER', 'NOW SERVING 3', "YOU'RE 847"], 'assets/backdrops/butcher-board-r.png')
