"""Line the Milwaukee Ave block up into one strip (bg-neighborhood.png), sharing party walls, with
cross-street gaps where the skyline shows through. Usage: python3 tools/build_neighborhood.py [bar-key]"""
from PIL import Image
import sys
bar = sys.argv[1] if len(sys.argv) > 1 else 'nb-tavern-dicks'
order = [bar, 'nb-taqueria', 'nb-greystone', None, 'nb-coffee', 'nb-courtyard', 'nb-salon', 'nb-resale', None, 'nb-maison']
GAP, BASE = 58, 182
ims = {k: Image.open(f'art/neighborhood/{k}.png') for k in order if k}
W = sum(ims[k].width if k else GAP for k in order)
row = Image.new('RGBA', (W, 216), (0, 0, 0, 0)); x = 0
for k in order:
    if k: row.alpha_composite(ims[k], (x, BASE - ims[k].height)); x += ims[k].width
    else: x += GAP
# the Chicago street sign on the corner of the first cross street
x = 0
for k in order:
    if k is None:
        sg = Image.open('art/neighborhood/prop-streetsign.png'); row.alpha_composite(sg, (x - 30, BASE - sg.height)); break
    x += ims[k].width
row.save('art/neighborhood/bg-neighborhood.png'); row.save('assets/backdrops/bg-neighborhood.png')
print(W)
