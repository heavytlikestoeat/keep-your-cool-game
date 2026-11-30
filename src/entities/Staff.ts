import Phaser from 'phaser';
import { BAG } from '../config/tuning';
import { CSS, FONT } from '../config/palette';

export type ChaseResult = 'caught' | 'escaped' | 'lost' | 'timeout' | 'outside' | 'offduty';

/**
 * Store staff, sent after you when you swing the bag.
 * Runs along the floor toward Heavy T. Can't climb, so getting up on a shelf and staying
 * there long enough makes them give up. Catching you starts a tug-of-war over the bag
 * (the level runs it): mash free and they stumble over, cartoon style.
 * Emits 'end' (ChaseResult) when the chase is over.
 */
export class Staff extends Phaser.Physics.Arcade.Sprite {
  hiddenMs = 0;
  elapsedMs = 0;
  done = false;
  /** Holding the other end of the Ducci tote. */
  tugging = false;
  /** The store they work in: they don't follow you out into the parking lot. */
  bounds: [number, number] = [-Infinity, Infinity];
  private outsideMs = 0;
  protected bubble?: Phaser.GameObjects.Text;
  protected nextShout = 0;
  /** What they say when they grab, and when you yank free. Chicken chasers have their own. */
  lines = {
    grab: ['Sir, I need the bag.', "We've talked about this.", 'Let. Go. Of. The. Ducci.'],
    stumble: ['WHOA—', 'okay okay OKAY', 'not paid enough for this'],
  };

  /** animation prefix when this is one of the real staff sprites, e.g. 'staff-sp-a' */
  protected kit?: string;

  /**
   * `texture` 'staff-sp' / 'staff-cm' picks a real staffer (Stole Paycheck green, Costmore navy);
   * `who` is a-d (ponytail, buzz cut, supervisor, braids). Anything else is a placeholder look.
   */
  constructor(scene: Phaser.Scene, x: number, floorY: number, opening = 'SIR! SIR!!', texture = 'staff', who?: string) {
    super(scene, x, floorY, texture);
    if (texture.startsWith('staff-')) this.kit = `${texture}-${who ?? Phaser.Utils.Array.GetRandom(['a', 'b', 'd'])}`;
    else if (texture === 'chasers' && who) this.kit = `chasers-${who}`;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setOrigin(0.5, 1).setDepth(9);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    if (this.kit) {
      body.setSize(18, 44).setOffset(23, 20);
      this.play(`${this.kit}-run`);
    } else body.setSize(18, 40).setOffset(3, 6);
    this.say(opening, 1200);
  }

  /** Call every frame. `hidden` = Heavy T is up on a shelf, out of reach. */
  tick(delta: number, target: Phaser.GameObjects.Sprite, hidden: boolean): void {
    if (this.done || this.tugging) {
      if (this.bubble) this.bubble.setPosition(this.x, this.y - 50);
      return;
    }
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.elapsedMs += delta;

    if (hidden) {
      this.hiddenMs += delta;
      // wait under the shelf, looking around
      const dx = target.x - this.x;
      body.setVelocityX(Math.abs(dx) > 30 ? Math.sign(dx) * BAG.staffSpeed * 0.5 : 0);
      if (this.time() > this.nextShout) {
        this.say(Phaser.Utils.Array.GetRandom(["...where'd he go?", "He was RIGHT here.", "Why can't I look up?", "My neck doesn't go that way.", 'I know you\'re up there.', 'Sir, come down.']), 1300);
        this.nextShout = this.time() + 1600;
      }
      if (this.hiddenMs >= BAG.staffHideMs) return this.finish('lost');
    } else if (target.x < this.bounds[0] || target.x > this.bounds[1]) {
      // you're out in the lot: they stop at the door, yell, and go back to work
      this.hiddenMs = 0;
      const edge = target.x < this.bounds[0] ? this.bounds[0] + 10 : this.bounds[1] - 10;
      body.setVelocityX(Math.abs(edge - this.x) > 6 ? Math.sign(edge - this.x) * BAG.staffSpeed : 0);
      this.outsideMs += delta;
      if (this.outsideMs > 1500) return this.finish('outside');
    } else {
      this.hiddenMs = 0;
      this.outsideMs = 0;
      const dir = Math.sign(target.x - this.x) || 1;
      body.setVelocityX(dir * BAG.staffSpeed);
      if (this.time() > this.nextShout) {
        this.say(Phaser.Utils.Array.GetRandom(['SIR!', 'Sir, the BAG!', 'Stop right there!', 'Security to aisle 7!']), 1000);
        this.nextShout = this.time() + 1800;
      }
    }
    this.setFlipX(body.velocity.x < 0);
    if (this.kit) this.move(hidden && Math.abs(body.velocity.x) < 1 ? 'look' : Math.abs(body.velocity.x) > 1 ? 'run' : 'idle');
    if (this.elapsedMs >= BAG.staffChaseMs) this.finish('timeout');
    if (this.bubble) this.bubble.setPosition(this.x, this.y - 50);
  }

  /** Grab the bag. `atX` is where to stand, `dir` the way to lean (away from Heavy T). */
  grab(atX: number, dir: number): void {
    this.tugging = true;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.x = atX;
    this.setFlipX(dir < 0);
    if (this.kit) this.move('grab');
    else this.setAngle(dir * 12); // leaning back, pulling
    this.say(Phaser.Utils.Array.GetRandom(this.lines.grab), 1600);
  }

  /** Heavy T yanked free: they stumble back and sit down hard, seeing stars. No one gets hurt. */
  stumble(dir: number): void {
    this.tugging = false;
    this.say(Phaser.Utils.Array.GetRandom(this.lines.stumble), 1400);
    if (this.kit) {
      this.move('stum');
      this.scene.tweens.add({ targets: this, x: this.x + dir * 26, duration: 380, ease: 'Quad.easeOut' });
    } else this.scene.tweens.add({ targets: this, x: this.x + dir * 26, angle: dir * 80, duration: 380, ease: 'Quad.easeOut' });
    for (let i = 0; i < 3; i++) {
      const star = this.scene.add.star(this.x, this.y - 30, 5, 2, 4, 0xf2c230).setDepth(30).setStrokeStyle(1, 0x1f2340);
      this.scene.tweens.addCounter({
        from: 0,
        to: Math.PI * 4,
        duration: 1400,
        onUpdate: (tw) => {
          const a = (tw.getValue() ?? 0) + (i * Math.PI * 2) / 3;
          star.setPosition(this.x + Math.cos(a) * 10, this.y - 26 + Math.sin(a) * 3);
        },
        onComplete: () => star.destroy(),
      });
    }
    this.finish('escaped');
  }

  /** You walked into somebody else's scene (a counter rush, the self-checkout): they let it go. */
  standDown(): void {
    if (this.done || this.tugging) return;
    this.finish('offduty');
  }

  /** The tug ended in a meltdown: they just stand there holding the bag. */
  win(): void {
    this.tugging = false;
    this.done = true;
  }

  protected finish(result: ChaseResult): void {
    this.done = true;
    const line = { lost: 'Ugh. Not paid enough.', timeout: 'Shift\'s over.', caught: '', escaped: '', outside: 'And STAY out.', offduty: 'Not my department.' }[result];
    if (line) this.say(line, 1400);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocityX(0);
    this.emit('end', result);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      x: this.x - 60,
      delay: result === 'escaped' ? 1600 : 900,
      duration: 700,
      onComplete: () => {
        this.bubble?.destroy();
        this.destroy();
      },
    });
  }

  /** Play one of this staffer's moves (idle, run, grab, stum, look), if it isn't playing already. */
  move(m: string): void {
    if (!this.kit) return;
    const key = `${this.kit}-${m}`;
    if (this.anims.currentAnim?.key !== key) this.play(key);
  }

  protected time(): number {
    return this.scene.time.now;
  }

  say(text: string, ms: number): void {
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
