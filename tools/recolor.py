"""Shared recolor helpers: swap skin tone (keeping shading) and rotate clothing hues.
Used for the Wide Family's second family (the chicken chasers keep their own copy in build_chasers.py)."""
import colorsys

def is_skin(r, g, b, band=None):
    """Skin in these sprites: a narrow orange-pink band (blonde hair, orange stripes and red plaid fall outside)."""
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    if band:  # a wider band for sprites with paler or rosier skin: (h_lo, h_hi, s_lo, s_hi)
        return band[0] <= h <= band[1] and band[2] <= s <= band[3] and v > 0.3
    return 0.035 <= h <= 0.08 and 0.38 <= s <= 0.72 and v > 0.25

def skin_palette(base, _face_box=None, band=None):
    px = base.load()
    return [px[x, y][:3] for y in range(base.height) for x in range(base.width) if px[x, y][3] > 200 and is_skin(*px[x, y][:3], band=band)]

def lum(c): return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]

def recolor(im, skin, tone, hue_shift, keep_hues=(), hair=None, hair_band=None, sat_min=0.28, band=None):
    """Swap skin to `tone` (keeping shading by luminance) and rotate clothing hues by `hue_shift`."""
    if not tone and not hue_shift: return im
    im = im.copy(); px = im.load()
    ref = sum(lum(c) for c in skin) / max(1, len(skin)) if skin else 1
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a == 0: continue
            if hair and hair_band:
                hh, hs, hv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                if hair_band[0] <= hh <= hair_band[1] and hs > 0.3 and not is_skin(r, g, b, band=band):
                    k = (0.299 * r + 0.587 * g + 0.114 * b) / 170
                    px[x, y] = tuple(max(0, min(255, int(t * k))) for t in hair) + (a,)
                    continue
            if tone and is_skin(r, g, b, band=band):
                k = lum((r, g, b)) / ref
                px[x, y] = tuple(max(0, min(255, int(t * k))) for t in tone) + (a,)
                continue
            if hue_shift:
                h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
                if s > sat_min and v > 0.32 and not any(lo <= h <= hi for lo, hi in keep_hues):
                    nr, ng, nb = colorsys.hsv_to_rgb((h + hue_shift) % 1, s, v)
                    px[x, y] = (int(nr * 255), int(ng * 255), int(nb * 255), a)
    return im

