# Keep Your Cool — notes for Claude

- Phaser 3.90 + TypeScript + Vite. Run `npm run typecheck` and `npm run build` before committing.
- All gameplay numbers live in `src/config/tuning.ts`; change values there, not inline.
- New levels extend `BaseLevel` and only implement `buildLevel()`. Put a `this.checkpoint(x)` (the store-directory sign) at the start and midpoint of every section and right after every cutscene; a snap restarts at the last one. Point collectibles (coupons) are sparse, like Mario coins; Cool refills are power-ups. Teach a new mechanic with `showTutorial`/`tutorialAt` the first time it appears (pause + card). Give sections room: Thai wants levels long and roomy, not compact. Jump apex is ~76 px: from the floor (y 200) Heavy T can land on y 140; higher shelves must be chained.
- Brand rules (from the design doc): no violence (people stumble, fall over cartoon-style or get dizzy, never hurt), parody names only (Costmore, not Costco), punch up never down, no emoji in UI except functional ones. Salty language at low Cool ("GTFO", "OMG") is intentional and approved by Thai; keep the lines in `LINES` in tuning.ts.
- Controls are NES-style, two buttons: d-pad (left/right, up = jump, down = duckwalk crouch), C = action (tap excuse me, close, 2 people; hold yell, wide, whole groups; mash during a staff tug-of-war), X = Ducci tote swing (cost, knockdown, respect buff, staff chase). There is no shove. Don't add a third action button.
- The recurring antagonist is "the Red Hat Lady": face always hidden under the hat brim, name (Aunt Carol) never shown before the Level 5 reveal.
- Release decision (weekly drops vs. one launch) is still open; don't build release gating until it's decided.
