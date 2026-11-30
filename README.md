# Keep Your Cool

A Heavy T Likes to Eat holiday platformer. Heavy T gets ready for the holidays without losing it: run, jump and dodge through Costmore, the Magnificent Mile, the Christmas tree, the office party and Christmas dinner. Pushing and yelling clear the way, but they cost Cool. Hit zero and you snap.

Design doc: *Heavy T Holiday Game — Design Doc* (Claude Docs).

## Status

Greybox build. Level 1 (Grocery Shopping) is playable with placeholder art: Cool meter, excuse me / yell / bag swing, duckwalk, staff chase and tug-of-war, frazzled Heavy T at low Cool, App Shopper, Wide Family, Cart Swervers, samples (good and gross), coffee, the $1.50 hot dog, ingredients, results with Heavy T tiers, snap and retry, touch controls.

Not built yet: Level 1 mini-boss and boss, puzzles, Levels 2–5, leaderboard, real sprites, audio.

## Run it

```bash
npm install
npm run dev          # local dev server, also reachable from your phone on the same Wi-Fi
npm run build        # static build → dist/
npm run build:single # one self-contained HTML file → dist-single/index.html
```

On the title screen, "Jump to…" starts Level 1 at any section (works in the claude.ai artifact, where URL params do not reach the game). Dev URL shortcuts (local dev server only): `?x=2400` starts Heavy T further into the level, `?cool=25` starts with that much Cool, `?debug` shows physics boxes, `?notut` skips the tutorial cards, `?chase=0.9` (with `?x=17200`) skips that far into the chicken chase.

Sprite sheet: PixelLab frames live in `art/heavy-t/frames/`; `python3 tools/build_heavy_t_sheet.py` packs them into `assets/sprites/heavy-t.png` + `.json`.

## Controls

Two buttons and a d-pad, like an NES controller.

| Action | Phone | Keyboard |
| --- | --- | --- |
| Move | ◀ ▶ | Arrows or A/D |
| Jump (hold for higher) | JUMP | Up, W or Space |
| Duckwalk (hold: slow, ducks under trays and hanging signs, no jumping) | ▼ | Down or S |
| Excuse me (free, slow, close range, up to 2 people) | Tap EXCUSE ME | Tap C |
| Yell (−10 Cool, wide range, whole groups) | Hold EXCUSE ME | Hold C |
| Swing the bag (−20 Cool on a hit; knocks people over, everyone dodges you for 6 s, staff chase you until you hide on a shelf) | BAG | X |
| Caught by staff: tug-of-war over the bag (−2 to −4 Cool a second, less the faster you mash; 14 presses breaks free; still held after 5 s, a second employee grabs the other strap and you lose your cool) | Mash EXCUSE ME | Mash C |

## Where things live

```
src/config/tuning.ts     every gameplay number (Cool costs, jump, timings, score tiers)
src/config/palette.ts    brand colors
src/systems/             Cool meter, input (keyboard + touch), local progress
src/entities/            Player (Heavy T), Npc types (App Shopper, Cart Swerver, Wide Family)
src/scenes/BaseLevel.ts  everything levels share: actions, pickups, hazards, scoring, snap, finish
src/scenes/Level1Scene.ts  the Costmore layout
src/scenes/HudScene.ts   Cool bar, clock, touch buttons
src/scenes/MenuScenes.ts title, snap and results screens
src/scenes/BootScene.ts  placeholder art drawn in code
```

## Art

Placeholder textures are drawn in `BootScene.ts`. Real sprites go in `assets/sprites/` as Aseprite exports: a PNG sprite sheet plus "JSON Hash" data with frame tags (`idle`, `run`, `jump`, `fall`, …). Frames are 32×48 px, facing right.

## Deploy

Pushes to `main` build and deploy to GitHub Pages (`.github/workflows/deploy.yml`). One-time setup: repo Settings → Pages → Source: **GitHub Actions**.
