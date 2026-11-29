import { BaseLevel } from './BaseLevel';
import { AppShopper, CartSwerver, Npc, NpcGroup } from '../entities/Npc';
import { CSS, PALETTE } from '../config/palette';

/**
 * Level 1: Bulk Run (Costmore).
 * Greybox layout: parking lot → Aisle A (App Shopper) → free samples → Aisle 7 (the Wide Family)
 * → carts (Cart Swervers) → registers → exit. Mini-boss and boss come in a later build.
 *
 * Platform reach: Heavy T's jump apex is ~76 px, so from the floor (y 200) he can land on y 140.
 * Higher shelves (y 110 and up) must be chained from a y 140 shelf.
 */
export class Level1Scene extends BaseLevel {
  readonly levelName = 'Level 1: Bulk Run';
  readonly worldWidth = 3400;

  constructor() {
    super('Level1');
  }

  protected buildLevel(): void {
    const F = this.floorY;

    // ---------- backdrop ----------
    // parking lot
    this.add.rectangle(280, F - 60, 560, 120, 0xdfe3ea).setDepth(0);
    for (const x of [90, 300, 470]) {
      this.add.rectangle(x, F - 12, 70, 22, 0x9aa3b5).setDepth(0).setAlpha(0.6);
      this.add.rectangle(x, F - 28, 44, 14, 0x9aa3b5).setDepth(0).setAlpha(0.6);
    }
    this.sign(150, F - 70, 'COSTMORE PARKING\n(good luck)', 9, CSS.ink);
    // store facade
    this.add.rectangle(3000 / 2 + 600, F - 80, 2800, 160, 0xe9e5da).setDepth(0);
    this.add.rectangle(590, F - 90, 60, 180, PALETTE.blue).setDepth(0);
    this.sign(590, F - 150, 'COSTMORE', 16, CSS.coral, CSS.ink);
    this.sign(590, F - 120, 'members\nonly-ish', 8, CSS.paper);
    // shelving units in the background, every 150 px
    for (let x = 680; x < 3150; x += 150) {
      this.add.rectangle(x + 55, F - 50, 110, 100, PALETTE.shelf).setDepth(0).setAlpha(0.25);
      for (let y = F - 95; y < F; y += 25) this.add.rectangle(x + 55, y, 110, 2, PALETTE.shelfDark).setDepth(0).setAlpha(0.3);
    }

    // ---------- ground ----------
    this.ground(0, 560, 0x5d6168);
    for (let x = 40; x < 540; x += 60) this.add.rectangle(x, F + 8, 24, 2, 0xf2c230).setDepth(3);
    this.ground(560, this.worldWidth);

    // ---------- parking lot: dibs chairs ----------
    this.addHazard(240, F, 14, 14, 0x7fb3d5, 'dibs');
    this.addHazard(410, F, 14, 14, 0xe07a5f, 'DIBS.');

    // ---------- store entrance: a low hanging display, duckwalk under it or bonk it ----------
    this.hangingSign(615, 'HOLIDAY\nSAVINGS');
    this.checkpoint(680);

    // ---------- Aisle A: the App Shopper ----------
    this.sign(760, F - 108, 'AISLE A: SNACKS (x 48)', 8, CSS.ink);
    this.addNpc(new AppShopper(this, 900, F, 680, 1120));
    this.platform(720, 140, 100);
    this.platform(900, 110, 90);
    this.platform(1060, 140, 80);
    this.addPickup('coffee', 770, 130);
    this.addPickup('ingredient', 945, 98);

    // ---------- Free samples ----------
    this.sign(1360, F - 110, 'FREE SAMPLES', 12, CSS.coral);
    // good station: the sample crowd stands in front of it, so get past them (excuse me) or hop onto the counter
    this.station(1310, 'cheesecake bites!');
    this.addPickup('goodSample', 1310, F - 50);
    this.addNpc(new Npc(this, 1238, F, { texture: 'npc', minX: 1238, maxX: 1238, speed: 0 }));
    this.addNpc(new Npc(this, 1264, F, { texture: 'family', minX: 1264, maxX: 1264, speed: 0 }));
    // gross station (tells: flies, and the sign)
    // the tray sits right at chest height: no jumping past it, duckwalk under it
    this.station(1440, 'sugar-free eggnog\n(sorry)  ↓ duck');
    this.addPickup('grossSample', 1440, F - 50);
    this.platform(1470, 140, 60);
    this.addPickup('ingredient', 1500, 128);
    // hot dog combo, the price never changes
    this.station(1590, 'HOT DOG + SODA\n$1.50 since forever');
    this.addPickup('hotDog', 1590, F - 48);

    this.checkpoint(1665);

    // ---------- Aisle 7: the Wide Family (go over the shelves, or wait them out) ----------
    this.sign(1760, F - 108, 'AISLE 7: KAYAKS, TIRES, 9 LB NUTELLA', 8, CSS.ink);
    this.addGroup((onCreate) => new NpcGroup(this, 1800, F, 1720, 2360, onCreate));
    this.platform(1760, 140, 90);
    this.platform(1900, 110, 90);
    this.platform(2040, 140, 90);
    this.platform(2180, 110, 90);
    this.platform(2300, 140, 70);
    this.addPickup('ingredient', 1945, 98);
    this.addPickup('coffee', 2225, 98);

    // ---------- Carts: the Cart Swervers ----------
    this.checkpoint(2405);

    // wet floor: you don't get knocked back, you slip into a ballroom spin and dip
    this.addHazard(2470, F, 26, 3, 0x9fd3f0, 'wet floor').setData('slip', true);
    this.addNpc(new CartSwerver(this, 2620, F, 2500, 2780));
    this.addNpc(new CartSwerver(this, 2900, F, 2810, 3060));
    this.platform(2600, 140, 80);
    this.platform(2710, 90, 60);
    this.platform(2900, 140, 80);
    this.addPickup('ingredient', 2740, 78);
    this.addPickup('ingredient', 2950, 128);

    // ---------- coupons: the coins, a few per section ----------
    for (const [cx, cy] of [
      [330, F - 14], [500, F - 52], [845, F - 14], [1805, 128], [2085, 128], [2205, 98], [2645, 128], [3000, F - 52], [3240, F - 14],
    ]) this.addPickup('coupon', cx, cy);

    // ---------- Registers + exit ----------
    this.hangingSign(3112, 'YOU SAVED\n$0.40!');
    this.sign(3170, F - 100, 'REGISTERS', 12, CSS.ink);
    this.sign(3170, F - 74, '(a lady in a red hat\nwill be here soon)', 7, CSS.coral);
    this.exitDoor(3330);
  }
}
