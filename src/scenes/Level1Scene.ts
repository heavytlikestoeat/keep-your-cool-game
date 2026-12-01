import Phaser from 'phaser';
import { BaseLevel } from './BaseLevel';
import { AppShopper, Npc, NpcGroup } from '../entities/Npc';
import { CSS, PALETTE } from '../config/palette';
import { PLAYER, TUNE_AISLE } from '../config/tuning';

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
  readonly worldWidth = 23160;

  constructor() {
    super('Level1');
  }

  // staff wear Costmore navy from the Costmore lot on
  protected costmoreFrom = 7340;

  protected buildLevel(): void {
    // the parking lots: no store staff out here, and cars stay in the lot
    this.outdoor(0, 1120); // the lot and the sidewalk, up to the doors
    this.outdoor(7340, 11280);
    this.buildStolePaycheckLot();
    this.buildStolePaycheck();
    this.buildCostmoreLot();
    this.buildCostmore(11280);
  }

  // ---------- 1. Stole Paycheck parking lot (0–900) ----------
  private buildStolePaycheckLot(): void {
    const F = this.floorY;
    // the layered lot (Logan Square, Milwaukee & Fullerton): sky, skyline, the L, the block, the
    // asphalt, the row of parked cars tail-out, then you; a sidewalk up to the doors at 1060-1180.
    // Falls back to the greybox if the art is missing.
    const painted = this.layeredLot(0, 1180, 980);
    if (!painted) this.lotBackdrop(0, 1180);
    const pole = this.fixture('fx-sp-polesign', 1010, { y: F - 4 });
    if (pole) {
      this.sign(1010, F - 96, 'STOLE\nPAYCHECK', 7, CSS.paper).setDepth(0.6);
      this.sign(1010, F - 72, 'organic-ish', 6, '#e8d9a8').setDepth(0.6);
    }

    this.ground(0, 620, 0x5d6168);
    this.pothole(620);
    this.ground(658, 760, 0x5d6168);
    this.pothole(760);
    this.ground(798, 1180, 0x5d6168);
    if (!painted) for (let x = 30; x < 880; x += 60) if (x < 610 || x > 800) this.add.rectangle(x, F + 8, 24, 2, 0xf2c230).setDepth(3);
    this.entrance(1060);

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

  // ---------- 2. Stole Paycheck (1400–7340) ----------
  private buildStolePaycheck(): void {
    const F = this.floorY;
    this.add.rectangle(4470, F - 80, 6160, 160, 0xeef0e6).setDepth(0);
    // the layered store interior, produce then the bakery (through to the start of aisle 1)
    const hall = this.layeredStore(1180, 4650, 2200, 1440, 2702, 2552);
    if (hall) this.shelfZones.push([2702, 3570], [3780, 4650]);
    if (hall) {
      // the back row (scenery, set back and a little darker): bins, barrels and scales in produce,
      // bread baskets in the bakery
      for (const [x, n, k] of [[1500, 3, 'fruit'], [1750, 4, 'veg'], [2040, 3, 'fruit']] as [number, number, string][])
        this.display(k, x, n, { back: true, start: x % 5 });
      for (const [x, key, sc] of [[1690, 'back-scale', 1], [1970, 'fx-sp-barrels2', 0.5], [2160, 'back-scale', 1], [1930, 'back-scale', 1]] as [number, string, number][])
        this.backProp(key, x, sc);
      for (const x of [2270, 2390, 2510]) this.backProp(x % 2 ? 'back-bread-1' : 'back-bread-0', x);
      this.backProp('fx-sp-barrels1', 2330, 0.5);
      // the hanging layer: pendant lamps, ferns and the section signs, on their own speed
      this.hangingLayer(1180, 4650, [{ key: 'sign-produce', x: 1800 }, { key: 'sign-bakery', x: 2380 }, { key: 'sign-aisle-1', x: 3010 }, { key: 'sign-aisle-2', x: 4080 }], [1275, 2750, 3680]);
      // into the aisles: the first end cap, on the back row, with its promo card
      this.backProp('endcap-sashay-promo', 2750, 1, false);
      // the cream pies: on the back row, just before the bins, with their promo card
      this.backProp('foyer-pies-promo', 1275, 1, false);
      // out front: displays you can climb, barrels you can hop on
      this.display('veg', 1510, 2);
      this.display('veg', 2015, 2, { start: 2 });
      this.display('fruit', 2212, 2, { start: 3 });
      for (const [x, k] of [[1735, 'fx-sp-barrels1'], [1895, 'fx-sp-barrels2'], [2400, 'fx-sp-barrels1']] as [number, string][]) {
        this.fixture(k, x, { y: F + 2 })?.setScale(0.5);
        this.ledge(x - 22, F - 30, 44);
      }
    }
    this.ground(1180, 2702, 0xa59f8f);
    this.ground(2702, 4650, 0xa59f8f);
    this.ground(4650, 7340, 0xa59f8f);

    // produce (the tutorial area): stockers (backs to you) whose fruit rolls at you. Jump it.
    this.checkpoint(1450);
    if (!hall) for (let x = 1500; x < 2460; x += 70) this.add.rectangle(x, F - 120, 60, 10, SP_GREEN).setDepth(0).setAlpha(0.8);
    if (!hall) this.sign(1950, F - 128, 'PRODUCE', 12, SP_GREEN_CSS);
    this.produceStocker(1660);
    this.shopper(1800, 1750, 1860, 16);
    this.produceStocker(1980);
    if (!hall) this.platform(2040, 140, 50);
    this.addPickup('coffee', 2055, 128); // over the greens display
    this.addPickup('coupon', 1550, F - 76); // over the first display
    this.shopper(2140, 2100, 2200, 22, 'family');
    this.shopper(2165, 2120, 2220, 22, 'npc-kid');
    this.produceStocker(2320);
    this.addPickup('coupon', 1735, F - 46); // on a barrel
    this.addPickup('coupon', 2245, F - 52);

    // a mystery box at the end of produce: land on it
    this.mysteryBox(2460);

    // aisle 1: browsers, a Shamazon shopper, a stocker up a ladder, a puddle
    this.checkpoint(2510);
    if (!hall) {
      this.shelves(2540, 3530, 0x7b8fbf);
      this.sign(2950, F - 112, 'AISLE 1: CEREAL · 40 KINDS OF THE SAME ONE', 8, CSS.ink);
    } else {
      this.sign(3010, F - 124, '40 kinds of the same one', 7, '#e8d9a8').setDepth(0.05);
      // the near aisle: stocked sections (scenery) around the empty ones (platforms, placed below)
      // the aisles: back (in shadow) and middle tiers, each aisle a run; between runs they swing
      this.aisleLayers([
        { from: 2702, to: 3580, back: ['aisle-back-0', 'aisle-back-1', 'aisle-back-2', 'aisle-back-3'], mid: ['aisle-mid-0', 'aisle-mid-1'] },
        { from: 3780, to: 4650, back: ['aisle2-back-0', 'aisle2-back-1'], mid: ['aisle2-mid-0', 'aisle2-mid-1'] },
      ]);
    }
    this.shopper(2790, 2740, 2870, 16);
    this.platform(2900, 140, 80);
    this.addPickup('coupon', 2940, 128);
    this.ladderStocker(3030);
    // the bag lesson: a Shamazon shopper you can't talk past, shelves on both sides to hide on
    this.bagLesson(3180);
    this.addPickup('ingredient', 3230, 128);
    if (!this.perspectiveEndCap(3680, 'endcap-doo-promo', 'endcap-doo-side'))
      this.endCap(3680, 'MOUNTAIN DOO\n24-PACKS', 'pyramid', 'for the kids. good luck.');

    // aisle 2: the cart baby, another ladder, browsers
    this.checkpoint(3810);
    if (!hall) {
      this.shelves(3830, 4680, 0xbf9a6b);
      this.sign(4120, F - 112, 'AISLE 2: BAKING · PASTA · ONE (1) PACKET OF YEAST', 8, CSS.ink);
    } else this.sign(4080, F - 124, 'pasta · one (1) packet of yeast', 7, '#e8d9a8').setDepth(0.05);
    this.shopper(3940, 3890, 4010, 18);
    this.cartBaby(4120);
    this.platform(4200, 140, 70);
    this.addPickup('coupon', 4235, 128);
    this.wetFloor(4260);
    this.ladderStocker(4360);
    this.shopper(4460, 4420, 4520, 16, 'npc-kid');
    this.shopper(4480, 4430, 4540, 16);
    this.platform(4560, 140, 60);
    this.addPickup('ingredient', 4590, 128);
    this.endCap(4705, "HER-rero SASHAY'S\nshantay, you pay", 'cutout', 'chocolates, fierce');

    // the butcher counter: the screen locks, the crowd steps out, the butcher throws three cuts over them
    this.checkpoint(4780);
    this.counterRound(4810, {
      title: 'BUTCHER COUNTER',
      worker: 'butcher',
      items: [
        { kind: 'meat', key: 'meat-rib', call: 'PRIME RIB!' },
        { kind: 'meat', key: 'meat-turkey', call: 'TURKEY!' },
        { kind: 'meat', key: 'meat-fish', call: 'FISH!' },
      ],
    });

    // aisle 3 (longer, more chaos): a low ladder to duckwalk under, two Shamazon shoppers, puddles
    this.checkpoint(5240);
    this.shelves(5260, 6100, 0x8fbf9a);
    this.sign(5520, F - 112, 'AISLE 3: SNACKS FOR THE CAR RIDE HOME', 8, CSS.ink);
    this.ladderStocker(5360, true);
    this.addNpc(new AppShopper(this, 5520, F, 5440, 5640));
    this.wetFloor(5690);
    this.cartBaby(5810);
    this.addNpc(new AppShopper(this, 5970, F, 5880, 6060));
    this.platform(5480, 140, 70);
    this.addPickup('coupon', 5515, 128);
    this.addPickup('coffee', 5920, F - 52);
    this.endCap(6125, '3 FOR $10\n1 FOR $4', 'stack', 'do the math. we did not.');

    // aisle 4: everything at once
    this.checkpoint(6210);
    this.mysteryBox(6270);
    this.shelves(6230, 6820, 0xbf8fb5);
    this.sign(6470, F - 112, 'AISLE 4: HOLIDAY · ALSO HALLOWEEN, STILL', 8, CSS.ink);
    this.ladderStocker(6320);
    this.shopper(6420, 6380, 6480, 20, 'family');
    this.shopper(6440, 6390, 6500, 20, 'npc-kid');
    this.wetFloor(6540);
    this.ladderStocker(6650, true);
    this.addNpc(new AppShopper(this, 6750, F, 6700, 6810));
    this.platform(6380, 140, 60);
    this.addPickup('ingredient', 6410, 128);
    this.addPickup('coupon', 6590, F - 52);

    // self-checkout: the Lady in the Big Sunglasses (mini-boss). Checkpoint right before her cutscene.
    this.checkpoint(6860);
    this.selfCheckout(6890, ['kale', 'oat milk', 'one (1) yeast', 'sourdough', 'sriracha', 'eggs', 'scallions', 'ramen noodles']);
    this.add.rectangle(7332, F - 30, 16, 60, SP_GREEN).setDepth(1);
  }

  // ---------- 3. Costmore parking lot (6520–10460) ----------
  private buildCostmoreLot(): void {
    const F = this.floorY;
    const L = 7340;
    const E = 11280;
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

  /**
   * The aisles' back (0.7, in shadow) and middle (0.85) tiers, one run of shelf sections per aisle.
   * Between two runs is a gap (brick, the end cap in it). The sections nearest each gap are rendered
   * into a texture and drawn as a hinged panel: its far end stays put, its gap end swings back toward
   * the vanishing point. As you cross the gap, the aisle you were in swings back and the next one
   * swings forward into place, like you came around the corner. Flat, a panel matches the shelving
   * it replaces exactly.
   */
  private aisleLayers(runs: { from: number; to: number; back: string[]; mid: string[] }[]): void {
    // Turning the corner at an end cap, like a door on a hinge at the end cap: the aisle you're in
    // points at 9 o'clock, swings back to 12 (edge-on, gone) as you reach the end cap, then the next
    // aisle comes out of 12 and swings round to 3 o'clock and lies flat again.
    const tiers = [
      { f: 0.7, base: 176, tint: 0xb4a494, depth: 0.035, pick: (r: (typeof runs)[number]) => r.back },
      { f: 0.85, base: 189, tint: 0xe2d6ca, depth: 0.038, pick: (r: (typeof runs)[number]) => r.mid },
    ];
    const VW = this.cameras.main.width / this.cameras.main.zoom;
    const VPY = 118, Z = TUNE_AISLE.focal;
    type Door = { f: number; base: number; tint: number; pos0: number; w: number; rtH: number; hinge: number; dir: number; flats: Phaser.GameObjects.Image[]; slices: Phaser.GameObjects.Image[]; angle: () => number };
    const doors: Door[] = [];
    let n = 0;
    const camC = () => this.cameras.main.worldView.x + VW / 2;
    for (const t of tiers) {
      runs.forEach((run, ri) => {
        const keys = t.pick(run);
        if (!keys.every((k) => this.textures.exists(k))) return;
        const p0 = this.layerX(run.from, t.f), p1 = this.layerX(run.to, t.f);
        const secs: { key: string; pos: number; w: number; h: number }[] = [];
        for (let pos = p0, i = 0; ; i++) {
          const key = keys[i % keys.length];
          const src = this.textures.get(key).getSourceImage();
          if (pos + src.width > p1) break;
          secs.push({ key, pos, w: src.width, h: src.height });
          pos += src.width + 1;
        }
        if (!secs.length) return;
        const flats = secs.map((sct) => this.add.image(Math.round(sct.pos), t.base, sct.key).setOrigin(0, 1).setScrollFactor(t.f, 1).setDepth(t.depth).setTint(t.tint));
        // the hinge is the end cap in the middle of the gap; which way this aisle swings depends on the side
        const hinges: { cap: number; dir: number; angle: () => number }[] = [];
        if (ri < runs.length - 1) {
          const cap = (run.to + runs[ri + 1].from) / 2, a = run.to;
          hinges.push({ cap, dir: -1, angle: () => Phaser.Math.Clamp((camC() - a) / (cap - a), 0, 1) * 90 });
        }
        if (ri > 0) {
          const cap = (runs[ri - 1].to + run.from) / 2, b = run.from;
          hinges.push({ cap, dir: 1, angle: () => (1 - Phaser.Math.Clamp((camC() - cap) / (b - cap), 0, 1)) * 90 });
        }
        if (!hinges.length) return;
        const pos0 = secs[0].pos, w = Math.ceil(secs[secs.length - 1].pos + secs[secs.length - 1].w - pos0);
        const rtH = Math.max(...secs.map((g) => g.h));
        const rt = this.make.renderTexture({ width: w, height: rtH }, false);
        for (const g of secs) rt.draw(g.key, g.pos - pos0, rtH - g.h);
        const tex = `aisle-door-${n++}`;
        rt.saveTexture(tex);
        const N = Math.ceil(w / 6);
        for (const h of hinges) {
          const slices = Array.from({ length: N }, () => this.add.image(0, 0, tex).setOrigin(0, 0).setDepth(t.depth).setVisible(false));
          doors.push({ f: t.f, base: t.base, tint: t.tint, pos0, w, rtH, hinge: this.layerX(h.cap, t.f), dir: h.dir, flats, slices, angle: h.angle });
        }
      });
    }
    const draw = () => {
      const V = this.cameras.main.worldView.x;
      const vpx = VW / 2;
      // an aisle that is mid-turn at one end overrides being flat
      const turning = new Set(doors.filter((d) => d.angle() > 0).map((d) => d.flats));
      for (const d of doors) d.flats.forEach((im) => im.setVisible(!turning.has(d.flats)));
      for (const d of doors) {
        const th = d.angle();
        if (th <= 0 || th >= 90) { d.slices.forEach((im) => im.setVisible(false)); continue; }
        const rad = Phaser.Math.DegToRad(th), cos = Math.cos(rad), sin = Math.sin(rad);
        const hx = this.layerScreen(d.hinge, d.f);
        // a point on the shelf run, by its distance from the hinge: where it lands on screen, and how far back it is
        const at = (u: number) => {
          const dist = Math.abs(d.pos0 + u - d.hinge);
          const s = Z / (Z + dist * sin);
          return { x: vpx + (hx + d.dir * dist * cos - vpx) * s, s };
        };
        const c = Phaser.Display.Color.IntegerToColor(d.tint);
        const N = d.slices.length, du = Math.ceil(d.w / N);
        for (let i = 0; i < N; i++) {
          const u0 = i * du;
          if (u0 >= d.w) { d.slices[i].setVisible(false); continue; }
          const cw = Math.min(du, d.w - u0);
          const A = at(u0), B = at(u0 + cw), s = (A.s + B.s) / 2;
          const top = VPY + (d.base - d.rtH - VPY) * s, bot = VPY + (d.base - VPY) * s;
          const sx = Math.max(0.01, Math.abs(B.x - A.x) / cw), sy = (bot - top) / d.rtH;
          const shade = 1 - (1 - s) * 0.7 - sin * 0.15; // darker the further it turns away from you
          d.slices[i].setVisible(true).setCrop(u0, 0, cw, d.rtH).setScale(sx, sy).setPosition(V + Math.min(A.x, B.x) - u0 * sx, top)
            .setTint(Phaser.Display.Color.GetColor(c.red * shade, c.green * shade, c.blue * shade));
        }
      }
    };
    draw();
    this.events.on(Phaser.Scenes.Events.UPDATE, draw);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, draw));
  }

  /**
   * The corner-turn end cap as a solid block you walk around: the promo face always sits flat toward
   * you, and behind it the case stack is a rounded block (front, two facets per corner, two sides, a
   * top) drawn in perspective from where you stand, so its corners come round as you pass.
   */
  private perspectiveEndCap(x: number, faceKey: string, sideKey: string): boolean {
    if (![faceKey, sideKey].every((k) => this.textures.exists(k))) return false;
    const F = this.floorY;
    this.add.image(x, F, faceKey).setOrigin(0.5, 1).setDepth(0.5);
    const { focal: Z, capDepth: DZ, capRadius: R, capFrontL, capFrontR, capHeight: HB } = TUNE_AISLE;
    const VW = this.cameras.main.width / this.cameras.main.zoom;
    const VPY = 118, tw = this.textures.get(sideKey).getSourceImage().width, th = this.textures.get(sideKey).getSourceImage().height;
    // the footprint, left back corner round the front to the right back corner (x across, z away from you)
    const L = x + capFrontL, Rt = x + capFrontR;
    const ring: { x: number; z: number }[] = [{ x: L - R, z: DZ }];
    const K = 3; // facets per corner
    for (let i = K; i >= 0; i--) { const a = (Math.PI / 2) * (i / K); ring.push({ x: L - R * Math.sin(a), z: R - R * Math.cos(a) }); }
    for (let i = 0; i <= K; i++) { const a = (Math.PI / 2) * (i / K); ring.push({ x: Rt + R * Math.sin(a), z: R - R * Math.cos(a) }); }
    ring.push({ x: Rt + R, z: DZ });
    const faces = ring.slice(0, -1).map((p, i) => ({ p, q: ring[i + 1] })).filter((f) => Math.hypot(f.q.x - f.p.x, f.q.z - f.p.z) > 0.5);
    const SL = 6;
    const pool = faces.map((f) => Array.from({ length: Math.max(2, Math.ceil(Math.hypot(f.q.x - f.p.x, f.q.z - f.p.z) / SL)) }, () =>
      this.add.image(0, 0, sideKey).setOrigin(0, 0).setDepth(0.49).setVisible(false)));
    const top = this.add.graphics().setDepth(0.485);
    let arc0 = 0;
    const arcAt = faces.map((f) => { const a = arc0; arc0 += Math.hypot(f.q.x - f.p.x, f.q.z - f.p.z); return a; });
    const draw = () => {
      const V = this.cameras.main.worldView.x, cx = V + VW / 2;
      const proj = (px: number, pz: number, py: number) => { const s = Z / (Z + pz); return { x: cx + (px - cx) * s, y: VPY + (py - VPY) * s, s }; };
      top.clear().fillStyle(0x2c4a26, 1).fillPoints(
        [...ring, ...ring.slice().reverse().map((p) => ({ x: p.x, z: DZ + 0.01 }))].map((p) => proj(p.x, p.z, F - HB)).map((p) => new Phaser.Math.Vector2(p.x, p.y)), true);
      faces.forEach((f, fi) => {
        const slices = pool[fi];
        const a = proj(f.p.x, f.p.z, F), b = proj(f.q.x, f.q.z, F);
        if (b.x - a.x < 0.2) { slices.forEach((im) => im.setVisible(false)); return; } // facing away
        const len = Math.hypot(f.q.x - f.p.x, f.q.z - f.p.z);
        const nx = (f.q.z - f.p.z) / len, nz = -(f.q.x - f.p.x) / len; // outward normal; facing you is nz < 0
        const light = 0.55 + 0.45 * Math.max(0, -nz) + 0.1 * nx; // front is brightest, the far sides in shade
        const tint = Phaser.Display.Color.GetColor(Math.min(255, 230 * light), Math.min(255, 222 * light), Math.min(255, 212 * light));
        slices.forEach((im, i) => {
          const t0 = i / slices.length, t1 = (i + 1) / slices.length;
          const P = proj(f.p.x + (f.q.x - f.p.x) * t0, f.p.z + (f.q.z - f.p.z) * t0, F);
          const Q = proj(f.p.x + (f.q.x - f.p.x) * t1, f.p.z + (f.q.z - f.p.z) * t1, F);
          const s = (P.s + Q.s) / 2;
          const yT = VPY + (F - HB - VPY) * s, yB = VPY + (F - VPY) * s;
          let u0 = Math.floor(arcAt[fi] + len * t0) % tw;
          const cw = Math.max(1, Math.min(Math.round(len / slices.length), tw - u0));
          const sx = Math.max(0.01, (Q.x - P.x) / cw);
          im.setVisible(true).setCrop(u0, 0, cw, th).setScale(sx, (yB - yT) / th).setPosition(P.x - u0 * sx, yT).setTint(tint);
        });
      });
    };
    draw();
    this.events.on(Phaser.Scenes.Events.UPDATE, draw);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, draw));
    return true;
  }

  /** A back-row prop (scale, barrels, bread baskets): set back against the cases, darker, drifting slower. */
  private backProp(key: string, x: number, scale = 1, dim = true): void {
    if (!this.textures.exists(key)) return;
    const f = 0.92;
    const img = this.add.image(this.layerX(x, f), this.worldHeight - 34, key).setOrigin(0.5, 1).setScale(scale)
      .setScrollFactor(f, 1).setDepth(0.04);
    if (dim) img.setTint(0xc9b8a6);
  }

  /**
   * The hanging layer (0.85): copper pendant lamps with warm light pools under them, macrame ferns in
   * between, and the big section signs on chains. Moving at its own speed breaks up the wall behind.
   */
  private hangingLayer(x1: number, x2: number, signs: { key: string; x: number }[], clear: number[] = []): void {
    if (!this.textures.exists('hang-lamp')) return;
    const f = 0.85, TOP = 30;
    const mask = this.make.graphics({}, false).fillRect(x1, 0, x2 - x1, this.worldHeight).createGeometryMask();
    const signAt = signs.map((sg) => sg.x).concat(clear); // nothing hangs in front of these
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
      // three hanging heights, like the ferns: the lamp image is mostly cord, its bell rim 6 px from the bottom
      const rimY = TOP + 44 + [0, 18, 9][i % 3];
      this.add.image(L, rimY - 6, 'hang-glow').setOrigin(0.5, 0).setScrollFactor(f, 1).setDepth(0.045).setBlendMode(Phaser.BlendModes.ADD).setMask(mask);
      const lamp = this.add.image(L, rimY + 6, 'hang-lamp').setOrigin(0.5, 1).setScrollFactor(f, 1).setDepth(0.046).setMask(mask);
      lamp.setCrop(0, lamp.height - (rimY + 6 - TOP), lamp.width, rimY + 6 - TOP); // the cord starts at the beam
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
  private layeredStore(x1: number, x2: number, bakeryX: number, foyerTo = x1, aisleX = x2, gapFrom = aisleX): boolean {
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
    const aisle = ['aisle-back-0', 'aisle-back-1', 'aisle-back-2', 'aisle-back-3'];
    const worldAt = (pos: number) => (pos - (VW / 2 + this.parallaxO) * (1 - CASE_F)) / CASE_F; // inverse of layerX
    let pos = this.layerStart(x1, CASE_F) - VW;
    const end = this.layerStart(x2, CASE_F) + VW;
    let pi = 0, bi = 0, ai = 0;
    while (pos < end) {
      if (worldAt(pos) < foyerTo || (worldAt(pos) >= gapFrom && worldAt(pos) < aisleX)) { pos += 8; continue; } // the foyer and the gap before the aisles: just brick
      const wx = worldAt(pos);
      if (wx >= aisleX) { pos += 8; continue; } // the aisles draw their own shelving
      const inAisle = false;
      const key = inAisle ? aisle[ai++ % aisle.length] : wx >= bakeryX ? bakery[bi++ % bakery.length] : produce[pi++ % produce.length];
      const img = this.add.image(Math.round(pos), BASE, key).setOrigin(0, 1).setScrollFactor(CASE_F, 1).setDepth(0.035).setMask(mask);
      if (inAisle) img.setTint(0xb4a494); // the big back aisle sits in shadow
      pos += img.width + (inAisle ? 2 : 6);
    }
    // the foyer: a corral of green carts, and the cream pies front and center
    if (foyerTo > x1) {
      for (const [k, wx] of [['foyer-carts', foyerTo - 62]] as [string, number][])
        if (this.textures.exists(k)) this.add.image(this.layerX(wx, CASE_F), BASE, k).setOrigin(0.5, 1).setScrollFactor(CASE_F, 1).setDepth(0.035).setMask(mask);
    }
    this.markPlated(x1, x2);
    return true;
  }

  /**
   * The entrance (world x .. x+120), seen from inside: the wall cuts across your path at an angle, its
   * near half drawn in front of you and its far half behind, so you walk through the doorway. The
   * glass is see-through (the lot shows behind it), and the middle panels slide apart along the angle
   * as you come near. On the floor, the inside floor meets the sidewalk along the wall's base.
   */
  private entrance(x: number): void {
    if (!this.textures.exists('door-front')) return;
    const W = 120;
    // the floor under the doorway: store floor on your side of the wall's base, sidewalk past it
    // (the store's own floor texture, continued up to the angled base of the wall)
    const tri = this.make.graphics({}, false).fillTriangle(x, this.worldHeight, x + W, this.worldHeight - 40, x + W, this.worldHeight);
    this.add.tileSprite(x, this.worldHeight - 40, W, 40, 'floor-sp').setOrigin(0, 0).setDepth(0.031).setMask(tri.createGeometryMask());
    this.add.graphics().setDepth(0.032).lineStyle(1, 0x3a302c, 1).lineBetween(x, this.worldHeight, x + W, this.worldHeight - 40);
    // the corner where this wall meets the store's back wall: the building starts here
    if (this.textures.exists('sp-corner')) this.add.image(x + W, 0, 'sp-corner').setOrigin(0.5, 0).setDepth(0.62);
    // and the near end of the wall, so it has some thickness to walk through (in front of you)
    if (this.textures.exists('sp-pillar-near')) this.add.image(x, 0, 'sp-pillar-near').setOrigin(0.5, 0).setDepth(20.2);
    this.add.image(x, 0, 'door-back').setOrigin(0, 0).setDepth(0.6);
    const left = this.add.image(x, 0, 'door-panel-l').setOrigin(0, 0).setDepth(20);
    const right = this.add.image(x, 0, 'door-panel-r').setOrigin(0, 0).setDepth(0.61);
    this.add.image(x, 0, 'door-front').setOrigin(0, 0).setDepth(20.1);
    const SLIDE = 0.17; // of the wall's length
    let open = false;
    const check = () => {
      const want = Math.abs(this.player.x - (x + W / 2)) < 95;
      if (want === open) return;
      open = want;
      this.tweens.killTweensOf([left, right]);
      const dx = open ? W * SLIDE : 0, dy = open ? 40 * SLIDE : 0;
      this.tweens.add({ targets: left, x: x - dx, y: dy, duration: 360, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: right, x: x + dx, y: -dy, duration: 360, ease: 'Sine.easeInOut' });
    };
    this.events.on(Phaser.Scenes.Events.UPDATE, check);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, check));
  }

  /**
   * The SP lot in layers, each scrolling at its own speed (world x1–x2, starting at the left edge):
   * sky 0.05, skyline 0.15, the L (and a train now and then) 0.32, the Milwaukee Ave block 0.45, then
   * the graded asphalt, stall lines whose far ends ride with the car row and near ends with you, and
   * the row of parked cars (tails out, one dibs chair) at 0.8.
   */
  private layeredLot(x1: number, x2: number, carsTo = x2): boolean {
    const keys = ['bg-sky', 'bg-skyline', 'bg-l-track', 'bg-neighborhood', 'car-0'];
    if (!keys.every((k) => this.textures.exists(k))) return false;
    const F = this.floorY;
    const NB_BASE = 168; // where the block meets the far edge of the lot
    const CAR_BASE = 186; // the parked cars' tires
    const mask = this.make.graphics({}, false).fillRect(x1, 0, x2 - x1, this.worldHeight).createGeometryMask();
    const carMask = this.make.graphics({}, false).fillRect(x1, 0, carsTo - x1, this.worldHeight).createGeometryMask();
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
    // the sidewalk in front of the store: pale concrete slabs, its curb at 45 degrees like the doors
    if (carsTo < x2) {
      const sw = this.add.graphics().setDepth(0.0135).setMask(mask);
      const curbAt = (y: number) => carsTo + 20 - (y - top); // the curb runs up and to the right
      for (let y = top; y < bot; y++) {
        const t = (y - top) / (bot - top);
        const cx = curbAt(y);
        sw.fillStyle(Phaser.Display.Color.GetColor(Math.round(184 - 40 * t), Math.round(176 - 40 * t), Math.round(168 - 36 * t)), 1).fillRect(cx, y, x2 - cx, 1);
        sw.fillStyle(0xd8d0c4, 1).fillRect(cx, y, 3, 1);          // the curb's lit top
        sw.fillStyle(0x5e5650, 1).fillRect(cx - 1, y, 1, 1);      // its shadow on the asphalt
        for (let j = cx + 44; j < x2; j += 44) sw.fillStyle(0x8a8078, 1).fillRect(j, y, 1, 1); // slab joints, also at 45
      }
    }
    strip('bg-neighborhood', 0.45, NB_BASE - 182, 0.014);
    // the car row: tails out, no open spots (except the one with a dibs chair in it)
    const ORDER = [0, 7, 4, 2, 9, 'dibs', 5, 1, 10, 3, 8, 6, 11, 0, 4, 7, 2, 9, 1] as const;
    const PITCH = 70;
    ORDER.forEach((c, i) => {
      const key = c === 'dibs' ? 'prop-dibs' : `car-${c}`;
      const cx = this.layerStart(x1, 0.8) + i * PITCH + PITCH / 2;
      this.add.ellipse(cx, CAR_BASE - 1, c === 'dibs' ? 20 : 60, 4, 0x140f18, 0.4).setScrollFactor(0.8, 1).setDepth(0.016).setMask(carMask);
      this.add.image(cx, CAR_BASE, key).setOrigin(0.5, 1).setScrollFactor(0.8, 1).setDepth(0.017).setMask(carMask);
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
        if (Math.max(xt, xb) + V > carsTo - 1 || Math.max(xt, xb) < -20 || Math.min(xt, xb) > VW + 20) continue;
        lines.lineBetween(V + xt, CAR_BASE - 6, V + xb, F - 2);
      }
    };
    draw();
    this.events.on(Phaser.Scenes.Events.UPDATE, draw);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, draw));
    this.markPlated(x1, x2);
    return true;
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
