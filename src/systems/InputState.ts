import Phaser from 'phaser';

/**
 * One place that merges keyboard and touch into the four verbs the game understands.
 * The HUD scene writes touch state into the `touch` fields; the level reads `left/right/jump/action`.
 */
export class InputState {
  touch = { left: false, right: false, jump: false, action: false, bag: false };
  private bagWasDown = false;

  private keys: {
    left: Phaser.Input.Keyboard.Key[];
    right: Phaser.Input.Keyboard.Key[];
    jump: Phaser.Input.Keyboard.Key[];
    action: Phaser.Input.Keyboard.Key[];
    bag: Phaser.Input.Keyboard.Key[];
    yell: Phaser.Input.Keyboard.Key;
  };

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      left: [kb.addKey(K.LEFT), kb.addKey(K.A)],
      right: [kb.addKey(K.RIGHT), kb.addKey(K.D)],
      jump: [kb.addKey(K.SPACE), kb.addKey(K.UP), kb.addKey(K.W)],
      action: [kb.addKey(K.X), kb.addKey(K.J)],
      bag: [kb.addKey(K.Z), kb.addKey(K.K)],
      yell: kb.addKey(K.C),
    };
  }

  get left(): boolean {
    return this.touch.left || this.keys.left.some((k) => k.isDown);
  }
  get right(): boolean {
    return this.touch.right || this.keys.right.some((k) => k.isDown);
  }
  get jump(): boolean {
    return this.touch.jump || this.keys.jump.some((k) => k.isDown);
  }
  get action(): boolean {
    return this.touch.action || this.keys.action.some((k) => k.isDown);
  }
  /** True once per press of the bag button (keyboard or touch). */
  get bagPressed(): boolean {
    const down = this.touch.bag || this.keys.bag.some((k) => k.isDown);
    const pressed = down && !this.bagWasDown;
    this.bagWasDown = down;
    return pressed;
  }
  /** Desktop shortcut: C yells immediately. */
  get yellShortcutPressed(): boolean {
    return Phaser.Input.Keyboard.JustDown(this.keys.yell);
  }
}
