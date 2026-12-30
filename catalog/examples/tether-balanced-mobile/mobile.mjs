// A hanging mobile built from rods, cords and flat shapes. Original Praxis code.
// Give it a tree; it works out where each rod must hang so the whole thing balances,
// then builds it from Rapier bodies joined by cords that can go slack and be cut.

export const LIFT = .42; // each rod is bowed: its hook sits this far above its ends.
// A straight rod would be balanced at any angle; the bow is what brings it back to level.
const ROD_MASS = .12;  // kg per metre
const ROD_CENTER = 2 / 3; // the center of a shallow bow sits about two thirds of the way down

// Sizes in metres, mass in kg. `cord` is the length of cord above a piece.
export const DESIGN = {
  cord: .55, span: 4.6, name: 'top rod',
  left: {cord: .5, shape: 'leaf', size: .92, mass: 1.5, color: 'red', name: 'Red leaf'},
  right: {
    cord: .62, span: 3.3, name: 'second rod',
    right: {cord: .4, shape: 'disc', size: .4, mass: .62, color: 'yellow', name: 'Yellow disc'},
    left: {
      cord: .66, span: 2.5, name: 'third rod',
      left: {cord: .42, shape: 'leaf', size: .56, mass: .6, color: 'black', name: 'Black leaf'},
      right: {
        cord: .6, span: 1.7, name: 'lowest rod',
        left: {cord: .4, shape: 'disc', size: .27, mass: .3, color: 'blue', name: 'Blue disc'},
        right: {cord: .62, shape: 'leaf', size: .4, mass: .34, color: 'red', name: 'Small red leaf'},
      },
    },
  },
};

export const massOf = n => n.span ? n.span * ROD_MASS + massOf(n.left) + massOf(n.right) : n.mass;

// The same design with some shapes made heavier or lighter: {'Red leaf': 1.4}.
export const reweigh = (n, times) => n.span ? {...n, left: reweigh(n.left, times), right: reweigh(n.right, times)} : {...n, mass: n.mass * (times[n.name] ?? 1)};

// Where to hang a rod so both sides pull equally: distance of the hook from the left end.
// Moments about the left end: hook * total = span * right + (span / 2) * rod.
export function hookOf(n) {
  const right = massOf(n.right), rod = n.span * ROD_MASS;
  return (n.span * right + n.span / 2 * rod) / (massOf(n.left) + right + rod);
}
// How far a rod tips, in radians (positive: right side down), when its loads change after
// it was hung. The hook stays put, so the rod turns until the pull is under the hook again.
export function tipOf(n, load = massOf) {
  const h = hookOf(n), l = load(n.left), r = load(n.right), rod = n.span * ROD_MASS;
  const across = r * (n.span - h) - l * h + rod * (n.span / 2 - h), down = (l + r) * LIFT + rod * LIFT * ROD_CENTER;
  return Math.atan2(across, down);
}

// Outline of a leaf or disc in its own plane, hung from its top point at (0, 0).
export function outline(n, points = 28) {
  const s = n.size;
  return Array.from({length: points}, (_, i) => {
    const a = i / points * Math.PI * 2;
    if (n.shape === 'disc') return [Math.sin(a) * s, -s + Math.cos(a) * s];
    // Leaf: an ellipse leaning to one side and drawn out toward the tip.
    const y = Math.cos(a), x = Math.sin(a) * (.62 + .2 * -y); return [(x + (1 - y) * .16) * s, (y - 1) * s];
  });
}
export const THICK = .035, AIR = .2; // metres, and how quickly swinging dies down

export function buildMobile(R, sim, design = DESIGN, {top = {x: 0, y: 0, z: 0}} = {}) {
  const {world} = sim, pieces = [], cords = [];
  const ceiling = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(top.x, top.y, top.z));
  const ZERO = {x: 0, y: 0, z: 0}, STILL = {x: 0, y: 0, z: 0, w: 1};

  function tie(from, a, to, b, length, piece) {
    // A rope joint only limits distance: the cord can go slack and never pushes.
    const joint = world.createImpulseJoint(R.JointData.rope(length, a, b), from, to, true);
    cords.push({joint, from, a, to, b, length, piece, cut: false});
  }
  // Sleep is off: these swing so slowly that the engine would freeze them mid-swing.
  function hang(n, from, anchor, x, y) {
    y -= n.cord;
    const desc = R.RigidBodyDesc.dynamic().setCanSleep(false).setLinearDamping(AIR).setAngularDamping(.55).setAdditionalSolverIterations(6);
    const piece = {node: n, name: n.name, load: 1}; pieces.push(piece);
    if (!n.span) {
      piece.body = world.createRigidBody(desc.setTranslation(top.x + x, y, top.z));
      const flat = new Float32Array(outline(n).flatMap(([px, py]) => [px, py, THICK / 2, px, py, -THICK / 2]));
      piece.collider = world.createCollider(R.ColliderDesc.convexHull(flat).setMass(n.mass).setFriction(.5).setRestitution(.25), piece.body);
      piece.area = Math.PI * n.size * n.size * (n.shape === 'disc' ? 1 : .62);
      return tie(from, anchor, piece.body, ZERO, n.cord, piece);
    }
    const hook = hookOf(n), m = n.span * ROD_MASS, spin = m * n.span * n.span / 12; piece.hook = hook;
    // The body's origin is the hook. Rods get weight but no collision, so nothing snags.
    piece.body = world.createRigidBody(desc.setTranslation(top.x + x, y, top.z)
      .setAdditionalMassProperties(m, {x: n.span / 2 - hook, y: -LIFT * ROD_CENTER, z: 0}, {x: m * .004, y: spin, z: spin}, STILL));
    // A small foot at each end gives a fallen rod something to land on.
    for (const end of [-hook, n.span - hook]) world.createCollider(R.ColliderDesc.ball(.03).setTranslation(end, -LIFT, 0).setDensity(0).setFriction(.6), piece.body);
    tie(from, anchor, piece.body, ZERO, n.cord, piece);
    hang(n.left, piece.body, {x: -hook, y: -LIFT, z: 0}, x - hook, y - LIFT);
    hang(n.right, piece.body, {x: n.span - hook, y: -LIFT, z: 0}, x + n.span - hook, y - LIFT);
  }
  hang(design, ceiling, ZERO, 0, top.y);

  const shapes = pieces.filter(p => !p.node.span), by = name => pieces.find(p => p.name === name);
  return {
    pieces, shapes, cords, ceiling, by,
    // Change what a shape weighs. The rods above it tip until they balance again.
    setLoad(name, times) { const p = by(name); p.load = times; p.collider.setMass(p.node.mass * times); p.body.wakeUp(); },
    cut(cord) { if (cord.cut) return false; cord.cut = true; world.removeImpulseJoint(cord.joint, true); sim.wake(); return true; },
    ends(cord) { return [place(cord.a, cord.from), place(cord.b, cord.to)]; },
    // True when a piece still hangs from the ceiling through uncut cords.
    held(piece) { for (let body = piece.body; body !== ceiling;) { const c = cords.find(c => c.to === body); if (!c || c.cut) return false; body = c.from; } return true; },
    tilt(name) { const q = by(name).body.rotation(), x = 1 - 2 * (q.y * q.y + q.z * q.z), y = 2 * (q.x * q.y + q.w * q.z), z = 2 * (q.x * q.z - q.w * q.y); return -Math.atan2(y, Math.hypot(x, z)); },
  };
}
export function place(p, body) {
  const q = body.rotation(), t = body.translation(), x = 2 * (q.y * p.z - q.z * p.y), y = 2 * (q.z * p.x - q.x * p.z), z = 2 * (q.x * p.y - q.y * p.x);
  return {x: t.x + p.x + q.w * x + q.y * z - q.z * y, y: t.y + p.y + q.w * y + q.z * x - q.x * z, z: t.z + p.z + q.w * z + q.x * y - q.y * x};
}

// Moving air pushes flat shapes along their face, hard when they face it and barely when
// they are edge-on. Slow overlapping waves make it wander; the same time gives the same air.
export function breeze(mobile, strength) {
  return (dt, time) => {
    const blow = strength(); if (!blow) return;
    for (const [i, p] of mobile.shapes.entries()) {
      const swing = time * .55 + i * .9, wind = {x: Math.sin(swing * .7) * .8, z: .55 + Math.sin(swing) * .75 + Math.sin(swing * 2.3 + i) * .3};
      const n = place({x: 0, y: 0, z: 1}, {rotation: () => p.body.rotation(), translation: () => ({x: 0, y: 0, z: 0})}), v = p.body.linvel();
      const facing = (wind.x * blow - v.x) * n.x - v.y * n.y + (wind.z * blow - v.z) * n.z, push = 1.1 * p.area * facing * dt;
      const at = place({x: p.node.size * .22, y: -p.node.size, z: 0}, p.body);
      p.body.applyImpulseAtPoint({x: n.x * push, y: n.y * push, z: n.z * push}, at, true);
    }
  };
}
