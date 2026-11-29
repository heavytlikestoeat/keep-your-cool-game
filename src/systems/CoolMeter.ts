import Phaser from 'phaser';
import { COOL } from '../config/tuning';

export type CoolReason =
  | 'bump'
  | 'pitfall'
  | 'slip'
  | 'yell'
  | 'bag'
  | 'staff'
  | 'coffee'
  | 'goodSample'
  | 'grossSample'
  | 'hotDog'
  | 'chill'
  | 'crowd'
  | 'cleanSection';

/**
 * Cool is health, currency and score multiplier in one bar.
 * Emits 'change' (value, delta, reason) and 'snap' when it hits zero.
 */
export class CoolMeter extends Phaser.Events.EventEmitter {
  private _value: number;
  private snapped = false;

  constructor(start: number = COOL.start) {
    super();
    this._value = Phaser.Math.Clamp(start, 0, COOL.max);
  }

  get value(): number {
    return this._value;
  }

  get ratio(): number {
    return this._value / COOL.max;
  }

  get hasSnapped(): boolean {
    return this.snapped;
  }

  apply(delta: number, reason: CoolReason): void {
    if (this.snapped || delta === 0) return;
    const before = this._value;
    this._value = Phaser.Math.Clamp(this._value + delta, 0, COOL.max);
    const actual = this._value - before;
    this.emit('change', this._value, actual, reason);
    if (this._value <= 0) {
      this.snapped = true;
      this.emit('snap');
    }
  }
}
