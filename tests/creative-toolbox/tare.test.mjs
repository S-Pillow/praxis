// TARE: the file-lightening module and its command line, checked without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {register} from 'node:module';
const base = new URL('../../catalog/examples/', import.meta.url);
const loader = `export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(new URL('shared-three-r182/three.module.min.js', base).href)},format:'module',shortCircuit:true}:n(s,c)}
export async function load(u,c,n){return u.includes('/catalog/examples/')?n(u,{...c,format:'module'}):n(u,c)}`;
register('data:text/javascript,' + encodeURIComponent(loader));
const load = p => import(new URL(p, base));
const X = await load('tare-model-weight/tare.mjs'), M = await load('tare-model-weight/lib/model-tools.module.js'), J = await load('tare-model-weight/jar.mjs');
const {buildLamp, DEFAULTS} = await load('filament-procedural-lamp/lamp.mjs'), {toGLB} = await load('shared-object-kit/glb.mjs');
const near = (a, b, slack, note) => assert.ok(Math.abs(a - b) <= slack, `${note}: ${a} vs ${b}`);

// A plain gray PNG, so picture steps can be tested without an image library.
const png = (w, h) => {
  const chunk = (type, data) => { const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length); b.write(type, 4, 'latin1'); data.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8;
  return {mime: 'image/png', bytes: new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.alloc((w + 1) * h, 128), {level: 0})), chunk('IEND', Buffer.alloc(0))]))};
};
await M.MeshoptDecoder.ready;
const io = () => new M.WebIO().registerExtensions(M.ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': M.MeshoptDecoder});
const read = bytes => io().readBinary(bytes);
const lamp = toGLB(buildLamp(DEFAULTS).root), jar = await J.jarFile(png(1024, 512), .1);

// Every triangle in world space.
async function surface(bytes) {
  const out = [];
  for (const n of (await read(bytes)).getRoot().listNodes()) for (const p of n.getMesh()?.listPrimitives() || []) {
    const w = n.getWorldMatrix(), a = p.getAttribute('POSITION'), ix = p.getIndices(), v = [];
    for (let i = 0, e = []; i < a.getCount(); i++) { a.getElement(i, e); v.push([0, 1, 2].map(k => w[k] * e[0] + w[4 + k] * e[1] + w[8 + k] * e[2] + w[12 + k])); }
    for (let i = 0; i < ix.getCount(); i += 3) out.push([0, 1, 2].map(k => v[ix.getScalar(i + k)]));
  }
  return out;
}
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// Squared distance from a point to a triangle: the nearest edge, or the face when the point is above it.
function gap(p, [a, b, c]) {
  const side = (u, v) => { const d = sub(v, u), l = dot(d, d), q = sub(p, mix(u, v, l ? Math.max(0, Math.min(1, dot(sub(p, u), d) / l)) : 0)); return dot(q, q); };
  const u = sub(b, a), v = sub(c, a), w = sub(p, a), uu = dot(u, u), uv = dot(u, v), vv = dot(v, v), wu = dot(w, u), wv = dot(w, v), d = uu * vv - uv * uv;
  if (d > 1e-30) { const s = (vv * wu - uv * wv) / d, t = (uu * wv - uv * wu) / d; if (s >= 0 && t >= 0 && s + t <= 1) { const q = sub(w, u.map((x, i) => x * s + v[i] * t)); return dot(q, q); } }
  return Math.min(side(a, b), side(b, c), side(c, a));
}
// The furthest any sampled point of one surface lies from the other surface.
function furthest(from, to, cell, samples = 2500) {
  const grid = new Map(), at = v => Math.floor(v / cell);
  for (const t of to) { const lo = [0, 1, 2].map(k => at(Math.min(...t.map(p => p[k])))), hi = [0, 1, 2].map(k => at(Math.max(...t.map(p => p[k])))); for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const q = `${i},${j},${k}`; if (!grid.has(q)) grid.set(q, []); grid.get(q).push(t); } }
  let worst = 0; const step = Math.max(1, Math.floor(from.length / samples));
  for (let n = 0; n < from.length; n += step) { const t = from[n]; for (const p of [t[0], mix(t[0], t[1], .5), mix(mix(t[0], t[1], .5), t[2], 1 / 3)]) { const c = p.map(at); let best = cell * cell; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const q of grid.get(`${c[0] + i},${c[1] + j},${c[2] + k}`) || []) best = Math.min(best, gap(p, q)); worst = Math.max(worst, best); } }
  return Math.sqrt(worst);
}
const span = t => Math.max(...[0, 1, 2].map(k => { let lo = Infinity, hi = -Infinity; for (const p of t.flat()) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); } return hi - lo; }));

test('surfaces really stay within a pixel at the chosen size, measured separately', async () => {
  for (const [name, bytes] of [['lamp', lamp], ['jar', jar]]) for (const pixels of [150, 800]) {
    const r = await X.optimize(bytes, {pixels}), a = await surface(bytes), b = await surface(r.bytes), pixel = span(a) / pixels;
    assert.ok(r.after.triangles < r.before.triangles && r.after.triangles === b.length, name);
    for (const [p, q] of [[a, b], [b, a]]) { const off = furthest(p, q, pixel * 4) / pixel; assert.ok(off < 1.25, `${name} at ${pixels}: ${off} pixels`); }
    assert.ok(r.drift <= .5001, 'its own estimate keeps to the limit');
  }
});
test('smaller on screen means lighter, and packing helps without changing the shape', async () => {
  let last = Infinity; for (const pixels of [2000, 800, 300, 100]) { const r = await X.optimize(lamp, {pixels}); assert.ok(r.after.triangles < last); last = r.after.triangles; assert.equal(r.before.bytes, lamp.length); assert.equal(r.after.bytes, r.bytes.length); assert.equal(r.after.geometry + r.after.images + r.after.rest, r.bytes.length); }
  const packed = await X.optimize(lamp), loose = await X.optimize(lamp, {pack: false});
  assert.equal(packed.after.triangles, loose.after.triangles); assert.ok(packed.bytes.length < loose.bytes.length * .7); assert.ok(packed.bytes.length < lamp.length * .2);
  assert.ok(X.header(packed.bytes).extensionsRequired.includes('EXT_meshopt_compression')); assert.ok(!X.header(loose.bytes).extensionsUsed.includes('EXT_meshopt_compression'));
  const unpacked = await X.optimize(packed.bytes, {pack: false, pixels: 100}); assert.ok(!(X.header(unpacked.bytes).extensionsUsed || []).includes('EXT_meshopt_compression'), 'packed files can be unpacked');
  assert.deepEqual((await X.optimize(lamp)).bytes, packed.bytes, 'same input, same file');
});
test('part names, joints and the input itself are left alone', async () => {
  const copy = lamp.slice(), r = await X.optimize(lamp, {pixels: 60}); assert.deepEqual(lamp, copy);
  const spots = async b => new Map((await read(b)).getRoot().listNodes().filter(n => n.getName()).map(n => [n.getName(), n])), a = await spots(lamp), b = await spots(r.bytes);
  assert.deepEqual([...b.keys()].sort(), [...a.keys()].sort());
  const holds = n => !!n.getMesh() || n.listChildren().some(c => !c.getName() && c.getMesh());
  for (const [name, n] of a) { if (n.getMesh()) assert.ok(holds(b.get(name)), name + ' is still there'); if (!n.getMesh()) n.getWorldTranslation().forEach((v, i) => near(b.get(name).getWorldTranslation()[i], v, 1e-6, name)); }
});
test('pictures: sized from the screen, labelled, and never swapped for heavier ones', async () => {
  const asked = [], small = png(8, 8), step = answer => async q => { asked.push(q); return answer; }, uses = b => X.header(b).extensionsRequired || [];
  const webp = await X.optimize(jar, {pixels: 100, image: step({mime: 'image/webp', bytes: small.bytes})});
  assert.equal(asked[0].longest, 256); assert.equal(asked[0].color, true); assert.deepEqual([asked[0].width, asked[0].height], [1024, 512]); assert.ok(uses(webp.bytes).includes('EXT_texture_webp'));
  await X.optimize(jar, {pixels: 3000, image: step(null)}); assert.equal(asked[1].longest, 1024, 'never enlarged');
  await X.optimize(jar, {texture: 512, image: step(null)}); assert.equal(asked[2].longest, 512);
  const heavy = await X.optimize(jar, {image: step({mime: 'image/webp', bytes: new Uint8Array(5e6)})}); assert.ok(!uses(heavy.bytes).includes('EXT_texture_webp')); assert.equal(heavy.after.images, heavy.before.images);
  const none = await X.optimize(jar); assert.equal(none.after.images, none.before.images); near(none.before.memory - (none.before.geometry), 1024 * 512 * 4 * 4 / 3, 4, 'memory estimate');
  const doc = await read(jar), m = doc.getRoot().listMaterials()[0]; m.setNormalTexture(m.getBaseColorTexture()).setBaseColorTexture(null); asked.length = 0;
  await X.optimize(await io().writeBinary(doc), {image: step(null)}); assert.equal(asked[0].color, false, 'normal maps are not treated as color');
});

// A bumpy grid with room to simplify.
function sheet(doc, buffer, n = 24) {
  const p = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) p.push(i / n, .002 * Math.sin(i + j), j / n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  const at = (type, a) => doc.createAccessor().setType(type).setArray(a).setBuffer(buffer);
  return {prim: doc.createPrimitive().setAttribute('POSITION', at('VEC3', new Float32Array(p))).setIndices(at('SCALAR', new Uint32Array(ix))), at, count: p.length / 3};
}
test('scale, morphs and animation are respected', async () => {
  const make = async (scale, change) => { const doc = new M.Document(), b = doc.createBuffer(), s = sheet(doc, b), node = doc.createNode('sheet').setMesh(doc.createMesh('sheet').addPrimitive(s.prim)).setScale([scale, scale, scale]), scene = doc.createScene().addChild(node); change?.({doc, node, scene, ...s}); return new M.WebIO().writeBinary(doc); };
  const one = await X.optimize(await make(1), {pixels: 200}), big = await X.optimize(await make(1000), {pixels: 200}); near(one.after.triangles, big.after.triangles, 4, 'units do not matter');
  const twice = await X.optimize(await make(1, ({doc, node, scene}) => scene.addChild(doc.createNode('large').setMesh(node.getMesh()).setScale([10, 10, 10]))), {pixels: 2000}); assert.equal(twice.after.draws, 2);
  assert.equal(twice.after.triangles / 2, (await X.optimize(await make(10), {pixels: 2000})).after.triangles, 'the largest use decides');
  const morph = await X.optimize(await make(1, ({doc, prim, at, count}) => prim.addTarget(doc.createPrimitiveTarget().setAttribute('POSITION', at('VEC3', new Float32Array(count * 3).fill(.1))))), {pixels: 50}); assert.equal(morph.after.triangles, morph.before.triangles); assert.match(morph.notes[0], /can change form/);
  const moving = await X.optimize(await make(2, ({doc, node, at}) => { const sampler = doc.createAnimationSampler().setInput(at('SCALAR', new Float32Array([0, 1]))).setOutput(at('VEC3', new Float32Array([0, 0, 0, 5, 0, 0]))); doc.createAnimation('slide').addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(node).setTargetPath('translation').setSampler(sampler)); }), {pixels: 100});
  const channel = (await read(moving.bytes)).getRoot().listAnimations()[0].listChannels()[0]; assert.equal(channel.getTargetNode().getName(), 'sheet'); assert.deepEqual([...channel.getSampler().getOutput().getElement(1, [])].map(v => +v.toFixed(3)), [5, 0, 0]);
});
test('files it cannot handle are refused in plain words', async () => {
  await assert.rejects(X.optimize(new Uint8Array(40)), /not a complete \.glb/); await assert.rejects(X.optimize(lamp.subarray(0, 5000)), /not a complete \.glb/);
  const relabel = change => { const json = X.header(lamp), size = new DataView(lamp.buffer, lamp.byteOffset).getUint32(12, true); change(json); let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc((4 - text.length % 4) % 4, 32)]); const out = Buffer.concat([lamp.subarray(0, 20), text, lamp.subarray(20 + size)]); out.writeUInt32LE(out.length, 8); out.writeUInt32LE(text.length, 12); return new Uint8Array(out); };
  await assert.rejects(X.optimize(relabel(j => { j.extensionsUsed = j.extensionsRequired = ['KHR_draco_mesh_compression']; })), /Draco/);
  await assert.rejects(X.optimize(relabel(j => { j.extensionsUsed = j.extensionsRequired = ['ACME_magic']; })), /ACME_magic/);
  assert.match((await X.optimize(relabel(j => { j.extensionsUsed = ['ACME_magic']; }))).notes[0], /Left out.*ACME_magic/);
  for (const bad of [{pixels: 0}, {pixels: NaN}, {drift: 0}]) await assert.rejects(X.optimize(lamp, bad), RangeError);
  const doc = new M.Document(); doc.createScene(); await assert.rejects(X.optimize(await new M.WebIO().writeBinary(doc)), /nothing visible/);
  let light = lamp; for (let i = 0; i < 12; i++) { const r = await X.optimize(light, {pixels: 16}); if (r.bytes === light) { assert.match(r.notes.at(-1), /unchanged/); return; } light = r.bytes; } assert.fail('never settled');
});
test('distance for swapping versions matches what the camera sees', () => {
  const d = X.swapDistance(2, 100, 40, 900); near(2 / (2 * d * Math.tan(20 * Math.PI / 180)) * 900, 100, 1e-9, 'pixels');
});
test('command line: weighs, writes a new file, keeps the original', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tare-')), cli = fileURLToPath(new URL('tare-model-weight/tare-cli.mjs', base)), run = (...a) => spawnSync(process.execPath, [cli, ...a], {cwd: dir, encoding: 'utf8'});
  try {
    fs.writeFileSync(path.join(dir, 'in.glb'), lamp);
    assert.match(execFileSync(process.execPath, [cli, 'in.glb'], {cwd: dir, encoding: 'utf8'}), /triangles 31360/);
    const r = run('in.glb', 'out.glb', '--pixels', '400'); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /lighter/); assert.ok(fs.statSync(path.join(dir, 'out.glb')).size < lamp.length / 5);
    assert.equal(run('in.glb', 'in.glb').status, 1); assert.deepEqual(new Uint8Array(fs.readFileSync(path.join(dir, 'in.glb'))), lamp);
    const missing = run('in.glb', 'x.glb', '--images', 'gif'); assert.equal(missing.status, 1); assert.match(missing.stderr, /webp or ktx2/);
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
});
test('the bundled libraries make no network requests and build no code from text', () => {
  for (const f of ['model-tools.module.js', 'gltf-loader.module.js']) { const s = fs.readFileSync(new URL('tare-model-weight/lib/' + f, base), 'utf8'); assert.doesNotMatch(s, /new Function|\beval\(/); assert.deepEqual([...s.matchAll(/https?:\/\/[^'"`\s)]+/g)].map(m => m[0]).filter(u => u !== 'https://null.example'), []); }
});
