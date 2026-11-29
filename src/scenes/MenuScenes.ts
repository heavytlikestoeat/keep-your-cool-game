import Phaser from 'phaser';
import { VIEW } from '../config/tuning';
import { CSS, FONT, PALETTE } from '../config/palette';
import type { LevelResult } from './BaseLevel';

const W = VIEW.width;
const H = VIEW.height;

function label(scene: Phaser.Scene, x: number, y: number, s: string, size: number, color: string = CSS.ink, style = 'bold') {
  return scene.add
    .text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: style, color, align: 'center', resolution: 2 })
    .setOrigin(0.5);
}

function button(scene: Phaser.Scene, x: number, y: number, text: string, onClick: () => void, fill: number = PALETTE.coral) {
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
    this.cameras.main.setBackgroundColor(PALETTE.blue);
    label(this, W / 2, 96, 'KEEP YOUR COOL', 56, CSS.coral).setStroke(CSS.ink, 10);
    label(this, W / 2, 150, 'a Heavy T Likes to Eat game', 18, CSS.paper, 'italic');
    label(this, W / 2, 196, 'Get ready for the holidays without losing it.', 18, CSS.paper, 'normal');
    this.add.sprite(W / 2, 264, 'heavyt').setScale(1.6).play('heavyt-idle');
    button(this, W / 2, 340, 'Level 1: Bulk Run', () => this.start());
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
  'Deep breath. Diet starts Monday. So does patience.',
];

export class SnapScene extends Phaser.Scene {
  constructor() {
    super('Snap');
  }

  create(data: { levelKey: string; startCool: number; attempt: number }): void {
    this.add.rectangle(W / 2, H / 2, W, H, PALETTE.ink, 0.82);
    label(this, W / 2, 130, 'YOU SNAPPED.', 52, CSS.coral);
    label(this, W / 2, 190, Phaser.Utils.Array.GetRandom(SNAP_LINES), 18, CSS.paper, 'italic');
    const retry = () => {
      this.scene.stop();
      this.scene.stop(data.levelKey);
      this.scene.start(data.levelKey, { startCool: data.startCool, attempt: data.attempt + 1 });
    };
    button(this, W / 2, 280, 'Try again', retry);
    button(this, W / 2, 344, 'Title', () => {
      this.scene.stop(data.levelKey);
      this.scene.start('Title');
    }, PALETTE.blue);
    this.input.keyboard?.once('keydown-SPACE', retry);
  }
}

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super('Results');
  }

  create(r: LevelResult): void {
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
