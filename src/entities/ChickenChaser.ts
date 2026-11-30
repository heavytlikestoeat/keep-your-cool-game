import Phaser from 'phaser';
import { CHASE, PLAYER } from '../config/tuning';
import { Staff } from './Staff';
import chasersMeta from '../../assets/sprites/chasers.json';

/**
 * A shopper who wants your rotisserie chicken. Runs at Heavy T (faster than the crowd behind him),
 * jumps over carts and pallets and up after him, and grabs the chicken on contact: the level runs
 * the tug-of-war, with the crowd closing in instead of store backup. Yank free and they sit down
 * hard, seeing stars, like the staff do.
 */
export class ChickenChaser extends Staff {
  speed: number;

  constructor(scene: Phaser.Scene, x: number, floorY: number, speed: number, who?: string) {
    const drawn = scene.textures.exists('chasers');
    super(scene, x, floorY, Phaser.Utils.Array.GetRandom(['MY CHICKEN', 'THAT ONE IS MINE', 'CHICKEN!!', 'Sir. SIR. The bird.']), drawn ? 'chasers' : 'npc', drawn ? (who ?? Phaser.Utils.Array.GetRandom(chasersMeta.rows)) : undefined);
    this.speed = speed;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true).setGravityY(PLAYER.gravity);
    this.lines = {
      grab: ['I SAW IT FIRST', 'It\'s $4.99, let GO', 'Give me the BIRD', 'Ma\'am— Sir— CHICKEN'],
      stumble: ['my CHICKEN...', 'okay you can have it', 'I\'ll get a ham'],
    };
  }

  /** until when they're down after tripping over something you knocked over */
  downUntil = 0;
  /** mid-leap out of the crowd: keep flying until they land */
  private leapingSince = 0;

  /** Launch out of the crowd in a big flying leap toward Heavy T. */
  leap(vx: number, vy: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(vx, vy);
    this.leapingSince = this.time();
    this.setFlipX(vx < 0);
    this.say(Phaser.Utils.Array.GetRandom(['CHICKEEEN', 'I played college ball', 'MOVE', 'outta my WAY']), 1000);
  }

  /** Tripped over a mop bucket or the flowers: down for a moment, stars, then back up. Nobody's hurt. */
  trip(ms: number): void {
    if (this.done || this.tugging) return;
    this.downUntil = this.time() + ms;
    (this.body as Phaser.Physics.Arcade.Body).setVelocityX(0);
    this.say(Phaser.Utils.Array.GetRandom(['WHOA', 'who put THAT there', 'my KNEE— I mean I\'m fine']), 1100);
    if (this.kit) this.move('stum');
    else this.scene.tweens.add({ targets: this, angle: this.flipX ? 80 : -80, duration: 200, yoyo: true, hold: ms - 400 });
    for (let i = 0; i < 3; i++) {
      const star = this.scene.add.star(this.x, this.y - 30, 5, 2, 4, 0xf2c230).setDepth(30).setStrokeStyle(1, 0x1f2340);
      this.scene.tweens.addCounter({
        from: 0,
        to: Math.PI * 4,
        duration: ms,
        onUpdate: (tw) => {
          const a = (tw.getValue() ?? 0) + (i * Math.PI * 2) / 3;
          star.setPosition(this.x + Math.cos(a) * 10, this.y - 20 + Math.sin(a) * 3);
        },
        onComplete: () => star.destroy(),
      });
    }
  }

  /** Call every frame. Runs at the target, jumping whatever's in the way. */
  chase(target: Phaser.GameObjects.Sprite): void {
    if (this.time() < this.downUntil) {
      (this.body as Phaser.Physics.Arcade.Body).setVelocityX(0);
      this.bubble?.setPosition(this.x, this.y - 50);
      return;
    }
    if (this.done || this.tugging) {
      this.bubble?.setPosition(this.x, this.y - 50);
      return;
    }
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (this.leapingSince) {
      // still in the air from the leap: let it carry them
      if (body.blocked.down && this.time() - this.leapingSince > 150) this.leapingSince = 0;
      else {
        this.bubble?.setPosition(this.x, this.y - 50);
        return;
      }
    }
    const dx = target.x - this.x;
    const dir = Math.sign(dx) || 1;
    body.setVelocityX(dir * this.speed);
    this.move('run');
    this.setFlipX(dir < 0);
    const onGround = body.blocked.down;
    // something in the way, or Heavy T is up on something just ahead: jump
    const blocked = (dir > 0 && body.blocked.right) || (dir < 0 && body.blocked.left);
    const above = target.y < this.y - 30 && Math.abs(dx) < 70;
    if (onGround && (blocked || above)) body.setVelocityY(CHASE.chaserJump);
    if (this.time() > this.nextShout) {
      this.say(Phaser.Utils.Array.GetRandom(['CHICKEN', 'that\'s MY bird', 'excuse me EXCUSE ME', '$4.99!!', 'is that the LAST one']), 900);
      this.nextShout = this.time() + Phaser.Math.Between(1800, 3200);
    }
    this.bubble?.setPosition(this.x, this.y - 50);
  }

  /** Swallowed by the crowd: they rejoin it. */
  absorb(): void {
    if (this.done) return;
    this.done = true;
    (this.body as Phaser.Physics.Arcade.Body).setVelocityX(0);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      duration: 400,
      onComplete: () => {
        this.bubble?.destroy();
        this.destroy();
      },
    });
  }
}
