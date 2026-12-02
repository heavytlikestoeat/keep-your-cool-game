import Phaser from 'phaser';
import { BaseLevel } from './BaseLevel';
import { AppShopper, Npc, NpcGroup } from '../entities/Npc';
import { CSS, PALETTE } from '../config/palette';
import { CARTS, FOYER, PLAYER, TV, TUNE_AISLE } from '../config/tuning';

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
  readonly worldWidth = 24672 + 1300; // (+ TV.extra: the TV department)

  constructor() {
    super('Level1');
  }

  // staff wear Costmore navy from the Costmore lot on
  protected costmoreFrom = 7980;

  protected buildLevel(): void {
    // the parking lots: no store staff out here, and cars stay in the lot
    this.outdoor(0, 1120); // the lot and the sidewalk, up to the doors
    this.outdoor(7980, 12100);
    this.buildStolePaycheckLot();
    this.buildStolePaycheck();
    this.buildCostmoreLot();
    // the warehouse front: the covered foyer (cart bank, cart pushers) from its doorway at 12100 to the
    // ENTRANCE door at 12880, and the store from just before that door (its membership checker stands
    // right inside it)
    this.costmoreFoyer(12100, 12880);
    this.buildCostmore(12880 - 88);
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

  // ---------- 2. Stole Paycheck (1400–7980) ----------
  private buildStolePaycheck(): void {
    const F = this.floorY;
    this.add.rectangle(4790, F - 80, 6800, 160, 0xeef0e6).setDepth(0);
    // the layered store interior, produce then the bakery (through to the start of aisle 1)
    const hall = this.layeredStore(1180, 7836, 2200, 1440, 2702, 2552);
    if (hall) this.shelfZones.push([2702, 3570], [3980, 4850], [5460, 6300], [6760, 7350]);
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
      this.hangingLayer(1180, 7836, [{ key: 'sign-selfcheckout', x: 7612 }, { key: 'sign-butcher', x: 5202 }, { key: 'sign-aisle-3', x: 5720 }, { key: 'sign-aisle-4', x: 7000 }, { key: 'sign-produce', x: 1800 }, { key: 'sign-bakery', x: 2380 }, { key: 'sign-aisle-1', x: 3010 }, { key: 'sign-aisle-2', x: 4280 }], [1275, 2750], [[3780 - 275, 3780 + 275], [4990, 5070], [5320, 5415], [6520 - 275, 6520 + 275]]); // the turn, and the butcher's chalkboards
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
    this.ground(2702, 4850, 0xa59f8f);
    this.ground(4850, 5430, 0xa59f8f);
    this.ground(5430, 7980, 0xa59f8f);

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
        { from: 2702, to: 3780, back: ['aisle-back-0', 'aisle-back-1', 'aisle-back-2', 'aisle-back-3'], mid: ['aisle-mid-0', 'aisle-mid-1'] },
        { from: 3780, to: 4850, back: ['aisle2-back-0', 'aisle2-back-1'], mid: ['aisle2-mid-0', 'aisle2-mid-1'] },
      ]);
      this.aisleLayers([
        { from: 5440, to: 6520, back: ['aisle3-back-0', 'aisle3-back-1'], mid: ['aisle3-mid-0', 'aisle3-mid-1'] },
        { from: 6520, to: 7360, back: ['aisle4-back-0', 'aisle4-back-1'], mid: ['aisle4-mid-0', 'aisle4-mid-1'] },
      ]);
    }
    this.shopper(2790, 2740, 2870, 16);
    this.platform(2900, 140, 80);
    this.addPickup('coupon', 2940, 128);
    this.ladderStocker(3030);
    // the bag lesson: a Shamazon shopper you can't talk past, shelves on both sides to hide on
    this.bagLesson(3180);
    this.addPickup('ingredient', 3230, 128);
    if (!this.turnCorner(3780, { tiers: ['endcap-doo-tier0', 'endcap-doo-tier1', 'endcap-doo-tier2'], sign: 'endcap-doo-sign', panel: 'gondola-end', middle: this.behindYou() }))
      this.endCap(3780, 'MOUNTAIN DOO\n24-PACKS', 'pyramid', 'for the kids. good luck.');

    // aisle 2: the cart baby, another ladder, browsers
    this.checkpoint(4010);
    if (!hall) {
      this.shelves(4030, 4880, 0xbf9a6b);
      this.sign(4320, F - 112, 'AISLE 2: BAKING · PASTA · ONE (1) PACKET OF YEAST', 8, CSS.ink);
    } else this.sign(4280, F - 124, 'pasta · one (1) packet of yeast', 7, '#e8d9a8').setDepth(0.05);
    this.shopper(4140, 4090, 4210, 18);
    this.cartBaby(4320);
    this.platform(4400, 140, 70);
    this.addPickup('coupon', 4435, 128);
    this.wetFloor(4460);
    this.ladderStocker(4560);
    this.shopper(4660, 4620, 4720, 16, 'npc-kid');
    this.shopper(4680, 4630, 4740, 16);
    this.platform(4760, 140, 60);
    this.addPickup('ingredient', 4790, 128);
    if (!hall) this.endCap(4905, "HER-rero SASHAY'S\nshantay, you pay", 'cutout', 'chocolates, fierce'); // (the Sashay's joke opens aisle 1 now)

    // the butcher counter: the screen locks, the crowd steps out, the butcher throws three cuts over them
    this.checkpoint(4980);
    this.counterRound(5010, {
      title: 'BUTCHER COUNTER',
      worker: 'butcher',
      dressed: hall ? { wall: 'butcher-wall', cases: ['butcher-case-poultry', 'butcher-case-meat', 'butcher-case-fish'], glass: 'butcher-case-glass', boards: ['butcher-board-l', 'butcher-board-r'], stock: (xs, top, d) => this.butcherStock(xs, top, d) } : undefined,
      items: [
        { kind: 'meat', key: 'meat-rib', call: 'PRIME RIB!' },
        { kind: 'meat', key: 'meat-turkey', call: 'TURKEY!' },
        { kind: 'meat', key: 'meat-fish', call: 'FISH!' },
      ],
    });

    // aisle 3 (longer, more chaos): a low ladder to duckwalk under, two Shamazon shoppers, puddles
    this.checkpoint(5440);
    if (!hall) {
      this.shelves(5460, 6300, 0x8fbf9a);
      this.sign(5720, F - 112, 'AISLE 3: SNACKS FOR THE CAR RIDE HOME', 8, CSS.ink);
    } else this.sign(5720, F - 124, 'for the car ride home', 7, '#e8d9a8').setDepth(0.05);
    this.ladderStocker(5560, true);
    this.addNpc(new AppShopper(this, 5720, F, 5640, 5840));
    this.wetFloor(5890);
    this.cartBaby(6010);
    this.addNpc(new AppShopper(this, 6170, F, 6080, 6260));
    this.platform(5680, 140, 70);
    this.addPickup('coupon', 5715, 128);
    this.addPickup('coffee', 6120, F - 52);
    // the second turn: round the chips end cap; halfway round, the store's end wall (EMPLOYEES ONLY)
    if (!hall || !this.turnCorner(6520, { tiers: ['endcap-chips-tier0', 'endcap-chips-tier1', 'endcap-chips-tier2'], sign: 'endcap-chips-sign', panel: 'gondola-end', middle: 'bg-sp-endwall', top: 0x5a3e28 }))
      this.endCap(6325, '3 FOR $10\n1 FOR $4', 'stack', 'do the math. we did not.');

    // aisle 4: everything at once
    this.checkpoint(6740);
    this.mysteryBox(6800);
    if (!hall) {
      this.shelves(6760, 7350, 0xbf8fb5);
      this.sign(7000, F - 112, 'AISLE 4: HOLIDAY · ALSO HALLOWEEN, STILL', 8, CSS.ink);
    } else this.sign(7000, F - 124, 'also halloween, still', 7, '#e8d9a8').setDepth(0.05);
    this.ladderStocker(6850);
    this.shopper(6950, 6910, 7010, 20, 'family');
    this.shopper(6970, 6920, 7030, 20, 'npc-kid');
    this.wetFloor(7070);
    this.ladderStocker(7180, true);
    this.addNpc(new AppShopper(this, 7280, F, 7230, 7340));
    this.platform(6910, 140, 60);
    this.addPickup('ingredient', 6940, 128);
    this.addPickup('coupon', 7120, F - 52);

    // self-checkout: the Lady in the Big Sunglasses (mini-boss). Checkpoint right before her cutscene.
    this.checkpoint(7390);
    this.selfCheckout(7420, ['kale', 'oat milk', 'one (1) yeast', 'sourdough', 'sriracha', 'eggs', 'scallions', 'ramen noodles'], hall);
    if (hall) this.sign(7612, F - 124, '1 attendant for 40 machines', 7, '#e8d9a8').setDepth(0.05);
    // out through the doors to the Costmore lot: the entrance, the other way round
    if (hall) this.entrance(7836, true);
    else this.add.rectangle(7862, F - 30, 16, 60, SP_GREEN).setDepth(1);
  }

  // ---------- 3. Costmore parking lot (6520–10460) ----------
  private buildCostmoreLot(): void {
    const F = this.floorY;
    const L = 7980;
    const E = 12100; // the foyer's doorway
    // (its layers start at the exit doors' glass, so the lot is what you see through them, and run on
    // through the foyer's doorway, so it's what you see looking back out of its windows)
    if (!this.costmoreLot(L - 144, E + 120)) this.lotBackdrop(L, E);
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
    this.lotIntro(L + 150, 'car-douche-front'); // the douchiest car in the lot
    this.checkpoint(L + 290);

    // row A: 14 spots. Backers at the start and two at the end, one space holder in the middle.
    const rowA = L + 460;
    this.sign(rowA + 120, F - 96, 'COSTMORE PARKING · ROW A', 8, CSS.ink);
    // Costmore money: knockoff G-wagons, Teslas, Audi Qs, 7 Series, S-Classes; the occasional clunker
    const CM: { key: string; tint: number }[] = [
      [0, 0x2a2a2e], [1, 0xe8e8e8], [2, 0x7a7f88], [3, 0x2c3a5a], [4, 0xb8bcc2], [5, 0xe0e0e0], [6, 0xb83a3a], [7, 0x303034],
      [8, 0xc8b890], [9, 0x8aa88a], [10, 0xeeeae0], [11, 0x2a2a30], [12, 0xc8a878], [13, 0x34406a], [14, 0x55585e], [15, 0xe4e4e4],
    ].map(([i, tint]) => ({ key: `cm-car-${i}`, tint }));
    const pick = (...ids: number[]) => ids.map((i) => CM[i]);
    this.carModels = [0, 1, 3, 6, 9, 15]; // the ones that drive (they have the big side views): the traffic, the pumps, the backers
    this.parkedRow(rowA, ['backer', 'car', 'car', 'car', 'car', 'car', 'car', 'dibs', 'car', 'car', 'car', 'car', 'backer', 'backer'], 64,
      pick(0, 1, 3, 2, 4, 8, 5, 0, 6, 11, 13, 7, 6, 15)); // (backers: 0, 6, 15)
    this.addPickup('coupon', rowA + 64 * 4, F - 14);
    this.addPickup('coupon', rowA + 64 * 10, F - 14);

    // the aisle between rows: one car at a time comes down it, turns into your lane
    this.trafficLane(L + 1400, L + 1640);
    // grass islands fill the ends of the rows, up to the aisles (a stop sign where the aisle traffic comes out)
    this.lotIsland(L + 250, L + 424, { trees: [L + 330] });
    this.lotIsland(L + 1328, L + 1484, { trees: [L + 1390], stop: 'right' });
    this.lotIsland(L + 1556, L + 1864, { trees: [L + 1650, L + 1790] });

    // row B
    this.checkpoint(L + 1700);
    const rowB = L + 1900;
    this.sign(rowB + 120, F - 96, 'ROW B · (B is for "bring snacks")', 8, CSS.ink);
    this.parkedRow(rowB, ['backer', 'car', 'car', 'car', 'car', 'car', 'dibs', 'car', 'car', 'car', 'car', 'car', 'backer', 'backer'], 64,
      pick(3, 10, 0, 7, 14, 1, 0, 12, 15, 2, 4, 5, 9, 1)); // (backers: 3, 9, 1)
    this.addPickup('coffee', rowB + 64 * 3, F - 60);
    this.addPickup('coupon', rowB + 64 * 9, F - 14);

    this.trafficLane(L + 2840, L + 3080);
    this.lotIsland(L + 2768, L + 2924, { trees: [L + 2840], stop: 'right' });
    this.lotIsland(L + 2996, L + 3076);

    // the gas station: walk past a row of cars filling up, noses toward you. Some pull away from
    // the pumps (turn signal first) and drive off along your path.
    const gas = L + 3260;
    if (this.textures.exists('cm-gas-sign')) {
      // past the pumps, on the island between the station and the warehouse: the price pylon (REG 8.99, MBR 8.98, SAVE 1¢)
      this.lotIsland(gas + 590, gas + 790, { trees: [gas + 640] });
      this.add.image(gas + 735, F - 14, 'cm-gas-sign').setOrigin(0.5, 1).setDepth(0.5);
    } else {
      this.sign(gas + 220, F - 150, 'COSTMORE GAS', 12, CSS.coral);
      this.sign(gas + 220, F - 122, '$8.99 · members $8.98 · save 1¢ a gallon!', 8, CSS.ink, '#F2F0EAdd');
    }
    this.gasPumps(gas, ['leaver', 'car', 'leaver', 'leaver', 'car', 'leaver', 'leaver', 'leaver']); // busy pumps cycle; the rest have somebody pumping
    this.addPickup('coupon', L + 3095, F - 56);
  }

  /**
   * The Costmore foyer: a covered patio between the lot and the warehouse. You come in through an
   * open doorway in a tan block wall (seen at an angle from inside, like the SP entrance, windows with
   * muntins looking back out at the lot), past a big bank of carts, while shoppers push carts straight
   * at you out of it (jump them or time it: one wheel's bad, they wobble). Then the ENTRANCE: a roll-up
   * door, half down, at the other angle (like the SP exit), with the membership checker right inside.
   */
  private costmoreFoyer(x: number, gx: number): void {
    if (!this.textures.exists('cmf-front')) return;
    const H = this.worldHeight, W = 120;
    const back = x + W; // the foyer proper starts past the doorway wall
    // under the roof: the warehouse's block front at the back, the patio's ceiling, light fixtures
    // big muntin windows along it, 50 px apart (and from the sign): Chicago outside, the same dusk view as the lot
    const wins: [number, number][] = [];
    for (const [a, b] of [[FOYER.windowMargin, 270 - FOYER.windowGap], [390 + FOYER.windowGap, gx - back - FOYER.windowMargin]] as const) {
      const w = (b - a - FOYER.windowGap) / 2;
      wins.push([back + a, w], [back + a + w + FOYER.windowGap, w]);
    }
    const winTop = FOYER.windowSill - FOYER.windowH;
    const holes = this.make.graphics({}, false);
    for (const [wx, w] of wins) holes.fillRect(wx, winTop, w, FOYER.windowH);
    this.costmoreLot(back, gx, holes.createGeometryMask());
    const wallMask = holes.createGeometryMask().setInvertAlpha(true);
    this.add.tileSprite(back, 0, gx - back, 176, 'cm-block-tile').setOrigin(0, 0).setDepth(0.02).setMask(wallMask);
    const fr = this.add.graphics().setDepth(0.0225);
    for (const [wx, w] of wins) {
      const h = FOYER.windowH;
      fr.fillStyle(0x96b0c8, 0.16).fillRect(wx, winTop, w, h); // the glass
      fr.lineStyle(1, 0xffffff, 0.3).lineBetween(wx + 6, winTop + h - 24, wx + 16, winTop + 8); // a shine
      fr.fillStyle(0x605650, 1);
      for (let k = 1; k < 3; k++) fr.fillRect(Math.round(wx + (w * k) / 3) - 1, winTop, 2, h); // muntins, three panes across...
      for (let k = 1; k < 3; k++) fr.fillRect(wx, Math.round(winTop + (h * k) / 3), w, 1); // ...three up
      fr.fillStyle(0x423a34, 1).fillRect(wx, winTop, w, 2).fillRect(wx, winTop + h - 2, w, 2).fillRect(wx, winTop, 2, h).fillRect(wx + w - 2, winTop, 2, h);
      fr.fillStyle(0xaaa08c, 1).fillRect(wx - 2, winTop + h, w + 4, 3); // the sill
      fr.fillStyle(0x8c826e, 1).fillRect(wx - 2, winTop + h + 2, w + 4, 1);
    }
    this.add.rectangle((back + gx) / 2, 11, gx - back, 22, 0x4c4856).setDepth(0.021);
    this.add.rectangle((back + gx) / 2, 22, gx - back, 2, 0x34303c).setDepth(0.021);
    for (let lx = back + 50; lx < gx - 20; lx += 90) {
      this.add.rectangle(lx, 24, 22, 3, 0xfff2cc).setDepth(0.022);
      this.add.ellipse(lx, 40, 70, 40, 0xffe8b0, 0.08).setDepth(0.022).setBlendMode(Phaser.BlendModes.ADD);
    }
    // on the wall: muntin windows into the warehouse, two each side of the big welcome sign (hours, rules)
    if (this.textures.exists('cm-welcome')) this.add.image(back + 330, 28, 'cm-welcome').setOrigin(0.5, 0).setDepth(0.0226);
    // the floor: flat tan concrete, graded like the lot's asphalt for depth (it runs on into the warehouse)
    this.concreteFloor(back, gx, 0.03);
    // in the doorway: concrete on your side of the wall's base, the lot's asphalt past it (already there)
    const tri = this.make.graphics({}, false).fillTriangle(x, H, x + W, H - 40, x + W, H);
    this.concreteFloor(x, x + W, 0.031).setMask(tri.createGeometryMask());
    this.add.graphics().setDepth(0.032).lineStyle(1, 0x3a302c, 1).lineBetween(x, H, x + W, H - 40);
    // under the ENTRANCE wall: concrete this side of its base, the store's floor past it
    this.concreteFloor(gx, gx + W, 0.0305); // (the same concrete both sides of its base: the warehouse floor is the foyer's)
    this.add.graphics().setDepth(0.032).lineStyle(1, 0x3a302c, 1).lineBetween(gx, H - 40, gx + W, H);
    this.ground(x, gx + W);
    this.markPlated(x, gx + W);

    // the doorway wall (from inside): near half over you, far half behind, the block corner where it meets the back
    this.add.image(x, 0, 'cmf-back').setOrigin(0, 0).setDepth(0.6);
    this.add.image(x, 0, 'cmf-front').setOrigin(0, 0).setDepth(20.1);
    this.add.image(x + W, 0, 'cm-corner').setOrigin(0.5, 0).setDepth(0.62).setCrop(0, 0, 18, H - 40); // (stands on the back wall's base)
    this.add.image(x, 0, 'cm-pillar-near').setOrigin(0.5, 0).setDepth(20.2);
    this.checkpoint(back + 30);

    // the bank of carts along the back wall, nested in long rows, two deep
    if (this.textures.exists('cm-cart-row')) {
      const rw = this.textures.get('cm-cart-row').getSourceImage().width;
      for (const [y, sc, tint, d, off] of [[170, CARTS.bankScale * 0.84, 0x9e9aa8, 0.0235, 22], [174, CARTS.bankScale * 0.92, 0xbcb8c4, 0.024, 9], [178, CARTS.bankScale, 0xdcd8e0, 0.025, 0]] as const) {
        for (let cx = back + 4 + off; cx < gx - 30; cx += rw * sc - 6) this.add.image(cx, y, 'cm-cart-row').setOrigin(0, 1).setScale(sc).setTint(tint).setDepth(d);
      }
    }
    // shoppers pushing carts out of the bank, straight at you (no tutorial card: it's just dodging)
    // a shopper, the family whose cart gets away from them, another shopper
    this.cartPusher(back + 150, 'single');
    this.cartPusher(back + 330, 'family');
    this.cartPusher(back + 500, 'single');

    // the ENTRANCE: roll-up door, half down, at the other angle; the membership checker's right inside it
    this.add.image(gx, 0, 'cmg-back').setOrigin(0, 0).setDepth(0.6);
    this.add.image(gx, 0, 'cmg-front').setOrigin(0, 0).setDepth(20.1);
    this.add.image(gx, 0, 'cm-corner').setOrigin(0.5, 0).setDepth(0.62).setCrop(0, 0, 18, H - 40);
    this.add.image(gx + W, 0, 'cm-pillar-near').setOrigin(0.5, 0).setDepth(20.2);
    this.foyerDoor = true;
  }

  /** Flat tan concrete from the back of the floor (y 176) to the front, graded for depth like the lot's asphalt. */
  private concreteFloor(x1: number, x2: number, depth: number): Phaser.GameObjects.Graphics {
    const H = this.worldHeight;
    const g = this.add.graphics().setDepth(depth);
    for (let y = 176; y < H; y++) {
      const t = (y - 176) / (H - 176);
      g.fillStyle(Phaser.Display.Color.GetColor(Math.round(186 - 44 * t), Math.round(174 - 44 * t), Math.round(150 - 38 * t)), 1).fillRect(x1, y, x2 - x1, 1);
    }
    return g;
  }

  /** Set when the foyer's ENTRANCE door is drawn: the membership checker uses it as her door frame. */
  private foyerDoor = false;

  /**
   * A cart coming at you out of the cart bank, over and over while you're near: a shopper pulls one
   * out of the line side-on, turns it toward the camera (three steps, so it has some depth), and pushes
   * it straight across your lane and out of the picture. Or ('family') a family sits chatting by the
   * bank, one of them yanks a cart loose, it gets away from them and rolls at you on its own (oops).
   * A different shopper each time. It only hits you while it's crossing your lane; it wobbles.
   */
  private cartPusher(x: number, kind: 'single' | 'family'): void {
    const F = this.floorY;
    const who = ['cm-pusher-a', 'cm-pusher-b', 'cm-pusher-c'].filter((k) => this.anims.exists(k + '-walk'));
    if (!who.length) return;
    let fam: Phaser.GameObjects.Sprite | undefined;
    if (kind === 'family' && this.textures.exists('cm-family')) {
      fam = this.add.sprite(x - 40, F - CARTS.fromUp + 2, 'cm-family', 0).setOrigin(0.5, 1).setScale(CARTS.farScale).setDepth(0.45);
      this.tweens.add({ targets: fam, y: fam.y - 1, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); // chatting away
    }
    // the line of people waiting their turn for a cart: the one at the front steps up, takes a cart and
    // pushes it out (the same person: the line is made of the pushers, standing), the rest shuffle up
    type Waiting = { key: string; m: Phaser.GameObjects.Image; bob: Phaser.Tweens.Tween };
    const line: Waiting[] = [];
    const standing = who.filter((k) => this.textures.exists(k.replace('pusher', 'line')));
    const linePos = (k: number) => x - 40 - k * CARTS.lineGap;
    const lineY = F - CARTS.fromUp + 1;
    const joinLine = (k: number, fadeIn: boolean) => {
      const ahead = line[line.length - 1]?.key;
      const key = Phaser.Utils.Array.GetRandom(standing.filter((w) => w !== ahead && !line.some((l) => l.key === w)).concat()) ?? Phaser.Utils.Array.GetRandom(standing.filter((w) => w !== ahead));
      const m = this.add.image(linePos(k), lineY, key.replace('pusher', 'line'))
        .setOrigin(0.5, 1).setScale(CARTS.farScale).setDepth(0.44 - k * 0.001).setAlpha(fadeIn ? 0 : 1);
      if (fadeIn) this.tweens.add({ targets: m, alpha: 1, duration: 400 });
      const bob = this.tweens.add({ targets: m, y: lineY - 1, duration: 600 + k * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); // fidgeting, waiting
      line.push({ key, m, bob });
    };
    if (kind === 'single') for (let k = 0; k < Math.min(CARTS.lineLength, standing.length); k++) joinLine(k, false);
    let last = -1;
    const go = () => {
      let up: Waiting | undefined;
      if (line.length) {
        up = line.shift()!;
        line.forEach((l, k) => { this.tweens.add({ targets: l.m, x: linePos(k), duration: 500, delay: 260 + k * 90, ease: 'Sine.easeInOut' }); l.m.setDepth(0.44 - k * 0.001); });
        this.time.delayedCall(1100, () => joinLine(line.length, true));
      }
      if (!up) { push(); return; }
      // the front of the line steps up to the bank, then comes out with a cart
      const front = up;
      front.bob.stop(); front.m.y = lineY;
      this.tweens.add({ targets: front.m, x: x - 19, duration: 320, ease: 'Sine.easeInOut', onComplete: () => { front.m.destroy(); push(front.key); } });
    };
    const push = (who_?: string) => {
      const runaway = !!fam;
      let key = 'cm-runcart';
      if (who_) key = who_; // the one who was at the front of the line
      else if (!runaway) {
        let k = Phaser.Math.Between(0, who.length - 1);
        if (k === last && who.length > 1) k = (k + 1) % who.length; // never the same shopper twice in a row
        last = k;
        key = who[k];
      }
      const startX = x - 18;
      const p = this.movers.create(startX, F - CARTS.fromUp, key, 0) as Phaser.Physics.Arcade.Sprite;
      // (the family's cart starts out behind them, and comes out in front once it's turned toward you)
      p.setOrigin(0.5, 1).setScale(CARTS.farScale * (runaway ? 1.25 : 1)).setAlpha(who_ ? 1 : 0).setDepth(runaway ? 0.449 : 0.5).setData('moving', true);
      const body = p.body as Phaser.Physics.Arcade.Body;
      // the cart is the bottom of the drawing: that's what hits you
      if (runaway) body.setSize(p.width * 0.8, p.height * 0.5).setOffset(p.width * 0.1, p.height * 0.48);
      else body.setSize(p.width * 0.6, p.height * 0.32).setOffset(p.width * 0.2, p.height * 0.66);
      body.enable = false;
      // out of the line: pulled out side-on, then turned to face you, 45 degrees at a time
      this.tweens.chain({
        targets: p,
        tweens: [
          { alpha: 1, x: startX + 14, duration: CARTS.pullMs, ease: 'Sine.easeOut' },
          { x: startX + 18, duration: CARTS.turnMs, onStart: () => p.setFrame(1) },
          { x: startX + 18, duration: CARTS.turnMs, onStart: () => p.setFrame(2) },
        ],
        onComplete: () => {
          if (runaway && fam) {
            // it gets away from them
            fam.setFrame(1);
            this.time.delayedCall(140, () => fam && fam.setFrame(2));
            this.floatText(fam.x, fam.y - fam.displayHeight - 4, 'Oops!', CSS.coral);
            this.time.delayedCall(1800, () => fam && fam.setFrame(0));
            p.setDepth(0.46);
          } else p.play(key + '-walk');
          const wob = this.tweens.add({ targets: p, angle: { from: -CARTS.wobble * (runaway ? 2 : 1), to: CARTS.wobble * (runaway ? 2 : 1) }, duration: runaway ? 80 : 110, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
          const ms = runaway ? CARTS.crossMs * 0.7 : CARTS.crossMs; // nobody holding it back
          this.tweens.add({
            targets: p,
            y: F + CARTS.pastUp,
            scale: CARTS.nearScale * (runaway ? 1.1 : 1),
            duration: ms,
            ease: runaway ? 'Quad.easeIn' : 'Linear',
            onUpdate: () => {
              // in your lane: in front of the bank, and solid
              const inLane = p.y > F - 6 && p.y < F + 12;
              if (inLane !== body.enable) body.enable = inLane;
              // crossing your lane it's level with you; once it's hit you, or come on past you, it's in front
              if (p.y > F + 4 || p.getData('ghost')) p.setDepth(11);
              else if (p.y > F - 10) p.setDepth(6);
              body.reset(p.x, p.y);
            },
            onComplete: () => { wob.stop(); p.destroy(); },
          });
          this.tweens.add({ targets: p, alpha: 0, delay: ms - 350, duration: 350 });
        },
      });
    };
    const every = kind === 'family' ? CARTS.familyEveryMs : CARTS.everyMs; // (the family's cart gets away from them less often)
    this.every(every[0], every[1], () => this.near(x, CARTS.activeRange), go);
  }

  /**
   * The TV department (x0–x1): Heavy T on every screen. Two halves:
   *  - TVs: giant TVs hung on the racking, big ones on stands in front of them, small ones on a display
   *    table in front of those (all layered in front of each other); a dim showroom so the screens glow.
   *    The Wide Families roam the floor; pallets of boxed TVs stand in their path: climb them to let a
   *    family pass under you
   *  - electronics: sound (speaker towers pumping to the bass, subs, soundbars) and the Crapple corner
   *    (a backlit wall, white tables of laptops, tablets and phones playing Heavy T too); a dad pushes an
   *    85" box down the floor at you on a flatbed: jump the box, or ride it, and jump him (he costs Cool)
   * The screens show a test pattern until the clips load; loading starts when you pass `preloadAt`.
   */
  private tvDepartment(x0: number, x1: number, preloadAt: number): void {
    const F = this.floorY;
    const wallEnd = x0 + 1000; // (the TVs; electronics after)
    this.standbyTexture();
    // a dim showroom, so the screens glow
    this.add.rectangle((x0 + x1) / 2, 88, x1 - x0 + 80, 176, 0x1c1a26, 0.72).setDepth(0.1);
    for (let k = 0; k < 6; k++) for (const ex of [x0 - 40 - 16 * (k + 1), x1 + 40 + 16 * k]) this.add.rectangle(ex + 8, 88, 16, 176, 0x1c1a26, 0.72 * (1 - (k + 1) / 7)).setDepth(0.1); // (fading in at its ends)
    // steel racking: uprights and orange beams (the TVs on the wall hang from the top beam)
    const rack = this.add.graphics().setDepth(0.15);
    for (let x = x0 - 20; x < x1 + 40; x += 210) rack.fillStyle(0x4e5464, 1).fillRect(x, 0, 6, 176).fillStyle(0x6a7080, 1).fillRect(x, 0, 2, 176);
    for (const y of [22, 150]) rack.fillStyle(0xc0642a, 1).fillRect(x0 - 40, y, x1 - x0 + 80, 4).fillStyle(0x8a4420, 1).fillRect(x0 - 40, y + 3, x1 - x0 + 80, 1);

    const screens: { im: Phaser.GameObjects.Image; feed: number; w: number; h: number }[] = [];
    /** a bare screen (for a device: its frame is drawn over it) */
    const glass = (cx: number, cy: number, w: number, h: number, depth: number) => {
      const im = this.add.image(cx, cy, 'tv-standby').setDisplaySize(w, h).setDepth(depth);
      screens.push({ im, feed: n++ % TV.clips.length, w, h });
    };
    let n = 0;
    const tv = (cx: number, bottom: number, w: number, h: number, depth: number, mount: 'wall' | 'stand' | 'feet') => {
      const lift = mount === 'stand' ? 22 : mount === 'feet' ? 3 : 0;
      const top = bottom - lift - h;
      this.add.ellipse(cx, top + h / 2, w + 16, h + 14, 0x6f90e0, 0.05).setDepth(depth - 0.002).setBlendMode(Phaser.BlendModes.ADD); // the glow
      const g = this.add.graphics().setDepth(depth - 0.001);
      if (mount === 'stand') g.fillStyle(0x24232c, 1).fillRect(cx - 2, top + h, 4, lift).fillRect(cx - 14, bottom - 3, 28, 3);
      if (mount === 'feet') g.fillStyle(0x24232c, 1).fillRect(cx - w * 0.36, bottom - 3, 3, 3).fillRect(cx + w * 0.36 - 3, bottom - 3, 3, 3);
      if (mount === 'wall') g.fillStyle(0x2c2b34, 1).fillRect(cx - 10, 22, 3, top - 22).fillRect(cx + 7, 22, 3, top - 22); // hangers off the beam
      g.fillStyle(0x121117, 1).fillRect(cx - w / 2 - 2, top - 2, w + 4, h + 4); // the bezel
      g.fillStyle(0x3a3946, 1).fillRect(cx - w / 2 - 2, top - 2, w + 4, 1); // its top edge catching the light
      g.fillStyle(0x2a2932, 1).fillRect(cx - 3, top + h + 1, 6, 1); // the logo on the chin
      const feed = n++ % TV.clips.length;
      const im = this.add.image(cx, top + h / 2, 'tv-standby').setDisplaySize(w, h).setDepth(depth);
      screens.push({ im, feed, w, h });
    };

    // ---- the TV wall ----
    this.checkpoint(x0 + 10);
    this.sign(x0 + 410, 8, 'TVs THE SIZE OF YOUR APARTMENT', 10, CSS.coral);
    const wall = [[184, 103], [150, 84], [198, 111], [160, 90], [176, 99]];
    for (let x = x0 + 4, k = 0; x < wallEnd - 40; k++) {
      const [w, h] = wall[k % wall.length];
      tv(x + w / 2, 32 + h + (k % 2) * 8, w, h, 0.2, 'wall');
      x += w + 10;
    }
    const mid = [[112, 63], [96, 54], [124, 70]];
    for (let x = x0 + 60, k = 0; x < wallEnd - 60; x += 168, k++) { const [w, h] = mid[k % mid.length]; tv(x, 176, w, h, 0.3, 'stand'); }
    // the display table across the front, small TVs on it
    const table = this.add.graphics().setDepth(0.39);
    table.fillStyle(0x34323e, 1).fillRect(x0 + 20, 168, wallEnd - x0 - 60, 3).fillStyle(0x24222c, 1).fillRect(x0 + 20, 171, wallEnd - x0 - 60, 14);
    const small = [[64, 36], [52, 29], [72, 40], [58, 33]];
    for (let x = x0 + 50, k = 0; x < wallEnd - 60; x += 82, k++) { const [w, h] = small[k % small.length]; tv(x, 168, w, h, 0.4, 'feet'); }
    this.castIntro(x0 + 60, 'The Wide Family', 'Here for one thing. Leaving with a kayak.');
    this.addPickup('coupon', x0 + 160, 128);

    // pallets of boxed TVs in the families' path: platforms, to get up out of their way
    const BOX: Record<string, [number, number]> = { l: [96, 58], m: [76, 46], s: [58, 36] };
    const stacks: [number, string][] = [[x0 + 240, 'm'], [x0 + 380, 'ls'], [x0 + 520, 'lms'], [x0 + 660, 'lm'], [x0 + 800, 'ls'], [x0 + 930, 'm']];
    const tops: number[] = [];
    for (const [cx, boxes] of stacks) {
      this.add.image(cx, F, 'cm-pallet').setOrigin(0.5, 1).setDepth(0.5);
      let y = F - 8;
      for (const b of boxes) {
        const [, h] = BOX[b];
        this.add.image(cx + (b === 's' ? 6 : b === 'm' ? -4 : 0), y, `cm-tvbox-${b}`).setOrigin(0.5, 1).setDepth(0.5);
        y -= h;
      }
      const w = BOX[boxes[boxes.length - 1]][0];
      this.platform(cx - w / 2 + 2, y, w - 4).setAlpha(0);
      tops.push(y);
    }
    this.addPickup('coupon', stacks[2][0], tops[2] - 14); // (on the tallest)
    this.checkpoint((stacks[1][0] + stacks[2][0]) / 2); // the midpoint, in the gap between two stacks
    // the Wide Families, walking the floor among the pallets
    this.addGroup((onCreate) => new NpcGroup(this, x0 + 330, F, x0 + 150, x0 + 560, onCreate));
    this.addGroup((onCreate) => new NpcGroup(this, x0 + 760, F, x0 + 560, wallEnd - 40, onCreate, 2));

    // ---- electronics: sound, then the Crapple corner ----
    const E = wallEnd, half = E + (x1 - E) / 2;
    this.checkpoint(E + 14);
    this.sign(E + 200, 8, 'SOUND: FEEL IT IN YOUR FILLINGS', 10, CSS.coral);
    // stock up on the racking: boxes on the top beam
    for (let x = E; x < x1 - 30; x += 64) this.add.image(x + 30, 22, Phaser.Utils.Array.GetRandom(['cm-tvbox-s', 'cm-tvbox-m'])).setOrigin(0.5, 1).setScale(0.6).setDepth(0.16).setTint(0x8a8494);
    // the speaker wall: towers on a riser, subs between them, soundbars on a shelf above; the woofers pump to the bass
    const woofers: Phaser.GameObjects.Image[] = [];
    const riser = this.add.graphics().setDepth(0.29);
    riser.fillStyle(0x2a2832, 1).fillRect(E + 20, 164, half - E - 60, 12).fillStyle(0x3a3844, 1).fillRect(E + 20, 164, half - E - 60, 2);
    riser.fillStyle(0x2a2832, 1).fillRect(E + 20, 86, half - E - 60, 4);
    for (let x = E + 40, k = 0; x < half - 50; x += 44, k++) {
      if (k % 3 === 2) {
        this.add.image(x, 164, 'cm-sub').setOrigin(0.5, 1).setDepth(0.3);
        woofers.push(this.add.image(x, 149, 'cm-woofer').setScale(1.5).setDepth(0.301));
      } else {
        const big = k % 2 === 0;
        const sc = big ? 1 : 0.8;
        this.add.image(x, 164, 'cm-speaker-tower').setOrigin(0.5, 1).setScale(sc).setDepth(0.3);
        for (const cy of [26, 48]) woofers.push(this.add.image(x - 0.5 * sc, 164 - (72 - cy) * sc, 'cm-woofer').setScale(sc).setDepth(0.301));
      }
      if (k % 2 === 0) this.add.image(x + 22, 86, 'cm-soundbar').setOrigin(0.5, 1).setDepth(0.3);
    }
    // the beat: woofers thump, a ring goes out from the subs (and the soundbars' lights)
    this.tweens.add({ targets: woofers, scaleX: '*=1.14', scaleY: '*=1.14', duration: 90, yoyo: true, repeat: -1, repeatDelay: 380, ease: 'Quad.easeOut' });

    // the Crapple corner: a backlit white wall with the mark, white tables, devices playing Heavy T
    const cx0 = half + 20, cx1 = x1 - 20;
    this.add.rectangle((cx0 + cx1) / 2, 92, cx1 - cx0, 150, 0x9a9eac).setDepth(0.17);
    this.add.rectangle((cx0 + cx1) / 2, 92, cx1 - cx0 - 8, 142, 0xaeb2be).setDepth(0.171);
    this.add.image((cx0 + cx1) / 2, 30, 'cm-crapple').setOrigin(0.5, 0).setScale(2).setDepth(0.18);
    this.sign(cx0 + 60, 8, 'CRAPPLE: THINK DIFFERENTER', 10, CSS.coral);
    for (let tx = cx0 + 60, k = 0; tx < cx1 - 60; tx += 150, k++) {
      // a long white table, devices along it (screens behind their frames)
      const tbl = this.add.graphics().setDepth(0.35);
      tbl.fillStyle(0xd8c8a8, 1).fillRect(tx - 54, 160, 108, 3).fillStyle(0xf2f2f4, 1).fillRect(tx - 50, 163, 100, 13);
      tbl.fillStyle(0xc8c8cc, 1).fillRect(tx - 50, 175, 100, 1);
      glass(tx - 30, 150, 26, 15, 0.355); this.add.image(tx - 30, 160, 'cm-laptop').setOrigin(0.5, 1).setDepth(0.36);
      glass(tx + 2, 148, 14, 20, 0.355); this.add.image(tx + 2, 160, 'cm-tablet').setOrigin(0.5, 1).setDepth(0.36);
      glass(tx + 22, 152, 7, 12, 0.355); this.add.image(tx + 22, 160, 'cm-phone').setOrigin(0.5, 1).setDepth(0.36);
      glass(tx + 38, 150, 26, 15, 0.355); this.add.image(tx + 38, 160, 'cm-laptop').setOrigin(0.5, 1).setDepth(0.36).setFlipX(k % 2 === 1);
    }
    this.checkpoint(half + 6);
    this.flatbed(E + 10, x1 + 60);

    // ---- the clips: start loading as you pass the membership checker; play while you're near ----
    const vids: Phaser.GameObjects.Video[] = [];
    let loading = false;
    this.tickers.push(() => {
      const px = this.player.x;
      if (!loading && px > preloadAt) {
        loading = true;
        TV.clips.forEach((clip, i) => {
          const key = `tv-feed-${i}`;
          const v = this.add.video(-9999, -9999).setVisible(false);
          v.once(Phaser.GameObjects.Events.VIDEO_TEXTURE, () => {
            this.textures.get(key).setFilter(Phaser.Textures.FilterMode.LINEAR); // smooth, not pixel art: the clash is the joke
            for (const s of screens) if (s.feed === i) s.im.setTexture(key).setDisplaySize(s.w, s.h);
          });
          // (if a clip won't load, its screens just stay on the test pattern)
          v.loadURL(TV.base + clip, true);
          v.saveTexture(key);
          v.play(true);
          vids.push(v);
        });
      }
      if (loading) {
        const near = px > x0 - TV.playRange && px < x1 + TV.playRange;
        for (const v of vids) {
          if (near && v.isPaused()) v.resume();
          else if (!near && v.isPlaying()) v.pause();
        }
      }
    });
  }

  /** A test pattern (SMPTE-ish bars) for the screens until their clip is in. */
  private standbyTexture(): void {
    if (this.textures.exists('tv-standby')) return;
    const c = this.textures.createCanvas('tv-standby', 64, 36)!;
    const ctx = c.getContext();
    ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'].forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(Math.round((i * 64) / 7), 0, Math.ceil(64 / 7), 26); });
    ['#0000c0', '#131313', '#c000c0', '#131313', '#00c0c0', '#131313', '#c0c0c0'].forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(Math.round((i * 64) / 7), 26, Math.ceil(64 / 7), 3); });
    ctx.fillStyle = '#1d1d26'; ctx.fillRect(0, 29, 64, 7);
    c.refresh();
  }

  /** An 85" TV box on a flatbed, pushed down the floor at you (leftward) every few seconds while you're near. */
  private flatbed(xEnd: number, xStart: number): void {
    const F = this.floorY;
    if (!this.textures.exists('cm-flatbed')) return;
    const who = ['wfdad'] // (hands free; a proper flatbed-pushing sprite is a follow-up)
      .filter((w) => this.anims.exists(`shopper-${w}-walk`));
    const go = () => {
      const fb = this.movers.create(xStart, F, 'cm-flatbed') as Phaser.Physics.Arcade.Image;
      fb.setOrigin(0.5, 1).setDepth(6).setData('moving', true);
      const body = fb.body as Phaser.Physics.Arcade.Body;
      body.setSize(112, 30).setOffset(4, 12); // the box and the deck (you can ride on top of it)
      body.setVelocityX(-TV.flatbedSpeed);
      // the dad pushing it: touch him and it costs Cool (jump him; you can't stand on him)
      let pusher: Phaser.Physics.Arcade.Sprite | undefined;
      if (who.length) {
        pusher = this.movers.create(xStart + 74, F, 'shoppers') as Phaser.Physics.Arcade.Sprite;
        pusher.setOrigin(0.5, 1).setDepth(5.9).setFlipX(true).setData('moving', true).setData('noRide', true).play(`shopper-${Phaser.Utils.Array.GetRandom(who)}-walk`);
        (pusher.body as Phaser.Physics.Arcade.Body).setSize(18, 50).setOffset(23, 14).setVelocityX(-TV.flatbedSpeed);
      }
      const tick = () => {
        if (fb.x < xEnd) {
          this.tickers = this.tickers.filter((t) => t !== tick);
          body.enable = false;
          if (pusher) (pusher.body as Phaser.Physics.Arcade.Body).enable = false;
          this.tweens.add({ targets: pusher ? [fb, pusher] : [fb], alpha: 0, duration: 400, onComplete: () => { fb.destroy(); pusher?.destroy(); } });
        }
      };
      this.tickers.push(tick);
    };
    this.every(TV.flatbedEveryMs[0], TV.flatbedEveryMs[1], () => this.near((xEnd + xStart) / 2, 420), go);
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
    if (this.foyerDoor) {
      // the warehouse floor: the foyer's tan concrete, on through the store (painted sections draw over it)
      this.concreteFloor(C + 208, end, 0.001);
      this.markPlated(C + 208, end);
    }
    this.ground(this.foyerDoor ? C + 208 : C, end); // (the foyer already laid the floor up through its ENTRANCE door)
    this.checkpoint(C + 30);

    // the door: the membership checker. Duckwalk past (tutorial).
    // she sits right inside the ENTRANCE door (or her own frame without one); the roll-up door's edge is her frame
    if (this.foyerDoor) this.membershipChecker(C + 88 + 64, true, 76 + 5);
    else this.membershipChecker(C + 220);

    // the TV department: a wall of TVs, pallets of boxed TVs to climb, the demo floor. Heavy T on every screen
    // (the clips start loading as you pass the membership checker). Everything after it moves down the store.
    this.tvDepartment(C + 400, C + 1120 + TV.extra, C + 152);
    C += TV.extra;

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
    const T = TUNE_AISLE, Z = T.focal, HZ = T.horizon;
    type Door = { f: number; base: number; tint: number; pos0: number; w: number; rtH: number; hinge: number; cap: number; side: number; flats: Phaser.GameObjects.Image[]; slices: Phaser.GameObjects.Image[]; angle: () => number };
    const doors: Door[] = [];
    for (const t of tiers) {
      runs.forEach((run, ri) => {
        const keys = t.pick(run);
        if (!keys.every((k) => this.textures.exists(k))) return;
        // each side stops at the end plate's edge (the plate is END px thick, behind the end cap)
        // and, walking normally, a gap short of that: room around the end cap (it closes as the turn starts)
        const p0 = this.layerX(run.from, t.f) + (ri > 0 ? T.plateDepth + T.capGap : 0), p1 = this.layerX(run.to, t.f) - (ri < runs.length - 1 ? T.plateDepth + T.capGap : 0);
        const secs: { key: string; pos: number; w: number; h: number }[] = [];
        // the turning end of the shelving has a steel end post (the end plate grows out of it in the turn)
        const post = this.textures.exists('gondola-upright') ? this.textures.get('gondola-upright').getSourceImage() : undefined;
        const postW = post ? post.width : 0;
        const endsHere = ri < runs.length - 1, startsHere = ri > 0;
        if (post && startsHere) secs.push({ key: 'gondola-upright', pos: p0, w: postW, h: post.height });
        for (let pos = p0 + (post && startsHere ? postW : 0), i = 0; ; i++) {
          const key = keys[i % keys.length];
          const src = this.textures.get(key).getSourceImage();
          if (pos + src.width > p1 - (post && endsHere ? postW : 0)) break;
          secs.push({ key, pos, w: src.width, h: src.height });
          pos += src.width + 1;
        }
        if (!secs.length) return;
        // an aisle that turns at its far end runs right up to the end cap
        if (endsHere) {
          const last = secs[secs.length - 1], slack = p1 - (post ? postW : 0) - (last.pos + last.w);
          for (const sct of secs) sct.pos += slack;
          if (post) secs.push({ key: 'gondola-upright', pos: p1 - postW, w: postW, h: post.height });
        }
        const flats = secs.map((sct) => this.add.image(Math.round(sct.pos), t.base, sct.key).setOrigin(0, 1).setScrollFactor(t.f, 1).setDepth(t.depth).setTint(t.tint));
        secs.sort((a, b) => a.pos - b.pos);
        // the aisle before an end cap is the near face of the shelving it caps (seen until the turn
        // passes 90°); the aisle after it is the far face (seen after 90°)
        const hinges: { cap: number; side: number; angle: () => number }[] = [];
        if (ri < runs.length - 1) { const cap = (run.to + runs[ri + 1].from) / 2; hinges.push({ cap, side: -1, angle: () => this.turnPhiShown(cap) }); }
        if (ri > 0) { const cap = (runs[ri - 1].to + run.from) / 2; hinges.push({ cap, side: 1, angle: () => 180 - this.turnPhiShown(cap) }); }
        if (!hinges.length) return;
        const pos0 = secs[0].pos, w = Math.ceil(secs[secs.length - 1].pos + secs[secs.length - 1].w - pos0);
        const rtH = Math.max(...secs.map((g) => g.h));
        const rt = this.make.renderTexture({ width: w, height: rtH }, false);
        for (const g of secs) rt.draw(g.key, g.pos - pos0, rtH - g.h);
        const tex = `aisle-door-${this.doorTexN++}`; // unique across every set of aisles
        rt.saveTexture(tex);
        const N = Math.ceil(w / 6);
        for (const h of hinges) {
          const slices = Array.from({ length: N }, () => this.add.image(0, 0, tex).setOrigin(0, 0).setDepth(t.depth).setVisible(false));
          doors.push({ f: t.f, base: t.base, tint: t.tint, pos0, w, rtH, hinge: this.layerX(h.cap, t.f), cap: h.cap, side: h.side, flats, slices, angle: h.angle });
        }
      });
    }
    const draw = () => {
      const V = this.cameras.main.worldView.x;
      // an aisle is flat only while no turn at either of its ends has started (angle 0)
      const turning = new Set(doors.filter((d) => d.angle() > 0).map((d) => d.flats));
      for (const d of doors) d.flats.forEach((im) => im.setVisible(!turning.has(d.flats)));
      const half = T.capWidth / 2;
      for (const d of doors) {
        const phi = this.turnPhiShown(d.cap), r = Phaser.Math.DegToRad(phi);
        const bx = Math.cos(r), bz = -Math.sin(r), vx = Math.sin(r), vz = Math.cos(r);
        const th = d.angle();
        if (th <= 0 || th >= 90) { d.slices.forEach((im) => im.setVisible(false)); continue; }
        const hx = this.layerScreen(d.hinge, d.f);
        // a point on this face of the shelving, by its place along the run: out from the end cap's back
        // (u, negative: back along the shelving) and across (v, this face's side of the shelving)
        // the shelving keeps its distance: the round display stands free in the gap, and the shelving
        // (ending at its steel end plate) turns round it
        const close = 0;
        const at = (q: number) => {
          const u = (d.side < 0 ? d.pos0 + q - d.hinge : d.hinge - (d.pos0 + q)) + close;
          const v = d.side * half;
          const x = u * bx + v * vx, z = half + u * bz + v * vz;
          const s = Z / (Z + z);
          return { x: hx + x * s, s };
        };
        const ends = [at(0), at(d.w)];
        if (ends[1].x - ends[0].x < 0.3) { d.slices.forEach((im) => im.setVisible(false)); continue; } // turned away
        const c = Phaser.Display.Color.IntegerToColor(d.tint);
        const shade = 1 - Math.sin(Phaser.Math.DegToRad(th)) * 0.35; // one shade for the whole face: no seams
        const tint = Phaser.Display.Color.GetColor(c.red * shade, c.green * shade, c.blue * shade);
        const N = d.slices.length, du = Math.ceil(d.w / N);
        for (let i = 0; i < N; i++) {
          const u0 = i * du;
          if (u0 >= d.w) { d.slices[i].setVisible(false); continue; }
          const cw = Math.min(du, d.w - u0);
          const A = at(u0), B = at(u0 + cw), s = (A.s + B.s) / 2;
          // heights shrink toward the horizon line where the floor meets the wall
          const top = HZ + (d.base - d.rtH - HZ) * s, bot = HZ + (d.base - HZ) * s;
          const sx = Math.max(0.01, (B.x - A.x) / cw), sy = (bot - top) / d.rtH;
          d.slices[i].setVisible(true).setCrop(u0, 0, Math.min(cw + 1, d.w - u0), d.rtH).setScale(sx, sy).setPosition(V + A.x - u0 * sx, top).setTint(tint);
        }
      }
    };
    draw();
    this.events.on(Phaser.Scenes.Events.UPDATE, draw);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, draw));
  }

  /** The walls the end cap turn swaps between (brick on the aisle 1 side, the front windows after). */
  private turnWalls?: {
    x1: number; x2: number;
    brick: Phaser.GameObjects.TileSprite;
    front: { im: Phaser.GameObjects.TileSprite | Phaser.GameObjects.Image; f: number; x0: number }[];
    corners: Phaser.GameObjects.Graphics;
    brickClip: Phaser.GameObjects.Graphics; frontClip: Phaser.GameObjects.Graphics;
    ghosts: { im: Phaser.GameObjects.TileSprite | Phaser.GameObjects.Image; of: Phaser.GameObjects.TileSprite | Phaser.GameObjects.Image; k: number }[];
  };

  /**
   * The store's front windows: the wall you face once you've come round the end cap. The same brick
   * with big steel-framed windows cut in, Milwaukee Ave outside (the sky, skyline, the L and the block,
   * at their own speeds, the same as out in the lot), and STOLE PAYCHECK in gold leaf, backwards from
   * in here. Hidden until the turn swaps it in. Plus the out-of-focus pane shown mid-turn.
   */
  private frontWindows(x1: number, x2: number, brick: Phaser.GameObjects.TileSprite, mask: Phaser.Display.Masks.GeometryMask): void {
    if (!['bg-sp-windows', 'bg-sp-endwall', 'bg-sky', 'bg-skyline', 'bg-neighborhood'].every((k) => this.textures.exists(k))) return;
    const VW = this.cameras.main.width / this.cameras.main.zoom, H = this.worldHeight;
    const front: { im: Phaser.GameObjects.TileSprite | Phaser.GameObjects.Image; f: number; x0: number }[] = [];
    // the turn clips each wall to its share of the screen; walking normally, each covers the store
    const brickClip = this.make.graphics({}, false), frontClip = this.make.graphics({}, false);
    brickClip.fillRect(x1, 0, x2 - x1, H);
    const frontMask = frontClip.createGeometryMask();
    brick.setMask(brickClip.createGeometryMask());
    void mask;
    const strip = (key: string, f: number, y: number, depth: number) => {
      if (!this.textures.exists(key)) return;
      const x0 = this.layerStart(x1, f) - VW;
      const im = this.add.tileSprite(x0, y, (x2 - x1) * f + VW * 3, this.textures.get(key).getSourceImage().height, key)
        .setOrigin(0, 0).setScrollFactor(f, 1).setDepth(depth).setMask(frontMask).setVisible(false);
      front.push({ im, f, x0 });
    };
    strip('bg-sky', 0.05, 0, 0.01);
    strip('bg-skyline', 0.15, -64, 0.011);
    strip('bg-l-track', 0.32, -14, 0.012);
    strip('bg-neighborhood', 0.45, -14, 0.014);
    strip('bg-sp-windows', 0.55, 0, 0.02);
    // the name on the glass, every fourth window
    const wx0 = this.layerStart(x1, 0.55) - VW, tile = this.textures.get('bg-sp-windows').getSourceImage().width;
    if (this.textures.exists('win-letters'))
      for (let k = 0, x = wx0 + tile / 2; x < wx0 + (x2 - x1) * 0.55 + VW * 3; k++, x += tile)
        if (k % 4 === 2) front.push({ im: this.add.image(Math.round(x), 52, 'win-letters').setOrigin(0.5, 0).setScrollFactor(0.55, 1).setDepth(0.021).setMask(frontMask).setVisible(false), f: 0.55, x0: Math.round(x) });
    // motion blur, the old way: faint trailing copies of each wall, spread by how fast you're turning
    const ghosts: { im: Phaser.GameObjects.TileSprite | Phaser.GameObjects.Image; of: Phaser.GameObjects.TileSprite | Phaser.GameObjects.Image; k: number }[] = [];
    const corners = this.add.graphics().setDepth(0.0215); // where the walls meet: a corner in shadow
    this.turnWalls = { x1, x2, brick, front, corners, brickClip, frontClip, ghosts };
    for (const of of [brick, ...front.filter((o) => o.im instanceof Phaser.GameObjects.TileSprite && ['bg-sp-windows', 'bg-neighborhood'].includes(o.im.texture.key)).map((o) => o.im)]) this.ghostsOf(of);
    let speed = 0, lastT = 0, lastPhi = 0, lastCap = NaN;
    const draw = () => this.drawWalls((ph) => {
      const now = this.time.now, dt = Math.max(1, now - lastT);
      speed = Phaser.Math.Linear(speed, (Math.abs(ph.phi - (ph.capX === lastCap ? lastPhi : ph.phi)) / dt) * 1000, 0.25);
      lastT = now; lastPhi = ph.phi; lastCap = ph.capX;
      return speed;
    });
    this.events.on(Phaser.Scenes.Events.UPDATE, draw);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, draw));
  }

  /** Faint trailing copies of a wall (its motion blur in a turn). */
  private ghostsOf(of: Phaser.GameObjects.TileSprite | Phaser.GameObjects.Image): void {
    const tw = this.turnWalls;
    if (!tw) return;
    for (let k = 1; k <= 3; k++) {
      const im = of instanceof Phaser.GameObjects.TileSprite
        ? this.add.tileSprite(of.x, of.y, of.width, of.height, of.texture.key).setOrigin(0, 0).setScrollFactor(of.scrollFactorX, 1)
        : this.add.image(of.x, of.y, of.texture.key).setOrigin(0, 0);
      im.setDepth(of.depth + 0.0001 * k).setVisible(false).setAlpha(0);
      if (of.mask) im.setMask(of.mask);
      tw.ghosts.push({ im, of, k });
    }
  }

  /**
   * The walls, every frame. Walking normally it's one wall across the store: the brick, then the front
   * windows once you've come round the first end cap, the brick again after the second (each turn is a
   * U-turn). In a turn the room goes round you as one strip, sliding right: the wall you were facing,
   * then what's halfway round (that end cap's own view), then the wall you'll face, each clipped to its
   * share of the screen, with trailing copies for motion blur while you're moving.
   */
  private drawWalls(speedOf: (t: { capX: number; phi: number }) => number): void {
    const tw = this.turnWalls;
    if (!tw) return;
    const T = TUNE_AISLE, V = this.cameras.main.worldView.x, H = this.worldHeight;
    const VWs = this.cameras.main.width / this.cameras.main.zoom, sx = (a: number) => V + a;
    const done = this.turns.filter((t) => this.turnPhiShown(t.capX) >= 180).length;
    const active = this.turns.find((t) => { const p = this.turnPhiShown(t.capX); return p > 0 && p < 180; });
    const setFront = (vis: boolean, off: number) => tw.front.forEach((o) => {
      o.im.setVisible(vis);
      if (o.im instanceof Phaser.GameObjects.TileSprite) o.im.tilePositionX = off; // a turn moves near and far alike
      else o.im.x = o.x0 - off;
    });
    tw.corners.clear();
    for (const t of this.turns) t.middle.setVisible(false);
    tw.brickClip.clear().fillStyle(0xffffff);
    tw.frontClip.clear().fillStyle(0xffffff);
    let blur = 0;
    if (!active) {
      const windows = done % 2 === 1;
      if (windows) tw.frontClip.fillRect(tw.x1, 0, tw.x2 - tw.x1, H);
      else tw.brickClip.fillRect(tw.x1, 0, tw.x2 - tw.x1, H);
      tw.brick.setVisible(!windows).tilePositionX = 0;
      setFront(windows, 0);
      blur = speedOf({ capX: NaN, phi: 0 }) * 0;
    } else {
      const phi = this.turnPhiShown(active.capX), EW = active.middle.width;
      const panMax = VWs + EW, pan = (panMax * phi) / 180;
      // which wall you came from: brick before an even-numbered turn, windows before an odd one
      const fromWindows = this.turns.indexOf(active) % 2 === 1;
      const fromClip = fromWindows ? tw.frontClip : tw.brickClip, toClip = fromWindows ? tw.brickClip : tw.frontClip;
      fromClip.fillRect(sx(pan), 0, VWs + 4, H);
      if (pan - EW > 0) toClip.fillRect(sx(-4), 0, pan - EW + 4, H);
      if (fromWindows) { setFront(true, -pan); tw.brick.setVisible(true).tilePositionX = panMax - pan; }
      else { tw.brick.setVisible(true).tilePositionX = -pan; setFront(true, panMax - pan); }
      active.middle.setVisible(true).setPosition(sx(pan - EW), 0);
      for (const cxs of [pan, pan - EW]) {
        tw.corners.fillStyle(0x1a1410, 0.18).fillRect(sx(cxs - 7), 30, 14, 142);
        tw.corners.fillStyle(0x1a1410, 0.35).fillRect(sx(cxs - 2), 30, 4, 142);
      }
      blur = speedOf({ capX: active.capX, phi });
    }
    // blur by how fast you're turning, not by where you are: stand still and it's sharp
    const st = active ? Phaser.Math.Clamp(blur / 90, 0, 1) : 0;
    for (const g of tw.ghosts) {
      const d = g.k * T.blurMax * st, a = st * [0, 0.42, 0.28, 0.16][g.k]; // trailing behind: to the left
      g.im.setVisible(g.of.visible && a > 0.02).setAlpha(a);
      if (g.im instanceof Phaser.GameObjects.TileSprite && g.of instanceof Phaser.GameObjects.TileSprite) g.im.tilePositionX = g.of.tilePositionX + d;
      else g.im.setPosition(g.of.x - d, g.of.y);
    }
  }

  /**
   * What's in the butcher's cases, alive where it can be. Poultry: farm fresh eggs, a hen laying more
   * of them, and a hen who has just noticed the whole chickens next to her. Beef and pork: steaks,
   * roasts, chops, ribs. Fish: live, tails going, and an octopus pushing at the glass to get out.
   */
  private butcherStock(xs: number[], top: number, depth: number): void {
    const bed = top + 36; // where things sit, inside the glass
    const put = (key: string, x: number, sc = 0.6, y = bed, d = depth) =>
      this.textures.exists(key) ? this.add.image(Math.round(x), y, key).setOrigin(0.5, 1).setScale(sc).setDepth(d) : undefined;
    const [px, mx, fx] = xs;
    // poultry: a wire basket of eggs, the hen laying them, the hen who sees what's next to her, two whole chickens
    const bx = px + 22, by = bed - 1; // the basket, its bottom on the straw
    put('bc-basket-back', bx, 1, by, depth - 0.0005);
    const basket: Phaser.GameObjects.Image[] = [];
    const slot = (n: number) => ({ x: bx - 10 + (n % 6) * 4 + (Math.floor(n / 6) % 2) * 2, y: by - 2 - Math.floor(n / 6) * 3 });
    const egg = (x: number, y: number) => put('bc-egg', x, 0.3, y, depth + 0.0002);
    for (let n = 0; n < 9; n++) { const p = slot(n); const e = egg(p.x, p.y); if (e) basket.push(e); }
    put('bc-basket-front', bx, 1, by, depth + 0.0004);
    const layer = put('bc-hen', px + 52, 0.62, bed - 1);
    const scared = put('bc-hen', px + 74, 0.62, bed - 1);
    put('bc-whole-chicken', px + 94); put('bc-whole-chicken', px + 108, 0.58);
    if (layer) {
      const lay = () => {
        layer.setTexture('bc-hen-lay');
        this.tweens.add({ targets: layer, x: layer.x + 0.8, duration: 70, yoyo: true, repeat: 5 });
        this.time.delayedCall(900, () => {
          layer.setTexture('bc-hen');
          // out it comes behind her, drops to the straw, and rolls over into the basket
          const e = egg(layer.x - 8, bed - 6);
          if (e) {
            if (basket.length >= 14) basket.shift()?.destroy();
            const to = slot(basket.length);
            this.tweens.chain({
              targets: e,
              tweens: [
                { y: bed - 1, duration: 160, ease: 'Bounce.easeOut' },
                { x: bx + 12, angle: -360, duration: 520, ease: 'Sine.in' },
                { x: to.x, y: to.y - 3, angle: -540, duration: 180, ease: 'Quad.out' },
                { y: to.y, duration: 90, ease: 'Bounce.easeOut' },
              ],
            });
            basket.push(e);
          }
          this.time.delayedCall(Phaser.Math.Between(3500, 6500), lay);
        });
      };
      this.time.delayedCall(2000, lay);
    }
    if (scared) {
      const panic = () => {
        // looks over at the whole chickens... and gets it
        scared.setTexture('bc-hen-panic').setFlipX(true);
        this.tweens.add({ targets: scared, x: scared.x + 1.2, duration: 50, yoyo: true, repeat: 9 });
        const bang = this.add.text(scared.x + 2, top + 2, '!', { fontFamily: 'monospace', fontSize: '10px', color: '#e0302a', stroke: '#ffffff', strokeThickness: 2 }).setOrigin(0.5, 0).setDepth(depth + 0.002).setResolution(4);
        const sweat = this.add.circle(scared.x - 6, top + 14, 1.5, 0x7ec8f0).setDepth(depth + 0.002);
        this.tweens.add({ targets: sweat, y: sweat.y + 8, alpha: 0, duration: 700, onComplete: () => sweat.destroy() });
        this.tweens.add({ targets: bang, y: bang.y - 3, duration: 160, yoyo: true, repeat: 2, onComplete: () => bang.destroy() });
        this.time.delayedCall(1200, () => scared.setTexture('bc-hen').setFlipX(false));
        this.time.delayedCall(Phaser.Math.Between(3000, 5500), panic);
      };
      this.time.delayedCall(3200, panic);
    }
    // beef and pork
    ['bc-ribeye', 'bc-roast', 'bc-chops', 'bc-ribs', 'bc-ribeye', 'bc-chops'].forEach((k, i) => put(k, mx + 12 + i * 18.5));
    // fish: live ones flipping their tails, the cold case's regulars, an octopus at the glass
    const fish = [put('bc-trout', fx + 16, 0.62, bed - 3), put('bc-fish2', fx + 40, 0.55, bed - 2), put('bc-trout', fx + 62, 0.58, bed - 3)];
    put('bc-salmon', fx + 84, 0.55); put('bc-shrimp', fx + 104, 0.52); put('bc-crab', fx + 30, 0.42, bed);
    fish.forEach((f, i) => {
      if (!f) return;
      const flop = () => {
        this.tweens.add({ targets: f, angle: { from: -12, to: 12 }, duration: 70, yoyo: true, repeat: Phaser.Math.Between(3, 7), onComplete: () => f.setAngle(0) });
        this.tweens.add({ targets: f, y: f.y - 2, duration: 90, yoyo: true, repeat: 1 });
        this.time.delayedCall(Phaser.Math.Between(1200, 3200), flop);
      };
      this.time.delayedCall(600 + i * 500, flop);
    });
    this.octopus(fx, top, depth + 0.001);
  }

  /**
   * The octopus in the fish case: its head is the drawn sprite, its eight arms are drawn live. Each arm
   * reaches out and grabs a spot on the case (the side walls, the top, the glass in front, where it
   * flattens into a suction pad), holds on, lets go and grabs somewhere else, and the body hauls itself
   * toward whatever it's holding. It never gets out.
   */
  private octopus(fx: number, top: number, depth: number): void {
    if (!this.textures.exists('bc-octopus')) return;
    const L = fx + 52, R = fx + 114, T = top + 7, B = top + 37; // where it can reach: this end of the case
    const HS = 0.75;
    // just the head (the drawn arms take over from the sprite's); its top-left at (x - 7*HS, y)
    const head = this.add.image(fx + 88, top + 9, 'bc-octopus').setOrigin(14.5 / 30, 0).setScale(HS).setDepth(depth + 0.0002);
    head.setCrop(8, 0, 14, 18);
    const g = this.add.graphics().setDepth(depth);
    const pads = this.add.graphics().setDepth(depth + 0.0003); // arms pressed on the glass, in front
    const RED = 0xc84a3c, DARK = 0x6e2018, LIGHT = 0xf0a090;
    type Arm = { ax: number; ay: number; tx: number; ty: number; glass: boolean; phase: number; grip: number };
    const pick = (a: Arm) => {
      const r = Math.random();
      const reach = (lo: number, hi: number) => Phaser.Math.Between(Math.round(lo), Math.round(hi));
      const hx = head.x, hy = head.y + 12;
      if (r < 0.3 && R - hx < 24) { a.tx = R; a.ty = reach(hy - 8, hy + 14); a.glass = false; }      // the end wall, if it's in reach
      else if (r < 0.45) { a.tx = reach(hx - 16, hx + 16); a.ty = T; a.glass = false; }               // the top
      else if (r < 0.6) { a.tx = reach(hx - 20, hx + 20); a.ty = B; a.glass = false; }                // the ice
      else { a.tx = reach(hx - 22, hx + 22); a.ty = reach(T + 3, B - 2); a.glass = true; }            // the glass in front
      a.tx = Phaser.Math.Clamp(a.tx, L, R); a.ty = Phaser.Math.Clamp(a.ty, T, B); a.grip = 0;
    };
    const arms: Arm[] = Array.from({ length: 8 }, (_, i) => {
      const a: Arm = { ax: head.x, ay: head.y + 4, tx: 0, ty: 0, glass: false, phase: i * 0.8, grip: 0 };
      pick(a); a.ax = a.tx; a.ay = a.ty; a.grip = 1;
      return a;
    });
    // now and then an arm lets go and grabs somewhere else
    this.time.addEvent({ delay: 380, loop: true, callback: () => pick(Phaser.Utils.Array.GetRandom(arms)) });
    let t = 0;
    const draw = (_time: number, delta: number) => {
      if (!head.active) return;
      t += delta / 1000;
      // arms slide to their new holds; the body hauls itself toward what it's holding
      let mx = 0, my = 0;
      for (const a of arms) {
        a.ax += (a.tx - a.ax) * 0.12; a.ay += (a.ty - a.ay) * 0.12;
        a.grip = Math.min(1, a.grip + delta / 400);
        mx += a.ax; my += a.ay;
      }
      head.x += (Phaser.Math.Clamp(mx / arms.length, L + 12, R - 8) - head.x) * 0.02;
      head.y += (Phaser.Math.Clamp(my / arms.length - 12, T - 2, B - 22) - head.y) * 0.02;
      const squish = 1 + Math.sin(t * 3) * 0.05;
      head.setScale(HS * squish, HS / squish);
      g.clear(); pads.clear();
      arms.forEach((a, i) => {
        const sx = head.x + (i - 3.5) * 1.3, sy = head.y + 11.5; // out from under the head
        // a curl in the middle of each arm that moves along it
        const cx = (sx + a.ax) / 2 + Math.sin(t * 4 + a.phase) * 3, cy = (sy + a.ay) / 2 + Math.cos(t * 3 + a.phase) * 2 + 2;
        const N = 12;
        const pts = Array.from({ length: N + 1 }, (_, k) => {
          const u = k / N, v = 1 - u;
          return { x: v * v * sx + 2 * v * u * cx + u * u * a.ax, y: v * v * sy + 2 * v * u * cy + u * u * a.ay, r: 1.4 - 0.9 * u };
        });
        for (const p of pts) g.fillStyle(DARK, 1).fillCircle(p.x, p.y, p.r + 0.45);
        for (const p of pts) g.fillStyle(RED, 1).fillCircle(p.x, p.y, p.r);
        for (let k = 4; k < N; k += 3) g.fillStyle(LIGHT, 1).fillCircle(pts[k].x, pts[k].y + 0.6, 0.5); // suckers
        // holding on: pressed flat against the glass (a pad, its suckers showing) or curled on the wall
        if (a.glass && a.grip > 0.5) {
          pads.fillStyle(DARK, 1).fillEllipse(a.ax, a.ay, 4.4, 3.2).fillStyle(RED, 1).fillEllipse(a.ax, a.ay, 3.6, 2.4);
          pads.fillStyle(LIGHT, 1).fillCircle(a.ax - 0.8, a.ay, 0.55).fillCircle(a.ax + 0.9, a.ay + 0.4, 0.55);
        }
      });
    };
    this.tickers.push(draw);
  }

  /** The produce and bakery seen back the way you came (the middle of the aisle 1 turn), as one texture. */
  private behindYou(): string {
    const KEY = 'bg-sp-behind';
    if (this.textures.exists(KEY)) return KEY;
    const need = ['cool-fruit-0', 'cool-greens-0', 'bake-rack-0', 'bake-case-0'];
    if (!need.every((k) => this.textures.exists(k))) return this.textures.exists('bg-sp-endwall') ? 'bg-sp-endwall' : 'bg-sp-brick';
    const w = (k: string) => this.textures.get(k).getSourceImage().width, h = (k: string) => this.textures.get(k).getSourceImage().height;
    // produce on the left, the bakery on the right (it's the end that meets the brick behind aisle 1)
    const row: [string, number][] = [];
    let x = 2;
    for (const k of ['cool-fruit-0', 'cool-greens-0']) { row.push([k, x]); x += w(k) + 6; }
    x += 8;
    const bakeryAt = x;
    for (const k of ['bake-rack-0', 'bake-case-0']) { row.push([k, x]); x += w(k) + 6; }
    const W = x - 4, H = this.worldHeight, BASE = 176;
    const rt = this.make.renderTexture({ width: W, height: H }, false);
    for (let bx = 0; bx < W; bx += w('bg-sp-brick')) rt.draw('bg-sp-brick', bx, 0);
    for (const [k, kx] of row) rt.draw(k, kx, BASE - h(k));
    // the back row in front of them, a little darker: a scale and barrels in produce, bread in the bakery
    const back: [string, number][] = [['back-scale', 60], ['back-bread-0', bakeryAt + 40], ['back-scale', 150]];
    for (const [k, kx] of back) if (this.textures.exists(k)) rt.draw(k, kx, H - 34 - h(k), 1, 0xc9b8a6);
    // the hanging layer, like the real one: lamps at three heights with their light, ferns between,
    // the section signs over each section
    const TOP = 30;
    if (this.textures.exists('hang-lamp'))
      [36, 176, 262, 300, 436].forEach((lx, i) => {
        if (lx > W - 6) return;
        const rimY = TOP + 44 + [0, 18, 9][i % 3];
        if (this.textures.exists('hang-glow')) {
          const glow = this.make.image({ x: lx, y: rimY - 6, key: 'hang-glow' }, false).setOrigin(0.5, 0).setBlendMode(Phaser.BlendModes.ADD);
          rt.draw(glow); glow.destroy();
        }
        const lamp = this.make.image({ x: lx, y: rimY + 6, key: 'hang-lamp' }, false).setOrigin(0.5, 1);
        lamp.setCrop(0, lamp.height - (rimY + 6 - TOP), lamp.width, rimY + 6 - TOP);
        rt.draw(lamp); lamp.destroy();
      });
    for (const [k, fx] of [['hang-fern-0', 220], ['hang-fern-1', 380]] as [string, number][])
      if (this.textures.exists(k) && fx < W - 10) {
        const fern = this.make.image({ x: fx, y: TOP, key: k }, false).setOrigin(0.5, 0);
        rt.draw(fern); fern.destroy();
      }
    for (const [k, cx] of [['sign-produce', bakeryAt / 2 - 20], ['sign-bakery', (bakeryAt + W) / 2 + 30]] as [string, number][])
      if (this.textures.exists(k)) rt.draw(k, Math.round(cx - w(k) / 2), 24);
    rt.saveTexture(KEY);
    return KEY;
  }

  /** How far round each end cap you've come: 0 in the aisle before it, 180 in the aisle after. */
  private turnPhis = new Map<number, number>();
  private doorTexN = 0;
  /** The end caps you turn round, in order, with what you see halfway round each. */
  private turns: { capX: number; middle: Phaser.GameObjects.Image }[] = [];
  /** The turn at an end cap as drawn: smooth, or snapped to a set of angles like hand-drawn frames. */
  private turnPhiShown(capX: number): number {
    const phi = this.turnPhis.get(capX) ?? 0, steps = TUNE_AISLE.turnSteps;
    return steps > 0 ? Math.round(phi / (180 / steps)) * (180 / steps) : phi;
  }
  private storeFloor?: Phaser.GameObjects.TileSprite;

  /**
   * Turning the corner at the end of an aisle. The end cap is a D-shaped pyramid of Mountain Doo (cases,
   * then cases, then cans) on the end of the shelving, its flat back against the shelving's steel end
   * plate, the sign standing on posts along that back. Walk up to it and the camera locks with Heavy T
   * in the middle; walking on turns the end cap and the shelving together, 180°: the end cap comes
   * round (side, front with the sign, other side), the aisle you were in swings away round the plate's
   * near edge and the next one swings in round its far edge. Then the camera lets go. It is always
   * drawn as if from straight in front, so you never see its back. A clear breather: nothing to jump
   * on, nobody about, nothing hanging overhead but the one fern over the end cap, and anyone chasing
   * you lets it go.
   */
  private turnCorner(capX: number, o: { tiers: string[]; sign: string; panel: string; middle: string; top?: number }): boolean {
    const tierKeys = o.tiers, signKey = o.sign, panelKey = o.panel;
    if (![...tierKeys, signKey, panelKey].every((k) => this.textures.exists(k))) return false;
    // what's halfway round this one (the room turns as a strip: see drawWalls)
    const middle = this.add.image(0, 0, o.middle).setOrigin(0, 0).setDepth(0.02).setVisible(false);
    this.turns.push({ capX, middle });
    this.turns.sort((a, b) => a.capX - b.capX);
    this.ghostsOf(middle);
    const T = TUNE_AISLE, F = this.floorY, VPY = 118, Z = T.focal;
    const tex = (k: string) => this.textures.get(k).getSourceImage() as { width: number; height: number };
    const sign = tex(signKey), panel = tex(panelKey);
    const postH = this.textures.exists('gondola-upright') ? tex('gondola-upright').height : panel.height;
    const half = T.capWidth / 2;
    // the pyramid: each tier a D (straight sides, then a rounded front), smaller and higher than the last
    let y0 = F, depth = 0.488;
    const tiers = tierKeys.map((key, k) => {
      const t = tex(key), sc = [1, 0.78, 0.56][k];
      const W = T.capWidth * sc, D = T.capBulge * sc;
      // two D's back to back: a round display standing free, the same from either aisle
      const half: { u: number; v: number }[] = [];
      for (let i = 0; i <= T.capFacets; i++) {
        const a = -Math.PI / 2 + (Math.PI * i) / T.capFacets;
        half.push({ u: T.capStraight * sc + (D - T.capStraight * sc) * Math.cos(a), v: (W / 2) * Math.sin(a) });
      }
      const prof = [...half, ...half.map((p) => ({ u: -p.u, v: p.v })).reverse()];
      const ring = [...prof, prof[0]];
      const faces = ring.slice(0, -1).map((p, i) => ({ p, q: ring[i + 1], len: Math.hypot(ring[i + 1].u - p.u, ring[i + 1].v - p.v) })).filter((f) => f.len > 0.5);
      let acc = 0;
      const arcAt = faces.map((f) => { const a0 = acc; acc += f.len; return a0; });
      const pools = faces.map((f) => Array.from({ length: Math.max(2, Math.ceil(f.len / 4)) }, () => this.add.image(0, 0, key).setOrigin(0, 0).setDepth(depth).setVisible(false)));
      const top = this.add.graphics().setDepth(depth + 0.001);
      depth += 0.002;
      const tier = { key, tw: t.width, th: t.height, yBot: y0, yTop: y0 - t.height, prof, faces, arcAt, pools, top };
      y0 -= t.height;
      return tier;
    });
    const stackTop = y0;
    const strips = (key: string, n: number, d: number) => Array.from({ length: n }, () => this.add.image(0, 0, key).setOrigin(0, 0).setDepth(d).setVisible(false));
    const signPool = strips(signKey, 1, 0.47), panelPool = strips(panelKey, 16, 0.46); // the sign in one piece: strips double up its lettering
    const posts = this.add.graphics().setDepth(0.475);
    // the fern over the end cap, in front of the plate, turns with it (the only thing hanging in view
    // during the turn): a pot on three ropes and fronds all the way round, each drawn by where it is
    // facing, so it really turns: side fronds full length, front and back ones end-on, back ones in shade
    const fernOk = ['fern-pot', 'fern-frond-long', 'fern-frond-mid', 'fern-frond-up'].every((k) => this.textures.exists(k));
    const HOOK = 33, RIM = 66, PR = 6;
    const pot = fernOk ? this.add.image(capX, RIM - 1, 'fern-pot').setOrigin(0.5, 0).setDepth(0.5) : undefined;
    const ropes = this.add.graphics().setDepth(0.5005);
    const kinds: [string, number, number][] = [['fern-frond-long', 8, 0], ['fern-frond-mid', 8, 0], ['fern-frond-long', 8, 0], ['fern-frond-up', 10, 1]];
    const fronds = fernOk ? Array.from({ length: 20 }, (_, i) => {
      const [key, oy, up] = kinds[i % kinds.length];
      const im = this.add.image(0, 0, key).setOrigin(0, oy / this.textures.get(key).getSourceImage().height);
      return { im, a0: i * (360 / 20) + (i % 3) * 5, up };
    }) : [];
    let sway = 0;

    const draw = () => {
      const V = this.cameras.main.worldView.x;
      const phi = this.turnPhiShown(capX), r = Phaser.Math.DegToRad(phi);
      const bx = Math.cos(r), bz = -Math.sin(r), vx = Math.sin(r), vz = Math.cos(r); // out of the front; along the back
      // seen from straight in front of the end cap, wherever the camera is: never its back
      const proj = (u: number, v: number, y: number) => {
        const x = u * bx + v * vx, z = half + u * bz + v * vz, s = Z / (Z + z);
        return { x: capX + x * s, y: VPY + (y - VPY) * s, s };
      };
      // one flat textured surface from (a) to (b), between two heights, drawn in overlapping strips
      const surface = (pool: Phaser.GameObjects.Image[], tw: number, th: number, a: { u: number; v: number }, b: { u: number; v: number }, yTop: number, yBot: number, tint: number, u0 = 0, uLen = tw, hy = VPY) => {
        const P = proj(a.u, a.v, yBot), Q = proj(b.u, b.v, yBot);
        if (Q.x - P.x < 0.3) { pool.forEach((im) => im.setVisible(false)); return; } // turned away from you
        const n = pool.length;
        pool.forEach((im, i) => {
          const t0 = i / n, t1 = (i + 1) / n;
          const A = proj(a.u + (b.u - a.u) * t0, a.v + (b.v - a.v) * t0, yBot), B = proj(a.u + (b.u - a.u) * t1, a.v + (b.v - a.v) * t1, yBot);
          const s = (A.s + B.s) / 2, yT = hy + (yTop - hy) * s, yB = hy + (yBot - hy) * s;
          const c0 = Math.floor(u0 + uLen * t0) % tw, cw = Math.max(1, Math.min(Math.ceil(uLen / n), tw - c0));
          const sx = (B.x - A.x) / cw;
          im.setVisible(true).setCrop(c0, 0, Math.min(cw + 1, tw - c0), th).setScale(sx, (yB - yT) / th).setPosition(A.x - c0 * sx, yT).setTint(tint);
        });
      };
      // the shelving's steel end plate, the end cap's back against it
      const endU = -(T.capGap + T.plateDepth); // the shelving's end, back across the gap
      // it belongs to the shelving, so it stands on the shelving's floor line, as tall as its end posts,
      // and recedes like the shelving does (toward the floor/wall line)
      surface(panelPool, panel.width, panel.height, { u: endU, v: -half }, { u: endU, v: half }, T.plateBase - postH, T.plateBase, 0xd8d4d0, 0, panel.width, T.horizon);
      // walking normally the plate would be a sliver drifting against the shelving: it fades in with the turn
      const plateA = Phaser.Math.Clamp(Math.sin(r) * 5, 0, 1);
      panelPool.forEach((im) => im.setAlpha(plateA));
      const sTop = stackTop - T.signLift - sign.height, sBot = stackTop - T.signLift, sv = sign.width / 2;
      // the sign is a thin board on two dowels: from either aisle you see its edge and the dowels,
      // halfway round its face. The far dowel first, then the near one.
      const ST = T.signThick / 2;
      posts.clear();
      const dowels = [-(sv - 6), sv - 6].map((pv) => ({ a: proj(0, pv, stackTop), b: proj(0, pv, sBot) })).sort((m, n) => m.a.s - n.a.s);
      for (const dw of dowels) {
        posts.lineStyle(Math.max(1.5, 2 * dw.a.s), 0x6e4a2e, 1).lineBetween(dw.a.x, dw.a.y, dw.b.x, dw.b.y);
        posts.lineStyle(1, 0x9a744a, 1).lineBetween(dw.a.x - 0.5, dw.a.y, dw.b.x - 0.5, dw.b.y);
      }
      for (const [pu, qu, ev] of [[-ST, ST, -sv], [ST, -ST, sv]] as const) {
        const P0 = proj(pu, ev, sTop), Q0 = proj(qu, ev, sTop), Q1 = proj(qu, ev, sBot), P1 = proj(pu, ev, sBot);
        if (Q0.x - P0.x < 0.2) continue; // this edge faces away
        const quad = [P0, Q0, Q1, P1].map((c) => new Phaser.Math.Vector2(c.x, c.y));
        posts.fillStyle(0xe6e0d0, 1).fillPoints(quad, true).lineStyle(1, 0x8a8478, 1).strokePoints(quad, true);
      }
      surface(signPool, sign.width, sign.height, { u: ST, v: -sv }, { u: ST, v: sv }, sTop, sBot, 0xffffff);
      // the pyramid, bottom tier up: its faces lit from the front, then its top
      for (const tr of tiers) {
        tr.faces.forEach((f, fi) => {
          const nu = (f.q.v - f.p.v) / f.len, nv = -(f.q.u - f.p.u) / f.len; // outward, in the end cap's frame
          const light = Phaser.Math.Clamp(0.62 + 0.45 * -(nu * bz + nv * vz), 0.5, 1.05);
          const tint = Phaser.Display.Color.GetColor(Math.min(255, 240 * light), Math.min(255, 236 * light), Math.min(255, 228 * light));
          surface(tr.pools[fi], tr.tw, tr.th, f.p, f.q, tr.yTop, tr.yBot, tint, tr.arcAt[fi], f.len);
        });
        const ring = tr.prof.map((p) => proj(p.u, p.v, tr.yTop)).map((p) => new Phaser.Math.Vector2(p.x, p.y));
        tr.top.clear().fillStyle(o.top ?? 0x2c4a26, 1).fillPoints(ring, true).lineStyle(1, 0x1a2c16, 1).strokePoints(ring, true);
      }
      void V;
      if (pot) {
        sway += 0.02;
        const lean = Math.sin(sway) * 0.6; // a little sway on the ropes
        ropes.clear().fillStyle(0xd8d8d8, 1).fillCircle(capX, HOOK - 2, 1.5);
        for (let k = 0; k < 3; k++) {
          const a = Phaser.Math.DegToRad(k * 120 + phi);
          ropes.lineStyle(1, Math.cos(a) > 0 ? 0x8a7050 : 0xc4a47b, 1).lineBetween(capX, HOOK, capX + lean + PR * Math.sin(a), RIM + 2 + Math.cos(a));
        }
        pot.setX(capX + lean);
        for (const f of fronds) {
          const a = Phaser.Math.DegToRad(f.a0 + phi), sx = Math.sin(a), back = Math.cos(a) > 0; // +cos: the far side
          const k = Math.max(0.14, Math.abs(sx)) * (f.up ? 0.9 : 1);
          f.im.setPosition(capX + lean + PR * sx * 0.9, RIM + 2 + Math.cos(a) * 1.5 - (f.up ? 1 : 0))
            .setScale(k * Math.sign(sx || 1), f.up ? 1 : 0.85 + 0.15 * Math.abs(sx))
            .setDepth(back ? 0.4995 : 0.501).setTint(back ? 0x8a948a : 0xffffff);
        }
      }
    };

    // the turn itself: lock the camera on Heavy T at the end cap; walking turns the end cap instead
    let locked = false, prevX = NaN; // the level is built before Heavy T exists
    const cam = this.cameras.main;
    const lock = () => {
      locked = true;
      this.enterSetPiece();
      cam.stopFollow();
      cam.pan(capX, cam.midPoint.y, 250, 'Sine.easeInOut');
    };
    const unlock = () => {
      locked = false;
      this.leaveSetPiece();
      cam.startFollow(this.player, true, 0.12, 0.12, 0, 0);
    };
    this.tickers.push(() => {
      const p = this.player;
      if (Number.isNaN(prevX)) prevX = p.x;
      if (!locked) {
        if (p.x > capX + 24) this.turnPhis.set(capX, 180); // came back from a checkpoint in the next aisle
        else if (p.x < capX - 24) this.turnPhis.set(capX, 0);
        const ph = this.turnPhis.get(capX) ?? 0;
        if ((ph < 180 && prevX < capX && p.x >= capX) || (ph > 0 && prevX > capX && p.x <= capX)) lock();
      }
      if (locked) {
        // this frame's step (physics has moved the body, Heavy T catches up after this)
        const b = p.body as Phaser.Physics.Arcade.Body;
        const dx = b.position.x - b.prev.x;
        const ph = Phaser.Math.Clamp((this.turnPhis.get(capX) ?? 0) + (dx / T.turnDistance) * 180, 0, 180);
        this.turnPhis.set(capX, ph);
        if (this.storeFloor) this.storeFloor.tilePositionX += dx; // the floor slides under him
        if ((ph >= 180 && dx > 0) || (ph <= 0 && dx < 0)) unlock();
        else b.position.x = b.prev.x + (capX - p.x); // he walks in place, right at the end cap
      }
      prevX = p.x;
    });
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
  private hangingLayer(x1: number, x2: number, signs: { key: string; x: number }[], clear: number[] = [], clearRanges: [number, number][] = []): void {
    if (!this.textures.exists('hang-lamp')) return;
    const f = 0.85, TOP = 30;
    const mask = this.make.graphics({}, false).fillRect(x1, 0, x2 - x1, this.worldHeight).createGeometryMask();
    const signAt = signs.map((sg) => sg.x).concat(clear); // nothing hangs in front of these
    let i = 0;
    for (let x = x1 + 30; x < x2 + 60; x += 58, i++) {
      if (signAt.some((sx) => Math.abs(sx - x) < 70)) continue; // room for the signs
      if (clearRanges.some(([a, b]) => x >= a && x <= b)) continue; // kept out of view (a corner turn)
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
    const brick = this.add.tileSprite(this.layerStart(x1, WALL_F) - VW, 0, (x2 - x1) * WALL_F + VW * 3, this.worldHeight, 'bg-sp-brick')
      .setOrigin(0, 0).setScrollFactor(WALL_F, 1).setDepth(0.02).setMask(mask);
    this.frontWindows(x1, x2, brick, mask);
    this.storeFloor = this.add.tileSprite(x1, BASE, x2 - x1, this.worldHeight - BASE, 'floor-sp').setOrigin(0, 0).setDepth(0.03);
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
  private entrance(x: number, exit = false): void {
    if (!this.textures.exists('door-front')) return;
    const W = 120, H = this.worldHeight;
    // the exit is the same doorway the other way round: mirrored about its middle, the store on the left
    const m = (px: number) => (exit ? x + W - (px - x) : px);
    // the floor under the doorway: store floor on your side of the wall's base, sidewalk past it
    // (the store's own floor texture, continued up to the angled base of the wall)
    const tri = this.make.graphics({}, false).fillTriangle(m(x), H, m(x + W), H - 40, m(x + W), H);
    this.add.tileSprite(x, H - 40, W, 40, 'floor-sp').setOrigin(0, 0).setDepth(0.031).setMask(tri.createGeometryMask());
    this.add.graphics().setDepth(0.032).lineStyle(1, 0x3a302c, 1).lineBetween(m(x), H, m(x + W), H - 40);
    // the corner where this wall meets the store's back wall: the building starts (or ends) here
    if (this.textures.exists('sp-corner')) this.add.image(m(x + W), 0, 'sp-corner').setOrigin(0.5, 0).setDepth(0.62).setFlipX(exit);
    // and the near end of the wall, so it has some thickness to walk through (in front of you)
    if (this.textures.exists('sp-pillar-near')) this.add.image(m(x), 0, 'sp-pillar-near').setOrigin(0.5, 0).setDepth(20.2).setFlipX(exit);
    this.add.image(x, 0, 'door-back').setOrigin(0, 0).setDepth(0.6).setFlipX(exit);
    const left = this.add.image(x, 0, 'door-panel-l').setOrigin(0, 0).setDepth(20).setFlipX(exit);
    const right = this.add.image(x, 0, 'door-panel-r').setOrigin(0, 0).setDepth(0.61).setFlipX(exit);
    this.add.image(x, 0, 'door-front').setOrigin(0, 0).setDepth(20.1).setFlipX(exit);
    const SLIDE = 0.17; // of the wall's length
    const s = exit ? -1 : 1; // which way along the wall the near panel slides
    let open = false;
    const check = () => {
      const want = Math.abs(this.player.x - (x + W / 2)) < 95;
      if (want === open) return;
      open = want;
      this.tweens.killTweensOf([left, right]);
      const dx = open ? W * SLIDE : 0, dy = open ? 40 * SLIDE : 0;
      this.tweens.add({ targets: left, x: x - s * dx, y: dy, duration: 360, ease: 'Sine.easeInOut' });
      this.tweens.add({ targets: right, x: x + s * dx, y: -dy, duration: 360, ease: 'Sine.easeInOut' });
    };
    this.events.on(Phaser.Scenes.Events.UPDATE, check);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, check));
    if (exit) this.outsideTheExit(x + W, this.costmoreFrom, x);
  }

  /**
   * What you see through the exit doors and step out onto: the evening sky, the skyline and the street
   * (at the lot's speeds) and a sidewalk, until the Costmore lot takes over. From `glassX` the store's
   * wall stops, so this shows through the glass.
   */
  private outsideTheExit(x1: number, x2: number, glassX: number): void {
    const VW = this.cameras.main.width / this.cameras.main.zoom, H = this.worldHeight;
    const mask = this.make.graphics({}, false).fillRect(glassX, 0, x2 - glassX, H).createGeometryMask();
    void VW;
    // the sidewalk out front, slabs running across
    const sw = this.add.graphics().setDepth(0.0135).setMask(mask);
    for (let y = 166; y < H; y++) {
      const t = (y - 166) / (H - 166);
      // (at dusk, like the lot it opens onto)
      sw.fillStyle(Phaser.Display.Color.GetColor(Math.round(132 - 40 * t), Math.round(126 - 40 * t), Math.round(140 - 40 * t)), 1).fillRect(glassX, y, x2 - glassX, 1);
      if ((y - 166) % 9 === 8) sw.fillStyle(0x5e5a68, 1).fillRect(glassX, y, x2 - glassX, 1);
    }
    void x1;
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
      // the curb runs up and to the right at the door wall's own angle (3 across for every 1 up), so the
      // sidewalk lies square in front of the doors
      const curbAt = (y: number) => carsTo + 20 - (y - top) * 3;
      for (let y = top; y < bot; y++) {
        const t = (y - top) / (bot - top);
        const cx = curbAt(y);
        sw.fillStyle(Phaser.Display.Color.GetColor(Math.round(184 - 40 * t), Math.round(176 - 40 * t), Math.round(168 - 36 * t)), 1).fillRect(cx, y, x2 - cx, 1);
        sw.fillStyle(0xd8d0c4, 1).fillRect(cx, y, 3, 1);          // the curb's lit top
        sw.fillStyle(0x5e5650, 1).fillRect(cx - 1, y, 1, 1);      // its shadow on the asphalt
        if ((y - top) % 9 === 8) sw.fillStyle(0x8a8078, 1).fillRect(cx + 3, y, x2 - cx - 3, 1); // slab joints, running across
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
  /**
   * The Costmore lot in layers, at Clybourn & Diversey at dusk (world x1–x2): the evening sky 0.05, the
   * skyline 0.15 (dimmed for the hour), the block across the lot 0.45 (river lofts, Lathrop Homes, the
   * Diversey bridge over the North Branch, BEST BYE, the street sign), dusk asphalt, and the lot's lights
   * (0.8) just come on, each with its warm pool on the asphalt.
   */
  private costmoreLot(x1: number, x2: number, through?: Phaser.Display.Masks.GeometryMask): boolean {
    if (!['bg-sky-dusk', 'bg-clybourn', 'bg-skyline'].every((k) => this.textures.exists(k))) return false;
    const VW = this.cameras.main.width / this.cameras.main.zoom, H = this.worldHeight;
    // (`through`: only seen through these openings, e.g. the foyer's windows)
    const mask = through ?? this.make.graphics({}, false).fillRect(x1, 0, x2 - x1, H).createGeometryMask();
    const strip = (key: string, f: number, y: number, depth: number, tint?: number) => {
      const t = this.add.tileSprite(this.layerStart(x1, f) - VW, y, (x2 - x1) * f + VW * 3, this.textures.get(key).getSourceImage().height, key)
        .setOrigin(0, 0).setScrollFactor(f, 1).setDepth(depth).setMask(mask);
      if (tint !== undefined) t.setTint(tint);
    };
    strip('bg-sky-dusk', 0.05, 0, 0.01);
    strip('bg-skyline', 0.15, -64, 0.011, 0x8c88c4);
    strip('bg-clybourn', 0.45, -14, 0.014);
    // the asphalt, darker toward you, a little of the dusk on it far off
    const g = this.add.graphics().setDepth(0.013).setMask(mask);
    for (let y = 166; y < H; y++) {
      const t = (y - 166) / (H - 166);
      g.fillStyle(Phaser.Display.Color.GetColor(Math.round(96 - 46 * t), Math.round(88 - 44 * t), Math.round(104 - 46 * t)), 1).fillRect(x1, y, x2 - x1, 1);
    }
    // the lot's lights, just come on: standing along the far edge of the asphalt, behind the parked rows
    if (this.textures.exists('cm-lightpole')) {
      const f = 0.7, sc = 0.62, base = 169;
      for (let x = x1 + 140; x < x2 - 60; x += 250) {
        const L = this.layerX(x, f);
        this.add.ellipse(L, base + 1, 70, 7, 0xffa860, 0.2).setScrollFactor(f, 1).setDepth(0.0135).setBlendMode(Phaser.BlendModes.ADD).setMask(mask);
        this.add.image(L, base, 'cm-lightpole').setOrigin(0.5, 1).setScale(sc).setScrollFactor(f, 1).setDepth(0.016).setMask(mask);
        for (const hx of [-14, 12]) this.add.image(L + hx * sc, base - 125 * sc, 'cm-lightglow').setOrigin(0.5, 0).setScale(sc).setScrollFactor(f, 1).setDepth(0.0161).setBlendMode(Phaser.BlendModes.ADD).setMask(mask);
      }
    }
    if (!through) this.markPlated(x1, x2);
    return true;
  }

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
