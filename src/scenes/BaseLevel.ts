import Phaser from 'phaser';
import { ACTION, BAG, CHECKPOINT, COOL, LINES, MOOD, PLAYER, SCORE, TUG, VIEW } from '../config/tuning';
import { CSS, FONT, PALETTE } from '../config/palette';
import { CoolMeter, type CoolReason } from '../systems/CoolMeter';
import { InputState } from '../systems/InputState';
import { Player, type PlayerAction } from '../entities/Player';
import { Npc, NpcGroup } from '../entities/Npc';
import { Staff, type ChaseResult } from '../entities/Staff';
import { saveBest, tierFor } from '../systems/Progress';

const DEBUG = new URLSearchParams(location.search).has('debug');

/** Everything needed to pick a level back up at a checkpoint. */
export interface Checkpoint {
  x: number;
  cool: number;
  elapsedMs: number;
  ingredients: number;
  points: number;
  /** ids of one-time pickups already taken, so they don't come back */
  collected: number[];
}

export interface LevelStartData {
  startCool?: number;
  attempt?: number;
  /** restart here after a snap */
  checkpoint?: Checkpoint;
}

export interface LevelResult {
  levelKey: string;
  levelName: string;
  seconds: number;
  cool: number;
  ingredients: number;
  totalIngredients: number;
  timeBonus: number;
  collectibles: number;
  noSnapBonus: number;
  score: number;
  tier: string;
  best: number;
  isNewBest: boolean;
  attempt: number;
}

interface CheckpointSign {
  x: number;
  star: Phaser.GameObjects.Star;
  lit: boolean;
}
/** Where the "you are here" star sits on the directory sign, from its bottom center. */
const DIRECTORY_STAR = { x: 4, y: 33 };

type PickupKind = 'coffee' | 'goodSample' | 'grossSample' | 'hotDog' | 'ingredient' | 'coupon';
/** Pickups that come back after a while instead of being gone for good. */
const RESTOCKS: PickupKind[] = ['goodSample', 'grossSample'];

/**
 * Everything every level shares: Heavy T, the Cool meter, people, pickups, hazards,
 * the action button, the clock, scoring, snapping and finishing.
 * A level subclass only builds its map in `buildLevel()`.
 */
export abstract class BaseLevel extends Phaser.Scene {
  abstract readonly levelName: string;
  abstract readonly worldWidth: number;
  readonly worldHeight = VIEW.height / VIEW.zoom; // 216
  readonly floorY = 200;

  cool!: CoolMeter;
  input_!: InputState;
  player!: Player;
  elapsedMs = 0;
  ingredients = 0;
  totalIngredients = 0;
  /** points from collectibles: coupons, good samples, the butcher's meat */
  points = 0;
  finished = false;

  protected solids!: Phaser.Physics.Arcade.StaticGroup;
  protected npcs: Npc[] = [];
  protected groups: NpcGroup[] = [];
  protected pickups!: Phaser.Physics.Arcade.Group;
  protected hazards!: Phaser.Physics.Arcade.StaticGroup;
  private attempt = 1;
  private startCool = COOL.start;
  private cleanSince = 0;

  init(data: LevelStartData): void {
    // dev shortcut: ?cool=25 starts the level at that Cool
    const devCool = Number(new URLSearchParams(location.search).get('cool'));
    this.startCool = data.startCool ?? (devCool > 0 ? devCool : COOL.start);
    this.attempt = data.attempt ?? 1;
    this.resumeFrom = data.checkpoint;
    this.lastCheckpoint = data.checkpoint;
    this.collected = new Set(data.checkpoint?.collected ?? []);
    this.pickupSeq = 0;
    this.checkpoints = [];
    this.npcs = [];
    this.groups = [];
    this.elapsedMs = data.checkpoint?.elapsedMs ?? 0;
    this.ingredients = data.checkpoint?.ingredients ?? 0;
    this.points = data.checkpoint?.points ?? 0;
    this.totalIngredients = 0;
    this.finished = false;
    this.respectUntil = 0;
    this.staff = undefined;
    this.tug = undefined;
    this.slipZone = undefined;
    this.nextVogueAt = 0;
  }

  protected abstract buildLevel(): void;

  create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.paper);
    this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight + 64);
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
    this.cameras.main.setZoom(VIEW.zoom);
    this.cameras.main.setRoundPixels(true);

    const cp = this.resumeFrom;
    this.cool = new CoolMeter(cp ? Math.max(cp.cool, CHECKPOINT.minCool) : this.startCool);
    this.input_ = new InputState(this);
    this.solids = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();
    this.pickups = this.physics.add.group({ allowGravity: false, immovable: true });

    this.buildLevel();

    // dev shortcut: ?x=2400 starts Heavy T further into the level
    const startX = this.resumeFrom?.x ?? (Number(new URLSearchParams(location.search).get('x')) || 40);
    // checkpoints you already passed are already lit
    for (const c of this.checkpoints) if (c.x <= startX) this.lightCheckpoint(c, false);
    this.player = new Player(this, startX, this.floorY);
    this.physics.add.collider(this.player, this.solids);
    this.physics.add.overlap(this.player, this.pickups, (_p, obj) => this.collect(obj as Phaser.Physics.Arcade.Image));
    this.physics.add.overlap(this.player, this.hazards, (_p, obj) => this.hitHazard(obj as Phaser.GameObjects.GameObject));
    for (const npc of this.npcs) {
      this.physics.add.overlap(this.player, npc, () => this.bumpInto(npc));
    }
    if (this.exit) this.physics.add.overlap(this.player, this.exit, () => this.complete());
    this.player.on('action', (a: PlayerAction) => this.doAction(a));

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12, 0, 0);
    this.cameras.main.setDeadzone(40, 60);

    this.cool.on('change', (v: number, delta: number, reason: CoolReason) => {
      this.floatCoolChange(delta, reason);
      if (DEBUG) console.log(`[cool] ${reason} ${delta} -> ${v} @${Math.round(this.player?.x ?? 0)}`);
    });
    this.cool.once('snap', () => this.snap());

    this.scene.launch('Hud', { level: this });
    this.cleanSince = 0;
  }

  update(time: number, delta: number): void {
    if (!this.finished) this.elapsedMs += delta;
    this.player.frazzled = this.cool.value < MOOD.frazzledBelow;
    this.player.update(this.input_, time);
    if (this.staff && !this.staff.done) this.staff.tick(delta, this.player, this.playerHidden());
    this.updateTug(time);
    for (const c of this.checkpoints) if (!c.lit && !this.finished && this.player.x >= c.x) this.lightCheckpoint(c, true);
    if (this.slipZone && !this.player.slipping && !this.physics.overlap(this.player, this.slipZone)) this.slipZone = undefined;
    this.vogueWatch(time);
    // respect: people jump out of your way
    if (time < this.respectUntil) {
      const p = this.player;
      for (const npc of this.npcs) {
        const dx = (npc.x - p.x) * p.facing;
        if (npc.blocking && dx > -10 && dx < BAG.respectDodgeRange && Math.abs(npc.y - p.y) < 40) npc.dodge();
      }
    }
    for (const npc of this.npcs) npc.update(time, delta);
    for (const g of this.groups) g.update();

    // fell off the world (later levels have gaps): pitfall, respawn near where you fell
    if (this.player.y > this.worldHeight + 40) {
      this.cool.apply(COOL.pitfall, 'pitfall');
      this.player.setPosition(Math.max(40, this.player.x - 80), 40);
      this.player.setVelocity(0, 0);
    }

    // clean section bonus: no bumps for N seconds
    if (!this.finished) {
      this.cleanSince += delta;
      if (this.cleanSince >= COOL.cleanSectionSeconds * 1000) {
        this.cleanSince = 0;
        this.cool.apply(COOL.cleanSection, 'cleanSection');
      }
    }
  }

  // ---------- builders for subclasses ----------

  /** Solid ground from x1 to x2. */
  protected ground(x1: number, x2: number, color: number = PALETTE.floor): void {
    const r = this.add.rectangle((x1 + x2) / 2, this.floorY + 8, x2 - x1, 16, color).setDepth(2);
    this.solids.add(r);
    this.add.rectangle((x1 + x2) / 2, this.floorY + 0.5, x2 - x1, 1, PALETTE.ink).setDepth(3);
  }

  /** A shelf you can jump up through and stand on. */
  protected platform(x: number, y: number, w: number, color: number = PALETTE.shelfDark): void {
    const r = this.add.rectangle(x + w / 2, y + 3, w, 6, color).setDepth(3);
    this.solids.add(r);
    const body = r.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.down = false;
    body.checkCollision.left = false;
    body.checkCollision.right = false;
  }

  /**
   * A checkpoint: the store-directory "You are here" sign. Its star lights up as you pass it, and a
   * snap after that brings you back here with the Cool you had (never less than CHECKPOINT.minCool).
   */
  protected checkpoint(x: number): void {
    const tex = this.textures.exists('directory') ? 'directory' : 'directory-ph';
    this.add.image(x, this.floorY, tex).setOrigin(0.5, 1).setDepth(1);
    const star = this.add.star(x + DIRECTORY_STAR.x, this.floorY - DIRECTORY_STAR.y, 5, 2.2, 5, 0xffd447).setStrokeStyle(1, PALETTE.coral).setDepth(2).setVisible(false);
    this.checkpoints.push({ x, star, lit: false });
  }

  private lightCheckpoint(c: CheckpointSign, announce: boolean): void {
    c.lit = true;
    c.star.setVisible(true);
    this.tweens.add({ targets: c.star, scale: 1.35, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    if (!announce) return;
    this.lastCheckpoint = {
      x: c.x + 12,
      cool: this.cool.value,
      elapsedMs: this.elapsedMs,
      ingredients: this.ingredients,
      points: this.points,
      collected: [...this.collected],
    };
    this.floatText(c.x, this.floorY - 70, 'YOU ARE HERE', CSS.coral);
    this.events.emit('checkpoint');
  }

  private addPoints(n: number, label = ''): void {
    this.points += n;
    this.floatText(this.player.x, this.player.y - 74, `${label ? label + ' ' : ''}+${n}`, '#B8860B');
  }

  /**
   * A display sign hanging from the ceiling down to just above Heavy T's crouched head.
   * Walk into it standing up and you bonk it; duckwalk under it. Too tall to jump over.
   */
  protected hangingSign(x: number, text: string, w = 64): void {
    const bottom = this.floorY - PLAYER.crouchHeight - 10; // clears the duckwalking head
    const top = 30;
    // strings up to the ceiling
    this.add.rectangle(x - w / 2 + 6, (top + bottom) / 2, 1, bottom - top, PALETTE.ink).setDepth(5).setAlpha(0.6);
    this.add.rectangle(x + w / 2 - 6, (top + bottom) / 2, 1, bottom - top, PALETTE.ink).setDepth(5).setAlpha(0.6);
    this.add.rectangle(x, bottom - 9, w, 18, PALETTE.coral).setDepth(6).setStrokeStyle(1, PALETTE.ink);
    this.add
      .text(x, bottom - 9, text, { fontFamily: FONT, fontSize: '7px', fontStyle: 'bold', color: CSS.paper, resolution: 4, align: 'center' })
      .setOrigin(0.5)
      .setDepth(7);
    // the whole hang is the hazard, so there's no hopping over it
    const zone = this.add.rectangle(x, (top + bottom) / 2, w - 8, bottom - top, 0x000000, 0);
    zone.setData('cost', COOL.bump); // a bonk, not a fall
    this.hazards.add(zone);
  }

  /** A demo counter: solid top you can hop onto, with a sign above it. */
  protected station(x: number, text: string): void {
    this.add.image(x, this.floorY, 'station').setOrigin(0.5, 1).setDepth(4);
    this.platform(x - 20, this.floorY - 32, 40, PALETTE.coral);
    this.sign(x, this.floorY - 64, text, 7, CSS.ink, '#F2F0EAdd');
  }

  protected addNpc(npc: Npc): Npc {
    this.npcs.push(npc);
    return npc;
  }

  protected addGroup(build: (onCreate: (n: Npc) => void) => NpcGroup): void {
    const g = build((n) => this.npcs.push(n));
    this.groups.push(g);
  }

  protected addPickup(kind: PickupKind, x: number, y: number): Phaser.Physics.Arcade.Image {
    const tex = { coffee: 'coffee', goodSample: 'sample', grossSample: 'sample', hotDog: 'hotdog', ingredient: 'ingredient', coupon: 'coupon' }[kind];
    const img = this.pickups.create(x, y, tex) as Phaser.Physics.Arcade.Image;
    const id = this.pickupSeq++;
    img.setData('kind', kind).setData('id', id).setDepth(8);
    if (kind === 'coupon') this.tweens.add({ targets: img, y: y - 2, angle: 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    if (kind === 'ingredient') {
      this.totalIngredients++;
      this.tweens.add({ targets: img, y: y - 3, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    if (kind === 'grossSample') {
      img.setTint(PALETTE.gross);
      this.addFlies(img);
    }
    // already taken before the checkpoint you restarted from
    if (this.collected.has(id)) img.disableBody(true, true);
    return img;
  }

  /** The tell for a gross sample. */
  private addFlies(target: Phaser.GameObjects.Image): void {
    for (let i = 0; i < 3; i++) {
      const fly = this.add.image(target.x, target.y, 'fly').setDepth(9);
      const r = 6 + i * 2;
      const speed = 500 + i * 170;
      this.tweens.addCounter({
        from: 0,
        to: Math.PI * 2,
        duration: speed,
        repeat: -1,
        onUpdate: (tw) => {
          const a = (tw.getValue() ?? 0) + i * 2;
          fly.setPosition(target.x + Math.cos(a) * r, target.y - 6 + Math.sin(a * 2) * 3);
          fly.setVisible(target.active);
        },
      });
    }
  }

  protected addHazard(x: number, y: number, w: number, h: number, color: number, label?: string): Phaser.GameObjects.Rectangle {
    const r = this.add.rectangle(x, y - h / 2, w, h, color).setDepth(6).setStrokeStyle(1, PALETTE.ink);
    this.hazards.add(r);
    if (label) this.sign(x, y - h - 4, label, 7);
    return r;
  }

  protected sign(x: number, y: number, text: string, size = 10, color: string = CSS.ink, bg?: string): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, text, {
        fontFamily: FONT,
        fontSize: `${size}px`,
        fontStyle: 'bold',
        color,
        backgroundColor: bg,
        padding: bg ? { x: 3, y: 1 } : undefined,
        resolution: 4,
        align: 'center',
      })
      .setOrigin(0.5, 1)
      .setDepth(1);
  }

  protected exitDoor(x: number): void {
    this.exit = this.physics.add.staticImage(x, this.floorY - 30, 'exit').setDepth(1);
    this.sign(x, this.floorY - 64, 'EXIT', 10, CSS.coral);
  }

  private exit?: Phaser.Physics.Arcade.Image;

  // ---------- interactions ----------

  private bumpInto(npc: Npc): void {
    if (this.finished || !npc.blocking) return;
    if (this.time.now < this.respectUntil) return npc.dodge();
    if (this.player.hurt(npc.x)) {
      this.cool.apply(COOL.bump, 'bump');
      this.cleanSince = 0;
      npc.say(Phaser.Utils.Array.GetRandom(['hey!', 'watch it', 'ow', 'ugh', 'excuse YOU']), 700);
    }
  }

  private hitHazard(obj: Phaser.GameObjects.GameObject): void {
    if (this.finished) return;
    const zone = obj as Phaser.GameObjects.Rectangle;
    if (zone.getData('slip')) {
      // one slip per puddle: you have to step off it before it can get you again
      if (this.slipZone === zone) return;
      if (this.player.slip()) {
        this.slipZone = zone;
        this.cool.apply(COOL.slip, 'slip');
        this.cleanSince = 0;
        this.time.delayedCall(700, () => this.playerSays(Phaser.Utils.Array.GetRandom(LINES.slip), PALETTE.blue));
      }
      return;
    }
    // knock Heavy T back out the side he came in, so a wide hazard can't juggle him
    const fromX = this.player.x < zone.x ? this.player.x + 10 : this.player.x - 10;
    if (this.player.hurt(fromX)) {
      this.cool.apply((zone.getData('cost') as number | undefined) ?? COOL.pitfall, 'pitfall');
      this.cleanSince = 0;
    }
  }

  private collect(obj: Phaser.Physics.Arcade.Image): void {
    if (!obj.active || this.finished) return;
    const kind = obj.getData('kind') as PickupKind;
    obj.disableBody(true, true);
    switch (kind) {
      case 'coffee':
        this.cool.apply(COOL.coffee, 'coffee');
        break;
      case 'goodSample':
        this.addPoints(SCORE.goodSample, 'tasty');
        break;
      case 'coupon':
        this.addPoints(SCORE.coupon);
        break;
      case 'grossSample':
        this.cool.apply(COOL.grossSample, 'grossSample');
        this.cameras.main.flash(120, 140, 160, 60);
        break;
      case 'hotDog':
        this.cool.apply(COOL.hotDog, 'hotDog');
        break;
      case 'ingredient':
        this.ingredients++;
        this.floatText(this.player.x, this.player.y - 70, `ingredient ${this.ingredients}/${this.totalIngredients}`, CSS.ink);
        this.events.emit('ingredient', this.ingredients);
        break;
    }
    if (!RESTOCKS.includes(kind)) this.collected.add(obj.getData('id') as number);
    // samples restock
    if (RESTOCKS.includes(kind)) {
      this.time.delayedCall(5000, () => obj.enableBody(true, obj.x, obj.y, true, true));
    }
  }

  private doAction(action: PlayerAction): void {
    if (this.finished) return;
    const p = this.player;
    if (action === 'excuse') {
      // polite: you have to be close, and it moves at most two people
      this.playerSays(this.line('excuse'), this.cool.value >= MOOD.politeAt ? PALETTE.blue : PALETTE.ink);
      this.inFront(ACTION.excuseReach)
        .slice(0, ACTION.excuseMaxPeople)
        .forEach((npc) => npc.requestPass());
    } else if (action === 'yell') {
      // a yell carries: everyone in range, whole groups at once
      this.playerSays(this.line('yell'), this.cool.value < MOOD.frazzledBelow ? PALETTE.coral : PALETTE.warn);
      this.cool.apply(COOL.yell, 'yell');
      this.cameras.main.shake(100, 0.003);
      this.yellRing();
      for (const npc of this.npcs) {
        if (Math.abs(npc.x - p.x) <= ACTION.yellRadius && Math.abs(npc.y - p.y) < 60) npc.hearYell();
      }
    } else if (action === 'bag') {
      const hits = this.inFront(BAG.reach);
      this.bagArc();
      if (!hits.length) {
        this.playerSays('(swings at nothing)', PALETTE.npcDark);
        return;
      }
      this.playerSays(Phaser.Utils.Array.GetRandom(LINES.bag), PALETTE.coral);
      this.cool.apply(COOL.bag, 'bag');
      this.cameras.main.shake(140, 0.006);
      hits.forEach((npc) => {
        npc.getBagged(p.x);
        const poof = this.add.circle(npc.x, npc.y - 30, 6, 0xffffff, 0.9).setDepth(30).setStrokeStyle(1, PALETTE.ink);
        this.tweens.add({ targets: poof, scale: 2.2, alpha: 0, duration: 260, onComplete: () => poof.destroy() });
      });
      // reward: for a while, everyone gets out of your way
      this.respectUntil = this.time.now + BAG.respectMs;
      this.events.emit('respect', BAG.respectMs);
      // risk: the staff saw that
      this.startChase();
    }
  }

  /** Mood-appropriate line for Heavy T, by how much Cool he has left. */
  private line(kind: 'excuse' | 'yell'): string {
    const c = this.cool.value;
    const tier = c >= MOOD.politeAt ? 'polite' : c >= MOOD.shortAt ? 'short' : 'frazzled';
    return Phaser.Utils.Array.GetRandom(LINES[kind][tier]);
  }

  /** Blocking people in front of Heavy T within `reach`, nearest first. */
  private inFront(reach: number): Npc[] {
    const p = this.player;
    return this.npcs
      .filter((npc) => {
        if (!npc.blocking) return false;
        const dx = (npc.x - p.x) * p.facing;
        return dx > -12 && dx <= reach + npc.width / 2 && Math.abs(npc.y - p.y) < 40;
      })
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
  }

  /** Shows how far a yell carries. */
  private yellRing(): void {
    const r = this.add.circle(this.player.x, this.player.y - 30, 10).setStrokeStyle(2, PALETTE.warn, 0.8).setDepth(25);
    this.tweens.add({ targets: r, radius: ACTION.yellRadius, alpha: 0, duration: 320, onComplete: () => r.destroy() });
  }

  /** The swing, drawn as a quick arc in front of Heavy T. */
  private bagArc(): void {
    const p = this.player;
    const g = this.add.graphics().setDepth(25);
    g.lineStyle(3, PALETTE.paper, 0.9);
    g.beginPath();
    const cx = p.x + p.facing * 10;
    const a0 = p.facing > 0 ? -1.2 : Math.PI + 1.2;
    const a1 = p.facing > 0 ? 0.9 : Math.PI - 0.9;
    g.arc(cx, p.y - 30, BAG.reach * 0.7, Math.min(a0, a1), Math.max(a0, a1));
    g.strokePath();
    this.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
  }

  // ---------- the bag's risk: staff chase ----------

  respectUntil = 0;
  staff?: Staff;

  private startChase(): void {
    if (this.staff && !this.staff.done) return; // already after you
    const cam = this.cameras.main;
    const fromLeft = this.player.facing > 0; // they come from behind you
    const x = fromLeft ? cam.worldView.left - 140 : cam.worldView.right + 140; // a head start: you hear them before they reach you
    const staff = new Staff(this, Phaser.Math.Clamp(x, 10, this.worldWidth - 10), this.floorY);
    this.staff = staff;
    this.physics.add.overlap(this.player, staff, () => {
      if (staff.done || staff.tugging || this.tug || this.finished || this.playerHidden()) return;
      this.startTug(staff);
    });
    staff.once('end', (result: ChaseResult) => this.events.emit('chase-end', result));
    this.events.emit('chase-start', BAG.staffChaseMs);
  }

  // ---------- caught: tug-of-war over the Ducci tote ----------

  tug?: { staff: Staff; startedAt: number; mashes: number; presses: number[]; nextDrainAt: number; ending: boolean };
  private nextVogueAt = 0;
  private resumeFrom?: Checkpoint;
  /** the checkpoint a snap sends you back to (none yet = the start of the level) */
  private lastCheckpoint?: Checkpoint;
  private checkpoints: CheckpointSign[] = [];
  private collected = new Set<number>();
  private pickupSeq = 0;
  private slipZone?: Phaser.GameObjects.GameObject;

  /** 0..1 toward breaking free. */
  get tugProgress(): number {
    return this.tug ? Math.min(1, this.tug.mashes / TUG.escapeMashes) : 0;
  }
  /** ms until the second employee shows up. */
  get tugMsLeft(): number {
    return this.tug ? Math.max(0, TUG.backupAtMs - (this.time.now - this.tug.startedAt)) : 0;
  }

  private startTug(staff: Staff): void {
    const p = this.player;
    const dir = Math.sign(staff.x - p.x) || p.facing;
    p.startTug(dir);
    staff.grab(p.x + dir * 34, dir);
    this.input_.resetPresses(); // only presses from here on count as mashes
    this.tug = { staff, startedAt: this.time.now, mashes: 0, presses: [], nextDrainAt: this.time.now + TUG.drainEveryMs, ending: false };
    this.cleanSince = 0;
    this.cameras.main.shake(160, 0.005);
    this.events.emit('tug-start');
  }

  /** Mash to break free. Cool drains every second, less the faster you mash. Too long and backup arrives. */
  private updateTug(time: number): void {
    const t = this.tug;
    if (!t || t.ending || this.finished) return;
    if (this.input_.actionPressed) {
      t.mashes++;
      t.presses.push(time);
      this.player.tugJerk();
      const s = t.staff;
      this.tweens.add({ targets: s, x: s.x - Math.sign(s.x - this.player.x) * 2, duration: 50, yoyo: true });
      if (t.mashes >= TUG.escapeMashes) return this.escapeTug();
    }
    if (time >= t.nextDrainAt) {
      t.nextDrainAt += TUG.drainEveryMs;
      const rate = t.presses.filter((x) => x > time - TUG.drainEveryMs).length;
      const drain = rate >= TUG.fastRate ? TUG.drainFast : rate >= TUG.steadyRate ? TUG.drainSteady : TUG.drainSlow;
      this.cool.apply(drain, 'staff');
      if (this.finished) return; // that was the last of his Cool
    }
    if (time - t.startedAt >= TUG.backupAtMs) this.backupArrives();
  }

  private escapeTug(): void {
    const t = this.tug!;
    this.tug = undefined;
    const dir = Math.sign(t.staff.x - this.player.x) || 1;
    t.staff.stumble(dir);
    this.player.endTug();
    this.player.setVelocityX(-dir * 120); // stumbles back, bag hugged to his chest
    this.playerSays(Phaser.Utils.Array.GetRandom(LINES.tugWin), PALETTE.coral);
    this.cameras.main.shake(120, 0.004);
    this.events.emit('tug-end', 'escaped');
  }

  /** Still held: a second employee grabs the other strap. Two against one is a meltdown. */
  private backupArrives(): void {
    const t = this.tug!;
    t.ending = true;
    const dir = Math.sign(t.staff.x - this.player.x) || 1;
    const backup = new Staff(this, this.player.x - dir * 200, this.floorY, "I'll get the other strap!");
    backup.tugging = true; // walks in on a tween, not chasing
    backup.setFlipX(dir < 0 ? false : true);
    this.tweens.add({
      targets: backup,
      x: this.player.x - dir * 28,
      duration: 650,
      ease: 'Quad.easeOut',
      onComplete: () => {
        backup.setAngle(-dir * 12);
        t.staff.win();
        this.tug = undefined;
        this.events.emit('tug-end', 'backup');
        this.cool.apply(-this.cool.value, 'staff'); // that's it, that's the meltdown
      },
    });
  }

  /** People can't help reacting to the duckwalk. */
  private vogueWatch(time: number): void {
    const p = this.player;
    if (!p.crouching || time < this.nextVogueAt || Math.abs(p.body!.velocity.x) < 10) return;
    const near = this.npcs.find((n) => n.active && Math.abs(n.x - p.x) < 90 && Math.abs(n.y - p.y) < 40);
    if (!near) return;
    near.say(Phaser.Utils.Array.GetRandom(LINES.vogue), 1200);
    this.nextVogueAt = time + 3500;
  }

  /** Up on a shelf, where the staff can't reach. */
  playerHidden(): boolean {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    return (body.blocked.down || body.touching.down) && this.player.y < this.floorY - 20;
  }

  private bubble?: Phaser.GameObjects.Text;
  private playerSays(text: string, color: number = PALETTE.blue): void {
    this.bubble?.destroy();
    const b = this.add
      .text(this.player.x, this.player.y - 68, text, {
        fontFamily: FONT,
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#' + color.toString(16).padStart(6, '0'),
        backgroundColor: CSS.paper,
        padding: { x: 2, y: 1 },
        resolution: 4,
      })
      .setOrigin(0.5, 1)
      .setDepth(60);
    this.bubble = b;
    this.tweens.add({ targets: b, y: b.y - 8, alpha: 0, delay: 500, duration: 400, onComplete: () => b.destroy() });
  }

  private floatCoolChange(delta: number, reason: CoolReason): void {
    if (delta === 0) return;
    const label = { bump: '', pitfall: '', slip: 'slipped ', yell: '', bag: 'swing ', staff: 'tug ', coffee: 'coffee ', goodSample: '', grossSample: 'gross ', hotDog: '$1.50 ', cleanSection: 'calm ' }[reason];
    const text = `${label}${delta > 0 ? '+' : ''}${delta} cool`;
    this.floatText(this.player.x, this.player.y - 84, text, delta > 0 ? '#2E7D32' : CSS.coral);
  }

  floatText(x: number, y: number, text: string, color: string): void {
    const t = this.add
      .text(x, y, text, { fontFamily: FONT, fontSize: '8px', fontStyle: 'bold', color, resolution: 4, stroke: CSS.paper, strokeThickness: 2 })
      .setOrigin(0.5, 1)
      .setDepth(70);
    this.tweens.add({ targets: t, y: y - 16, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }

  // ---------- endings ----------

  /** Losing your cool, the diva way: freeze the world, push in, collapse, flash, cut to overhead. */
  private snap(): void {
    if (this.finished) return;
    this.finished = true;
    this.player.setVelocity(0, 0);
    (this.player.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.physics.pause();
    this.anims.globalTimeScale = 1;
    this.npcs.forEach((n) => n.anims?.pause());
    this.scene.get('Hud')?.scene.setVisible(false);

    const cam = this.cameras.main;
    cam.stopFollow();
    cam.pan(this.player.x, this.player.y - 32, 700, 'Sine.easeInOut');
    cam.zoomTo(3.4, 900, 'Sine.easeInOut');
    cam.shake(600, 0.008);
    // everyone stops and stares
    this.npcs.forEach((n) => n.say(Phaser.Utils.Array.GetRandom(['...', 'oh no', 'is he ok?', '*filming*']), 2600));

    this.player.snapOut(() => {
      this.time.delayedCall(450, () => {
        cam.flash(180, 255, 255, 255);
        this.time.delayedCall(160, () => {
          this.scene.stop('Hud');
          this.scene.pause();
          this.scene.launch('Snap', { levelKey: this.scene.key, startCool: this.startCool, attempt: this.attempt, checkpoint: this.lastCheckpoint });
        });
      });
    });
  }

  private complete(): void {
    if (this.finished) return;
    this.finished = true;
    this.player.frozen = true;
    this.player.setVelocityX(0);
    const seconds = this.elapsedMs / 1000;
    const timeBonus = Math.max(SCORE.timeBonusMin, Math.round(SCORE.timeBonusBase - SCORE.timeBonusPerSecond * seconds));
    const collectibles =
      this.points +
      this.ingredients * SCORE.ingredient +
      (this.totalIngredients > 0 && this.ingredients === this.totalIngredients ? SCORE.allIngredientsBonus : 0);
    const noSnapBonus = this.attempt === 1 ? SCORE.noSnapBonus : 0;
    const score = Math.round(timeBonus * this.cool.ratio) + collectibles + noSnapBonus;
    const { best, isNewBest } = saveBest(this.scene.key, score);
    const result: LevelResult = {
      levelKey: this.scene.key,
      levelName: this.levelName,
      seconds,
      cool: this.cool.value,
      ingredients: this.ingredients,
      totalIngredients: this.totalIngredients,
      timeBonus,
      collectibles,
      noSnapBonus,
      score,
      tier: tierFor(score),
      best,
      isNewBest,
      attempt: this.attempt,
    };
    this.time.delayedCall(500, () => {
      this.scene.stop('Hud');
      this.scene.pause();
      this.scene.launch('Results', result);
    });
  }
}
