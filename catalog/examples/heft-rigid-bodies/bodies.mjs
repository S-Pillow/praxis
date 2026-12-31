// Solid things with weight, grip and bounce. Original Praxis code.
// Everything here is physics and plain data; scene.mjs draws it.

// Density in kg per cubic metre, close to the real materials. `grip` is the friction
// coefficient and `bounce` the share of speed kept after a hit. Both are tuned by eye.
export const MATERIALS = {
  steel: {density: 7800, grip: .45, bounce: .12},
  wood: {density: 620, grip: .5, bounce: .28},
  rubber: {density: 1150, grip: 1, bounce: .82},
  ice: {density: 917, grip: .02, bounce: .06},
};
export const GRAVITY = {earth: 9.81, moon: 1.62, none: 0};
export const ROOM = {x: 6.2, z: 2.6, top: 9};

// Letters as upright rectangles [centre x, centre y, half width, half height], one unit tall.
// They are the collision shape. TRACE below is the same letter as one outline, for drawing.
export const LETTERS = {
  H: [[-.31, 0, .12, .5], [.31, 0, .12, .5], [0, 0, .19, .11]],
  E: [[-.23, 0, .12, .5], [.11, .39, .22, .11], [.08, 0, .19, .11], [.11, -.39, .22, .11]],
  F: [[-.2, 0, .15, .5], [.14, .39, .19, .11], [.11, .02, .16, .11]], // wide stem: with a thin one an F falls over
  T: [[0, .39, .37, .11], [0, -.11, .12, .39]],
};
export const TRACE = {
  H: [[-.43, -.5], [-.19, -.5], [-.19, -.11], [.19, -.11], [.19, -.5], [.43, -.5], [.43, .5], [.19, .5], [.19, .11], [-.19, .11], [-.19, .5], [-.43, .5]],
  E: [[-.35, -.5], [.33, -.5], [.33, -.28], [-.11, -.28], [-.11, -.11], [.27, -.11], [.27, .11], [-.11, .11], [-.11, .28], [.33, .28], [.33, .5], [-.35, .5]],
  F: [[-.35, -.5], [-.05, -.5], [-.05, -.09], [.27, -.09], [.27, .13], [-.05, .13], [-.05, .28], [.33, .28], [.33, .5], [-.35, .5]],
  T: [[-.12, -.5], [.12, -.5], [.12, .28], [.37, .28], [.37, .5], [-.37, .5], [-.37, .28], [-.12, .28]],
};
export const LETTER_SIZE = 2.1, LETTER_DEPTH = .62;

const S = LETTER_SIZE;
// `at` is where each thing starts: the letters stand and spell the word, the rest falls in.
export const CAST = [
  {name: 'H', kind: 'letter', material: 'steel', at: [-3.75, 1.06, 0], turn: 0},
  {name: 'E', kind: 'letter', material: 'wood', at: [-1.35, 1.06, 0], turn: 0},
  {name: 'F', kind: 'letter', material: 'rubber', at: [.95, 1.06, 0], turn: 0},
  {name: 'T', kind: 'letter', material: 'ice', at: [3.2, 1.06, 0], turn: 0},
  {name: 'ball', kind: 'ball', size: .42, material: 'rubber', at: [-5.3, 3.4, 1.2], turn: 0},
  {name: 'ball', kind: 'ball', size: .34, material: 'steel', at: [2.2, 1.6, 1.6], turn: 0},
  {name: 'block', kind: 'block', size: .36, material: 'ice', at: [-2.5, 2.2, 1.5], turn: .5},
  {name: 'block', kind: 'block', size: .45, material: 'wood', at: [5.3, 2.4, -.9], turn: .3},
  {name: 'block', kind: 'block', size: .33, material: 'wood', at: [-.1, 2.8, 1.6], turn: .8},
];
// Heights for dropping everything again, one after another.
export const dropHeight = i => 3.4 + i * 1.15;

export function shapesOf(R, item) {
  if (item.kind === 'ball') return [R.ColliderDesc.ball(item.size)];
  if (item.kind === 'block') return [R.ColliderDesc.cuboid(item.size, item.size, item.size)];
  return LETTERS[item.name].map(([x, y, w, h]) => R.ColliderDesc.cuboid(w * S, h * S, LETTER_DEPTH / 2).setTranslation(x * S, y * S, 0));
}
// How two different surfaces combine is a choice. Here the slippier grip and the livelier
// bounce win, so ice slides on everything and rubber bounces off everything.
export function addBody(R, world, item) {
  const m = MATERIALS[item.material], half = item.turn / 2;
  const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...item.at)
    .setRotation({x: 0, y: 0, z: Math.sin(half), w: Math.cos(half)}).setCcdEnabled(true).setAngularDamping(.15));
  for (const shape of shapesOf(R, item)) world.createCollider(shape.setDensity(m.density)
    .setFriction(m.grip).setFrictionCombineRule(R.CoefficientCombineRule.Min)
    .setRestitution(m.bounce).setRestitutionCombineRule(R.CoefficientCombineRule.Max), body);
  return body;
}
// A floor you can see and walls you cannot, so nothing thrown is ever lost.
export function addRoom(R, world) {
  const {x, z, top} = ROOM, t = 1;
  const wall = (hx, hy, hz, px, py, pz, grip) => world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(px, py, pz).setFriction(grip).setRestitution(0));
  const floor = wall(x + 2 * t, t, z + 2 * t, 0, -t, 0, 1);
  for (const s of [-1, 1]) { wall(t, top, z + 2 * t, s * (x + t), top - t, 0, .1); wall(x + 2 * t, top, t, 0, top - t, s * (z + t), .1); }
  wall(x + 2 * t, t, z + 2 * t, 0, 2 * top - t, 0, .1);
  return floor;
}
// The most force a visitor's hand has, in newtons. It lifts anything here on Earth except
// the steel H, which only drags. On the Moon the H comes up too.
export const STRENGTH = 60000;

// Tilting the room is the same as swinging gravity the other way, and far steadier.
export const gravityFor = (strength, tilt) => ({x: Math.sin(tilt) * strength, y: -Math.cos(tilt) * strength, z: 0});
export function setGravity(sim, strength, tilt = 0) { sim.world.gravity = gravityFor(strength, tilt); sim.wake(); }

// A thump from below: the same change of speed for everything, plus a little spin.
export function kick(bodies, speed = 5.5) {
  bodies.forEach((b, i) => {
    const m = b.mass(), side = Math.sin(i * 2.4 + 1);
    b.applyImpulse({x: side * m, y: speed * m, z: Math.cos(i * 1.7) * .4 * m}, true);
    const v = b.angvel(); b.setAngvel({x: v.x + Math.cos(i) * .8, y: v.y, z: v.z - side * 1.6}, true);
  });
}
export const weigh = kg => kg >= 1000 ? (kg / 1000).toFixed(1) + ' tonnes' : Math.round(kg) + ' kg';
