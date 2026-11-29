import Phaser from 'phaser';
import { ACTION, COOL, SCORE, VIEW } from '../config/tuning';
import { CSS, FONT, PALETTE } from '../config/palette';
import { CoolMeter, type CoolReason } from '../systems/CoolMeter';
import { InputState } from '../systems/InputState';
import { Player, type PlayerAction } from '../entities/Player';
import { Npc, NpcGroup } from '../entities/Npc';
import { saveBest, tierFor } from '../systems/Progress';

export interface LevelStartData {
  startCool?: number;
  attempt?: number;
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

type PickupKind = 'coffee' | 'goodSample' | 'grossSample' | 'hotDog' | 'ingredient';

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
    this.startCool = data.startCool ?? COOL.start;
    this.attempt = data.attempt ?? 1;
    this.npcs = [];
    this.groups = [];
    this.elapsedMs = 0;
    this.ingredients = 0;
    this.totalIngredients = 0;
    this.finished = false;
  }

  protected abstract buildLevel(): void;

  create(): void {
    this.cameras.main.setBackgroundColor(PALETTE.paper);
    this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight + 64);
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
    this.cameras.main.setZoom(VIEW.zoom);
    this.cameras.main.setRoundPixels(true);

    this.cool = new CoolMeter(this.startCool);
    this.input_ = new InputState(this);
    this.solids = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();
    this.pickups = this.physics.add.group({ allowGravity: false, immovable: true });

    this.buildLevel();

    // dev shortcut: ?x=2400 starts Heavy T further into the level
    const startX = Number(new URLSearchParams(location.search).get('x')) || 40;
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

    this.cool.on('change', (_v: number, delta: number, reason: CoolReason) => this.floatCoolChange(delta, reason));
    this.cool.once('snap', () => this.snap());

    this.scene.launch('Hud', { level: this });
    this.cleanSince = 0;
  }

  update(time: number, delta: number): void {
    if (!this.finished) this.elapsedMs += delta;
    this.player.update(this.input_, time);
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
    const tex = { coffee: 'coffee', goodSample: 'sample', grossSample: 'sample', hotDog: 'hotdog', ingredient: 'ingredient' }[kind];
    const img = this.pickups.create(x, y, tex) as Phaser.Physics.Arcade.Image;
    img.setData('kind', kind).setDepth(8);
    if (kind === 'ingredient') {
      this.totalIngredients++;
      this.tweens.add({ targets: img, y: y - 3, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    if (kind === 'grossSample') {
      img.setTint(PALETTE.gross);
      this.addFlies(img);
    }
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

  protected addHazard(x: number, y: number, w: number, h: number, color: number, label?: string): void {
    const r = this.add.rectangle(x, y - h / 2, w, h, color).setDepth(6).setStrokeStyle(1, PALETTE.ink);
    this.hazards.add(r);
    if (label) this.sign(x, y - h - 4, label, 7);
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
    if (this.player.hurt(npc.x)) {
      this.cool.apply(COOL.bump, 'bump');
      this.cleanSince = 0;
      npc.say(Phaser.Utils.Array.GetRandom(['hey!', 'watch it', 'ow', 'ugh', 'excuse YOU']), 700);
    }
  }

  private hitHazard(_obj: Phaser.GameObjects.GameObject): void {
    if (this.finished) return;
    if (this.player.hurt(this.player.x + this.player.facing * 10)) {
      this.cool.apply(COOL.pitfall, 'pitfall');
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
        this.cool.apply(COOL.goodSample, 'goodSample');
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
    // samples restock
    if (kind === 'goodSample' || kind === 'grossSample') {
      this.time.delayedCall(5000, () => obj.enableBody(true, obj.x, obj.y, true, true));
    }
  }

  private doAction(action: PlayerAction): void {
    if (this.finished) return;
    const p = this.player;
    if (action === 'excuse') {
      this.playerSays('Excuse me!');
      const target = this.nearestInFront(ACTION.excuseReach);
      target?.requestPass();
    } else if (action === 'yell') {
      this.playerSays('HEY! MOVE!', PALETTE.warn);
      this.cool.apply(COOL.yell, 'yell');
      this.cameras.main.shake(100, 0.003);
      for (const npc of this.npcs) {
        if (Math.abs(npc.x - p.x) <= ACTION.yellRadius && Math.abs(npc.y - p.y) < 60) npc.hearYell();
      }
    } else if (action === 'shove') {
      const target = this.nearestInFront(ACTION.shoveReach);
      if (!target) {
        this.playerSays('(nobody to shove)', PALETTE.npcDark);
        return;
      }
      this.playerSays('MOVE!', PALETTE.coral);
      this.cool.apply(COOL.shove, 'shove');
      target.getShoved(p.x);
      const poof = this.add.circle(target.x - p.facing * 6, target.y - 30, 6, 0xffffff, 0.9).setDepth(30).setStrokeStyle(1, PALETTE.ink);
      this.tweens.add({ targets: poof, scale: 2.2, alpha: 0, duration: 260, onComplete: () => poof.destroy() });
    }
  }

  private nearestInFront(reach: number): Npc | undefined {
    const p = this.player;
    let best: Npc | undefined;
    let bestDist = Infinity;
    for (const npc of this.npcs) {
      if (!npc.blocking) continue;
      const dx = (npc.x - p.x) * p.facing;
      const dy = Math.abs(npc.y - p.y);
      // in front of you (or overlapping), and at about your height
      if (dx > -12 && dx <= reach + npc.width / 2 && dy < 40 && dx < bestDist) {
        best = npc;
        bestDist = dx;
      }
    }
    return best;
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
    const label = { bump: '', pitfall: '', yell: '', shove: '', coffee: 'coffee ', goodSample: 'tasty ', grossSample: 'gross ', hotDog: '$1.50 ', cleanSection: 'calm ' }[reason];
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

  private snap(): void {
    if (this.finished) return;
    this.finished = true;
    this.player.setVelocity(0, 0);
    this.player.snapOut();
    this.cameras.main.shake(500, 0.01);
    this.time.delayedCall(1400, () => {
      this.scene.stop('Hud');
      this.scene.pause();
      this.scene.launch('Snap', { levelKey: this.scene.key, startCool: this.startCool, attempt: this.attempt });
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
