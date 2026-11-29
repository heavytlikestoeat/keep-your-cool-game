import Phaser from 'phaser';

/**
 * One place that merges keyboard and touch into what the game understands.
 * Like an NES pad: a d-pad (left, right, up = jump, down = crouch) and two buttons.
 *   C (action): tap = excuse me, hold = yell. Also the mash button in a tug-of-war.
 *   X (bag): swing the Ducci tote.
 * The HUD scene writes touch state into the `touch` fields.
 */
export class InputState {
  touch = { left: false, right: false, jump: false, down: false, action: false, bag: false };
  private bagWasDown = false;
  private actionWasDown = false;
  /** Key presses counted from the key events themselves, so even a sub-frame tap registers. */
  private queued = { bag: 0, action: 0 };

  private keys: Record<'left' | 'right' | 'jump' | 'down' | 'action' | 'bag', Phaser.Input.Keyboard.Key[]>;

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = {
      left: [kb.addKey(K.LEFT), kb.addKey(K.A)],
      right: [kb.addKey(K.RIGHT), kb.addKey(K.D)],
      jump: [kb.addKey(K.SPACE), kb.addKey(K.UP), kb.addKey(K.W)],
      down: [kb.addKey(K.DOWN), kb.addKey(K.S)],
      action: [kb.addKey(K.C)],
      bag: [kb.addKey(K.X)],
    };
    for (const k of ['bag', 'action'] as const) for (const key of this.keys[k]) key.on('down', () => this.queued[k]++);
  }

  private held(k: keyof InputState['keys']): boolean {
    return this.touch[k] || this.keys[k].some((key) => key.isDown);
  }

  get left(): boolean {
    return this.held('left');
  }
  get right(): boolean {
    return this.held('right');
  }
  get jump(): boolean {
    return this.held('jump');
  }
  get down(): boolean {
    return this.held('down');
  }
  get action(): boolean {
    return this.held('action');
  }
  /** Forget presses nobody read yet (e.g. excuse-me taps before a tug-of-war starts). */
  resetPresses(): void {
    this.queued = { bag: 0, action: 0 };
    this.actionWasDown = this.touch.action;
  }

  /** True once per press of the bag button. */
  get bagPressed(): boolean {
    return this.pressed('bag');
  }
  /** True once per press of the action button: for mashing. Read it once per frame. */
  get actionPressed(): boolean {
    return this.pressed('action');
  }

  /**
   * Edge detection. Keys count their own 'down' events, so a tap shorter than a frame (fast
   * mashing) still counts. Touch is polled, so compare with last frame.
   */
  private pressed(k: 'bag' | 'action'): boolean {
    const key = this.queued[k] > 0;
    if (key) this.queued[k]--;
    const was = k === 'bag' ? this.bagWasDown : this.actionWasDown;
    const touchEdge = this.touch[k] && !was;
    if (k === 'bag') this.bagWasDown = this.touch[k];
    else this.actionWasDown = this.touch[k];
    return key || touchEdge;
  }
}
