import Phaser from 'phaser';
import { VIEW, COOL, MOOD, BAG, TUG } from '../config/tuning';
import { CSS, FONT, PALETTE } from '../config/palette';
import type { BaseLevel } from './BaseLevel';

interface TouchButton {
  key: 'left' | 'right' | 'jump' | 'down' | 'action' | 'bag';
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
  private glow!: Phaser.GameObjects.Graphics;
  private status!: Phaser.GameObjects.Text;
  private chaseEndsAt = 0;
  private respectEndsAt = 0;
  private mashPrompt!: Phaser.GameObjects.Text;
  private mashBar!: Phaser.GameObjects.Graphics;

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

    // low-Cool glow sits under everything else on the HUD
    this.glow = this.add.graphics().setDepth(-1);
    // status line: staff chase, hiding, respect
    this.status = text(VIEW.width / 2, 70, '', 16, CSS.paper).setOrigin(0.5).setPadding(10, 4, 10, 4).setVisible(false);
    const ev = this.level.events;
    const onChase = () => (this.chaseEndsAt = this.time.now + BAG.staffChaseMs);
    const onChaseEnd = (r: string) => {
      this.chaseEndsAt = 0;
      const msg = { lost: 'Lost them.', caught: 'Caught. Ugh.', escaped: 'Broke free. Bag secured.', timeout: 'They gave up.' }[r] ?? 'They gave up.';
      this.flashStatus(msg, r === 'caught' ? CSS.coral : CSS.blue);
    };
    const onRespect = (ms: number) => (this.respectEndsAt = this.time.now + ms);
    ev.on('chase-start', onChase);
    ev.on('chase-end', onChaseEnd);
    ev.on('respect', onRespect);
    const onTurn = (joke: string) => this.endCapTurn(joke);
    ev.on('aisle-turn', onTurn);
    this.events.once('shutdown', () => {
      ev.off('aisle-turn', onTurn);
      ev.off('chase-start', onChase);
      ev.off('chase-end', onChaseEnd);
      ev.off('respect', onRespect);
    });

    // tug-of-war: mash prompt + how close you are to breaking free
    const touch = this.sys.game.device.input.touch;
    this.mashPrompt = text(VIEW.width / 2, 150, touch ? 'MASH EXCUSE ME!' : 'MASH  C !', 34, CSS.paper)
      .setOrigin(0.5)
      .setStroke(CSS.coral, 8)
      .setVisible(false);
    this.mashBar = this.add.graphics();

    if (touch) this.makeTouchControls();
    else {
      const hint = text(VIEW.width / 2, VIEW.height - 22, '←/→ move · ↑/Space jump · ↓ duckwalk · C: tap excuse me, hold yell · X: swing the bag', 12, CSS.ink)
        .setOrigin(0.5)
        .setBackgroundColor('#F2F0EAcc')
        .setPadding(6, 3, 6, 3);
      this.tweens.add({ targets: hint, alpha: 0, delay: 7000, duration: 800 });
    }
  }

  /**
   * Rounding the end of an aisle: an end-cap display swings in from the right like you're turning
   * the corner (a quick fake-3D squash), holds a beat for the joke, and swings out to the left.
   */
  private endCapTurn(joke: string): void {
    const W = VIEW.width;
    const H = VIEW.height;
    const w = W * 0.84;
    const h = H * 0.8;
    const c = this.add.container(W * 1.4, H / 2).setDepth(100);
    c.add(this.add.rectangle(0, 0, w, h, PALETTE.coral).setStrokeStyle(6, PALETTE.ink));
    c.add(this.add.rectangle(0, -h / 2 + 34, w - 24, 44, PALETTE.paper).setStrokeStyle(3, PALETTE.ink));
    c.add(this.add.text(0, -h / 2 + 34, 'END CAP', { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: CSS.coral, resolution: 2 }).setOrigin(0.5));
    // stacked product on three shelves
    const colors = [0xf2c230, 0x3a4c7e, 0x4caf50, 0xf29330, 0xa78bc9, 0x9fd3f0];
    for (let row = 0; row < 3; row++) {
      const y = -h / 2 + 96 + row * 74;
      c.add(this.add.rectangle(0, y + 30, w - 24, 6, PALETTE.ink));
      for (let i = 0; i < 9; i++) {
        c.add(this.add.rectangle(-w / 2 + 50 + i * ((w - 80) / 8), y + 6, 44, 42, colors[(i + row * 2) % colors.length]).setStrokeStyle(2, PALETTE.ink));
      }
    }
    c.add(
      this.add
        .text(0, h / 2 - 54, joke, { fontFamily: FONT, fontSize: '22px', fontStyle: 'bold', color: CSS.paper, align: 'center', wordWrap: { width: w - 60 }, resolution: 2 })
        .setOrigin(0.5)
        .setStroke(CSS.ink, 6),
    );
    c.setScale(0.12, 0.92);
    this.tweens.chain({
      targets: c,
      tweens: [
        { x: W / 2, scaleX: 1, scaleY: 1, duration: 320, ease: 'Cubic.easeOut' },
        { x: W / 2, duration: 520 },
        { x: -W * 0.4, scaleX: 0.12, scaleY: 0.92, duration: 300, ease: 'Cubic.easeIn' },
      ],
      onComplete: () => c.destroy(),
    });
  }

  private flashUntil = 0;
  private flashStatus(msg: string, bg: string): void {
    this.status.setText(msg).setBackgroundColor(bg).setVisible(true);
    this.flashUntil = this.time.now + 1500;
  }

  /** Red glow around the screen edges: slow pulse when low, fast flashing when nearly gone. */
  private drawGlow(cool: number): void {
    const g = this.glow;
    g.clear();
    if (cool >= MOOD.glowBelow) return;
    const t = this.time.now / 1000;
    const flashing = cool < MOOD.flashBelow;
    const pulse = flashing ? (Math.sin(t * 16) > 0 ? 1 : 0.25) : 0.5 + 0.5 * Math.sin(t * 2.4);
    const strength = flashing ? 0.55 : 0.35 * (1 - cool / MOOD.glowBelow) + 0.15;
    for (let i = 0; i < 10; i++) {
      g.lineStyle(8, 0xd7263d, strength * pulse * (1 - i / 10));
      g.strokeRect(4 + i * 7, 4 + i * 7, VIEW.width - 8 - i * 14, VIEW.height - 8 - i * 14);
    }
  }

  /** The tug-of-war prompt: pulsing MASH text, a bar toward breaking free, and the backup clock. */
  private drawMash(): void {
    const tug = this.level.tug;
    const g = this.mashBar;
    g.clear();
    if (!tug || tug.ending || this.level.finished) {
      this.mashPrompt.setVisible(false);
      return;
    }
    const pulse = 1 + 0.08 * Math.sin(this.time.now / 60);
    this.mashPrompt.setVisible(true).setScale(pulse);
    const w = 260;
    const x = VIEW.width / 2 - w / 2;
    const y = 180;
    g.fillStyle(PALETTE.ink, 0.6).fillRect(x - 3, y - 3, w + 6, 20);
    g.fillStyle(PALETTE.blue).fillRect(x, y, w * this.level.tugProgress, 14);
    g.lineStyle(2, PALETTE.paper).strokeRect(x, y, w, 14);
    // backup clock: a thin coral line that runs out
    const left = this.level.tugMsLeft / TUG.backupAtMs;
    g.fillStyle(PALETTE.coral).fillRect(x, y + 20, w * left, 4);
  }

  private makeTouchControls(): void {
    this.input.addPointer(3);
    const H = VIEW.height;
    const W = VIEW.width;
    this.addButton('left', 55, H - 92, 44, '◀');
    this.addButton('right', 195, H - 92, 44, '▶');
    this.addButton('down', 125, H - 38, 32, '▼');
    this.addButton('jump', W - 74, H - 84, 56, 'JUMP');
    this.addButton('action', W - 196, H - 58, 44, 'EXCUSE\nME');
    this.addButton('bag', W - 178, H - 160, 36, 'BAG');
    const hint = this.add
      .text(W - 196, H - 116, 'tap excuse me · hold to yell', { fontFamily: FONT, fontSize: '10px', color: CSS.ink, resolution: 2 })
      .setOrigin(0.5)
      .setBackgroundColor('#F2F0EAcc');
    this.tweens.add({ targets: hint, alpha: 0, delay: 6000, duration: 800 });
  }

  private addButton(key: TouchButton['key'], x: number, y: number, r: number, label: string): void {
    const gfx = this.add.graphics();
    const t = this.add
      .text(x, y, label, { fontFamily: FONT, fontSize: key === 'action' || key === 'bag' ? '12px' : '16px', fontStyle: 'bold', color: CSS.paper, align: 'center', resolution: 2 })
      .setOrigin(0.5);
    // hit zone is a bit bigger than the drawn button, thumbs are imprecise
    this.buttons.push({ key, zone: new Phaser.Geom.Circle(x, y, r + 14), gfx, label: t, radius: r });
  }

  update(): void {
    const level = this.level;
    if (!level || !level.cool) return;

    // --- touch polling ---
    if (this.buttons.length) {
      const pressed = { left: false, right: false, jump: false, down: false, action: false, bag: false };
      for (const p of this.input.manager.pointers) {
        if (!p.isDown) continue;
        for (const b of this.buttons) if (b.zone.contains(p.x, p.y)) pressed[b.key] = true;
      }
      level.input_.touch = pressed;
      for (const b of this.buttons) {
        const down = pressed[b.key];
        const color = b.key === 'jump' ? PALETTE.coral : b.key === 'action' ? PALETTE.blue : b.key === 'bag' ? 0x8a5a3c : PALETTE.ink;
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

    this.drawGlow(target);
    this.drawMash();

    // --- status: chase / hiding / respect ---
    const now = this.time.now;
    if (now < this.flashUntil) {
      // showing a one-off message
    } else if (level.tug) {
      this.status.setText('They grabbed the Ducci!').setBackgroundColor(CSS.coral).setVisible(true);
    } else if (this.chaseEndsAt > now) {
      const staff = level.staff;
      if (staff && level.playerHidden()) {
        const left = Math.max(0, (BAG.staffHideMs - staff.hiddenMs) / 1000);
        this.status.setText(`Hiding... ${left.toFixed(1)}s`).setBackgroundColor(CSS.blue).setVisible(true);
      } else {
        const left = Math.ceil((this.chaseEndsAt - now) / 1000);
        this.status.setText(`STAFF IS AFTER YOU · get up on a shelf · ${left}s`).setBackgroundColor(CSS.coral).setVisible(true);
      }
    } else if (this.respectEndsAt > now) {
      this.status.setText('Everyone is giving you room.').setBackgroundColor('#6F4A2E').setVisible(true);
    } else {
      this.status.setVisible(false);
    }

    // --- clock + ingredients ---
    const s = Math.floor(level.elapsedMs / 1000);
    this.clock.setText(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    this.ingText.setText(`ingredients ${level.ingredients}/${level.totalIngredients} · ${level.points} pts`);
  }
}
