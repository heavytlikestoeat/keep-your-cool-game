import Phaser from 'phaser';
import { CART } from '../config/tuning';
import { PALETTE } from '../config/palette';
import heavyTSheet from '../../assets/sprites/heavy-t.png';
import heavyTMeta from '../../assets/sprites/heavy-t.json';

// optional art: the big meltdown (96x64 frames), the overhead cutaway, the tug-of-war (64x64 frames)
const extraArt = import.meta.glob('../../assets/sprites/heavy-t-{melt,overhead,tug,slip,shiver}.png', { eager: true, import: 'default' }) as Record<string, string>;
const tugUrl = extraArt['../../assets/sprites/heavy-t-tug.png'];
const slipUrl = extraArt['../../assets/sprites/heavy-t-slip.png'];
const shiverUrl = extraArt['../../assets/sprites/heavy-t-shiver.png'];
// props
import ladySheet from '../../assets/sprites/lady.png';
import staffSp from '../../assets/sprites/staff-sp.png';
import staffCm from '../../assets/sprites/staff-cm.png';
import staffMeta from '../../assets/sprites/staff.json';
import stockersSp from '../../assets/sprites/stockers-sp.png';
import stockersMeta from '../../assets/sprites/stockers.json';
import ladyMeta from '../../assets/sprites/lady.json';
import shoppersSheet from '../../assets/sprites/shoppers.png';
import shoppersMuted from '../../assets/sprites/shoppers-muted.png';
import crowdBackMuted from '../../assets/sprites/crowd-back-muted.png';
import cartfamSheet from '../../assets/sprites/cartfam.png';
import shoppersMeta from '../../assets/sprites/shoppers.json';
import shoppersDown from '../../assets/sprites/shoppers-down.png';
import scarfPull from '../../assets/sprites/scarf-pull.png';
import crowdBack from '../../assets/sprites/crowd-back.png';
import kioskScan from '../../assets/sprites/kiosk-scan.png';
import kioskFilm from '../../assets/sprites/kiosk-film.png';
import extrasMeta from '../../assets/sprites/extras.json';
import phoneHand0 from '../../assets/sprites/phone-hand-0.png';
import phoneHand1 from '../../assets/sprites/phone-hand-1.png';
import cybertruck from '../../assets/sprites/cybertruck.png';
import chasersSheet from '../../assets/sprites/chasers.png';
import chasersMuted from '../../assets/sprites/chasers-muted.png';
import chasersMeta from '../../assets/sprites/chasers.json';
import cartRunner from '../../assets/sprites/cartrunner.png';
import cartRunnerMuted from '../../assets/sprites/cartrunner-muted.png';
import butcherSheet from '../../assets/sprites/butcher.png';
import butcherMeta from '../../assets/sprites/butcher.json';
import sampler1Sheet from '../../assets/sprites/sampler1.png';
import sampler2Sheet from '../../assets/sprites/sampler2.png';
import samplersMeta from '../../assets/sprites/samplers.json';
import wfCart from '../../assets/sprites/wf-cart.png';
import checkersSheet from '../../assets/sprites/checkers.png';
import potholeArt from '../../assets/sprites/pothole.png';
import puddleArt from '../../assets/sprites/puddle.png';
import aframeUpArt from '../../assets/sprites/aframe-up.png';
import aframeDownArt from '../../assets/sprites/aframe-down.png';
// painted background plates (assets/backdrops/<key>.png), loaded under their file name
const backdropArt = import.meta.glob('../../assets/backdrops/*.png', { eager: true, import: 'default' }) as Record<string, string>;
import checkersMeta from '../../assets/sprites/checkers.json';
import heavyReceipt from '../../assets/sprites/heavy-t-receipt.png';
// Costmore foyer: shoppers pulling carts out of the bank and pushing them at you (turn x3, walk x4), the runaway cart, the family
import pusherA from '../../assets/sprites/cm-pusher-a.png';
import pusherB from '../../assets/sprites/cm-pusher-b.png';
import pusherC from '../../assets/sprites/cm-pusher-c.png';
import runCart from '../../assets/sprites/cm-runcart.png';
import family from '../../assets/sprites/cm-family.png';
import heavyDive from '../../assets/sprites/heavy-t-dive.png'; // the Costmore lot near-miss: dive, tuck, kick x2, dust off x2, crouch
import coupleSheet from '../../assets/sprites/couple.png';
import coupleMuted from '../../assets/sprites/couple-muted.png';
import holderSheet from '../../assets/sprites/holder.png';
import holderChair from '../../assets/sprites/holder-chair.png';
import hazardsMeta from '../../assets/sprites/hazards.json';
import binTosserSheet from '../../assets/sprites/bintosser.png';
import binImg from '../../assets/sprites/bin.png';
import sweatshirtImg from '../../assets/sprites/sweatshirt.png';
import clothSlipSheet from '../../assets/sprites/heavy-t-clothslip.png';
import wfCart2 from '../../assets/sprites/wf-cart2.png';
const propArt = import.meta.glob('../../assets/sprites/directory.png', { eager: true, import: 'default' }) as Record<string, string>;
const directoryUrl = propArt['../../assets/sprites/directory.png'];
const meltUrl = extraArt['../../assets/sprites/heavy-t-melt.png'];
const overheadUrl = extraArt['../../assets/sprites/heavy-t-overhead.png'];

/**
 * Draws every placeholder texture in code, so the game runs with zero art files.
 * When Thai's sprite sheets land in assets/sprites, they replace these by key.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    this.load.spritesheet('heavyt', heavyTSheet, { frameWidth: heavyTMeta.frameWidth, frameHeight: heavyTMeta.frameHeight });
    if (meltUrl) this.load.spritesheet('heavyt-melt', meltUrl, { frameWidth: 96, frameHeight: 64 });
    if (overheadUrl) this.load.image('heavyt-overhead', overheadUrl);
    if (tugUrl) this.load.spritesheet('heavyt-tug', tugUrl, { frameWidth: 64, frameHeight: 64 });
    if (slipUrl) this.load.spritesheet('heavyt-slip', slipUrl, { frameWidth: 64, frameHeight: 64 });
    if (shiverUrl) this.load.spritesheet('heavyt-shiver', shiverUrl, { frameWidth: 48, frameHeight: 64 });
    // the Lady in the Big Sunglasses (self-checkout mini-boss)
    // store staff: four people, Stole Paycheck green and Costmore navy (rows a-d)
    this.load.spritesheet('staff-sp', staffSp, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('staff-cm', staffCm, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('stockers-sp', stockersSp, { frameWidth: 64, frameHeight: 64 });
    // shoppers: four everyday people and two Shamazon order-pickers (8-frame walks), and two cart families
    this.load.spritesheet('shoppers', shoppersSheet, { frameWidth: 64, frameHeight: 64 });
    // the same people, muddied, for the background (opaque, just not their real colors)
    this.load.spritesheet('shoppers-muted', shoppersMuted, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('crowd-back-muted', crowdBackMuted, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('cartfam', cartfamSheet, { frameWidth: 96, frameHeight: shoppersMeta.cartHeight });
    this.load.spritesheet('shoppers-down', shoppersDown, { frameWidth: 64, frameHeight: 64 });
    // the shift supervisor hauling on Heavy T's scarf (Stole Paycheck green, Costmore navy)
    this.load.spritesheet('scarf-pull', scarfPull, { frameWidth: 64, frameHeight: 64 });
    this.load.image('cybertruck', cybertruck);
    // phones held up in the foreground at the self-checkout
    this.load.image('phone-hand-0', phoneHand0);
    this.load.image('phone-hand-1', phoneHand1);
    // the butcher crowd (backs to us, waving) and the self-checkout shoppers (scanning, then filming)
    this.load.spritesheet('crowd-back', crowdBack, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('kiosk-scan', kioskScan, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('kiosk-film', kioskFilm, { frameWidth: 64, frameHeight: 64 });
    // chicken chasers: three people in skin-tone/outfit variants (rows), staff-style moves; muted for the mob
    this.load.spritesheet('chasers', chasersSheet, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('chasers-muted', chasersMuted, { frameWidth: 64, frameHeight: 64 });
    // a shopper charging with a cart, in the chicken-chase mob
    this.load.spritesheet('cartrunner', cartRunner, { frameWidth: 96, frameHeight: 64 });
    this.load.spritesheet('cartrunner-muted', cartRunnerMuted, { frameWidth: 96, frameHeight: 64 });
    this.load.spritesheet('butcher-sp', butcherSheet, { frameWidth: butcherMeta.frameWidth, frameHeight: butcherMeta.frameHeight });
    // the Costmore sample ladies (1: the tray lady, 2: the sample-cup lady)
    this.load.spritesheet('sampler1-sp', sampler1Sheet, { frameWidth: samplersMeta.frameWidth, frameHeight: samplersMeta.frameHeight });
    this.load.spritesheet('sampler2-sp', sampler2Sheet, { frameWidth: samplersMeta.frameWidth, frameHeight: samplersMeta.frameHeight });
    this.load.spritesheet('lady', ladySheet, { frameWidth: ladyMeta.frameWidth, frameHeight: ladyMeta.frameHeight });
    if (directoryUrl) this.load.image('directory', directoryUrl);
    this.load.image('wf-cart', wfCart);
    for (const [path, url] of Object.entries(backdropArt)) this.load.image(path.split('/').pop()!.replace('.png', ''), url);
    // the L train is two frames stacked (the holiday car's lights blink)
    const trainUrl = backdropArt['../../assets/backdrops/l-train.png'];
    if (trainUrl) this.load.spritesheet('l-train-sheet', trainUrl, { frameWidth: 372, frameHeight: 26 });
    this.load.image('pothole', potholeArt);
    this.load.image('puddle', puddleArt);
    this.load.image('aframe-up', aframeUpArt);
    this.load.image('aframe-down', aframeDownArt);
    // Costmore's door people (membership checker, receipt checker) and Heavy T waving his receipt
    this.load.spritesheet('checkers', checkersSheet, { frameWidth: checkersMeta.frameWidth, frameHeight: checkersMeta.frameHeight });
    this.load.spritesheet('heavy-t-receipt', heavyReceipt, { frameWidth: 96, frameHeight: 96 });
    this.load.spritesheet('heavyt-dive', heavyDive, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('cm-pusher-a', pusherA, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('cm-pusher-b', pusherB, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('cm-pusher-c', pusherC, { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet('cm-runcart', runCart, { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet('cm-family', family, { frameWidth: 96, frameHeight: 64 });
    // the retired couple and their tower cart (full color in your lane, muted in the background), the space holder
    this.load.spritesheet('couple', coupleSheet, { frameWidth: 96, frameHeight: 128 });
    this.load.spritesheet('couple-muted', coupleMuted, { frameWidth: 96, frameHeight: 128 });
    this.load.spritesheet('holder', holderSheet, { frameWidth: 64, frameHeight: 64 });
    this.load.image('holder-chair', holderChair);
    // the Costmore bin tosser, his bin and the sweatshirts; Heavy T's slide-and-fall on one
    this.load.spritesheet('bintosser', binTosserSheet, { frameWidth: 64, frameHeight: 64 });
    this.load.image('bin', binImg);
    this.load.image('sweatshirt', sweatshirtImg);
    this.load.spritesheet('heavyt-clothslip', clothSlipSheet, { frameWidth: 64, frameHeight: 64 });
    this.load.image('wf-cart2', wfCart2);
  }

  create(): void {
    this.makeHeavyTAnims();
    this.makePerson('npc', 24, 46, PALETTE.npc, PALETTE.npcDark);
    this.makePerson('npc-kid', 18, 32, PALETTE.family, PALETTE.npcDark);
    this.makePerson('family', 22, 44, PALETTE.family, PALETTE.npcDark);
    this.makeAppShopper();
    this.makeStaff();
    this.makeCart();
    this.makePickups();
    this.makeDoor();
    this.makeStation();
    this.makeSetPieceArt();
    this.scene.start('Title');
  }

  private gfx(): Phaser.GameObjects.Graphics {
    return this.make.graphics({ x: 0, y: 0 }, false);
  }

  /** Heavy T's animations, from the PixelLab sprite sheet (tags in heavy-t.json). */
  private makeHeavyTAnims(): void {
    {
      // staff: <sheet>-<who>-<move>, e.g. staff-sp-a-run
      const tags = staffMeta.tags as Record<string, Record<string, number[]>>;
      const rates: Record<string, [number, number]> = { idle: [1, -1], run: [12, -1], grab: [10, -1], stum: [12, 0], look: [6, -1] };
      for (const sheet of ['staff-sp', 'staff-cm']) {
        ['a', 'b', 'c', 'd'].forEach((who, row) => {
          for (const [move, [a, b]] of Object.entries(tags[who])) {
            const [rate, repeat] = rates[move];
            const cm = sheet === 'staff-cm';
            // Stole Paycheck: a, b and c's first run frames are them turning to the side; loop only the stride
            // (d's is a clean cycle, and so is all of the Costmore crew's)
            const from = move === 'run' && !cm && who !== 'd' ? 3 : 0;
            // the Costmore crew's grab ends in a full-length dive: hold the reach-and-lunge, not the dive
            const to = cm && move === 'grab' ? a + (who === 'c' ? 3 : 1) : b; // (the supervisor's reach comes a beat later: she's holding a tablet)
            this.anims.create({
              key: `${sheet}-${who}-${move}`,
              frames: this.anims.generateFrameNumbers(sheet, { start: row * staffMeta.columns + a + from, end: row * staffMeta.columns + to }),
              frameRate: rate,
              repeat,
              yoyo: move === 'look' || move === 'grab',
            });
          }
        });
      }
    }
    // the Stole Paycheck crew stocking: toss (produce, over the shoulder) and fumble (ladder wobble)
    stockersMeta.rows.forEach((who, row) => {
      const at = (i: number) => row * stockersMeta.columns + i;
      const [t0, t1] = stockersMeta.tags.toss;
      this.anims.create({ key: `stockers-sp-${who}-toss`, frames: this.anims.generateFrameNumbers('stockers-sp', { start: at(t0), end: at(t1) }), frameRate: 14 });
      const f0 = stockersMeta.tags.fumble[0];
      // seen from behind: wobble, the box slips (the game drops its own box), an empty-handed beat, grab the next one
      this.anims.create({ key: `stockers-sp-${who}-fumble`, frames: [0, 1, 2, 3, 3, 3, 3, 3, 0].map((i) => ({ key: 'stockers-sp', frame: at(f0 + i) })), frameRate: 10 });
    });
    shoppersMeta.rows.forEach((who, row) => {
      const start = row * shoppersMeta.columns;
      for (const [tex, suffix] of [['shoppers', ''], ['shoppers-muted', '-m']]) {
        this.anims.create({ key: `shopper-${who}-walk${suffix}`, frames: this.anims.generateFrameNumbers(tex, { start, end: start + shoppersMeta.lengths[row] - 1 }), frameRate: 9, repeat: -1 });
      }
    });
    extrasMeta.back.forEach((who, row) => {
      this.anims.create({ key: `back-${who}`, frames: this.anims.generateFrameNumbers('crowd-back-muted', { start: row * 4, end: row * 4 + 3 }), frameRate: 6, repeat: -1 });
    });
    // cart families: mom loads, the toddler hoists it overhead (held a beat: the tell), and throws it
    for (let i = 0; i < shoppersMeta.carts; i++) {
      const n = shoppersMeta.cartFrames;
      const hold = CART.holdFrames[i] ?? [];
      this.anims.create({
        key: `cartfam-${i}`,
        frames: Array.from({ length: n }, (_, f) => ({ key: 'cartfam', frame: i * n + f, duration: hold.includes(f) ? CART.holdMs : CART.frameMs })),
        repeat: -1,
      });
    }
    {
      const t = chasersMeta.tags as Record<string, number[]>;
      const rates: Record<string, [number, number]> = { idle: [1, -1], run: [13, -1], grab: [10, -1], stum: [12, 0], look: [6, 0] };
      chasersMeta.rows.forEach((who, row) => {
        const at = (i: number) => row * chasersMeta.columns + i;
        for (const [move, [a, b]] of Object.entries(t)) {
          const [rate, repeat] = rates[move];
          this.anims.create({ key: `chasers-${who}-${move}`, frames: this.anims.generateFrameNumbers('chasers', { start: at(a), end: at(b) }), frameRate: rate, repeat, yoyo: move === 'grab' });
        }
        this.anims.create({ key: `chasers-m-${who}-run`, frames: this.anims.generateFrameNumbers('chasers-muted', { start: at(t.run[0]), end: at(t.run[1]) }), frameRate: 13, repeat: -1 });
      });
    }
    this.anims.create({ key: 'cartrunner', frames: this.anims.generateFrameNumbers('cartrunner'), frameRate: 12, repeat: -1 });
    this.anims.create({ key: 'cartrunner-m', frames: this.anims.generateFrameNumbers('cartrunner-muted'), frameRate: 12, repeat: -1 });
    {
      // the Stole Paycheck butcher: a jolly waddle, a wind-up and lob, a belly laugh
      const t = butcherMeta.tags as Record<string, number[]>;
      const fr = (k: string) => this.anims.generateFrameNumbers('butcher-sp', { start: t[k][0], end: t[k][1] });
      this.anims.create({ key: 'butcher-idle', frames: fr('idle'), frameRate: 7, repeat: -1, yoyo: true });
      this.anims.create({ key: 'butcher-throw', frames: fr('throw'), frameRate: 14 });
      this.anims.create({ key: 'butcher-laugh', frames: fr('laugh'), frameRate: 10, repeat: 1, yoyo: true });
    }
    {
      // the door people: checker-door-idle/stop, checker-receipt-idle/mark; Heavy T's receipt wave
      const tags = checkersMeta.tags as Record<string, Record<string, number[]>>;
      (['door', 'receipt'] as const).forEach((who, row) => {
        for (const [move, [a, b]] of Object.entries(tags[who])) {
          const idle = move === 'idle';
          this.anims.create({
            key: `checker-${who}-${move}`,
            frames: this.anims.generateFrameNumbers('checkers', { start: row * checkersMeta.columns + a, end: row * checkersMeta.columns + b }),
            frameRate: idle ? 5 : 12,
            repeat: idle ? -1 : 0,
            yoyo: idle,
          });
        }
      });
      this.anims.create({ key: 'heavy-t-receipt', frames: this.anims.generateFrameNumbers('heavy-t-receipt'), frameRate: 10, repeat: -1 });
      // the retired couple: shuffling away (background, muted), her point, their heads popping out (your lane)
      const ct = hazardsMeta.couple;
      this.anims.create({ key: 'couple-back-m', frames: this.anims.generateFrameNumbers('couple-muted', { start: ct.back[0], end: ct.back[1] }), frameRate: 6, repeat: -1 });
      this.anims.create({ key: 'couple-point-m', frames: this.anims.generateFrameNumbers('couple-muted', { start: ct.point[0], end: ct.point[1] }), frameRate: 6, yoyo: true, repeatDelay: 0, delay: 0 });
      this.anims.create({ key: 'couple-peek', frames: this.anims.generateFrameNumbers('couple', { start: ct.peek[0], end: ct.peek[1] }), frameRate: 8 });
      const ht = hazardsMeta.holder;
      const bt = hazardsMeta.bintosser;
      this.anims.create({ key: 'bintosser-toss', frames: this.anims.generateFrameNumbers('bintosser', { start: bt.toss[0], end: bt.toss[1] }), frameRate: 14 });
      this.anims.create({ key: 'heavyt-clothslip', frames: this.anims.generateFrameNumbers('heavyt-clothslip'), frameRate: 12, repeat: 0 });
      this.anims.create({ key: 'holder-stand', frames: this.anims.generateFrameNumbers('holder', { start: ht.stand[0], end: ht.stand[1] }), frameRate: 10, repeat: -1 });
    }
    {
      // the Costmore sample ladies: same three moves as the butcher (they run the sample counters the same way)
      const t = samplersMeta.tags as Record<string, number[]>;
      for (const who of ['sampler1', 'sampler2']) {
        const fr = (k: string) => this.anims.generateFrameNumbers(`${who}-sp`, { start: t[k][0], end: t[k][1] });
        this.anims.create({ key: `${who}-idle`, frames: fr('idle'), frameRate: 7, repeat: -1, yoyo: true });
        this.anims.create({ key: `${who}-throw`, frames: fr('throw'), frameRate: 14 });
        this.anims.create({ key: `${who}-laugh`, frames: fr('laugh'), frameRate: 10, repeat: 1, yoyo: true });
      }
    }
    {
      const t = ladyMeta.tags as Record<string, number[]>;
      const fr = (k: string, from = 0) => this.anims.generateFrameNumbers('lady', { start: t[k][0] + from, end: t[k][1] });
      this.anims.create({ key: 'lady-idle', frames: fr('idle'), frameRate: 6, repeat: -1, yoyo: true });
      this.anims.create({ key: 'lady-walk', frames: fr('walk'), frameRate: 10, repeat: -1 });
      // the first frames of the run are her winding up; loop the full-speed ones
      this.anims.create({ key: 'lady-run', frames: fr('run', 3), frameRate: 12, repeat: -1 });
      this.anims.create({ key: 'lady-point', frames: fr('point'), frameRate: 14, repeat: 0 });
    }
    if (this.textures.exists('heavyt-shiver')) {
      this.anims.create({ key: 'heavyt-shiver', frames: this.anims.generateFrameNumbers('heavyt-shiver'), frameRate: 14, repeat: -1 });
    }
    if (this.textures.exists('heavyt-slip')) {
      this.anims.create({ key: 'heavyt-slip', frames: this.anims.generateFrameNumbers('heavyt-slip'), frameRate: 12, repeat: 0 });
      for (const k of ['cm-pusher-a', 'cm-pusher-b', 'cm-pusher-c']) if (this.textures.exists(k)) this.anims.create({ key: k + '-walk', frames: this.anims.generateFrameNumbers(k, { frames: [3, 4, 5, 6, 5, 4] }), frameRate: 8, repeat: -1 });
    }
    if (this.textures.exists('heavyt-tug')) {
      this.anims.create({ key: 'heavyt-tug', frames: this.anims.generateFrameNumbers('heavyt-tug'), frameRate: 9, repeat: -1 });
    }
    if (this.textures.exists('heavyt-melt')) {
      this.anims.create({ key: 'heavyt-melt', frames: this.anims.generateFrameNumbers('heavyt-melt'), frameRate: 9, repeat: 0 });
    }
    const t = heavyTMeta.tags as Record<string, number[]>;
    const rates: Record<string, { fps: number; repeat: number }> = {
      idle: { fps: 5, repeat: -1 },
      run: { fps: 12, repeat: -1 },
      jump: { fps: 8, repeat: 0 },
      fall: { fps: 8, repeat: -1 },
      land: { fps: 14, repeat: 0 },
      excuse: { fps: 8, repeat: 0 },
      yell: { fps: 10, repeat: 0 },
      bag: { fps: 14, repeat: 0 },
      'f-idle': { fps: 6, repeat: -1 },
      'f-run': { fps: 13, repeat: -1 },
      hurt: { fps: 10, repeat: 0 },
      snap: { fps: 7, repeat: 0 },
      crouch: { fps: 1, repeat: -1 },
      duck: { fps: 10, repeat: -1 },
      fidget: { fps: 7, repeat: 0 },
    };
    for (const [name, [from, to]] of Object.entries(t)) {
      const r = rates[name] ?? { fps: 8, repeat: -1 };
      this.anims.create({
        key: `heavyt-${name}`,
        frames: this.anims.generateFrameNumbers('heavyt', { start: from, end: to }),
        frameRate: r.fps,
        repeat: r.repeat,
      });
    }
  }

  private makePerson(key: string, w: number, h: number, body: number, outline: number): void {
    const g = this.gfx();
    const head = Math.round(w * 0.42);
    g.fillStyle(outline).fillRoundedRect(1, head * 2 - 2, w - 2, h - head * 2 + 2, 3);
    g.fillStyle(body).fillRoundedRect(2, head * 2 - 1, w - 4, h - head * 2 - 1, 3);
    g.fillStyle(outline).fillCircle(w / 2, head, head);
    g.fillStyle(0xe8d2b8).fillCircle(w / 2, head, head - 1);
    g.fillStyle(outline).fillRect(w / 2 - 3, head - 1, 2, 2).fillRect(w / 2 + 2, head - 1, 2, 2);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  private makeAppShopper(): void {
    const g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRoundedRect(1, 18, 22, 28, 3);
    g.fillStyle(PALETTE.appShopper).fillRoundedRect(2, 19, 20, 26, 3);
    g.fillStyle(PALETTE.ink).fillCircle(12, 10, 10);
    g.fillStyle(0xe8d2b8).fillCircle(12, 10, 9);
    // earbuds + glowing phone held up to the face
    g.fillStyle(0xffffff).fillRect(2, 9, 2, 3).fillRect(20, 9, 2, 3);
    g.fillStyle(PALETTE.ink).fillRect(15, 13, 7, 10);
    g.fillStyle(0x9fe8ff).fillRect(16, 14, 5, 8);
    g.generateTexture('appshopper', 24, 46);
    g.destroy();
  }

  /** Placeholder Costmore staff: mint polo, lemon name badge. */
  private makeStaff(): void {
    const g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRoundedRect(1, 18, 22, 28, 3);
    g.fillStyle(0x5fd3a8).fillRoundedRect(2, 19, 20, 26, 3);
    g.fillStyle(0xffd447).fillRect(13, 23, 6, 4);
    g.fillStyle(PALETTE.ink).fillCircle(12, 10, 10);
    g.fillStyle(0xc88a5e).fillCircle(12, 10, 9);
    g.fillStyle(PALETTE.ink).fillRect(2, 1, 20, 5).fillRect(15, 9, 2, 2);
    g.generateTexture('staff', 24, 46);
    g.destroy();
  }

  private makeCart(): void {
    const g = this.gfx();
    g.lineStyle(2, PALETTE.ink);
    g.fillStyle(PALETTE.cart).fillRect(2, 4, 30, 16);
    g.strokeRect(2, 4, 30, 16);
    g.lineBetween(32, 4, 36, 0);
    g.fillStyle(PALETTE.ink).fillCircle(8, 24, 3).fillCircle(28, 24, 3);
    g.generateTexture('cart', 38, 28);
    g.destroy();
  }

  private makePickups(): void {
    let g = this.gfx();
    // coffee cup
    g.fillStyle(PALETTE.ink).fillRect(1, 2, 10, 12);
    g.fillStyle(PALETTE.paper).fillRect(2, 3, 8, 10);
    g.fillStyle(PALETTE.coffee).fillRect(2, 6, 8, 4);
    g.fillStyle(PALETTE.ink).fillRect(0, 1, 12, 2);
    g.generateTexture('coffee', 12, 14);
    g.destroy();

    // sample cup (tinted good/gross at runtime)
    g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRect(1, 4, 10, 7);
    g.fillStyle(0xffffff).fillRect(2, 5, 8, 5);
    g.fillStyle(PALETTE.ink).fillRect(5, 0, 1, 5);
    g.generateTexture('sample', 12, 11);
    g.destroy();

    // hot dog combo
    g = this.gfx();
    g.fillStyle(0xd9a55a).fillRoundedRect(0, 2, 18, 7, 3);
    g.fillStyle(0xb5473a).fillRoundedRect(2, 3, 14, 4, 2);
    g.fillStyle(0xf2c230).fillRect(4, 4, 10, 1);
    g.generateTexture('hotdog', 18, 10);
    g.destroy();

    // coupon: the coins of this game
    g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRect(0, 0, 16, 10);
    g.fillStyle(PALETTE.paper).fillRect(1, 1, 14, 8);
    g.fillStyle(PALETTE.coral).fillRect(1, 1, 4, 8);
    g.fillStyle(PALETTE.paper).fillRect(2, 3, 2, 1).fillRect(2, 6, 2, 1);
    g.fillStyle(PALETTE.ink).fillRect(7, 3, 6, 1).fillRect(7, 6, 4, 1);
    g.generateTexture('coupon', 16, 10);
    g.destroy();

    // placeholder store directory (checkpoint) in case the art is missing
    g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRect(16, 40, 4, 20).fillRect(0, 0, 36, 42);
    g.fillStyle(PALETTE.blue).fillRect(2, 2, 32, 38);
    g.generateTexture('directory-ph', 36, 60);
    g.destroy();

    // ingredient (a glinting star)
    g = this.gfx();
    g.fillStyle(PALETTE.ink).fillCircle(7, 7, 7);
    g.fillStyle(PALETTE.ingredient).fillCircle(7, 7, 6);
    g.fillStyle(0xffffff).fillRect(4, 4, 2, 2);
    g.generateTexture('ingredient', 14, 14);
    g.destroy();

    // a fly, the tell for a gross sample
    g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRect(0, 0, 2, 2);
    g.generateTexture('fly', 2, 2);
    g.destroy();
  }

  private makeDoor(): void {
    const g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRect(0, 0, 36, 60);
    g.fillStyle(PALETTE.coral).fillRect(3, 3, 30, 57);
    g.fillStyle(PALETTE.paper).fillRect(6, 8, 24, 20);
    g.generateTexture('exit', 36, 60);
    g.destroy();
  }

  private makeStation(): void {
    const g = this.gfx();
    g.fillStyle(PALETTE.ink).fillRect(0, 10, 40, 22);
    g.fillStyle(PALETTE.paper).fillRect(2, 12, 36, 18);
    g.fillStyle(PALETTE.coral).fillRect(0, 0, 40, 10);
    g.generateTexture('station', 40, 32);
    g.destroy();
  }

  /** Greybox art for the Level 1 set pieces: stockers, the butcher, fruit, boxes, meat, the car, kiosks. */
  private makeSetPieceArt(): void {
    const tex = (key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void) => {
      const g = this.gfx();
      draw(g);
      g.generateTexture(key, w, h);
      g.destroy();
    };
    const ink = PALETTE.ink;
    // people in uniform: a body color, an apron, a hat
    const worker = (key: string, shirt: number, apron: number, hat: number) =>
      tex(key, 24, 46, (g) => {
        g.fillStyle(ink).fillRoundedRect(1, 18, 22, 28, 3);
        g.fillStyle(shirt).fillRoundedRect(2, 19, 20, 26, 3);
        g.fillStyle(apron).fillRect(6, 24, 12, 21);
        g.fillStyle(ink).fillCircle(12, 10, 10);
        g.fillStyle(0xd9a37e).fillCircle(12, 10, 9);
        g.fillStyle(hat).fillRect(3, 0, 18, 5);
        g.fillStyle(ink).fillRect(9, 9, 2, 2).fillRect(14, 9, 2, 2);
      });
    // a square wheel for the tech bro's truck: black tire, flat gray hubcap, all corners
    tex('sq-wheel', 22, 22, (g) => {
      g.fillStyle(ink).fillRect(0, 0, 22, 22);
      g.fillStyle(0x2b2e33).fillRect(1, 1, 20, 20);
      g.fillStyle(0x9aa0a8).fillRect(7, 7, 8, 8);
      g.fillStyle(0x6c727a).fillRect(7, 14, 8, 1);
      g.fillStyle(ink).fillRect(10, 10, 2, 2);
    });
    worker('stocker', 0x4f8a5b, 0x2f5d3a, 0x2f5d3a); // Stole Paycheck green
    worker('butcher', 0xffffff, 0xc94b4b, 0xffffff);
    worker('greeter', 0x3a4c7e, 0x2c3a63, 0xec5840); // Costmore navy, red cap
    // a parent with a cart: the baby sits in the seat
    tex('parent-cart', 60, 46, (g) => {
      g.fillStyle(ink).fillRoundedRect(1, 18, 22, 28, 3);
      g.fillStyle(0xa78bc9).fillRoundedRect(2, 19, 20, 26, 3);
      g.fillStyle(ink).fillCircle(12, 10, 10);
      g.fillStyle(0xe8d2b8).fillCircle(12, 10, 9);
      g.lineStyle(2, ink).fillStyle(PALETTE.cart).fillRect(24, 22, 32, 16).strokeRect(24, 22, 32, 16);
      g.fillStyle(ink).fillCircle(30, 42, 3).fillCircle(50, 42, 3);
      // baby in the seat
      g.fillStyle(ink).fillCircle(30, 16, 6);
      g.fillStyle(0xf3d6c0).fillCircle(30, 16, 5);
      g.fillStyle(0xf2c230).fillRect(25, 9, 10, 3);
    });
    // produce: small (orange) and big (cantaloupe) rollers
    tex('fruit-s', 10, 10, (g) => {
      g.fillStyle(ink).fillCircle(5, 5, 5);
      g.fillStyle(0xf29330).fillCircle(5, 5, 4);
      g.fillStyle(0x4caf50).fillRect(4, 0, 2, 2);
    });
    tex('fruit-l', 18, 18, (g) => {
      g.fillStyle(ink).fillCircle(9, 9, 9);
      g.fillStyle(0xd8c48a).fillCircle(9, 9, 8);
      g.lineStyle(1, 0xb5a06a).strokeCircle(9, 9, 5);
    });
    tex('box', 12, 10, (g) => {
      g.fillStyle(ink).fillRect(0, 0, 12, 10);
      g.fillStyle(0xc89b62).fillRect(1, 1, 10, 8);
      g.fillStyle(0xa57a45).fillRect(1, 4, 10, 1);
    });
    tex('can', 8, 10, (g) => {
      g.fillStyle(ink).fillRect(0, 0, 8, 10);
      g.fillStyle(0xd0d4da).fillRect(1, 1, 6, 8);
      g.fillStyle(PALETTE.coral).fillRect(1, 3, 6, 4);
    });
    tex('kale', 10, 10, (g) => {
      g.fillStyle(ink).fillCircle(5, 5, 5);
      g.fillStyle(0x3e8e41).fillCircle(5, 5, 4);
      g.fillStyle(0x6cc070).fillCircle(4, 4, 2);
    });
    // the butcher's three cuts
    tex('meat-rib', 18, 12, (g) => {
      g.fillStyle(ink).fillRoundedRect(0, 1, 16, 11, 4);
      g.fillStyle(0xb5473a).fillRoundedRect(1, 2, 14, 9, 4);
      g.fillStyle(0xf2e6d8).fillRect(14, 4, 4, 3);
    });
    tex('meat-turkey', 18, 14, (g) => {
      g.fillStyle(ink).fillEllipse(8, 8, 16, 12);
      g.fillStyle(0xd99a52).fillEllipse(8, 8, 14, 10);
      g.fillStyle(0xf2e6d8).fillRect(14, 2, 3, 3).fillRect(1, 2, 3, 3);
    });
    tex('meat-fish', 20, 10, (g) => {
      g.fillStyle(ink).fillEllipse(9, 5, 16, 9);
      g.fillStyle(0x9fb8c8).fillEllipse(9, 5, 14, 7);
      g.fillStyle(0x9fb8c8).fillTriangle(16, 5, 20, 1, 20, 9);
      g.fillStyle(ink).fillRect(4, 4, 1, 1);
    });
    // the spot stealer's car (side view)
    tex('car', 72, 30, (g) => {
      g.fillStyle(ink).fillRoundedRect(0, 10, 72, 16, 4);
      g.fillStyle(0x6f8fb8).fillRoundedRect(1, 11, 70, 14, 4);
      g.fillStyle(ink).fillRoundedRect(14, 1, 40, 12, 4);
      g.fillStyle(0x6f8fb8).fillRoundedRect(15, 2, 38, 11, 4);
      g.fillStyle(0xbfe3f2).fillRect(18, 4, 15, 7).fillRect(36, 4, 15, 7);
      g.fillStyle(ink).fillCircle(16, 26, 5).fillCircle(56, 26, 5);
      g.fillStyle(0x9aa0ac).fillCircle(16, 26, 2).fillCircle(56, 26, 2);
      g.fillStyle(0xffe08a).fillRect(69, 13, 3, 3);
    });
    // the yellow A-frame wet floor sign
    tex('aframe', 12, 16, (g) => {
      g.fillStyle(ink).fillTriangle(6, 0, 0, 16, 12, 16);
      g.fillStyle(0xf2c230).fillTriangle(6, 2, 2, 15, 10, 15);
      g.fillStyle(ink).fillRect(5, 7, 2, 4).fillRect(5, 12, 2, 1);
    });
    // chase props you can knock over: a mop bucket and a bucket of flowers
    tex('mop-bucket', 20, 34, (g) => {
      g.fillStyle(0x8a6a3a).fillRect(9, 0, 2, 22); // the mop handle
      g.fillStyle(0xe9e5da).fillRect(6, 18, 8, 5); // mop head
      g.fillStyle(ink).fillRoundedRect(1, 20, 18, 14, 2);
      g.fillStyle(0xf2c230).fillRoundedRect(2, 21, 16, 12, 2);
      g.fillStyle(ink).fillRect(2, 25, 16, 1);
      g.fillStyle(ink).fillCircle(5, 33, 1).fillCircle(15, 33, 1);
    });
    tex('flowers', 22, 34, (g) => {
      g.fillStyle(0x2f7d4a).fillRect(6, 8, 1, 14).fillRect(11, 4, 1, 18).fillRect(15, 7, 1, 15);
      g.fillStyle(0xec5840).fillCircle(6, 7, 3).fillCircle(15, 6, 3);
      g.fillStyle(0xf2c230).fillCircle(11, 4, 3).fillCircle(4, 13, 2);
      g.fillStyle(0xe0b8c8).fillCircle(17, 12, 2).fillCircle(9, 11, 2);
      g.fillStyle(ink).fillRect(3, 20, 16, 14);
      g.fillStyle(0x9aa3b5).fillRect(4, 21, 14, 12);
      g.fillStyle(0xf2f0ea).fillRect(6, 24, 10, 4);
    });
    // mystery box: a "Manager's Special" carton with a big question mark; land on it to open
    tex('mystery-box', 22, 22, (g) => {
      g.fillStyle(ink).fillRect(0, 0, 22, 22);
      g.fillStyle(0xd9a45b).fillRect(1, 1, 20, 20);
      g.fillStyle(0xc28a40).fillRect(1, 1, 20, 3); // flap
      g.fillStyle(0xf2f0ea).fillRect(1, 1, 2, 2).fillRect(19, 1, 2, 2);
      // the "?"
      g.fillStyle(PALETTE.coral).fillRect(7, 6, 8, 2).fillRect(13, 8, 2, 4).fillRect(10, 11, 4, 2).fillRect(10, 13, 2, 2).fillRect(10, 16, 2, 2);
    });
    tex('box-used', 22, 8, (g) => {
      g.fillStyle(ink).fillRect(0, 0, 22, 8);
      g.fillStyle(0xb98b52).fillRect(1, 1, 20, 6);
      g.fillStyle(0x9c7440).fillRect(1, 3, 20, 1);
    });
    // a rotisserie chicken in its plastic dome
    tex('chicken', 18, 14, (g) => {
      g.fillStyle(ink).fillRect(0, 11, 18, 3);
      g.fillStyle(0x2a2a2e).fillRect(1, 11, 16, 2);
      g.fillStyle(ink).fillEllipse(9, 8, 14, 10);
      g.fillStyle(0xc9792f).fillEllipse(9, 8, 12, 8);
      g.fillStyle(0xe8a45a).fillEllipse(7, 6, 5, 3);
      g.fillStyle(0xc9792f).fillRect(14, 8, 3, 2).fillRect(1, 8, 3, 2); // drumsticks
      g.lineStyle(1, 0xffffff, 0.6).strokeEllipse(9, 7, 17, 13); // the dome
    });
    // the Chill Pill: a cartoon capsule that runs away from you
    tex('chill', 16, 10, (g) => {
      g.fillStyle(ink).fillRoundedRect(0, 0, 16, 10, 5);
      g.fillStyle(0x9fe8ff).fillRoundedRect(1, 1, 7, 8, { tl: 4, bl: 4, tr: 0, br: 0 });
      g.fillStyle(0xf2f0ea).fillRoundedRect(8, 1, 7, 8, { tl: 0, bl: 0, tr: 4, br: 4 });
      g.fillStyle(0xffffff).fillRect(3, 2, 3, 2);
    });
    // self-checkout kiosk
    tex('kiosk', 26, 44, (g) => {
      g.fillStyle(ink).fillRect(4, 0, 18, 44);
      g.fillStyle(0xdfe3ea).fillRect(5, 1, 16, 42);
      g.fillStyle(0x3a4c7e).fillRect(7, 4, 12, 10);
      g.fillStyle(0x9fe8ff).fillRect(8, 5, 10, 8);
      g.fillStyle(ink).fillRect(0, 22, 26, 3);
      g.fillStyle(PALETTE.coral).fillRect(18, 0, 4, 3);
    });
    // a parked car seen from behind: tail lights toward you (lights drawn at runtime)
    tex('car-rear', 56, 34, (g) => {
      g.fillStyle(ink).fillRoundedRect(0, 8, 56, 22, 5);
      g.fillStyle(0xffffff).fillRoundedRect(1, 9, 54, 20, 5);
      g.fillStyle(ink).fillRoundedRect(8, 0, 40, 12, 4);
      g.fillStyle(0xffffff).fillRoundedRect(9, 1, 38, 11, 4);
      g.fillStyle(0x9fb8c8).fillRect(12, 3, 32, 7);
      g.fillStyle(0x7a2020).fillRect(3, 13, 9, 5).fillRect(44, 13, 9, 5);
      g.fillStyle(0xe8e8e8).fillRect(20, 19, 16, 6);
      g.fillStyle(ink).fillRect(4, 29, 9, 5).fillRect(43, 29, 9, 5);
    });
    // a car coming straight at you (the Costmore lot intro)
    tex('car-front', 56, 36, (g) => {
      g.fillStyle(ink).fillRoundedRect(0, 10, 56, 22, 5);
      g.fillStyle(0xd94f4f).fillRoundedRect(1, 11, 54, 20, 5);
      g.fillStyle(ink).fillRoundedRect(8, 0, 40, 14, 4);
      g.fillStyle(0xd94f4f).fillRoundedRect(9, 1, 38, 13, 4);
      g.fillStyle(0xbfe3f2).fillRect(12, 3, 32, 9);
      g.fillStyle(0xfff2a8).fillCircle(9, 19, 4).fillCircle(47, 19, 4);
      g.fillStyle(0x3b3f46).fillRect(18, 22, 20, 6);
      g.fillStyle(ink).fillRect(4, 31, 9, 5).fillRect(43, 31, 9, 5);
    });
    // a space holder in a lawn chair
    tex('holder-sit', 26, 34, (g) => {
      g.fillStyle(ink).fillRect(2, 20, 22, 4).fillRect(3, 24, 2, 10).fillRect(21, 24, 2, 10);
      g.fillStyle(0x5fb3d5).fillRect(3, 21, 20, 2);
      g.fillStyle(ink).fillRoundedRect(5, 8, 16, 14, 3);
      g.fillStyle(0xe07a5f).fillRoundedRect(6, 9, 14, 12, 3);
      g.fillStyle(ink).fillCircle(13, 6, 6);
      g.fillStyle(0xe8d2b8).fillCircle(13, 6, 5);
      g.fillStyle(0xf2c230).fillRect(7, 0, 12, 3); // visor
    });
    // a gas pump
    tex('pump', 16, 40, (g) => {
      g.fillStyle(ink).fillRect(0, 0, 16, 40);
      g.fillStyle(0xec5840).fillRect(1, 1, 14, 38);
      g.fillStyle(0xf2f0ea).fillRect(3, 4, 10, 8);
      g.fillStyle(ink).fillRect(15, 14, 1, 12);
    });
    // the Red Hat Lady: you never see her face, the brim covers it
    tex('redhat', 30, 50, (g) => {
      g.fillStyle(ink).fillRoundedRect(4, 20, 22, 30, 3);
      g.fillStyle(0xc9b79c).fillRoundedRect(5, 21, 20, 28, 3); // camel coat
      g.fillStyle(0x8a7a62).fillRect(14, 22, 2, 26);
      g.fillStyle(ink).fillCircle(15, 15, 8);
      g.fillStyle(0xe8d2b8).fillCircle(15, 16, 7);
      g.fillStyle(0xf2e6d0).fillRect(9, 18, 12, 6); // pearls / chin, no face
      // the hat: wide brim low over the face
      g.fillStyle(ink).fillEllipse(15, 13, 30, 9);
      g.fillStyle(0xd7263d).fillEllipse(15, 13, 28, 7);
      g.fillStyle(ink).fillRoundedRect(8, 2, 14, 11, 3);
      g.fillStyle(0xd7263d).fillRoundedRect(9, 3, 12, 10, 3);
      g.fillStyle(0xf2f0ea).fillRect(9, 9, 12, 2); // hat band
    });
    // a phone held up, filming
    tex('phone', 6, 9, (g) => {
      g.fillStyle(ink).fillRect(0, 0, 6, 9);
      g.fillStyle(0x9fe8ff).fillRect(1, 1, 4, 6);
    });
    // a pothole (sits over a gap in the ground)
    tex('pothole', 34, 6, (g) => {
      g.fillStyle(0x3b3f46).fillEllipse(17, 3, 34, 6);
    });
  }
}
