import Phaser from 'phaser';
import { BaseLevel } from './BaseLevel';
import { AppShopper, CartSwerver, Npc, NpcGroup } from '../entities/Npc';
import { CSS, PALETTE } from '../config/palette';

/** Stole Paycheck green. */
const SP_GREEN = 0x2f7d4a;
const SP_GREEN_CSS = '#2F7D4A';

/**
 * Level 1: Bulk Run. Grocery shopping at Stole Paycheck, then across the lot to Costmore.
 *
 *   1. Stole Paycheck lot (0–900): the spot stealer (excuse me / yell tutorial), potholes (jump tutorial)
 *   2. Stole Paycheck (900–6260): produce, four aisles with end caps, the butcher counter round,
 *      self-checkout (the Red Hat Lady mini-boss lands here next)
 *   3. Costmore lot (6260–10060): the car-at-the-camera intro, two long parked rows (backers at the
 *      ends, a space holder in the middle), aisles with one car at a time, potholes, the gas station
 *   4. Costmore (10060–12900): the original greybox, shifted right (reworked next)
 *   5. The rotisserie chicken chase comes in a later build.
 *
 * Every section has a checkpoint at its start and midpoint.
 * Platform reach: the jump apex is ~76 px, so from the floor (y 200) Heavy T can land on y 140.
 * Higher shelves (y 110 and up) must be chained from a y 140 shelf.
 */
export class Level1Scene extends BaseLevel {
  readonly levelName = 'Level 1: Bulk Run';
  readonly worldWidth = 12900;

  constructor() {
    super('Level1');
  }

  protected buildLevel(): void {
    this.buildStolePaycheckLot();
    this.buildStolePaycheck();
    this.buildCostmoreLot();
    this.buildCostmore(9500);
  }

  // ---------- 1. Stole Paycheck parking lot (0–900) ----------
  private buildStolePaycheckLot(): void {
    const F = this.floorY;
    this.lotBackdrop(0, 900);
    this.sign(120, F - 74, 'STOLE PAYCHECK PARKING\n(compact cars only. so, none)', 8, CSS.ink);

    this.ground(0, 620, 0x5d6168);
    this.pothole(620);
    this.ground(650, 760, 0x5d6168);
    this.pothole(760);
    this.ground(790, 900, 0x5d6168);
    for (let x = 30; x < 880; x += 60) if (x < 610 || x > 800) this.add.rectangle(x, F + 8, 24, 2, 0xf2c230).setDepth(3);

    // a car pulls into a spot ahead (background), the driver gets out and comes at you: the excuse me / yell tutorial
    this.spotStealer(60, 300, () =>
      this.showTutorial('excuse', {
        title: "\"Hey, that's MY spot!\"",
        tips: [
          ['Tap C', 'Excuse me. Free, but slow. Up to 2 people close to you step aside.'],
          ['Hold C', 'Yell. Costs 10 Cool, but everyone nearby moves, whole groups at once.'],
        ],
      }),
    );
    // the first pothole: the jump tutorial
    this.tutorialAt(560, 'jump', {
      title: 'Potholes',
      tips: [
        ['↑ / Space', 'Jump. Hold it longer to jump higher.'],
        ['Fall in', 'Costs 10 Cool. You climb back out a few steps back.'],
      ],
    });

    this.addPickup('coupon', 420, F - 14);
    this.addPickup('coupon', 635, F - 56); // over the potholes
    this.addPickup('coupon', 775, F - 56);

    // the store front
    this.add.rectangle(875, F - 90, 50, 180, SP_GREEN).setDepth(0);
    this.sign(875, F - 150, 'STOLE\nPAYCHECK', 11, CSS.paper, SP_GREEN_CSS);
    this.sign(875, F - 112, 'organic-ish', 8, CSS.paper);
  }

  // ---------- 2. Stole Paycheck (900–6260) ----------
  private buildStolePaycheck(): void {
    const F = this.floorY;
    this.add.rectangle(3580, F - 80, 5360, 160, 0xeef0e6).setDepth(0);
    this.ground(900, 6260, 0xa59f8f);

    // produce (the tutorial area): stockers (backs to you) whose fruit rolls at you. Jump it.
    this.checkpoint(950);
    for (let x = 1000; x < 1960; x += 70) this.add.rectangle(x, F - 120, 60, 10, SP_GREEN).setDepth(0).setAlpha(0.8);
    this.sign(1450, F - 128, 'PRODUCE', 12, SP_GREEN_CSS);
    this.produceStocker(1160);
    this.shopper(1300, 1250, 1360, 16);
    this.produceStocker(1480);
    this.platform(1540, 140, 50);
    this.addPickup('coffee', 1565, 128);
    this.shopper(1640, 1600, 1700, 22, 'family');
    this.shopper(1665, 1620, 1720, 22, 'npc-kid');
    this.produceStocker(1820);
    this.addPickup('coupon', 1240, F - 14);
    this.addPickup('coupon', 1745, F - 52);

    // aisle 1: browsers, a Shamazon shopper, a stocker up a ladder, a puddle
    this.checkpoint(2010);
    this.shelves(2040, 2880, 0x7b8fbf);
    this.sign(2300, F - 112, 'AISLE 1: CEREAL · 40 KINDS OF THE SAME ONE', 8, CSS.ink);
    this.shopper(2140, 2090, 2220, 16);
    this.platform(2250, 140, 80);
    this.addPickup('coupon', 2290, 128);
    this.ladderStocker(2380);
    this.wetFloor(2480);
    this.addNpc(new AppShopper(this, 2620, F, 2540, 2760));
    this.platform(2580, 110, 70);
    this.platform(2680, 140, 70);
    this.addPickup('ingredient', 2615, 98);
    this.shopper(2800, 2770, 2850, 14, 'family');
    this.endCap(2905, 'MOUNTAIN DOO\n24-PACKS', 'pyramid', 'for the kids. good luck.');

    // aisle 2: the cart baby, another ladder, browsers
    this.checkpoint(2990);
    this.shelves(3010, 3860, 0xbf9a6b);
    this.sign(3300, F - 112, 'AISLE 2: BAKING · PASTA · ONE (1) PACKET OF YEAST', 8, CSS.ink);
    this.shopper(3120, 3070, 3190, 18);
    this.cartBaby(3300);
    this.platform(3380, 140, 70);
    this.addPickup('coupon', 3415, 128);
    this.ladderStocker(3520);
    this.shopper(3640, 3600, 3700, 16, 'npc-kid');
    this.shopper(3660, 3610, 3720, 16);
    this.platform(3740, 140, 60);
    this.addPickup('ingredient', 3770, 128);
    this.endCap(3885, "HER-rero SASHAY'S\nshantay, you pay", 'cutout', 'chocolates, fierce');

    // the butcher counter: the screen locks, the crowd steps out, the butcher throws three cuts over them
    this.checkpoint(3960);
    this.counterRound(3990, {
      title: 'BUTCHER COUNTER',
      worker: 'butcher',
      items: [
        { kind: 'meat', key: 'meat-rib', call: 'PRIME RIB!' },
        { kind: 'meat', key: 'meat-turkey', call: 'TURKEY!' },
        { kind: 'meat', key: 'meat-fish', call: 'FISH!' },
      ],
    });

    // aisle 3 (longer, more chaos): a low ladder to duckwalk under, two Shamazon shoppers, puddles
    this.checkpoint(4420);
    this.shelves(4440, 5280, 0x8fbf9a);
    this.sign(4700, F - 112, 'AISLE 3: SNACKS FOR THE CAR RIDE HOME', 8, CSS.ink);
    this.ladderStocker(4540, true);
    this.addNpc(new AppShopper(this, 4700, F, 4620, 4820));
    this.wetFloor(4870);
    this.cartBaby(4990);
    this.addNpc(new AppShopper(this, 5150, F, 5060, 5240));
    this.platform(4660, 140, 70);
    this.addPickup('coupon', 4695, 128);
    this.addPickup('coffee', 5100, F - 52);
    this.endCap(5305, '3 FOR $10\n1 FOR $4', 'stack', 'do the math. we did not.');

    // aisle 4: everything at once
    this.checkpoint(5390);
    this.shelves(5410, 6000, 0xbf8fb5);
    this.sign(5650, F - 112, 'AISLE 4: HOLIDAY · ALSO HALLOWEEN, STILL', 8, CSS.ink);
    this.ladderStocker(5500);
    this.shopper(5600, 5560, 5660, 20, 'family');
    this.shopper(5620, 5570, 5680, 20, 'npc-kid');
    this.wetFloor(5720);
    this.ladderStocker(5830, true);
    this.addNpc(new AppShopper(this, 5930, F, 5880, 5990));
    this.platform(5560, 140, 60);
    this.addPickup('ingredient', 5590, 128);
    this.addPickup('coupon', 5770, F - 52);

    // self-checkout: the Red Hat Lady mini-boss goes here (next pass). A cutscene before it = a checkpoint.
    this.checkpoint(6030);
    this.sign(6150, F - 112, 'SELF-CHECKOUT', 12, CSS.coral);
    this.sign(6150, F - 90, '(the lady in the red hat is coming)', 7, CSS.ink);
    for (const x of [6090, 6150, 6210]) this.add.image(x, F, 'kiosk').setOrigin(0.5, 1).setDepth(2);
    this.add.rectangle(6252, F - 30, 16, 60, SP_GREEN).setDepth(1);
  }

  // ---------- 3. Costmore parking lot (6260–10060) ----------
  private buildCostmoreLot(): void {
    const F = this.floorY;
    const L = 6260;
    const E = 10060;
    this.lotBackdrop(L, E);
    // ground, with potholes, each with room around it
    const holes = [L + 330, L + 1770, L + 3150];
    let gx = L;
    for (const h of holes) {
      this.ground(gx, h, 0x5d6168);
      this.pothole(h);
      gx = h + 30;
    }
    this.ground(gx, E, 0x5d6168);

    // walking out of Stole Paycheck: a car races straight at you (cutscene), then a checkpoint
    this.lotIntro(L + 40);
    this.checkpoint(L + 200);

    // row A: 14 spots. Backers at the start and two at the end, one space holder in the middle.
    const rowA = L + 460;
    this.sign(rowA + 120, F - 96, 'COSTMORE PARKING · ROW A', 8, CSS.ink);
    this.parkedRow(rowA, ['backer', 'car', 'car', 'car', 'car', 'car', 'car', 'dibs', 'car', 'car', 'car', 'car', 'backer', 'backer']);
    this.addPickup('coupon', rowA + 64 * 4, F - 14);
    this.addPickup('coupon', rowA + 64 * 10, F - 14);

    // the aisle between rows: one car at a time comes down it, turns into your lane
    this.trafficLane(L + 1400, L + 1640);

    // row B
    this.checkpoint(L + 1700);
    const rowB = L + 1900;
    this.sign(rowB + 120, F - 96, 'ROW B · (B is for "bring snacks")', 8, CSS.ink);
    this.parkedRow(rowB, ['backer', 'car', 'car', 'car', 'car', 'car', 'dibs', 'car', 'car', 'car', 'car', 'car', 'backer', 'backer']);
    this.addPickup('coffee', rowB + 64 * 3, F - 60);
    this.addPickup('coupon', rowB + 64 * 9, F - 14);

    this.trafficLane(L + 2840, L + 3080);

    // the gas station: the line, the absurd price, one car at a time pulling in across your path
    const gas = L + 3260;
    this.sign(gas + 160, F - 150, 'COSTMORE GAS', 12, CSS.coral);
    this.sign(gas + 160, F - 122, '$8.99 · members $8.98 · save 1¢ a gallon!', 8, CSS.ink, '#F2F0EAdd');
    for (let x = gas; x < gas + 440; x += 64) this.add.image(x, F - 40, 'car').setOrigin(0.5, 1).setDepth(0.2).setAlpha(0.45).setScale(0.7);
    this.sign(gas + 40, F - 66, 'line starts here →\n(it does not)', 7, CSS.ink);
    this.gasPumps(gas, [gas + 180, gas + 360]);
    this.addPickup('coupon', L + 3165, F - 56);

    // the Costmore front door
    this.add.rectangle(E - 20, F - 90, 40, 180, PALETTE.blue).setDepth(0);
  }

  /** A shopper with a random look: different shirts, sizes, speeds. */
  private shopper(x: number, minX: number, maxX: number, speed: number, texture = 'npc'): Npc {
    const tints = [0xffffff, 0xf2c8c8, 0xc8d8f2, 0xd8f2c8, 0xf2e2b8, 0xe0c8f2];
    const npc = this.addNpc(new Npc(this, x, this.floorY, { texture, minX, maxX, speed }));
    npc.setTint(Phaser.Utils.Array.GetRandom(tints));
    return npc;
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
    this.addPickup('coupon', X(2740), 78);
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
