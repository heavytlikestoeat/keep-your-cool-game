"""The Costmore mark, Costco-style: COSTMORE in heavy red italic over three blue stripes running in
from the left with BULKSALE in heavy blue italic beside them. Rendered from Montserrat Black Italic
straight to hard pixels (no anti-aliasing), on a white panel.

  cm-logo.png      for the gas canopy (about 84 wide)
  cm-logo-pylon    the pylon header's art (fits its lit box at 2x scale; written by draw_gas_sign)

usage: python3 tools/draw_costmore_logo.py"""
from PIL import Image, ImageDraw, ImageFont

FONT = '/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat-Italic[wght].ttf'
RED = (226, 30, 52, 255)
BLUE = (16, 92, 172, 255)
WHITE = (250, 250, 248, 255)

def word(text, size, color, spacing=0):
    f = ImageFont.truetype(FONT, size)
    try: f.set_variation_by_axes([900])
    except Exception: pass
    # 1-bit: crisp pixel edges
    w = int(f.getlength(text)) + size + spacing * len(text)
    m = Image.new('1', (w, size * 2), 0)
    d = ImageDraw.Draw(m)
    x = 2
    for ch in text:
        d.text((x, 0), ch, font=f, fill=1)
        x += int(f.getlength(ch)) + spacing
    m = m.crop(m.getbbox())
    out = Image.new('RGBA', m.size, (0, 0, 0, 0))
    out.paste(Image.new('RGBA', m.size, color), (0, 0), m)
    return out

import sys
sys.path.insert(0, 'tools')
from letter_signs import F as GLYPH

def pixel_word(text, color, scale=1):
    """Small text from the game's 3x5 pixel font, bold (strokes doubled sideways) and slanted like the
    big letters: a crisp BULKSALE where a tiny TrueType one turns to mush."""
    gl = dict(GLYPH, M=['10001', '11011', '10101', '10001', '10001'])
    w = sum(len(gl[c][0]) + 2 for c in text) * scale + 6
    h = 5 * scale
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); P = im.load()
    x = 2
    for ch in text:
        g = gl[ch]
        for j, row in enumerate(g):
            for i, b in enumerate(row):
                if b != '1': continue
                for dx in range(scale + (1 if scale > 1 else 0)):  # bold (one extra pixel to the right) when there is room for it
                    for dy in range(scale):
                        Y = j * scale + dy
                        X = x + i * scale + dx + ((h - 1 - Y) // 3 if scale > 1 else 0)  # a smooth slant, pixel row by pixel row
                        if 0 <= X < w: P[X, Y] = color
        x += (len(g[0]) + 2) * scale
    return im.crop(im.getbbox())

def mark(top_size, bottom_size, pad=3, spacing=0):
    """The mark on a white panel: returns the image. bottom_size: the pixel font's scale."""
    top = word('COSTMORE', top_size, RED, spacing)
    bot = pixel_word('BULKSALE', BLUE, bottom_size)
    W = top.width + pad * 2
    gap = max(1, top_size // 8)
    H = pad + top.height + gap + bot.height + pad
    im = Image.new('RGBA', (W, H), WHITE)
    im.alpha_composite(top, (pad, pad))
    by = pad + top.height + gap
    # BULKSALE sits on the right, the three stripes fill in from the left up to it (slanted ends, like the text)
    bx = W - pad - bot.width
    im.alpha_composite(bot, (bx, by))
    d = ImageDraw.Draw(im)
    n = 3
    sh = bot.height
    unit = sh / (n * 2 - 1)
    for k in range(n):
        y0 = by + round(k * 2 * unit)
        y1 = by + round((k * 2 + 1) * unit) - 1
        slant = round((sh - (y1 - by)) * 0.25)
        d.polygon([(pad, y0), (bx - 2 + slant, y0), (bx - 2 + slant - (y1 - y0) // 3, y1), (pad, y1)], fill=BLUE)
    return im

def framed(im):
    """A dark outline around the panel, so it reads against the canopy or a lit box."""
    out = Image.new('RGBA', (im.width + 2, im.height + 2), (40, 36, 52, 255))
    out.alpha_composite(im, (1, 1))
    return out

if __name__ == '__main__':
    canopy = framed(mark(14, 1))
    canopy.save('assets/backdrops/cm-logo.png')
    pv = Image.new('RGBA', (canopy.width + 8, canopy.height + 8), (70, 64, 84, 255)); pv.alpha_composite(canopy, (4, 4))
    pv.resize((pv.width * 6, pv.height * 6), Image.NEAREST).save('/tmp/cm-logo.png')
    print('canopy logo', canopy.size)
