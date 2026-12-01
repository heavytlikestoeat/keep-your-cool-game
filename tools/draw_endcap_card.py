"""Promo cards staked onto end caps (the cream pie card's format, in the small 3x5 face)."""
from PIL import Image, ImageDraw
src = open('tools/letter_signs.py').read().split("def board_bbox")[0]; ns = {}; exec(src, ns)
F, text_w, draw_text = ns['F'], ns['text_w'], ns['draw_text']
def card(lines, board, ink, out_on, out, gap=6):
    tw = max(text_w(l) for l in lines)
    CW, CH = tw + 10, len(lines) * 7 + 6
    c = Image.new('RGBA', (CW, CH + 10), (0, 0, 0, 0)); d = ImageDraw.Draw(c); P = c.load()
    for sx in (5, CW - 6): d.rectangle([sx, CH - 2, sx + 1, CH + 9], fill=(120, 84, 52, 255))
    d.rectangle([0, 0, CW - 1, CH - 1], fill=(250, 246, 236, 255)); d.rectangle([2, 2, CW - 3, CH - 3], fill=board)
    y = 4
    for l in lines:
        draw_text(P, (CW - text_w(l)) // 2, y, l, ink); y += 7
    base = Image.open(out_on)
    o = Image.new('RGBA', (max(base.width, CW), base.height + CH + gap - 6), (0, 0, 0, 0))
    o.alpha_composite(c, ((o.width - CW) // 2 + (8 if o.width - CW >= 16 else 0), 0))
    o.alpha_composite(base, ((o.width - base.width) // 2, o.height - base.height))
    o.save(out); print(out, o.size)
card(["HER-RERO SASHAY'S", 'SHANTAY, YOU PAY'], (214, 60, 140, 255), (255, 240, 200, 255), 'art/endcap-sashay.png', 'assets/backdrops/endcap-sashay-promo.png')
card(['MOUNTAIN DOO DOO', 'THE SODA THAT MAKES', 'YOU SH*T YOUR PANTS'], (60, 150, 60, 255), (250, 250, 200, 255), 'art/endcap-doo.png', 'assets/backdrops/endcap-doo-promo.png')
#card(['MOUNTAIN DOO 24-PACKS', 'FOR THE KIDS. GOOD LUCK.'], (60, 150, 60, 255), (250, 250, 200, 255), 'art/endcap-doo.png', 'assets/backdrops/endcap-doo-promo.png')
