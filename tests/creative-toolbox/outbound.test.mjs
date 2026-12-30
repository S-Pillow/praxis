// OUTBOUND: the star list and the flight itself. The page is checked in outbound-browser.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {register} from 'node:module';
const base = new URL('../../catalog/examples/', import.meta.url), home = new URL('outbound-star-flight/', base), three = new URL('shared-three-r182/three.module.min.js', base).href;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(three)},format:'module',shortCircuit:true}:n(s,c)}
export async function load(u,c,n){return u.includes('/catalog/examples/')?n(u,{...c,format:'module'}):n(u,c)}`));
const T = await import(three), {createStarFlight, skyMatrix, plan, STOPS} = await import(new URL('flight.mjs', home)), {starTable, NAMES, PUBLISHED} = await import(new URL('stars.mjs', home));
const names = ['Betelgeuse', 'Bellatrix', 'Alnitak', 'Alnilam', 'Mintaka', 'Rigel', 'Saiph', 'Meissa'];
const pose = (flight, at, options) => { const c = new T.PerspectiveCamera(50, 1.6, .1, 100); flight.set(c, at, options); return c; };
const seen = (flight, c, name) => flight.where(name).project(c);

test('nothing is downloaded, and every section has a stop', () => {
  for (const f of fs.readdirSync(home)) if (!/\.(md|txt)$/.test(f)) assert.doesNotMatch(fs.readFileSync(new URL(f, home), 'utf8'), /\bfetch\(|TextureLoader|https?:/i, f);
  assert.equal((fs.readFileSync(new URL('index.html', home), 'utf8').match(/<section /g)).length, STOPS.length); assert.equal(plan.duration, STOPS.length - 1);
});
test('the stars are where they really are', () => {
  const s = starTable(); assert.equal(s.count, 5080);
  // Right ascension in hours, declination in degrees and magnitude, from outside the packed list.
  for (const [name, ra, dec, mag] of [['Sirius', 6.7525, -16.716, -1.46], ['Betelgeuse', 5.9195, 7.407, .5], ['Rigel', 5.2423, -8.202, .12], ['Polaris', 2.5303, 89.264, 2.02], ['Dubhe', 11.0621, 61.751, 1.79], ['Schedar', .6751, 56.537, 2.23]]) {
    const i = NAMES[name], a = ra / 12 * Math.PI, d = dec * Math.PI / 180, dot = s.dir[i * 3] * Math.cos(d) * Math.cos(a) + s.dir[i * 3 + 1] * Math.cos(d) * Math.sin(a) + s.dir[i * 3 + 2] * Math.sin(d);
    assert.ok(Math.acos(Math.min(1, dot)) * 180 / Math.PI < .06, name + ' direction'); assert.ok(Math.abs(s.mag[i] - mag) < .1, name + ' brightness');
  }
  for (let i = 0; i < s.count; i++) { assert.ok(s.ly[i] >= 4 && s.ly[i] <= 20000); assert.ok(Number.isFinite(s.bv[i]) && s.mag[i] < 6.1); }
  for (const [n, ly] of Object.entries(PUBLISHED)) assert.equal(s.ly[NAMES[n]], ly, n);
});
test('at home, moving the stars to their real distances changes nothing you can see', () => {
  const f = createStarFlight({small: true}), c = pose(f, 1), before = names.map(n => seen(f, c, n)); assert.equal(plan.at(1).depth, 0); assert.equal(plan.at(1.16).depth, 1); assert.equal(plan.at(1.16).side, 0);
  assert.equal(f.distance, 0); f.set(c, 1.16); assert.ok(Math.abs(f.where('Rigel').length() - 8.6) < .01, 'Rigel is 860 light-years away');
  const after = names.map(n => seen(f, c, n)); before.forEach((p, i) => assert.ok(Math.hypot(p.x - after[i].x, p.y - after[i].y) < 1e-4, names[i])); f.dispose();
});
test('each stop frames what it is about, wide and upright', () => {
  for (const tall of [false, true]) {
    const f = createStarFlight({small: true}), o = {tall, fov: tall ? 64 : 50}, inside = p => Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1;
    for (const at of [1, 2]) { const c = new T.PerspectiveCamera(50, tall ? .46 : 1.6, .1, 100); f.set(c, at, o); for (const n of names) assert.ok(inside(seen(f, c, n)), `${n} at ${at}`); }
    const flat = pose(f, 1, o), spread = pose(f, 2, o); assert.ok(f.distance > 1000); f.set(spread, 2, o); const h = seen(f, spread, 'home'); assert.ok(inside(h), 'home from the side');
    const far = pose(f, 3, o); assert.ok(f.distance > 100000); assert.ok(inside(seen(f, far, 'home'))); assert.ok(flat); f.set(far, 4, o); assert.equal(f.distance, 0); f.dispose();
  }
});
test('the camera never jumps, forward or backward', () => {
  const f = createStarFlight({small: true}), c = new T.PerspectiveCamera(50, 1.6, .1, 100), q = new T.Quaternion(); f.set(c, 0); q.copy(c.quaternion);
  for (let at = 0; at <= 4; at += .002) { f.set(c, at); assert.ok([...c.position, ...c.quaternion, c.near, c.far, c.fov].every(Number.isFinite), `at ${at}`); assert.ok(q.angleTo(c.quaternion) < .03, `turn at ${at.toFixed(3)}: ${q.angleTo(c.quaternion)}`); q.copy(c.quaternion); }
  const there = pose(f, 2.4), p = there.position.clone(); f.set(there, 3.8); f.set(there, 2.4); assert.ok(p.distanceTo(there.position) < 1e-9, 'the same place whichever way it is reached'); f.dispose();
});
test('it takes another constellation, and says so when a name is unknown', () => {
  const dipper = ['Alkaid', 'Mizar', 'Alioth', 'Megrez', 'Phecda', 'Merak', 'Dubhe'], f = createStarFlight({small: true, hours: 27, pattern: {reach: 130, lines: dipper.slice(1).map((n, i) => [dipper[i], n])}});
  for (const at of [1, 2]) { const c = pose(f, at); for (const n of dipper) { const p = seen(f, c, n); assert.ok(Math.abs(p.x) < 1 && Math.abs(p.y) < 1, `${n} at ${at}: ${p.x.toFixed(2)}, ${p.y.toFixed(2)}`); } } f.dispose();
  assert.throws(() => createStarFlight({pattern: {reach: 9, lines: [['Nope', 'Rigel']]}}), /no star called Nope/);
});
test('it is the same every time and lets everything go', () => {
  const read = f => { let n = 0; f.object.traverse(o => { const a = o.geometry?.attributes.position?.array; if (a) for (const v of a) n += v; }); return n; }, a = createStarFlight({small: true}), b = createStarFlight({small: true}); assert.equal(read(a), read(b)); assert.ok(Number.isFinite(read(a)));
  const scene = new T.Scene().add(a.object), all = new Set(), gone = new Set(); scene.traverse(o => { for (const t of [o.geometry, o.material]) if (t) { all.add(t); t.addEventListener('dispose', () => gone.add(t)); } }); a.dispose(); assert.equal(gone.size, all.size); assert.equal(scene.children.length, 0);
  assert.ok(Math.abs(Math.abs(skyMatrix(3).determinant()) - 1) < 1e-9);
});
