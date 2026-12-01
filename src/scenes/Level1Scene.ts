import Phaser from 'phaser';
import { BaseLevel } from './BaseLevel';
import { AppShopper, Npc, NpcGroup } from '../entities/Npc';
import { CSS, PALETTE } from '../config/palette';
import { PLAYER } from '../config/tuning';

/** Stole Paycheck green. */
const SP_GREEN = 0x2f7d4a;
const SP_GREEN_CSS = '#2F7D4A';

/**
 * Level 1: Grocery Shopping. Stole Paycheck, Stole Paycheck, then across the lot to Costmore.
 *
 *   1. Stole Paycheck lot (0–900): the spot stealer (excuse me / yell tutorial), potholes (jump tutorial)
 *   2. Stole Paycheck (900–6520): produce, four aisles with end caps, the bag lesson, the butcher
 *      counter round, self-checkout (the Lady in the Big Sunglasses, mini-boss)
 *   3. Costmore lot (6520–10460): the car-at-the-camera intro, two long parked rows (backers at the
 *      ends, a space holder in the middle), aisles with one car at a time, potholes, the gas station
 *   4. Costmore (10460–17310): the membership checker (duckwalk tutorial), the TV wall and the Wide
 *      Family, aisles, sample round, aisles with bad-sample servers, freezer aisle, crowd train and the
 *      produce cooler, freezer aisle, crowd train and the dairy cooler, last sample round
 *   5. The rotisserie chicken chase (C+6760 → C+11400): auto-scroller, the crowd is the edge; then
 *      the registers, the receipt check, the hot dog, the door
 *
 * Every section has a checkpoint at its start and midpoint.
 * Platform reach: the jump apex is ~76 px, so from the floor (y 200) Heavy T can land on y 140.
 * Higher shelves (y 110 and up) must be chained from a y 140 shelf.
 */
export class Level1Scene extends BaseLevel {
  readonly levelName = 'Level 1: Grocery Shopping';
  readonly worldWidth = 22340;

  constructor() {
    super('Level1');
  }

  // staff wear Costmore navy from the Costmore lot on
  protected costmoreFrom = 6520;

  protected buildLevel(): void {
    // the parking lots: no store staff out here, and cars stay in the lot
    this.outdoor(0, 900);
    this.outdoor(6520, 10460);
    this.buildStolePaycheckLot();
    this.buildStolePaycheck();
    this.buildCostmoreLot();
    this.buildCostmore(10460);
  }

  // ---------- 1. Stole Paycheck parking lot (0–900) ----------
  private buildStolePaycheckLot(): void {
    const F = this.floorY;
    // the layered lot (Logan Square, Milwaukee & Fullerton): sky, skyline, the L, the block, the
    // asphalt, the row of parked cars tail-out, then you. Falls back to the greybox if the art is missing.
    const painted = this.layeredLot(0, 900);
    if (!painted) this.lotBackdrop(0, 900);
    const pole = this.fixture('fx-sp-polesign', 815, { y: F - 4 });
    if (pole) {
      this.sign(815, F - 96, 'STOLE\nPAYCHECK', 7, CSS.paper).setDepth(0.6);
      this.sign(815, F - 72, 'organic-ish', 6, '#e8d9a8').setDepth(0.6);
    }
    this.sign(120, F - 74, 'STOLE PAYCHECK PARKING\n(compact cars only. so, none)', 8, CSS.ink, CSS.paper);

    this.ground(0, 620, 0x5d6168);
    this.pothole(620);
    this.ground(658, 760, 0x5d6168);
    this.pothole(760);
    this.ground(798, 900, 0x5d6168);
    if (!painted) for (let x = 30; x < 880; x += 60) if (x < 610 || x > 800) this.add.rectangle(x, F + 8, 24, 2, 0xf2c230).setDepth(3);

    // a car pulls into a spot ahead (background), the driver gets out and comes at you: the excuse me / yell tutorial
    this.spotStealer(120, 350, () =>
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

    // the greybox store front, if the art is missing
    if (!painted) {
      this.add.rectangle(875, F - 90, 50, 180, SP_GREEN).setDepth(0);
      this.sign(875, F - 150, 'STOLE\nPAYCHECK', 11, CSS.paper, SP_GREEN_CSS);
    }
  }

  // ---------- 2. Stole Paycheck (900–6520) ----------
  private buildStolePaycheck(): void {
    const F = this.floorY;
    this.add.rectangle(3710, F - 80, 5620, 160, 0xeef0e6).setDepth(0);
    // the layered store interior, produce then the bakery (through to the start of aisle 1)
    const hall = this.layeredStore(900, 2052, 1700);
    if (hall) {
      // the seam between the lot and the store: a brick column (the entrance doors come later)
      this.add.image(900, 0, 'col-sp-brick').setOrigin(0.5, 0).setDepth(0.6);
      // the back row (scenery, set back and a little darker): bins, barrels and scales in produce,
      // bread baskets in the bakery
      for (const [x, n, k] of [[1000, 3, 'fruit'], [1250, 4, 'veg'], [1540, 3, 'fruit']] as [number, number, string][])
        this.display(k, x, n, { back: true, start: x % 5 });
      for (const [x, key, sc] of [[1190, 'back-scale', 1], [1470, 'fx-sp-barrels2', 0.5], [1660, 'back-scale', 1], [1430, 'back-scale', 1]] as [number, string, number][])
        this.backProp(key, x, sc);
      for (const x of [1770, 1890, 2010]) this.backProp(x % 2 ? 'back-bread-1' : 'back-bread-0', x);
      this.backProp('fx-sp-barrels1', 1830, 0.5);
      // the hanging layer: pendant lamps, ferns and the section signs, on their own speed
      this.hangingLayer(900, 2052, [{ key: 'sign-produce', x: 1300 }, { key: 'sign-bakery', x: 1880 }]);
      // out front: displays you can climb, barrels you can hop on
      this.display('veg', 1010, 2);
      this.display('veg', 1515, 2, { start: 2 });
      this.display('fruit', 1712, 2, { start: 3 });
      for (const [x, k] of [[1235, 'fx-sp-barrels1'], [1395, 'fx-sp-barrels2'], [1900, 'fx-sp-barrels1']] as [number, string][]) {
        this.fixture(k, x, { y: F + 2 })?.setScale(0.5);
        this.ledge(x - 22, F - 30, 44);
      }
    }
    this.ground(900, 2052, 0xa59f8f);
    this.ground(2052, 6520, 0xa59f8f);

    // produce (the tutorial area): stockers (backs to you) whose fruit rolls at you. Jump it.
    this.checkpoint(950);
    if (!hall) for (let x = 1000; x < 1960; x += 70) this.add.rectangle(x, F - 120, 60, 10, SP_GREEN).setDepth(0).setAlpha(0.8);
    if (!hall) this.sign(1450, F - 128, 'PRODUCE', 12, SP_GREEN_CSS);
    this.produceStocker(1160);
    this.shopper(1300, 1250, 1360, 16);
    this.produceStocker(1480);
    if (!hall) this.platform(1540, 140, 50);
    this.addPickup('coffee', 1555, 128); // over the greens display
    this.addPickup('coupon', 1050, F - 76); // over the first display
    this.shopper(1640, 1600, 1700, 22, 'family');
    this.shopper(1665, 1620, 1720, 22, 'npc-kid');
    this.produceStocker(1820);
    this.addPickup('coupon', 1235, F - 46); // on a barrel
    this.addPickup('coupon', 1745, F - 52);

    // a mystery box at the end of produce: land on it
    this.mysteryBox(1960);

    // aisle 1: browsers, a Shamazon shopper, a stocker up a ladder, a puddle
    this.checkpoint(2010);
    this.shelves(2040, 2880, 0x7b8fbf);
    this.sign(2300, F - 112, 'AISLE 1: CEREAL · 40 KINDS OF THE SAME ONE', 8, CSS.ink);
    this.shopper(2140, 2090, 2220, 16);
    this.platform(2250, 140, 80);
    this.addPickup('coupon', 2290, 128);
    this.ladderStocker(2380);
    // the bag lesson: a Shamazon shopper you can't talk past, shelves on both sides to hide on
    this.bagLesson(2530);
    this.addPickup('ingredient', 2580, 128);
    this.endCap(2960, 'MOUNTAIN DOO\n24-PACKS', 'pyramid', 'for the kids. good luck.');

    // aisle 2: the cart baby, another ladder, browsers
    this.checkpoint(2990);
    this.shelves(3010, 3860, 0xbf9a6b);
    this.sign(3300, F - 112, 'AISLE 2: BAKING · PASTA · ONE (1) PACKET OF YEAST', 8, CSS.ink);
    this.shopper(3120, 3070, 3190, 18);
    this.cartBaby(3300);
    this.platform(3380, 140, 70);
    this.addPickup('coupon', 3415, 128);
    this.wetFloor(3440);
    this.ladderStocker(3540);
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
    this.mysteryBox(5450);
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

    // self-checkout: the Lady in the Big Sunglasses (mini-boss). Checkpoint right before her cutscene.
    this.checkpoint(6040);
    this.selfCheckout(6070, ['kale', 'oat milk', 'one (1) yeast', 'sourdough', 'sriracha', 'eggs', 'scallions', 'ramen noodles']);
    this.add.rectangle(6512, F - 30, 16, 60, SP_GREEN).setDepth(1);
  }

  // ---------- 3. Costmore parking lot (6520–10460) ----------
  private buildCostmoreLot(): void {
    const F = this.floorY;
    const L = 6520;
    const E = 10460;
    this.lotBackdrop(L, E);
    // ground, with potholes, each with room around it
    const holes = [L + 380, L + 1770, L + 3150];
    let gx = L;
    for (const h of holes) {
      this.ground(gx, h, 0x5d6168);
      this.pothole(h);
      gx = h + PLAYER.potholeWidth;
    }
    this.ground(gx, E, 0x5d6168);

    // walking out of Stole Paycheck: a car races straight at you (cutscene), then a checkpoint
    this.lotIntro(L + 150);
    this.checkpoint(L + 290);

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

    // the gas station: walk past a row of cars filling up, noses toward you. Some pull away from
    // the pumps (turn signal first) and drive off along your path.
    const gas = L + 3260;
    this.sign(gas + 220, F - 150, 'COSTMORE GAS', 12, CSS.coral);
    this.sign(gas + 220, F - 122, '$8.99 · members $8.98 · save 1¢ a gallon!', 8, CSS.ink, '#F2F0EAdd');
    this.gasPumps(gas, ['leaver', 'car', 'car', 'leaver', 'car', 'empty', 'car', 'leaver']);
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

  // ---------- 4. Costmore (10460–17310) ----------
  private buildCostmore(C: number): void {
    const F = this.floorY;
    const end = this.worldWidth; // Costmore runs to the end of the level (the chicken chase is inside)
    this.add.rectangle((C + end) / 2, F - 80, end - C, 160, 0xe9e5da).setDepth(0);
    this.ground(C, end);
    this.checkpoint(C + 30);

    // the door: the membership checker. Duckwalk past (tutorial).
    this.membershipChecker(C + 220);

    // the TV wall: TVs the size of your apartment, and the Wide Family's entrance
    for (let x = C + 420; x < C + 1120; x += 140) {
      this.add.rectangle(x, F - 104, 124, 76, PALETTE.ink).setDepth(0.2);
      this.add.rectangle(x, F - 104, 116, 68, Phaser.Utils.Array.GetRandom([0x3a7ca5, 0x6fb86f, 0xec5840, 0xa78bc9])).setDepth(0.21).setAlpha(0.85);
    }
    this.sign(C + 760, F - 150, 'TVs THE SIZE OF YOUR APARTMENT', 10, CSS.coral);
    this.castIntro(C + 460, 'The Wide Family', 'Here for one thing. Leaving with a kayak.');
    // two families by the TVs
    this.addGroup((onCreate) => new NpcGroup(this, C + 600, F, C + 520, C + 800, onCreate));
    this.addGroup((onCreate) => new NpcGroup(this, C + 940, F, C + 860, C + 1100, onCreate, 2));
    this.platform(C + 600, 140, 60);
    this.platform(C + 900, 140, 60);
    this.addPickup('coupon', C + 630, 128);

    // aisle 12 and aisle 13
    this.checkpoint(C + 1140);
    this.shelves(C + 1160, C + 1600, 0x7b8fbf);
    this.sign(C + 1380, F - 112, 'AISLE 12: SNACKS (x 48)', 8, CSS.ink);
    this.addNpc(new AppShopper(this, C + 1300, F, C + 1220, C + 1420));
    this.binTosser(C + 1520);
    this.platform(C + 1260, 140, 70);
    this.addPickup('ingredient', C + 1295, 128);
    this.endCap(C + 1640, 'KIRKVILLE SIGNATURE\nEVERYTHING · 9 LB', 'stack', 'one of each, please');
    this.shelves(C + 1700, C + 2140, 0xbf9a6b);
    this.sign(C + 1920, F - 112, 'AISLE 13: KAYAKS, TIRES, 9 LB HAZELNUT SPREAD', 8, CSS.ink);
    // the retired couple and their tower of a cart: they swerve into your lane when she points
    this.retiredCouple(C + 1880);
    this.shopper(C + 2060, C + 2020, C + 2120, 16, 'family');
    this.platform(C + 1780, 140, 60);
    this.addPickup('coupon', C + 1810, 128);

    // sample round 1: same as the butcher counter, but samples
    this.checkpoint(C + 2170);
    this.counterRound(C + 2200, {
      title: 'FREE SAMPLES',
      worker: 'sampler1',
      tint: 0xec5840,
      items: [
        { kind: 'goodSample', key: 'sample', call: 'CHEESECAKE BITES!' },
        { kind: 'goodSample', key: 'sample', call: 'DUMPLINGS!' },
        { kind: 'goodSample', key: 'sample', call: 'PIZZA SQUARES!' },
      ],
    });

    // aisles 14 and 15: bad-sample servers throwing, shoppers, a group
    this.checkpoint(C + 2620);
    this.shelves(C + 2640, C + 3100, 0x8fbf9a);
    this.sign(C + 2860, F - 112, 'AISLE 14: PAPER TOWELS (A YEAR OF THEM)', 8, CSS.ink);
    this.badSampleServer(C + 2760, undefined, 'sampler2');
    this.addGroup((onCreate) => new NpcGroup(this, C + 2900, F, C + 2840, C + 3090, onCreate, 2));
    this.addPickup('coffee', C + 3020, F - 56);
    this.endCap(C + 3140, 'ROTISSERIE CHICKEN\nTHIS WAY →', 'stack', 'it is always this way');
    this.shelves(C + 3200, C + 3660, 0xbf8fb5);
    this.sign(C + 3420, F - 112, 'AISLE 15: SNACK BARS FOR A SMALL ARMY', 8, CSS.ink);
    this.badSampleServer(C + 3300, 'kale shots!\n(why)', 'sampler1');
    this.addGroup((onCreate) => new NpcGroup(this, C + 3460, F, C + 3380, C + 3640, onCreate));
    this.platform(C + 3420, 140, 70);
    this.addPickup('ingredient', C + 3455, 128);

    // freezer aisle 1
    this.mysteryBox(C + 3620);
    this.checkpoint(C + 3690);
    this.freezerAisle(C + 3720, C + 4300, 2);
    this.addPickup('coupon', C + 4000, F - 14);

    // the roving crowd: duck into the produce cooler
    this.checkpoint(C + 4340);
    this.crowdTrain(C + 4360, C + 4960, C + 4620, 'PRODUCE');

    // freezer aisle 2
    this.checkpoint(C + 4990);
    this.freezerAisle(C + 5020, C + 5600, 2);
    this.addPickup('coupon', C + 5300, F - 14);

    // another crowd: duck into the dairy cooler
    this.checkpoint(C + 5640);
    this.crowdTrain(C + 5660, C + 6260, C + 5920, 'DAIRY');

    // the last sample round, right before the chicken
    this.checkpoint(C + 6290);
    this.counterRound(C + 6310, {
      title: 'FREE SAMPLES · LAST CALL',
      worker: 'sampler2',
      tint: 0xec5840,
      items: [
        { kind: 'goodSample', key: 'sample', call: 'MINI QUICHE!' },
        { kind: 'goodSample', key: 'sample', call: 'MEATBALLS!' },
        { kind: 'goodSample', key: 'sample', call: 'TRUFFLE CHIPS!' },
      ],
    });

    // ---------- 5. the rotisserie chicken chase ----------
    this.buildChickenChase(C + 6760);
  }

  // ---------- 5. The rotisserie chicken chase (C+6760 → registers) ----------
  /**
   * An auto-scroller: the crowd is the left edge of the screen. Obstacles to hop, shoppers in the
   * way, chasers from behind (and later from ahead) who want your chicken. One checkpoint, at the
   * warmer: the whole run is the checkpoint.
   */
  private buildChickenChase(W: number): void {
    const F = this.floorY;
    const R = W + 140; // the course starts here
    const end = R + 4500; // the registers
    this.add.rectangle((W + end) / 2 + 200, F - 80, end - W + 600, 160, 0xf3eee4).setDepth(0);
    this.shelves(W - 60, end + 40, 0xbf9a6b);
    this.sign(W + 60, F - 130, 'DELI · BAKERY · CHICKEN · RUN', 9, CSS.coral);
    this.checkpoint(W + 40);
    this.chickenChase(W, end);

    const pallet = 0xb98b52;
    const cart = 0x9aa3b5;
    const chest = 0xbfe3f2;
    const stack = 0xd9a45b;
    // warm-up: low stuff, room to learn the scroll
    this.block(R + 120, 34, 20, pallet);
    this.block(R + 300, 26, 22, cart, 'CART');
    this.block(R + 470, 70, 28, chest, 'FREEZER');
    this.addPickup('coupon', R + 470, F - 44);
    // the first thing to knock over: a mop bucket right in your path
    this.chaseProp(R + 580, 'mop-bucket');
    this.block(R + 660, 34, 44, stack);
    this.platform(R + 740, 140, 60);
    this.addPickup('coffee', R + 770, 128);
    // steps
    this.block(R + 900, 34, 20, pallet);
    this.block(R + 950, 34, 38, pallet);
    this.shopper(R + 1150, R + 1100, R + 1220, 14);
    this.chaseProp(R + 1260, 'flowers');
    this.block(R + 1340, 26, 22, cart, 'CART');
    this.block(R + 1380, 26, 22, cart);
    this.block(R + 1560, 34, 52, stack, 'PAPER TOWELS · 48 ROLLS');
    // halfway: a mystery box. The pill runs ahead of you; it's in the direction you're going anyway
    this.chaseProp(R + 1700, 'mop-bucket');
    this.mysteryBox(R + 1800);
    this.block(R + 2020, 90, 30, chest, 'FREEZER');
    this.addPickup('coupon', R + 2020, F - 46);
    // a staircase of pallets
    this.block(R + 2240, 34, 20, pallet);
    this.block(R + 2290, 34, 38, pallet);
    this.block(R + 2340, 34, 56, pallet);
    this.chaseProp(R + 2430, 'flowers');
    this.block(R + 2520, 26, 22, cart, 'CART');
    this.block(R + 2680, 34, 44, stack);
    this.block(R + 2770, 34, 44, stack);
    this.shopper(R + 2950, R + 2900, R + 3010, 16, 'family');
    this.chaseProp(R + 3060, 'mop-bucket');
    this.block(R + 3150, 34, 24, pallet);
    this.block(R + 3300, 26, 22, cart, 'CART');
    this.block(R + 3460, 80, 28, chest, 'FREEZER');
    this.addPickup('coupon', R + 3460, F - 44);
    // the home stretch: the crowd is at full speed now
    this.block(R + 3640, 26, 22, cart, 'CART');
    this.chaseProp(R + 3740, 'flowers');
    this.block(R + 3860, 34, 44, stack);
    this.block(R + 4010, 34, 20, pallet);
    this.block(R + 4060, 34, 38, pallet);
    this.block(R + 4260, 26, 22, cart, 'CART');
    this.block(R + 4380, 70, 28, chest, 'REALLY THE LAST FREEZER');

    // the registers, the receipt check, the hot dog, the door
    for (let x = end + 20; x < end + 160; x += 46) this.add.image(x, F, 'kiosk').setOrigin(0.5, 1).setDepth(1).setAlpha(0.7);
    this.receiptCheck(end + 240);
    this.station(end + 340, 'HOT DOG + SODA\n$1.50 since forever');
    this.addPickup('hotDog', end + 340, F - 48);
    this.exitDoor(end + 440);
  }

  // ---------- backdrop helpers ----------

  /** A back-row prop (scale, barrels, bread baskets): set back against the cases, darker, drifting slower. */
  private backProp(key: string, x: number, scale = 1): void {
    if (!this.textures.exists(key)) return;
    const f = 0.92;
    this.add.image(this.layerX(x, f), this.worldHeight - 34, key).setOrigin(0.5, 1).setScale(scale)
      .setScrollFactor(f, 1).setDepth(0.04).setTint(0xc9b8a6);
  }

  /**
   * The hanging layer (0.85): copper pendant lamps with warm light pools under them, macrame ferns in
   * between, and the big section signs on chains. Moving at its own speed breaks up the wall behind.
   */
  private hangingLayer(x1: number, x2: number, signs: { key: string; x: number }[]): void {
    if (!this.textures.exists('hang-lamp')) return;
    const f = 0.85, TOP = 30;
    const mask = this.make.graphics({}, false).fillRect(x1, 0, x2 - x1, this.worldHeight).createGeometryMask();
    const signAt = signs.map((sg) => sg.x);
    let i = 0;
    for (let x = x1 + 30; x < x2 + 60; x += 58, i++) {
      if (signAt.some((sx) => Math.abs(sx - x) < 70)) continue; // room for the signs
      const L = this.layerX(x, f);
      if (i % 3 === 2 && this.textures.exists('hang-fern-0')) {
        const fern = this.add.image(L, TOP, i % 2 ? 'hang-fern-1' : 'hang-fern-0').setOrigin(0.5, 0).setScrollFactor(f, 1).setDepth(0.046).setMask(mask);
        this.tweens.add({ targets: fern, angle: { from: -1.5, to: 1.5 }, duration: 2600 + (i % 4) * 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        fern.setOrigin(0.5, 0);
        continue;
      }
      const drop = 14 + (i % 2) * 8; // staggered heights
      this.add.image(L, TOP - 64 + 58 + drop, 'hang-glow').setOrigin(0.5, 0).setScrollFactor(f, 1).setDepth(0.045).setBlendMode(Phaser.BlendModes.ADD).setMask(mask);
      this.add.image(L, TOP - 50 + drop, 'hang-lamp').setOrigin(0.5, 0).setScrollFactor(f, 1).setDepth(0.046).setMask(mask);
    }
    for (const sg of signs) {
      if (!this.textures.exists(sg.key)) continue;
      this.add.image(this.layerX(sg.x, f), TOP - 6, sg.key).setOrigin(0.5, 0).setScrollFactor(f, 1).setDepth(0.047).setMask(mask);
    }
  }

  /**
   * The SP interior in layers (world x1–x2; the bakery from `bakeryX`): a flat brick wall under a wood
   * ceiling (seamless, 0.55), the wall coolers or bakery racks and cases standing against it (0.7),
   * and the floor band. The back row, the front row, the characters and the lights go on top.
   */
  private layeredStore(x1: number, x2: number, bakeryX: number): boolean {
    if (!['bg-sp-brick', 'cool-greens-0', 'bake-rack-0'].every((k) => this.textures.exists(k))) return false;
    const VW = this.cameras.main.width / this.cameras.main.zoom;
    const mask = this.make.graphics({}, false).fillRect(x1, 0, x2 - x1, this.worldHeight).createGeometryMask();
    const WALL_F = 0.55, CASE_F = 0.7, BASE = 176;
    this.add.tileSprite(this.layerStart(x1, WALL_F) - VW, 0, (x2 - x1) * WALL_F + VW * 3, this.worldHeight, 'bg-sp-brick')
      .setOrigin(0, 0).setScrollFactor(WALL_F, 1).setDepth(0.02).setMask(mask);
    this.add.tileSprite(x1, BASE, x2 - x1, this.worldHeight - BASE, 'floor-sp').setOrigin(0, 0).setDepth(0.03);
    // the cases, end to end with a sliver of brick between; produce coolers, then the bakery
    const produce = ['cool-greens-0', 'cool-fruit-0', 'cool-greens-1', 'cool-fruit-1'];
    const bakery = ['bake-rack-0', 'bake-case-0', 'bake-rack-1', 'bake-case-1'];
    const worldAt = (pos: number) => (pos - (VW / 2 + this.parallaxO) * (1 - CASE_F)) / CASE_F; // inverse of layerX
    let pos = this.layerStart(x1, CASE_F) - VW;
    const end = this.layerStart(x2, CASE_F) + VW;
    let pi = 0, bi = 0;
    while (pos < end) {
      const inBakery = worldAt(pos) >= bakeryX;
      const key = inBakery ? bakery[bi++ % bakery.length] : produce[pi++ % produce.length];
      const img = this.add.image(Math.round(pos), BASE, key).setOrigin(0, 1).setScrollFactor(CASE_F, 1).setDepth(0.035).setMask(mask);
      pos += img.width + 6;
    }
    this.markPlated(x1, x2);
    return true;
  }

  /**
   * The SP lot in layers, each scrolling at its own speed (world x1–x2, starting at the left edge):
   * sky 0.05, skyline 0.15, the L (and a train now and then) 0.32, the Milwaukee Ave block 0.45, then
   * the graded asphalt, stall lines whose far ends ride with the car row and near ends with you, and
   * the row of parked cars (tails out, one dibs chair) at 0.8.
   */
  private layeredLot(x1: number, x2: number): boolean {
    const keys = ['bg-sky', 'bg-skyline', 'bg-l-track', 'bg-neighborhood', 'car-0'];
    if (!keys.every((k) => this.textures.exists(k))) return false;
    const F = this.floorY;
    const NB_BASE = 168; // where the block meets the far edge of the lot
    const CAR_BASE = 186; // the parked cars' tires
    const mask = this.make.graphics({}, false).fillRect(x1, 0, x2 - x1, this.worldHeight).createGeometryMask();
    const strip = (key: string, f: number, y: number, depth: number) =>
      this.add.image(this.layerStart(x1, f), y, key).setOrigin(0, 0).setScrollFactor(f, 1).setDepth(depth).setMask(mask);
    strip('bg-sky', 0.05, 0, 0.01);
    strip('bg-skyline', 0.15, -64, 0.011);
    strip('bg-l-track', 0.32, NB_BASE - 182, 0.012);
    // the train: through every 20-30 s, alternating directions, the holiday lights blinking
    if (this.textures.exists('l-train-sheet')) {
      if (!this.anims.exists('l-train-blink')) this.anims.create({ key: 'l-train-blink', frames: this.anims.generateFrameNumbers('l-train-sheet', {}), frameRate: 3, repeat: -1 });
      const train = this.add.sprite(-400, 106 - 27 + NB_BASE - 182, 'l-train-sheet').setOrigin(0, 0).setScrollFactor(0.32, 1).setDepth(0.0125).setMask(mask).play('l-train-blink');
      let east = true;
      const run = () => {
        const span = 384 + (x2 - x1) * 0.32;
        const from = east ? -train.width : span;
        const to = east ? span : -train.width;
        const base = this.layerStart(x1, 0.32);
        train.setFlipX(!east).setX(base + from);
        this.tweens.add({ targets: train, x: base + to, duration: 9000, onComplete: () => { east = !east; this.time.delayedCall(Phaser.Math.Between(12000, 20000), run); } });
      };
      this.time.delayedCall(2500, run);
    }
    // the asphalt, graded lighter toward the back so it reads as ground running away from you
    const g = this.add.graphics().setDepth(0.013).setMask(mask);
    const top = NB_BASE - 2, bot = this.worldHeight;
    const c0 = [132, 120, 122], c1 = [70, 64, 72];
    for (let y = top; y < bot; y++) {
      const t = (y - top) / (bot - top);
      g.fillStyle(Phaser.Display.Color.GetColor(...(c0.map((v, k) => Math.round(v + (c1[k] - v) * t)) as [number, number, number])), 1).fillRect(x1, y, x2 - x1, 1);
    }
    g.fillStyle(0x968886, 1).fillRect(x1, top, x2 - x1, 1);
    strip('bg-neighborhood', 0.45, NB_BASE - 182, 0.014);
    // the car row: tails out, no open spots (except the one with a dibs chair in it)
    const ORDER = [0, 7, 4, 2, 9, 'dibs', 5, 1, 10, 3, 8, 6, 11, 0, 4, 7, 2, 9, 1] as const;
    const PITCH = 70;
    ORDER.forEach((c, i) => {
      const key = c === 'dibs' ? 'prop-dibs' : `car-${c}`;
      const cx = this.layerStart(x1, 0.8) + i * PITCH + PITCH / 2;
      this.add.ellipse(cx, CAR_BASE - 1, c === 'dibs' ? 20 : 60, 4, 0x140f18, 0.4).setScrollFactor(0.8, 1).setDepth(0.016).setMask(mask);
      this.add.image(cx, CAR_BASE, key).setOrigin(0.5, 1).setScrollFactor(0.8, 1).setDepth(0.017).setMask(mask);
    });
    // stall lines: far end with the cars (0.8), near end splayed out toward you; redrawn as you move
    const lines = this.add.graphics().setDepth(0.015);
    const VW = this.cameras.main.width / this.cameras.main.zoom;
    const row0 = this.layerStart(x1, 0.8);
    const draw = () => {
      const V = this.cameras.main.worldView.x;
      lines.clear().lineStyle(1, 0xd6cec0, 1);
      for (let i = -1; i <= ORDER.length; i++) {
        const xt = this.layerScreen(row0 + i * PITCH, 0.8);
        const xb = xt + (xt - VW / 2) * 0.35;
        if (Math.max(xt, xb) + V > x2 - 1 || Math.max(xt, xb) < -20 || Math.min(xt, xb) > VW + 20) continue;
        lines.lineBetween(V + xt, CAR_BASE - 6, V + xb, F - 2);
      }
    };
    draw();
    this.events.on(Phaser.Scenes.Events.UPDATE, draw);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, draw));
    this.markPlated(x1, x2);
    return true;
  }

  /**
   * The store entrance seen from inside: angled glass doors on the back wall, on the wall's layer (L is
   * its layer x). The two middle panels slide apart as you come near, like a real grocery store's.
   */
  protected entranceDoors(L: number, f: number): void { // (parked until the entrance pass)
    if (!this.textures.exists('door-sp-base')) return;
    const y = -6; // its floor line on the wall's horizon
    // inside the store only (the lot is left of 900)
    const mask = this.make.graphics({}, false).fillRect(900, 0, 400, this.worldHeight).createGeometryMask();
    const add = (k: string, d: number) => this.add.image(L, y, k).setOrigin(0, 0).setScrollFactor(f, 1).setDepth(d).setMask(mask);
    add('door-sp-base', 0.035);
    const left = add('door-sp-l', 0.036);
    const right = add('door-sp-r', 0.036);
    add('door-sp-fixed', 0.037);
    const SLIDE = 32;
    let open = false;
    const check = () => {
      // where the doorway is on screen vs where you are
      const doorScreen = this.layerScreen(L + 95, f);
      const youScreen = this.layerScreen(this.player.x, 1);
      const want = Math.abs(youScreen - doorScreen) < 70;
      if (want === open) return;
      open = want;
      this.tweens.killTweensOf([left, right]);
      this.tweens.add({ targets: left, x: L - (open ? SLIDE : 0), duration: 380, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: right, x: L + (open ? SLIDE : 0), duration: 380, ease: 'Sine.easeInOut' });
    };
    this.events.on(Phaser.Scenes.Events.UPDATE, check);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, check));
  }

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
