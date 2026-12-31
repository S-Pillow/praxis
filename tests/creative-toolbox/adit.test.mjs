// ADIT: source, scroll-to-stop math and the place itself. The page is checked in adit-browser.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {register} from 'node:module';
const base = new URL('../../catalog/examples/', import.meta.url), home = new URL('template-adit-descent/', base), three = new URL('shared-three-r182/three.module.min.js', base).href;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(three)},format:'module',shortCircuit:true}:n(s,c)}
export async function load(u,c,n){return u.includes('/catalog/examples/')?n(u,{...c,format:'module'}):n(u,c)}`));
const T = await import(three), {place, linger, createJourney} = await import(new URL('journey.mjs', home)), {buildMine, stops, width} = await import(new URL('mine.mjs', home)), {bakeShaft} = await import(new URL('light.mjs', home));
const html = fs.readFileSync(new URL('index.html', home), 'utf8');

test('nothing is downloaded, and every section has a stop', () => {
  for (const f of fs.readdirSync(home)) if (!f.endsWith('.md')) assert.doesNotMatch(fs.readFileSync(new URL(f, home), 'utf8'), /\bfetch\(|TextureLoader|https?:/i, f);
  const depths = [...html.matchAll(/data-stop data-depth="(\d+)"/g)].map(m => +m[1]); assert.equal(depths.length, stops.length);
  assert.deepEqual(depths, [...depths].sort((a, b) => a - b)); for (const [, id] of html.matchAll(/href="#([a-z]+)"/g)) assert.ok(html.includes(`id="${id}"`), id);
});
test('scrolling maps to stops, lingers at each and never goes backward', () => {
  const marks = [0, 900, 2000]; assert.equal(place(-50, marks), 0); assert.equal(place(900, marks), 1); assert.equal(place(1450, marks), 1.5); assert.equal(place(9999, marks), 2);
  for (const n of [0, 1, 2]) assert.equal(linger(n), n); assert.ok(linger(.1) < .06); assert.ok(linger(.9) > .94);
  let last = -1; for (let t = 0; t <= 2; t += .01) { assert.ok(linger(t) >= last); last = linger(t); }
});
test('the camera arrives at each stop, the same at any frame rate, and stops', () => {
  const camera = new T.PerspectiveCamera();
  stops.forEach((s, i) => { const j = createJourney(stops); j.aim(i); j.pose(camera); assert.ok(camera.position.distanceTo(new T.Vector3(...s.eye)) < 1e-6); });
  const run = fps => { const j = createJourney(stops); j.aim(0); j.aim(3); for (let i = 0; i < fps; i++) j.tick(1 / fps); return j.at; }; assert.ok(Math.abs(run(30) - run(144)) < 1e-6);
  const j = createJourney(stops); j.aim(0); j.aim(2); let n = 0; while (j.tick(1 / 60)) assert.ok(++n < 400); assert.equal(j.at, 2);
});
test('below ground the camera stays inside the rock the whole way', () => {
  const camera = new T.PerspectiveCamera(), j = createJourney(stops);
  for (let t = 0; t <= stops.length - 1; t += .005) { j.aim(t); j.jump(); j.pose(camera); const {x, y, z} = camera.position; if (y < .5) assert.ok(Math.hypot(x, z) < width(y) - .3, `at ${t}: ${Math.hypot(x, z).toFixed(2)} of ${width(y).toFixed(2)} at ${y.toFixed(1)}`); }
});
test('the place is the same every time, finite, and lets everything go', () => {
  const a = buildMine(), b = buildMine(), read = m => { const out = []; m.scene.traverse(o => { if (o.isInstancedMesh) out.push(o.count, o.instanceMatrix.array.reduce((p, c) => p + c, 0)); }); return out; };
  assert.deepEqual(read(a), read(b)); assert.ok(read(a).every(Number.isFinite));
  a.scene.traverse(o => { if (o.geometry) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.geometry.type); });
  const all = new Set(), gone = new Set(); a.scene.traverse(o => { for (const t of [o.geometry, o.material]) if (t) { all.add(t); t.addEventListener('dispose', () => gone.add(t)); } }); a.dispose(); assert.equal(gone.size, all.size);
});
test('the baked light comes from the lamps and the sky, passes on from the rock, and stops at the floor', () => {
  const dark = {radius: () => 4, top: 0, bottom: -20, reach: 4.5, cell: 1, rays: 48, floor: {y: -10, hole: 1, color: [.3, .3, .3]}, color: () => [.3, .3, .3], sun: {toward: new T.Vector3(0, 1, 0), color: [0, 0, 0]}, sky: () => [0, 0, 0], lamps: []};
  const at = (baked, y, side) => { const {x: nx, y: ny, z: nz} = baked.grid, i = Math.round((nx - 1) / 2), j = Math.round((y + 20) / 20 * (ny - 1)), k = Math.round((nz - 1) / 2); return T.DataUtils.fromHalfFloat(baked.map.image.data[(i + 2 + nx * (j + side * ny + ny * 6 * k)) * 4]); }; // two cells from the middle; side 2 faces up, 3 faces down
  assert.equal(at(bakeShaft(dark), -5, 2), 0);
  const lamp = bakeShaft({...dark, lamps: [{at: [0, -5, 0], color: [20, 20, 20]}]}); assert.ok(at(lamp, -7, 2) > .1, 'the rock passes light on'); assert.ok(at(lamp, -16, 2) < at(lamp, -7, 2) / 4, 'the floor keeps most of it out');
  const sky = bakeShaft({...dark, sky: () => [1, 1, 1]}); assert.ok(at(sky, -2, 2) > at(sky, -8, 2)); assert.ok(at(sky, -2, 2) > at(sky, -2, 3)); for (const v of lamp.map.image.data) assert.ok(Number.isFinite(T.DataUtils.fromHalfFloat(v)));
});
test('there are as many seats as the page says', () => {
  const mine = buildMine(), counts = []; mine.scene.traverse(o => { if (o.isInstancedMesh) counts.push(o.count); }); assert.match(html, /thirty-three seats/); assert.ok(counts.includes(33), counts.join()); mine.dispose();
});
