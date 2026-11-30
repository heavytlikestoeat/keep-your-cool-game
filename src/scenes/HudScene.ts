import Phaser from 'phaser';
import { centerPlayArea, playOffset } from '../systems/PlayArea';
import { VIEW, COOL, MOOD, BAG, TUG } from '../config/tuning';
import { CSS, FONT, PALETTE } from '../config/palette';
import type { BaseLevel } from './BaseLevel';

interface TouchButton {
  key: 'left' | 'right' | 'jump' | 'down' | 'action' | 'bag';
  /** where a touch counts (bigger than the drawn button; on phones the d-pad zones fill the band) */
  zone: { contains(x: number, y: number): boolean };
  /** the drawn button */
  cx: number;
  cy: number;
  gfx: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  radius: number;
  /** a toggle (crouch on phones): each tap flips it */
  toggle?: boolean;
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
    // Phaser reuses this scene object on a restart, so anything left from the last run (the boss
    // meter, timers) points at destroyed objects. Start clean every time.
    this.boss = undefined;
    this.chaseEndsAt = 0;
    this.respectEndsAt = 0;
    this.flashUntil = 0;
    this.crouchOn = false;
  }

  create(): void {
    // the snap hides the HUD; a retry brings it back
    this.scene.setVisible(true);
    this.shownCool = this.level.cool.value;
    this.bossGfx = this.add.graphics();
    this.bossText = this.add
      .text(VIEW.width / 2, VIEW.height - 64, '', { fontFamily: FONT, fontSize: '15px', fontStyle: 'bold', color: CSS.ink, resolution: 2 })
      .setOrigin(0.5)
      .setVisible(false);
    const text = (x: number, y: number, s: string, size = 16, color: string = CSS.ink) =>
      this.add.text(x, y, s, { fontFamily: FONT, fontSize: `${size}px`, fontStyle: 'bold', color, resolution: 2 });

    // Cool bar
    this.add.rectangle(12, 12, 236, 40, 0xf2f0ea, 0.9).setOrigin(0).setStrokeStyle(2, PALETTE.ink);
    text(20, 16, 'COOL', 14);
    this.coolText = text(234, 16, '', 14).setOrigin(1, 0);
    this.bar = this.add.graphics();

    // clock + ingredients
    this.add.rectangle(VIEW.width - 12, 12, 150, 40, 0xf2f0ea, 0.9).setOrigin(1, 0).setStrokeStyle(2, PALETTE.ink);
    // pause button, left of the clock
    const pauseBtn = this.add.rectangle(VIEW.width - 196, 32, 40, 40, 0xf2f0ea, 0.9).setStrokeStyle(2, PALETTE.ink).setInteractive({ useHandCursor: true });
    this.add.rectangle(VIEW.width - 202, 32, 5, 18, PALETTE.ink);
    this.add.rectangle(VIEW.width - 190, 32, 5, 18, PALETTE.ink);
    pauseBtn.on('pointerdown', () => this.level.pauseGame());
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
      const msg = { lost: 'Lost them.', caught: 'Caught. Ugh.', escaped: 'Broke free. Bag secured.', timeout: 'They gave up.', outside: "They don't do parking lots.", offduty: 'Not their department.' }[r] ?? 'They gave up.';
      this.flashStatus(msg, r === 'caught' ? CSS.coral : CSS.blue);
    };
    const onRespect = (ms: number) => (this.respectEndsAt = this.time.now + ms);
    ev.on('chase-start', onChase);
    ev.on('chase-end', onChaseEnd);
    ev.on('respect', onRespect);
    const onTurn = () => this.cornerTurn();
    ev.on('corner-turn', onTurn);
    const onRound = (title: string) => this.flashStatus(`${title}: catch what gets thrown!`, CSS.coral);
    ev.on('round-start', onRound);
    const onCast = (name: string, line: string) => this.castCard(name, line);
    ev.on('cast-intro', onCast);
    const onBossStart = (msg: string) => {
      this.boss = { items: 0, total: 1, viral: 0, locked: false };
      this.flashStatus(msg, CSS.coral);
    };
    const onBossUpdate = (b: { items: number; total: number; viral: number; locked: boolean }) => (this.boss = b);
    const onBossEnd = (msg: string) => {
      this.boss = undefined;
      this.bossGfx.clear();
      this.bossText.setVisible(false);
      this.flashStatus(msg, CSS.blue);
    };
    ev.on('boss-start', onBossStart);
    ev.on('boss-update', onBossUpdate);
    ev.on('boss-end', onBossEnd);
    // a plain screen-top banner (the chicken chase uses it until it gets a real cutscene)
    const onBanner = (msg: string, blue?: boolean) => this.flashStatus(msg, blue ? CSS.blue : CSS.coral);
    ev.on('banner', onBanner);
    this.events.once('shutdown', () => {
      ev.off('banner', onBanner);
      ev.off('corner-turn', onTurn);
      ev.off('round-start', onRound);
      ev.off('cast-intro', onCast);
      ev.off('boss-start', onBossStart);
      ev.off('boss-update', onBossUpdate);
      ev.off('boss-end', onBossEnd);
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

    centerPlayArea(this, () => {
      if (touch) this.makeTouchControls();
    });
    if (!touch) {
      const hint = text(VIEW.width / 2, VIEW.height - 22, '←/→ move · ↑/Space jump · ↓ duckwalk · C: tap excuse me, hold yell · X: swing the bag', 12, CSS.ink)
        .setOrigin(0.5)
        .setBackgroundColor('#F2F0EAcc')
        .setPadding(6, 3, 6, 3);
      this.tweens.add({ targets: hint, alpha: 0, delay: 7000, duration: 800 });
    }
  }

  /**
   * Turning the corner at an end cap: the old view swings away like a card flipping toward the left,
   * a beat of shadow, then the new aisle. Gameplay keeps running underneath.
   */
  private cornerTurn(): void {
    const W = VIEW.width;
    const H = VIEW.height;
    this.game.renderer.snapshot((img) => {
      if (!(img instanceof HTMLImageElement) || !this.scene.isActive()) return;
      const key = 'corner-snap';
      if (this.textures.exists(key)) this.textures.remove(key);
      this.textures.addImage(key, img);
      const shade = this.add.rectangle(0, 0, W, H, PALETTE.ink, 0.65).setOrigin(0).setDepth(-3);
      const card = this.add.image(0, 0, key).setOrigin(0, 0).setDisplaySize(W, H).setDepth(-2);
      this.tweens.add({ targets: card, scaleX: 0, duration: 280, ease: 'Cubic.easeIn', onComplete: () => card.destroy() });
      this.tweens.add({ targets: shade, alpha: 0, delay: 220, duration: 300, onComplete: () => shade.destroy() });
    });
  }

  /** A character's name card slides in from the left, Mega Man style, then slides out. */
  private castCard(name: string, line: string): void {
    const W = VIEW.width;
    const c = this.add.container(-320, 150).setDepth(90);
    c.add(this.add.rectangle(0, 0, 360, 74, PALETTE.ink, 0.92).setOrigin(0, 0.5).setStrokeStyle(3, PALETTE.coral));
    c.add(this.add.text(18, -12, name.toUpperCase(), { fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color: CSS.coral, resolution: 2 }).setOrigin(0, 0.5));
    c.add(this.add.text(18, 18, line, { fontFamily: FONT, fontSize: '14px', fontStyle: 'italic', color: CSS.paper, resolution: 2 }).setOrigin(0, 0.5));
    this.tweens.chain({
      targets: c,
      tweens: [
        { x: 24, duration: 320, ease: 'Back.easeOut' },
        { x: 24, duration: 2200 },
        { x: -W, duration: 300, ease: 'Cubic.easeIn' },
      ],
      onComplete: () => c.destroy(),
    });
  }

  private boss?: { items: number; total: number; viral: number; locked: boolean };
  private bossGfx!: Phaser.GameObjects.Graphics;
  private bossText!: Phaser.GameObjects.Text;

  /** Self-checkout: items scanned, and the Viral meter. */
  private drawBoss(): void {
    const b = this.boss;
    const g = this.bossGfx;
    g.clear();
    if (!b) return;
    const W = 300;
    const x = VIEW.width / 2 - W / 2;
    this.bossText.setVisible(true).setText(b.locked ? 'UNEXPECTED ITEM · wait for the attendant' : `GOING VIRAL  ·  ${b.items}/${b.total} scanned`);
    this.bossText.setColor(b.locked ? CSS.coral : CSS.ink);
    const y = VIEW.height - 50;
    g.fillStyle(PALETTE.ink, 0.6).fillRect(x - 3, y - 3, W + 6, 16);
    g.fillStyle(0xd7263d).fillRect(x, y, W * b.viral, 10);
    // one segment per item, like a boss health bar
    g.lineStyle(1, PALETTE.paper, 0.8);
    for (let i = 1; i < b.total; i++) g.lineBetween(x + (W * i) / b.total, y, x + (W * i) / b.total, y + 10);
    g.lineStyle(2, PALETTE.paper).strokeRect(x, y, W, 10);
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
    // backup clock: a thin coral line that runs out (the chicken chase has the crowd instead)
    if (tug.noBackup) return;
    const left = this.level.tugMsLeft / TUG.backupAtMs;
    g.fillStyle(PALETTE.coral).fillRect(x, y + 20, w * left, 4);
  }

  private makeTouchControls(): void {
    // (re)built on every resize: clear the old ones first
    for (const b of this.buttons) {
      b.gfx.destroy();
      b.label.destroy();
    }
    this.buttons = [];
    this.touchHint?.destroy();
    this.input.addPointer(3);
    const H = VIEW.height;
    const W = VIEW.width;
    const band = playOffset(this).x;
    // The same layout everywhere: ◀ ▶ on the left, a SNES-style diamond on the right. On a wide
    // phone they sit in the bands beside the play area; otherwise over its bottom corners.
    const inBands = band >= 150;
    const leftW = inBands ? band : 260; // width of the left touch area
    const L0 = inBands ? -band : 0;
    const r = inBands ? Math.min(52, band * 0.21) : 44;
    const top = H * 0.3;
    // the whole lower area is split down the middle, so a sliding thumb never hits a dead spot
    this.addButton('left', L0 + leftW * 0.27, H - 100, r, '◀', new Phaser.Geom.Rectangle(L0 - 40, top, leftW / 2 + 40, H - top + 40));
    this.addButton('right', L0 + leftW * 0.73, H - 100, r, '▶', new Phaser.Geom.Rectangle(L0 + leftW / 2, top, leftW / 2, H - top + 40));
    // bottom jump, right crouch (a toggle), left excuse me, top bag
    const R = inBands ? W + band / 2 : W - 120;
    const d = inBands ? Math.min(band * 0.3, 64) : 62;
    const br = inBands ? Math.min(d * 0.62, 40) : 38;
    const cy = H - 130;
    this.addButton('jump', R, cy + d, br * 1.1, 'JUMP');
    this.addButton('down', R + d, cy, br, 'CROUCH', undefined, true);
    this.listenForToggle();
    this.addButton('action', R - d, cy, br, 'EXCUSE\nME');
    this.addButton('bag', R, cy - d, br, 'BAG');
    const hintX = R;
    const hintY = cy - d - br - 18;
    const hint = this.add
      .text(hintX, hintY, 'tap excuse me · hold to yell', { fontFamily: FONT, fontSize: '10px', color: CSS.ink, resolution: 2 })
      .setOrigin(0.5)
      .setBackgroundColor('#F2F0EAcc');
    this.touchHint = hint;
    this.tweens.add({ targets: hint, alpha: 0, delay: 6000, duration: 800 });
  }

  private touchHint?: Phaser.GameObjects.Text;

  private addButton(key: TouchButton['key'], x: number, y: number, r: number, label: string, zone?: TouchButton['zone'], toggle = false): void {
    const gfx = this.add.graphics();
    const small = key === 'action' || key === 'bag' || label === 'CROUCH';
    const t = this.add
      .text(x, y, label, { fontFamily: FONT, fontSize: small ? '11px' : '16px', fontStyle: 'bold', color: CSS.paper, align: 'center', resolution: 2 })
      .setOrigin(0.5);
    // hit zone is a bit bigger than the drawn button, thumbs are imprecise
    this.buttons.push({ key, zone: zone ?? new Phaser.Geom.Circle(x, y, r + 14), cx: x, cy: y, gfx, label: t, radius: r, toggle });
  }

  /** crouch toggle state (phones) */
  private crouchOn = false;
  private toggleListening = false;

  /** Crouch is a toggle on phones: flip it the moment a finger lands on it. */
  private listenForToggle(): void {
    if (this.toggleListening) return;
    this.toggleListening = true;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      const cam = this.cameras.main;
      const b = this.buttons.find((x) => x.toggle && x.zone.contains(p.x + cam.scrollX, p.y + cam.scrollY));
      if (b) this.crouchOn = !this.crouchOn;
    });
    this.events.once('shutdown', () => (this.toggleListening = false));
  }

  update(): void {
    const level = this.level;
    if (!level || !level.cool) return;

    // --- touch polling ---
    if (this.buttons.length) {
      const pressed = { left: false, right: false, jump: false, down: false, action: false, bag: false };
      for (const p of this.input.manager.pointers) {
        if (!p.isDown) continue;
        // pointer → HUD coordinates (the HUD camera is shifted to center the play area)
        const cam = this.cameras.main;
        for (const b of this.buttons) if (b.zone.contains(p.x + cam.scrollX, p.y + cam.scrollY)) pressed[b.key] = true;
      }
      // crouch on phones is a toggle: tap to duckwalk, tap again to stand
      // (flipped on pointerdown, so even the quickest tap counts)
      if (this.buttons.some((b) => b.toggle)) pressed.down = this.crouchOn;
      level.input_.touch = pressed;
      for (const b of this.buttons) {
        const down = pressed[b.key];
        const color = b.key === 'jump' ? PALETTE.coral : b.key === 'action' ? PALETTE.blue : b.key === 'bag' ? 0x8a5a3c : b.toggle ? 0x2f7d4a : PALETTE.ink;
        b.gfx.clear();
        b.gfx.fillStyle(color, down ? 0.95 : 0.55).fillCircle(b.cx, b.cy, b.radius);
        b.gfx.lineStyle(3, PALETTE.paper, down ? 1 : 0.6).strokeCircle(b.cx, b.cy, b.radius);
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
    this.drawBoss();

    // --- status: chase / hiding / respect ---
    const now = this.time.now;
    if (now < this.flashUntil) {
      // showing a one-off message
    } else if (level.tug) {
      this.status.setText(this.level.tug?.noBackup ? 'They grabbed the chicken!' : 'They grabbed the Ducci!').setBackgroundColor(CSS.coral).setVisible(true);
    } else if (this.chaseEndsAt > now && level.staff && !level.staff.done) {
      const staff = level.staff;
      if (staff && level.playerHidden()) {
        const left = Math.max(0, (BAG.staffHideMs - staff.hiddenMs) / 1000);
        this.status.setText(`Hiding... ${left.toFixed(1)}s`).setBackgroundColor(CSS.blue).setVisible(true);
      } else {
        this.status.setText('STAFF IS AFTER YOU · hide up on a shelf').setBackgroundColor(CSS.coral).setVisible(true);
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
