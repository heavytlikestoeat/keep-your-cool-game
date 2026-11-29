import Phaser from 'phaser';
import { BAG } from '../config/tuning';
import { CSS, FONT } from '../config/palette';

export type ChaseResult = 'caught' | 'lost' | 'timeout';

/**
 * Store staff, sent after you when you swing the bag.
 * Runs along the floor toward Heavy T. Can't climb, so getting up on a shelf and staying
 * there long enough makes them give up. Catching you costs Cool.
 * Emits 'end' (ChaseResult) when the chase is over.
 */
export class Staff extends Phaser.Physics.Arcade.Sprite {
  hiddenMs = 0;
  elapsedMs = 0;
  done = false;
  private bubble?: Phaser.GameObjects.Text;
  private nextShout = 0;

  constructor(scene: Phaser.Scene, x: number, floorY: number) {
    super(scene, x, floorY, 'staff');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1).setDepth(9);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setSize(18, 40).setOffset(3, 6);
    this.say('SIR! SIR!!', 1200);
  }

  /** Call every frame. `hidden` = Heavy T is up on a shelf, out of reach. */
  tick(delta: number, target: Phaser.GameObjects.Sprite, hidden: boolean): void {
    if (this.done) return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.elapsedMs += delta;

    if (hidden) {
      this.hiddenMs += delta;
      // wait under the shelf, looking around
      const dx = target.x - this.x;
      body.setVelocityX(Math.abs(dx) > 30 ? Math.sign(dx) * BAG.staffSpeed * 0.5 : 0);
      if (this.time() > this.nextShout) {
        this.say(Phaser.Utils.Array.GetRandom(["...where'd he go?", 'I know you\'re up there.', 'Sir, come down.']), 1200);
        this.nextShout = this.time() + 1600;
      }
      if (this.hiddenMs >= BAG.staffHideMs) return this.finish('lost');
    } else {
      this.hiddenMs = 0;
      const dir = Math.sign(target.x - this.x) || 1;
      body.setVelocityX(dir * BAG.staffSpeed);
      if (this.time() > this.nextShout) {
        this.say(Phaser.Utils.Array.GetRandom(['SIR!', 'Sir, the BAG!', 'Stop right there!', 'Security to aisle 7!']), 1000);
        this.nextShout = this.time() + 1800;
      }
    }
    this.setFlipX(body.velocity.x < 0);
    if (this.elapsedMs >= BAG.staffChaseMs) this.finish('timeout');
    if (this.bubble) this.bubble.setPosition(this.x, this.y - 50);
  }

  caught(): void {
    if (this.done) return;
    this.say("We've talked about this.", 1400);
    this.finish('caught');
  }

  private finish(result: ChaseResult): void {
    this.done = true;
    const line = { lost: 'Ugh. Not paid enough.', timeout: 'Shift\'s over.', caught: '' }[result];
    if (line) this.say(line, 1400);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocityX(0);
    this.emit('end', result);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      x: this.x - 60,
      delay: 900,
      duration: 700,
      onComplete: () => {
        this.bubble?.destroy();
        this.destroy();
      },
    });
  }

  private time(): number {
    return this.scene.time.now;
  }

  private say(text: string, ms: number): void {
    this.bubble?.destroy();
    const b = this.scene.add
      .text(this.x, this.y - 50, text, { fontFamily: FONT, fontSize: '9px', fontStyle: 'bold', color: CSS.ink, backgroundColor: '#5FD3A8', padding: { x: 2, y: 1 }, resolution: 4 })
      .setOrigin(0.5, 1)
      .setDepth(55);
    this.bubble = b;
    this.scene.time.delayedCall(ms, () => {
      if (this.bubble === b) this.bubble = undefined;
      b.destroy();
    });
  }
}
