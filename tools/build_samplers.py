"""Costmore sample ladies: one row of 64x64 frames each -> assets/sprites/sampler1.png / sampler2.png
(+ samplers.json, shared tags). Same moves as the butcher: idle, throw, laugh.
1 = the tray lady (gray-blonde perm, toothpick tray), 2 = the sample-cup lady (black bun, gold hoops).
Usage: python3 tools/build_samplers.py <blob dir>"""
import sys, json
from PIL import Image
blobdir = sys.argv[1]
M = json.load(open('art/samplers/frames.json'))
tags = None
for who, T in M.items():
    keys = [k for t in T.values() for k in t]
    sheet = Image.new('RGBA', (64 * len(keys), 64))
    tg, i = {}, 0
    for t, ks in T.items():
        tg[t] = [i, i + len(ks) - 1]
        for k in ks:
            sheet.alpha_composite(Image.open(f'{blobdir}/mcp-pixellab-blob-{k}.png').convert('RGBA'), (i * 64, 0)); i += 1
    assert tags in (None, tg), 'both ladies share one layout'
    tags = tg
    sheet.save(f'assets/sprites/{who}.png')
json.dump({'frameWidth': 64, 'frameHeight': 64, 'tags': tags}, open('assets/sprites/samplers.json', 'w'))
print('ok', tags)
