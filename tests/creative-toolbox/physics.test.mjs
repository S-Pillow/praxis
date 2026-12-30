// The physics samples checked against pencil-and-paper answers, using the shipped library bytes. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {register} from 'node:module';

const base = new URL('../../catalog/examples/', import.meta.url), at = p => new URL(p, base).href;
const MAP = Object.fromEntries(['core', 'generators', 'wasm'].map(n => ['@recast-navigation/' + n, at(`atrium-walkable-gallery/lib/recast-${n}.mjs`)]));
register('data:text/javascript,' + encodeURIComponent(`const m=${JSON.stringify(MAP)};export async function resolve(s,c,n){return m[s]?{url:m[s],shortCircuit:true}:n(s,c)}`));
const {loadPhysics, Simulation, Hand} = await import(at('shared-rapier-0-21/stage.mjs'));
const B = await import(at('heft-rigid-bodies/bodies.mjs')), M = await import(at('tether-balanced-mobile/mobile.mjs'));
const G = await import(at('atrium-walkable-gallery/gallery.mjs')), W = await import(at('atrium-walkable-gallery/walk.mjs'));
const R = await loadPhysics(); await W.loadRoutes();

const near = (a, b, tolerance, note) => assert.ok(Math.abs(a - b) <= tolerance, `${note}: ${a} vs ${b}`);
// Stands in for a Three.js object.
const prop = () => { const q = {copy: () => q, slerp: () => q, clone: () => q}; return {position: {copy() {}, set(x, y, z) { this.at = [x, y, z]; }}, quaternion: q}; };
const run = (sim, seconds, each) => { for (let i = Math.round(seconds / sim.step); i--;) { sim.tick(); each?.(); } };

test('library and notice bytes are the reviewed ones', () => {
  const pins = JSON.parse(fs.readFileSync(new URL('./physics-libraries.json', import.meta.url)));
  for (const [path, sha] of Object.entries(pins.blobs)) { const b = fs.readFileSync(new URL(path, base)); assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'), sha, path); }
  assert.equal(R.version(), '0.21.0');
});

// ---- HEFT ----
const room = (gravity, tilt, items) => { const sim = new Simulation(R); B.addRoom(R, sim.world); const bodies = items.map(i => sim.link(B.addBody(R, sim.world, i), prop())); B.setGravity(sim, gravity, tilt); return {sim, bodies}; };
test('HEFT: the drawn letters and the solid letters are the same shape', () => {
  for (const [name, boxes] of Object.entries(B.LETTERS)) {
    const t = B.TRACE[name], area = Math.abs(t.reduce((s, [x, y], i) => { const [u, v] = t[(i + 1) % t.length]; return s + x * v - u * y; }, 0)) / 2;
    near(boxes.reduce((s, [, , w, h]) => s + 4 * w * h, 0), area, .02, name);
    for (const f of [0, 1]) for (const pick of [Math.min, Math.max]) near(pick(...boxes.flatMap(b => [b[f] - b[f + 2], b[f] + b[f + 2]])), pick(...t.map(p => p[f])), 1e-9, name + ' edges');
  }
});
test('HEFT: a dropped rubber ball rebounds to bounce squared times the drop', () => {
  const size = .42, drop = 2, {sim, bodies: [ball]} = room(9.81, 0, [{kind: 'ball', size, material: 'rubber', at: [0, drop + size, 0], turn: 0}]);
  let hit = false, top = 0; run(sim, 2, () => { const v = ball.linvel().y; if (v > .5) hit = true; if (hit) top = Math.max(top, ball.translation().y - size); });
  near(top, B.MATERIALS.rubber.bounce ** 2 * drop, .06, 'rebound');
});
test('HEFT: a block slides only when the slope is steeper than its grip', () => {
  const slides = (material, slope) => { const {sim, bodies: [b]} = room(9.81, 0, [{kind: 'block', size: .4, material, at: [-3, .4, 0], turn: 0}]); run(sim, .5); B.setGravity(sim, 9.81, Math.atan(slope)); const x = b.translation().x; run(sim, 1); return b.translation().x - x > .1; };
  for (const material of ['steel', 'wood']) { const {grip} = B.MATERIALS[material]; assert.equal(slides(material, grip * .93), false, material); assert.equal(slides(material, grip * 1.07), true, material); }
  assert.equal(slides('ice', .06), true, 'ice');
});
test('HEFT: the word stands, the hand lifts what it should, and nothing escapes', () => {
  const {sim, bodies} = room(9.81, 0, B.CAST); run(sim, 4);
  for (let i = 0; i < 4; i++) near(bodies[i].translation().y, 1.05, .02, B.CAST[i].name + ' upright');
  sim.settle(20); assert.ok(sim.resting, 'comes to rest');
  const lifted = (i, g) => { const {sim, bodies} = room(g, 0, [{...B.CAST[i], at: [0, 1.06, 0]}]), hand = new Hand(sim, {strength: B.STRENGTH}), p = bodies[0].translation(); hand.take(bodies[0], {x: p.x, y: p.y + .5, z: p.z}); hand.target.y += 2; run(sim, 5); return bodies[0].translation().y - p.y; };
  assert.ok(lifted(0, 9.81) < .1, 'steel stays down on Earth'); near(lifted(0, 1.62), 2, .1, 'steel lifts on the Moon'); near(lifted(1, 9.81), 2, .05, 'wood lifts on Earth');
  for (let k = 0; k < 6; k++) { B.kick(bodies, 9); run(sim, 1.2, () => bodies.forEach((b, i) => { const p = b.translation(); assert.ok(Math.abs(p.x) < B.ROOM.x + .3 && Math.abs(p.z) < B.ROOM.z + .3 && p.y > -.1, `${B.CAST[i].name} stays in`); })); }
});
test('the same time passes on slow and fast screens', () => {
  const end = fps => { const {sim, bodies} = room(9.81, .1, B.CAST); for (let i = 0; i < 2 * fps; i++) sim.advance(1 / fps); while (sim.time < 2 - 1e-6) sim.tick(); return [sim.time, ...bodies.flatMap(b => Object.values(b.translation()))]; };
  const slow = end(30); assert.deepEqual(end(60).map(v => v.toFixed(5)), slow.map(v => v.toFixed(5))); assert.deepEqual(end(144).map(v => v.toFixed(5)), slow.map(v => v.toFixed(5)));
});

// ---- TETHER ----
const RODS = ['top rod', 'second rod', 'third rod', 'lowest rod'];
const hung = (design = M.DESIGN) => { const sim = new Simulation(R, {iterations: 8}), mobile = M.buildMobile(R, sim, design, {top: {x: 0, y: 8, z: 0}}); return {sim, mobile}; };
const calm = ({sim, mobile}, seconds = 25) => { for (const p of mobile.pieces) p.body.setLinearDamping(1.5); run(sim, seconds); };
test('TETHER: every rod hangs level', () => { const m = hung(); calm(m, 8); for (const r of RODS) near(m.mobile.tilt(r), 0, .004, r); });
test('TETHER: a changed weight leans the rod by the angle the sums give, and moving the hooks levels it', () => {
  for (const k of [.8, 1.25]) {
    const m = hung(); m.mobile.setLoad('Red leaf', k); calm(m);
    near(m.mobile.tilt('top rod'), M.tipOf(m.mobile.by('top rod').node, n => M.massOf(M.reweigh(n, {'Red leaf': k}))), .01, 'lean at ' + k);
    const again = hung(M.reweigh(M.DESIGN, {'Red leaf': k})); calm(again, 8); near(again.mobile.tilt('top rod'), 0, .004, 'level again');
  }
});
test('TETHER: cords never stretch in a strong wind, and a cut piece falls', () => {
  const {sim, mobile} = hung(); sim.beforeStep.add(M.breeze(mobile, () => 2.2));
  let worst = 0; run(sim, 20, () => { for (const c of mobile.cords) { const [a, b] = mobile.ends(c); worst = Math.max(worst, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) - c.length); } });
  assert.ok(worst < .004, 'stretch ' + worst);
  const disc = mobile.by('Yellow disc'), y = disc.body.translation().y; assert.ok(mobile.cut(mobile.cords.find(c => c.piece === disc))); assert.equal(mobile.cut(mobile.cords.find(c => c.piece === disc)), false);
  run(sim, .5); assert.ok(y - disc.body.translation().y > .8, 'falls'); assert.equal(mobile.held(disc), false); assert.ok(mobile.held(mobile.by('Blue disc')));
  mobile.cut(mobile.cords[0]); assert.ok(mobile.pieces.every(p => !mobile.held(p)));
});

// ---- ATRIUM ----
const places = G.WORKS.map(w => ({x: w.stand[0], y: w.id === 'arc' ? G.TERRACE : 0, z: w.stand[1], look: {x: w.at[0], z: w.at[2]}}));
test('ATRIUM: every work can be reached, and closing doors changes or ends the route', () => {
  const length = closed => { const f = W.mapFloor(G.triangles(closed)), r = places.map(p => { const path = f.route(G.ENTRY, p); return path && W.lengthOf(path); }); f.dispose(); return r; };
  const open = length([]), west = [0, 1], east = [2, 3, 4, 5]; assert.ok(open.every(Boolean));
  const noSouth = length(['south']); for (const i of [2, 4]) assert.ok(noSouth[i] > open[i] + 1, G.WORKS[i].title + ' is further');
  const none = length(['north', 'south']); for (const i of west) assert.ok(none[i]); for (const i of east) assert.equal(none[i], null, G.WORKS[i].title);
});
test('ATRIUM: a solid person can walk every route the map gives, up steps and ramp', () => {
  const f = W.mapFloor(G.triangles()), world = new R.World({x: 0, y: -9.81, z: 0}); G.buildSolids(R, world); const w = new W.Walker(R, world, G.ENTRY);
  const go = path => { let k = 1, n = 0; while (k < path.length && n++ < 3000) { const p = w.feet, dx = path[k].x - p.x, dz = path[k].z - p.z, d = Math.hypot(dx, dz); if (d < .08) { k++; continue; } const s = Math.min(d, W.PERSON.pace / 60); w.move(dx / d * s, dz / d * s, 1 / 60); } return k === path.length; };
  for (const [i, p] of places.entries()) { w.put(G.ENTRY); assert.ok(go(f.route(G.ENTRY, p)), G.WORKS[i].title); near(w.feet.y, p.y, .03, 'height at ' + G.WORKS[i].title); }
  for (const start of [{x: G.RAMP.x, y: 0, z: 2}, {x: 4.3, y: 0, z: -5.2}]) { const p = {x: 9.5, y: G.TERRACE, z: -4}; w.put(start); assert.ok(go(f.route(start, p))); near(w.feet.y, G.TERRACE, .03, 'climbed'); }
  w.put(G.ENTRY); for (let i = 0; i < 600; i++) w.move(-.03, .01, 1 / 60); assert.ok(w.feet.x > -12.6 + W.PERSON.radius && w.feet.z < 8.2 - W.PERSON.radius, 'walls hold');
  const doors = G.buildSolids(R, world); doors.south.setEnabled(true); w.put({x: -4, y: 0, z: 4.6}); for (let i = 0; i < 300; i++) w.move(.03, 0, 1 / 60); assert.ok(w.feet.x < -2, 'a closed door holds');
});
test('ATRIUM: visitors keep moving, keep apart and stay on their side of closed doors', () => {
  const starts = Array.from({length: 8}, (_, i) => { const p = places[i % 6]; return {x: p.x + Math.cos(i * 2.4) * .7, y: p.y, z: p.z + Math.sin(i * 2.4) * .7, goal: i % 6, wait: i % 2}; });
  const f = W.mapFloor(G.triangles()), v = new W.Visitors(f, {places, starts, you: G.ENTRY}), seen = new Set; let close = 9;
  for (let i = 0; i < 60 * 60; i++) { v.update(1 / 60); if (i < 300) continue; const a = v.people.map(p => p.agent.position()); a.forEach((p, j) => { seen.add(j + ':' + v.people[j].goal); for (const q of a.slice(j + 1)) close = Math.min(close, Math.hypot(p.x - q.x, p.z - q.z)); }); }
  assert.ok(seen.size > 20, 'visits ' + seen.size); assert.ok(close > W.PERSON.radius * 1.5, 'closest ' + close);
  const shut = W.mapFloor(G.triangles(['north', 'south'])), w = new W.Visitors(shut, {places, starts: v.snapshot(), you: G.ENTRY}), side = w.people.map(p => p.agent.position().x > -2);
  let walked = 0; for (let i = 0; i < 60 * 40; i++) { w.update(1 / 60); w.people.forEach((p, j) => { const u = p.agent.velocity(); walked += Math.hypot(u.x, u.z) / 60; assert.equal(p.agent.position().x > -2, side[j]); }); }
  assert.ok(walked > 20, 'still strolling: ' + walked);
});
