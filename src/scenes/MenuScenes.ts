import Phaser from 'phaser';
import { centerPlayArea } from '../systems/PlayArea';
import type { Checkpoint } from './BaseLevel';
import { VIEW } from '../config/tuning';
import { CSS, FONT, PALETTE } from '../config/palette';
import type { LevelResult } from './BaseLevel';

const W = VIEW.width;
const H = VIEW.height;

export function label(scene: Phaser.Scene, x: number, y: number, s: string, size: number, color: string = CSS.ink, style = 'bold') {
  return scene.add
    .text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: style, color, align: 'center', resolution: 2 })
    .setOrigin(0.5);
}

export function button(scene: Phaser.Scene, x: number, y: number, text: string, onClick: () => void, fill: number = PALETTE.coral) {
  const w = Math.max(180, text.length * 13 + 40);
  const bg = scene.add.rectangle(x, y, w, 48, fill).setStrokeStyle(3, PALETTE.ink).setInteractive({ useHandCursor: true });
  label(scene, x, y, text, 18, CSS.paper);
  bg.on('pointerdown', onClick);
  return bg;
}

function tryFullscreen(scene: Phaser.Scene): void {
  if (!scene.sys.game.device.input.touch) return;
  try {
    if (!scene.scale.isFullscreen) scene.scale.startFullscreen();
  } catch {
    /* iPhone Safari has no fullscreen API; that's fine */
  }
}

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    centerPlayArea(this);
    this.cameras.main.setBackgroundColor(PALETTE.blue);
    label(this, W / 2, 96, 'KEEP YOUR COOL', 56, CSS.coral).setStroke(CSS.ink, 10);
    label(this, W / 2, 150, 'a Heavy T Likes to Eat game', 18, CSS.paper, 'italic');
    label(this, W / 2, 196, 'Get ready for the holidays without losing it.', 18, CSS.paper, 'normal');
    this.add.sprite(W / 2, 264, 'heavyt').setScale(1.6).play('heavyt-idle');
    button(this, W / 2 - 120, 340, 'Level 1: Grocery Shopping', () => this.start());
    button(this, W / 2 + 170, 340, 'Jump to…', () => this.scene.start('Jump'), PALETTE.blue);
    label(this, W / 2, 400, 'greybox build · Heavy T sprite v2 · tuning in progress', 12, '#C9D1E8', 'normal');
    this.input.keyboard?.once('keydown-SPACE', () => this.start());
    this.input.keyboard?.once('keydown-ENTER', () => this.start());
  }

  private start(): void {
    tryFullscreen(this);
    this.scene.start('Level1', { attempt: 1 });
  }
}

const SNAP_LINES = [
  'Heavy T has left the warehouse.',
  'That was not a "use your words" moment.',
  'Somebody is filming. It isn\'t her.',
  'Costmore would like a word.',
  'The hot dog was still $1.50. You did this.',
  'Deep breath. Diet starts Monday. So does patience.',
];

export class SnapScene extends Phaser.Scene {
  constructor() {
    super('Snap');
  }

  create(data: { levelKey: string; startCool: number; attempt: number; checkpoint?: Checkpoint }): void {
    centerPlayArea(this);
    this.cameras.main.setBackgroundColor(0x2a2a2e);

    // overhead cutaway: Heavy T sprawled on the Costmore floor
    const world = this.add.container(W / 2, H / 2);
    const floor = this.add.graphics();
    const tile = 48;
    for (let y = -10; y < 10; y++) {
      for (let x = -14; x < 14; x++) {
        floor.fillStyle((x + y) % 2 === 0 ? 0xe9e5da : 0xdcd7c9).fillRect(x * tile, y * tile, tile, tile);
      }
    }
    floor.lineStyle(2, 0xc9c3b3, 1);
    for (let y = -10; y <= 10; y++) floor.lineBetween(-14 * tile, y * tile, 14 * tile, y * tile);
    for (let x = -14; x <= 14; x++) floor.lineBetween(x * tile, -10 * tile, x * tile, 10 * tile);
    world.add(floor);
    if (this.textures.exists('heavyt-overhead')) {
      world.add(this.add.image(0, 0, 'heavyt-overhead').setScale(3));
    } else {
      world.add(this.add.sprite(0, 0, 'heavyt').setScale(3).setAngle(-90));
    }

    // start tight, then pull way back while slowly rotating
    world.setScale(2.4).setRotation(0.15);
    this.tweens.add({ targets: world, scale: 0.9, rotation: -0.55, duration: 3200, ease: 'Cubic.easeOut' });

    // red screen + title
    const red = this.add.rectangle(W / 2, H / 2, W, H, 0xd7263d, 0);
    this.tweens.add({ targets: red, fillAlpha: 0.55, delay: 700, duration: 900 });
    const title = label(this, W / 2, 118, 'YOU LOST YOUR COOL.', 54, CSS.paper).setStroke(CSS.ink, 10).setScale(0.2).setAlpha(0);
    this.tweens.add({ targets: title, scale: 1, alpha: 1, delay: 900, duration: 380, ease: 'Back.easeOut' });
    const sub = label(this, W / 2, 178, Phaser.Utils.Array.GetRandom(SNAP_LINES), 18, CSS.paper, 'italic').setAlpha(0);
    this.tweens.add({ targets: sub, alpha: 1, delay: 1400, duration: 400 });

    const retry = () => {
      this.scene.stop();
      this.scene.stop(data.levelKey);
      // back to the last checkpoint (or the start of the level if you hadn't reached one)
      this.scene.start(data.levelKey, { startCool: data.startCool, attempt: data.attempt + 1, checkpoint: data.checkpoint });
    };
    this.time.delayedCall(1900, () => {
      button(this, W / 2, 290, 'Try again', retry);
      button(this, W / 2, 354, 'Title', () => {
        this.scene.stop(data.levelKey);
        this.scene.start('Title');
      }, PALETTE.blue);
      this.input.keyboard?.once('keydown-SPACE', retry);
    });
  }
}

/** Playtesting: start Level 1 at any section (the checkpoint signs). */
const JUMPS: { name: string; x: number; chaseSkip?: number }[] = [
  // (keep these in step with Level1Scene: the store and Costmore move when sections get room)
  { name: 'Stole Paycheck lot', x: 40 },
  { name: 'Stole Paycheck store', x: 962 },
  { name: 'Butcher counter', x: 4972 }, // its checkpoint (4980)
  { name: 'Sunglasses Lady', x: 7382 }, // the self-checkout checkpoint (7390)
  { name: 'Costmore lot', x: 7884 }, // in the exit doors, so the near miss plays as you walk out
  { name: 'Costmore foyer', x: 12140 },
  { name: 'Costmore store', x: 12834 }, // C + 42
  { name: 'TV department', x: 13200 }, // C + 408
  { name: 'Freezers + trains', x: 17794 }, // C + 3702 + TV.extra
  { name: 'Chicken chase', x: 20904 }, // C + 6812 + TV.extra
  { name: 'Chase: last stretch', x: 20904, chaseSkip: 0.72 },
];

export class JumpScene extends Phaser.Scene {
  constructor() {
    super('Jump');
  }

  create(): void {
    centerPlayArea(this);
    this.cameras.main.setBackgroundColor(PALETTE.blue);
    label(this, W / 2, 44, 'JUMP TO', 30, CSS.coral).setStroke(CSS.ink, 6);
    JUMPS.forEach((j, i) => {
      const col = i < 5 ? 0 : 1;
      const row = i < 5 ? i : i - 5;
      button(this, W / 2 + (col ? 165 : -165), 104 + row * 60, j.name, () => {
        tryFullscreen(this);
        this.scene.start('Level1', { attempt: 1, startX: j.x, chaseSkip: j.chaseSkip });
      }, j.chaseSkip ? PALETTE.blue : PALETTE.coral);
    });
    button(this, W / 2 + 165, 104 + 4 * 60, '← Back', () => this.scene.start('Title'), PALETTE.blue);
  }
}

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super('Results');
  }

  create(r: LevelResult): void {
    centerPlayArea(this);
    this.add.rectangle(W / 2, H / 2, W, H, PALETTE.paper, 0.94);
    label(this, W / 2, 46, r.levelName.toUpperCase(), 18, CSS.blue);
    label(this, W / 2, 98, r.tier, 54, r.tier === 'Heavy Hitter' ? CSS.coral : CSS.ink).setStroke(CSS.paper, 4);
    const m = Math.floor(r.seconds / 60);
    const s = String(Math.floor(r.seconds % 60)).padStart(2, '0');
    const lines = [
      `Time ${m}:${s}  →  time bonus ${r.timeBonus}`,
      `Kept my cool: ${Math.round(r.cool)}%  →  ×${(r.cool / 100).toFixed(2)}`,
      `Ingredients ${r.ingredients}/${r.totalIngredients}  →  +${r.collectibles}`,
      r.noSnapBonus ? `Didn't snap  →  +${r.noSnapBonus}` : 'Snapped earlier  →  no bonus',
    ];
    label(this, W / 2, 190, lines.join('\n'), 17, CSS.ink, 'normal').setLineSpacing(6);
    label(this, W / 2, 268, `SCORE ${r.score}${r.isNewBest ? '  ·  new best!' : `  ·  best ${r.best}`}`, 22, CSS.ink);

    const share = `Keep Your Cool · ${r.levelName}\n${r.tier} · kept my cool ${Math.round(r.cool)}% · ${m}:${s}\nheavytlikestoeat.com`;
    button(this, W / 2 - 120, 340, 'Play again', () => {
      this.scene.stop(r.levelKey);
      this.scene.start(r.levelKey, { attempt: 1 });
    });
    const shareBtn = button(this, W / 2 + 120, 340, 'Copy result', () => {
      navigator.clipboard?.writeText(share).then(
        () => label(this, shareBtn.x, 380, 'copied', 14, CSS.blue),
        () => undefined,
      );
    }, PALETTE.blue);
    label(this, W / 2, 410, 'Level 2: Gift Run (Magnificent Mile) is coming.', 13, CSS.blue, 'italic');
    this.input.keyboard?.once('keydown-SPACE', () => {
      this.scene.stop(r.levelKey);
      this.scene.start(r.levelKey, { attempt: 1 });
    });
  }
}
