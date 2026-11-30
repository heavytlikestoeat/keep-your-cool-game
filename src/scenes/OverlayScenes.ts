import Phaser from 'phaser';
import { centerPlayArea } from '../systems/PlayArea';
import { VIEW } from '../config/tuning';
import { CSS, FONT, PALETTE } from '../config/palette';
import { button, label } from './MenuScenes';
import type { BaseLevel } from './BaseLevel';

/** how long a tutorial card stays up before a button can close it */
const TUTORIAL_LOCK_MS = 1500;
const W = VIEW.width;
const H = VIEW.height;

/** Pause: the level is frozen underneath. Esc or P resumes. */
export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(data: { level: BaseLevel }): void {
    centerPlayArea(this);
    const level = data.level;
    this.add.rectangle(W / 2, H / 2, W, H, PALETTE.ink, 0.72);
    label(this, W / 2, 96, 'PAUSED', 44, CSS.paper).setStroke(CSS.ink, 8);
    label(this, W / 2, 140, 'Deep breath. The aisles will wait.', 16, CSS.paper, 'italic');
    const resume = () => {
      this.scene.stop();
      level.resumeFromPause();
    };
    button(this, W / 2, 210, 'Resume', resume);
    button(this, W / 2, 272, 'Back to last checkpoint', () => {
      this.scene.stop();
      level.restartFromCheckpoint();
    }, PALETTE.blue);
    button(this, W / 2, 334, 'Title', () => {
      this.scene.stop();
      level.quitToTitle();
    }, PALETTE.blue);
    this.input.keyboard?.on('keydown-ESC', resume);
    this.input.keyboard?.on('keydown-P', resume);
  }
}

export interface TutorialCard {
  title: string;
  /** one line per tip: [what you press, what it does] */
  tips: [string, string][];
}

/** A tutorial card that stops the action until you've read it. Space, C or a tap closes it. */
export class TutorialScene extends Phaser.Scene {
  constructor() {
    super('Tutorial');
  }

  create(data: { level: BaseLevel; card: TutorialCard }): void {
    centerPlayArea(this);
    const { level, card } = data;
    const touch = this.sys.game.device.input.touch;
    this.add.rectangle(W / 2, H / 2, W, H, PALETTE.ink, 0.45);
    const h = 120 + card.tips.length * 54;
    const panel = this.add.container(W / 2, H / 2);
    panel.add(this.add.rectangle(0, 0, 560, h, PALETTE.paper).setStrokeStyle(4, PALETTE.ink));
    panel.add(this.add.rectangle(0, -h / 2 + 26, 560, 52, PALETTE.coral).setStrokeStyle(4, PALETTE.ink));
    panel.add(label(this, 0, -h / 2 + 26, card.title, 22, CSS.paper));
    card.tips.forEach(([key, what], i) => {
      const y = -h / 2 + 84 + i * 54;
      const k = touch ? key.replace(/\bC\b/g, 'EXCUSE ME').replace(/\bX\b/g, 'BAG').replace('↑ / Space', 'JUMP').replace('↓', '▼') : key;
      panel.add(this.add.rectangle(-170, y, 180, 40, PALETTE.blue).setStrokeStyle(2, PALETTE.ink));
      panel.add(label(this, -170, y, k, 15, CSS.paper));
      panel.add(
        this.add
          .text(-62, y, what, { fontFamily: FONT, fontSize: '15px', color: CSS.ink, wordWrap: { width: 320 }, resolution: 2 })
          .setOrigin(0, 0.5),
      );
    });
    const hint = label(this, 0, h / 2 - 22, touch ? 'tap to keep going' : 'press any button to keep going', 13, CSS.coral, 'italic').setAlpha(0);
    panel.add(hint);
    panel.setScale(0.85).setAlpha(0);
    this.tweens.add({ targets: panel, scale: 1, alpha: 1, duration: 180, ease: 'Back.easeOut' });

    // a few seconds before it can be closed, so nobody mashes past it by accident; then any button
    this.time.delayedCall(TUTORIAL_LOCK_MS, () => {
      this.tweens.add({ targets: hint, alpha: 1, duration: 250 });
      let closed = false;
      const close = () => {
        if (closed) return;
        closed = true;
        this.scene.stop();
        level.resumeFromPause();
      };
      this.input.keyboard?.once('keydown', close);
      this.input.once('pointerdown', close);
    });
  }
}
