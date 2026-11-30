"""Back-view ladder 'fumble' frames for the Stole Paycheck stockers -> columns 7-10 of stockers-sp.png."""
import sys, json
from PIL import Image
blobdir, sheet = sys.argv[1], sys.argv[2]
FR = {
 'a': ['1796009621481-xuoqtf-358feb42','1796009621481-tswuuj-023f37cb','1796009621481-itdab9-56c5e360','1796009621481-evpy2x-e959dccb'],
 'b': ['1796009498193-4m8175-a8009a58','1796009498193-m11g75-573413e6','1796009498193-lsdido-b21969fa','1796009498193-218502-7279fd91'],
 'd': ['1796009622200-t9sv6l-7a476ea9','1796009622200-dmuf5n-e88242a9','1796009622200-hpq9zr-f338b405','1796009622200-r478hm-39631a2f'],
}
im = Image.open(sheet).convert('RGBA')
for r, who in enumerate(['a','b','d']):
    for c in range(7, 14):
        im.paste((0,0,0,0), (c*64, r*64, c*64+64, r*64+64))
    for i, k in enumerate(FR[who]):
        f = Image.open(f'{blobdir}/mcp-pixellab-blob-{k}.png').convert('RGBA')
        im.alpha_composite(f, ((7+i)*64, r*64))
im.save(sheet)
json.dump(FR, open('art/staff/ladder/frames.json','w'), indent=1)
