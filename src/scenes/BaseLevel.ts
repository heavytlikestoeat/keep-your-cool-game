import Phaser from 'phaser';
import CAR_LIGHTS from '../config/carLights.json';
import CAR_WHEELS from '../config/carWheels.json';
import { ACTION, BAG, CART, CARS, GAS, CHASE, CHECKPOINT, CHILL, COOL, COUNTER, LADY, LINES, MOOD, PLAYER, SCORE, TUG, VIEW } from '../config/tuning';
import { CSS, FONT, PALETTE } from '../config/palette';
import { CoolMeter, type CoolReason } from '../systems/CoolMeter';
import type { TutorialCard } from './OverlayScenes';
import { InputState } from '../systems/InputState';
import { levelViewport } from '../systems/PlayArea';
import { Player, type PlayerAction } from '../entities/Player';
import { EVERYDAY, shopperFrame, AppShopper, FreezerOpener, Npc, NpcGroup, Popper, Shuffler, SpaceHolder } from '../entities/Npc';
import { Staff, type ChaseResult } from '../entities/Staff';
import { ChickenChaser } from '../entities/ChickenChaser';
import phoneMeta from '../../assets/sprites/phone-hand.json';
import chasersMeta from '../../assets/sprites/chasers.json';
import extrasMeta from '../../assets/sprites/extras.json';
import ladyMeta from '../../assets/sprites/lady.json';
import stockersMeta from '../../assets/sprites/stockers.json';
import hazardsMeta from '../../assets/sprites/hazards.json';
import { saveBest, tierFor } from '../systems/Progress';

const DEBUG = new URLSearchParams(location.search).has('debug');
/** dev shortcut: ?notut skips the tutorial cards */
const NO_TUTORIALS = new URLSearchParams(location.search).has('notut');

/** Everything needed to pick a level back up at a checkpoint. */
export interface Checkpoint {
  x: number;
  cool: number;
  elapsedMs: number;
  ingredients: number;
  points: number;
  /** ids of one-time pickups already taken, so they don't come back */
  collected: number[];
  /** practice: a retry drops you back into the chicken chase this far in */
  chaseSkip?: number;
}

export interface LevelStartData {
  startCool?: number;
  attempt?: number;
  /** restart here after a snap */
  checkpoint?: Checkpoint;
  /** "Jump to" from the title screen: start at this x (a checkpoint sign) */
  startX?: number;
  /** "Jump to" the chicken chase's last stretch: skip this share of the run */
  chaseSkip?: number;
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
/** Muted shirt colors for crowds. */
/** single-frame poses on the lady sheet (see assets/sprites/lady.json) */
const LADY_FRAMES = { flat: (ladyMeta.tags as Record<string, number[]>).flat[0], guard: (ladyMeta.tags as Record<string, number[]>).guard[0] };
/** the Stole Paycheck crew's stocking jobs (see assets/sprites/stockers.json) */
const STOCKERS = stockersMeta as { columns: number; rows: string[]; tags: { toss: number[]; fumble: number[] } };
const CROWD_TINTS = [0xc9c3d8, 0xd8cfc3, 0xbfd3cf, 0xd8c3c3, 0xe6d3a3, 0xb8c8e0, 0xe0b8c8];
/** Where the "you are here" star sits on the directory sign, from its bottom center. */
const DIRECTORY_STAR = { x: 4, y: 33 };

type PickupKind = 'coffee' | 'goodSample' | 'grossSample' | 'hotDog' | 'ingredient' | 'coupon' | 'meat';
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
    this.tickers = [];
    this.outdoors = [];
    // dev shortcut: ?cool=25 starts the level at that Cool
    const devCool = Number(new URLSearchParams(location.search).get('cool'));
    this.startCool = data.startCool ?? (devCool > 0 ? devCool : COOL.start);
    this.attempt = data.attempt ?? 1;
    this.resumeFrom = data.checkpoint;
    this.jumpX = data.startX;
    this.chaseSkip = data.chaseSkip ?? (Number(new URLSearchParams(location.search).get('chase')) || 0);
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
    this.inSetPiece = false;
    this.cartFamilies = 0;
    this.slipZone = undefined;
    this.nextVogueAt = 0;
    this.bossReact = undefined;
    this.chaseProps = [];
  }

  protected abstract buildLevel(): void;

  create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.paper);
    this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight + 64);
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
    this.cameras.main.setZoom(VIEW.zoom);
    levelViewport(this);
    this.cameras.main.setRoundPixels(true);

    Npc.costmoreFrom = this.costmoreFrom;
    const cp = this.resumeFrom;
    this.cool = new CoolMeter(cp ? Math.max(cp.cool, CHECKPOINT.minCool) : this.startCool);
    this.input_ = new InputState(this);
    this.solids = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();
    this.pickups = this.physics.add.group({ allowGravity: false, immovable: true });
    this.things = this.physics.add.group();
    this.movers = this.physics.add.group({ allowGravity: false, immovable: true });

    this.buildLevel();

    // dev shortcut: ?x=2400 starts Heavy T further into the level
    const startX = this.resumeFrom?.x ?? this.jumpX ?? (Number(new URLSearchParams(location.search).get('x')) || 40);
    // checkpoints you already passed are already lit
    for (const c of this.checkpoints) if (c.x <= startX) this.lightCheckpoint(c, false);
    this.player = new Player(this, startX, this.floorY);
    // jumped in from the title screen: a snap brings you back here, not to the start of the level
    if (this.jumpX !== undefined && !this.resumeFrom) {
      this.lastCheckpoint = { x: startX, cool: this.cool.value, elapsedMs: 0, ingredients: 0, points: 0, collected: [], chaseSkip: this.chaseSkip || undefined };
    }
    // one-way ledges let you drop through: hold down while standing on one
    this.physics.add.collider(this.player, this.solids, undefined, (_p, s) =>
      !((s as Phaser.GameObjects.GameObject).getData('oneway') && this.time.now < this.dropUntil), this);
    this.physics.add.overlap(this.player, this.pickups, (_p, obj) => this.collect(obj as Phaser.Physics.Arcade.Image));
    this.physics.add.overlap(this.player, this.hazards, (_p, obj) => this.hitHazard(obj as Phaser.GameObjects.GameObject));
    for (const npc of this.npcs) {
      this.physics.add.overlap(this.player, npc, () => this.bumpInto(npc));
    }
    if (this.exit) this.physics.add.overlap(this.player, this.exit, () => this.complete());
    this.physics.add.collider(this.things, this.solids, (t) => this.thingLanded(t as Phaser.Physics.Arcade.Image));
    this.physics.add.overlap(this.player, this.things, (_p, t) => this.hitByThing(t as Phaser.Physics.Arcade.Image));
    this.physics.add.collider(
      this.player,
      this.movers,
      (_p, m) => {
        const mover = m as Phaser.Physics.Arcade.Image;
        // riding on top of a moving car is fine; getting hit by one isn't (once per car)
        const pb = this.player.body as Phaser.Physics.Arcade.Body;
        const mb = mover.body as Phaser.Physics.Arcade.Body;
        if (pb.bottom <= mb.top + 4 && !mover.getData('noRide')) return; // (a person isn't a platform: landing on one still costs Cool)
        if (mover.getData('moving') && this.player.hurt(mover.x)) {
          this.cool.apply(COOL.bump, 'bump');
          mover.setData('ghost', true); // it already got you: let it pass through instead of shoving you down the lot
          mover.setDepth(Math.max(mover.depth, 11)); // and it goes on past in front of you
        }
      },
      (_p, m) => !(m as Phaser.Physics.Arcade.Image).getData('ghost'),
    );
    this.player.on('action', (a: PlayerAction) => this.doAction(a));

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12, 0, 0);
    this.cameras.main.setDeadzone(40, 60);

    this.cool.on('change', (v: number, delta: number, reason: CoolReason) => {
      this.floatCoolChange(delta, reason);
      if (DEBUG) console.log(`[cool] ${reason} ${delta} -> ${v} @${Math.round(this.player?.x ?? 0)}`);
    });
    this.cool.once('snap', () => this.snap());

    this.scene.launch('Hud', { level: this });
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.cleanSince = 0;
  }

  update(time: number, delta: number): void {
    if (!this.finished) this.elapsedMs += delta;
    this.player.frazzled = this.cool.value < MOOD.frazzledBelow;
    this.player.update(this.input_, time);
    this.dropThrough(time);
    if (this.staff && !this.staff.done) this.staff.tick(delta, this.player, this.playerHidden());
    this.updateTug(time);
    for (const t of this.tickers) t(time, delta);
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

  /** Hold down on a ledge (a display, a barrel, a shelf) for a beat and you drop down through it. */
  private dropUntil = 0;
  private downSince = -1;
  private dropThrough(time: number): void {
    const p = this.player;
    const b = p.body as Phaser.Physics.Arcade.Body;
    if (!this.input_.down || p.frozen || !(b.blocked.down || b.touching.down)) { this.downSince = -1; return; }
    if (this.downSince < 0) this.downSince = time;
    if (time - this.downSince < PLAYER.dropHoldMs) return;
    const onLedge = this.solids.getChildren().some((o) => {
      if (!o.getData('oneway')) return false;
      const sb = (o as Phaser.GameObjects.Rectangle).body as Phaser.Physics.Arcade.StaticBody;
      return Math.abs(b.bottom - sb.top) <= 2 && b.right > sb.left && b.left < sb.right;
    });
    if (!onLedge) return;
    this.dropUntil = time + 260;
    this.downSince = -1;
    b.setVelocityY(40);
  }

  // ---------- builders for subclasses ----------

  /** Solid ground from x1 to x2. */
  protected ground(x1: number, x2: number, color: number = PALETTE.floor): void {
    const r = this.add.rectangle((x1 + x2) / 2, this.floorY + 8, x2 - x1, 16, color).setDepth(2);
    this.solids.add(r);
    const line = this.add.rectangle((x1 + x2) / 2, this.floorY + 0.5, x2 - x1, 1, PALETTE.ink).setDepth(3);
    // where a painted backdrop covers this stretch, its own floor shows instead (the physics stays)
    if (this.plated(x1, x2)) {
      r.setAlpha(0);
      line.setAlpha(0);
    }
  }

  /** The stretches of the level covered by a painted backdrop plate. */
  private plates: [number, number][] = [];
  protected plated(x1: number, x2: number): boolean {
    // covered by the union of the plates (two plates side by side cover a ground that spans both)
    let reach = x1;
    const sorted = [...this.plates].sort((p, q) => p[0] - q[0]);
    for (const [a, b] of sorted) {
      if (a - 1 > reach) break;
      reach = Math.max(reach, b + 1);
      if (reach >= x2) return true;
    }
    return reach >= x2;
  }

  /**
   * The far layer (Street Fighter style): wall bays drawn straight-on, all sharing one horizon,
   * repeated across world x1–x2 and scrolling at `factor` of the camera speed for depth. Only shows
   * inside x1–x2 (a world-space mask), so a section's wall hands off cleanly to the next one.
   * `wallH` is how much of each bay is wall; the rest of the screen below it is the near floor band.
   */
  protected farWall(keys: string[], x1: number, x2: number, opts: { factor?: number; wallH?: number; floorKey?: string; floorColor?: number; anchor?: number } = {}): boolean {
    if (!keys.every((k) => this.textures.exists(k))) return false;
    const f = opts.factor ?? 0.8;
    const wallH = opts.wallH ?? 176;
    const viewW = this.cameras.main.width / this.cameras.main.zoom;
    const mask = this.make.graphics({}, false).fillRect(x1, 0, x2 - x1, this.worldHeight).createGeometryMask();
    // layer x where the wall is visible: camera scroll s runs from x1 - viewW to x2; screen = L - s*f
    let from = (x1 - viewW) * f;
    const to = x2 * f + viewW;
    // line a bay boundary up with `anchor` (a set piece, like the entrance, sits next to it)
    if (opts.anchor !== undefined) {
      const w0 = this.textures.get(keys[0]).getSourceImage().width;
      from = opts.anchor - Math.ceil((opts.anchor - from) / w0) * w0;
    }
    let i = 0;
    for (let L = from; L < to; i++) {
      const key = keys[i % keys.length];
      const img = this.add.image(Math.round(L), 0, key).setOrigin(0, 0).setScrollFactor(f, 1).setDepth(0.02);
      img.setCrop(0, 0, img.width, wallH).setMask(mask);
      L += img.width;
    }
    // the near floor band, wall base to the bottom of the screen, moving with you
    const band = this.worldHeight - wallH;
    if (opts.floorKey && this.textures.exists(opts.floorKey)) {
      this.add.tileSprite(x1, wallH, x2 - x1, band, opts.floorKey).setOrigin(0, 0).setDepth(0.03);
    } else {
      this.add.rectangle((x1 + x2) / 2, wallH + band / 2, x2 - x1, band, opts.floorColor ?? PALETTE.floor).setDepth(0.03);
    }
    this.plates.push([x1, x2]);
    return true;
  }

  /** A fixture standing on the floor (mid layer), drawn in front of the wall and behind the characters. */
  protected fixture(key: string, x: number, opts: { y?: number; flip?: boolean; depth?: number } = {}): Phaser.GameObjects.Image | null {
    if (!this.textures.exists(key)) return null;
    return this.add.image(x, opts.y ?? this.floorY + 2, key).setOrigin(0.5, 1).setFlipX(!!opts.flip).setDepth(opts.depth ?? 0.5);
  }

  /** Mark x1–x2 as covered by painted art, so the greybox ground there hides (the physics stays). */
  protected markPlated(x1: number, x2: number): void {
    this.plates.push([x1, x2]);
  }

  /**
   * Phaser measures camera scroll from a point offset by half the zoom: an object at layer position P
   * with scroll factor f is on screen at P - scrollX * f - parallaxO (in world pixels). These helpers
   * do that math so parallax layers line up with the world.
   */
  protected get parallaxO(): number {
    const cam = this.cameras.main;
    return (cam.width / 2) * (1 - 1 / cam.zoom);
  }

  /** Where to put something on a layer moving at `factor` so it sits at world x when the camera centres on x. */
  protected layerX(x: number, factor: number): number {
    const viewW = this.cameras.main.width / this.cameras.main.zoom;
    return x * factor + (viewW / 2 + this.parallaxO) * (1 - factor);
  }

  /** Where to put a layer's left edge so it starts at the left of the screen when the view starts at world x. */
  protected layerStart(x: number, factor: number): number {
    return x * factor + this.parallaxO * (1 - factor);
  }

  /** Where a layer position is on screen right now (world pixels from the left edge of the view). */
  protected layerScreen(pos: number, factor: number): number {
    return pos - this.cameras.main.scrollX * factor - this.parallaxO;
  }

  /** An invisible ledge you can jump up through and stand on (the top of a display, a barrel, a crate). */
  protected ledge(x: number, y: number, w: number): void {
    const r = this.add.rectangle(x + w / 2, y + 3, w, 6, 0x000000).setAlpha(0).setDepth(3);
    this.solids.add(r);
    const body = r.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.down = false;
    r.setData('oneway', true);
    body.checkCollision.left = false;
    body.checkCollision.right = false;
  }

  /**
   * A straight-on market display, stretched to `bins` bins (cycling the painted ones, the end post last),
   * starting at world x. Front displays stand on the floor and you can stand on top of them. Back ones
   * stand against the wall, a little darker and drifting slower, and are just scenery. Returns its width.
   */
  protected display(kind: string, x: number, bins: number, opts: { back?: boolean; start?: number } = {}): number {
    const keys: string[] = [];
    for (let i = 0; this.textures.exists(`dsp-${kind}-${i}`); i++) keys.push(`dsp-${kind}-${i}`);
    if (!keys.length) return 0;
    const parts = Array.from({ length: bins }, (_, i) => keys[(i + (opts.start ?? 0)) % keys.length]).concat(`dsp-${kind}-end`);
    const back = !!opts.back;
    const f = back ? 0.92 : 1;
    const baseY = back ? this.worldHeight - 34 : this.floorY + 2;
    let w = 0;
    for (const k of parts) w += this.textures.get(k).getSourceImage().width;
    let L = back ? this.layerX(x + w / 2, f) - w / 2 : x;
    let h = 0;
    for (const k of parts) {
      const img = this.add.image(Math.round(L), baseY, k).setOrigin(0, 1).setScrollFactor(f, 1).setDepth(back ? 0.04 : 0.5);
      if (back) img.setTint(0xc9b8a6);
      L += img.width;
      h = Math.max(h, img.height);
    }
    if (!back) this.ledge(x + 2, baseY - h + 8, w - 4);
    return w;
  }

  /** Foreground pieces (a pillar, hanging plants) sliding past in front of everything, a bit faster than you. */
  protected foreground(key: string, xs: number[], factor = 1.3): void {
    if (!this.textures.exists(key)) return;
    for (const x of xs) {
      // pass in front of the player when the camera centres on world x
      this.add.image(this.layerX(x, factor), this.worldHeight, key).setOrigin(0.5, 1).setScrollFactor(factor, 1).setDepth(60);
    }
  }

  /**
   * A painted background plate (Street Fighter style), 216 px tall, shown from world x. Optional `width`
   * shows only that much of it, starting `srcX` px into the image (to trim an edge, or to line up a
   * doorway). Later plates draw over earlier ones. They sit just above the greybox walls and under
   * everything else. Returns false (and draws nothing) if the art isn't loaded, so the greybox stays.
   */
  protected backdrop(key: string, x: number, width?: number, srcX = 0): boolean {
    if (!this.textures.exists(key)) return false;
    const img = this.add.image(x - srcX, 0, key).setOrigin(0, 0).setDepth(0.02 + this.plates.length * 0.0001);
    const w = width ?? img.width - srcX;
    img.setCrop(srcX, 0, w, img.height);
    this.plates.push([x, x + w]);
    return true;
  }

  /**
   * Stretches of the level drawn as painted aisles: a platform at shelf height there is drawn as an
   * EMPTY shelf section (bare, nothing on it). The rule for players: if it's empty, you can stand on it.
   */
  protected shelfZones: [number, number][] = [];
  private emptyShelf(x: number, w: number): boolean {
    if (!this.shelfZones.some(([a, b]) => x >= a && x + w <= b) || !this.textures.exists('shelf-empty-mid')) return false;
    const F = this.floorY;
    this.add.tileSprite(x + 4, F, w - 8, 62, 'shelf-empty-mid').setOrigin(0, 1).setDepth(0.46);
    this.add.image(x, F, 'shelf-empty-l').setOrigin(0, 1).setDepth(0.46);
    this.add.image(x + w, F, 'shelf-empty-r').setOrigin(1, 1).setDepth(0.46);
    // picked over in the holiday rush: whatever's left, knocked over and spilled on the shelves
    const hash = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
    let k = 0;
    for (const shelfY of [F - 38, F - 16]) {
      for (let dx = 6; dx < w - 22; dx += 22 + Math.floor(hash(x + dx + shelfY) * 14)) {
        if (hash(x * 3 + dx + shelfY) < 0.35) continue; // some stretches are just bare
        const key = `debris-${Math.floor(hash(x + dx * 7 + k++) * 8)}`;
        if (!this.textures.exists(key)) continue;
        this.add.image(x + dx, shelfY + 3, key).setOrigin(0, 1).setDepth(0.47).setFlipX(hash(dx + x) < 0.5);
      }
    }
    // and a bit that made it to the floor
    const fk = `debris-${Math.floor(hash(x) * 8)}`;
    if (this.textures.exists(fk)) this.add.image(x + w - 10, F + 3, fk).setOrigin(0, 1).setDepth(0.48).setFlipX(true);
    return true;
  }

  /** A shelf you can jump up through and stand on. */
  protected platform(x: number, y: number, w: number, color: number = PALETTE.shelfDark): Phaser.GameObjects.Rectangle {
    const drawn = y === 140 && this.emptyShelf(x, w);
    const r = this.add.rectangle(x + w / 2, y + 3, w, 6, color).setDepth(3).setAlpha(drawn ? 0 : 1);
    this.solids.add(r);
    const body = r.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.down = false;
    r.setData('oneway', true);
    body.checkCollision.left = false;
    body.checkCollision.right = false;
    return r;
  }

  // ---------- set pieces: things that move and hurt, and the people who send them ----------

  /** Rolling fruit, falling boxes, thrown kale: moving things that cost Cool on contact. */
  protected things!: Phaser.Physics.Arcade.Group;
  /** Solid things that move (the spot stealer's car). Stand on them; get hit while they move and it costs Cool. */
  protected movers!: Phaser.Physics.Arcade.Group;
  protected tickers: ((time: number, delta: number) => void)[] = [];

  /**
   * Hand the camera back to Heavy T without a jump: it glides over to him (catching up as he moves)
   * and only then starts following again. (Phaser's startFollow snaps straight onto its target.)
   */
  protected easeFollow(): void {
    const cam = this.cameras.main;
    cam.stopFollow();
    let frames = 0;
    const glide = () => {
      const dx = this.player.x - cam.midPoint.x;
      if (Math.abs(dx) < 1.5 || ++frames > 120) { // (or it can't get there, at the edge of the world)
        this.tickers = this.tickers.filter((t) => t !== glide);
        cam.startFollow(this.player, true, 0.12, 0.12, 0, 0);
        return;
      }
      cam.scrollX += Math.sign(dx) * Math.max(0.6, Math.abs(dx) * 0.08);
    };
    this.tickers.push(glide);
  }

  /** Is Heavy T within `range` px (horizontally) of x? */
  protected near(x: number, range: number): boolean {
    return !!this.player && Math.abs(this.player.x - x) <= range;
  }

  /** Run `fn` every minMs..maxMs while `when()` is true (first time shortly after it becomes true). */
  protected every(minMs: number, maxMs: number, when: () => boolean, fn: () => void): void {
    let next = -1;
    this.tickers.push((time) => {
      if (this.finished || !this.player || !when()) return;
      if (next < 0) next = time + 400;
      if (time < next) return;
      next = time + Phaser.Math.Between(minMs, maxMs);
      fn();
    });
  }

  /** Run `fn` once, the first time `when()` is true. */
  protected once(when: () => boolean, fn: () => void): void {
    let done = false;
    this.tickers.push(() => {
      if (done || this.finished || !this.player || !when()) return;
      done = true;
      fn();
    });
  }

  protected spawnThing(
    x: number,
    y: number,
    key: string,
    vx: number,
    vy: number,
    opts: { cost?: number; reason?: CoolReason; breakOnLand?: boolean; lifeMs?: number; spin?: boolean; harmless?: boolean; onLand?: (t: Phaser.Physics.Arcade.Image) => void } = {},
  ): Phaser.Physics.Arcade.Image {
    const t = this.things.create(x, y, key) as Phaser.Physics.Arcade.Image;
    t.setDepth(7)
      .setData('cost', opts.cost ?? COOL.bump)
      .setData('reason', opts.reason ?? 'bump')
      .setData('breakOnLand', opts.breakOnLand ?? true)
      .setData('harmless', opts.harmless ?? false)
      .setData('onLand', opts.onLand);
    const b = t.body as Phaser.Physics.Arcade.Body;
    b.setGravityY(700).setVelocity(vx, vy).setBounce(0, 0.15);
    if (key.startsWith('fruit')) b.setCircle(t.width / 2);
    if (opts.spin) b.setAngularVelocity(vx * 3);
    this.time.delayedCall(opts.lifeMs ?? 6000, () => t.active && t.destroy());
    return t;
  }

  private thingLanded(t: Phaser.Physics.Arcade.Image): void {
    const b = t.body as Phaser.Physics.Arcade.Body;
    const onLand = t.getData('onLand') as ((t: Phaser.Physics.Arcade.Image) => void) | undefined;
    if (onLand) {
      t.setData('onLand', undefined);
      onLand(t);
      return;
    }
    if (t.getData('rolling')) return;
    if (!t.getData('breakOnLand')) {
      // rollers keep rolling, spinning the way they go
      t.setData('rolling', true);
      b.setAngularVelocity(b.velocity.x * 6);
      return;
    }
    if (t.getData('harmless')) return;
    t.setData('harmless', true);
    b.setVelocity(0, 0).setAngularVelocity(0);
    this.tweens.add({ targets: t, alpha: 0, delay: 250, duration: 300, onComplete: () => t.destroy() });
  }

  private hitByThing(t: Phaser.Physics.Arcade.Image): void {
    if (this.finished || t.getData('harmless')) return;
    if (this.player.hurt(t.x)) {
      this.cool.apply(t.getData('cost') as number, t.getData('reason') as CoolReason);
      this.cleanSince = 0;
      t.setData('harmless', true);
      const poof = this.add.circle(t.x, t.y, 5, 0xffffff, 0.9).setDepth(30);
      this.tweens.add({ targets: poof, scale: 2, alpha: 0, duration: 220, onComplete: () => poof.destroy() });
      t.destroy();
    }
  }

  /** A gap in the floor: the ground stops at x and picks up again at x + w. Fall in and it's a pitfall. */
  protected pothole(x: number, w = PLAYER.potholeWidth): void {
    if (this.textures.exists('pothole')) {
      this.add.image(x + w / 2, this.floorY - 1, 'pothole').setOrigin(0.5, 0).setDepth(3);
    } else {
      this.add.rectangle(x + w / 2, this.floorY + 10, w, 20, 0x2a2d33).setDepth(3);
      this.add.rectangle(x + w / 2, this.floorY + 1, w + 6, 3, 0x3b3f46).setDepth(3);
    }
    // Heavy T's body is wider than the gap's middle, so he'd stay propped on the edges and stroll
    // across. Instead: once his feet are over the middle of the hole and he isn't jumping, he's in.
    this.tickers.push(() => {
      const p = this.player;
      if (!p || this.finished || p.frozen) return;
      const b = p.body as Phaser.Physics.Arcade.Body;
      if (Math.abs(p.x - (x + w / 2)) < w / 2 - 6 && b.velocity.y >= 0 && p.y >= this.floorY - 1) this.fallInPothole(x);
    });
  }

  private fallInPothole(x: number): void {
    const p = this.player;
    this.cool.apply(COOL.pitfall, 'pitfall');
    this.cleanSince = 0;
    p.frozen = true;
    p.setVelocity(0, 0);
    (p.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    // drop in, then climb back out a few steps back
    this.tweens.add({
      targets: p,
      y: this.floorY + 26,
      duration: 220,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.time.delayedCall(250, () => {
          // drop back in from the top, a few steps back
          p.setPosition(x - 40, 30);
          (p.body as Phaser.Physics.Arcade.Body).setAllowGravity(true);
          (p.body as Phaser.Physics.Arcade.Body).reset(p.x, p.y);
          p.frozen = false;
        });
      },
    });
  }

  /** Grocery stocker restocking a display: fruit rolls off toward you. Jump the fruit, then get past them. */
  /** The next Stole Paycheck crew member for a stocking job (they take turns: a, b, d). */
  private crewSeq = 0;
  private nextCrew(): number {
    return this.crewSeq++ % STOCKERS.rows.length;
  }
  /** Stocking jobs use the store's own crew in Stole Paycheck; Costmore's crew is still to come. */
  private crewHere(x: number): boolean {
    return x < this.costmoreFrom && this.textures.exists('stockers-sp');
  }

  protected produceStocker(x: number, rollers: string[] = ['fruit-s', 'fruit-l']): void {
    const F = this.floorY;
    let npc: Npc;
    let toss: (() => void) | undefined;
    if (this.crewHere(x)) {
      // one of the crew, back to you over a crate of oranges, tossing them over a shoulder without looking
      const row = this.nextCrew();
      npc = new Npc(this, x + 10, F, { texture: 'stockers-sp', minX: x + 10, maxX: x + 10, speed: 0 });
      npc.setFrame(row * STOCKERS.columns).setFlipX(true);
      (npc.body as Phaser.Physics.Arcade.Body).setSize(40, 28).setOffset(12, 36);
      toss = () => npc.play(`stockers-sp-${STOCKERS.rows[row]}-toss`);
      this.ledge(x - 10, F - 30, 40); // the crate: you can stand on it
    } else {
      this.ledge(x + 3, F - 30, 34);
      // the display crate behind them, piled with fruit
      this.add.rectangle(x + 20, F - 14, 34, 28, 0x8a5a3c).setDepth(2).setStrokeStyle(1, PALETTE.ink);
      for (let i = 0; i < 7; i++) this.add.circle(x + 6 + i * 4.5, F - 30 - (i % 2) * 3, 3, i % 3 ? 0xf29330 : 0xd8c48a).setDepth(2);
      npc = new Npc(this, x, F, { texture: 'stocker', minX: x, maxX: x, speed: 0 });
    }
    this.addNpc(npc);
    this.every(1500, 2300, () => this.near(x, 280) && this.player.x < x, () => {
      const key = Phaser.Utils.Array.GetRandom(rollers);
      const big = key === 'fruit-l';
      const throwIt = () => this.spawnThing(x - 16, F - 14, key, big ? -75 : -105, -60, { breakOnLand: false, lifeMs: 5000 });
      if (!toss) return throwIt();
      // the fruit leaves their hand partway through the toss
      toss();
      this.time.delayedCall(320, throwIt);
    });
  }

  /**
   * Costmore's version of the produce stocker: one of the navy crew digging in a giant cardboard bin of
   * Kirkville sweatshirts, flinging them over a shoulder without looking. You can walk right past him;
   * the sweatshirts are the problem. Each one lands in a heap on the floor, and stepping on a heap you
   * slide on the fabric like a rug and go down flat on your back.
   */
  protected binTosser(x: number): void {
    const F = this.floorY;
    const drawn = this.textures.exists('bintosser') && this.textures.exists('sweatshirt');
    // the bin in front, him behind it, back to you
    const guy = drawn
      ? this.add.sprite(x - 4, F, 'bintosser', 0).setOrigin(0.5, 1).setDepth(2.4)
      : this.add.image(x - 4, F, 'stocker').setOrigin(0.5, 1).setDepth(2.4);
    if (this.textures.exists('bin')) this.add.image(x + 20, F, 'bin').setOrigin(0.5, 1).setDepth(2.5);
    else this.add.rectangle(x + 20, F - 18, 40, 36, 0xb98a55).setDepth(2.5).setStrokeStyle(1, PALETTE.ink);
    this.sign(x + 20, F - 70, 'KIRKVILLE SIGNATURE · CREWNECK · 2 FOR $19.99', 7, CSS.ink, '#F2F0EAdd');
    const heaps: Phaser.GameObjects.GameObject[] = [];
    const land = (t: Phaser.Physics.Arcade.Image) => {
      // a heap on the floor where it landed: a slip zone, until someone (a crew member, offscreen) tidies it
      const hx = t.x;
      t.destroy();
      if (!this.textures.exists('sweatshirt')) return;
      const heap = this.add.image(hx, F, 'sweatshirt').setOrigin(0.5, 1).setScale(0.7).setDepth(5.5);
      const zone = this.addHazard(hx, F, 22, 4, 0x000000).setAlpha(0).setData('slip', 'cloth');
      heaps.push(heap, zone);
      // only a few heaps at a time: the oldest one goes
      while (heaps.length > 6) heaps.shift()?.destroy();
      this.time.delayedCall(9000, () => {
        if (!heap.active) return;
        this.tweens.add({ targets: heap, alpha: 0, duration: 400, onComplete: () => { heap.destroy(); zone.destroy(); } });
      });
    };
    this.every(1600, 2400, () => this.near(x, 300) && this.player.x < x, () => {
      const fling = () => this.spawnThing(x - 18, F - 46, drawn ? 'sweatshirt' : 'can', Phaser.Math.Between(-150, -70), -170, { harmless: true, spin: true, onLand: land, lifeMs: 4000 }).setScale(0.55);
      if (guy instanceof Phaser.GameObjects.Sprite) {
        guy.play('bintosser-toss');
        this.time.delayedCall(240, fling);
      } else fling();
    });
  }

  /**
   * A stocker up a ladder knocking stock off the top shelf. High ladders you walk under; a low one
   * you duckwalk under. Either way, watch your head.
   */
  protected ladderStocker(x: number, low = false): void {
    const F = this.floorY;
    const top = low ? F - PLAYER.crouchHeight - 10 : F - 94; // where the stocker stands
    const g = this.add.graphics().setDepth(3);
    g.lineStyle(2, 0x8a8f99);
    g.lineBetween(x - 16, F, x - 7, top).lineBetween(x + 16, F, x + 7, top);
    for (let y = F - 14; y > top; y -= 14) {
      const k = (F - y) / (F - top);
      g.lineBetween(x - 16 + 9 * k, y, x + 16 - 9 * k, y);
    }
    g.fillStyle(0x8a8f99).fillRect(x - 9, top - 2, 18, 3);
    let fumble: (() => void) | undefined;
    if (this.crewHere(x)) {
      // one of the crew, back to us, up on tiptoes pushing a box onto the shelf behind the ladder
      const row = this.nextCrew();
      const st = this.add.sprite(x, top - 2, 'stockers-sp', row * STOCKERS.columns + STOCKERS.tags.fumble[0]).setOrigin(0.5, 1).setDepth(4);
      fumble = () => st.play(`stockers-sp-${STOCKERS.rows[row]}-fumble`);
    } else this.add.image(x, top - 2, 'stocker').setOrigin(0.5, 1).setDepth(4);
    if (low) this.clearance(x, 30, top - 46, top + 1);
    // a low ladder drops a little slower: you have to duckwalk under it, give people a chance
    const [lo, hi] = low ? [1700, 2500] : [1000, 1600];
    this.every(lo, hi, () => this.near(x, 200), () => {
      const drop = () => this.spawnThing(x + Phaser.Math.Between(-30, 30), top - 34, Math.random() < 0.5 ? 'box' : 'can', 0, 20, { spin: true });
      if (!fumble) return drop();
      // a wobble, then it slips
      fumble();
      this.time.delayedCall(280, drop);
    });
  }

  /** Something you can't stand up under: walk in standing and bonk it; duckwalk under. */
  private clearance(x: number, w: number, top: number, bottom: number): void {
    const zone = this.add.rectangle(x, (top + bottom) / 2, w, bottom - top, 0x000000, 0);
    zone.setData('cost', COOL.bump);
    this.hazards.add(zone);
  }

  /** Someone who throws things at you in an arc when you get close: the cart baby, the bad-sample server. */
  protected thrower(
    x: number,
    y: number,
    keys: string[],
    opts: { range?: number; cost?: number; reason?: CoolReason; every?: [number, number]; says?: () => void; tint?: number } = {},
  ): void {
    const [lo, hi] = opts.every ?? [1300, 2000];
    this.every(lo, hi, () => this.near(x, opts.range ?? 230), () => {
      const flight = 0.8;
      const dx = this.player.x - x;
      const vx = Phaser.Math.Clamp(dx / flight, -230, 230);
      const t = this.spawnThing(x, y, Phaser.Utils.Array.GetRandom(keys), vx, -250, { cost: opts.cost, reason: opts.reason, spin: true });
      if (opts.tint) t.setTint(opts.tint);
      opts.says?.();
    });
  }

  /** A background shopper for a crowd: one of the everyday shoppers, small, mid-step, facing either way. */
  protected crowdPerson(x: number, y: number, scale = 0.6): Phaser.GameObjects.Image {
    return this.add
      .image(x, y, 'shoppers-muted', shopperFrame(Phaser.Utils.Array.GetRandom(EVERYDAY)) + Phaser.Math.Between(0, 5))
      .setOrigin(0.5, 1)
      .setScale(scale)
      .setFlipX(Math.random() < 0.5);
  }

  /**
   * A parent loading a cart (harmless) while the toddler in the seat throws it all back out at you.
   * Whatever mom puts in the cart is exactly what the kid hoists overhead and throws: you see it go in,
   * you see it go up, you know it's coming.
   */
  protected cartBaby(x: number): void {
    const F = this.floorY;
    const fam = this.cartFamilies++ % 2;
    if (!this.anims.exists(`cartfam-${fam}`)) {
      this.add.image(x, F, 'parent-cart').setOrigin(0.5, 1).setDepth(4);
      this.thrower(x + 6, F - 34, CART.items);
      return;
    }
    const cart = this.add.sprite(x, F + 1, 'cartfam', fam * 16).setOrigin(0.5, 1).setDepth(4).play(`cartfam-${fam}`);
    const throwsRight = fam === 0; // as drawn
    const item = this.add.image(0, 0, CART.items[0]).setDepth(4.1).setVisible(false);
    const lines = ['NO KALE.', 'BLEH!', 'mine', 'yeet', 'WHEEE'];
    let lastFrame = -1;
    let thrownThisLoop = false;
    const tick = () => {
      if (!cart.active) return;
      // only while you're close; otherwise mom just stands there reaching for the shelf
      const near = this.near(x, CART.range);
      if (!near && cart.anims.isPlaying) cart.anims.pause();
      if (near && cart.anims.isPaused) cart.anims.resume();
      const f = cart.anims.currentFrame?.index ? cart.anims.currentFrame.index - 1 : 0;
      if (f === lastFrame) return;
      // a new loop: turn so the kid throws toward you, and mom grabs something new off the shelf
      if (f < lastFrame) thrownThisLoop = false;
      const appear = CART.path[fam].findIndex((p, i) => p && i > CART.release[fam] + 1);
      if (f === appear || lastFrame === -1) {
        item.setTexture(Phaser.Utils.Array.GetRandom(CART.items));
        cart.setFlipX(throwsRight ? this.player.x < x : this.player.x > x);
      }
      lastFrame = f;
      const pos = CART.path[fam][f];
      const at = (p: [number, number]) => ({ x: x - 48 + (cart.flipX ? 96 - p[0] : p[0]), y: F + 1 - 64 + p[1] }); // path is in the original 64-tall art; the sheet's headroom sits above it
      if (f === CART.release[fam] && pos && !thrownThisLoop) {
        thrownThisLoop = true;
        item.setVisible(false);
        const from = at(pos);
        const vx = Phaser.Math.Clamp((this.player.x - from.x) / 0.8, -230, 230);
        this.spawnThing(from.x, from.y, item.texture.key, vx, -250, { spin: true });
        if (Math.random() < 0.4) this.floatText(from.x, F - 52, Phaser.Utils.Array.GetRandom(lines), CSS.coral);
        return;
      }
      if (!pos) return void item.setVisible(false);
      const p = at(pos);
      // in the cart basket it sits behind the wire; in a hand it's in front
      item.setVisible(true).setPosition(p.x, p.y).setDepth(f === 4 || f === 5 ? 3.9 : 4.1);
    };
    this.events.on('postupdate', tick);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('postupdate', tick));
  }
  private cartFamilies = 0;

  /** The bad-sample server: throws sugar-free eggnog and kale shots. Dodge them. */
  protected badSampleServer(x: number, text = 'sugar-free eggnog\n(sorry)', lady?: 'sampler1' | 'sampler2'): void {
    const F = this.floorY;
    // one of the sample ladies, smiling through it (placeholder shopper if the art isn't loaded)
    if (lady && this.anims.exists(`${lady}-idle`)) this.add.sprite(x, F - 14, `${lady}-sp`, 0).setOrigin(0.5, 1).setDepth(2).play(`${lady}-idle`);
    else this.add.image(x, F - 18, 'npc').setOrigin(0.5, 1).setDepth(2).setTint(0xe8b4c8);
    this.station(x, text);
    for (let i = 0; i < 3; i++) this.add.image(x - 10 + i * 10, F - 36, 'sample').setTint(PALETTE.gross).setDepth(5);
    this.thrower(x, F - 44, ['sample'], { cost: COOL.grossSample, reason: 'grossSample', every: [1200, 1800], range: 220, tint: PALETTE.gross });
  }

  /**
   * The bag lesson: the screen locks on one Shamazon shopper pacing in your way. Earbuds in, so excuse
   * me and yell don't work; the first time you try, the game stops to teach the Ducci tote. Shelves on
   * both sides to hide on once the staff come after you. The screen opens once he's out of the way.
   */
  protected bagLesson(x1: number): void {
    const F = this.floorY;
    const W = VIEW.width / VIEW.zoom;
    const x2 = x1 + W;
    // hiding shelves on both sides
    this.platform(x1 + 14, 140, 76);
    this.platform(x2 - 90, 140, 76);
    this.sign((x1 + x2) / 2, F - 118, 'SHAMAZON ORDER PICKING IN PROGRESS', 8, '#4F9D8F');
    const shopper = this.addNpc(new AppShopper(this, (x1 + x2) / 2, F, x1 + 110, x2 - 110));
    const walls = [x1 - 4, x2 + 4].map((wx) => {
      const r = this.add.rectangle(wx, F - 108, 8, 216, 0x000000, 0);
      this.solids.add(r);
      (r.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      return r;
    });
    const teach = () =>
      this.showTutorial('bag', {
        title: 'Earbuds in. They can\'t hear you.',
        tips: [
          ['X', 'Swing the Ducci tote. Costs 20 Cool and knocks them over.'],
          ['The upside', 'For 6 seconds after, everyone jumps out of your way.'],
          ['The catch', 'Store staff saw that. They come after you.'],
        ],
      });
    let locked = false;
    this.once(() => this.player.x >= x1 + 40 && this.player.x < x2 - 60, () => {
      locked = true;
      this.enterSetPiece(false); // this one teaches the chase, so new ones are fine
      const cam = this.cameras.main;
      cam.stopFollow();
      cam.pan((x1 + x2) / 2, cam.midPoint.y, 500, 'Sine.easeInOut');
      walls.forEach((r) => ((r.body as Phaser.Physics.Arcade.StaticBody).enable = true));
      // teach the bag the first time excuse me or yell bounces off him (or after a few seconds)
      const onAction = (a: string) => {
        if (a === 'bag') return;
        this.player.off('action', onAction);
        this.time.delayedCall(900, teach);
      };
      this.player.on('action', onAction);
      this.time.delayedCall(6000, () => {
        this.player.off('action', onAction);
        if (locked) teach();
      });
    });
    // knocked over: the way is open
    this.once(() => locked && shopper.state === 'dizzy', () => {
      locked = false;
      walls.forEach((r) => ((r.body as Phaser.Physics.Arcade.StaticBody).enable = false));
      this.easeFollow();
    });
  }

  /**
   * A counter bonus round (the butcher, later the sample ladies): the camera locks on one screen.
   * Back layer: the counter, with the worker pacing behind it. Middle: a crowd. Front: you.
   * People step out of the crowd into your lane, shuffle left or right, and step back in, while the
   * worker throws the goods over the crowd at random times and places. Catch them for points.
   * When everything has been thrown, the screen unlocks.
   */
  protected counterRound(
    x1: number,
    opts: {
      title: string;
      worker: string;
      items: { kind: PickupKind; key: string; call: string }[];
      shufflers?: number;
      tint?: number;
      /** painted art for the counter: the wall behind (full height, framed), two boards on it, and the cases (the title hangs in the level's own hanging layer); `stock` fills the cases */
      dressed?: { wall: string; cases: string[]; glass: string; boards: [string, string]; stock?: (caseX: number[], caseTop: number, depth: number) => void };
    },
  ): void {
    const F = this.floorY;
    const W = VIEW.width / VIEW.zoom; // one screen of world: 384 px
    const x2 = x1 + W;
    const mid = (x1 + x2) / 2;
    // back layer: a long counter across the screen, the worker pacing behind it
    const dressed = opts.dressed && [...opts.dressed.cases, opts.dressed.wall, opts.dressed.glass, ...opts.dressed.boards].every((k) => this.textures.exists(k)) ? opts.dressed : undefined;
    if (dressed) {
      // the butcher's own wall, top to the floor line, framed at both ends (behind the lamps and the hanging sign)
      this.add.image(x1 + 6, 34, dressed.wall).setOrigin(0, 0).setDepth(0.042);
      this.add.image(x1 + 22, F - 146, dressed.boards[0]).setOrigin(0, 0).setDepth(0.043);
      this.add.image(x2 - 22, F - 146, dressed.boards[1]).setOrigin(1, 0).setDepth(0.043);
      // the cases stand on the floor in front of him (they hide his legs); what's in them goes between
      // the case and its glass
      const ws = dressed.cases.map((k) => this.textures.get(k).getSourceImage().width);
      const ch = this.textures.get(dressed.cases[0]).getSourceImage().height;
      const total = ws.reduce((a, b) => a + b, 0) + 3 * (ws.length - 1);
      const base = F - 16, top = base - ch;
      let cx = Math.round(mid - total / 2);
      const xs: number[] = [];
      dressed.cases.forEach((k, i) => {
        xs.push(cx);
        this.add.image(cx, base, k).setOrigin(0, 1).setDepth(0.195);
        this.add.image(cx, base, dressed.glass).setOrigin(0, 1).setDepth(0.2);
        cx += ws[i] + 3;
      });
      dressed.stock?.(xs, top, 0.197);
    } else {
      this.add.rectangle(mid, F - 86, W - 24, 10, opts.tint ?? 0xb5473a).setDepth(0.2);
      this.add.rectangle(mid, F - 70, W - 24, 24, 0xf2f0ea).setDepth(0.2).setStrokeStyle(1, PALETTE.ink);
    }
    // a drawn worker (the butcher) is big: his legs hide behind the counter and the sign sits above his hat
    const sheet = `${opts.worker}-sp`;
    const drawn = this.textures.exists(sheet) && this.anims.exists(`${opts.worker}-idle`);
    if (!dressed) this.sign(mid, F - (drawn ? 158 : 124), opts.title, 12, CSS.coral);
    const worker = drawn
      ? this.add.sprite(mid, F - (dressed ? 94 : 74), sheet, 0).setOrigin(0.5, 1).setDepth(0.1).play(`${opts.worker}-idle`)
      : this.add.image(mid, F - 82, opts.worker).setOrigin(0.5, 1).setDepth(0.1).setScale(0.8);
    const pace = this.tweens.add({ targets: worker, x: { from: x1 + 40, to: x2 - 40 }, duration: drawn ? COUNTER.paceMs : 2600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // he stops pacing to throw or laugh, then waddles on
    const act = (anim: string, onDone?: () => void) => {
      if (!(worker instanceof Phaser.GameObjects.Sprite)) return onDone?.();
      pace.pause();
      worker.play(anim);
      worker.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        worker.play(`${opts.worker}-idle`);
        pace.resume();
        onDone?.();
      });
    };
    if (drawn) {
      const laugh = () => {
        if (worker instanceof Phaser.GameObjects.Sprite && worker.anims.currentAnim?.key === `${opts.worker}-idle`) act(`${opts.worker}-laugh`);
      };
      this.events.on('counter-caught', laugh);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('counter-caught', laugh));
    }
    // middle layer: the crowd, with people who step out
    // the crowd at the case: backs to us, waving, hopping and reaching for the butcher's attention
    const crowdScale = dressed ? 1 : 0.6; // dressed: full size, standing on the floor like everyone else
    for (let x = x1 + 8; x < x2 - 8; x += dressed ? Phaser.Math.Between(16, 24) : Phaser.Math.Between(11, 17)) {
      const y = (dressed ? F - 8 : F - 24) - Phaser.Math.Between(0, 5); // standing on the floor in front of the cases
      if (!this.anims.exists('back-grandma')) {
        this.crowdPerson(x, y).setDepth(0.5);
        continue;
      }
      const who = Phaser.Utils.Array.GetRandom(EVERYDAY);
      const c = this.add.sprite(x, y, 'crowd-back-muted').setOrigin(0.5, 1).setScale(crowdScale).setFlipX(Math.random() < 0.5).setDepth(0.5);
      c.play({ key: `back-${who}`, startFrame: Phaser.Math.Between(0, 3), frameRate: Phaser.Math.Between(4, 8) });
      // now and then somebody hops to be seen
      this.time.addEvent({
        delay: Phaser.Math.Between(900, 2600),
        loop: true,
        callback: () => {
          if (Math.random() < 0.45) this.tweens.add({ targets: c, y: y - Phaser.Math.Between(3, 6), duration: 120, yoyo: true, ease: 'Quad.out' });
          else if (Math.random() < 0.3) this.tweens.add({ targets: c, x: x + Phaser.Math.Between(-4, 4), duration: 300, ease: 'Sine.inOut' });
        },
      });
    }
    // a couple of kids running laps between the crowd and the lane
    if (this.anims.exists('shopper-kid1-walk')) {
      ['kid1', 'kid2'].forEach((kid, i) => {
        const k = this.add.sprite(i ? x2 - 40 : x1 + 40, dressed ? F - 2 : F - 14, 'shoppers-muted').setOrigin(0.5, 1).setScale(dressed ? 0.68 : 0.42).setDepth(0.55);
        k.play({ key: `shopper-${kid}-walk-m`, frameRate: 16 });
        const lap = (toRight: boolean) => {
          k.setFlipX(!toRight);
          this.tweens.add({ targets: k, x: toRight ? x2 - 30 : x1 + 30, duration: Phaser.Math.Between(2600, 3600), ease: 'Linear', onComplete: () => lap(!toRight) });
        };
        lap(i === 0);
      });
    }
    // the ones who step out into your lane: all different people
    const n = opts.shufflers ?? 4;
    const kits = Phaser.Utils.Array.Shuffle([...EVERYDAY]);
    for (let i = 0; i < n; i++) {
      const sx = x1 + 50 + ((W - 100) * i) / Math.max(1, n - 1);
      this.addNpc(new Shuffler(this, sx, F, x1 + 24, x2 - 24, 'npc', kits[i % kits.length]));
    }
    // the goods exist from the start (so a checkpoint remembers what you caught), hidden behind the counter
    const goods = opts.items.map((it) => {
      const m = this.addPickup(it.kind, mid, F - 90, it.key);
      m.setData('call', it.call);
      if (m.active) m.disableBody(true, true).setData('waiting', true);
      return m;
    });

    // lock the screen when you walk in; unlock once everything's been thrown
    const walls = [x1 - 4, x2 + 4].map((wx) => {
      const r = this.add.rectangle(wx, F - 108, 8, 216, 0x000000, 0);
      this.solids.add(r);
      (r.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      return r;
    });
    let locked = false;
    // only when you walk in (a checkpoint or dev shortcut past it shouldn't drag the camera back)
    this.once(() => this.player.x >= x1 + 40 && this.player.x < x2 - 40, () => {
      locked = true;
      this.enterSetPiece();
      const cam = this.cameras.main;
      cam.stopFollow();
      cam.pan(mid, cam.midPoint.y, 500, 'Sine.easeInOut');
      walls.forEach((r) => (r.body as Phaser.Physics.Arcade.StaticBody).enable = true);
      this.events.emit('round-start', opts.title);
    });
    let thrown = 0;
    this.every(1400, 3200, () => locked && goods.some((g) => g.getData('waiting')), () => {
      const waiting = goods.filter((g) => g.getData('waiting'));
      const m = Phaser.Utils.Array.GetRandom(waiting);
      m.setData('waiting', false);
      // a drawn worker winds up first and lets go at the top of the throw
      if (drawn) {
        act(`${opts.worker}-throw`);
        this.time.delayedCall(RELEASE_MS, () => launch(m));
      } else launch(m);
      thrown++;
      if (thrown >= goods.length) {
        // everything's out: a few seconds to grab what's on the floor, then the screen opens up again
        this.time.delayedCall(3500 + (drawn ? RELEASE_MS : 0), () => {
          locked = false;
          this.leaveSetPiece();
          walls.forEach((r) => (r.body as Phaser.Physics.Arcade.StaticBody).enable = false);
          this.easeFollow();
          this.events.emit('round-end');
        });
      }
    });
    const RELEASE_MS = COUNTER.releaseMs;
    const launch = (m: Phaser.Physics.Arcade.Image) => {
      const sx = worker.x + (drawn ? 14 : 0);
      const sy = F - (drawn ? 128 : 96);
      const landX = Phaser.Math.Between(x1 + 30, x2 - 30);
      this.floatText(sx, F - (drawn ? 140 : 116), m.getData('call') as string, CSS.coral);
      m.enableBody(true, sx, sy, true, true).setScale(0.55).setDepth(0.6);
      // over the crowd and down into the play area, growing as it comes forward
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 1150,
        onUpdate: (tw) => {
          const t = tw.getValue() ?? 0;
          const y = (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * (F - 150) + t * t * (F - 8);
          m.setPosition(sx + (landX - sx) * t, y).setAngle(t * 360).setScale(0.55 + 0.45 * t);
          if (t > 0.5) m.setDepth(8);
          (m.body as Phaser.Physics.Arcade.Body).reset(m.x, m.y);
        },
        onComplete: () => {
          m.setAngle(0);
          // on the floor for a few seconds, then it blinks and it's gone
          this.time.delayedCall(2600, () => {
            if (!m.active) return;
            this.tweens.add({
              targets: m,
              alpha: 0.2,
              duration: 120,
              yoyo: true,
              repeat: 5,
              onComplete: () => {
                if (m.active) m.disableBody(true, true);
              },
            });
          });
        },
      });
    };
  }

  /** A crowd: background shoppers you walk past, plus a few who step out into your lane and back. */
  protected crowd(x1: number, x2: number, poppers: number[]): void {
    const F = this.floorY;
    for (let x = x1; x < x2; x += Phaser.Math.Between(10, 18)) {
      this.crowdPerson(x, F - 8 - Phaser.Math.Between(0, 4), 0.62).setDepth(1);
    }
    for (const px of poppers) this.addNpc(new Popper(this, px, F, Phaser.Utils.Array.GetRandom(['npc', 'family'])));
  }

  /**
   * The spot stealer: a car pulls into the spot ahead of you (in the background: you can walk right
   * past it), the driver gets out and comes over: "Hey, that's MY spot!" Walk up to him and the game
   * stops to teach excuse me vs. yell. One thing at a time.
   */
  protected spotStealer(triggerX: number, parkX: number, onMeet?: () => void): void {
    const F = this.floorY;
    // a tech bro's stainless-steel wedge on square wheels (drawn like it came out of MS Paint)
    const truck = this.squareWheelTruck(parkX + 320, F - 8); // the lane between the parked row and you
    truck.root.setVisible(false);
    this.once(() => this.player.x >= triggerX && this.player.x < parkX - 60, () => {
      // stop and watch: he bounces in, gets out, and comes at you, with room to spare
      const p = this.player;
      p.frozen = true;
      p.setVelocity(0, 0);
      truck.root.setVisible(true);
      truck.driveTo(parkX, 1700, () => {
        // the door opens, he gets out and steps into your lane, no cart, no basket, just his phone
        const door = this.add.rectangle(parkX - 6, F - 41, 20, 30, 0xb9bcc2).setDepth(0.7).setStrokeStyle(1, PALETTE.ink);
        this.tweens.add({ targets: door, x: parkX - 20, duration: 200 });
        const driver = this.addNpc(new Npc(this, parkX - 30, F, { texture: 'npc', kit: 'bro', minX: parkX - 70, maxX: parkX - 30, speed: 0 }));
        driver.setFlipX(true).setAlpha(0).setY(F - 12).setScale(0.85);
        this.tweens.add({
          targets: driver,
          alpha: 1,
          y: F,
          scale: 1,
          x: parkX - 46,
          duration: 500,
          onComplete: () => {
            door.destroy();
            driver.say("Bro. I'll be like five minutes.", 2200, PALETTE.coral);
            this.time.delayedCall(900, () => {
              if (!this.finished) p.frozen = false;
            });
            driver.speed = 22; // pacing, fuming
            this.time.delayedCall(2600, () => driver.state === 'walk' && driver.say('My app SAID I could park here.', 1400));
            this.once(() => Math.abs(this.player.x - driver.x) < 90, () => onMeet?.());
          },
        });
      });
    });
  }

  /**
   * The cyber truck parody: a flat steel wedge with two square wheels. Square wheels don't roll, they
   * flop corner to corner, so the whole truck bobs up and down and rocks as it drives.
   */
  protected squareWheelTruck(x: number, groundY: number): { root: Phaser.GameObjects.Container; driveTo: (toX: number, ms: number, done: () => void) => void } {
    const wheelHalf = 11;
    const BODY_Y = -wheelHalf + 3; // the sill rides just below the axles, the arches over the wheels
    const body = this.add.image(0, BODY_Y, 'cybertruck').setOrigin(0.5, 1).setFlipX(true); // faces left: it pulls in from the right
    const wheels = [48, -48].map((wx) => this.add.image(wx, -wheelHalf, 'sq-wheel'));
    const root = this.add.container(x, groundY, [body, ...wheels]).setDepth(0.6);
    // how high a square wheel lifts its axle at a given turn: corners up, flats down
    const lift = (a: number) => wheelHalf * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a))) - wheelHalf;
    const driveTo = (toX: number, ms: number, done: () => void) => {
      const fromX = root.x;
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: ms,
        ease: 'Quad.easeOut',
        onUpdate: (tw) => {
          const t = tw.getValue() ?? 0;
          root.x = fromX + (toX - fromX) * t;
          const turn = (fromX - root.x) / wheelHalf; // rolling left
          const front = lift(-turn);
          const back = lift(-turn + Math.PI / 4);
          wheels[0].setAngle(Phaser.Math.RadToDeg(-turn));
          wheels[1].setAngle(Phaser.Math.RadToDeg(-turn + Math.PI / 4));
          // the body rides on both axles: up and down with the average, tipping with the difference
          body.y = BODY_Y - (front + back) / 2;
          body.setAngle((back - front) * 1.2);
          wheels[0].y = -wheelHalf - front;
          wheels[1].y = -wheelHalf - back;
        },
        onComplete: () => {
          wheels.forEach((w) => w.setAngle(0).setY(-wheelHalf));
          body.setAngle(0).setY(BODY_Y);
          // one last clunk as it settles onto a flat side
          this.tweens.add({ targets: body, y: BODY_Y - 2, duration: 90, yoyo: true });
          done();
        },
      });
    };
    return { root, driveTo };
  }

  // ---------- parking lots ----------

  /**
   * A row of parked cars, rear ends toward you. A backer's reverse lights blink, then it backs out
   * into your lane once (jump on it or get out of the way) and drives off. A `dibs` spot is empty
   * except for a space holder in a lawn chair.
   */
  protected parkedRow(x1: number, spots: ('car' | 'backer' | 'dibs' | 'empty')[], spacing = 64, cars?: { key: string; tint: number }[]): void {
    const F = this.floorY;
    const tints = [0x6f8fb8, 0xd8d8d8, 0x3a3f4a, 0xb85a5a, 0x8fb88f, 0xe0c070];
    spots.forEach((kind, i) => {
      const x = x1 + i * spacing;
      this.add.rectangle(x - spacing / 2, F - 22, 2, 18, 0xf2f0ea).setDepth(0.3).setAlpha(0.7);
      if (kind === 'empty') return;
      if (kind === 'dibs') {
        this.addNpc(new SpaceHolder(this, x, F, () => (this.player ? { x: this.player.x, facing: this.player.facing } : undefined)));
        return;
      }
      // painted cars (each with its body color, for when it drives off side-on), or the generic one tinted
      const art = cars?.length ? cars[i % cars.length] : undefined;
      const tint = art ? art.tint : Phaser.Utils.Array.GetRandom(tints);
      const car = art && this.textures.exists(art.key)
        ? this.add.image(x, F - 18, art.key).setOrigin(0.5, 1).setScale(CARS.parked).setDepth(0.5).setData('art', true).setData('sideKey', art.key.replace('cm-car-', 'cm-car-side-'))
        : this.add.image(x, F - 18, 'car-rear').setOrigin(0.5, 1).setScale(0.8).setDepth(0.5).setTint(tint);
      if (kind === 'backer') this.backingCar(car, tint);
    });
  }

  /** A painted car's hit box: the whole drawing, roof included (you land on the roof, not halfway down the car). */
  private carBody(car: Phaser.Physics.Arcade.Image): void {
    const w = car.width, h = car.height;
    (car.body as Phaser.Physics.Arcade.Body).setSize(w * 0.88, h - 2).setOffset(w * 0.06, 2);
  }

  /**
   * Spin a side-on car's wheels while it drives: each wheel is cut out of the car's own drawing into
   * a round texture, laid over it and turned by how far the car moved. Stops by itself once the car
   * turns to another view or is gone.
   */
  protected spinWheels(car: Phaser.GameObjects.Image): void {
    const key = car.texture.key;
    const wheels = (CAR_WHEELS as Record<string, number[][]>)[key];
    if (!wheels) return;
    const src = this.textures.get(key).getSourceImage() as HTMLImageElement;
    const imgs = wheels.map(([cx, cy, r], i) => {
      const wk = `wheel-${key}-${i}`;
      const d = Math.ceil(r * 2) + 2;
      if (!this.textures.exists(wk)) {
        const ct = this.textures.createCanvas(wk, d, d)!;
        const ctx = ct.getContext();
        ctx.imageSmoothingEnabled = false;
        ctx.beginPath();
        ctx.arc(d / 2, d / 2, r + 0.5, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(src, -(cx - d / 2), -(cy - d / 2));
        ct.refresh();
      }
      return this.add.image(0, 0, wk).setDepth(car.depth + 0.005);
    });
    let lastX = car.x;
    const spin = () => {
      if (!car.active || car.texture.key !== key) {
        this.tickers = this.tickers.filter((t) => t !== spin);
        imgs.forEach((w) => w.destroy());
        return;
      }
      const dx = car.x - lastX;
      lastX = car.x;
      wheels.forEach(([cx, cy, r], i) => {
        const lx = car.flipX ? car.width - cx : cx;
        imgs[i]
          .setPosition(car.x + (lx - car.width * car.originX) * car.scaleX, car.y + (cy - car.height * car.originY) * car.scaleY)
          .setScale(car.scaleX)
          .setFlipX(car.flipX)
          .setAlpha(car.alpha)
          .setDepth(car.depth + 0.005);
        imgs[i].rotation += dx / (r * car.scaleX); // rolling: as far round as the ground went by
      });
    };
    spin();
    this.tickers.push(spin);
  }

  /**
   * A curbed grass island in a parking row (between the spots and an aisle): rounded ends, a tree or
   * two, a stop sign on one end where the aisle traffic comes out. Scenery: you walk past it.
   */
  protected lotIsland(x1: number, x2: number, opts: { trees?: number[]; stop?: 'left' | 'right' } = {}): void {
    if (!this.textures.exists('cm-island-tile')) return;
    const F = this.floorY;
    const y = F - 15;
    this.add.image(x1, y, 'cm-island-cap').setOrigin(0, 1).setDepth(0.49);
    this.add.tileSprite(x1 + 8, y, x2 - x1 - 16, 16, 'cm-island-tile').setOrigin(0, 1).setDepth(0.49);
    this.add.image(x2, y, 'cm-island-cap').setOrigin(1, 1).setFlipX(true).setDepth(0.49);
    for (const t of opts.trees ?? []) this.add.image(t, F - 21, 'cm-tree').setOrigin(0.55, 1).setScale(1.45).setDepth(0.485).setFlipX(t % 2 === 0);
    if (opts.stop) this.add.image(opts.stop === 'right' ? x2 - 10 : x1 + 10, F - 20, 'cm-stop').setOrigin(0.5, 1).setDepth(0.495);
  }

  /** Swap a car to another view of itself, keeping it the same height on screen (a side view is a much flatter drawing). */
  private carView(car: Phaser.GameObjects.Image, key: string): void {
    const h = car.displayHeight;
    car.setTexture(key);
    car.setScale(h / car.height);
  }

  /** The painted car models this level's lot uses (cm-car-N from behind, -side-N, -front-N); none: generic tinted cars. */
  protected carModels: number[] = [];
  /** A painted car for something driving through: its front and side views, or nothing (use the generic one). */
  private paintedCar(): { front: string; side: string } | undefined {
    if (!this.carModels.length) return undefined;
    const n = Phaser.Utils.Array.GetRandom(this.carModels);
    const front = `cm-car-front-${n}`, side = `cm-car-side-${n}`;
    return this.textures.exists(front) && this.textures.exists(side) ? { front, side } : undefined;
  }

  /** Backs out once, when you're coming up on it. */
  private backingCar(parked: Phaser.GameObjects.Image, tint: number): void {
    this.pullOut(parked, 'rear', tint);
  }

  /**
   * Where cars leave the lot: the aisles between parking rows (x of each aisle's center). A car that
   * pulls out drives along your lane to the nearest one and turns up it, away into the lot; the
   * cross traffic comes down the same aisles. One car in an aisle at a time.
   */
  protected carExits: number[] = [];
  private aisleBusy = new Set<number>();

  /** The exit aisle a car at x heads for (the nearest one), or none in a level without exits. */
  private exitFor(x: number): number | undefined {
    if (!this.carExits.length) return undefined;
    return this.carExits.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
  }

  /**
   * A car in your lane turns side-on and drives along it to its exit aisle (you dodge it: jump it,
   * ride it, or get out of the way), waits if another car is in the aisle, then turns up the aisle
   * and away into the distance. Never through a parked car.
   */
  private driveOff(car: Phaser.Physics.Arcade.Image, dir: number, speed = 120): void {
    const body = car.body as Phaser.Physics.Arcade.Body;
    const exit = this.exitFor(car.x);
    let to: number;
    if (exit !== undefined) to = exit;
    else {
      // (no exits in this level: drive a way along the lane and turn off before the lot ends)
      const lot = this.outdoors.find(([a, b]) => car.x >= a && car.x <= b) ?? [car.x - 500, car.x + 500];
      const room = dir > 0 ? lot[1] - 90 - car.x : car.x - (lot[0] + 90);
      to = car.x + dir * Phaser.Math.Clamp(room, 60, 300);
    }
    const side = car.getData('sideKey') as string | undefined;
    if (side && this.textures.exists(side)) {
      this.carView(car, side); // the same car, side-on, the same size
      car.clearTint().setFlipX(dir < 0).setData('moving', true);
      this.carBody(car);
      this.spinWheels(car);
    } else {
      car.setTexture('car').setFlipX(dir < 0).setData('moving', true);
      if (car.getData('tint') !== undefined) car.setTint(car.getData('tint') as number);
      body.setSize(70, 22).setOffset(1, 6);
    }
    const dist = Math.abs(to - car.x);
    const away = () => {
      if (exit !== undefined && this.aisleBusy.has(exit)) { this.time.delayedCall(250, away); return; } // someone's in the aisle: wait your turn
      if (exit !== undefined) this.aisleBusy.add(exit);
      this.laneCars = this.laneCars.filter((c) => c.car !== car); // out of your lane
      body.enable = false;
      const rear = (car.getData('rearKey') as string | undefined) ?? 'car-rear';
      if (car.getData('rearKey')) { this.carView(car, rear); car.clearTint(); }
      else car.setTexture(rear);
      car.setFlipX(false).setDepth(0.45); // up the aisle, behind the parked rows
      this.tweens.add({
        targets: car,
        y: this.floorY - CARS.farEdge, // the far edge of the asphalt: never up into the buildings
        scale: car.scaleX * 0.45,
        duration: 1300,
        ease: 'Sine.easeIn',
        onComplete: () => { car.destroy(); if (exit !== undefined) this.aisleBusy.delete(exit); },
      });
      this.tweens.add({ targets: car, alpha: 0, delay: 650, duration: 650 }); // gone into the dark by the time it gets there
    };
    this.tweens.add({ targets: car, x: to, duration: (dist / speed) * 1000, ease: speed > 140 ? 'Linear' : dist > 200 ? 'Sine.easeInOut' : 'Quad.easeIn' /* (quick cars go straight off at speed: the next one can follow close behind) */, onUpdate: () => body.reset(car.x, car.y), onComplete: away });
  }

  /** Blink a turn signal on one side of a car facing you (or away from you): the tell for which way it'll go. */
  private turnSignal(car: Phaser.GameObjects.Image, dir: number, ms: number): void {
    const stop = this.carLamps(car, [dir], 0xffb020, 180);
    this.time.delayedCall(ms, stop);
  }


  /**
   * A parked car pulling out, once, as you come up on it (waiting its turn if the lane's in use). Seen
   * from behind (a parking row) its reverse lights come on and it backs into your lane; seen from the
   * front (the gas pumps) it shakes as the engine starts and pulls forward. Then its turn signal shows
   * which way it'll go, and it turns and drives to its exit, maybe at you.
   */
  private pullOut(parked: Phaser.GameObjects.Image, view: 'rear' | 'front', tint: number): void {
    const x = parked.x;
    this.once(() => this.player.x < x && x - this.player.x < 200, () => {
      // (worked out now, not when the level's built: the exits aren't all placed until then)
      const exit = this.exitFor(x);
      const dir = exit !== undefined ? (exit < x ? -1 : 1) : Math.random() < 0.5 ? -1 : 1;
      this.whenLaneClear(x, dir, () => this.launchCar(parked, view, tint, dir));
    });
  }

  /** Pull a parked car out into your lane and away (see pullOut). onGone: it has left its spot. */
  private launchCar(parked: Phaser.GameObjects.Image, view: 'rear' | 'front', tint: number, dir: number, onGone?: () => void, pace = { tellMs: 1100, pullMs: 1000, signalMs: 1500, speed: 120 }): void {
    const F = this.floorY;
    const x = parked.x;
    const art = !!parked.getData('art');
    const key = view === 'rear' || art ? parked.texture.key : 'car-front';
    // claim the lane right away, so nobody else pulls out into it while this one gets going
    const claim = { x, dir };
    this.laneCars.push(claim);
    // the first tell: reverse lights (from behind) or a little engine shake (from the front)
    const reverse = view === 'rear' ? this.carLamps(parked, [-1, 1], 0xf4f6ff) : undefined;
    if (!reverse) this.tweens.add({ targets: parked, x: x + 1, duration: 60, yoyo: true, repeat: Math.round(pace.tellMs / 130) });
    this.time.delayedCall(pace.tellMs, () => {
      reverse?.();
      parked.setVisible(false);
      onGone?.();
      const car = this.movers.create(x, F - 18, key) as Phaser.Physics.Arcade.Image;
      car.setOrigin(0.5, 1).setScale(parked.scaleX).setDepth(6).setData('moving', true).setData('rearKey', view === 'rear' ? key : parked.getData('rearKey')).setData('sideKey', parked.getData('sideKey'));
      if (!art) car.setTint(tint);
      else car.setData('tint', tint);
      const body = car.body as Phaser.Physics.Arcade.Body;
      if (art) this.carBody(car);
      else body.setSize(54, 26).setOffset(1, 8);
      // the claim follows the car itself from here on
      this.laneCars = this.laneCars.filter((c) => c !== claim);
      this.laneCars.push({ car, dir });
      car.once('destroy', () => { this.laneCars = this.laneCars.filter((c) => c.car !== car); });
      const backing = view === 'rear' ? this.carLamps(car, [-1, 1], 0xf4f6ff) : undefined; // still in reverse
      this.tweens.chain({
        targets: car,
        tweens: [
          // into your lane
          { y: F, scale: art ? CARS.lane : 1, duration: pace.pullMs, ease: 'Sine.easeOut', onUpdate: () => body.reset(car.x, car.y), onComplete: () => { car.setData('moving', false); backing?.(); } },
          // sits there, signaling which way it's about to turn
          { y: F, duration: pace.signalMs, onStart: () => this.turnSignal(car, dir, pace.signalMs) },
        ],
        onComplete: () => this.driveOff(car, dir, pace.speed),
      });
    });
  }

  /**
   * Cars in your lane (or about to be), and which way each is headed. A car only pulls out when none
   * of them is near its spot or headed its way, so nothing ever drives through anything.
   */
  private laneCars: { car?: Phaser.GameObjects.Image; x?: number; dir: number }[] = [];
  private laneClear(x: number, dir: number): boolean {
    return this.laneCars.every((c) => {
      const cx = c.car ? c.car.x : (c.x as number);
      const d = Math.abs(cx - x);
      if (d < 130) return false; // right there
      if ((x - cx) * c.dir > 0 && d < CARS.yieldTo) return false; // headed toward us
      // ahead of us, the way we're going: fine if it's driving off the same way, not if it's waiting to pull out or coming back
      if ((cx - x) * dir > 0 && d < CARS.yieldTo && (!c.car || c.dir !== dir)) return false;
      return true;
    });
  }
  /** Run fn as soon as the lane at x is clear for a car headed dir. */
  private whenLaneClear(x: number, dir: number, fn: () => void): void {
    const queued = this.gasQueue.includes(x);
    if (!this.laneClear(x, dir) || (queued && this.gasQueue[0] !== x)) { this.time.delayedCall(300, () => this.whenLaneClear(x, dir, fn)); return; }
    if (queued) this.gasQueue.shift();
    fn();
  }

  /**
   * Lamps on a painted car's own lights (from carLights.json), riding along with it: both sides
   * (reverse lights) or one (a turn signal), steady or blinking, with a soft glow. Returns stop().
   */
  private carLamps(car: Phaser.GameObjects.Image, sides: number[], color: number, blinkMs = 0): () => void {
    const pts = (CAR_LIGHTS as Record<string, number[][]>)[car.texture.key];
    const at = (side: number): [number, number] => {
      if (pts) {
        let [lx, ly] = pts[side < 0 ? 0 : 1];
        if (car.flipX) lx = car.width - lx;
        return [car.x + (lx - car.width * car.originX) * car.scaleX, car.y + (ly - car.height * car.originY) * car.scaleY];
      }
      return [car.x + side * (car.displayWidth / 2) * 0.8, car.y - car.displayHeight * 0.5];
    };
    const s = Math.max(1, car.scaleX * 1.2);
    const parts = sides.map(() => [
      this.add.rectangle(0, 0, 3 * s, 2.5 * s, color).setDepth(car.depth + 0.01),
      this.add.circle(0, 0, 5 * s, color, 0.5).setDepth(car.depth + 0.02).setBlendMode(Phaser.BlendModes.ADD),
    ]);
    let stopped = false;
    const follow = () => {
      if (!car.active) { stop(); return; }
      sides.forEach((sd, i) => {
        const [x, y] = at(sd);
        parts[i].forEach((o) => o.setPosition(x, y).setDepth(car.depth + 0.01));
        parts[i][0].setAlpha(car.alpha);
      });
    };
    let on = true;
    const blink = blinkMs ? this.time.addEvent({ delay: blinkMs, loop: true, callback: () => { on = !on; parts.flat().forEach((o) => o.setVisible(on)); } }) : undefined;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      this.tickers = this.tickers.filter((t) => t !== follow);
      blink?.remove();
      parts.flat().forEach((o) => o.destroy());
    };
    follow();
    this.tickers.push(follow);
    return stop;
  }

  /**
   * A traffic lane between parking rows: now and then one car comes down the aisle toward the
   * camera, turns into your lane, drives across it and off into the next aisle. One at a time.
   * Jump over it, ride on top, or wait. Getting hit costs Cool.
   */
  protected trafficLane(x1: number, x2: number, every: [number, number] = [5000, 8000]): void {
    const F = this.floorY;
    const mid = (x1 + x2) / 2;
    for (let x = x1 + 10; x < x2; x += 40) this.add.rectangle(x, F + 8, 20, 2, 0xf2f2f2).setDepth(3);
    this.sign(mid, F - 92, 'look both ways', 7, CSS.coral);
    // this aisle is where the cars in the rows around it leave the lot: two-way arrows painted where it meets your lane
    this.carExits.push(mid);
    const paint = this.add.graphics().setDepth(0.42);
    paint.fillStyle(0xf2f0ea, 0.75);
    for (const [ax, up] of [[mid - 22, true], [mid + 22, false]] as const) {
      const y = F - 6;
      if (up) paint.fillTriangle(ax - 6, y, ax + 6, y, ax, y - 7).fillRect(ax - 2, y, 4, 5);
      else paint.fillTriangle(ax - 6, y - 2, ax + 6, y - 2, ax, y + 5).fillRect(ax - 2, y - 7, 4, 5);
    }
    let busy = false;
    this.every(every[0], every[1], () => !busy && !this.aisleBusy.has(mid) && this.near(mid, 360) && (this.laneClear(mid, -1) || this.laneClear(mid, 1)), () => {
      // either way, wherever the lane's clear: the turn signal tells you
      const ways = [-1, 1].filter((d) => this.laneClear(mid, d));
      const dir = Phaser.Utils.Array.GetRandom(ways);
      busy = true;
      this.aisleBusy.add(mid);
      const claim = { x: mid, dir };
      this.laneCars.push(claim); // (its stretch of lane too, from now until it's gone)
      const tint = Phaser.Utils.Array.GetRandom([0xffffff, 0xf2c8c8, 0xc8d8f2, 0xd8f2c8, 0xe0c070]);
      const painted = this.paintedCar();
      // coming down the aisle toward the camera, headlights first
      const front = this.add.image(mid, F - CARS.farEdge, painted ? painted.front : 'car-front').setOrigin(0.5, 1).setScale(0.35).setAlpha(0).setDepth(0.45);
      if (!painted) front.setTint(tint);
      this.tweens.chain({
        targets: front,
        tweens: [
          // fades in at the far end of the aisle, rolls toward you
          { alpha: 1, scale: 0.5, y: F - CARS.farEdge + 8, duration: 700, ease: 'Sine.easeOut' },
          { y: F, scale: painted ? CARS.lane : 0.95, duration: 1300, ease: 'Sine.easeIn', onStart: () => { front.setDepth(0.6); this.time.delayedCall(500, () => front.active && this.turnSignal(front, dir, 900)); } },
        ],
        onComplete: () => {
          const h = front.displayHeight;
          front.destroy();
          this.aisleBusy.delete(mid); // out of the aisle, into your lane
          // turns into your lane and drives across it (the same car side-on, the same height)
          const car = this.movers.create(mid, F, painted ? painted.side : 'car') as Phaser.Physics.Arcade.Image;
          car.setOrigin(0.5, 1).setDepth(6).setFlipX(dir < 0).setData('moving', true);
          this.laneCars = this.laneCars.filter((c) => c !== claim);
          this.laneCars.push({ car, dir });
          car.once('destroy', () => { this.laneCars = this.laneCars.filter((c) => c.car !== car); });
          const body = car.body as Phaser.Physics.Arcade.Body;
          if (painted) {
            car.setScale(h / car.height);
            this.carBody(car);
            this.spinWheels(car);
          } else {
            car.setTint(tint);
            body.setSize(70, 22).setOffset(1, 6);
          }
          // then on along your lane, looking for a spot, until it's off screen
          const W = VIEW.width / VIEW.zoom;
          const drive = (_t: number, d: number) => {
            const cam = this.cameras.main.worldView;
            const half = car.displayWidth / 2;
            if (car.x < cam.x - half - 8 || car.x > cam.right + half + 8 || Math.abs(car.x - mid) > W * 1.5) { // (gone as soon as it's off screen: never on to the next row's lane)
              this.tickers = this.tickers.filter((t) => t !== drive);
              car.destroy();
              busy = false;
              return;
            }
            car.x += (dir * 110 * d) / 1000;
            body.reset(car.x, car.y);
          };
          this.tickers.push(drive);
        },
      });
    });
  }

  /**
   * The Costmore gas station: cars pull in to the pumps across your path, sit there (stand on them),
   * then pull out again.
   */
  protected gasPumps(x1: number, spots: ('car' | 'leaver' | 'empty')[], spacing = 76): void {
    const F = this.floorY;
    const last = x1 + (spots.length - 1) * spacing;
    const drawn = this.textures.exists('cm-canopy');
    if (drawn) {
      // the canopy (lettered fascia, lit underside), its columns on every other pump island, light pooling under each lane
      this.add.image((x1 + last) / 2, F - 120, 'cm-canopy').setOrigin(0.5, 1).setDepth(0.4);
      // the Costmore mark on the canopy's face, GAS beside it (painted on)
      if (this.textures.exists('cm-logo')) {
        const cw = this.textures.get('cm-canopy').getSourceImage().width;
        for (const k of cw < 420 ? [0] : [-0.25, 0.25]) this.add.image((x1 + last) / 2 + k * cw, F - 141, 'cm-logo').setDepth(0.41);
      }
      for (let i = 0; i <= spots.length; i += 2) this.add.image(x1 - spacing / 2 + i * spacing, F - 17, 'cm-canopy-col').setOrigin(0.5, 1).setDepth(0.36);
      spots.forEach((_k, i) => this.add.ellipse(x1 + i * spacing, F - 12, 64, 12, 0xffe8b0, 0.13).setDepth(0.37).setBlendMode(Phaser.BlendModes.ADD));
    } else {
      this.add.rectangle((x1 + last) / 2, F - 130, last - x1 + 110, 10, PALETTE.coral).setDepth(0.4);
      for (let i = 0; i <= spots.length; i++) this.add.rectangle(x1 - spacing / 2 + i * spacing, F - 78, 4, 104, 0xd0d4da).setDepth(0.35);
    }
    const tints = [0xffffff, 0xe0c070, 0xb85a5a, 0x6f8fb8, 0x8fb88f];
    spots.forEach((kind, i) => {
      const x = x1 + i * spacing;
      // a pump between each pair of spots
      if (drawn) {
        this.add.rectangle(x - spacing / 2, F - 17, 26, 4, 0x8a8a92).setDepth(0.44).setStrokeStyle(1, 0x3a3644); // the pump island
        this.add.image(x - spacing / 2, F - 19, 'cm-pump').setOrigin(0.5, 1).setDepth(0.45).setScale(0.86);
      } else this.add.image(x - spacing / 2, F - 22, 'pump').setOrigin(0.5, 1).setDepth(0.45).setScale(0.8);
      if (kind === 'empty') return;
      // cars filling up, nose toward you
      const car = this.pumpCar(x, tints);
      if (kind === 'leaver') this.pumpCycle(car, tints);
      else if (drawn) {
        // somebody pumping gas, between the pump and their car
        const who = Phaser.Utils.Array.GetRandom(['cm-pumper-a', 'cm-pumper-b'].filter((k) => this.textures.exists(k)));
        if (who) {
          const p = this.add.image(x - spacing / 2 + 13, F - 16, who).setOrigin(0.5, 1).setScale(GAS.pumperScale).setDepth(0.46);
          this.tweens.add({ targets: p, scaleY: GAS.pumperScale * 1.015, duration: 900 + i * 70, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); // breathing, bored
        }
      }
    });
    if (drawn) this.gasCrowd(x1 - spacing / 2, last + spacing / 2);
  }

  /** A car at a pump (front view), painted when the level has car models. */
  private pumpCar(x: number, tints: number[]): Phaser.GameObjects.Image {
    const F = this.floorY;
    const tint = Phaser.Utils.Array.GetRandom(tints);
    const painted = this.paintedCar();
    const car = this.add.image(x, F - 18, painted ? painted.front : 'car-front').setOrigin(0.5, 1).setScale(painted ? CARS.parked : 0.8).setDepth(0.5).setData('tint', tint);
    if (painted) car.setData('art', true).setData('sideKey', painted.side).setData('rearKey', painted.front.replace('cm-car-front-', 'cm-car-'));
    else car.setTint(tint);
    return car;
  }

  /**
   * A busy pump: the car fills up a while, pulls out into your lane when it's clear (turn signal, off
   * to the exit), and the next car in the mob behind the pumps rolls right in. Over and over, while
   * you're around, so with a few of these there's a car pulling through every couple of seconds.
   */
  /** Pumps whose car is ready to go, in the order they got ready: first come, first out (no pump hogs the lane). */
  private gasQueue: number[] = [];

  private pumpCycle(first: Phaser.GameObjects.Image, tints: number[]): void {
    const F = this.floorY;
    const x = first.x;
    let parked = first;
    const fill = (ms: number) => this.time.delayedCall(ms, leave);
    const leave = () => {
      if (!this.near(x, GAS.activeRange)) { fill(500); return; }
      const exit = this.exitFor(x);
      const dir = exit !== undefined ? (exit < x ? -1 : 1) : -1;
      this.gasQueue.push(x);
      this.whenLaneClear(x, dir, () => {
        const going = parked;
        this.launchCar(going, 'front', going.getData('tint') as number, dir, () => {
          this.time.delayedCall(50, () => going.destroy());
          this.time.delayedCall(Phaser.Math.Between(GAS.refillMs[0], GAS.refillMs[1]), arrive);
        }, GAS.pace);
      });
    };
    const arrive = () => {
      // the next one rolls in from the crowd behind the pumps
      parked = this.pumpCar(x, tints);
      const s = parked.scaleX;
      parked.setY(F - CARS.farEdge + 2).setScale(s * 0.55).setAlpha(0).setDepth(0.47);
      this.tweens.add({
        targets: parked,
        y: F - 18,
        scale: s,
        alpha: 1,
        duration: 1300,
        ease: 'Sine.easeOut',
        onComplete: () => { parked.setDepth(0.5); fill(Phaser.Math.Between(GAS.fillMs[0], GAS.fillMs[1])); },
      });
    };
    fill(Phaser.Math.Between(400, GAS.fillMs[1]));
  }

  /**
   * The mob behind the pumps: smaller cars jammed in nose to tail waiting for a pump, nobody moving.
   * Drivers lean out their windows shaking their fists, a couple have gotten out to yell, and the
   * honking never stops.
   */
  private gasCrowd(x1: number, x2: number): void {
    const F = this.floorY;
    // three layers of waiting cars, no pavement painted in: each layer further back is smaller, duller
    // and higher up, and packed tight enough that the cars themselves cover the ground behind
    const queued: Phaser.GameObjects.Image[] = [];
    // each layer further back is also narrower, so the ends of the jam angle in toward the back instead of standing there like a wall
    const row = (baseUp: number, scale: number, gap: [number, number], tint: number, depth: number, keep: boolean, inset: number) => {
      const out: Phaser.GameObjects.Image[] = [];
      for (let x = x1 + inset + Phaser.Math.Between(0, 10); x < x2 - inset; x += Phaser.Math.Between(gap[0], gap[1])) {
        const painted = this.paintedCar();
        if (!painted) break;
        const car = this.add.image(x, F - baseUp + Phaser.Math.Between(0, 2), painted.front).setOrigin(0.5, 1)
          .setScale(scale).setDepth(depth + Phaser.Math.Between(0, 9) * 0.0001).setTint(tint);
        out.push(car);
        if (keep) queued.push(car);
      }
      return out;
    };
    const [near, far] = GAS.layers;
    const back = row(far.up, far.scale, far.gap as [number, number], far.tint, 0.33, false, far.inset);
    row(near.up, near.scale, near.gap as [number, number], near.tint, 0.336, true, near.inset);
    // the back row is nearly a silhouette: just a few headlights on
    for (const car of back) {
      if (Math.random() < 0.45) continue;
      const pts = (CAR_LIGHTS as Record<string, number[][]>)[car.texture.key];
      if (!pts) continue;
      for (const [lx, ly] of pts) {
        this.add.circle(car.x + (lx - car.width / 2) * car.scaleX, car.y + (ly - car.height) * car.scaleY, 1, 0xffe6a0, 0.9).setDepth(car.depth + 0.0005);
      }
    }
    // drivers leaning out the window, fists up
    if (this.textures.exists('cm-leaner')) {
      for (const car of Phaser.Utils.Array.Shuffle(queued.slice()).slice(0, GAS.leaners)) {
        const l = this.add.image(car.x + Phaser.Math.Between(-4, 4), car.y - car.displayHeight * 0.55, 'cm-leaner').setOrigin(0.5, 1)
          .setScale(car.scaleX * 0.7).setDepth(car.depth + 0.001).setTint(car.tintTopLeft).setFlipX(Math.random() < 0.5);
        this.tweens.add({ targets: l, angle: { from: -6, to: 6 }, y: l.y - 1, duration: Phaser.Math.Between(180, 260), yoyo: true, repeat: -1 });
      }
    }
    // and a couple who got out to yell about it
    if (this.textures.exists('cm-fister')) {
      for (let k = 0; k < GAS.outOfCar; k++) {
        const x = x1 + ((k + 0.5) / GAS.outOfCar) * (x2 - x1) + Phaser.Math.Between(-20, 20);
        const p = this.add.image(x, F - GAS.layers[0].up + 1, 'cm-fister').setOrigin(0.5, 1).setScale(GAS.layers[0].scale * 0.95).setDepth(0.334).setTint(GAS.layers[0].tint).setFlipX(k % 2 === 1);
        this.tweens.add({ targets: p, y: p.y - 2, duration: 220, yoyo: true, repeat: -1, delay: k * 90 });
      }
    }
    // HONK
    this.every(GAS.honkMs[0], GAS.honkMs[1], () => this.near((x1 + x2) / 2, (x2 - x1) / 2 + 220), () => {
      const car = Phaser.Utils.Array.GetRandom(queued);
      const t = this.add.text(car.x, car.y - car.displayHeight - 2, Phaser.Utils.Array.GetRandom(GAS.honks), {
        fontFamily: FONT, fontSize: '7px', fontStyle: 'bold', color: CSS.paper, stroke: CSS.ink, strokeThickness: 2, resolution: 4,
      }).setOrigin(0.5, 1).setDepth(0.41).setAngle(Phaser.Math.Between(-10, 10));
      this.tweens.add({ targets: t, y: t.y - 10, scale: { from: 0.6, to: 1.1 }, alpha: { from: 1, to: 0 }, duration: 750, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
    });
  }

  /**
   * Walking out of the grocery store into the Costmore lot: a car races straight at the camera,
   * Heavy T dives forward out of its way (bag and coffee held out in front), tucks and rolls, sits up
   * and kicks at the air after it, gets up, turns around and dusts himself off. Then the camera is his
   * again, and the store is behind him for good: the doors don't let you back in. Not playable.
   */
  protected lotIntro(x: number, key = 'car-front'): void {
    const F = this.floorY;
    const posed = this.textures.exists('heavyt-dive');
    // the store is behind you now: a wall in front of the exit doors, and the camera stops there too
    const lockX = x - 170;
    const lockBehind = () => {
      const wall = this.add.rectangle(lockX - 8, F - 200, 16, 400, 0x000000, 0);
      this.solids.add(wall);
      const cam = this.cameras.main;
      cam.setBounds(lockX - 24, 0, this.worldWidth - (lockX - 24), this.worldHeight);
    };
    this.once(() => this.player.x >= x && this.player.x < x + 120, () => {
      const p = this.player;
      const body = p.body as Phaser.Physics.Arcade.Body;
      const cam = this.cameras.main;
      cam.stopFollow(); // holds still for the near miss
      p.frozen = true;
      p.posing = posed;
      p.setVelocity(0, 0);
      const x0 = p.x;
      // the car: from out in the lot, straight at the camera, right through where he was standing
      const k = this.textures.exists(key) ? key : 'car-front';
      const car = this.add.image(x0 + 110, F - 40, k).setOrigin(0.5, 1).setScale(0.25).setDepth(9); // (behind him: you see the whole dive)
      this.tweens.add({
        targets: car,
        scale: 2.4,
        y: F + 34,
        x: x0 - 6,
        duration: 900,
        ease: 'Quad.easeIn',
        onComplete: () => {
          // swerves off to the left (the same car side-on, the same size)
          if (k !== 'car-front' && this.textures.exists('cm-car-side-0')) { this.carView(car, 'cm-car-side-0'); car.setFlipX(true); this.spinWheels(car); }
          else car.setTexture('car').setFlipX(true).setScale(1.6).setTint(0xd94f4f);
          this.tweens.add({ targets: car, x: car.x - 420, duration: 500, ease: 'Quad.easeIn', onComplete: () => car.destroy() });
          this.cameras.main.shake(200, 0.006);
        },
      });
      if (!posed) {
        // (no dive art: the old jump-and-spin)
        this.time.delayedCall(600, () => {
          body.setAllowGravity(false);
          this.playerSays('WHOA—', PALETTE.coral);
          this.tweens.add({
            targets: p, x: p.x + 56, y: { value: p.y - 30, duration: 220, yoyo: true, ease: 'Sine.easeOut' }, angle: 360, duration: 440,
            onComplete: () => {
              p.setAngle(0);
              body.setAllowGravity(true);
              this.time.delayedCall(500, () => { this.playerSays('Costmore parking. Every time.', PALETTE.blue); p.frozen = false; lockBehind(); this.easeFollow(); });
            },
          });
        });
        return;
      }
      const puff = (px: number, n: number, spread = 10) => {
        for (let i = 0; i < n; i++) {
          const d = this.add.circle(px + Phaser.Math.Between(-spread, spread), F - 3, Phaser.Math.Between(2, 4), 0xcfc6b8, 0.85).setDepth(11);
          this.tweens.add({ targets: d, y: d.y - Phaser.Math.Between(6, 14), x: d.x + Phaser.Math.Between(-8, 8), alpha: 0, scale: 1.8, duration: 500, onComplete: () => d.destroy() });
        }
      };
      let beat = 0;
      this.time.delayedCall(560, () => {
        body.enable = false; // posed by hand until he's back on his feet
        this.playerSays('WHOA—', PALETTE.coral);
        // the dive: flat out, arms (bag, coffee) out in front
        p.anims.stop(); // (or the walk cycle keeps painting over the poses)
        p.setTexture('heavyt-dive', 0).setFlipX(false).setOrigin(0.5, 1).setAngle(0);
        this.tweens.chain({
          targets: p,
          tweens: [
            { x: x0 + 40, y: F - 16, angle: 4, duration: 200, ease: 'Sine.easeOut' },
            { x: x0 + 62, y: F + 6, angle: 12, duration: 140, ease: 'Sine.easeIn' },
            // hits the ground and tucks into a forward roll
            {
              x: x0 + 96, angle: 372, duration: 420, ease: 'Linear',
              onStart: () => { this.tweens.add({ targets: cam, scrollX: cam.scrollX + 64, duration: 700, ease: 'Sine.easeInOut' }); puff(p.x, 4); p.setFrame(1).setOrigin(0.5, 0.62).setAngle(12).setY(F - 24); },
            },
            // comes out of the roll in a crouch, skids a little...
            {
              x: '+=10', duration: 220, ease: 'Quad.easeOut',
              onStart: () => { p.setAngle(0).setOrigin(0.5, 1).setY(F).setFrame(6); puff(p.x, 3, 10); },
            },
            // ...plops down, looks back at the car and kicks the air after it
            {
              y: F, duration: 1, onStart: () => { p.setFrame(2); puff(p.x, 5, 14); },
            },
            {
              scaleY: 0.94, scaleX: 1.04, duration: 110, yoyo: true, repeat: 5, ease: 'Sine.easeInOut',
              onStart: () => this.playerSays('Costmore parking. Every time.', PALETTE.blue),
              onRepeat: () => p.setFrame(++beat % 2 ? 3 : 2),
            },
            // gets up, turns around to you and dusts himself off
            {
              y: F, scaleX: 1, scaleY: 1, duration: 260,
              onStart: () => p.setScale(1).setFrame(4),
            },
            {
              y: F, duration: 170, repeat: 4,
              onRepeat: () => { p.setFrame(++beat % 2 ? 5 : 4); puff(p.x + 4, 1, 6); },
            },
          ],
          onComplete: () => {
            p.setTexture('heavyt', 0).setOrigin(0.5, 1).setFlipX(false).setAngle(0).setScale(1);
            p.play('heavyt-idle', true);
            body.enable = true;
            body.reset(p.x, p.y);
            p.posing = false;
            p.frozen = false;
            lockBehind();
            this.easeFollow();
          },
        });
      });
    });
  }

  // ---------- the Lady in the Big Sunglasses: self-checkout ----------

  /**
   * Self-checkout, the Level 1 mini-boss. You never fight her. A short cutscene, then the screen
   * locks: hold C at your kiosk to scan your items while she dashes around ranting (touching her costs
   * Cool). Twice an "unexpected item" locks your kiosk until a clerk comes to override it. Each item
   * scanned fills one segment of the Viral meter (her health bar) and brings out more phones; on the
   * last item she goes viral and storms out. Landing on her big hair flattens her blowout: she's busy fixing it for a moment.
   */
  protected selfCheckout(x1: number, items: string[], dressed = false): void {
    const F = this.floorY;
    const W = VIEW.width / VIEW.zoom;
    const x2 = x1 + W;
    const kioskX = x1 + 196;
    const total = items.length;
    const lockAt = [Math.floor(total / 2), total - 1];
    // your kiosk: big, bright and up front, so nobody needs a sign to know which one is yours
    const art = dressed && this.textures.exists('kiosk-art');
    const KS = art ? { x: 0.94, y: 0.94 } : { x: 1.45, y: 1.25 };
    this.add.image(kioskX, F, art ? 'kiosk-art' : 'kiosk').setOrigin(0.5, 1).setScale(KS.x, KS.y).setDepth(2);
    const mine = this.add.rectangle(kioskX, F - 44, 14, 10, 0x9fe8ff).setDepth(2.1).setVisible(!art); // (the art has its own screen)
    // with the drawn kiosk: its screen and the light on its pole go red while it's waiting on the attendant
    const alarm = art
      ? [this.add.rectangle(kioskX - 1.9, F - 39, 15, 10, 0xe0302a).setDepth(2.1), this.add.circle(kioskX + 8, F - 54, 2.4, 0xff3a30).setDepth(2.1)]
      : [];
    const glow = art ? this.add.circle(kioskX + 8, F - 54, 6, 0xff3a30, 0.35).setDepth(2.05).setBlendMode(Phaser.BlendModes.ADD) : undefined;
    const alarmOn = (on: boolean) => {
      for (const o of [...alarm, ...(glow ? [glow] : [])]) { this.tweens.killTweensOf(o); o.setVisible(on).setAlpha(1); }
      if (on) this.tweens.add({ targets: [...alarm, ...(glow ? [glow] : [])], alpha: { from: 1, to: 0.35 }, duration: 260, yoyo: true, repeat: -1 });
    };
    alarmOn(false);
    const screen = this.add.text(kioskX, F - 60, '', { fontFamily: FONT, fontSize: '6px', fontStyle: 'bold', color: CSS.paper, backgroundColor: '#1A2238', padding: { x: 2, y: 1 }, resolution: 4, align: 'center' }).setOrigin(0.5, 1).setDepth(9).setVisible(false);
    if (!dressed) this.sign((x1 + x2) / 2, F - 126, 'SELF-CHECKOUT · 1 attendant for 40 machines', 9, CSS.coral);
    const cast = this.kioskCrowd(x1, x2, F, art);
    const lady = this.physics.add.sprite(x1 + 300, F, 'lady').setOrigin(0.5, 1).setDepth(6).setScale(LADY.scale).play('lady-idle');
    (this as unknown as { debugFilm?: (n: number) => void }).debugFilm = (n) => cast.film(n, lady);
    lady.setFlipX(true); // she starts facing the kiosks (left)
    const lb = lady.body as Phaser.Physics.Arcade.Body;
    // only her body is solid; the top of the crown doesn't count, so a normal jump clears her
    // (sizes are in texture pixels, so divide by her scale to keep the hitbox at 22×44 in the world)
    lb.setAllowGravity(false).setImmovable(true).setSize(22 / LADY.scale, 44 / LADY.scale).setOffset(32 - 11 / LADY.scale, 64 - 46 / LADY.scale);
    const walls = [x1 - 4, x2 + 4].map((wx) => {
      const r = this.add.rectangle(wx, F - 108, 8, 216, 0x000000, 0);
      this.solids.add(r);
      (r.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      return r;
    });
    const ring = this.add.graphics().setDepth(40);
    const rants = [
      'WHERE is the CASHIER',
      'I do not WORK here!',
      'This machine HATES me',
      'Back in MY day someone BAGGED it',
      'I am a LOYAL customer!',
      'I want to speak to the MACHINE\'S manager',
      'Unexpected item? YOU\'RE unexpected!',
    ];

    let phase: 'waiting' | 'intro' | 'fight' | 'done' = 'waiting';
    let scanned = 0;
    let scanMs = 0;
    let gapUntil = 0;
    let lockedKiosk = false;
    let viral = 0;
    let ladyNext = 0;
    let ladyTarget = lady.x;
    let ladyDashing = false;
    // the tell: she stops, stomps and points before every dash
    let windupUntil = 0;
    let windupTarget = 0;
    // fighting back: land on her big hair and it flattens; she's busy fluffing it back up
    let blindUntil = 0;
    let guardUntil = 0;
    let retortAt = 0;
    let kioskLock = false;
    const blind = () => this.time.now < blindUntil;
    const retort = (lines: string[]) => {
      if (this.time.now < retortAt) return;
      retortAt = this.time.now + 1100;
      this.ladySays(lady, Phaser.Utils.Array.GetRandom(lines));
    };
    const stomp = () => {
      const p = this.player;
      p.bounce(-300);
      if (this.time.now < guardUntil || blind()) {
        // she's guarding her hair with both hands now: you just bounce off
        retort(['Not the HAIR.', 'Hands OFF the hair.', 'I JUST had this done.']);
        return;
      }
      // she gets over it faster the closer you are to done
      const blindMs = Phaser.Math.Linear(LADY.blindMaxMs, LADY.blindMinMs, scanned / Math.max(1, total - 1));
      blindUntil = this.time.now + blindMs;
      guardUntil = blindUntil + LADY.guardMs;
      lb.setVelocityX(0);
      ladyDashing = false;
      windupUntil = 0;
      this.tweens.add({ targets: lady, scaleY: 0.86, duration: 90, yoyo: true });
      this.tweens.add({ targets: lady, angle: { from: -7, to: 7 }, duration: 180, yoyo: true, repeat: Math.max(0, Math.floor(blindMs / 360) - 1), onComplete: () => lady.setAngle(0) });
      this.floatText(lady.x, lady.y - 50, '?!', CSS.coral);
      retortAt = 0;
      retort(['MY BLOWOUT!', 'Do you know what this COST?', 'I had a FOUR o\'clock!']);
      this.time.delayedCall(blindMs, () => {
        if (phase !== 'fight') return;
        retortAt = 0;
        retort(['Oh, you are DONE.', 'I\'m calling CORPORATE.', 'I saw that. I SAW that.']);
        ladyNext = this.time.now + 300;
      });
    };

    const report = () => this.events.emit('boss-update', { items: scanned, total, viral, locked: lockedKiosk });
    // the viral meter is her health bar: it fills one even step per item you scan
    const updateViral = () => {
      viral = scanned / total;
      // one more phone comes out for every item: the crowd closes in around her
      for (let n = cast.filming; n < Math.round(viral * 8); n++) cast.film(n, lady);
      report();
    };
    this.once(() => !!this.player, () => {
      this.physics.add.overlap(this.player, lady, () => {
        if (phase !== 'fight') return;
        const pb = this.player.body as Phaser.Physics.Arcade.Body;
        // coming down on her hair: a stomp, not a bump
        if (pb.velocity.y > 0 && pb.bottom <= lb.top + 10) return stomp();
        if (blind()) return;
        if (this.player.hurt(lady.x)) {
          this.cool.apply(COOL.bump, 'bump');
          this.cleanSince = 0;
          this.ladySays(lady, Phaser.Utils.Array.GetRandom(['WATCH IT', 'EXCUSE YOU', 'Do you know who I AM?']));
        }
      });
    });

    // cutscene: walk in, the screen locks, she's at the machines losing it
    this.once(() => this.player.x >= x1 + 30 && this.player.x < x2 - 60, () => {
      phase = 'intro';
      this.enterSetPiece();
      const p = this.player;
      p.frozen = true;
      p.setVelocity(0, 0);
      const cam = this.cameras.main;
      cam.stopFollow();
      cam.pan((x1 + x2) / 2, cam.midPoint.y, 500, 'Sine.easeInOut');
      walls.forEach((r) => ((r.body as Phaser.Physics.Arcade.StaticBody).enable = true));
      this.ladySays(lady, 'WHY. IS IT. BEEPING.');
      this.tweens.add({ targets: lady, x: lady.x + 3, duration: 60, yoyo: true, repeat: 6 });
      this.time.delayedCall(1400, () => this.events.emit('cast-intro', 'The Lady in the Big Sunglasses', 'Has never once been wrong. Ask her.'));
      this.time.delayedCall(3200, () => {
        this.ladySays(lady, 'YOU. Are you STAFF?');
        p.frozen = false;
        p.actionLocked = true;
        phase = 'fight';
        this.events.emit('boss-start', 'Scan your stuff. Hold C at your kiosk.');
        report();
        // she has something to say about everything you try
        this.bossReact = (a) => {
          if (Math.abs(lady.x - p.x) > 90) return false;
          if (a === 'excuse') retort(['Excuse YOU.', 'No. I was HERE first.', 'Excuse me, SIR.']);
          else if (a === 'yell') retort(['Did you just RAISE YOUR VOICE at me?', 'I will NOT be yelled at by a MILLENNIAL.', 'Lower. Your. VOICE.']);
          else {
            retort(['Is that bag a FAKE?', 'Was that supposed to SCARE me?', 'I own SIX of those. Real ones.']);
            this.playerSays('(she did not even flinch)', PALETTE.npcDark);
            return true;
          }
          return false;
        };
      });
    });

    // her pose follows what she's doing
    const pose = (time: number) => {
      const play = (k: string) => lady.anims.currentAnim?.key !== k && lady.play(k);
      if (blind()) {
        lady.anims.stop();
        lady.setFrame(LADY_FRAMES.flat);
      } else if (ladyDashing) play('lady-run');
      else if (windupUntil) {
        if (lady.anims.currentAnim?.key !== 'lady-point') lady.play('lady-point');
      } else if (time < guardUntil) {
        lady.anims.stop();
        lady.setFrame(LADY_FRAMES.guard);
      } else play('lady-idle');
    };

    this.tickers.push((time, delta) => {
      if (phase !== 'fight' || this.finished) return;
      pose(time);
      const p = this.player;
      const progress = scanned / total;
      // --- her: rant, dash somewhere (more and more often at you), rant again; faster as you scan ---
      if (ladyDashing) {
        const reached = (lb.velocity.x > 0 && lady.x >= ladyTarget) || (lb.velocity.x < 0 && lady.x <= ladyTarget) || lb.velocity.x === 0;
        if (reached) {
          lb.setVelocityX(0);
          ladyDashing = false;
          ladyNext = time + Phaser.Math.Between(500, 1200) * (1 - progress * 0.5);
          if (Math.random() < 0.55) this.ladySays(lady, Phaser.Utils.Array.GetRandom(rants));
        }
      } else if (blind()) {
        // staggering around under her own hat
        if (Math.random() < 0.03) lb.setVelocityX(Phaser.Math.Between(-30, 30));
        if (lady.x < x1 + 16 || lady.x > x2 - 16) lb.setVelocityX(0);
      } else if (windupUntil) {
        // the tell is playing; then she goes
        if (time >= windupUntil) {
          windupUntil = 0;
          ladyTarget = windupTarget;
          if (Math.abs(ladyTarget - lady.x) > 8) {
            lb.setVelocityX(Math.sign(ladyTarget - lady.x) * (85 + progress * 95));
            ladyDashing = true;
          }
        }
      } else if (time > ladyNext) {
        lb.setVelocityX(0);
        const atYou = Math.random() < 0.35 + progress * 0.4;
        windupTarget = atYou ? Phaser.Math.Clamp(p.x + Phaser.Math.Between(-20, 20), x1 + 20, x2 - 20) : Phaser.Math.Between(x1 + 24, x2 - 24);
        lady.setFlipX(windupTarget < lady.x);
        // the tell: a stomp (and, when she's coming for you, a point and a "YOU.")
        windupUntil = time + (atYou ? LADY.tellMs : LADY.tellMs * 0.6);
        this.tweens.add({ targets: lady, y: lady.y - 4, duration: 90, yoyo: true, repeat: atYou ? 1 : 0 });
        if (atYou) {
          retortAt = 0;
          retort(['YOU.', 'YOU. Yes, YOU.', 'HEY.']);
        }
      }

      // --- you: hold C at your kiosk to scan ---
      const atKiosk = Math.abs(p.x - kioskX) < 22 && (p.body as Phaser.Physics.Arcade.Body).blocked.down;
      // C scans at the kiosk; away from it, C is your normal excuse me / yell (she has thoughts)
      const nearKiosk = Math.abs(p.x - kioskX) < 30;
      if (kioskLock && !nearKiosk && this.input_.action) p.holdActionOff();
      kioskLock = nearKiosk;
      p.actionLocked = nearKiosk;
      ring.clear();
      if (atKiosk && !lockedKiosk && this.input_.action && time > gapUntil) {
        scanMs += delta;
        const t = Math.min(1, scanMs / 1000);
        ring.lineStyle(3, PALETTE.ink, 0.35).strokeCircle(kioskX, F - 66, 7);
        ring.lineStyle(3, PALETTE.blue, 1).beginPath().arc(kioskX, F - 66, 7, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2).strokePath();
        if (scanMs >= 1000) {
          scanMs = 0;
          gapUntil = time + 250;
          scanned++;
          this.floatText(kioskX, F - 72, `*beep* ${items[scanned - 1]}`, CSS.blue);
          updateViral();
          if (scanned >= total) return this.selfCheckoutDone(lady, lb, walls, ring, screen, () => (phase = 'done'));
          if (lockAt.includes(scanned)) {
            // unexpected item: the kiosk locks until the clerk comes over
            lockedKiosk = true;
            scanMs = 0;
            screen.setText('UNEXPECTED ITEM\nIN BAGGING AREA').setVisible(true);
            mine.setFillStyle(0xd7263d);
            alarmOn(true);
            this.tweens.add({ targets: screen, alpha: 0.4, duration: 200, yoyo: true, repeat: 6 });
            report();
            // the one attendant for 40 machines: whoever's on the floor (the store's crew), in no hurry
            const crew = this.staffSheet();
            const who = 'a';
            const clerk = this.add.sprite(x1 - 20, F + 1, crew, 0).setOrigin(0.5, 1).setDepth(5);
            const amble = (back: boolean) => clerk.setFlipX(back).play({ key: `${crew}-${who}-run`, frameRate: 8 });
            amble(false);
            this.tweens.chain({
              targets: clerk,
              tweens: [
                { x: kioskX - 26, duration: 2200 },
                {
                  x: kioskX - 26,
                  duration: 1800,
                  onStart: () => {
                    clerk.play(`${crew}-${who}-look`);
                    this.floatText(kioskX - 26, F - 66, 'one sec...', CSS.ink);
                  },
                },
                {
                  x: x1 - 30,
                  duration: 1800,
                  onStart: () => {
                    amble(true);
                    lockedKiosk = false;
                    screen.setVisible(false);
                    mine.setFillStyle(0x9fe8ff);
                    alarmOn(false);
                    this.floatText(kioskX, F - 72, 'override: OK', '#2E7D32');
                    report();
                  },
                },
              ],
              onComplete: () => clerk.destroy(),
            });
          }
        }
      } else if (!atKiosk) {
        scanMs = 0;
      }
    });
  }

  private ladySays(lady: Phaser.GameObjects.Sprite, text: string): void {
    // one bubble at a time: a new line replaces the last
    (lady.getData('bubble') as Phaser.GameObjects.Text | undefined)?.destroy();
    const b = this.add
      .text(lady.x, lady.y - 64 * lady.scaleY, text, { fontFamily: FONT, fontSize: '8px', fontStyle: 'bold', color: '#D7263D', backgroundColor: '#F2F0EA', padding: { x: 2, y: 1 }, resolution: 4 })
      .setOrigin(0.5, 1)
      .setDepth(55);
    lady.setData('bubble', b);
    const follow = this.time.addEvent({ delay: 16, loop: true, callback: () => b.active && b.setPosition(lady.x, lady.y - 64 * lady.scaleY) });
    this.time.delayedCall(1300, () => {
      follow.remove(false);
      b.destroy();
    });
  }

  /** Last item scanned: she goes viral and storms out; Heavy T takes his receipt and walks out. */
  /**
   * The self-checkout crowd. Four small kiosks at the back, each with a shopper scanning (backs to us),
   * and a short line waiting. As the Viral meter fills, people turn around one at a time to film her:
   * far left, far right, a phone in the foreground (BitchTok), someone between the right kiosks, middle
   * left, middle right, another foreground phone (Boomerbook), someone between the left kiosks. Each
   * phone follows her as she moves, so it reads as a circle closing in rather than a lineup.
   */
  private kioskCrowd(x1: number, x2: number, F: number, art = false): { readonly filming: number; film: (n: number, lady: Phaser.GameObjects.Sprite) => void } {
    const bgKiosks = [x1 + 70, x1 + 133, x1 + 259, x1 + 322];
    const KY = F - 18; // the back row stands a little up the screen
    const scanRows = (extrasMeta.scan as string[]) ?? [];
    const filmRows = (extrasMeta.film as string[]) ?? [];
    // the line for the kiosks
    if (this.textures.exists('shoppers')) {
      [x1 + 14, x1 + 28, x1 + 40].forEach((qx) => {
        this.crowdPerson(qx, KY - 6, 0.5).setFlipX(false).setDepth(0.2);
      });
      if (!art) this.add.rectangle(x1 + 50, KY - 14, 2, 16, 0x8a8f99).setDepth(0.25);
      else {
        // the line's retractable belt barriers: chrome posts, a navy belt between them
        const g = this.add.graphics().setDepth(0.25);
        const posts = [x1 + 4, x1 + 24, x1 + 44, x1 + 56];
        posts.forEach((px, i) => {
          if (i > 0) g.lineStyle(2, 0x2a3a6a, 1).lineBetween(posts[i - 1], KY - 13, px, KY - 13);
          g.fillStyle(0x8a8f99, 1).fillRect(px - 1, KY - 15, 2, 15).fillStyle(0xd8dce2, 1).fillRect(px - 1, KY - 15, 1, 15);
          g.fillStyle(0x4a4e56, 1).fillEllipse(px, KY, 6, 2).fillStyle(0xc8ccd2, 1).fillCircle(px, KY - 16, 1.4);
        });
      }
    }
    const scanners = bgKiosks.map((kx, i) => {
      if (art) this.add.image(kx, KY - 2, 'kiosk-art').setOrigin(0.5, 1).setScale(0.55).setTint(0xd4d6de).setDepth(0.3);
      else this.add.image(kx, KY - 2, 'kiosk').setOrigin(0.5, 1).setScale(0.72).setTint(0xb9bcc6).setDepth(0.3);
      const light = art
        ? this.add.rectangle(kx + 4.4, KY - 2 - 57 * 0.55, 2, 2, 0x5fd38a).setDepth(0.31).setAlpha(0)
        : this.add.rectangle(kx + 5, KY - 31, 2, 2, 0x5fd38a).setDepth(0.31).setAlpha(0);
      // two of them are having a moment: UNEXPECTED ITEM IN BAGGING AREA, the screen flashing red
      if (art && (i === 1 || i === 3)) {
        const err = this.add.rectangle(kx - 1, KY - 2 - 41.5 * 0.55, 9, 6, 0xe0302a).setDepth(0.305);
        this.tweens.add({ targets: err, alpha: { from: 1, to: 0.25 }, duration: 380, yoyo: true, repeat: -1, delay: i * 140 });
      }
      const who = scanRows[i];
      const p = this.textures.exists('kiosk-scan') && who
        ? this.add.sprite(kx, KY + 4, 'kiosk-scan', i).setOrigin(0.5, 1).setScale(0.58).setDepth(0.35)
        : this.crowdPerson(kx, KY + 4, 0.58).setDepth(0.35);
      // scanning: a little lift of the item, a beep, again
      const beep = this.time.addEvent({
        delay: Phaser.Math.Between(700, 1100),
        loop: true,
        callback: () => {
          this.tweens.add({ targets: p, y: KY + 2, duration: 140, yoyo: true });
          this.tweens.add({ targets: light, alpha: 1, duration: 80, yoyo: true, hold: 120 });
        },
      });
      return { p, kx, who, beep };
    });
    // who films, in order (n = 0..7)
    const plan: ({ kind: 'kiosk'; i: number } | { kind: 'between'; x: number; who: string } | { kind: 'phone'; side: 'left' | 'right'; app: string })[] = [
      { kind: 'kiosk', i: 0 },
      { kind: 'kiosk', i: 3 },
      { kind: 'phone', side: 'left', app: 'BitchTok' },
      { kind: 'between', x: (bgKiosks[2] + bgKiosks[3]) / 2, who: 'picker' },
      { kind: 'kiosk', i: 1 },
      { kind: 'kiosk', i: 2 },
      { kind: 'phone', side: 'right', app: 'Boomerbook' },
      { kind: 'between', x: (bgKiosks[0] + bgKiosks[1]) / 2, who: 'picker2' },
    ];
    let filming = 0;
    const followers: (() => void)[] = [];
    let following = false;
    const filmFrame = (who: string) => filmRows.indexOf(who);
    // a filmer keeps their phone on her: they face her, and lean a hair toward wherever she is
    const follow = (sprite: Phaser.GameObjects.Image, lady: Phaser.GameObjects.Sprite, baseX: number) => () => {
      if (!sprite.active || !lady.active) return;
      sprite.setFlipX(lady.x < sprite.x);
      sprite.x = Phaser.Math.Linear(sprite.x, baseX + Phaser.Math.Clamp((lady.x - baseX) * 0.04, -3, 3), 0.1);
      sprite.angle = Phaser.Math.Clamp((lady.x - baseX) * 0.02, -4, 4);
    };
    const film = (n: number, lady: Phaser.GameObjects.Sprite) => {
      if (n !== filming || n >= plan.length) return;
      filming++;
      if (!following) {
        following = true;
        const tick = () => followers.forEach((f) => f());
        this.events.on('postupdate', tick);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('postupdate', tick));
      }
      const step = plan[n];
      if (step.kind === 'kiosk') {
        const s = scanners[step.i];
        s.beep.remove(false);
        // they turn around (a quick flip) and the phone comes up
        this.tweens.add({
          targets: s.p,
          scaleX: 0,
          duration: 110,
          onComplete: () => {
            const f = s.who ? filmFrame(s.who) : -1;
            if (f >= 0 && s.p instanceof Phaser.GameObjects.Sprite) s.p.setTexture('kiosk-film', f);
            s.p.setY(KY + 2);
            this.tweens.add({ targets: s.p, scaleX: 0.58, duration: 110, onComplete: () => followers.push(follow(s.p, lady, s.kx)) });
            this.floatText(s.kx, KY - 42, '*filming*', CSS.ink);
          },
        });
      } else if (step.kind === 'between') {
        const f = filmFrame(step.who);
        const p = f >= 0 ? this.add.sprite(step.x, KY - 6, 'kiosk-film', f) : this.crowdPerson(step.x, KY - 6, 0.58);
        p.setOrigin(0.5, 1).setScale(0.58).setDepth(0.33).setAlpha(0);
        this.tweens.add({ targets: p, alpha: 1, y: KY + 2, duration: 300, onComplete: () => followers.push(follow(p, lady, step.x)) });
        this.floatText(step.x, KY - 42, '*filming*', CSS.ink);
      } else {
        followers.push(this.foregroundPhone(step.side === 'left' ? x1 + 44 : x2 - 44, F, step.app, lady, step.side === 'left' ? 0 : 1));
      }
    };
    return {
      get filming() {
        return filming;
      },
      film,
    };
  }

  /**
   * A phone held up in the foreground, close to the camera: you see a hand and the screen, and on the
   * screen she's live on some app, likes climbing. It drifts a little to keep her in frame.
   */
  private foregroundPhone(x: number, F: number, app: string, lady: Phaser.GameObjects.Sprite, which: 0 | 1): () => void {
    const S = 1.4;
    const key = `phone-hand-${which}`;
    const scr = (phoneMeta as Record<string, { x: number; y: number; w: number; h: number }>)[String(which)];
    const art = this.textures.get(key).getSourceImage() as { width: number; height: number };
    // rest with the screen just above the floor line, the hand running off the bottom of the screen
    const restY = F - 26 + (art.height - scr.y) * S;
    const hand = this.add.image(x, restY + 140, key).setOrigin(0.5, 1).setDepth(30).setScale(S);
    const sw = scr.w * S;
    const sh = scr.h * S;
    const off = { x: (scr.x - art.width / 2) * S, y: -(art.height - scr.y) * S };
    const bg = this.add.rectangle(0, 0, sw, sh, 0xf2f0ea).setDepth(30.1);
    const mini = this.add.sprite(0, 0, 'lady').setScale(0.36).setOrigin(0.5, 1).setDepth(30.2);
    const mask = this.make.graphics({}, false);
    mini.setMask(mask.createGeometryMask());
    const head = this.add.text(0, 0, app, { fontFamily: FONT, fontSize: app.length > 8 ? '3.5px' : '4.5px', fontStyle: 'bold', color: app === 'BitchTok' ? '#E8456B' : '#3B5998', resolution: 4 }).setOrigin(0.5, 0).setDepth(30.3);
    const live = this.add.text(0, 0, '● LIVE', { fontFamily: FONT, fontSize: '4px', color: '#E23B3B', resolution: 4 }).setOrigin(0, 0).setDepth(30.3);
    let likes = Phaser.Math.Between(40, 300);
    const likeText = this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '4px', color: '#1A2238', resolution: 4 }).setOrigin(1, 1).setDepth(30.3);
    this.tweens.add({ targets: hand, y: restY, duration: 380, ease: 'Back.easeOut' });
    this.time.addEvent({ delay: 180, loop: true, callback: () => (likes += Phaser.Math.Between(3, 40)) });
    return () => {
      if (!hand.active) return;
      // keep her in frame: the phone drifts toward her, a little
      hand.x = Phaser.Math.Linear(hand.x, x + Phaser.Math.Clamp((lady.x - x) * 0.12, -16, 16), 0.08);
      const cx = hand.x + off.x;
      const cy = hand.y + off.y;
      bg.setPosition(cx, cy);
      mask.clear().fillStyle(0xffffff).fillRect(cx - sw / 2, cy - sh / 2, sw, sh);
      // the shot: her, live, mirroring every move
      mini.setFrame(lady.frame.name).setFlipX(lady.flipX).setAngle(lady.angle).setPosition(cx + Phaser.Math.Clamp((lady.x - hand.x) * 0.1, -sw / 4, sw / 4), cy + sh / 2 - 6);
      head.setPosition(cx, cy - sh / 2 + 1);
      live.setPosition(cx - sw / 2 + 1, cy - sh / 2 + 8);
      likeText.setText(`♥${likes.toLocaleString()}`).setPosition(cx + sw / 2 - 1, cy + sh / 2 - 1);
    };
  }

  private selfCheckoutDone(
    lady: Phaser.Physics.Arcade.Sprite,
    lb: Phaser.Physics.Arcade.Body,
    walls: Phaser.GameObjects.Rectangle[],
    ring: Phaser.GameObjects.Graphics,
    screen: Phaser.GameObjects.Text,
    done: () => void,
  ): void {
    done();
    this.bossReact = undefined;
    ring.clear();
    screen.setText('THANK YOU FOR SHOPPING\nAT STOLE PAYCHECK').setVisible(true).setAlpha(1);
    lb.setVelocityX(0);
    const p = this.player;
    p.actionLocked = false;
    p.frozen = true;
    p.setVelocity(0, 0);
    this.events.emit('boss-update', { items: 1, total: 1, viral: 1, locked: false });
    // the phones all go up at once
    for (let i = 0; i < 5; i++) this.time.delayedCall(i * 180, () => this.cameras.main.flash(80, 255, 255, 255));
    this.ladySays(lady, 'Stop FILMING me!');
    this.time.delayedCall(1200, () => {
      this.ladySays(lady, 'I will be leaving a REVIEW');
      lady.setFlipX(false).play('lady-walk');
      this.tweens.add({ targets: lady, x: lady.x + 420, duration: 1400, ease: 'Quad.easeIn', onComplete: () => lady.destroy() });
    });
    this.time.delayedCall(2700, () => {
      this.events.emit('boss-end', 'She went viral. 2.3M views.');
      this.leaveSetPiece();
      walls.forEach((r) => ((r.body as Phaser.Physics.Arcade.StaticBody).enable = false));
      this.playerSays('Receipt: $212.40. Worth it.', PALETTE.blue);
      this.easeFollow();
      p.frozen = false;
    });
  }

  // ---------- the rotisserie chicken chase ----------

  /** A solid block standing on the floor: a pallet, a cart, a freezer chest. You jump onto or over it. */
  protected block(x: number, w: number, h: number, color: number, label?: string): void {
    const F = this.floorY;
    const r = this.add.rectangle(x, F - h / 2, w, h, color).setDepth(4).setStrokeStyle(1, PALETTE.ink);
    this.solids.add(r);
    if (label) this.sign(x, F - h - 2, label, 6, CSS.ink).setDepth(4.5);
  }

  /**
   * The rotisserie chicken chase, the end of Level 1. Grab the last chicken at the warmer (x1); the
   * screen locks and starts scrolling right, with the crowd as the left edge. If the crowd catches
   * you, you lose your Cool (back to the checkpoint at the warmer). Chasers run out of the crowd,
   * and later from up ahead, jumping whatever's in the way; a grab is a tug-of-war over the chicken
   * (mash C) while the crowd closes in. The bag knocks a chaser down. The crowd speeds up and the
   * chasers come faster the further you get. Reach the registers (x2) and it's over.
   * The level lays out the obstacles between x1 and x2.
   */
  protected chickenChase(x1: number, x2: number): void {
    const F = this.floorY;
    const viewW = VIEW.width / VIEW.zoom;
    // the warmer: a long heated case, one chicken left
    this.add.rectangle(x1, F - 22, 90, 44, 0xb8452c).setDepth(2).setStrokeStyle(1, PALETTE.ink);
    this.add.rectangle(x1, F - 30, 82, 20, 0xffd27a).setDepth(2.1).setAlpha(0.8);
    this.sign(x1, F - 50, 'ROTISSERIE CHICKEN · $4.99', 8, CSS.paper, '#B8452Cdd').setDepth(2.2);
    const bird = this.add.image(x1 + 20, F - 30, 'chicken').setDepth(2.3);
    this.sign(x2, F - 112, 'REGISTERS', 12, CSS.ink);

    let phase: 'waiting' | 'intro' | 'run' | 'outro' | 'done' = 'waiting';
    let outroAt = 0;
    let nextHeckle = 0;
    let edgeX = 0;
    // how far the mob has pushed into the screen past its starting catch line (grows steadily all run)
    let grow = 0;
    const growMax = viewW * CHASE.crowdGrowMax;
    const front = () => edgeX + CHASE.catchMargin + grow;
    let nextSpawn = 0;
    let runStart = 0;
    const chasers: ChickenChaser[] = [];
    // the crowd: shoppers and carts packed at the left edge of the screen
    // the mob: everyone who wants that chicken, running flat out
    const crowd = Array.from({ length: 24 }, (_, i) => {
      if (!this.textures.exists('chasers-muted')) {
        const key = i % 3 === 2 ? 'parent-cart' : i % 2 ? 'family' : 'npc';
        return this.add.sprite(0, F, key).setOrigin(0.5, 1).setDepth(12).setTint(Phaser.Utils.Array.GetRandom(CROWD_TINTS)).setVisible(false);
      }
      // a couple of them are charging with carts
      if ((i === 5 || i === 10) && this.anims.exists('cartrunner')) {
        return this.add.sprite(0, F, 'cartrunner').setOrigin(0.5, 1).setDepth(12).setVisible(false).setData('cart', true)
          .play({ key: 'cartrunner', startFrame: i % 8 });
      }
      const who = chasersMeta.rows[i % chasersMeta.rows.length];
      return this.add.sprite(0, F, 'chasers').setOrigin(0.5, 1).setDepth(12).setVisible(false).setData('who', who)
        .play({ key: `chasers-${who}-run`, startFrame: (i * 3) % 8, frameRate: 12 + (i % 3) });
    });
    const placeCrowd = (time: number) => {
      // a packed wall of shoppers and carts, its front at the catch line
      const f = front();
      crowd.forEach((c, i) => {
        const bob = Math.abs(Math.sin(time / 110 + i * 1.7)) * 3;
        if (i < 12) {
          // the front wall; a cart's nose sits at the front of the mob, not past it
          const x = f - 6 - (i % 4) * 11 - Math.floor(i / 4) * 4 - (c.getData('cart') ? 40 : 0);
          c.setVisible(true).setPosition(x, F - bob).setFlipX(false).setDepth(12 - (i % 4) * 0.01);
          return;
        }
        // the rest of the mob fills in behind the front wall as it pushes into the screen
        const k = i - 12;
        const x = f - 52 - ((k % 6) / 5) * Math.max(0, grow - 10) - Math.floor(k / 6) * 9;
        c.setVisible(true).setPosition(x, F - bob).setFlipX(false).setDepth(11.9 - (k % 6) * 0.01);
      });
    };

    const progress = () => Phaser.Math.Clamp((edgeX + viewW / 2 - x1) / (x2 - x1), 0, 1);
    const speed = () => Phaser.Math.Linear(CHASE.speedStart, CHASE.speedEnd, Math.pow(progress(), CHASE.speedCurve));
    const chaserSpeed = () => Math.min(speed() + CHASE.chaserBoost + (progress() >= CHASE.lateAt ? 20 : 0), progress() >= CHASE.lateAt ? CHASE.chaserMaxSpeedLate : CHASE.chaserMaxSpeed);

    const spawn = () => {
      const ahead = progress() > 0.2 && Math.random() < CHASE.fromAheadShare;
      // late in the run, some launch out of the crowd in a big flying leap that lands them closer to you
      // (but never over a prop you've knocked over: they have to run out and trip on it)
      const trapAhead = this.chaseProps.some((pr) => pr.getData('down') && !pr.getData('spent') && pr.x > front() - 10 && pr.x < front() + CHASE.leapReach);
      const leaper = !ahead && !trapAhead && progress() >= CHASE.leapFrom && Math.random() < CHASE.leapShare;
      const x = ahead ? edgeX + viewW + 24 : leaper ? front() : front() - CHASE.catchMargin - 10;
      const c = new ChickenChaser(this, x, leaper ? F - 30 : F, ahead ? 70 : chaserSpeed());
      if (leaper) c.leap(CHASE.leapSpeed, CHASE.leapJump);
      c.setData('ahead', ahead).setData('born', this.time.now);
      chasers.push(c);
      this.physics.add.collider(c, this.solids);
      this.physics.add.overlap(this.player, c, () => {
        if (phase !== 'run' || c.done || c.tugging || this.tug || this.finished) return;
        if (this.player.invulnerable) return;
        this.startTug(c, true);
      });
    };

    const knockOver = (prop: Phaser.GameObjects.Image) => {
      prop.setData('down', true);
      const dir = prop.x >= this.player.x ? 1 : -1;
      this.tweens.add({ targets: prop, angle: dir * -90, y: prop.y + 2, duration: 220, ease: 'Quad.easeIn' });
      this.add.ellipse(prop.x - 10, F - 1, 34, 4, prop.getData('spill') as number, 0.8).setDepth(3);
      this.cameras.main.shake(120, 0.004);
      this.floatText(prop.x, F - 50, Phaser.Utils.Array.GetRandom(['CLEANUP ON AISLE 9', 'oops', '*crash*']), CSS.coral);
      (prop.getData('hint') as Phaser.GameObjects.Text).destroy();
    };

    const caught = () => {
      phase = 'done';
      this.bossReact = undefined;
      this.playerSays('NOT THE CHICKEN', PALETTE.coral);
      if (this.tug) this.tug = undefined;
      this.cool.apply(-this.cool.value, 'crowd');
    };

    // after the chase: the mob breaks up into people milling around the registers, griping
    let milling = false;
    const startMilling = () => {
      milling = true;
      crowd.forEach((c, i) => {
        c.setDepth(6 + i * 0.01);
        if (c.getData('cart')) {
          // she just stands at her cart, done, a step back from the others
          c.anims.stop();
          c.setFrame(0).setDepth(5.5);
          this.tweens.add({ targets: c, x: x2 - 60 - i * 4, duration: 400 + Math.abs(x2 - 60 - c.x) * 9, ease: 'Sine.out' });
          return;
        }
        const who = c.getData('who') as string;
        // the pileup loosens into a crowd: they walk up to the registers (no longer chasing) and stand around
        const home = x2 - 30 + ((i * 7) % 24) * 7 + Phaser.Math.Between(-5, 5);
        const gripe = () => {
          if (!c.active) return;
          c.setFlipX(this.player.x < c.x);
          c.play(`chasers-${who}-look`);
          this.time.delayedCall(Phaser.Math.Between(900, 2400), wander);
        };
        const wander = () => {
          if (!c.active) return;
          const to = Phaser.Math.Clamp(c.x + Phaser.Math.Between(-22, 22), home - 26, home + 26);
          c.setFlipX(to < c.x);
          c.play({ key: `chasers-${who}-run`, frameRate: 6 });
          this.tweens.add({ targets: c, x: to, y: F, duration: Math.abs(to - c.x) * 45 + 200, ease: 'Sine.inOut', onComplete: gripe });
        };
        c.setFlipX(home < c.x).play({ key: `chasers-${who}-run`, frameRate: 8 });
        this.tweens.add({ targets: c, x: home, y: F, duration: 400 + Math.abs(home - c.x) * 9, ease: 'Sine.out', onComplete: () => this.time.delayedCall(i * 90, gripe) });
      });
    };

    const finishRun = () => {
      // the crowd keeps surging up to the registers; the camera eases over to follow you
      phase = 'outro';
      outroAt = this.time.now;
      this.bossReact = undefined;
      held.destroy();
      chasers.forEach((c) => {
        if (!c.done) {
          c.say(Phaser.Utils.Array.GetRandom(['...fine.', 'there\'s more in the BACK, right?', 'I\'ll get a ham']), 1400);
          c.absorb();
        }
      });
      startMilling();
      this.events.emit('banner', 'Made it. One (1) chicken.', true);
      this.playerSays('Receipt: one (1) chicken. $4.99.', PALETTE.blue);
    };

    // the chicken in Heavy T's arms (placeholder until the sprint sprite holds it)
    const held = this.add.image(0, 0, 'chicken').setDepth(11).setScale(0.8).setVisible(false);

    // cutscene: walk up, grab the last one, the crowd arrives
    this.once(() => this.player.x >= x1 - 20 && this.player.x < x1 + 140, () => {
      phase = 'intro';
      const p = this.player;
      p.frozen = true;
      p.setVelocity(0, 0);
      this.enterSetPiece();
      const cam = this.cameras.main;
      cam.stopFollow();
      // Heavy T starts well ahead of the crowd
      const center = p.x + viewW / 2 - CHASE.startLead;
      cam.pan(center, cam.midPoint.y, 500, 'Sine.easeInOut');
      edgeX = center - viewW / 2;
      this.tweens.add({ targets: bird, x: p.x + 8, y: p.y - 34, duration: 450, ease: 'Quad.easeOut', onComplete: () => {
        bird.setVisible(false);
        held.setVisible(true);
      } });
      this.playerSays('The LAST one.', PALETTE.blue);
      this.time.delayedCall(900, () => {
        this.events.emit('banner', 'THE CHICKENS ARE OUT. RUN.');
        this.cameras.main.shake(300, 0.004);
        placeCrowd(this.time.now);
        crowd.forEach((c) => {
          const tx = c.x;
          c.x -= 80;
          this.tweens.add({ targets: c, x: tx, duration: 500, ease: 'Quad.easeOut' });
        });
        this.floatText(edgeX + 30, F - 70, 'CHIIICKEN', CSS.coral);
      });
      this.time.delayedCall(2000, () => {
        p.frozen = false;
        phase = 'run';
        runStart = this.time.now;
        // dev shortcut: ?chase=0.9 skips ahead to that far into the run
        // "Jump to" the last stretch (first try only; a retry starts the chase from the top)
        const skip = this.resumeFrom ? (this.resumeFrom.chaseSkip ?? 0) : this.chaseSkip;
        if (skip > 0) {
          edgeX = x1 + (x2 - x1) * skip - viewW / 2;
          grow = growMax * skip;
          p.setPosition(Math.max(edgeX + CHASE.startLead, front() + 60), F - 40);
        }
        nextSpawn = this.time.now + 1500;
        this.bossReact = (a) => {
          // next to a prop: C or X knocks it over
          const prop = this.chaseProps.find((pr) => !pr.getData('down') && Math.abs(pr.x - p.x) < CHASE.propReach);
          if (prop) {
            knockOver(prop);
            return true;
          }
          if (a !== 'bag') return false;
          // the bag clears a chaser out of your way (the usual cost, no staff: they're busy)
          const hit = chasers.find((c) => !c.done && !c.tugging && Math.abs(c.x - p.x) < BAG.reach && Math.sign(c.x - p.x) === p.facing);
          if (!hit) {
            this.playerSays('(swings at nothing)', PALETTE.npcDark);
            return true;
          }
          this.cool.apply(COOL.bag, 'bag');
          this.playerSays(Phaser.Utils.Array.GetRandom(LINES.bag), PALETTE.coral);
          this.cameras.main.shake(140, 0.006);
          hit.stumble(Math.sign(hit.x - p.x) || 1);
          return true;
        };
      });
    });

    this.tickers.push((time, delta) => {
      const p = this.player;
      if (held.visible) held.setPosition(p.x + p.facing * 9, p.y - 30).setFlipX(p.facing < 0);
      if (phase === 'outro') {
        const cam = this.cameras.main;
        // the crowd surges on, slowing, until it piles up among the registers (in view at the receipt check)
        const stopAt = x2 + CHASE.crowdStopPastRegisters - CHASE.catchMargin - grow;
        if (!milling) {
          edgeX = Math.min(stopAt, edgeX + (speed() * Math.max(0.2, (stopAt - edgeX) / 120) * delta) / 1000);
          placeCrowd(time * 1.6);
          // they've hit the registers: the chase is over, now they just stand around and gripe
          if (stopAt - edgeX < 24) startMilling();
        }
        // the camera eases from the crowd's pace onto Heavy T, then follows him
        const target = Phaser.Math.Clamp(p.x, cam.midPoint.x, p.x + 60);
        const mid = Phaser.Math.Linear(cam.midPoint.x, target, Math.min(1, delta / 260));
        cam.centerOn(mid, cam.midPoint.y);
        if (time - outroAt > 1500 && Math.abs(mid - p.x) < 6) cam.startFollow(p, true, 0.1, 0.1, 0, 0);
        // once you're through the registers, they let you have it
        if (p.x > x2 + 80 && time > nextHeckle) {
          const who = Phaser.Utils.Array.GetRandom(crowd);
          const hx = Math.max(who.x + Phaser.Math.Between(-6, 14), cam.worldView.left + 40);
          this.floatText(hx, F - 58 - Phaser.Math.Between(0, 16), Phaser.Utils.Array.GetRandom(LINES.crowdHeckle), Phaser.Utils.Array.GetRandom([CSS.coral, CSS.ink]));
          nextHeckle = time + Phaser.Math.Between(450, 800);
        }
        if (time - outroAt > 12000) phase = 'done';
        return;
      }
      if (phase !== 'run' || this.finished) return;
      // the crowd gets going over the first second or so
      const warm = Math.min(1, (time - runStart) / CHASE.rampInMs);
      const grabbed = this.tug ? CHASE.tugCrowdSpeed : 1;
      edgeX += (speed() * warm * grabbed * delta) / 1000;
      // the mob swells into the screen at a steady pace, the whole run
      grow = Math.min(growMax, grow + (viewW * CHASE.crowdGrowPerSec * warm * grabbed * delta) / 1000);
      // shoppers caught in the mob's path get bowled over (cartoon flop, they get up once it's passed)
      const fx = front();
      for (const n of this.npcs) {
        if (!n.active || n.getData('trampled') || n.x < x1 || n.x > fx) continue;
        n.setData('trampled', true);
        n.getBagged(fx - 20);
        n.say(Phaser.Utils.Array.GetRandom(['OW', 'I was SHOPPING', 'RUDE', 'my CART', 'for a CHICKEN?!']), 900);
      }
      const cam = this.cameras.main;
      cam.centerOn(edgeX + viewW / 2, cam.midPoint.y);
      placeCrowd(time);
      // you can't outrun the screen
      const right = edgeX + viewW - 14;
      if (p.x > right) {
        p.x = right;
        if ((p.body as Phaser.Physics.Arcade.Body).velocity.x > 0) p.setVelocityX(0);
      }
      // props: a hint when you're close; a knocked-over one trips whoever runs into it
      for (const pr of this.chaseProps) {
        const hint = pr.getData('hint') as Phaser.GameObjects.Text;
        if (!pr.getData('down')) hint.setVisible(Math.abs(pr.x - p.x) < CHASE.propReach + 30);
      }
      // the chasers: keep pace, get swallowed by the crowd if they fall behind
      for (const c of chasers) {
        if (!c.active) continue;
        for (const pr of this.chaseProps) {
          // a knocked-over prop stops one chaser: the first one to run into it
          if (pr.getData('down') && !pr.getData('spent') && Math.abs(c.x - pr.x) < 14 && c.y > F - 12) {
            pr.setData('spent', true);
            c.trip(CHASE.propTripMs);
          }
        }
        if (!c.getData('ahead')) c.speed = chaserSpeed();
        c.chase(p);
        // fell back into the crowd (after they've had a moment to break out of it)
        if (!c.done && !c.tugging && c.x < fx - CHASE.catchMargin - 20 && time - (c.getData('born') as number) > 800) c.absorb();
      }
      const live = chasers.filter((c) => c.active && !c.done).length;
      // the ramp: one more chaser allowed at each step
      const prog = progress();
      const cap = CHASE.maxChasers[CHASE.rampAt.filter((at) => prog >= at).length];
      if (time >= nextSpawn && live < cap) {
        spawn();
        nextSpawn = time + Phaser.Math.Linear(CHASE.spawnEveryStart, CHASE.spawnEveryEnd, progress()) * Phaser.Math.FloatBetween(0.8, 1.2);
      }
      if (p.x < fx) return caught();
      if (p.x >= x2) finishRun();
    });
  }

  /** Things along the chicken chase you can knock over (C or X when you're next to it). */
  private chaseProps: Phaser.GameObjects.Image[] = [];

  /** A mop bucket or a bucket of flowers in the chicken chase. Knock it over to slow the crowd and trip chasers. */
  protected chaseProp(x: number, kind: 'mop-bucket' | 'flowers'): void {
    const F = this.floorY;
    const img = this.add.image(x, F, kind).setOrigin(0.5, 1).setDepth(5);
    const hint = this.add
      .text(x, F - 40, 'C / X', { fontFamily: FONT, fontSize: '7px', fontStyle: 'bold', color: CSS.paper, backgroundColor: CSS.coral, padding: { x: 2, y: 1 }, resolution: 4 })
      .setOrigin(0.5, 1)
      .setDepth(40)
      .setVisible(false);
    this.tweens.add({ targets: hint, y: hint.y - 3, duration: 300, yoyo: true, repeat: -1 });
    img.setData('hint', hint).setData('spill', kind === 'mop-bucket' ? 0x9fe8ff : 0xec5840);
    this.chaseProps.push(img);
  }

  /**
   * The receipt check at the Costmore door: he asks, Heavy T hoists his comically long receipt over his
   * head and waves it like a trophy, the checker marks it with a big highlighter flourish, out you go.
   */
  protected receiptCheck(x: number): void {
    const F = this.floorY;
    const drawn = this.anims.exists('checker-receipt-idle');
    const checker = drawn
      ? this.add.sprite(x + 18, F, 'checkers').setOrigin(0.5, 1).setDepth(5).play('checker-receipt-idle')
      : this.add.image(x, F, 'greeter').setOrigin(0.5, 1).setDepth(5).setFlipX(true);
    this.sign(x + 18, F - 66, 'RECEIPT CHECK', 7, CSS.coral, '#F2F0EAdd');
    this.once(() => this.player.x >= x - 40 && this.player.x < x + 40, () => {
      const p = this.player;
      p.frozen = true;
      p.setVelocity(0, 0);
      this.floatText(checker.x, F - 70, 'Receipt?', CSS.ink);
      // the victory: Heavy T swaps for the receipt pose (a bigger drawing) and waves it overhead
      let wave: Phaser.GameObjects.Sprite | undefined;
      this.time.delayedCall(700, () => {
        if (this.anims.exists('heavy-t-receipt')) {
          p.setVisible(false);
          // (drawn a bit big on its canvas: scaled to match his normal height)
          wave = this.add.sprite(p.x, F, 'heavy-t-receipt').setOrigin(0.5, 1).setScale(0.86).setDepth(p.depth).play('heavy-t-receipt');
          this.tweens.add({ targets: wave, y: F - 3, duration: 180, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        }
        this.playerSays('(holds it up like a trophy)', PALETTE.blue);
      });
      this.time.delayedCall(1900, () => {
        if (checker instanceof Phaser.GameObjects.Sprite) {
          checker.play('checker-receipt-mark');
          checker.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => checker.play('checker-receipt-idle'));
        } else this.tweens.add({ targets: checker, angle: -8, duration: 120, yoyo: true });
        this.floatText(checker.x, F - 70, '*squeak*', CSS.coral);
      });
      this.time.delayedCall(3000, () => {
        this.floatText(checker.x, F - 70, 'Have a GREAT day.', CSS.ink);
        wave?.destroy();
        p.setVisible(true);
        p.frozen = false;
      });
    });
  }

  // ---------- Costmore ----------

  /**
   * The membership checker at the door: walk past her standing up and she stops you ("Card,
   * please!", knocked back, a little Cool). Duckwalk past and she never sees you. The door frame is
   * too low to jump. The first time, the game stops to teach the duckwalk.
   */
  protected membershipChecker(x: number, drawnDoor = false, headerUp = 62): void {
    const F = this.floorY;
    // the door frame: low enough that you can't jump past her (with a drawn door, its half-down
    // roll-up door is the frame: the same solid, just not drawn, at the door's edge)
    const header = this.add.rectangle(x, F - headerUp, 120, 10, PALETTE.blue).setDepth(4).setStrokeStyle(1, PALETTE.ink);
    this.solids.add(header);
    if (drawnDoor) header.setAlpha(0);
    else {
      this.add.rectangle(x - 60, F - 31, 6, 62, PALETTE.blue).setDepth(0.9);
      this.add.rectangle(x + 60, F - 31, 6, 62, PALETTE.blue).setDepth(0.9);
      this.sign(x, F - 68, 'WELCOME TO COSTMORE', 7, CSS.paper, CSS.ink).setDepth(5);
    }
    const drawn = this.anims.exists('checker-door-idle');
    // her stool and podium, behind the lane (the drawn checker brings her own stool)
    if (!drawn) this.add.rectangle(x + 4, F - 16, 16, 32, 0x8a5a3c).setDepth(0.95).setStrokeStyle(1, PALETTE.ink);
    const her = drawn
      ? this.add.sprite(x - 2, F, 'checkers').setOrigin(0.5, 1).setDepth(1).play('checker-door-idle')
      : this.add.image(x - 10, F - 2, 'greeter').setOrigin(0.5, 1).setDepth(1);
    // her sight line: the lane in front of the podium, at standing height
    const zone = { x1: x - 46, x2: x + 40 };
    this.tutorialAt(x - 130, 'crouch', {
      title: 'Membership cards only.',
      tips: [
        ['↓', 'Duckwalk: slow, low, and under the radar. No jumping while you do it.'],
        ['Standing up', 'She stops you at the door. Card, please.'],
      ],
    });
    let nextStop = 0;
    this.tickers.push((time) => {
      const p = this.player;
      if (!p || this.finished || p.frozen) return;
      if (p.x < zone.x1 || p.x > zone.x2 || p.crouching) return;
      if (time < nextStop) return;
      nextStop = time + 900;
      if (her instanceof Phaser.GameObjects.Sprite) {
        // she snaps to attention, hand up, then settles back onto her stool
        her.play('checker-door-stop');
        this.time.delayedCall(800, () => her.active && her.play('checker-door-idle'));
      } else this.tweens.add({ targets: her, x: her.x + 3, duration: 60, yoyo: true, repeat: 2 });
      this.floatText(her.x, F - 84, 'Card, please!', CSS.coral);
      if (p.hurt(x + 60)) this.cool.apply(COOL.bump, 'bump');
    });
  }

  /** A Mega Man-style name card for a cast member's first appearance. Doesn't stop play. */
  protected castIntro(x: number, name: string, line: string): void {
    this.once(() => this.player.x >= x && this.player.x < x + 300, () => this.events.emit('cast-intro', name, line));
  }

  /**
   * A freezer aisle: glass doors along the back. Shoppers walk to a door and open it, and an open
   * door swings out into your lane as a wall you can't jump (bumping it costs Cool). Wait for it to
   * close, then go.
   */
  protected freezerAisle(x1: number, x2: number, openers: number): void {
    const F = this.floorY;
    // the case along the back
    this.add.rectangle((x1 + x2) / 2, F - 56, x2 - x1, 112, 0xdfeef5).setDepth(0.2).setStrokeStyle(1, PALETTE.ink);
    this.sign((x1 + x2) / 2, F - 118, 'FROZEN · dress warm', 10, '#3A7CA5');
    const doors: number[] = [];
    for (let x = x1 + 40; x < x2 - 30; x += 64) doors.push(x);
    const walls = doors.map((dx) => {
      this.add.rectangle(dx, F - 56, 56, 100, 0xbfe3f2).setDepth(0.25).setStrokeStyle(2, 0x8fb8cc);
      this.add.rectangle(dx + 20, F - 56, 3, 24, 0x8fb8cc).setDepth(0.26);
      // the open door: a glass panel swung out across the lane, floor to ceiling
      const panel = this.add.rectangle(dx + 26, F - 60, 8, 120, 0xbfe3f2, 0.85).setDepth(7).setStrokeStyle(2, 0x6fa8c4).setVisible(false);
      const zone = this.add.rectangle(dx + 26, F - 108, 10, 216, 0x000000, 0);
      zone.setData('cost', COOL.bump);
      this.hazards.add(zone);
      (zone.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      return { panel, zone };
    });
    const onDoor = (i: number, open: boolean) => {
      const w = walls[i];
      w.panel.setVisible(open);
      (w.zone.body as Phaser.Physics.Arcade.StaticBody).enable = open;
      if (open) {
        w.panel.setScale(0.2, 1);
        this.tweens.add({ targets: w.panel, scaleX: 1, duration: 200 });
      }
    };
    for (let i = 0; i < openers; i++) {
      // each opener works their own stretch of doors
      const per = Math.ceil(doors.length / openers);
      const mine = doors.slice(i * per, (i + 1) * per);
      if (mine.length < 2) continue;
      const idx = mine.map((d) => doors.indexOf(d));
      // one of each: the apres-ski woman and the puffer-jacket guy
      this.addNpc(new FreezerOpener(this, F, mine, (k, open) => onDoor(idx[k], open), i % 2 ? 'frzm' : 'frzw'));
    }
  }

  /**
   * The retired couple, a Thwomp: they stay in one spot with a tower of a cart (too tall to jump), facing
   * away in the gray background lane. She points ("Ooh, Harold!") and they spin around into your lane,
   * the cart facing you, a wall; their heads pop out from behind the stack, she points again, and they
   * spin back out. They can't hear you: excuse me and yell do nothing. Pass while they're turned away,
   * or wait it out.
   */
  protected retiredCouple(x: number): void {
    const F = this.floorY;
    if (!this.textures.exists('couple')) return;
    // their bodies match everyone else's height (the cart is as tall as it is)
    const S = 61 / hazardsMeta.coupleBodyHeight;
    const BACK = 0.8; // a little smaller in the background lane, on the same floor
    const backY = F - 2;
    const spr = this.add.sprite(x, backY, 'couple-muted', 0).setOrigin(0.5, 1).setScale(S * BACK).setDepth(0.7);
    spr.play('couple-back-m');
    // the wall in your lane while they're in front: too tall to clear, bumping it costs Cool
    const zone = this.add.rectangle(spr.x, F - 108, 62 * S, 216, 0x000000, 0);
    zone.setData('cost', COOL.bump);
    this.hazards.add(zone);
    const zb = zone.body as Phaser.Physics.Arcade.StaticBody;
    zb.enable = false;
    let state: 'back' | 'turning' | 'front' = 'back';
    const say = (text: string, color: string = CSS.ink) => this.floatText(spr.x, spr.y - spr.displayHeight + 14, text, color);

    // a spin in place: they narrow to edge-on halfway, swap which way they face, and widen back out
    const spin = (toFront: boolean, onDone: () => void) => {
      state = 'turning';
      const from = { y: spr.y, s: spr.scaleY };
      const to = toFront ? { y: F, s: S } : { y: backY, s: S * BACK };
      let swapped = false;
      this.tweens.addCounter({
        from: 0, to: 1, duration: 520, ease: 'Sine.inOut',
        onUpdate: (tw) => {
          const t = tw.getValue() ?? 0;
          const sc = Phaser.Math.Linear(from.s, to.s, t);
          spr.setY(Phaser.Math.Linear(from.y, to.y, t)).setScale(sc * Math.max(0.08, Math.abs(Math.cos(t * Math.PI))), sc);
          if (t >= 0.5 && !swapped) {
            swapped = true;
            if (toFront) spr.setTexture('couple', hazardsMeta.couple.hidden[0]).setDepth(6).anims.stop();
            else spr.setTexture('couple-muted', 0).setDepth(0.7).play('couple-back-m');
          }
        },
        onComplete: () => onDone(),
      });
    };

    const swerveIn = () => spin(true, () => {
      state = 'front';
      zone.setPosition(spr.x, F - 108);
      zb.updateFromGameObject();
      zb.enable = true;
      this.cameras.main.shake(90, 0.002);
      // a beat, then their heads pop out from behind the stack and she points again
      this.time.delayedCall(Phaser.Math.Between(900, 1500), () => {
        if (!spr.active) return;
        spr.play('couple-peek');
        spr.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
          say(Phaser.Utils.Array.GetRandom(['No, THERE.', 'Harold. HAROLD.', 'The other way!', 'Ooh, samples!']), CSS.coral);
          this.time.delayedCall(700, swerveOut);
        });
      });
    });

    const swerveOut = () => {
      if (!spr.active) return;
      zb.enable = false;
      spin(false, () => {
        state = 'back';
        planPoint();
      });
    };

    const planPoint = () => {
      this.time.delayedCall(Phaser.Math.Between(2400, 4200), () => {
        if (!spr.active || state !== 'back') return;
        spr.play('couple-point-m');
        say(Phaser.Utils.Array.GetRandom(['Ooh, Harold! Over there!', 'Look, the big TVs!', 'Do we need a kayak?']));
        spr.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.time.delayedCall(350, swerveIn));
      });
    };
    planPoint();

    // they can't hear you
    const onAction = (action: PlayerAction) => {
      if (state === 'back' || Math.abs(this.player.x - spr.x) > 130) return;
      if (action === 'excuse' || action === 'yell') say(Phaser.Utils.Array.GetRandom(['Eh?', 'WHAT?', 'Speak UP, dear.']));
      if (action === 'bag' && state === 'front') {
        this.tweens.add({ targets: spr, angle: 4, duration: 80, yoyo: true, repeat: 2 });
        say('My PAPER TOWELS!', CSS.coral);
      }
    };
    this.events.on('player-action', onAction);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('player-action', onAction));
  }

  /**
   * The roving crowd: a long train of shoppers ("they have the TVs!") comes through from the right.
   * You can't get past them; duck into the walk-in cooler (press down at its door) until they pass,
   * and come out blue with icicles.
   */
  protected crowdTrain(x1: number, x2: number, coolerX: number, coolerName: string): void {
    const F = this.floorY;
    // the walk-in cooler: a big open bay like a garage, darker and colder inside
    const bayW = 120;
    this.add.rectangle(coolerX, F - 50, bayW + 12, 100, PALETTE.ink).setDepth(0.55);
    this.add.rectangle(coolerX, F - 46, bayW, 92, 0x3e5a6b).setDepth(0.56);
    for (let r = 0; r < 3; r++) {
      this.add.rectangle(coolerX, F - 76 + r * 26, bayW - 16, 3, 0x6c8a9b).setDepth(0.57);
      for (let i = 0; i < 7; i++) {
        this.add.rectangle(coolerX - bayW / 2 + 16 + i * 15, F - 82 + r * 26, 10, 8, coolerName === 'DAIRY' ? 0xe8edf2 : Phaser.Utils.Array.GetRandom([0x6fb86f, 0xf29330, 0xd94f4f])).setDepth(0.57).setAlpha(0.7);
      }
    }
    // the strip curtain across the opening
    for (let i = 0; i < 9; i++) this.add.rectangle(coolerX - bayW / 2 + 6 + i * 14, F - 50, 10, 92, 0xdff2fb, 0.18).setDepth(0.58);
    this.sign(coolerX, F - 104, `WALK-IN: ${coolerName}`, 8, CSS.paper, '#3A7CA5');
    const prompt = this.sign(coolerX, F - 116, '↓ step in', 8, CSS.coral, '#F2F0EAdd').setVisible(false);
    // Heavy T inside, facing front, shivering (shown while he's in there)
    const inside3 = this.add.sprite(coolerX, F - 8, this.textures.exists('heavyt-shiver') ? 'heavyt-shiver' : 'heavyt').setOrigin(0.5, 1).setDepth(0.59).setVisible(false);
    let breathAt = 0;
    this.tutorialAt(coolerX - 60, `cooler`, {
      title: 'Incoming crowd.',
      tips: [
        ['↓ at the door', 'Step into the walk-in cooler and let them pass. It is cold in there.'],
        ['Hold C', 'Or yell them aside. All of them. It will cost you.'],
      ],
    });
    let inside = false;
    let insideSince = 0;
    const train: Npc[] = [];
    const silhouettes: Phaser.GameObjects.Sprite[] = [];
    // the train starts when you get close to the cooler
    this.once(() => this.player.x >= coolerX - 140 && this.player.x < x2, () => {
      // just off the right edge of the screen, so they're coming right away
      const startX = Math.min(x2, this.player.x + 240);
      // a packed train of shoppers (in Costmore, the Costmore crowd) ...
      for (let i = 0; i < 14; i++) {
        const npc = this.addNpc(new Npc(this, startX + i * 15, F, { texture: i % 4 === 2 ? 'npc-kid' : i % 2 ? 'family' : 'npc', minX: -99999, maxX: 99999, speed: 80 }));
        npc.dir = -1;
        npc.setTint(Phaser.Utils.Array.GetRandom(CROWD_TINTS));
        train.push(npc);
      }
      // ... and behind them, the rest of the stampede as dark silhouettes, two rows deep
      if (this.textures.exists('shoppers')) {
        for (let r = 0; r < 2; r++) {
          for (let i = 0; i < 16; i++) {
            const who = Phaser.Utils.Array.GetRandom(['yoga1', 'yoga2', 'gymbro1', 'gymbro2', 'wfdad', 'wfmom', 'frzw', 'frzm', 'dad', 'list']);
            if (!this.anims.exists(`shopper-${who}-walk`)) continue;
            const sil = this.add.sprite(startX - 6 + i * 14 + r * 7, F - 6 - r * 5, 'shoppers', shopperFrame(who))
              .setOrigin(0.5, 1).setScale(0.92 - r * 0.08).setFlipX(true).setDepth(4.6 - r * 0.1)
              .setTintFill(r ? 0x2a2d40 : 0x1f2233).setAlpha(r ? 0.75 : 0.9)
              .play({ key: `shopper-${who}-walk`, startFrame: (i * 3) % this.anims.get(`shopper-${who}-walk`).getTotalFrames(), frameRate: 11 });
            silhouettes.push(sil);
          }
        }
      }
      train[0].say('THEY HAVE THE TVs!', 1600, PALETTE.coral);
    });
    this.tickers.push(() => {
      const p = this.player;
      if (!p) return;
      // keep the train walking left, and clear it out once it's well past (the silhouettes move with it)
      for (const sil of silhouettes) {
        if (!sil.active) continue;
        sil.x -= (80 * this.game.loop.delta) / 1000;
        if (sil.x < x1 - 200) sil.destroy();
      }
      for (const npc of train) {
        if (npc.state === 'walk') (npc.body as Phaser.Physics.Arcade.Body).setVelocityX(-80);
        npc.setFlipX(true);
        if (npc.x < x1 - 200 && npc.active) {
          npc.setActive(false).setVisible(false);
          (npc.body as Phaser.Physics.Arcade.Body).enable = false;
        }
      }
      const atDoor = Math.abs(p.x - coolerX) < bayW / 2 - 10 && !inside;
      prompt.setVisible(atDoor);
      if (atDoor && this.input_.down && (p.body as Phaser.Physics.Arcade.Body).blocked.down && !p.frozen) {
        inside = true;
        insideSince = this.time.now;
        p.frozen = true;
        p.setVelocity(0, 0).setVisible(false);
        // he steps back into the bay and turns to face you
        inside3.setVisible(true).setPosition(p.x, F - 8).setTint(0xffffff);
        if (this.anims.exists('heavyt-shiver')) inside3.play('heavyt-shiver');
        this.floatText(p.x, F - 80, 'brrr', '#3A7CA5');
      }
      if (inside) {
        // colder and bluer the longer he's in there, with his breath showing
        const t = Phaser.Math.Clamp((this.time.now - insideSince) / 4000, 0, 1);
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(
          Phaser.Display.Color.ValueToColor(0xffffff),
          Phaser.Display.Color.ValueToColor(0x6f9fe8),
          100,
          t * 100,
        );
        inside3.setTint(Phaser.Display.Color.GetColor(c.r, c.g, c.b));
        if (this.time.now > breathAt) {
          breathAt = this.time.now + 700;
          this.breath(inside3.x + 2, inside3.y - 40, 0.9);
        }
      }
      // out once the whole crowd is past the door
      const passed = train.every((n) => !n.active || n.x < coolerX - 70);
      if (inside && passed && this.time.now > insideSince + 1200) {
        inside = false;
        inside3.setVisible(false).stop();
        p.setVisible(true);
        p.frozen = false;
        this.frostbite(Phaser.Math.Clamp((this.time.now - insideSince) / 4000, 0.4, 1));
      }
    });
  }

  /** A puff of breath in the cold. */
  private breath(x: number, y: number, size = 1): void {
    const puff = this.add.circle(x, y, 2.5 * size, 0xffffff, 0.8).setDepth(13);
    this.tweens.add({ targets: puff, x: x + 6, y: y - 10, scale: 2.2, alpha: 0, duration: 800, onComplete: () => puff.destroy() });
  }

  /**
   * Coming out of a walk-in: blue (bluer the longer he was in), snow on him and falling off him,
   * teeth chattering, breath showing. Wears off over a few seconds.
   */
  private frostbite(cold: number): void {
    const p = this.player;
    const blue = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(0xffffff),
      Phaser.Display.Color.ValueToColor(0x6f9fe8),
      100,
      cold * 100,
    );
    p.setTint(Phaser.Display.Color.GetColor(blue.r, blue.g, blue.b));
    this.playerSays(Phaser.Utils.Array.GetRandom(['b-b-b-brrr', 'w-w-worth it', 'I c-can feel my t-teeth']), PALETTE.blue);
    // snow sitting on his hair and shoulders
    const flakes = Array.from({ length: 9 }, () =>
      this.add.rectangle(0, 0, 2, 2, 0xffffff).setDepth(12).setData('dx', Phaser.Math.Between(-12, 12)).setData('dy', Phaser.Math.Between(-62, -40)),
    );
    let nextBreath = 0;
    const follow = this.time.addEvent({
      delay: 16,
      loop: true,
      callback: () => {
        // teeth chattering: a little shiver
        const jitter = Math.sin(this.time.now / 22) * 0.8;
        flakes.forEach((f) => f.active && f.setPosition(p.x + (f.getData('dx') as number) + jitter, p.y + (f.getData('dy') as number)));
        if (this.time.now > nextBreath) {
          nextBreath = this.time.now + 650;
          this.breath(p.x + p.facing * 8, p.y - 44, 0.8);
        }
      },
    });
    // the snow falls off a flake at a time
    flakes.forEach((f, i) =>
      this.time.delayedCall(900 + i * 350, () => {
        if (!f.active) return;
        const fx = f.x;
        f.setData('dx', 0).setData('dy', 0).setActive(false);
        this.tweens.add({ targets: f, x: fx + Phaser.Math.Between(-6, 6), y: this.floorY, alpha: 0, duration: 700, onComplete: () => f.destroy() });
      }),
    );
    this.tweens.addCounter({
      from: cold,
      to: 0,
      delay: 1500,
      duration: 3000,
      onUpdate: (tw) => {
        const c = Phaser.Display.Color.Interpolate.ColorWithColor(
          Phaser.Display.Color.ValueToColor(0xffffff),
          Phaser.Display.Color.ValueToColor(0x6f9fe8),
          100,
          (tw.getValue() ?? 0) * 100,
        );
        p.setTint(Phaser.Display.Color.GetColor(c.r, c.g, c.b));
      },
      onComplete: () => {
        follow.remove(false);
        p.clearTint();
      },
    });
  }

  // ---------- pause, tutorials, restarts ----------

  pauseGame(): void {
    if (this.finished || !this.scene.isActive()) return;
    this.scene.pause();
    this.scene.launch('Pause', { level: this });
  }

  resumeFromPause(): void {
    this.input.keyboard?.resetKeys();
    this.input_.resetPresses();
    this.scene.resume();
  }

  restartFromCheckpoint(): void {
    this.scene.stop('Hud');
    this.scene.start(this.scene.key, { startCool: this.startCool, attempt: this.attempt + 1, checkpoint: this.lastCheckpoint });
  }

  quitToTitle(): void {
    this.scene.stop('Hud');
    this.scene.stop();
    this.scene.start('Title');
  }

  /** Stop the action and teach something, once per session. */
  protected showTutorial(id: string, card: TutorialCard): void {
    const key = `tutorial-${id}`;
    if (this.registry.get(key) || this.finished || NO_TUTORIALS) return;
    this.registry.set(key, true);
    this.scene.pause();
    this.scene.launch('Tutorial', { level: this, card });
  }

  /** Show a tutorial the first time Heavy T reaches x. */
  protected tutorialAt(x: number, id: string, card: TutorialCard): void {
    // only when you actually walk up to it (not when a checkpoint or dev shortcut drops you further on)
    this.once(() => this.player.x >= x && this.player.x < x + 160 && (this.player.body as Phaser.Physics.Arcade.Body).blocked.down, () => this.showTutorial(id, card));
  }

  /**
   * An end cap: the big display at the end of an aisle, with a joke on it. Walk past and the screen
   * does a quick card-flip squash, like you just turned the corner into the next aisle. No pause.
   */
  protected endCap(x: number, title: string, art: 'pyramid' | 'cutout' | 'stack' = 'stack', tag = ''): void {
    const F = this.floorY;
    const g = this.add.graphics().setDepth(0.8);
    // the display unit
    g.fillStyle(PALETTE.ink).fillRect(x - 48, F - 118, 96, 118);
    g.fillStyle(0xf2f0ea).fillRect(x - 46, F - 116, 92, 114);
    g.fillStyle(PALETTE.coral).fillRect(x - 46, F - 116, 92, 22);
    if (art === 'pyramid') {
      // a pyramid of soda: the kids will be fine
      for (let row = 0; row < 6; row++) {
        for (let i = 0; i <= row; i++) {
          const cx = x - row * 6 + i * 12;
          g.fillStyle(PALETTE.ink).fillRect(cx - 5, F - 88 + row * 14, 10, 13);
          g.fillStyle(i % 2 ? 0x4caf50 : 0xf2c230).fillRect(cx - 4, F - 87 + row * 14, 8, 11);
        }
      }
    } else if (art === 'cutout') {
      // a cardboard cutout of a queen in a gown, pointing at the boxes
      g.fillStyle(PALETTE.ink).fillTriangle(x - 30, F - 4, x - 6, F - 4, x - 18, F - 60);
      g.fillStyle(0xd94f8c).fillTriangle(x - 28, F - 6, x - 8, F - 6, x - 18, F - 56);
      g.fillStyle(PALETTE.ink).fillCircle(x - 18, F - 66, 8);
      g.fillStyle(0xc88a5e).fillCircle(x - 18, F - 66, 7);
      g.fillStyle(0xf2c230).fillEllipse(x - 18, F - 76, 22, 12); // big hair
      g.fillStyle(0xc88a5e).fillRect(x - 8, F - 52, 14, 3); // the point
      for (let i = 0; i < 6; i++) {
        g.fillStyle(PALETTE.ink).fillRect(x + 6 + (i % 3) * 13, F - 16 - Math.floor(i / 3) * 12, 12, 11);
        g.fillStyle(0xb8860b).fillRect(x + 7 + (i % 3) * 13, F - 15 - Math.floor(i / 3) * 12, 10, 9);
      }
    } else {
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 6; i++) {
          g.fillStyle(PALETTE.ink).fillRect(x - 42 + i * 14, F - 86 + row * 20, 13, 18);
          g.fillStyle([0xf2c230, 0x3a4c7e, 0xf29330, 0x9fd3f0][(i + row) % 4]).fillRect(x - 41 + i * 14, F - 85 + row * 20, 11, 16);
        }
      }
    }
    this.add
      .text(x, F - 105, title, { fontFamily: FONT, fontSize: '7px', fontStyle: 'bold', color: CSS.paper, align: 'center', resolution: 4, wordWrap: { width: 88 } })
      .setOrigin(0.5)
      .setDepth(0.9);
    if (tag) this.sign(x, F - 120, tag, 7, CSS.ink, '#F2F0EAdd').setDepth(0.9);
    this.once(() => this.player.x >= x + 30 && this.player.x < x + 200, () => this.events.emit('corner-turn'));
  }

  /** A wet floor: the puddle and its yellow A-frame sign, which goes over when you slip. */
  protected wetFloor(x: number): void {
    const F = this.floorY;
    const zone = this.addHazard(x, F, 28, 3, 0x9fd3f0).setData('slip', true);
    // the puddle, and the yellow A-frame that's supposed to warn you
    if (this.textures.exists('puddle')) {
      zone.setAlpha(0);
      this.add.image(x, F - 1, 'puddle').setOrigin(0.5, 0.5).setDepth(3);
    }
    const sign = this.add.image(x + 22, F, this.textures.exists('aframe-up') ? 'aframe-up' : 'aframe').setOrigin(0.5, 1).setDepth(6);
    zone.setData('aframe', sign);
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
    // people who show up mid-level (the spot stealer) need their bump wired up now
    if (this.player) this.physics.add.overlap(this.player, npc, () => this.bumpInto(npc));
    return npc;
  }

  protected addGroup(build: (onCreate: (n: Npc) => void) => NpcGroup): void {
    const g = build((n) => this.npcs.push(n));
    this.groups.push(g);
  }

  protected addPickup(kind: PickupKind, x: number, y: number, texture?: string): Phaser.Physics.Arcade.Image {
    const tex = texture ?? { coffee: 'coffee', goodSample: 'sample', grossSample: 'sample', hotDog: 'hotdog', ingredient: 'ingredient', coupon: 'coupon', meat: 'meat-rib' }[kind];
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

  /**
   * A mystery box (the Mario "?" block). Land on it, or bump it from below if it's floating, and a
   * Chill Pill pops out and runs off along the floor. Catch it for a full Cool refill; it blinks and
   * disappears if you don't. This is also how the game shows that landing on things does something.
   */
  protected mysteryBox(x: number, bottomY = this.floorY): void {
    const id = this.pickupSeq++;
    const box = this.physics.add.staticImage(x, bottomY - 11, 'mystery-box').setDepth(4);
    if (this.collected.has(id)) {
      box.destroy();
      this.add.image(x, bottomY, 'box-used').setOrigin(0.5, 1).setDepth(4);
      return;
    }
    this.tweens.add({ targets: box, scaleY: 1.06, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    let opened = false;
    this.once(() => !!this.player, () => {
      this.physics.add.collider(this.player, box, () => {
        if (opened) return;
        const pb = this.player.body as Phaser.Physics.Arcade.Body;
        const landed = pb.touching.down && !pb.wasTouching.down;
        const bumped = pb.touching.up;
        if (!landed && !bumped) return;
        opened = true;
        if (landed) this.player.bounce(-160);
        this.tweens.killTweensOf(box);
        box.setScale(1);
        this.tweens.add({ targets: box, y: box.y - 5, duration: 70, yoyo: true, onComplete: () => {
          box.destroy();
          this.add.image(x, bottomY, 'box-used').setOrigin(0.5, 1).setDepth(4);
        } });
        this.releaseChill(x, bottomY - 24, id);
      });
    });
  }

  /** The Chill Pill: hops out of the box, then runs away from you, bouncing off walls. */
  private releaseChill(x: number, y: number, id: number): void {
    const pill = this.physics.add.image(x, y, 'chill').setDepth(9);
    const body = pill.body as Phaser.Physics.Arcade.Body;
    body.setGravityY(PLAYER.gravity).setBounce(0, 0.2).setCollideWorldBounds(true);
    let dir = this.player.x <= x ? 1 : -1;
    body.setVelocity(dir * CHILL.speed, CHILL.popVelocity);
    this.floatText(x, y - 10, 'CHILL PILL', '#3A4C7E');
    this.physics.add.collider(pill, this.solids, () => {
      if (body.blocked.left) dir = 1;
      else if (body.blocked.right) dir = -1;
    });
    const tick = this.time.addEvent({ delay: 50, loop: true, callback: () => {
      if (!pill.active) return tick.remove(false);
      if (body.blocked.left) dir = 1;
      if (body.blocked.right) dir = -1;
      body.setVelocityX(dir * CHILL.speed);
      pill.setAngle(pill.angle + dir * 18);
    } });
    this.time.delayedCall(CHILL.lifeMs - CHILL.blinkMs, () => {
      if (pill.active) this.tweens.add({ targets: pill, alpha: 0.2, duration: 120, yoyo: true, repeat: Math.floor(CHILL.blinkMs / 240) });
    });
    this.time.delayedCall(CHILL.lifeMs, () => {
      if (!pill.active) return;
      this.floatText(pill.x, pill.y - 10, 'it got away', CSS.ink);
      pill.destroy();
    });
    const catchableAt = this.time.now + CHILL.headStartMs;
    this.physics.add.overlap(this.player, pill, () => {
      // it gets a head start: you have to chase it
      if (!pill.active || this.finished || this.time.now < catchableAt) return;
      pill.destroy();
      this.collected.add(id);
      this.cool.apply(COOL.max - this.cool.value, 'chill');
      this.cameras.main.flash(160, 159, 232, 255);
      this.floatText(this.player.x, this.player.y - 70, 'Fully chilled.', '#3A4C7E');
    });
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
      if (this.player.slip(zone.getData('slip') === 'cloth' ? 'cloth' : 'wet')) {
        this.slipZone = zone;
        // the yellow A-frame sign goes over on its side
        const aframe = zone.getData('aframe') as Phaser.GameObjects.Image | undefined;
        if (aframe && !aframe.getData('down')) {
          aframe.setData('down', true);
          if (this.textures.exists('aframe-up')) {
            // knocked over sideways, tipping on its bottom corner, so its face stays to you; lands, rattles
            const dir = this.player.facing;
            aframe.setOrigin(dir > 0 ? 1 : 0, 1).setX(aframe.x + (dir * aframe.width) / 2);
            this.tweens.add({
              targets: aframe, angle: dir * 90, duration: 220, ease: 'Quad.in',
              onComplete: () => this.tweens.add({ targets: aframe, y: aframe.y - 2, duration: 80, yoyo: true, repeat: 1, ease: 'Quad.out' }),
            });
          } else this.tweens.add({ targets: aframe, angle: this.player.facing * 90, duration: 260, ease: 'Bounce.easeOut' });
        }
        this.cool.apply(COOL.slip, 'slip');
        this.cleanSince = 0;
        this.time.delayedCall(700, () => this.playerSays(Phaser.Utils.Array.GetRandom(zone.getData('slip') === 'cloth' ? LINES.clothSlip : LINES.slip), PALETTE.blue));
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
        this.events.emit('counter-caught');
        break;
      case 'coupon':
        this.addPoints(SCORE.coupon);
        break;
      case 'meat':
        this.addPoints(SCORE.meat, 'nice catch');
        this.events.emit('counter-caught');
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

  /** A boss can answer Heavy T's actions; return true to swallow the normal effect. */
  protected bossReact?: (action: PlayerAction) => boolean;

  private doAction(action: PlayerAction): void {
    if (this.finished) return;
    const p = this.player;
    // for set pieces that react to what you do without being people (the retired couple)
    this.events.emit('player-action', action);
    if (this.bossReact?.(action)) {
      if (action === 'bag') this.bagArc();
      return;
    }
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
    // measured to the near edge of each person's body, not their middle: mom's body runs the length of her
    // cart, so an excuse me reaches her from the cart end as well as from behind her
    const near = (npc: Npc) => {
      const b = npc.body as Phaser.Physics.Arcade.Body;
      return p.facing > 0 ? b.left - p.x : p.x - b.right;
    };
    const far = (npc: Npc) => {
      const b = npc.body as Phaser.Physics.Arcade.Body;
      return p.facing > 0 ? b.right - p.x : p.x - b.left;
    };
    return this.npcs
      // (+22 keeps the old reach for everyone else: it used to run to a sprite's middle plus half its frame)
      .filter((npc) => npc.blocking && far(npc) > -12 && near(npc) <= reach + 22 && Math.abs(npc.y - p.y) < 40)
      .sort((a, b) => Math.max(0, near(a)) - Math.max(0, near(b)));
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

  /** Parking lots and other outdoor stretches: no store staff out here. */
  protected outdoors: [number, number][] = [];

  protected outdoor(x1: number, x2: number): void {
    this.outdoors.push([x1, x2]);
  }

  private isOutdoors(x: number): boolean {
    return this.outdoors.some(([a, b]) => x >= a && x <= b);
  }

  /** The indoor stretch (store) that contains x: between the parking lots on either side. */
  private storeBounds(x: number): [number, number] {
    let lo = 0;
    let hi = this.worldWidth;
    for (const [a, b] of this.outdoors) {
      if (b <= x) lo = Math.max(lo, b);
      if (a >= x) hi = Math.min(hi, a);
    }
    return [lo, hi];
  }

  /** Which store's staff: Stole Paycheck green, or Costmore navy. Levels can override. */
  protected staffSheet(): string {
    return this.player.x < this.costmoreFrom ? 'staff-sp' : 'staff-cm';
  }
  /** where the Costmore half of a level starts (Level 1 sets it) */
  protected costmoreFrom = Infinity;

  /**
   * Entering a locked set piece (a counter rush, the self-checkout, the chicken chase): whoever was
   * chasing you lets it go, and nobody new comes after you until the screen opens up again.
   */
  protected enterSetPiece(blockChases = true): void {
    if (!this.tug) this.staff?.standDown();
    if (blockChases) this.inSetPiece = true;
  }
  protected leaveSetPiece(): void {
    this.inSetPiece = false;
  }
  private inSetPiece = false;

  private startChase(): void {
    if (this.inSetPiece) return; // nobody follows you into a set piece
    if (this.staff && !this.staff.done) return; // already after you
    if (this.isOutdoors(this.player.x)) return; // no staff out in the lot
    const cam = this.cameras.main;
    const fromLeft = this.player.facing > 0; // they come from behind you
    const x = fromLeft ? cam.worldView.left - 140 : cam.worldView.right + 140; // a head start: you hear them before they reach you
    const bounds = this.storeBounds(this.player.x);
    const staff = new Staff(this, Phaser.Math.Clamp(x, bounds[0] + 10, bounds[1] - 10), this.floorY, 'SIR! SIR!!', this.staffSheet());
    staff.bounds = bounds;
    this.staff = staff;
    this.physics.add.overlap(this.player, staff, () => {
      if (staff.done || staff.tugging || this.tug || this.finished || this.playerHidden()) return;
      this.startTug(staff);
    });
    staff.once('end', (result: ChaseResult) => this.events.emit('chase-end', result));
    this.events.emit('chase-start', BAG.staffChaseMs);
    // the first time, teach the catch right as it happens
    this.time.delayedCall(500, () =>
      this.showTutorial('staff', {
        title: '"SIR! SIR!!"',
        tips: [
          ['↑ / Space', 'They won\'t give up. Get up on a shelf and stay there 5 seconds to lose them.'],
          ['Mash C', 'If they grab the bag, mash to pull it back before their backup shows up.'],
        ],
      }),
    );
  }

  // ---------- caught: tug-of-war over the Ducci tote ----------

  tug?: { staff: Staff; startedAt: number; mashes: number; presses: number[]; nextDrainAt: number; ending: boolean; noBackup?: boolean; need: number };
  private nextVogueAt = 0;
  private resumeFrom?: Checkpoint;
  private jumpX?: number;
  private chaseSkip = 0;
  /** the checkpoint a snap sends you back to (none yet = the start of the level) */
  private lastCheckpoint?: Checkpoint;
  private checkpoints: CheckpointSign[] = [];
  private collected = new Set<number>();
  private pickupSeq = 0;
  private slipZone?: Phaser.GameObjects.GameObject;

  /** 0..1 toward breaking free. */
  get tugProgress(): number {
    return this.tug ? Math.min(1, this.tug.mashes / this.tug.need) : 0;
  }
  /** ms until the second employee shows up. */
  get tugMsLeft(): number {
    return this.tug ? Math.max(0, TUG.backupAtMs - (this.time.now - this.tug.startedAt)) : 0;
  }

  private startTug(staff: Staff, noBackup = false): void {
    const p = this.player;
    const dir = Math.sign(staff.x - p.x) || p.facing;
    p.startTug(dir);
    staff.grab(p.x + dir * 34, dir);
    this.input_.resetPresses(); // only presses from here on count as mashes
    this.tug = { staff, startedAt: this.time.now, mashes: 0, presses: [], nextDrainAt: this.time.now + TUG.drainEveryMs, ending: false, noBackup, need: noBackup ? CHASE.escapeMashes : TUG.escapeMashes };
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
      if (t.mashes >= t.need) return this.escapeTug();
    }
    if (time >= t.nextDrainAt) {
      t.nextDrainAt += TUG.drainEveryMs;
      const rate = t.presses.filter((x) => x > time - TUG.drainEveryMs).length;
      const drain = rate >= TUG.fastRate ? TUG.drainFast : rate >= TUG.steadyRate ? TUG.drainSteady : TUG.drainSlow;
      this.cool.apply(drain, 'staff');
      if (this.finished) return; // that was the last of his Cool
    }
    if (!t.noBackup && time - t.startedAt >= TUG.backupAtMs) this.backupArrives();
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
    // the backup is always the shift supervisor, clipboard and all
    const backup = new Staff(this, this.player.x - dir * 200, this.floorY, "I'm gonna need you to let go of the bag.", this.staffSheet(), 'c');
    backup.tugging = true; // runs in on a tween, not chasing
    // he comes from the other side, running toward Heavy T (the sprites face right)
    const towardRight = dir > 0; // he starts on the far side and moves in the direction of dir
    backup.setFlipX(!towardRight);
    backup.move('run');
    this.tweens.add({
      targets: backup,
      x: this.player.x - dir * 30,
      duration: 650,
      ease: 'Quad.easeOut',
      onComplete: () => {
        // he grabs the scarf and hauls on it; the scarf stretches between them
        if (this.textures.exists('scarf-pull')) {
          backup.anims.stop();
          const cm = this.staffSheet() === 'staff-cm';
          backup.setTexture('scarf-pull', cm ? 1 : 0).setFlipX(!towardRight);
          const scarf = this.add.graphics().setDepth(backup.depth + 0.1);
          const draw = () => {
            if (!scarf.active) return;
            const p = this.player;
            const hx = backup.x + (towardRight ? 30 : -30);
            // (the Costmore supervisor holds it a little lower)
            scarf.clear().lineStyle(3, 0xe0703a).lineBetween(p.x - dir * 2, p.y - 40, hx, backup.y - (cm ? 33 : 38));
          };
          this.events.on('postupdate', draw);
          this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('postupdate', draw));
          this.tweens.add({ targets: backup, x: backup.x - dir * 4, angle: towardRight ? -5 : 5, duration: 140, yoyo: true, repeat: -1 });
        } else backup.move('grab');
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
    const label = { bump: '', pitfall: '', slip: 'slipped ', yell: '', bag: 'swing ', staff: 'tug ', coffee: 'coffee ', goodSample: '', grossSample: 'gross ', hotDog: '$1.50 ', chill: 'chill pill ', crowd: 'the crowd ', cleanSection: 'calm ' }[reason];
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
