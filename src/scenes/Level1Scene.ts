import { BaseLevel } from './BaseLevel';
import { AppShopper, CartSwerver, Npc, NpcGroup } from '../entities/Npc';
import { CSS, PALETTE } from '../config/palette';

/** Stole Paycheck green. */
const SP_GREEN = 0x2f7d4a;
const SP_GREEN_CSS = '#2F7D4A';

/**
 * Level 1: Bulk Run. Grocery shopping at Stole Paycheck, then across the lot to Costmore.
 *
 *   1. Stole Paycheck lot (0–760): the spot stealer, potholes
 *   2. Stole Paycheck (760–3720): produce, aisles with end-cap turns, the butcher counter,
 *      more aisles, self-checkout (the Red Hat Lady mini-boss lands here next)
 *   3. Costmore lot (3720–4500): the gas line, potholes, dibs chairs (space holders next)
 *   4. Costmore (4500–7340): the original greybox, shifted right
 *   5. The rotisserie chicken chase comes in a later build.
 *
 * Every section has a checkpoint at its start and midpoint.
 * Platform reach: the jump apex is ~76 px, so from the floor (y 200) Heavy T can land on y 140.
 * Higher shelves (y 110 and up) must be chained from a y 140 shelf.
 */
export class Level1Scene extends BaseLevel {
  readonly levelName = 'Level 1: Bulk Run';
  readonly worldWidth = 7340;

  constructor() {
    super('Level1');
  }

  protected buildLevel(): void {
    this.buildStolePaycheckLot();
    this.buildStolePaycheck();
    this.buildCostmoreLot();
    this.buildCostmore(3940);
  }

  // ---------- 1. Stole Paycheck parking lot ----------
  private buildStolePaycheckLot(): void {
    const F = this.floorY;
    this.lotBackdrop(0, 760);
    this.sign(110, F - 74, 'STOLE PAYCHECK PARKING\n(compact cars only. so, none)', 8, CSS.ink);

    this.ground(0, 470, 0x5d6168);
    this.pothole(470);
    this.ground(500, 590, 0x5d6168);
    this.pothole(590);
    this.ground(620, 760, 0x5d6168);
    for (let x = 30; x < 740; x += 60) if (x < 460 || x > 640) this.add.rectangle(x, F + 8, 24, 2, 0xf2c230).setDepth(3);

    // a car swoops into the spot ahead of you; the driver says it was theirs
    this.spotStealer(70, 360);
    this.checkpoint(432);

    this.addPickup('coupon', 360, F - 42); // on the car roof
    this.addPickup('coupon', 485, F - 56); // over the first pothole
    this.addPickup('coupon', 605, F - 56);

    // the store front
    this.add.rectangle(730, F - 90, 60, 180, SP_GREEN).setDepth(0);
    this.sign(730, F - 150, 'STOLE\nPAYCHECK', 11, CSS.paper, SP_GREEN_CSS);
    this.sign(730, F - 112, 'organic-ish', 8, CSS.paper);
  }

  // ---------- 2. Stole Paycheck ----------
  private buildStolePaycheck(): void {
    const F = this.floorY;
    // store interior
    this.add.rectangle(2240, F - 80, 2960, 160, 0xeef0e6).setDepth(0);
    this.ground(760, 3720, 0xa59f8f);
    this.checkpoint(790);

    // produce (the tutorial): stockers whose fruit rolls at you. Jump the fruit, then get past them.
    for (let x = 830; x < 1360; x += 70) this.add.rectangle(x, F - 120, 60, 10, SP_GREEN).setDepth(0).setAlpha(0.8);
    this.sign(1100, F - 128, 'PRODUCE', 12, SP_GREEN_CSS);
    this.produceStocker(1010);
    this.addNpc(new Npc(this, 1130, F, { texture: 'npc', minX: 1085, maxX: 1180, speed: 18 }));
    this.produceStocker(1270);
    this.platform(1150, 140, 50);
    this.addPickup('coffee', 1175, 128);
    this.addPickup('coupon', 1215, F - 14);

    // aisle 1: browsers and a Shamazon shopper
    this.shelves(1400, 1900, 0x7b8fbf);
    this.sign(1650, F - 112, 'AISLE 1: CEREAL · 40 KINDS OF THE SAME ONE', 8, CSS.ink);
    this.addNpc(new Npc(this, 1520, F, { texture: 'npc', minX: 1470, maxX: 1600, speed: 16 }));
    this.addNpc(new AppShopper(this, 1700, F, 1430, 1880));
    this.platform(1440, 140, 90);
    this.platform(1590, 110, 80);
    this.platform(1730, 140, 90);
    this.addPickup('ingredient', 1630, 98);
    this.addPickup('coupon', 1485, 128);
    this.addPickup('coupon', 1775, 128);

    this.aisleTurn(1925, '40% OFF PUMPKIN SPICE EVERYTHING.\nIt is December.');
    this.checkpoint(1965);

    // aisle 2: a stocker up a ladder (walk under, watch your head) and the cart baby
    this.shelves(1990, 2460, 0xbf9a6b);
    this.sign(2220, F - 112, 'AISLE 2: BAKING · PASTA · ONE (1) PACKET OF YEAST', 8, CSS.ink);
    this.ladderStocker(2110);
    this.platform(2190, 140, 70);
    this.addPickup('coupon', 2225, 128);
    this.cartBaby(2330);
    this.platform(2390, 140, 60);
    this.addPickup('ingredient', 2420, 128);

    this.aisleTurn(2480, "3 FOR $10.\n1 FOR $4.\nDo the math. We didn't.");

    // the butcher counter: weave through the crowd, catch the cuts he throws
    this.sign(2740, F - 136, 'BUTCHER COUNTER', 12, '#B5473A');
    this.butcherCounter(2530, 2905, 2965, [2640, 2745, 2850]);

    // aisle 3: a low ladder (duckwalk under it) and a wet floor
    this.shelves(3020, 3460, 0x8fbf9a);
    this.sign(3240, F - 112, 'AISLE 3: SNACKS FOR THE CAR RIDE HOME', 8, CSS.ink);
    this.ladderStocker(3110, true);
    this.wetFloor(3260);
    this.addNpc(new AppShopper(this, 3400, F, 3330, 3455));
    this.addPickup('coupon', 3190, F - 14);

    // self-checkout: the Red Hat Lady mini-boss goes here (next build). A cutscene before it = a checkpoint.
    this.checkpoint(3490);
    this.sign(3620, F - 112, 'SELF-CHECKOUT', 12, CSS.coral);
    this.sign(3620, F - 90, '(the lady in the red hat is coming)', 7, CSS.ink);
    for (const x of [3560, 3620, 3680]) this.add.image(x, F, 'kiosk').setOrigin(0.5, 1).setDepth(2);
    this.add.rectangle(3712, F - 30, 16, 60, SP_GREEN).setDepth(1);
  }

  // ---------- 3. Costmore parking lot ----------
  private buildCostmoreLot(): void {
    const F = this.floorY;
    this.lotBackdrop(3720, 4500);
    this.ground(3720, 4040, 0x5d6168);
    this.pothole(4040);
    this.ground(4070, 4290, 0x5d6168);
    this.pothole(4290);
    this.ground(4320, 4500, 0x5d6168);
    this.checkpoint(3790);

    // the line for Costmore gas, under an absurd price
    for (let x = 3860; x < 4260; x += 64) this.add.image(x, F - 30, 'car').setOrigin(0.5, 1).setDepth(0).setAlpha(0.5).setScale(0.8);
    this.add.rectangle(4280, F - 100, 6, 90, PALETTE.ink).setDepth(0);
    this.sign(4280, F - 128, 'COSTMORE GAS\n$8.99\n(members $8.98)', 9, CSS.paper, CSS.ink);
    this.sign(4040, F - 60, 'line starts here →\n(it does not)', 7, CSS.ink);

    this.checkpoint(4160);
    // dibs chairs: these become the space holders (someone in the chair who jumps up and blocks you)
    this.addHazard(4210, F, 14, 14, 0x7fb3d5, 'dibs');
    this.addHazard(4420, F, 14, 14, 0xe07a5f, 'DIBS.');
    this.addPickup('coupon', 4055, F - 56);
    this.addPickup('coupon', 4305, F - 56);
  }

  // ---------- 4. Costmore (the original greybox, shifted right by S) ----------
  private buildCostmore(S: number): void {
    const F = this.floorY;
    const X = (x: number) => x + S;

    // store facade + shelving in the background
    this.add.rectangle(X(1850), F - 80, 2600, 160, 0xe9e5da).setDepth(0);
    this.add.rectangle(X(590), F - 90, 60, 180, PALETTE.blue).setDepth(0);
    this.sign(X(590), F - 150, 'COSTMORE', 16, CSS.coral, CSS.ink);
    this.sign(X(590), F - 120, 'members\nonly-ish', 8, CSS.paper);
    for (let x = 680; x < 3150; x += 150) {
      this.add.rectangle(X(x) + 55, F - 50, 110, 100, PALETTE.shelf).setDepth(0).setAlpha(0.25);
      for (let y = F - 95; y < F; y += 25) this.add.rectangle(X(x) + 55, y, 110, 2, PALETTE.shelfDark).setDepth(0).setAlpha(0.3);
    }
    this.ground(X(560), this.worldWidth);

    // store entrance: a low hanging display, duckwalk under it or bonk it
    this.hangingSign(X(615), 'HOLIDAY\nSAVINGS');
    this.checkpoint(X(680));

    // Aisle A: the App Shopper
    this.sign(X(760), F - 108, 'AISLE A: SNACKS (x 48)', 8, CSS.ink);
    this.addNpc(new AppShopper(this, X(900), F, X(680), X(1120)));
    this.platform(X(720), 140, 100);
    this.platform(X(900), 110, 90);
    this.platform(X(1060), 140, 80);
    this.addPickup('coffee', X(770), 130);
    this.addPickup('ingredient', X(945), 98);
    this.addPickup('coupon', X(845), F - 14);

    // free samples: good ones are points; the bad-sample server throws hers at you
    this.sign(X(1360), F - 110, 'FREE SAMPLES', 12, CSS.coral);
    this.station(X(1310), 'cheesecake bites!');
    this.addPickup('goodSample', X(1310), F - 50);
    this.addNpc(new Npc(this, X(1238), F, { texture: 'npc', minX: X(1238), maxX: X(1238), speed: 0 }));
    this.addNpc(new Npc(this, X(1264), F, { texture: 'family', minX: X(1264), maxX: X(1264), speed: 0 }));
    this.badSampleServer(X(1440));
    this.platform(X(1470), 140, 60);
    this.addPickup('coupon', X(1500), 128);
    // hot dog combo, the price never changes
    this.station(X(1590), 'HOT DOG + SODA\n$1.50 since forever');
    this.addPickup('hotDog', X(1590), F - 48);

    this.checkpoint(X(1665));

    // Aisle 7: the Wide Family (go over the shelves, or wait them out)
    this.sign(X(1760), F - 108, 'AISLE 7: KAYAKS, TIRES, 9 LB NUTELLA', 8, CSS.ink);
    this.addGroup((onCreate) => new NpcGroup(this, X(1800), F, X(1720), X(2360), onCreate));
    this.platform(X(1760), 140, 90);
    this.platform(X(1900), 110, 90);
    this.platform(X(2040), 140, 90);
    this.platform(X(2180), 110, 90);
    this.platform(X(2300), 140, 70);
    this.addPickup('ingredient', X(1945), 98);
    this.addPickup('coffee', X(2225), 98);
    this.addPickup('coupon', X(1805), 128);
    this.addPickup('coupon', X(2085), 128);

    // Carts: the Cart Swervers
    this.checkpoint(X(2405));
    this.wetFloor(X(2470));
    this.addNpc(new CartSwerver(this, X(2620), F, X(2500), X(2780)));
    this.addNpc(new CartSwerver(this, X(2900), F, X(2810), X(3060)));
    this.platform(X(2600), 140, 80);
    this.platform(X(2710), 90, 60);
    this.platform(X(2900), 140, 80);
    this.addPickup('ingredient', X(2740), 78);
    this.addPickup('coupon', X(2645), 128);
    this.addPickup('coupon', X(3000), F - 52);

    // registers + exit (the rotisserie chicken chase comes next)
    this.hangingSign(X(3112), 'YOU SAVED\n$0.40!');
    this.sign(X(3170), F - 100, 'REGISTERS', 12, CSS.ink);
    this.sign(X(3170), F - 74, '(one rotisserie chicken left.\nthe chase is coming)', 7, CSS.coral);
    this.exitDoor(X(3330));
  }

  // ---------- backdrop helpers ----------

  /** A parking lot: pale sky band, parked cars and light poles in the background. */
  private lotBackdrop(x1: number, x2: number): void {
    const F = this.floorY;
    this.add.rectangle((x1 + x2) / 2, F - 60, x2 - x1, 120, 0xdfe3ea).setDepth(0);
    for (let x = x1 + 80; x < x2 - 40; x += 210) {
      this.add.rectangle(x, F - 12, 70, 22, 0x9aa3b5).setDepth(0).setAlpha(0.6);
      this.add.rectangle(x, F - 28, 44, 14, 0x9aa3b5).setDepth(0).setAlpha(0.6);
      this.add.rectangle(x + 100, F - 70, 3, 140, 0x8c93a3).setDepth(0).setAlpha(0.6);
    }
  }

  /** Grocery shelving in the background, in this aisle's product color. */
  private shelves(x1: number, x2: number, color: number): void {
    const F = this.floorY;
    for (let x = x1; x < x2 - 60; x += 130) {
      this.add.rectangle(x + 55, F - 50, 110, 100, color).setDepth(0).setAlpha(0.3);
      for (let y = F - 95; y < F; y += 25) this.add.rectangle(x + 55, y, 110, 2, PALETTE.shelfDark).setDepth(0).setAlpha(0.3);
    }
  }
}
