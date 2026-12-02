import Phaser from 'phaser';
import { ACTION, BAG, COOL, PLAYER } from '../config/tuning';
import { PALETTE } from '../config/palette';
import type { InputState } from '../systems/InputState';

export type PlayerAction = 'excuse' | 'yell' | 'bag';

/**
 * Heavy T. Mario-style feel: acceleration, coyote time, jump buffering, variable jump height.
 * Down = crouch: the ballroom duckwalk (slow, short hitbox, no jumping).
 * Action button: tap = excuse me, hold = yell. Bag button: swing the Ducci tote.
 * Emits 'action' (PlayerAction) for the level to resolve against nearby people.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  facing = 1;
  frozen = false;
  /** A level cutscene is posing him by hand (frames, tweens): leave his sprite alone. */
  posing = false;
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
  /** Duckwalking: hold down on the ground. */
  crouching = false;
  /** In a tug-of-war with the staff over the bag. */
  tugging = false;
  /** Mid wet-floor spin and dip. */
  slipping = false;
  /** The level is using C for something else right now (scanning at self-checkout). */
  actionLocked = false;
  /** After a tug, a still-held action button shouldn't turn into an "excuse me". */
  private ignoreActionUntilUp = false;
  /** when he last did anything; standing still long enough triggers the bag-digging fidget */
  private stillSince = 0;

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
      if (!this.posing && !this.snapping && !this.tugging && !this.slipping && this.anims.currentAnim?.key !== 'heavyt-idle') this.play('heavyt-idle', true);
      return;
    }

    // --- crouch: hold down on the ground ---
    const grounded = body.blocked.down || body.touching.down;
    this.setCrouch(input.down && grounded);

    // --- run ---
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
    const jumpDown = input.jump && !this.crouching; // no jumping out of a duckwalk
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
  }

  /** Swap between the standing and crouched hitbox (same feet, shorter body) and speed. */
  private setCrouch(on: boolean): void {
    if (on === this.crouching) return;
    this.crouching = on;
    const h = on ? PLAYER.crouchHeight : PLAYER.height;
    this.body_.setSize(PLAYER.width, h).setOffset((48 - PLAYER.width) / 2, 64 - h);
    this.body_.setMaxVelocityX(on ? PLAYER.crouchSpeed : PLAYER.runSpeed);
  }

  /** Caught: brace and pull back on the Ducci tote. `dir` points at the employee pulling it. */
  startTug(dir: number): void {
    this.tugging = true;
    this.frozen = true;
    this.charge.clear();
    this.actionDownAt = null;
    this.setCrouch(false);
    this.body_.setVelocity(0, 0).setAccelerationX(0);
    this.facing = dir;
    if (this.scene.anims.exists('heavyt-tug')) {
      // tug frames are 64 wide with the bag reaching the right edge: plant his feet where he stood
      const ox = 28 / 64;
      this.setTexture('heavyt-tug', 0);
      this.setFlipX(dir < 0);
      this.setOrigin(dir < 0 ? 1 - ox : ox, 1);
      this.play('heavyt-tug', true);
    } else {
      this.setFlipX(dir < 0);
      this.play('heavyt-hurt', true);
    }
  }

  /**
   * Wet floor: no knockback. He skids on in the direction he was going while doing a ballroom
   * spin into a dip, keeps going all the way down flat on his back, sees stars, then pops back up.
   * On fabric (a Costmore sweatshirt heap) it's a different fall: his feet shoot out, he slides along on
   * the fabric like a rug, and goes over flat on his back.
   * Returns false if he can't slip right now.
   */
  slip(kind: 'wet' | 'cloth' = 'wet'): boolean {
    if (this.invulnerable || this.frozen) return false;
    const key = kind === 'cloth' && this.scene.anims.exists('heavyt-clothslip') ? 'heavyt-clothslip' : 'heavyt-slip';
    const big = this.scene.anims.exists(key);
    const ms = big ? this.scene.anims.get(key).duration + PLAYER.slipHoldMs : 700;
    this.invulnUntil = this.scene.time.now + ms + 300;
    this.slipping = true;
    this.frozen = true;
    this.charge.clear();
    this.actionDownAt = null;
    this.setCrouch(false);
    const body = this.body_;
    body.setAccelerationX(0).setDragX(160).setVelocityX(this.facing * Math.max(130, Math.abs(body.velocity.x))); // skids on past the puddle
    if (big) {
      // 64-wide frames, the standing sprite padded 8 px each side: feet stay centered
      this.setTexture(key, 0);
      this.setOrigin(0.5, 1);
      this.play(key, true);
      this.once('animationcomplete', () => this.seeStars(PLAYER.slipHoldMs));
    } else {
      this.play('heavyt-hurt', true);
    }
    this.scene.time.delayedCall(ms, () => {
      if (!this.slipping || this.snapping) return;
      this.slipping = false;
      this.frozen = false;
      body.setDragX(PLAYER.drag);
      this.setTexture('heavyt', 0);
      this.setOrigin(0.5, 1);
      this.play('heavyt-idle', true);
      // cartoon pop back up onto his feet
      body.setVelocityY(-140);
      this.squash(0.9, 1.1);
    });
    return true;
  }

  /** Little stars circling his head while he lies on the floor. */
  private seeStars(ms: number): void {
    if (!this.slipping) return;
    const hx = this.x - this.facing * 22; // flat on his back, head behind him
    const hy = this.y - 14;
    for (let i = 0; i < 3; i++) {
      const star = this.scene.add.star(hx, hy, 5, 2, 4, 0xf2c230).setDepth(30).setStrokeStyle(1, 0x1f2340);
      this.scene.tweens.addCounter({
        from: 0,
        to: Math.PI * 4,
        duration: ms,
        onUpdate: (tw) => {
          const a = (tw.getValue() ?? 0) + (i * Math.PI * 2) / 3;
          star.setPosition(hx + Math.cos(a) * 9, hy - 6 + Math.sin(a) * 3);
        },
        onComplete: () => star.destroy(),
      });
    }
  }

  /** A yank on the bag, every time you mash. */
  tugJerk(): void {
    this.scene.tweens.add({ targets: this, x: this.x - this.facing * 2, duration: 50, yoyo: true });
  }

  /** Ignore C until it's let go (so a held scan doesn't turn into a yell when you step away). */
  holdActionOff(): void {
    this.ignoreActionUntilUp = true;
    this.actionDownAt = null;
    this.charge.clear();
  }

  /** Bounced off something soft (the Sunglasses Lady's big hair). */
  bounce(vy: number): void {
    this.body_.setVelocityY(vy);
  }

  /** Broke free: back to normal, keep the bag. */
  endTug(): void {
    this.tugging = false;
    this.frozen = false;
    this.ignoreActionUntilUp = true;
    this.setTexture('heavyt', 0);
    this.setOrigin(0.5, 1);
    this.play('heavyt-idle', true);
  }

  /** Play an action animation over the run/idle cycle for `ms`. */
  playOneShot(key: string, ms: number): void {
    if (this.snapping) return;
    this.oneShotUntil = this.scene.time.now + ms;
    this.stillSince = this.oneShotUntil;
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
    this.tugging = false;
    this.slipping = false;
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
    if (this.crouching) {
      const moving = Math.abs(body.velocity.x) > 10;
      key = moving ? 'heavyt-duck' : 'heavyt-crouch';
      if (!this.scene.anims.exists(key)) key = 'heavyt-land';
      if (this.anims.currentAnim?.key !== key) this.play(key, true);
      return;
    }
    if (!grounded) key = body.velocity.y < 0 ? 'heavyt-jump' : 'heavyt-fall';
    else if (this.scene.time.now < this.landingUntil) key = 'heavyt-land';
    else if (Math.abs(body.velocity.x) > 20) key = 'heavyt-run';
    else key = 'heavyt-idle';
    // standing around: dig in the bag
    const now = this.scene.time.now;
    if (key !== 'heavyt-idle') this.stillSince = now;
    else if (!this.frazzled && now - this.stillSince > PLAYER.fidgetAfterMs && this.scene.anims.exists('heavyt-fidget')) {
      const ms = this.scene.anims.get('heavyt-fidget').duration;
      this.stillSince = now + ms;
      this.playOneShot('heavyt-fidget', ms);
      return;
    }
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
    if (this.actionLocked) {
      this.actionDownAt = null;
      this.charge.clear();
      return;
    }
    // a tap so quick it started and ended between two frames still counts as an excuse me
    const tapped = input.actionPressed;
    if (tapped && !down && this.actionDownAt === null && !this.ignoreActionUntilUp) {
      this.act('excuse');
      return;
    }
    if (this.ignoreActionUntilUp) {
      if (!down) this.ignoreActionUntilUp = false;
      return;
    }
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
