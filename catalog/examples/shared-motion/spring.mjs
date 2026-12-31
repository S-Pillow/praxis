// A spring you can redirect at any moment. Position and speed both carry over, so it never jumps.
// It is solved exactly rather than stepped, so 30, 60 and 120 Hz screens follow the same path.
import {clock} from './loop.mjs';

/** response: seconds for one swing, roughly how long it feels. bounce: 0 none, 0.3 lively. */
export class Spring {
  constructor(value = 0, {response = .4, bounce = 0, rest = .01} = {}) {
    Object.assign(this, {response, bounce, rest, target: value, from: value, speed: 0, start: 0, resting: true});
  }
  /** Where it is at `now` (milliseconds), and how fast it is going per second. */
  read(now = clock()) {
    if (this.resting) return {value: this.target, velocity: 0};
    const t = Math.max(0, now - this.start) / 1000, w = 2 * Math.PI / this.response, z = Math.min(1, Math.max(.05, 1 - this.bounce));
    const x = this.from - this.target, v = this.speed, decay = Math.exp(-z * w * t);
    if (z === 1) {
      const b = v + w * x;
      return {value: this.target + decay * (x + b * t), velocity: decay * (v - w * b * t)};
    }
    const d = w * Math.sqrt(1 - z * z), b = (v + z * w * x) / d, c = Math.cos(d * t), s = Math.sin(d * t);
    return {value: this.target + decay * (x * c + b * s), velocity: decay * (v * c - (z * w * b + d * x) * s)};
  }
  /** Head for a new target from the present position. Pass `velocity` to hand over the speed of a drag. */
  to(target, {velocity, now = clock(), ...feel} = {}) {
    const here = this.read(now);
    Object.assign(this, feel, {from: here.value, speed: velocity ?? here.velocity, target, start: now, resting: false});
    return this;
  }
  /** Go there at once and stop. */
  set(value) { Object.assign(this, {target: value, from: value, speed: 0, resting: true}); return this; }
  /** Read it for this frame, and settle when what is left is too small to see. */
  tick(now) {
    const here = this.read(now);
    if (!this.resting && Math.abs(here.value - this.target) < this.rest && Math.abs(here.velocity) < this.rest * 20) { this.set(this.target); return this.target; }
    return here.value;
  }
}
