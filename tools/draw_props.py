"""Hand-drawn lot props: the Chicago street sign (Milwaukee / Damen, white on green with the grid
number) and a dibs lawn chair (aluminum frame, green-and-white webbing)."""
from PIL import Image, ImageDraw
import importlib.util
spec = importlib.util.spec_from_file_location('ls', 'tools/letter_signs.py'); ls = importlib.util.module_from_spec(spec); spec.loader.exec_module(ls)
GREEN, WHITE, POLE, POLE2 = (22, 110, 66, 255), (240, 240, 232, 255), (110, 116, 122, 255), (70, 74, 80, 255)
# --- street sign: a pole with two blades
s = Image.new('RGBA', (72, 56), (0, 0, 0, 0)); d = ImageDraw.Draw(s); P = s.load()
d.rectangle([35, 6, 36, 55], fill=POLE); d.line([(36, 6), (36, 55)], fill=POLE2)
def blade(y, big, small=None):
    w = ls.text_w(big) + (ls.text_w(small) + 3 if small else 0) + 4
    x0 = 36 - w // 2
    d.rectangle([x0, y, x0 + w - 1, y + 7], fill=GREEN); d.rectangle([x0, y, x0 + w - 1, y + 7], outline=WHITE)
    ls.draw_text(P, x0 + 2, y + 2, big, WHITE)
    if small: ls.draw_text(P, x0 + 2 + ls.text_w(big) + 3, y + 2, small, WHITE)
blade(0, 'MILWAUKEE AV')
blade(9, 'W FULLERTON', '2400N')
s.save('art/neighborhood/prop-streetsign.png')
# --- dibs chair: a folding lawn chair, seen from the front, a little sad
c = Image.new('RGBA', (20, 22), (0, 0, 0, 0)); d = ImageDraw.Draw(c); P = c.load()
AL, AL2, WG, WW = (196, 200, 206, 255), (128, 134, 142, 255), (52, 150, 90, 255), (236, 236, 228, 255)
d.rectangle([3, 0, 16, 1], fill=AL)                     # backrest top bar
d.line([(3, 0), (3, 11)], fill=AL); d.line([(16, 0), (16, 11)], fill=AL2)
for y in range(2, 11):                                   # webbed back
    for x in range(4, 16): P[x, y] = WG if ((x // 2) + (y // 2)) % 2 else WW
d.rectangle([1, 11, 18, 12], fill=AL)                    # arms / seat front
for y in range(13, 15):
    for x in range(3, 17): P[x, y] = WG if (x // 2) % 2 else WW
d.line([(2, 12), (5, 21)], fill=AL); d.line([(17, 12), (14, 21)], fill=AL2)   # crossed legs
d.line([(5, 12), (2, 21)], fill=AL2); d.line([(14, 12), (17, 21)], fill=AL)
c.save('assets/backdrops/prop-dibs.png')
print('ok')
