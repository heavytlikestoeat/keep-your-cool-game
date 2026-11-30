"""Stole Paycheck butcher: one row of 64x64 frames -> assets/sprites/butcher.png + butcher.json."""
import sys, json
from PIL import Image
blobdir = sys.argv[1]
TAGS = {
 'idle':  ['1796011071432-xh80nc-bf466fec','1796011071432-aq61g4-dbca5836','1796011071461-b03e95-186f2e4c','1796011071462-51qjjs-cd0fe55c','1796011077568-h3gu21-cb83c15d'],
 'throw': ['1796011073024-qmeezx-4cfb773f','1796011073024-m49wj3-42591dc0','1796011073024-9knbdo-019ddb91','1796011073024-6lqxgn-4cff2fc5','1796011078700-vn657a-d28e2d70','1796011079258-s6ws4x-1d2f26a4','1796011079871-mh9fna-460cc64b'],
 'laugh': ['1796011072255-6m77mq-5def6690','1796011072256-j8yva2-fbe24312','1796011072256-lqonfw-d438ebf1','1796011072256-t721bm-41c064e7','1796011078121-f245b5-749a635a'],
}
keys = [k for t in TAGS.values() for k in t]
sheet = Image.new('RGBA', (64*len(keys), 64))
tags, i = {}, 0
for t, ks in TAGS.items():
    tags[t] = [i, i+len(ks)-1]
    for k in ks:
        sheet.alpha_composite(Image.open(f'{blobdir}/mcp-pixellab-blob-{k}.png').convert('RGBA'), (i*64, 0)); i += 1
sheet.save('assets/sprites/butcher.png')
json.dump({'frameWidth':64,'frameHeight':64,'tags':tags}, open('assets/sprites/butcher.json','w'))
json.dump(TAGS, open('art/butcher/frames.json','w'), indent=1)
