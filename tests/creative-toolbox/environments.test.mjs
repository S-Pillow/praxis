// CUMULUS, NAVE, MELD and SEACHANGE: source, plain math and geometry. Rendering is checked in environments-browser.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {register} from 'node:module';
const base = new URL('../../catalog/examples/', import.meta.url), three = new URL('shared-three-r182/three.module.min.js', base).href;
const loader = `export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(three)},format:'module',shortCircuit:true}:n(s,c)}
export async function load(u,c,n){return u.includes('/catalog/examples/')?n(u,{...c,format:'module'}):n(u,c)}`;
register('data:text/javascript,' + encodeURIComponent(loader));
const T = await import(three), {cloudNoise, daylight} = await import(new URL('cumulus-volumetric-clouds/clouds.mjs', base)), sculpt = await import(new URL('meld-distance-sculpture/sculpt.mjs', base)), {ground} = await import(new URL('seachange-environment-transition/places.mjs', base));
const FOLDERS = ['cumulus-volumetric-clouds', 'nave-light-shafts', 'meld-distance-sculpture', 'seachange-environment-transition', 'shared-volume-pass', 'shared-nature-kit'];

test('nothing is downloaded, and modules import only Three.js and named siblings', () => {
  for (const folder of FOLDERS) for (const f of fs.readdirSync(new URL(folder, base))) {
    assert.match(f, /\.(mjs|html|md)$/); const text = fs.readFileSync(new URL(folder + '/' + f, base), 'utf8'); if (f.endsWith('.md')) continue;
    assert.doesNotMatch(text, /\bfetch\(|TextureLoader|\/home\/|\/tmp\/|shadertoy|https?:/i, folder + '/' + f);
    for (const [, from] of text.matchAll(/from '([^']+)'/g)) assert.match(from, /^(three|\.\/[a-z]+\.mjs|\.\.\/shared-volume-pass\/volume\.mjs|\.\.\/shared-nature-kit\/nature\.mjs)$/, folder + '/' + f);
  }
});
test('cloud noise is repeatable, varied and joins at its edges', () => {
  const n = 32, a = cloudNoise(n), at = (x, y, z, c) => a[(z * n * n + y * n + x) * 4 + c]; assert.deepEqual(a, cloudNoise(n));
  for (const c of [0, 1, 2]) {
    let low = 255, high = 0, seam = 0, inside = 0;
    for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) { seam += Math.abs(at(0, y, z, c) - at(n - 1, y, z, c)); inside += Math.abs(at(16, y, z, c) - at(15, y, z, c)); low = Math.min(low, at(9, y, z, c)); high = Math.max(high, at(9, y, z, c)); }
    assert.ok(high - low > 60, `channel ${c} varies: ${low} to ${high}`); assert.ok(seam < inside * 1.8, `channel ${c} seam ${seam} against ${inside}`);
  }
});
test('low sun is redder and dimmer than high sun', () => {
  const low = daylight(4).sunColor, high = daylight(60).sunColor; assert.ok(low.b / low.r < high.b / high.r * .7); assert.ok(low.r + low.g + low.b < high.r + high.g + high.b);
});
test('sculpture distances never overreport, so no drawing step can pass through a surface', () => {
  const pieces = [sculpt.piece('ball', [0, 1, 0], 1), sculpt.piece('ring', [0, 2.6, 0], .66, [0, 24, 0]), sculpt.piece('block', [-1, .5, .2], .6, [0, 28, 0]), sculpt.piece('rod', [.9, 1.7, 0], .9, [0, 0, -14]), sculpt.piece('ball', [.2, 1.1, .9], .56, [0, 0, 0], true)];
  let seed = 9; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, p = new T.Vector3(), q = new T.Vector3();
  for (const softness of [0, .45, 1.4]) for (let i = 0; i < 4000; i++) {
    p.set(r() * 5 - 2.5, r() * 4.5, r() * 5 - 2.5); q.set(r() - .5, r() - .5, r() - .5).multiplyScalar(r() * .4).add(p);
    const a = sculpt.fieldAt(pieces, softness, p), b = sculpt.fieldAt(pieces, softness, q); assert.ok(Math.abs(a - b) <= p.distanceTo(q) * 1.0001 + 1e-6, `${a} ${b}`);
  }
  assert.ok(sculpt.fieldAt(pieces, 0, p.set(0, .5, 0)) < 0, 'solid inside'); assert.ok(sculpt.fieldAt(pieces, 0, p.set(.2, 1.1, .9)) > 0, 'carved out'); assert.ok(sculpt.fieldAt(pieces, 0, p.set(-.0, 2.6, 0)) > 0, 'hole in the ring');
  assert.equal(sculpt.softJoin(.3, .5, 0), .3); assert.ok(sculpt.softJoin(.3, .3, .4) < .3, 'soft seams add material');
});
test('the clearing where the stones stand is nearly level, with hills around it', () => {
  for (let a = 0; a < 6.3; a += .1) assert.ok(Math.abs(ground(Math.sin(a) * 5, Math.cos(a) * 5)) < .2);
  assert.ok(ground(0, 60) > 2);
});
test('the nature kit repeats itself, and makes shapes with no broken numbers or normals', async () => {
  const kit = await import(new URL('shared-nature-kit/nature.mjs', base)), {wood: trunk, leaves} = kit.tree(3), other = kit.tree(4);
  const made = {trunk, leaves, bare: kit.bareTree(2), fir: kit.fir(1), tuft: kit.tuft(5), flower: kit.flower(0xffffff), rock: kit.rock(7), slab: kit.rock(7, {box: true}), cactus: kit.cactus(3)};
  for (const [name, made1] of Object.entries(made)) for (const g of made1.isBufferGeometry ? [made1] : Object.values(made1).filter(g => g?.isBufferGeometry)) {
    const p = g.attributes.position, n = g.attributes.normal; assert.ok(p.count > 20, name); assert.ok(p.array.every(Number.isFinite), name + ' positions'); assert.ok(n.array.every(Number.isFinite), name + ' normals');
    g.computeBoundingSphere(); assert.ok(g.boundingSphere.radius < 9, `${name} stays in one piece: ${g.boundingSphere.radius}`);
    if (g.index) assert.ok(g.index.array.every(i => i < p.count), name + ' index');
  }
  assert.deepEqual(kit.tree(3).wood.attributes.position.array, trunk.attributes.position.array); assert.notDeepEqual(other.wood.attributes.position.array, trunk.attributes.position.array);
  assert.deepEqual(kit.rock(7).attributes.position.array, made.rock.attributes.position.array);
});
test('a device that falls behind gets a lighter picture while things move, and all of it back at rest', async () => {
  const {pacer, plant} = await import(new URL('shared-nature-kit/nature.mjs', base)), scene = new T.Scene(), spots = Array.from({length: 100}, (_, x) => ({x, z: 0}));
  const grass = plant(scene, new T.BoxGeometry(), new T.MeshBasicMaterial(), spots, {cast: false}), tree = plant(scene, new T.BoxGeometry(), new T.MeshBasicMaterial(), spots);
  let ratio = 0; const tempo = pacer({setPixelRatio(v) { ratio = v; }, setSize() {}}); tempo.size(1200, 800); let now = 1000; const run = (n, gap) => { for (let i = 0; i < n; i++) tempo.before([scene], true, now += gap); };
  run(60, 16); assert.equal(tempo.level, 0); assert.deepEqual([ratio, grass.count, tree.count], [1, 100, 100]);
  for (let i = 0; i < 20; i++) { run(3, 40); run(1, 16); } assert.equal(tempo.level, 0, 'a few late frames change nothing');
  run(9, 40); assert.equal(tempo.level, 1); assert.ok(ratio < 1 && grass.count === 70 && tree.count === 100);
  run(40, 40); assert.equal(tempo.level, 2); tempo.before([scene]); assert.deepEqual([ratio, grass.count], [1, 100]);
  tempo.size(390, 700); tempo.before([scene]); assert.equal(grass.count, 60, 'fewer plants on a narrow screen');
});
test('a large planting is split so unseen parts are skipped, with every copy still in its place', async () => {
  const {plant} = await import(new URL('shared-nature-kit/nature.mjs', base)), spots = Array.from({length: 900}, (_, i) => ({x: i % 30 * 2 - 30, z: (i / 30 | 0) * 2 - 30})), at = (list, m = new T.Matrix4()) => list.flatMap(o => Array.from({length: o.count}, (_, i) => { o.getMatrixAt(i, m); return m.elements[12] + ' ' + m.elements[14]; })).sort();
  const bed = plant(new T.Scene(), new T.BoxGeometry(), new T.MeshBasicMaterial(), spots, {cast: false}); assert.ok(bed.children.length > 8); assert.deepEqual(at(bed.children), spots.map(s => s.x + ' ' + s.z).sort());
  for (const o of bed.children) assert.ok(o.boundingSphere.radius < 11 && o.userData.all === o.count);
});
