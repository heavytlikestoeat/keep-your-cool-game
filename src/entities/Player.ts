import Phaser from 'phaser';
import { ACTION, BAG, COOL, PLAYER } from '../config/tuning';
import { PALETTE } from '../config/palette';
import type { InputState } from '../systems/InputState';

export type PlayerAction = 'excuse' | 'yell' | 'bag';

/**
 * Heavy T. Mario-style feel: acceleration, coyote time, jump buffering, variable jump height.
 * Action button: tap = excuse me, hold = yell. Bag button: swing the Ducci tote.
 * Emits 'action' (PlayerAction) for the level to resolve against nearby people.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  facing = 1;
  frozen = false;
  private lastGroundedAt = 0;
  private jumpPressedAt = -Infinity;
  private jumpWasDown = false;
  private jumping = false;
  private wasGrounded = true;
  private actionDownAt: number | null = null;
  private actionFired = false;
  private invulnUntil = 0;
  private charge: Phaser.GameObjects.Graphics;
  private landingUntil = 0;
  private oneShotUntil = 0;
  private snapping = false;
  private bagReadyAt = 0;
  /** Set by the level from the Cool meter: swaps in the frazzled sprite set. */
  frazzled = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'heavyt');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1).setDepth(10);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(PLAYER.width, PLAYER.height).setOffset((48 - PLAYER.width) / 2, 64 - PLAYER.height);
    this.play('heavyt-idle');
    body.setMaxVelocityX(PLAYER.runSpeed).setMaxVelocityY(700);
    body.setDragX(PLAYER.drag);
    body.setGravityY(PLAYER.gravity);
    body.setCollideWorldBounds(true);
    this.charge = scene.add.graphics().setDepth(40);
  }

  get body_(): Phaser.Physics.Arcade.Body {
    return this.body as Phaser.Physics.Arcade.Body;
  }

  get invulnerable(): boolean {
    return this.scene.time.now < this.invulnUntil;
  }

  update(input: InputState, time: number): void {
    const body = this.body_;
    if (this.frozen) {
      body.setAccelerationX(0);
      this.charge.clear();
      if (!this.snapping && this.anims.currentAnim?.key !== 'heavyt-idle') this.play('heavyt-idle', true);
      return;
    }

    // --- run ---
    const grounded = body.blocked.down || body.touching.down;
    const accel = grounded ? PLAYER.accelGround : PLAYER.accelAir;
    if (input.left && !input.right) {
      body.setAccelerationX(-accel);
      this.facing = -1;
    } else if (input.right && !input.left) {
      body.setAccelerationX(accel);
      this.facing = 1;
    } else {
      body.setAccelerationX(0);
    }
    this.setFlipX(this.facing < 0);

    // --- jump: coyote time + buffer + variable height ---
    if (grounded) {
      this.lastGroundedAt = time;
      this.jumping = false;
    }
    const jumpDown = input.jump;
    if (jumpDown && !this.jumpWasDown) this.jumpPressedAt = time;
    const buffered = time - this.jumpPressedAt <= PLAYER.jumpBufferMs;
    const coyote = time - this.lastGroundedAt <= PLAYER.coyoteMs;
    if (buffered && coyote && !this.jumping) {
      body.setVelocityY(PLAYER.jumpVelocity);
      this.jumping = true;
      this.jumpPressedAt = -Infinity;
      this.lastGroundedAt = -Infinity;
      this.squash(0.95, 1.05);
    }
    if (!jumpDown && this.jumpWasDown && body.velocity.y < 0) {
      body.setVelocityY(body.velocity.y * PLAYER.jumpCutMultiplier);
    }
    this.jumpWasDown = jumpDown;

    if (grounded && !this.wasGrounded) {
      this.squash(1.06, 0.94);
      this.landingUntil = time + 140;
    }
    this.wasGrounded = grounded;

    this.updateAnimation(grounded);

    // --- action button: tap / hold / long hold ---
    this.updateAction(input, time);
    if (input.yellShortcutPressed) this.act('yell');
  }

  /** Play an action animation over the run/idle cycle for `ms`. */
  playOneShot(key: string, ms: number): void {
    if (this.snapping) return;
    this.oneShotUntil = this.scene.time.now + ms;
    this.play(key, true);
  }

  private act(action: PlayerAction): void {
    const ms = { excuse: 520, yell: 450, bag: 720 }[action];
    const key = this.scene.anims.exists(`heavyt-${action}`) ? `heavyt-${action}` : 'heavyt-yell';
    this.playOneShot(key, ms);
    if (action === 'bag') this.body_.setVelocityX(this.facing * 120); // step into the swing
    this.emit('action', action);
  }

  /**
   * The meltdown: the big diva collapse (knees, head back, bag flies, flat on his back) on the wide
   * 96x64 sheet when it exists, the short snap otherwise. Plus red flush and steam.
   * Calls onDone when the collapse has finished playing.
   */
  snapOut(onDone?: () => void): void {
    this.snapping = true;
    this.frozen = true;
    this.charge.clear();
    this.clearTint();
    const big = this.scene.anims.exists('heavyt-melt');
    if (big) {
      // the wide sheet puts Heavy T's feet at x 44..92 of 96: keep him standing exactly where he is
      const ox = 68 / 96;
      this.setTexture('heavyt-melt', 0);
      this.setOrigin(this.flipX ? 1 - ox : ox, 1);
      this.play('heavyt-melt', true);
      this.once('animationcomplete', () => onDone?.());
    } else {
      this.play('heavyt-snap', true);
      this.scene.time.delayedCall(1200, () => onDone?.());
    }
    this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 1100,
      onUpdate: (tw) => {
        const v = tw.getValue() ?? 0;
        const flick = Math.sin(v * 40) > 0;
        if (flick) this.setTint(0xff8a7a);
        else this.clearTint();
      },
      onComplete: () => this.clearTint(),
    });
    for (let i = 0; i < 6; i++) {
      const puff = this.scene.add.circle(this.x + Phaser.Math.Between(-8, 8), this.y - 60, Phaser.Math.Between(3, 5), 0xffffff, 0.85).setDepth(30);
      this.scene.tweens.add({
        targets: puff,
        y: puff.y - Phaser.Math.Between(18, 30),
        x: puff.x + Phaser.Math.Between(-10, 10),
        alpha: 0,
        scale: 1.8,
        delay: i * 140,
        duration: 600,
        onComplete: () => puff.destroy(),
      });
    }
  }

  /** Pick the animation for what Heavy T is doing right now. */
  private updateAnimation(grounded: boolean): void {
    if (this.snapping || this.scene.time.now < this.oneShotUntil) return;
    const body = this.body_;
    let key: string;
    if (!grounded) key = body.velocity.y < 0 ? 'heavyt-jump' : 'heavyt-fall';
    else if (this.scene.time.now < this.landingUntil) key = 'heavyt-land';
    else if (Math.abs(body.velocity.x) > 20) key = 'heavyt-run';
    else key = 'heavyt-idle';
    if (this.frazzled && (key === 'heavyt-run' || key === 'heavyt-idle')) {
      const f = key.replace('heavyt-', 'heavyt-f-');
      if (this.scene.anims.exists(f)) key = f;
    }
    if (this.anims.currentAnim?.key !== key) this.play(key, true);
  }

  private updateAction(input: InputState, time: number): void {
    // bag button: one swing per press, with a short cooldown
    if (input.bagPressed && time >= this.bagReadyAt) {
      this.bagReadyAt = time + BAG.cooldownMs;
      this.act('bag');
    }

    // action button: tap = excuse me, hold = yell (fires as soon as the hold is long enough)
    const down = input.action;
    if (down && this.actionDownAt === null) {
      this.actionDownAt = time;
      this.actionFired = false;
    }
    if (down && this.actionDownAt !== null) {
      const held = time - this.actionDownAt;
      if (!this.actionFired && held >= ACTION.yellHoldMs) {
        this.actionFired = true;
        this.act('yell');
      }
      this.drawCharge(held);
    }
    if (!down && this.actionDownAt !== null) {
      if (!this.actionFired) this.act('excuse');
      this.actionDownAt = null;
      this.charge.clear();
    }
  }

  /** A ring over Heavy T's head that fills while you hold: blue = excuse me, then it pops orange = yell. */
  private drawCharge(held: number): void {
    const g = this.charge;
    g.clear();
    if (this.actionFired || held < 80) return;
    const t = Math.min(held / ACTION.yellHoldMs, 1);
    const cx = this.x;
    const cy = this.y - 70;
    g.lineStyle(3, PALETTE.ink, 0.35).strokeCircle(cx, cy, 6);
    g.lineStyle(3, t >= 1 ? PALETTE.warn : PALETTE.blue, 1);
    g.beginPath();
    g.arc(cx, cy, 6, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2);
    g.strokePath();
  }

  /** Bumped into someone or something: knockback, flash, brief invulnerability. Returns false if invulnerable. */
  hurt(fromX: number): boolean {
    if (this.invulnerable || this.frozen) return false;
    this.invulnUntil = this.scene.time.now + COOL.hitInvulnMs;
    const dir = this.x < fromX ? -1 : 1;
    this.body_.setVelocity(PLAYER.knockbackX * dir, PLAYER.knockbackY);
    this.playOneShot('heavyt-hurt', 420);
    this.scene.tweens.add({ targets: this, alpha: 0.3, duration: 90, yoyo: true, repeat: 4, onComplete: () => this.setAlpha(1) });
    this.scene.cameras.main.shake(120, 0.004);
    return true;
  }

  private squash(sx: number, sy: number): void {
    this.scene.tweens.add({ targets: this, scaleX: sx, scaleY: sy, duration: 70, yoyo: true });
  }

  destroy(fromScene?: boolean): void {
    this.charge?.destroy();
    super.destroy(fromScene);
  }
}
