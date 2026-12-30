// Small helpers shared by the physics samples: a steady simulation clock, a pointer
// "hand" that pulls bodies with limited strength, and playback that stops when
// nothing is moving. Original Praxis code. No page or scene content in here.
import RAPIER from './rapier.mjs';

let ready;
export const loadPhysics = () => (ready ??= RAPIER.init().then(() => RAPIER));

// Physics always advances in equal steps, whatever the screen's refresh rate, and the
// picture is blended between the last two steps. Without this, a faster screen would
// change how things bounce.
export class Simulation {
  constructor(R, {gravity = {x: 0, y: -9.81, z: 0}, rate = 120, iterations = 4} = {}) {
    this.R = R; this.world = new R.World(gravity); this.step = 1 / rate;
    this.world.timestep = this.step; this.world.numSolverIterations = iterations;
    this.links = new Map(); this.beforeStep = new Set(); this.left = 0; this.time = 0;
  }
  // Make a Three.js object follow a body.
  link(body, object) {
    const p = body.translation(), q = body.rotation();
    this.links.set(body.handle, {body, object, p0: {...p}, q0: {...q}, p1: {...p}, q1: {...q}});
    object.position.copy(p); object.quaternion.copy(q);
    return body;
  }
  unlink(body) { this.links.delete(body.handle); }
  tick() {
    for (const act of this.beforeStep) act(this.step, this.time);
    this.world.step(); this.time += this.step;
    for (const l of this.links.values()) { l.p0 = l.p1; l.q0 = l.q1; l.p1 = {...l.body.translation()}; l.q1 = {...l.body.rotation()}; }
  }
  // Call once per frame with the seconds since the last one. Long gaps are dropped, not replayed.
  advance(seconds) {
    this.left += Math.min(seconds, .1);
    while (this.left >= this.step) { this.left -= this.step; this.tick(); }
    this.place(this.left / this.step);
  }
  // Jump ahead without showing the movement, for still pictures and reduced motion.
  settle(seconds) {
    for (let t = 0; t < seconds; t += this.step) { this.tick(); if (this.resting) break; }
    this.left = 0; this.place(1);
  }
  place(blend) {
    for (const {object, p0, p1, q0, q1} of this.links.values()) {
      object.position.set(p0.x + (p1.x - p0.x) * blend, p0.y + (p1.y - p0.y) * blend, p0.z + (p1.z - p0.z) * blend);
      object.quaternion.copy(q0).slerp(object.quaternion.clone().copy(q1), blend);
    }
  }
  get resting() { for (const {body} of this.links.values()) if (body.isDynamic() && body.isEnabled() && !body.isSleeping()) return false; return true; }
  wake() { for (const {body} of this.links.values()) if (body.isDynamic()) body.wakeUp(); }
  dispose() { this.links.clear(); this.beforeStep.clear(); this.world.free(); }
}

// Pulls one point of a body toward a target, like a hand on a spring. `strength` is the
// most force it can use, in newtons, so a body heavier than that will drag, not lift.
export class Hand {
  constructor(sim, {strength = Infinity, speed = 11} = {}) {
    this.sim = sim; this.strength = strength; this.speed = speed; this.body = null; this.target = {x: 0, y: 0, z: 0};
    this.act = dt => this.pull(dt);
    sim.beforeStep.add(this.act);
  }
  take(body, point) {
    this.drop();
    const p = body.translation(), q = body.rotation();
    this.body = body; this.grip = turn({x: point.x - p.x, y: point.y - p.y, z: point.z - p.z}, {x: -q.x, y: -q.y, z: -q.z, w: q.w});
    this.target = {x: point.x, y: point.y, z: point.z};
    this.damping = body.angularDamping(); body.setAngularDamping(this.damping + 5); body.wakeUp();
  }
  drop() { if (this.body?.isValid()) this.body.setAngularDamping(this.damping); this.body = null; }
  point() { const r = turn(this.grip, this.body.rotation()), p = this.body.translation(); return {x: p.x + r.x, y: p.y + r.y, z: p.z + r.z}; }
  pull(dt) {
    const b = this.body; if (!b) return;
    const at = this.point(), v = b.velocityAtPoint(at), m = b.mass(), g = this.sim.world.gravity, w = this.speed;
    const f = {}; let size = 0;
    for (const k of ['x', 'y', 'z']) { f[k] = m * (w * w * (this.target[k] - at[k]) - 2 * w * v[k] - g[k] * b.gravityScale()); size += f[k] ** 2; }
    size = Math.sqrt(size); const keep = size > this.strength ? this.strength / size : 1;
    b.applyImpulseAtPoint({x: f.x * keep * dt, y: f.y * keep * dt, z: f.z * keep * dt}, at, true);
  }
}
const turn = (v, q) => {
  const x = 2 * (q.y * v.z - q.z * v.y), y = 2 * (q.z * v.x - q.x * v.z), z = 2 * (q.x * v.y - q.y * v.x);
  return {x: v.x + q.w * x + q.y * z - q.z * y, y: v.y + q.w * y + q.z * x - q.x * z, z: v.z + q.w * z + q.x * y - q.y * x};
};

// Runs `frame(seconds)` only while it is wanted: playing, tab visible and `busy()` true.
// `call()` asks for one more frame after a change, which is all a paused page needs.
export class Playback {
  constructor({frame, busy = () => true, onChange = () => {}, signal}) {
    this.frame = frame; this.busy = busy; this.onChange = onChange; this.playing = false; this.raf = 0; this.last = 0; this.over = false;
    this.run = now => {
      this.raf = 0; if (this.over) return;
      const seconds = this.playing ? (this.last ? Math.max(0, now - this.last) / 1000 : 1 / 60) : 0;
      this.last = now; this.frame(seconds);
      if (this.playing && this.busy()) this.call(); else this.last = 0;
    };
    document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(this.raf); this.raf = 0; this.last = 0; this.held = true; } else if (this.held) { this.held = false; this.call(); } }, {signal});
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', e => { if (e.matches) this.play(false); }, {signal});
  }
  call() { if (!this.raf && !this.over && !document.hidden) this.raf = requestAnimationFrame(this.run); }
  play(on) { this.playing = on; this.last = 0; this.onChange(on); this.call(); }
  stop() { this.over = true; this.playing = false; cancelAnimationFrame(this.raf); this.raf = 0; }
}
