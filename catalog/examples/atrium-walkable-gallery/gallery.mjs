// One floor plan that becomes the picture, the walls you bump into and the routes people
// take. Change a line here and all three change together. Original Praxis code.
// Metres. x runs west to east, z north to south, y is up.

// [name, centre x, centre z, width x, width z, bottom, top, color]
export const EYE = 1.6, TERRACE = .6;
const H = 3.4;
export const PLAN = [
  ['floor', 0, 0, 26, 17, -.3, 0, 'stone'],
  ['north wall', 0, -8.4, 26, .4, 0, H, 'rose'], ['south wall', 0, 8.4, 26, .4, 0, 1, 'clay'],
  ['west wall', -12.8, 0, .4, 17, 0, H, 'ochre'], ['east wall', 12.8, 0, .4, 17, 0, H, 'violet'],
  // The dividing wall has two doorways, at z = -5 and z = 4.6.
  ['divider north', -2, -7.35, .4, 1.7, 0, H, 'rose'], ['divider middle', -2, -.2, .4, 6.6, 0, H, 'rose'], ['divider south', -2, 7.05, .4, 2.3, 0, H, 'rose'],
  ['screen', 5.2, 3.3, 6, .4, 0, H, 'ochre'],
  // A terrace in the north east: steps on its west side, a ramp on its south.
  ['terrace', 9.3, -5.2, 6.6, 6, 0, TERRACE, 'pale'],
  ...[0, 1, 2].map(i => ['step', 5.85 - i * .3, -5.2, .3, 3, 0, TERRACE * (3 - i) / 4, 'pale']),
  ['pool', -7.4, .6, 4.2, 2.6, 0, .32, 'water'], ['bench', 2.2, -1.2, 2.2, .6, 0, .45, 'clay'],
  ['plinth', -7.4, 5.6, 1, 1, 0, .8, 'pale'], ['plinth', 2.2, -5.4, 1.2, 1.2, 0, .5, 'pale'], ['plinth', 10.6, -6.4, 1, 1, TERRACE, TERRACE + .7, 'pale'],
].map(([name, x, z, w, d, from, to, color]) => ({name, x, z, w, d, from, to, color}));
export const RAMP = {x: 10.2, z: -.6, w: 2.2, d: 3.2, top: TERRACE}; // rises toward the north
export const DOORS = {
  north: {name: 'north door', x: -2, z: -5, w: .3, d: 3, from: 0, to: 2.8, color: 'violet'},
  south: {name: 'south door', x: -2, z: 4.6, w: .3, d: 2.6, from: 0, to: 2.8, color: 'violet'},
};
// `stand` is where to look from; the work is at `at`.
export const WORKS = [
  {id: 'tide', title: 'Tide table', note: 'Eleven bands, each a little later than the last.', at: [-7.4, 1.75, -8.18], stand: [-7.4, -4.9], hang: 'north', size: [3.6, 2.1]},
  {id: 'knot', title: 'Long way round', note: 'A bronze tube that takes the longest route back to where it began.', at: [-7.4, 1.5, 5.6], stand: [-9.6, 4.2]},
  {id: 'noon', title: 'Noon, twice', note: 'Two suns, painted to the same recipe. One looks warmer.', at: [5.2, 1.75, 3.08], stand: [5.2, .3], hang: 'north face', size: [3, 2.1]},
  {id: 'stack', title: 'Patience', note: 'Five stones. Nothing holds them but their weight.', at: [2.2, .5, -5.4], stand: [.4, -4.1]},
  {id: 'grid', title: 'Address book', note: 'A city drawn from memory, with the wrong turns left in.', at: [5.2, 1.75, 3.52], stand: [5.2, 6.4], hang: 'south face', size: [3.4, 2]},
  {id: 'arc', title: 'Almost a door', note: 'An arch for the highest floor. It frames whoever stands behind it.', at: [10.6, TERRACE + .7, -6.4], stand: [9, -4.4]},
];
export const ENTRY = {x: -11, y: 0, z: 6.6, heading: -.75};

const boxesFor = closed => [...PLAN, ...Object.entries(DOORS).filter(([k]) => closed.includes(k)).map(([, d]) => d)];

// Triangles for the route finder. Boxes become twelve triangles, the ramp a wedge.
export function triangles(closed = []) {
  const at = [], index = [];
  const solid = c => { const n = at.length / 3; for (const p of c) at.push(...p); for (const [a, b, d, e] of [[4, 5, 6, 7], [3, 2, 1, 0], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) index.push(n + a, n + b, n + d, n + a, n + d, n + e); };
  // Corner order: south-west, south-east, north-east, north-west; bottom, then top.
  const corners = (x, z, w, d, from, south, north = south) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].flatMap(([i, j]) => [[x + i * w / 2, from, z + j * d / 2]]).concat([[-1, 1, south], [1, 1, south], [1, -1, north], [-1, -1, north]].map(([i, j, y]) => [x + i * w / 2, y, z + j * d / 2]));
  for (const b of boxesFor(closed)) solid(corners(b.x, b.z, b.w, b.d, b.from, b.to));
  solid(corners(RAMP.x, RAMP.z, RAMP.w, RAMP.d, 0, .001, RAMP.top));
  return {at, index};
}

// The same plan as solid walls.
export function buildSolids(R, world) {
  const box = b => world.createCollider(R.ColliderDesc.cuboid(b.w / 2, (b.to - b.from) / 2, b.d / 2).setTranslation(b.x, (b.from + b.to) / 2, b.z));
  PLAN.forEach(box);
  const {x, z, w, d, top} = RAMP, hull = [];
  for (const s of [-1, 1]) hull.push(x + s * w / 2, 0, z + d / 2, x + s * w / 2, 0, z - d / 2, x + s * w / 2, top, z - d / 2);
  world.createCollider(R.ColliderDesc.convexHull(new Float32Array(hull)));
  const doors = Object.fromEntries(Object.entries(DOORS).map(([k, d]) => [k, box(d)]));
  for (const d of Object.values(doors)) d.setEnabled(false);
  return doors;
}
