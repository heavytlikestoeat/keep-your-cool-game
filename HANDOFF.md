# Handoff: where Level 1 stands (Dec 2, 2026)

Read CLAUDE.md first (rules). This is the working state.

## Where we are
Level 1 runs: the SP lot → Costmore lot (gas station, cars and lane rules) → Costmore foyer (cart bank, cart line, welcome sign, windows out to Chicago) → membership checker → **TV department** (`tvDepartment()` in Level1Scene.ts) → the aisles → freezers → chicken chase.

The TV department is `C + 400` to `C + 2420`. Everything after it was pushed down by `TV.extra` (1300).
- **TV half:** a wall of TVs on the racking, on stands and on a display table, layered. Pallets of boxed TVs (SAMSUNK, SONNY, VIZZY, not yet approved by Thai) stand in both Wide Families' path as platforms.
- **Electronics half:** sound (speaker towers whose woofers pump, subs, soundbars), then the Crapple corner (backlit wall, white tables of laptops, tablets and phones playing video).
- **Flatbed:** a flatbed with an 85" box is pushed down the floor at you. Its dad costs Cool to touch (`noRide`).
- **Next up: Thai is polishing the electronics department.**

## Video on the TVs
- Clips are listed in `TV.clips` and load from `TV.base` (tuning.ts). In preview they're `public/tv/*.mp4`, published beside the game as the artifact's own files. On the website, `TV.base` points at Framer's CDN; nothing else changes.
- Loading starts as you pass the membership checker. The clips play while you're near and pause when you're far.
- The video is drawn smooth (LINEAR filter). The clash with the pixel art is intentional.
- **Right now the clips are test-pattern stand-ins.** Thai is recutting Heavy T reels to 720p widescreen in Premiere. Encode them with `tools/encode_tv.sh <file> <name> [start] [len]`, then update `TV.clips`.

## Routine
- **Build:** `npm run typecheck`, `npm run build` (dist/, for the local preview), `npm run build:single` (dist-single/, what gets published).
- **Local preview:** `(setsid npx vite preview --port 4173 >/tmp/prev.log 2>&1 &)`. It dies between turns, so restart it each time.
- **Playtests:** Playwright scripts in `tools/playtest/` (run from a folder with a `shots/` dir; chrome with swiftshader; tv4.py = screenshots of the TV department, tv7.py = the flatbed-dad hit test). `?x=<worldX>&notut` starts you at a spot. The scene is `game.scene.getScenes(true).find(s=>'turnPhis' in s && s.player)`.
- **Publish:** `publish_files` to artifact slug `c846c450-ec00-458b-a5c0-0478b37b2c5f` with `index.html` from dist-single. The tv/*.mp4 files are already there and kept on republish; include them only when they change. Last version: `1796223587-901d`.
- **Commits** end with the Co-Authored-By / Claude-Session lines.

## PixelLab (Pixel Architect plan, 10k generations, resets Jan 2, 2027)
- **Tell Thai only when generations get down to about 500.** Otherwise don't report counts.
- **Downloads are blocked from the shell.** Use `get_image`; its local blob paths are printed in the result. A PixelLab download URL works as a `first_frame_url` input.
- **Reference images:** send them as base64 of a quantized PNG (14–24 colors, under about 2,000 characters). Longer strings get mangled.
- **Recent outputs:**
  - standing poses `assets/backdrops/cm-line-{a,b,c}.png` (the cart pushers without carts);
  - `cm-pusher-{a,b,c}` (sheets: side, 45°, front, walk).

## Open items
- **The flatbed pusher is a stand-in.** It's the shopper 'wfdad' walking; none of the shopper sprites has a pushing pose. It needs a proper pushing sprite (generate it like the cart pushers).
- **Signs are hidden.** Department signs sit at y 8, partly behind the HUD. Leave them for the HUD/tutorial/talk-bubble/signage overhaul Thai plans after level development.
- **Gameplay layout nits** wait for Thai's "final sweep".
- **The release decision** (weekly drops vs one launch) is still open. Don't build release gating.
- **Production targets:** the claude.ai preview now; static host + Framer (the videos on Framer's CDN) later; the App Store via a Capacitor wrapper. Keep big media as separate files, and keep video H.264 MP4.
