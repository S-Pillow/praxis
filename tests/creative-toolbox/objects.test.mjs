// FILAMENT, TRACE and the shared object kit, checked without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {register} from 'node:module';
const base = new URL('../../catalog/examples/', import.meta.url);
const loader = `export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(new URL('shared-three-r182/three.module.min.js', base).href)},format:'module',shortCircuit:true}:n(s,c)}
export async function load(u,c,n){return u.includes('/catalog/examples/')?n(u,{...c,format:'module'}):n(u,c)}`;
register('data:text/javascript,' + encodeURIComponent(loader));
const load = p => import(new URL(p, base));
const T = await import('three'), K = await load('shared-object-kit/shapes.mjs'), {toGLB} = await load('shared-object-kit/glb.mjs');
const L = await load('filament-procedural-lamp/lamp.mjs'), R = await load('trace-reference-object/trace.mjs');
const near = (a, b, slack, note) => assert.ok(Math.abs(a - b) <= slack, `${note}: ${a} vs ${b}`);
const square = (r, n = 4) => Array.from({length: n}, (_, i) => { const a = Math.PI / 4 + i / n * 2 * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r]; });

test('solids are closed and their volumes match exact formulas', () => {
  const n = 96, polygon = n / 2 * Math.sin(2 * Math.PI / n); // area of the many-sided circle, radius 1
  const cylinder = K.turned([[0, 0], [1, 0], [1, 2], [0, 2]], {segments: n}), tube = K.turned([[1, 0], [1, 2], [.5, 2], [.5, 0]], {segments: n, closed: true});
  const slab = K.plate(square(Math.SQRT2), .5, {holes: [square(Math.SQRT2 / 2)]}), rod = K.swept([new T.Vector3(1, 2, 3), new T.Vector3(1, 5, 7)], .5, {sides: n});
  for (const [name, solid, volume] of [['cylinder', cylinder, polygon * 2], ['tube', tube, polygon * 1.5], ['slab with a hole', slab, 1.5], ['rod', rod, polygon * .25 * 5]]) { assert.ok(K.isClosed(solid), name); near(K.measure(solid).volume, volume, 1e-9, name); }
  near(K.measure(rod).centre.distanceTo(new T.Vector3(1, 3.5, 5)), 0, 1e-9, 'centre');
  const bevelled = K.plate(square(1), .4, {bevel: .05}); assert.ok(K.isClosed(bevelled)); assert.ok(K.measure(bevelled).volume < .8 && K.measure(bevelled).volume > .7);
  assert.ok(K.isClosed(K.swept(K.coil(.3, 2, 6), .04, {sides: 6})));
  assert.ok(!K.isClosed({positions: [], index: [0, 1, 2]}), 'a lone triangle is open');
  for (const bad of [() => K.turned([[0, 0], [1, 1]]), () => K.turned([[.1, 0], [1, 1], [0, 2]]), () => K.plate(square(1), 0), () => K.swept([new T.Vector3()], 1)]) assert.throws(bad, RangeError);
});
test('a bevel gives way instead of folding a short edge over', () => {
  const notch = [[-1, -1], [1, -1], [1, 1], [.02, 1], [0, .98], [-.02, 1], [-1, 1]], solid = K.plate(notch, 1, {bevel: .4});
  assert.ok(K.isClosed(solid)); assert.ok(K.measure(solid).volume > 0 && K.measure(solid).volume < 4);
});
test('edges are crisp or smooth by angle, and curves keep their corners', () => {
  const box = K.finish(K.plate(square(1), 1)), round = K.finish(K.turned([[0, 0], [1, 0], [1, 1], [0, 1]], {segments: 48}));
  assert.equal(box.attributes.position.count, 24); assert.equal(round.attributes.position.count, 48 * 4 + 2);
  const corners = square(1); assert.deepEqual(K.curved(corners, {closed: true}), corners, 'right angles stay');
  const circle = K.curved(square(1, 12), {closed: true}); assert.ok(circle.length > 12); for (const p of circle) near(Math.hypot(...p), 1, .002, 'twelve points make a circle');
});
test('the lamp: every part is closed, named, repeatable and joined at any setting', () => {
  const a = L.buildLamp(L.DEFAULTS), b = L.buildLamp(L.DEFAULTS);
  assert.equal(new Set(a.parts.map(p => p.name)).size, a.parts.length);
  assert.deepEqual(a.parts.map(p => [...p.geometry.attributes.position.array.slice(0, 30)]), b.parts.map(p => [...p.geometry.attributes.position.array.slice(0, 30)]));
  assert.deepEqual(L.fromSeed(7), L.fromSeed(7)); assert.notDeepEqual(L.fromSeed(7), L.fromSeed(8));
  const ends = Object.entries(L.LIMITS), specs = [L.DEFAULTS, Object.fromEntries(ends.map(([k, v]) => [k, v[0]])), Object.fromEntries(ends.map(([k, v]) => [k, v[1]])), ...[1, 2, 3, 4].map(L.fromSeed)];
  for (const spec of specs) {
    const lamp = L.buildLamp(spec), at = n => lamp.root.getObjectByName(n).getWorldPosition(new T.Vector3());
    for (const p of lamp.parts) { // weld by position: finish() splits vertices only for shading
      const g = p.geometry, ids = new Map(), key = i => { const k = ['X', 'Y', 'Z'].map(c => g.attributes.position['get' + c](i)).join(); if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); };
      assert.ok(K.isClosed({index: [...g.index.array].map(key)}), p.name); assert.ok([...g.attributes.normal.array].every(Number.isFinite), p.name);
    }
    for (const pose of [L.POSE, {turn: 40, lean: -30, bend: 10, tilt: 80}, {turn: -90, lean: 50, bend: 130, tilt: -30}]) {
      lamp.pose(pose); lamp.root.updateMatrixWorld(true);
      near(at('shoulder').distanceTo(at('elbow')), lamp.spec.armLength, 1e-9, 'lower arm'); near(at('elbow').distanceTo(at('wrist')), lamp.spec.reach, 1e-9, 'upper arm');
      const down = new T.Vector3(0, -1, 0).applyQuaternion(lamp.glow.getWorldQuaternion(new T.Quaternion())); near(Math.acos(Math.min(1, -down.y)) * 180 / Math.PI, Math.abs(lamp.state.tilt), 1e-4, 'tilt is measured from straight down');
      const spring = lamp.root.getObjectByName('spring-left'), tip = new T.Vector3(0, .1, 0).applyMatrix4(spring.matrixWorld), collar = at('spring-collar'); assert.ok(tip.distanceTo(collar) < .012, 'spring still reaches the arm');
    }
    lamp.dispose();
  }
  assert.throws(() => L.buildLamp({rod: 1}), RangeError); assert.throws(() => a.pose({elbow: 3}), RangeError);
  a.dispose(); b.dispose();
});
test('the balance check responds to the lamp, not to a fixed answer', () => {
  const small = L.buildLamp({baseWidth: .12, armLength: .38, reach: .36, shadeWidth: .26, shadeDepth: .22}), wide = L.buildLamp({baseWidth: .26, armLength: .18, reach: .14, shadeWidth: .1});
  small.pose({lean: -30, bend: 90}); assert.ok(small.balance().margin < 0, 'top-heavy and stretched out'); assert.ok(wide.balance().margin > .05);
  const before = wide.balance(); wide.pose({turn: 120}); near(wide.balance().margin, before.margin, 1e-3, 'turning it hardly matters'); wide.root.position.set(5, 0, 5); near(wide.balance().margin, before.margin, 1e-3, 'measured from its own base, wherever it stands');
  small.dispose(); wide.dispose();
});
test('taking apart moves parts and assembling puts every one back', () => {
  const lamp = L.buildLamp(L.DEFAULTS), where = () => { lamp.root.updateMatrixWorld(true); return lamp.parts.flatMap(p => p.matrixWorld.toArray()); }, start = where();
  lamp.explode(1); assert.notDeepEqual(where(), start); lamp.explode(0); lamp.pose(); assert.deepEqual(where(), start); lamp.dispose();
});
test('the saved file is well formed and keeps the part tree', () => {
  const lamp = L.buildLamp(L.DEFAULTS), file = toGLB(lamp.root), view = new DataView(file.buffer), size = view.getUint32(12, true), g = JSON.parse(new TextDecoder().decode(file.subarray(20, 20 + size)));
  assert.equal(new TextDecoder().decode(file.subarray(0, 4)), 'glTF'); assert.equal(view.getUint32(4, true), 2); assert.equal(view.getUint32(8, true), file.length); assert.equal(size % 4, 0);
  assert.equal(view.getUint32(20 + size, true), g.buffers[0].byteLength); assert.equal(file.length, 28 + size + g.buffers[0].byteLength);
  assert.deepEqual(new Set(g.nodes.filter(n => n.mesh !== undefined).map(n => n.name)), new Set(lamp.parts.map(p => p.name)));
  for (const n of ['swivel', 'shoulder', 'elbow', 'wrist', 'head']) assert.ok(g.nodes.some(x => x.name === n && x.children.length), n);
  for (const v of g.bufferViews) { assert.equal(v.byteOffset % 4, 0); assert.ok(v.byteOffset + v.byteLength <= g.buffers[0].byteLength); }
  const color = g.materials.find(m => m.name === 'enamel').pbrMetallicRoughness.baseColorFactor; near(color[0], new T.Color(L.DEFAULTS.color).r, 1e-6, 'linear color');
  assert.throws(() => toGLB(new T.Group()), TypeError); assert.throws(() => toGLB(new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial())), TypeError); lamp.dispose();
});

// Pictures made of a rule: inside(x, y) decides which pixels belong to the object.
const picture = (width, height, inside, ink = () => [40, 90, 160, 255], paper = [240, 238, 230, 255]) => { const data = new Uint8ClampedArray(width * height * 4); for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(inside(x + .5, y + .5) ? ink(x, y) : paper, (y * width + x) * 4); return {width, height, data}; };
const score = (pic, cut, spec) => { const solid = R.build(spec); assert.ok(K.isClosed(solid), spec.kind); return R.match(cut.mask, R.silhouette(solid, spec.frame, pic.width, pic.height)); };
const urn = (x, y) => y > 20 && y < 220 && Math.abs(x - 90) < 34 + 18 * Math.sin(y / 24);

test('a round object is read back from its picture with the right shape and volume', () => {
  const pic = picture(180, 240, urn), cut = R.cutOut(pic), spec = R.readTurned(pic, cut);
  assert.equal(cut.holes, 0); assert.ok(R.symmetry(cut) > .99); assert.ok(spec.points.length < 30, 'few enough points to edit');
  assert.ok(score(pic, cut, spec) > .975);
  let exact = 0; for (let y = 20; y < 220; y += .5) exact += Math.PI * ((34 + 18 * Math.sin(y / 24)) / 200) ** 2 * .5 / 200;
  near(K.measure(R.build(spec)).volume, exact, exact * .04, 'volume');
  assert.deepEqual(R.build(JSON.parse(JSON.stringify(spec))), R.build(spec), 'survives saving as text');
  assert.ok(spec.assumed.length >= 3, 'says what it made up');
});
test('a flat object keeps its holes and its lopsided outline', () => {
  const pic = picture(200, 200, (x, y) => (x > 30 && x < 170 && y > 40 && y < 160 && !(x > 120 && y < 80)) && Math.hypot(x - 80, y - 100) > 24), cut = R.cutOut(pic), spec = R.readFlat(pic, cut);
  assert.equal(cut.holes, 1); assert.equal(spec.holes.length, 1); assert.equal(spec.points.length, 6, 'an L shape has six corners');
  assert.ok(score(pic, cut, spec) > .985); const area = (140 * 120 - 50 * 40 - Math.PI * 24 * 24) / 120 ** 2; near(K.measure(R.build({...spec, bevel: 0})).volume, area * spec.depth, area * spec.depth * .02, 'volume');
});
test('the match score notices a wrong object', () => {
  const pic = picture(180, 240, urn), cut = R.cutOut(pic), spec = R.readTurned(pic, cut), good = score(pic, cut, spec);
  spec.points = spec.points.map(([r, y]) => [r * .7, y]); assert.ok(score(pic, cut, spec) < good - .2);
  const lopsided = picture(180, 240, (x, y) => urn(x, y) || Math.hypot(x - 125, y - 120) < 26), c = R.cutOut(lopsided); assert.ok(R.symmetry(c) < R.symmetry(cut)); assert.ok(score(lopsided, c, R.readTurned(lopsided, c)) < good, 'a handle cannot be spun');
});
test('colors come from the picture, by height', () => {
  const pic = picture(180, 240, urn, (x, y) => y < 120 ? [200, 30, 30, 255] : [30, 30, 200, 255]), spec = R.readTurned(pic, R.cutOut(pic));
  assert.equal(spec.colors[4], '#1e1ec8'); assert.equal(spec.colors.at(-5), '#c81e1e'); const solid = R.build(spec); assert.equal(solid.colors.length, solid.positions.length);
});
test('finding the object: transparency, noise, edges and nothing at all', () => {
  const clear = picture(120, 120, (x, y) => Math.hypot(x - 60, y - 60) < 30, () => [255, 255, 255, 255], [255, 255, 255, 0]); near(R.cutOut(clear).mask.reduce((a, b) => a + b), Math.PI * 900, 60, 'white on clear');
  const speck = picture(120, 120, (x, y) => Math.hypot(x - 60, y - 60) < 30 && !(x > 60 && x < 62 && y > 60 && y < 62) || (x < 4 && y > 100 && y < 104)), c = R.cutOut(speck); assert.equal(c.holes, 0); assert.equal(c.touches, false);
  assert.equal(R.cutOut(picture(120, 120, (x, y) => (x > 20 && x < 60 || x > 80 && x < 100) && y > 20 && y < 90)).dropped, 1, 'reports a second piece');
  assert.equal(R.cutOut(picture(120, 120, (x, y) => x < 60 && y > 30 && y < 80)).touches, true);
  assert.throws(() => R.cutOut(picture(60, 60, () => false)), /No object found/);
});
test('ragged outlines still give closed solids', () => {
  const next = K.random(11);
  for (let k = 0; k < 25; k++) {
    const blobs = Array.from({length: 7}, () => [30 + next() * 60, 30 + next() * 60, 6 + next() * 18]), pic = picture(120, 120, (x, y) => blobs.some(([a, b, r]) => Math.hypot(x - a, y - b) < r) && (x + y) % 9 > .5), cut = R.cutOut(pic);
    for (const spec of [R.readTurned(pic, cut), R.readFlat(pic, cut)]) { const solid = R.build(spec); assert.ok(K.isClosed(solid), k + spec.kind); assert.ok(K.measure(solid).volume > 0); }
  }
});
test('no network use, image files or stray imports', () => {
  for (const dir of ['shared-object-kit/', 'filament-procedural-lamp/', 'trace-reference-object/']) for (const name of fs.readdirSync(new URL(dir, base))) {
    assert.match(name, /\.(mjs|html|md)$/); if (name.endsWith('.md')) continue; const text = fs.readFileSync(new URL(dir + name, base), 'utf8');
    assert.doesNotMatch(text.replaceAll('http://www.w3.org/2000/svg', ''), /https?:\/\/|\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket/, name);
    for (const [, from] of text.matchAll(/^import .* from '([^']+)'/gm)) assert.match(from, /^(three|\.\.?\/[\w./-]+\.mjs)$/, name);
  }
});
