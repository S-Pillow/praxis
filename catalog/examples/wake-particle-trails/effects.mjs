// WAKE: particle effects that belong to a moving object.
// Original Praxis code and presets. The particle engine is three.quarks (MIT), unmodified.
//
// `emissionOverDistance` is the idea to take away: particles are released per
// unit travelled, in addition to time-based emission for sparks and mist.
// Stopping movement stops distance-based emission only. Ribbons emit over time.
import {AdditiveBlending, CanvasTexture, DoubleSide, MeshBasicMaterial, Vector3} from 'three';
import {
  ApplyCollision, ApplyForce, Bezier, ColorOverLife, ConstantColor, ConstantValue, Gradient, IntervalValue,
  Noise, ParticleSystem, PiecewiseBezier, RenderMode, SizeOverLife, SphereEmitter, Vector3 as V3, Vector4, WidthOverLength,
} from 'three.quarks';

export const PRESETS = ['sparks', 'mist', 'ribbons'];
export const FLOOR = -1.35;

const curve = (...p) => new PiecewiseBezier([[new Bezier(...p), 0]]);
const fade = (stops, alpha) => new ColorOverLife(new Gradient(stops.map(([c, t]) => [new V3(...c), t]), alpha));
const white = new ConstantColor(new Vector4(1, 1, 1, 1));

// Soft dot drawn at run time, so there is no image to license or load.
export function softDot(core) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(core, 'rgba(255,255,255,.5)');
  r.addColorStop((1 + core) / 2, 'rgba(255,255,255,.1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

// A custom behavior is just an object with these methods. This one makes each
// particle chase a moving target with its own lag and offset, so a trail drawn
// behind it becomes a streamer instead of a scribble.
export class Follow {
  type = 'Follow';
  constructor(target) { this.target = target; }
  initialize(p) { p.lag = 7 + Math.random() * 12; p.side = Math.random() * 6.283; p.reach = .1 + Math.random() * .42; }
  update(p, dt) {
    const turn = p.side + p.age * 2.1, t = this.target, v = p.velocity, at = p.position;
    v.x += (t.x + Math.cos(turn) * p.reach * .5 - at.x) * p.lag * dt;
    v.y += (t.y + Math.sin(turn) * p.reach - at.y) * p.lag * dt;
    v.z += (t.z + Math.cos(turn * .7) * p.reach - at.z) * p.lag * dt;
    v.multiplyScalar(Math.exp(-3.1 * dt));
  }
  frameUpdate() {} reset() {}
  toJSON() { return {type: this.type}; }
  clone() { return new Follow(this.target); }
}

export function createEffects(target) {
  const hard = softDot(.22), soft = softDot(.4);
  const glow = map => new MeshBasicMaterial({map, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide});
  const common = {looping: true, duration: 4, worldSpace: true, startColor: white};
  const sets = {};

  // Heavy sparks: gravity, then a lossy bounce off the floor.
  const sparks = new ParticleSystem({...common, startLife: new IntervalValue(.8, 2.4), startSpeed: new IntervalValue(.2, 1.9),
    startSize: new IntervalValue(.03, .095), emissionOverTime: new ConstantValue(60), emissionOverDistance: new ConstantValue(210),
    shape: new SphereEmitter({radius: .07, thickness: 1}), material: glow(hard), renderMode: RenderMode.BillBoard});
  sparks.addBehavior(new ApplyForce(new V3(0, -1, 0), new ConstantValue(3.4)));
  sparks.addBehavior(new ApplyCollision({resolve(p, normal) { if (p.y > FLOOR + .02) return false; p.y = FLOOR + .02; normal.set(0, 1, 0); return true; }}, .46));
  sparks.addBehavior(fade([[[2.6, 1.5, .5], 0], [[2.3, .62, .08], .25], [[1.1, .1, .02], 1]], [[1, 0], [.9, .6], [0, 1]]));
  sparks.addBehavior(new SizeOverLife(curve(1, .9, .6, .15)));
  sets.sparks = [sparks];

  // Mist: large, faint, slow, pushed around by a noise field.
  const mist = new ParticleSystem({...common, startLife: new IntervalValue(2.6, 4.6), startSpeed: new IntervalValue(.02, .22),
    startSize: new IntervalValue(.3, .75), emissionOverTime: new ConstantValue(4), emissionOverDistance: new ConstantValue(30),
    shape: new SphereEmitter({radius: .16, thickness: 1}), material: glow(soft), renderMode: RenderMode.BillBoard});
  mist.addBehavior(new Noise(new ConstantValue(.35), new ConstantValue(.5)));
  mist.addBehavior(fade([[[.7, 1.3, 1.15], 0], [[.2, .68, .75], .4], [[.1, .22, .6], 1]], [[0, 0], [.2, .12], [.12, .6], [0, 1]]));
  mist.addBehavior(new SizeOverLife(curve(.45, 1, 1.5, 1.9)));
  const motes = new ParticleSystem({...common, startLife: new IntervalValue(1.8, 3.8), startSpeed: new IntervalValue(.05, .3),
    startSize: new IntervalValue(.018, .05), emissionOverTime: new ConstantValue(6), emissionOverDistance: new ConstantValue(34),
    shape: new SphereEmitter({radius: .22, thickness: 1}), material: glow(hard), renderMode: RenderMode.BillBoard});
  motes.addBehavior(new Noise(new ConstantValue(.8), new ConstantValue(.9)));
  motes.addBehavior(fade([[[2, 2.8, 2.5], 0], [[.6, 1.5, 1.4], 1]], [[0, 0], [1, .15], [0, 1]]));
  sets.mist = [mist, motes];

  // Ribbons: a few long-lived particles that chase the object. Each draws the
  // path it took, so the group reads as streamers.
  const ribbons = new ParticleSystem({...common, startLife: new IntervalValue(3.5, 6), startSpeed: new IntervalValue(.2, .8),
    startSize: new IntervalValue(.018, .07), emissionOverTime: new ConstantValue(6),
    shape: new SphereEmitter({radius: .12, thickness: 1}), material: glow(hard), renderMode: RenderMode.Trail,
    rendererEmitterSettings: {startLength: new ConstantValue(80)}});
  ribbons.addBehavior(new Follow(target));
  ribbons.addBehavior(fade([[[1.5, .8, 1.05], 0], [[1.2, .26, .72], .5], [[.4, .2, 1], 1]], [[0, 0], [.75, .1], [.65, .75], [0, 1]]));
  ribbons.addBehavior(new WidthOverLength(curve(0, .02, .035, .042)));
  sets.ribbons = [ribbons];
  return sets;
}

// The path the object follows by itself. Closed and smooth, so it never jumps.
export function pathAt(t, out = new Vector3()) {
  return out.set(Math.sin(t * .82) * 2.7, Math.sin(t * 1.64 + .6) * .62 + .12, Math.cos(t * .41) * 1.25);
}
