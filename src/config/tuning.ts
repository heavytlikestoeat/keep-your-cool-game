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
  bag: -20, // swinging the bag costs the most, and only when it connects
  excuseMe: 0,
  coffee: 10,
  grossSample: -10,
  hotDog: 10,
  cleanSection: 3,
  cleanSectionSeconds: 15,
  hitInvulnMs: 900, // after a bump you can't be bumped again for this long
  slip: -10, // wet floor: same as a pitfall, but he does a ballroom spin and dip instead of a knockback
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
  crouchSpeed: 60, // the duckwalk: about 40% of run speed
  crouchHeight: 36,
  dropHoldMs: 220, // hold down this long on a ledge to drop through it
  potholeWidth: 38, // wide enough that you can't just stroll across
  slipHoldMs: 700,
  fidgetAfterMs: 5000, // standing still this long: he digs around in the Ducci tote // wet floor: how long he lies flat on his back, seeing stars, before popping up // hitbox while crouched: ducks under trays and hanging signs
};

export const ACTION = {
  stepAsideDx: 14, // how far a drawn shopper walks sideways to clear the lane
  stepAsideWalkMs: 420, // how long those steps take
  yellHoldMs: 300, // hold the action button this long → yell fires
  excuseReach: 60, // px in front of Heavy T: you have to be close
  excuseMaxPeople: 2, // a polite ask moves at most two people (two of the Wide Family)
  excuseDelayMs: 900, // "excuse me" works, but people take their time
  yellRadius: 150, // a yell carries: everyone this close, all five of the Wide Family
  yellDelayMs: 350,
  stepAsideMs: 2600, // how long someone stays out of your way
};

/** Swinging the Ducci tote: big Cool cost, big reward, and the staff come for you. */
/** Mystery box: land on it (or bump it from below) and a Chill Pill pops out and runs. Full Cool. */
export const CHILL = {
  speed: 72,
  popVelocity: -200,
  /** it can't be caught for this long after it pops out */
  headStartMs: 500,
  /** how long it runs before it's gone */
  lifeMs: 9000,
  /** it blinks for this long before it disappears */
  blinkMs: 2500,
};

/** The Lady in the Big Sunglasses (self-checkout mini-boss). */
export const LADY = {
  /** the stomp-and-point before she charges you (a dash elsewhere gets a shorter tell) */
  /** drawn bigger than Heavy T (Thai, Nov 29); her hitbox stays the size the jumps were tuned for */
  scale: 1.2,
  tellMs: 550,
  /** land on her hair: her blowout is flat and she's busy fixing it this long, shrinking the more you've scanned */
  blindMaxMs: 2600,
  blindMinMs: 1500,
  /** after that she holds onto it; stomps just bounce you off */
  guardMs: 4500,
};

/** The rotisserie chicken chase (end of Level 1): an auto-scroller with the crowd as the edge. */
export const CHASE = {
  /** how fast the crowd (the left edge of the screen) moves, from the start of the run to the end */
  speedStart: 95,
  speedEnd: 146,
  /** >1 = the crowd saves its speed-up for the end */
  speedCurve: 1.8,
  /** how far ahead of the crowd Heavy T starts, and how long the crowd takes to get up to speed */
  startLead: 160,
  rampInMs: 1500,
  /** the crowd catches you this close to the left edge */
  catchMargin: 26,
  /** chasers run a bit faster than the crowd, but never as fast as Heavy T: you can always pull away */
  chaserBoost: 25,
  chaserMaxSpeed: 144,
  /** in the last stretch they're a touch faster than Heavy T: knock things over or get grabbed */
  chaserMaxSpeedLate: 158,
  chaserJump: -330,
  /** mashes to yank the chicken back (fewer than the bag: the crowd is already closing in) */
  escapeMashes: 8,
  /** while you're held, the crowd moves at this share of its speed (it still closes in) */
  tugCrowdSpeed: 0.6,
  /** a new chaser every this many ms, from the start of the run to the end */
  spawnEveryStart: 6500,
  spawnEveryEnd: 1300,
  /** the ramp: most chasers on screen at once goes 1, 2, 3, 4 at these points in the run */
  maxChasers: [1, 2, 3, 4],
  rampAt: [0.2, 0.45, 0.7],
  /** from here on the chasers are a touch faster than Heavy T (and some leap out of the crowd) */
  lateAt: 0.62,
  /** share of chasers who come at you from up ahead instead of from behind */
  fromAheadShare: 0,
  /** after you make it, the crowd piles up this far past the start of the registers */
  crowdStopPastRegisters: 110,
  /** the mob swells into the screen: this share of the screen width per second, steady all run, up to the max */
  crowdGrowPerSec: 0.01,
  crowdGrowMax: 0.33,
  /** from `leapFrom` on, this share of chasers launch out of the crowd in a flying leap (lands ~130 px out).
   *  Nobody leaps over a prop you've knocked over: if one's lying in reach, they run out and trip on it. */
  leapFrom: 0.55,
  leapShare: 0.5,
  leapSpeed: 160,
  leapReach: 150,
  leapJump: -380,
  /** knock over a prop (C or X when you're next to it): the first chaser who runs into it goes down
   * for a moment. One prop, one chaser; the crowd doesn't slow down */
  propReach: 40,
  propTripMs: 1600,
};

export const BAG = {
  flopDistance: 26, // how far a bagged shopper flies before landing
  flopHeight: 14, // how high the arc goes
  flopAirMs: 340, // time in the air
  reach: 64, // px in front of Heavy T
  cooldownMs: 700,
  knockedDownMs: 3200, // people you hit stay down this long
  respectMs: 6000, // after a hit, everyone dodges out of your way for this long
  respectDodgeRange: 56,
  staffChaseMs: Number.POSITIVE_INFINITY, // the staff never give up on their own: you have to hide
  staffSpeed: 132, // a bit slower than Heavy T's 150, so you can outrun them on open floor
  staffHideMs: 5000, // stay up on a shelf this long and they give up
};

/** Checkpoints: the store-directory "You are here" signs, plus the end of every cutscene. */
/** Counter rounds (the butcher): how he paces and when the meat leaves his hand. */
export const COUNTER = {
  paceMs: 3400, // one walk across the counter, drawn butcher
  releaseMs: 300, // from the start of his wind-up to the meat leaving his hand
};

/**
 * The cart baby. Mom puts something in the cart, the toddler hoists that same thing overhead and
 * throws it at you. Positions are where the item sits in each frame of the 96×64 cart art, for the
 * family as drawn (family 0 throws right, family 1 throws left; the game mirrors to face you).
 */
export const CART = {
  frameMs: 95,
  holdMs: 230, // the overhead hold before the throw: your warning
  range: 260, // they only get going when you're this close
  items: ['kale', 'box', 'can', 'fruit-s'],
  holdFrames: [[8, 9], [8, 9]],
  release: [10, 11],
  path: [
    [[64, 4], [64, 4], [64, 8], [66, 19], [64, 36], [62, 38], [60, 30], [60, 24], [54, 14], [56, 16], [74, 36], null, null, null, [66, 3], [67, 2]],
    [[16, 2], [16, 4], [17, 6], [17, 14], [24, 40], [26, 42], [24, 24], [22, 20], [28, 16], [30, 18], [18, 22], [12, 31], null, null, null, [22, 7]],
  ] as ([number, number] | null)[][],
};

export const CHECKPOINT = {
  // you restart with the Cool you had when you reached the checkpoint, but never less than this,
  // so a checkpoint reached on fumes doesn't become a loop you can't get out of
  minCool: 40,
};

/** Caught by the staff: they grab the Ducci tote and it's a tug-of-war. Mash the action button. */
export const TUG = {
  escapeMashes: 14, // presses to break free (about 3 s at a steady mash)
  drainEveryMs: 1000, // Cool drains once a second while you're held
  // drain per second by how fast you mashed in that second: fast -2, steady -3, slow -4
  fastRate: 5,
  steadyRate: 3,
  drainFast: -2,
  drainSteady: -3,
  drainSlow: -4,
  backupAtMs: 5000, // still held after this long: a second employee grabs the other strap → meltdown
};

/** Heavy T's mood follows his Cool. */
export const MOOD = {
  politeAt: 80, // 80%+ : excuse me please, ahem, pardon
  shortAt: 50, // 50-79%: move, outta the way, HEY
  frazzledBelow: 50, // below this: frazzled sprite, salty language
  glowBelow: 30, // slow red pulse around the screen
  flashBelow: 10, // fast flashing
};

export const LINES = {
  /** the crowd at the registers after you get away with the last chicken (cartoon swearing only) */
  crowdHeckle: ['UNBELIEVABLE', 'that was the LAST one', 'I hope it\'s DRY', '#$%&!', 'OMG are you KIDDING', 'enjoy your SAD chicken', 'WTF', '@#$%', 'I\'m telling the MANAGER', 'it\'s FOUR ninety nine, CHILL'],
  excuse: {
    polite: ['Excuse me, please!', 'Ahem.', 'Pardon me!', 'Sorry, just squeezing by!'],
    short: ['Excuse me.', 'Scuse me.', 'Coming through.'],
    frazzled: ['EXCUSE me.', 'Seriously?', 'Can I just... get by?'],
  },
  yell: {
    polite: ['Excuse me, everyone!', 'Coming through, please!'],
    short: ['MOVE!', 'Outta the way!', 'HEY!'],
    frazzled: ['GTFO!', 'OMG. MOVE.', 'Outta my way, pimply face!'],
  },
  bag: ['DUCCI COMING THROUGH!', 'Watch the bag!', 'Hold my latte!'],
  /** Heavy T when he yanks the bag back from the staff. */
  tugWin: ['MINE.', "It's DUCCI.", 'Unhand the tote.'],
  /** Heavy T after slipping into a ballroom dip. */
  slip: ['...and DIP.', 'I meant to do that.', '*twirl*', 'Dancing With the Stores.'],
  // sliding on a Costmore sweatshirt and going over on his back
  clothSlip: ['2 for $19.99, huh.', 'Surf\'s up.', 'Soft landing, at least.', 'I see why they\'re on sale.'],
  /** People watching the duckwalk. */
  vogue: ['...ok, work', 'is he voguing?', 'serve!', 'the duckwalk??', 'ten, ten, ten'],
};

export const SCORE = {
  timeBonusBase: 6000,
  timeBonusPerSecond: 25,
  timeBonusMin: 500,
  ingredient: 200,
  // point collectibles: sparse, like Mario's coins
  coupon: 25,
  goodSample: 100, // good samples come out of the sample crowd: points, not Cool
  meat: 250, // the butcher's prime rib, turkey and fish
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

/** Turning the corner at an aisle end cap (Level 1): the end cap and the shelving turn 180° together. */
export const TUNE_AISLE = {
  focal: 240, // perspective strength: smaller = deeper, more dramatic
  turnDistance: 300, // how far you walk (in place) to get all the way round, px
  turnSteps: 0, // 0 = smooth; 8 or 16 = snaps between that many angles, like hand-drawn frames
  capWidth: 64, // the end cap along its flat back (the width of the shelving)
  capBulge: 34, // how far its rounded front sticks out
  capStraight: 6, // the short straight sides before the front rounds off
  capFacets: 5, // facets round the front (odd keeps one flat face in the middle)
  capGap: 40, // the shelving stops this far from the end cap's middle (the round display stands free in the gap)
  plateBase: 189, // the end plate stands where the near shelving row stands (its floor line)
  plateDepth: 3, // the shelving's steel end plate, behind the end cap's flat back
  horizon: 176, // where the floor meets the wall: the turning aisles recede toward this line
  blurMax: 5, // motion blur on the walls at a full walking turn: px between the trailing copies (scales with how fast you're turning)
  signThick: 3, // the sign board's thickness (its edge is what you see from either aisle)
  signLift: 12, // the sign's posts, above the case stack
};

/** Painted cars in the lots, sized against Heavy T: from behind, a car comes up to about his eyebrows (he's chibi, all head). */
export const CARS = {
  parked: 0.8, // in the rows
  lane: 0.86, // backed out into your lane (a touch closer to the camera)
  yieldTo: 380, // px: a car won't pull out if another lane car is headed its way within this distance
  farEdge: 28, // px above the floor where the lot's asphalt meets the buildings: aisle traffic appears and disappears there
};

/** The Costmore gas station: busy pumps, the mob waiting behind them. */
export const GAS = {
  activeRange: 520, // px: pumps cycle while Heavy T is this close
  fillMs: [900, 2600], // how long a car sits at a busy pump
  refillMs: [500, 1100], // pause before the next car rolls in
  // a pump car getting going: engine shake, pulling into your lane, turn signal, then off at this speed (px/s).
  // Quicker than the parking rows: you can't just stroll past the pumps, you jump them.
  pace: { tellMs: 400, pullMs: 450, signalMs: 550, speed: 170 },
  // the mob waiting behind the pumps, near to far: how high the bottoms sit (px above the floor), size, spacing, color,
  // and how far in from the canopy's ends the layer stops (the jam angles in toward the back)
  layers: [
    { up: 36, scale: 0.58, gap: [24, 32], tint: 0x8e88a4, inset: 18 }, // right behind the pumps: dull
    { up: 49, scale: 0.44, gap: [15, 20], tint: 0x3e3650, inset: 58 }, // the back of the jam: nearly a silhouette
  ],
  leaners: 5, // drivers leaning out the window, fists up
  outOfCar: 2, // people out of their cars, yelling
  honkMs: [500, 1200],
  honks: ['HONK!', 'HONK', 'HOOONK!', 'HONK HONK!'],
  pumperScale: 0.9,
};

/** The Costmore foyer's cart pushers: out of the cart bank, straight at you, across your lane and on out of the picture. */
/** The Costmore TV department: Heavy T on every screen, TVs of all sizes layered in front of each other. */
export const TV = {
  // where the clips load from: beside the game in preview; on the website, Framer's CDN (one line to change)
  base: 'tv/',
  clips: ['standin-1.mp4', 'standin-2.mp4', 'standin-3.mp4'], // (stand-ins until the Heavy T cuts come in)
  extra: 1300, // how much longer the department makes the store than the old TV wall (everything after moves down)
  playRange: 900, // the screens play while you're this close to the department, pause once you're past it
  flatbedEveryMs: [4200, 6000] as [number, number], // the 85" box on a flatbed, pushed down the floor at you
  flatbedSpeed: 64,
};

/** The Costmore foyer's back wall: big windows out to Chicago either side of the welcome sign. */
export const FOYER = {
  windowGap: 50, // between the windows (and from the sign)
  windowMargin: 34, // from the wall's corners
  windowH: 84,
  windowSill: 151, // where the windows sit (just over the cart bank)
};

export const CARTS = {
  fromUp: 24, // px above the floor where they come out of the cart bank
  pastUp: 70, // px below the floor where they leave the picture
  farScale: 0.69, // the people at the cart bank (and their carts coming out of it)
  bankScale: 0.74, // the front row of the bank: a cart a bit over half as tall as the people standing at it
  lineLength: 3, // people waiting their turn for a cart
  lineGap: 17,
  nearScale: 1.7, // going past the camera
  crossMs: 2600, // bank to gone (crossing your lane takes about a fifth of it)
  pullMs: 450, // pulling one out of the line, side-on
  turnMs: 200, // each 45-degree step turning it toward you
  everyMs: [2600, 4200], // per pusher, while you're near
  familyEveryMs: [4800, 7200], // the family's runaway
  activeRange: 260,
  wobble: 3, // degrees: one wheel's bad
};
