// Every number that changes how the game feels lives here, so tuning never means hunting through code.
// Values match the design doc's starting points; adjust after playtests.

export const VIEW = {
  width: 768, // canvas size; UI is drawn at this resolution
  height: 432,
  zoom: 2, // world camera zoom → the world is seen at 384×216 "pixel art" resolution
};

export const COOL = {
  start: 100,
  max: 100,
  bump: -5,
  pitfall: -10,
  yell: -10,
  shove: -20,
  excuseMe: 0,
  coffee: 10,
  goodSample: 10,
  grossSample: -10,
  hotDog: 10,
  cleanSection: 3,
  cleanSectionSeconds: 15,
  hitInvulnMs: 900, // after a bump you can't be bumped again for this long
};

export const PLAYER = {
  runSpeed: 150,
  accelGround: 1400,
  accelAir: 900,
  drag: 1600,
  gravity: 900,
  jumpVelocity: -370, // ≈ 76 px apex: clears a person (48 px) with room to spare
  jumpCutMultiplier: 0.45, // releasing jump early cuts upward speed → short hop
  coyoteMs: 100,
  jumpBufferMs: 120,
  knockbackX: 240,
  knockbackY: -180,
  width: 20, // physics body, smaller than the 48×64 sprite so near-misses feel fair
  height: 50,
};

export const ACTION = {
  yellHoldMs: 300, // hold the action button this long and release → yell
  shoveHoldMs: 1000, // hold this long → shove fires immediately
  excuseReach: 44, // px in front of Heavy T
  excuseDelayMs: 900, // "excuse me" works, but people take their time
  yellRadius: 96,
  yellDelayMs: 450,
  shoveReach: 44,
  stepAsideMs: 2600, // how long someone stays out of your way
};

export const SCORE = {
  timeBonusBase: 6000,
  timeBonusPerSecond: 25,
  timeBonusMin: 500,
  ingredient: 200,
  allIngredientsBonus: 500,
  noSnapBonus: 500,
  // Heavy T rating tiers, lowest score needed for each
  tiers: [
    { name: 'Heavy Hitter', min: 5500 },
    { name: 'Solid', min: 4000 },
    { name: 'Fine', min: 2500 },
    { name: 'Meh', min: 1000 },
    { name: 'Skip', min: 0 },
  ],
};
