import Phaser from 'phaser';
import { ACTION, BAG } from '../config/tuning';
import { PALETTE, FONT } from '../config/palette';
import shoppersMeta from '../../assets/sprites/shoppers.json';

/** Drawn shoppers that stand in for the old greybox people (rows of the 'shoppers' sheet). */
export const EVERYDAY = ['grandma', 'dad', 'list', 'shorts'];
export const PICKERS = ['picker', 'picker2'];
export const KIDS = ['kid1', 'kid2'];
/** one-off characters that live on the same sheet (the parking-lot tech bro) */
export const SPECIALS = ['bro'];
/** the Wide Family (Costmore): dad, mom (pushes the kayak cart), big kid, middle kid, toddler; family 2 is recolored */
export const WIDE = ['wfdad', 'wfmom', 'wfbig', 'wfmid', 'wftot'];

/** the Costmore crowd: yoga moms and chicken-breast bros (Stole Paycheck keeps its hipster crowd) */
export const COSTMORE = ['yoga1', 'yoga2', 'gymbro1', 'gymbro2'];
/** the freezer-aisle pair: apres-ski woman, puffer-jacket guy */
export const FREEZER = ['frzw', 'frzm'];
/** the sheet's rows, in order (the build writes them; see tools/build_shopper_sheets.py) */
const SHOPPER_ROWS: string[] = shoppersMeta.rows;
/** the Wide Family kids are drawn near grown-up size; these make a big kid, a middle kid and a toddler */
const WIDE_SCALE: Record<string, number> = { wfbig: 0.86, wfmid: 0.74, wftot: 0.6 };
const isWideKid = (kit?: string) => !!kit && kit.replace(/2$/, '') in WIDE_SCALE;
/** the kids are drawn on the same canvas as the grown-ups; this brings them down to kid height */
const KID_SCALE = 0.68;
/** The sheet frame of a shopper standing still (their first walk frame). */
export const shopperFrame = (who: string): number => SHOPPER_ROWS.indexOf(who) * 8;

export type NpcState = 'walk' | 'waiting' | 'aside' | 'dizzy';

export interface NpcOptions {
  texture: string;
  minX: number;
  maxX: number;
  speed: number;
  ignoresYell?: boolean;
  label?: string;
  /** pick this drawn shopper instead of a random one */
  kit?: string;
}

/**
 * A person in your way. They block you (bumping costs Cool) until you get them to step aside:
 *  - excuse me → they move, after a delay
 *  - yell → nearby people flinch and move, unless they ignore yelling
 *  - shove → instant, they stumble and get dizzy
 * "Stepping aside" in a side view means fading into the background lane for a few seconds.
 */
export class Npc extends Phaser.Physics.Arcade.Sprite {
  /** where Costmore starts (the level sets it): shoppers past here are the Costmore crowd */
  static costmoreFrom = Infinity;
  state: NpcState = 'walk';
  readonly ignoresYell: boolean;
  readonly minX: number;
  readonly maxX: number;
  speed: number;
  dir = 1;
  /** members of a group (the Wide Family) move and step aside together */
  group?: NpcGroup;
  private bubble?: Phaser.GameObjects.Text;
  private homeY: number;
  private timers: Phaser.Time.TimerEvent[] = [];
  /** a drawn shopper (a row of the 'shoppers' sheet), when this person isn't a greybox */
  readonly kit?: string;
  private baseScale = 1;
  /** standing back in the crowd (muddied colors) */
  private muted = false;
  private lastX: number;

  constructor(scene: Phaser.Scene, x: number, floorY: number, opts: NpcOptions) {
    super(scene, x, floorY, opts.texture);
    this.lastX = x;
    // the greybox adults become drawn shoppers; the Shamazon blob becomes one of the order-pickers
    if (scene.textures.exists('shoppers')) {
      // grown-ups are the everyday crowd, or in Costmore (and its lot) the Costmore crowd
      const adults = x >= Npc.costmoreFrom && COSTMORE.every((k) => SHOPPER_ROWS.includes(k)) ? COSTMORE : EVERYDAY;
      const pool = opts.texture === 'appshopper' ? PICKERS : opts.texture === 'npc-kid' ? KIDS : opts.texture === 'npc' || opts.texture === 'family' ? adults : undefined;
      if (pool) {
        this.kit = opts.kit && SHOPPER_ROWS.includes(opts.kit) ? opts.kit : Phaser.Utils.Array.GetRandom(pool);
        this.setTexture('shoppers', shopperFrame(this.kit));
        if (pool === KIDS) this.baseScale = KID_SCALE;
        if (isWideKid(this.kit)) this.baseScale = WIDE_SCALE[this.kit.replace(/2$/, '')];
        this.setScale(this.baseScale);
      }
    }
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1);
    this.homeY = floorY;
    this.minX = opts.minX;
    this.maxX = opts.maxX;
    this.speed = opts.speed;
    this.ignoresYell = opts.ignoresYell ?? false;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    if (this.kit) body.setSize(20, 46).setOffset(22, 18);
    else body.setSize(this.width * 0.8, this.height * 0.92).setOffset(this.width * 0.1, this.height * 0.08);
    this.setDepth(5);
    this.dir = Math.random() < 0.5 ? -1 : 1;
  }

  /** True while this person physically blocks Heavy T. */
  get blocking(): boolean {
    return this.state === 'walk' || this.state === 'waiting';
  }

  update(_time: number, delta: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.state !== 'walk' || this.group) {
      if (!this.group) body.setVelocityX(0);
    } else {
      this.walk(delta);
    }
    if (this.bubble) this.bubble.setPosition(this.x, this.y - this.height - 4);
    if (this.kit) this.animateWalk();
  }

  /** Walk while moving (by velocity or a tween), stand still otherwise; knocked over stops the feet. */
  private animateWalk(): void {
    if (this.state === 'dizzy' || (this.texture.key !== 'shoppers' && this.texture.key !== 'shoppers-muted')) return;
    const moved = Math.abs(this.x - this.lastX) > 0.05;
    this.lastX = this.x;
    if (moved) {
      if (!this.anims.isPlaying) this.play({ key: `shopper-${this.kit}-walk${this.muted ? '-m' : ''}`, frameRate: PICKERS.includes(this.kit!) || isWideKid(this.kit) ? 13 : 9 });
    } else if (this.anims.isPlaying) {
      this.anims.stop();
      this.setFrame(shopperFrame(this.kit!));
    }
  }

  /** Drawn shoppers keep their own colors (the greybox used tints to look like different people). */
  setTint(...args: Parameters<Phaser.Physics.Arcade.Sprite['setTint']>): this {
    return this.kit ? this : super.setTint(...args);
  }

  protected walk(_delta: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.x <= this.minX) this.dir = 1;
    if (this.x >= this.maxX) this.dir = -1;
    body.setVelocityX(this.speed * this.dir);
    this.setFlipX(this.dir < 0);
  }

  say(text: string, ms = 900, color = PALETTE.ink): void {
    this.bubble?.destroy();
    this.bubble = this.scene.add
      .text(this.x, this.y - this.height - 4, text, {
        fontFamily: FONT,
        fontSize: '9px',
        color: '#' + color.toString(16).padStart(6, '0'),
        backgroundColor: '#F2F0EA',
        padding: { x: 2, y: 1 },
        resolution: 4,
      })
      .setOrigin(0.5, 1)
      .setDepth(50);
    const b = this.bubble;
    this.scene.time.delayedCall(ms, () => {
      if (this.bubble === b) this.bubble = undefined;
      b.destroy();
    });
  }

  /** "Excuse me": free, but they take their time. Works on one person at a time, even in a group. */
  requestPass(): void {
    if (!this.blocking) return;
    this.state = 'waiting';
    this.say(this.group ? 'oh, sorry...' : '...', ACTION.excuseDelayMs);
    this.later(ACTION.excuseDelayMs, () => this.stepAside());
  }

  /** Yell: flinch, then move — unless they can't hear you. A group moves all at once. Returns false if ignored. */
  hearYell(): boolean {
    if (!this.blocking) return true;
    if (this.ignoresYell) {
      this.say('♪ earbuds in ♪', 800);
      return false;
    }
    if (this.group) {
      this.group.hearYell();
      return true;
    }
    this.state = 'waiting';
    this.scene.tweens.add({ targets: this, x: this.x + Phaser.Math.Between(-2, 2), duration: 50, yoyo: true, repeat: 3 });
    this.say('!', ACTION.yellDelayMs);
    this.later(ACTION.yellDelayMs, () => this.stepAside());
    return true;
  }

  /** Hit by the Ducci tote: knocked over, cartoon dizzy, out of the way for a while. */
  getBagged(fromX: number): void {
    this.clearTimers();
    this.state = 'dizzy';
    const dir = this.x >= fromX ? 1 : -1;
    this.say(Phaser.Utils.Array.GetRandom(['OOF!', 'my CART!', 'whoa!', '@#!']), 1000, PALETTE.coral);
    if (this.kit && this.scene.textures.exists('shoppers-down')) return this.flop(dir);
    this.scene.tweens.add({ targets: this, x: this.x + dir * 16, angle: dir * 82, duration: 180, ease: 'Quad.out' });
    this.fade(true);
    this.later(BAG.knockedDownMs, () => this.returnToLane());
  }

  /**
   * Knocked off their feet: a short arc away from the bag, tipping over in the air, then they land
   * flat on the floor in a heap (their own knocked-down pose), bounce once, and lie there seeing stars.
   * Cartoon only: nobody's hurt, they get up and carry on.
   */
  private flop(dir: number): void {
    const scene = this.scene;
    const F = this.homeY;
    this.anims.stop();
    this.asideDx = 0;
    this.setAlpha(1).setDepth(4).setFlipX(dir < 0);
    const startX = this.x;
    const landX = Phaser.Math.Clamp(startX + dir * BAG.flopDistance, this.minX - 40, this.maxX + 40);
    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: BAG.flopAirMs,
      onUpdate: (tw) => {
        const t = tw.getValue() ?? 0;
        this.x = startX + (landX - startX) * t;
        this.y = F - Math.sin(t * Math.PI) * BAG.flopHeight;
        this.angle = dir * 90 * Phaser.Math.Easing.Quadratic.In(t);
      },
      onComplete: () => {
        if (this.state !== 'dizzy') return;
        // on the floor: the lying-down pose, a little bounce, a puff of dust, stars
        this.angle = 0;
        this.setTexture('shoppers-down', SHOPPER_ROWS.indexOf(this.kit!)).setFlipX(dir < 0);
        this.y = F;
        scene.tweens.add({ targets: this, y: F - 4, duration: 90, yoyo: true, ease: 'Quad.out' });
        scene.tweens.add({ targets: this, scaleY: this.baseScale * 0.85, duration: 70, yoyo: true });
        for (let i = 0; i < 5; i++) {
          const d = scene.add.circle(this.x + Phaser.Math.Between(-18, 18), F - 2, Phaser.Math.Between(2, 4), 0xd8d2c4, 0.9).setDepth(4.5);
          scene.tweens.add({ targets: d, y: d.y - Phaser.Math.Between(4, 10), x: d.x + Phaser.Math.Between(-8, 8), alpha: 0, scale: 1.8, duration: 450, onComplete: () => d.destroy() });
        }
        const stars = scene.add.text(this.x + dir * 12, F - 22 * this.baseScale, '★ ✦ ★', { fontFamily: FONT, fontSize: '8px', color: '#E8B23A', resolution: 4 }).setOrigin(0.5).setDepth(6);
        scene.tweens.add({ targets: stars, angle: 360, duration: 900, repeat: -1 });
        scene.tweens.add({ targets: stars, x: stars.x + 3, duration: 300, yoyo: true, repeat: -1 });
        this.later(BAG.knockedDownMs, () => {
          stars.destroy();
          this.getUp();
        });
      },
    });
  }

  /** Back on their feet with a little hop, grumbling, then back to shopping. */
  private getUp(): void {
    if (!this.kit) return this.returnToLane();
    this.muted = false;
    this.setTexture('shoppers', shopperFrame(this.kit));
    this.scene.tweens.add({ targets: this, y: this.homeY - 6, duration: 120, yoyo: true, ease: 'Quad.out' });
    this.say(Phaser.Utils.Array.GetRandom(['rude.', 'unbelievable', '*dusts off*', 'I have a lawyer']), 900);
    this.returnToLane();
  }

  /** While Heavy T has everyone's respect, people jump out of his way. */
  dodge(): void {
    if (!this.blocking) return;
    this.clearTimers();
    this.say(Phaser.Utils.Array.GetRandom(['whoa whoa', 'all yours!', 'nope', 'sorry!']), 600);
    this.stepAside();
  }

  stepAside(): void {
    this.clearTimers();
    this.state = 'aside';
    this.fade(true);
    this.later(ACTION.stepAsideMs, () => this.returnToLane());
  }

  returnToLane(): void {
    this.state = 'walk';
    this.angle = 0;
    this.fade(false);
  }

  /** how far a drawn shopper walked sideways to get out of the lane (they walk back the same way) */
  private asideDx = 0;

  private fade(back: boolean): void {
    // greybox people just slide into the background lane
    if (!this.kit) {
      this.scene.tweens.add({ targets: this, alpha: back ? 0.4 : 1, scale: (back ? 0.85 : 1) * this.baseScale, y: back ? this.homeY - 6 : this.homeY, duration: 180 });
      this.setDepth(back ? 1 : 5);
      return;
    }
    // drawn shoppers take a couple of real steps: sideways, away from Heavy T, and up into the back lane
    const px = (this.scene as Phaser.Scene & { player?: { x: number } }).player?.x ?? this.x - 1;
    let dx = 0;
    if (back) {
      const away = this.x >= px ? 1 : -1;
      dx = Phaser.Math.Clamp(this.x + away * ACTION.stepAsideDx, this.minX - 20, this.maxX + 20) - this.x;
      this.asideDx = dx;
    } else {
      dx = -this.asideDx;
      this.asideDx = 0;
    }
    if (dx !== 0) this.setFlipX(dx < 0);
    // out of the lane they're part of the background crowd: muddied colors, still solid; back in, real colors
    this.muted = back;
    const frame = Number(this.frame.name);
    this.setTexture(back ? 'shoppers-muted' : 'shoppers', frame);
    if (this.anims.isPlaying) this.anims.stop();
    this.scene.tweens.add({
      targets: this,
      x: this.x + dx,
      y: back ? this.homeY - 6 : this.homeY,
      alpha: 1,
      scale: (back ? 0.88 : 1) * this.baseScale,
      duration: ACTION.stepAsideWalkMs,
      ease: 'Sine.inOut',
    });
    // they're out of your way as soon as they start moving; drawn behind you once they're there
    this.setDepth(back ? 1 : 5);
  }

  protected later(ms: number, fn: () => void): void {
    this.timers.push(this.scene.time.delayedCall(ms, fn));
  }

  private clearTimers(): void {
    this.timers.forEach((t) => t.remove(false));
    this.timers = [];
  }
}

/**
 * Part of a crowd: steps out into your lane for a couple of seconds, then back into the crowd.
 * Excuse me and yell work as usual.
 */
export class Popper extends Npc {
  constructor(scene: Phaser.Scene, x: number, floorY: number, texture = 'npc') {
    super(scene, x, floorY, { texture, minX: x, maxX: x, speed: 0 });
    // start in the crowd, staggered so they don't all step out at once
    this.scene.time.delayedCall(Phaser.Math.Between(10, 1600), () => this.stepAside());
  }

  returnToLane(): void {
    super.returnToLane();
    this.say(Phaser.Utils.Array.GetRandom(['scuse me', '*ticket*', 'is that 4,018?', 'oh, sorry']), 800);
    this.later(Phaser.Math.Between(1300, 2300), () => {
      if (this.state === 'walk') this.stepAside();
    });
  }
}

/**
 * In a counter crowd: steps forward out of the crowd into your lane, shuffles left or right, then
 * steps back into the crowd somewhere else. You navigate around them while things get thrown.
 */
export class Shuffler extends Npc {
  constructor(scene: Phaser.Scene, x: number, floorY: number, minX: number, maxX: number, texture = 'npc', kit?: string) {
    super(scene, x, floorY, { texture, minX, maxX, speed: 0, kit });
    this.scene.time.delayedCall(Phaser.Math.Between(10, 1200), () => this.stepAside());
  }

  private warned = false;

  returnToLane(): void {
    // the tell: a hop and a "!" before they step out, so you can get clear
    if (!this.warned) {
      this.warned = true;
      this.say('!', 700, PALETTE.coral);
      this.setAlpha(0.85);
      this.scene.tweens.add({ targets: this, y: this.y - 4, duration: 110, yoyo: true, repeat: 2 });
      this.later(750, () => this.returnToLane());
      return;
    }
    this.warned = false;
    super.returnToLane();
    // out in the lane: shuffle a bit to one side, then back into the crowd
    const to = Phaser.Math.Clamp(this.x + Phaser.Math.Between(30, 70) * (Math.random() < 0.5 ? -1 : 1), this.minX, this.maxX);
    this.setFlipX(to < this.x);
    this.scene.tweens.add({ targets: this, x: to, duration: 900, ease: 'Sine.inOut' });
    this.later(Phaser.Math.Between(1500, 2300), () => {
      if (this.state === 'walk') this.stepAside();
    });
  }
}

/**
 * A space holder: sits in a lawn chair saving a parking spot. Face them up close and they jump up
 * and shuffle back and forth in front of you; turn away and they sit back down.
 */
export class SpaceHolder extends Npc {
  private seated = true;
  private readonly home: number;
  /** the drawn version: the guy, and his chair (which stays put when he gets up) */
  private readonly drawn: boolean;
  private chair?: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    x: number,
    floorY: number,
    private readonly watch: () => { x: number; facing: number } | undefined,
  ) {
    super(scene, x, floorY, { texture: 'holder-sit', minX: x - 24, maxX: x + 24, speed: 0 });
    this.home = x;
    this.drawn = scene.textures.exists('holder');
    if (this.drawn) this.chair = scene.add.image(x, floorY, 'holder-chair').setOrigin(0.5, 1).setDepth(4.9).setVisible(false);
    this.sit();
  }

  private sit(): void {
    this.seated = true;
    this.speed = 0;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.drawn) {
      this.anims.stop();
      this.setTexture('holder', 0).setFlipX(false);
      this.chair?.setVisible(false);
      body.setSize(30, 44).setOffset(16, 20);
    } else {
      this.setTexture('holder-sit');
      body.setSize(22, 30).setOffset(2, 4);
    }
    this.scene.tweens.add({ targets: this, x: this.home, duration: 300 });
  }

  /** The bag doesn't knock them over. It makes them madder, and faster. */
  private anger = 1;

  getBagged(_fromX: number): void {
    this.anger = Math.min(2.2, this.anger + 0.6);
    this.say(Phaser.Utils.Array.GetRandom(["OH, IT'S ON.", 'DO YOU KNOW WHO MY BROTHER IS', 'MORE DIBS.']), 1200, PALETTE.coral);
    this.scene.tweens.add({ targets: this, y: this.y - 6, duration: 100, yoyo: true, repeat: 1 });
    if (this.seated) this.stand();
    this.speed = 75 * this.anger;
  }

  private stand(): void {
    this.seated = false;
    this.speed = 75 * this.anger;
    if (this.drawn) {
      // up out of the chair, arms out, shuffling like a defender; the chair stays on his spot
      this.play('holder-stand');
      this.chair?.setVisible(true);
      (this.body as Phaser.Physics.Arcade.Body).setSize(26, 46).setOffset(19, 18);
    } else {
      this.setTexture('npc');
      this.setTint(0xe0a080);
      (this.body as Phaser.Physics.Arcade.Body).setSize(19, 42).setOffset(2, 4);
    }
    this.say(Phaser.Utils.Array.GetRandom(['SAVED!', "It's for my brother!", "He's 20 minutes out!", 'DIBS. DIBS.']), 1000);
  }

  /** They don't respect the bag: no jumping out of your way for them. */
  dodge(): void {}

  private nextFlip = 0;

  update(time: number, delta: number): void {
    const p = this.watch();
    if (p && this.state === 'walk') {
      const dx = this.x - p.x;
      const facingMe = Math.sign(dx) === Math.sign(p.facing) || Math.abs(dx) < 8;
      const close = Math.abs(dx) < 110;
      if (this.seated && close && facingMe) this.stand();
      else if (!this.seated && (!close || !facingMe)) this.sit();
      if (!this.seated) {
        // the closer you get (staring them down), the faster and twitchier they get
        const k = 1 - Math.min(1, Math.abs(dx) / 110);
        this.speed = 75 * this.anger * (1 + k * 1.6);
        if (time > this.nextFlip) {
          this.dir = -this.dir;
          this.nextFlip = time + Phaser.Math.Between(260, 700) * (1.2 - k * 0.8);
        }
      }
    }
    super.update(time, delta); // seated: speed 0, so they stay put
  }

  destroy(fromScene?: boolean): void {
    this.chair?.destroy();
    super.destroy(fromScene);
  }
}

/**
 * A shopper in the freezer aisle: walks to a freezer door, opens it (an open door is a wall you can't
 * jump), stares inside, closes it, walks to the next one.
 */
export class FreezerOpener extends Npc {
  private nextDoor = 0;
  private busyUntil = 0;

  constructor(
    scene: Phaser.Scene,
    floorY: number,
    private readonly doors: number[],
    private readonly onDoor: (index: number, open: boolean) => void,
    kit?: string,
  ) {
    super(scene, doors[0], floorY, { texture: 'npc', kit, minX: Math.min(...doors), maxX: Math.max(...doors), speed: 38 });
    this.nextDoor = 0;
  }

  protected walk(_delta: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const now = this.scene.time.now;
    if (now < this.busyUntil) {
      body.setVelocityX(0);
      return;
    }
    const target = this.doors[this.nextDoor];
    if (Math.abs(this.x - target) < 3) {
      // at a door: open it, look for the good dumplings, close it, move on
      body.setVelocityX(0);
      const i = this.nextDoor;
      this.onDoor(i, true);
      this.say(Phaser.Utils.Array.GetRandom(['hmm...', 'where are the dumplings', '*cold air*', 'not this one']), 1600);
      this.busyUntil = now + 2600;
      this.scene.time.delayedCall(2400, () => this.onDoor(i, false));
      this.nextDoor = (this.nextDoor + Phaser.Math.Between(1, this.doors.length - 1)) % this.doors.length;
      return;
    }
    this.dir = Math.sign(target - this.x);
    body.setVelocityX(this.speed * this.dir);
    this.setFlipX(this.dir < 0);
  }
}

/** App Shopper: fast, eyes on the phone, changes direction without looking, earbuds in (ignores yelling). */
export class AppShopper extends Npc {
  private nextTurn = 0;

  constructor(scene: Phaser.Scene, x: number, floorY: number, minX: number, maxX: number) {
    super(scene, x, floorY, { texture: 'appshopper', minX, maxX, speed: 105, ignoresYell: true });
  }

  /** Earbuds in: a polite "excuse me" doesn't land either. */
  requestPass(): void {
    if (!this.blocking) return;
    this.say('♪ earbuds in ♪', 800);
  }

  protected walk(delta: number): void {
    this.nextTurn -= delta;
    if (this.nextTurn <= 0) {
      this.dir = Math.random() < 0.5 ? -1 : 1;
      this.nextTurn = Phaser.Math.Between(700, 1700);
    }
    super.walk(delta);
  }
}

/** Cart Swerver: slow, pushing a cart; blinks a warning, then U-turns into your lane. */
export class CartSwerver extends Npc {
  private cart: Phaser.GameObjects.Image;
  private nextSwerve = Phaser.Math.Between(2200, 3800);
  private warning = false;

  constructor(scene: Phaser.Scene, x: number, floorY: number, minX: number, maxX: number) {
    super(scene, x, floorY, { texture: 'npc', minX, maxX, speed: 45 });
    this.cart = scene.add.image(x, floorY, 'cart').setOrigin(0.5, 1).setDepth(5);
    const body = this.body as Phaser.Physics.Arcade.Body;
    // body covers person + cart
    body.setSize(62, 40).setOffset(-19, 6);
  }

  update(time: number, delta: number): void {
    super.update(time, delta);
    this.cart.setPosition(this.x + this.dir * 28, this.y);
    this.cart.setFlipX(this.dir < 0);
    this.cart.setAlpha(this.alpha).setScale(this.scale).setDepth(this.depth);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setOffset(this.dir > 0 ? 2 : -38, 6);
  }

  protected walk(delta: number): void {
    if (this.warning) {
      (this.body as Phaser.Physics.Arcade.Body).setVelocityX(0);
      return;
    }
    this.nextSwerve -= delta;
    if (this.nextSwerve <= 0) {
      this.warning = true;
      this.say('beep beep', 600, PALETTE.warn);
      this.setTint(PALETTE.warn);
      this.scene.time.delayedCall(600, () => {
        this.clearTint();
        this.dir *= -1;
        this.warning = false;
        this.nextSwerve = Phaser.Math.Between(2500, 4200);
      });
      return;
    }
    super.walk(delta);
  }

  destroy(fromScene?: boolean): void {
    this.cart?.destroy();
    super.destroy(fromScene);
  }
}

/**
 * The Wide Family: five people walking abreast as one slow wall.
 * Excuse me / yell / shove affects all of them at once.
 */
export class NpcGroup {
  members: Npc[] = [];
  dir = 1;
  private speed: number;
  private minX: number;
  private maxX: number;

  constructor(
    private scene: Phaser.Scene,
    x: number,
    floorY: number,
    minX: number,
    maxX: number,
    onCreate: (npc: Npc) => void,
    /** which family: 1, or 2 (the same people recolored) */
    family: 1 | 2 = 1,
  ) {
    this.speed = 28;
    this.minX = minX;
    this.maxX = maxX;
    const tag = family === 2 ? '2' : '';
    // dad, the big kid, mom with the cart (the anchor, in the middle), the middle kid, the toddler
    const layout = [
      { tex: 'family', kit: `wfdad${tag}`, dx: 0 },
      { tex: 'npc-kid', kit: `wfbig${tag}`, dx: 22 },
      { tex: 'family', kit: `wfmom${tag}`, dx: 42 },
      { tex: 'npc-kid', kit: `wfmid${tag}`, dx: 64 },
      { tex: 'npc-kid', kit: `wftot${tag}`, dx: 84 },
    ];
    for (const m of layout) {
      const npc = new Npc(scene, x + m.dx, floorY, { texture: m.tex, kit: m.kit, minX, maxX, speed: this.speed });
      npc.group = this;
      this.members.push(npc);
      onCreate(npc);
    }
    // mom pushes the cart (a kayak on top: "here for one thing")
    const cartKey = family === 2 ? 'wf-cart2' : 'wf-cart';
    this.bigCart = scene.textures.exists(cartKey);
    this.cart = scene.add.image(x, floorY, this.bigCart ? cartKey : 'cart').setOrigin(0.5, 1).setDepth(5);
    // the kids each run their own loop around the grown-ups
    this.kidPhase = this.members.map(() => Math.random() * Math.PI * 2);
  }

  private bigCart = false;
  private kidPhase: number[] = [];
  private cart: Phaser.GameObjects.Image;

  get blocking(): boolean {
    return this.members.some((m) => m.blocking);
  }

  /**
   * They bunch up, then fan out, then bunch up again: easy to jump past when they're bunched,
   * a wall when they're spread out.
   */
  update(): void {
    const lead = this.members[0];
    const tail = this.members[this.members.length - 1];
    if (lead.x <= this.minX) this.dir = 1;
    if (tail.x >= this.maxX) this.dir = -1;
    const moving = this.members.every((m) => m.state === 'walk');
    // spacing breathes between bunched (10 px) and fanned out (34 px) on a ~5 s cycle
    const t = this.scene.time.now / 1000;
    const spacing = 22 + 12 * Math.max(-1, Math.min(1, Math.sin(t * 1.25) * 1.6));
    const center = this.members.reduce((a, m) => a + m.x, 0) / this.members.length;
    const n = this.members.length;
    this.members.forEach((m, i) => {
      let target = center + (i - (n - 1) / 2) * spacing;
      // the kids run circles around everyone: back and forth past their parents
      const kid = i === 1 || i === 3 || i === 4;
      if (kid) target += Math.sin(t * (1.6 + i * 0.35) + this.kidPhase[i]) * 38;
      const correct = Phaser.Math.Clamp((target - m.x) * 4, kid ? -110 : -60, kid ? 110 : 60);
      const vx = moving ? this.speed * this.dir + correct : 0;
      (m.body as Phaser.Physics.Arcade.Body).setVelocityX(vx);
      // grown-ups face the way the family walks; the kids face wherever they're running
      m.setFlipX(kid && Math.abs(vx) > 8 ? vx < 0 : this.dir < 0);
      if (kid) m.setDepth(5.2 + i * 0.01);
    });
    const anchor = this.members[2];
    // the cart's handle is at mom's hands, the cart out in front of her
    const reach = this.bigCart ? 56 : 24;
    this.cart.setPosition(anchor.x + this.dir * reach, anchor.y).setFlipX(this.dir < 0);
    this.cart.setAlpha(anchor.alpha).setScale(anchor.scale).setDepth(anchor.depth - 0.01);
    // the cart is part of mom: her body runs the length of it
    const body = anchor.body as Phaser.Physics.Arcade.Body;
    if (this.bigCart) body.setSize(96, 40).setOffset(this.dir > 0 ? 22 : -54, 24);
    else body.setSize(52, 40).setOffset(this.dir > 0 ? 2 : -30, 4);
  }

  hearYell(): void {
    this.members.forEach((m) => (m.state = 'waiting'));
    this.members[2].say('rude!', ACTION.yellDelayMs);
    this.scene.time.delayedCall(ACTION.yellDelayMs, () => this.members.forEach((m) => m.stepAside()));
  }

}
