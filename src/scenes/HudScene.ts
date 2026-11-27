import Phaser from 'phaser';
import { VIEW, COOL } from '../config/tuning';
import { CSS, FONT, PALETTE } from '../config/palette';
import type { BaseLevel } from './BaseLevel';

interface TouchButton {
  key: 'left' | 'right' | 'jump' | 'action';
  zone: Phaser.Geom.Circle;
  gfx: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  radius: number;
}

/**
 * Drawn at full canvas resolution over the zoomed world: Cool bar, clock, ingredients, touch buttons.
 * Touch is polled every frame across all pointers, so sliding a thumb between buttons and
 * holding jump + action together both work.
 */
export class HudScene extends Phaser.Scene {
  private level!: BaseLevel;
  private bar!: Phaser.GameObjects.Graphics;
  private coolText!: Phaser.GameObjects.Text;
  private clock!: Phaser.GameObjects.Text;
  private ingText!: Phaser.GameObjects.Text;
  private buttons: TouchButton[] = [];
  private shownCool = COOL.start;

  constructor() {
    super('Hud');
  }

  init(data: { level: BaseLevel }): void {
    this.level = data.level;
    this.buttons = [];
  }

  create(): void {
    this.shownCool = this.level.cool.value;
    const text = (x: number, y: number, s: string, size = 16, color: string = CSS.ink) =>
      this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: 'bold', color, resolution: 2 });

    // Cool bar
    this.add.rectangle(12, 12, 236, 40, 0xf2f0ea, 0.9).setOrigin(0).setStrokeStyle(2, PALETTE.ink);
    text(20, 16, 'COOL', 14);
    this.coolText = text(234, 16, '', 14).setOrigin(1, 0);
    this.bar = this.add.graphics();

    // clock + ingredients
    this.add.rectangle(VIEW.width - 12, 12, 150, 40, 0xf2f0ea, 0.9).setOrigin(1, 0).setStrokeStyle(2, PALETTE.ink);
    this.clock = text(VIEW.width - 20, 16, '0:00', 16).setOrigin(1, 0);
    this.ingText = text(VIEW.width - 20, 34, '', 11, CSS.blue).setOrigin(1, 0);

    // level banner
    const banner = text(VIEW.width / 2, 80, this.level.levelName.toUpperCase(), 28, CSS.coral)
      .setOrigin(0.5)
      .setStroke(CSS.ink, 6);
    this.tweens.add({ targets: banner, alpha: 0, delay: 1600, duration: 500, onComplete: () => banner.destroy() });

    if (this.sys.game.device.input.touch) this.makeTouchControls();
    else {
      const hint = text(VIEW.width / 2, VIEW.height - 22, '←/→ move · Space jump · X: tap excuse me, hold yell, long hold shove', 12, CSS.ink)
        .setOrigin(0.5)
        .setBackgroundColor('#F2F0EAcc')
        .setPadding(6, 3, 6, 3);
      this.tweens.add({ targets: hint, alpha: 0, delay: 7000, duration: 800 });
    }
  }

  private makeTouchControls(): void {
    this.input.addPointer(3);
    const H = VIEW.height;
    const W = VIEW.width;
    this.addButton('left', 70, H - 70, 46, '◀');
    this.addButton('right', 180, H - 70, 46, '▶');
    this.addButton('jump', W - 74, H - 84, 56, 'JUMP');
    this.addButton('action', W - 196, H - 58, 44, 'EXCUSE\nME');
    const hint = this.add
      .text(W - 196, H - 116, 'tap · hold to yell · long hold to shove', { fontFamily: FONT, fontSize: '10px', color: CSS.ink, resolution: 2 })
      .setOrigin(0.5)
      .setBackgroundColor('#F2F0EAcc');
    this.tweens.add({ targets: hint, alpha: 0, delay: 6000, duration: 800 });
  }

  private addButton(key: TouchButton['key'], x: number, y: number, r: number, label: string): void {
    const gfx = this.add.graphics();
    const t = this.add
      .text(x, y, label, { fontFamily: FONT, fontSize: key === 'action' ? '12px' : '16px', fontStyle: 'bold', color: CSS.paper, align: 'center', resolution: 2 })
      .setOrigin(0.5);
    // hit zone is a bit bigger than the drawn button, thumbs are imprecise
    this.buttons.push({ key, zone: new Phaser.Geom.Circle(x, y, r + 14), gfx, label: t, radius: r });
  }

  update(): void {
    const level = this.level;
    if (!level || !level.cool) return;

    // --- touch polling ---
    if (this.buttons.length) {
      const pressed = { left: false, right: false, jump: false, action: false };
      for (const p of this.input.manager.pointers) {
        if (!p.isDown) continue;
        for (const b of this.buttons) if (b.zone.contains(p.x, p.y)) pressed[b.key] = true;
      }
      level.input_.touch = pressed;
      for (const b of this.buttons) {
        const down = pressed[b.key];
        const color = b.key === 'jump' ? PALETTE.coral : b.key === 'action' ? PALETTE.blue : PALETTE.ink;
        b.gfx.clear();
        b.gfx.fillStyle(color, down ? 0.95 : 0.55).fillCircle(b.zone.x, b.zone.y, b.radius);
        b.gfx.lineStyle(3, PALETTE.paper, down ? 1 : 0.6).strokeCircle(b.zone.x, b.zone.y, b.radius);
      }
    }

    // --- Cool bar (eases toward the real value so losses are visible) ---
    const target = level.cool.value;
    this.shownCool += (target - this.shownCool) * 0.15;
    const ratio = Phaser.Math.Clamp(this.shownCool / COOL.max, 0, 1);
    const color = target > 60 ? PALETTE.blue : target > 30 ? PALETTE.warn : PALETTE.coral;
    this.bar.clear();
    this.bar.fillStyle(PALETTE.ink, 0.15).fillRect(20, 36, 214, 10);
    this.bar.fillStyle(color).fillRect(20, 36, 214 * ratio, 10);
    this.bar.lineStyle(1, PALETTE.ink).strokeRect(20, 36, 214, 10);
    this.coolText.setText(`${Math.round(target)}`).setColor(target <= 30 ? CSS.coral : CSS.ink);

    // --- clock + ingredients ---
    const s = Math.floor(level.elapsedMs / 1000);
    this.clock.setText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    this.ingText.setText(`ingredients ${level.ingredients}/${level.totalIngredients}`);
  }
}
