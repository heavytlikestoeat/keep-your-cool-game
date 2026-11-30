"""Muddy copy of a sprite sheet for people in the background: opaque, desaturated, pushed toward the
store's warm gray. They get their real colors back when they step into your lane.
Usage: python3 tools/mute.py in.png out.png"""
import sys, colorsys
from PIL import Image
GRAY = (186, 180, 174)
def mute(src, dst, sat=0.3, blend=0.38):
    im = Image.open(src).convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0: continue
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            r2, g2, b2 = colorsys.hsv_to_rgb(h, s * sat, v)
            px[x, y] = tuple(int((c * 255) * (1 - blend) + k * blend) for c, k in zip((r2, g2, b2), GRAY)) + (a,)
    im.save(dst)
if __name__ == '__main__':
    mute(sys.argv[1], sys.argv[2])
