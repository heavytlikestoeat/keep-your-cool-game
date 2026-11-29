"""Pack Heavy T's animation frames (art/heavy-t/frames/<anim>/<n>.png) into one sprite sheet.

Frame 0 of each PixelLab animation is the input pose, so it's skipped.
Run:  python3 tools/build_heavy_t_sheet.py
Writes assets/sprites/heavy-t.png and heavy-t.json (tag -> [first, last] frame index).
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
FRAMES = ROOT / 'art/heavy-t/frames'
W, H = 48, 64

# tag: (folder, frame numbers)
ORDER = [
    ('idle', 'idle', range(1, 5)),
    ('run', 'run', range(1, 9)),
    ('jump', 'jump', [3, 4]),
    ('fall', 'jump', [5, 6]),
    ('land', 'jump', [7, 8]),
    ('excuse', 'excuse', range(1, 5)),
    ('yell', 'yell', range(1, 5)),
    ('bag', 'bag', range(1, 9)),
    ('hurt', 'hurt', range(1, 5)),
    ('snap', 'snap', range(1, 9)),
    ('f-idle', 'f-idle', range(1, 5)),
    ('f-run', 'f-run', range(1, 9)),
    ('crouch', 'duck', [0]),  # the input pose doubles as the still crouch
    ('duck', 'duck', range(1, 9)),
    ('fidget', 'fidget', range(1, 17)),  # idle too long: digs in the bag, looks around
]

frames, tags = [], {}
for tag, folder, nums in ORDER:
    d = FRAMES / folder
    if not d.exists():
        print(f'skip {tag}: no {d}')
        continue
    start = len(frames)
    for n in nums:
        frames.append(Image.open(d / f'{n}.png').convert('RGBA'))
    tags[tag] = [start, len(frames) - 1]

sheet = Image.new('RGBA', (W * len(frames), H), (0, 0, 0, 0))
for i, f in enumerate(frames):
    sheet.alpha_composite(f, (W * i, 0))
out = ROOT / 'assets/sprites'
sheet.save(out / 'heavy-t.png')
(out / 'heavy-t.json').write_text(json.dumps({'frameWidth': W, 'frameHeight': H, 'tags': tags}, indent=2))
print(f'{len(frames)} frames, tags: {", ".join(tags)}')
