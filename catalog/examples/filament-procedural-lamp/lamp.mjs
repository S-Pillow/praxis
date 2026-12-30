// FILAMENT: a jointed desk lamp built entirely from a short list of numbers.
// Original Praxis code. No DOM or renderer is needed to use this file.
//
//   const lamp = buildLamp({...DEFAULTS, shadeWidth: .2});
//   scene.add(lamp.root); lamp.pose({bend: 70}); lamp.dispose();
//
// Units are metres and degrees. Each named part is its own object, and each joint is
// a real pivot, so parts can be moved, recolored or replaced one at a time.
import {Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, Quaternion, Vector3} from 'three';
import {coil, finish, measure, plate, random, rounded, swept, turned} from '../shared-object-kit/shapes.mjs';

export const DEFAULTS = {baseWidth: .19, armLength: .27, reach: .25, rod: .0045, shadeWidth: .165, shadeDepth: .15, flare: .55, knobTeeth: 14, color: '#d99a1c'};
export const LIMITS = {baseWidth: [.12, .26], armLength: [.18, .38], reach: [.14, .36], rod: [.003, .008], shadeWidth: [.1, .26], shadeDepth: [.09, .22], flare: [0, 1], knobTeeth: [6, 24]};
export const POSE = {turn: 0, lean: 18, bend: 82, tilt: 36};
export const POSE_LIMITS = {turn: [-180, 180], lean: [-30, 50], bend: [10, 130], tilt: [-30, 80]};
export const COLORS = ['#d99a1c', '#b8321f', '#2f6b54', '#e6e1d6', '#22384f'];
// kg per cubic metre. The shade is treated as the solid shell that is drawn.
const DENSITY = {iron: 7200, brass: 8500, steel: 7850, enamel: 2700, glass: 400, rubber: 1100};
const UP = new Vector3(0, 1, 0), rad = d => d * Math.PI / 180;

export function checked(spec) {
  const s = {...DEFAULTS, ...spec};
  for (const [k, [low, high]] of Object.entries(LIMITS)) if (!(s[k] >= low && s[k] <= high)) throw new RangeError(`${k} must be between ${low} and ${high}`);
  s.knobTeeth = Math.round(s.knobTeeth); return s;
}

// A different lamp for every seed, limited to ones that stand up in the default pose.
export function fromSeed(seed) {
  const next = random(seed);
  for (let tries = 0; tries < 60; tries++) {
    const spec = {};
    for (const [k, [low, high]] of Object.entries(LIMITS)) { const v = low + (high - low) * (.1 + .8 * next()); spec[k] = k === 'knobTeeth' ? Math.round(v) : +v.toFixed(k === 'rod' ? 4 : 3); }
    spec.color = COLORS[Math.floor(next() * COLORS.length)];
    const lamp = buildLamp(spec), stands = lamp.balance().margin > .012; lamp.dispose();
    if (stands) return spec;
  }
  return {...DEFAULTS};
}

export function buildLamp(input) {
  const spec = checked(input), {baseWidth, armLength, reach, rod, shadeWidth, shadeDepth} = spec, geometries = [];
  const materials = {
    enamel: new MeshPhysicalMaterial({color: spec.color, roughness: .42, clearcoat: .8, clearcoatRoughness: .18}),
    iron: new MeshStandardMaterial({color: 0x23272b, roughness: .62, metalness: .35}),
    brass: new MeshStandardMaterial({color: 0xc79a4b, roughness: .3, metalness: 1}),
    steel: new MeshStandardMaterial({color: 0xb9bfc4, roughness: .26, metalness: 1}),
    rubber: new MeshStandardMaterial({color: 0x17191b, roughness: .85}),
    glass: new MeshStandardMaterial({color: 0xfff3dc, roughness: .5, emissive: 0xffc071, emissiveIntensity: 1}),
  };
  for (const [name, m] of Object.entries(materials)) m.name = name;
  const weights = []; // [mesh, mass, local centre], for the balance check
  const part = (name, solid, material, parent, crease) => {
    const geometry = finish(solid, crease), mesh = new Mesh(geometry, materials[material]), {volume, centre} = measure(solid);
    geometries.push(geometry); mesh.name = name; mesh.castShadow = material !== 'glass'; mesh.receiveShadow = true; parent.add(mesh);
    weights.push([mesh, volume * DENSITY[material], centre]); return mesh;
  };
  const joint = (name, parent, x, y, z) => { const g = new Group(); g.name = name; g.position.set(x, y, z); parent.add(g); return g; };
  const root = new Group(); root.name = 'lamp';

  // Base: one turned casting. Everything above it hangs from the joints.
  const R = baseWidth / 2, top = .034, hip = top + .03;
  part('base', turned(rounded([[0, 0], [R - .002, 0, .002], [R, .004, .003], [R, .013, .006], [R * .8, .02, .02], [.026, .024, .012], [.02, top, .003], [0, top]]), {segments: 80}), 'iron', root);
  part('foot-ring', turned(rounded([[R - .001, .0055, .001], [R + .0015, .007, .0015], [R - .001, .0085, .001]], {closed: true, steps: 3}), {segments: 80, closed: true}), 'brass', root);
  const swivel = joint('swivel', root, 0, top, 0);
  part('post', turned(rounded([[0, 0], [.012, 0, .002], [.012, .008, .003], [.0075, .012, .002], [.0075, .022, .002], [0, .022]]), {segments: 32}), 'brass', swivel);

  // A joint is two cheeks, a pin and a toothed knob, all centred on the pivot.
  const gap = .013, disc = (r, n = 28) => Array.from({length: n}, (_, i) => [Math.cos(i / n * 2 * Math.PI) * r, Math.sin(i / n * 2 * Math.PI) * r]);
  const teeth = Array.from({length: spec.knobTeeth * 6}, (_, i) => { const a = i / (spec.knobTeeth * 6) * 2 * Math.PI, r = .0125 + .0013 * Math.cos(a * spec.knobTeeth); return [Math.cos(a) * r, Math.sin(a) * r]; });
  const hinge = (name, at) => {
    for (const side of [-1, 1]) part(`${name}-cheek-${side < 0 ? 'left' : 'right'}`, plate(disc(.0145), .003, {bevel: .0007}), 'steel', at).position.z = side * (gap + .0035);
    const pin = part(`${name}-pin`, turned(rounded([[0, -.021], [.0035, -.021, .001], [.0035, .021, .001], [0, .021]]), {segments: 20}), 'brass', at); pin.rotation.x = Math.PI / 2;
    part(`${name}-knob`, plate(teeth, .008, {bevel: .001}), 'brass', at, 28).position.z = gap + .0125;
  };
  const rods = (name, at, length) => { for (const side of [-1, 1]) part(`${name}-rod-${side < 0 ? 'left' : 'right'}`, swept([new Vector3(0, 0, side * gap * .6), new Vector3(0, length, side * gap * .6)], rod, {sides: 16}), 'steel', at); };

  const shoulder = joint('shoulder', swivel, 0, hip - top, 0); hinge('shoulder', shoulder); rods('lower', shoulder, armLength);
  const elbow = joint('elbow', shoulder, 0, armLength, 0); hinge('elbow', elbow); rods('upper', elbow, reach);
  const wrist = joint('wrist', elbow, 0, reach, 0); hinge('wrist', wrist);

  // Shade: a hollow turned shell. The outside is listed upward, then the inside downward.
  const W = shadeWidth / 2, neck = .021, wall = .0016, H = shadeDepth, curve = 14;
  const wallAt = t => neck + (W - neck) * (1 - Math.pow(t, 1 + spec.flare * 2.2)) * (1 - .18 * spec.flare * Math.sin(t * Math.PI));
  const shell = Array.from({length: curve + 1}, (_, i) => { const t = i / curve; return [wallAt(t), -H + t * H]; });
  // Step inward square to the surface, so the wall is the same thickness everywhere.
  const inside = shell.map(([r, y], i) => { const a = shell[Math.max(0, i - 1)], b = shell[Math.min(curve, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [r - (b[1] - a[1]) / l * wall, y + (b[0] - a[0]) / l * wall]; }).reverse();
  const head = joint('head', wrist, 0, 0, 0), crown = -.03;
  part('shade', turned([...shell, ...inside], {segments: 72, closed: true}), 'enamel', head, 40).position.y = crown;
  const lip = -H, edge = shell[0][0];
  part('shade-rim', turned(rounded([[edge - .003, lip - .001, .001], [edge + .0014, lip - .001, .0012], [edge + .0014, lip + .002, .0012], [edge - .003, lip + .002, .001]], {closed: true, steps: 3}), {segments: 72, closed: true}), 'brass', head).position.y = crown;
  part('socket', turned(rounded([[0, -.052], [.0135, -.052, .002], [.0135, -.012, .003], [neck + .0015, -.006, .002], [neck + .0015, .004, .003], [.009, .008, .004], [.0075, .024, .002], [0, .024]]), {segments: 40}), 'brass', head).position.y = crown;
  const B = Math.min(.024, W * .42), bulbTop = crown - .05, bulbY = bulbTop - B * 1.75;
  part('bulb', turned([[0, -B], ...Array.from({length: 13}, (_, i) => { const a = -Math.PI / 2 + (i + 1) / 14 * Math.PI * .86; return [Math.cos(a) * B, Math.sin(a) * B]; }), [.0095, B * 1.2], [.0095, B * 1.8], [0, B * 1.8]], {segments: 32}), 'glass', head).position.y = bulbY;
  const glow = new Object3D(); glow.name = 'light-position'; glow.position.y = bulbY; head.add(glow); // put your own light here

  // Two springs hold the lower arm up. They stretch as the arm leans.
  const lug = new Vector3(-.03, -.016, 0), grip = armLength * .46, rest = .1;
  const lugs = part('spring-lug', plate(rounded([[-.036, -.022, .004], [.006, -.022, .004], [.006, -.008, .004], [-.036, -.01, .004]], {closed: true}), .008, {bevel: .0008}), 'steel', swivel); lugs.position.y = hip - top;
  const collar = part('spring-collar', plate(rounded([[-.009, -.005, .003], [.007, -.005, .003], [.007, .005, .003], [-.009, .005, .003]], {closed: true}), gap * 1.9, {bevel: .0008}), 'brass', shoulder); collar.position.y = grip;
  const springs = [-1, 1].map(side => { const s = part(`spring-${side < 0 ? 'left' : 'right'}`, swept(coil(.0048, rest, 15), .0008, {sides: 6}), 'steel', swivel); s.userData.side = side; return s; });

  // Cord: leaves the back of the base and settles on the table.
  const line = [[-R + .006, .008, 0], [-R - .03, .005, .004], [-R - .09, .0032, .03], [-R - .13, .0032, .1], [-R - .08, .0032, .17], [-R - .16, .0032, .25]].map(p => new Vector3(...p));
  part('cord', swept(smooth(line, 12), .003, {sides: 10}), 'rubber', root);

  const state = {...POSE};
  function pose(next = {}) {
    for (const [k, v] of Object.entries(next)) { const [low, high] = POSE_LIMITS[k] || []; if (low === undefined || !Number.isFinite(v)) throw new RangeError('unknown or invalid joint: ' + k); state[k] = Math.min(high, Math.max(low, v)); }
    swivel.rotation.y = rad(state.turn); shoulder.rotation.z = rad(state.lean); elbow.rotation.z = -rad(state.lean + state.bend);
    // The shade's own axis: straight down at tilt 0, whatever the arms are doing.
    wrist.rotation.z = rad(state.bend + state.tilt);
    const start = lug.clone(); start.y += hip - top;
    const end = new Vector3(-.006, grip, 0).applyAxisAngle(new Vector3(0, 0, 1), rad(state.lean)); end.y += hip - top;
    for (const s of springs) {
      const z = s.userData.side * .0075, along = end.clone().sub(start), length = along.length();
      s.position.set(start.x, start.y, z); s.quaternion.copy(new Quaternion().setFromUnitVectors(UP, along.normalize())); s.scale.set(1, length / rest, 1);
    }
    return state;
  }

  // Slide the parts apart to show how it goes together. 0 is assembled, 1 is fully open.
  const home = {swivel: swivel.position.clone(), shoulder: shoulder.position.clone(), elbow: elbow.position.clone(), wrist: wrist.position.clone(), head: head.position.clone()};
  const parts = new Map(weights.map(([m]) => [m, m.position.clone()]));
  function explode(amount) {
    const a = Math.min(1, Math.max(0, amount));
    swivel.position.y = home.swivel.y + a * .05; shoulder.position.y = home.shoulder.y + a * .05; elbow.position.y = home.elbow.y + a * .05; wrist.position.y = home.wrist.y + a * .05; head.position.y = home.head.y - a * .04;
    for (const [m, p] of parts) {
      if (/^spring-(left|right)$/.test(m.name)) { m.visible = a === 0; continue; }
      const far = /knob$/.test(m.name) ? .06 : /pin$/.test(m.name) ? .1 : /cheek-right$/.test(m.name) ? .03 : /cheek-left$/.test(m.name) ? -.03 : 0;
      m.position.z = p.z + a * far;
      m.position.y = p.y + a * ({'shade-rim': -.05, bulb: -.07, socket: .03, 'foot-ring': .03}[m.name] || 0);
    }
  }

  // Would it stand? Compares the centre of mass with the edge of the base.
  // An estimate for even-density parts on a level table, not an engineering check.
  function balance() {
    root.updateMatrixWorld(true);
    const back = root.matrixWorld.clone().invert(), centre = new Vector3(); let mass = 0;
    for (const [m, kg, c] of weights) { if (m.name === 'cord') continue; mass += kg; centre.addScaledVector(c.clone().applyMatrix4(m.matrixWorld).applyMatrix4(back), kg); }
    centre.divideScalar(mass); return {mass, centre, margin: R - Math.hypot(centre.x, centre.z)};
  }

  pose();
  return {root, spec, materials, glow, pose, explode, balance, state, parts: weights.map(([m]) => m), dispose() { for (const g of geometries) g.dispose(); for (const m of Object.values(materials)) m.dispose(); root.removeFromParent(); }};
}

// Even curve through a list of points (Catmull-Rom).
function smooth(p, per) {
  const out = [], at = i => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < per; k++) {
    const t = k / per, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push(new Vector3(...['x', 'y', 'z'].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))));
  }
  out.push(p[p.length - 1].clone()); return out;
}
