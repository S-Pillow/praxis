// CARVE geometry checked against exact math, using the shipped library bytes. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {register} from 'node:module';

const base = new URL('../../catalog/examples/', import.meta.url);
const MAP = {
  'three': 'shared-three-r182/three.module.min.js',
  'three-mesh-bvh': 'carve-boolean-solid/lib/three-mesh-bvh.module.js',
  'three-bvh-csg': 'carve-boolean-solid/lib/three-bvh-csg.module.js',
};
// Same mapping as the page's import map. Library .js files are ES modules.
const loader = `const m=${JSON.stringify(Object.fromEntries(Object.entries(MAP).map(([k, v]) => [k, new URL(v, base).href])))};
export async function resolve(s,c,n){return m[s]?{url:m[s],format:'module',shortCircuit:true}:n(s,c)}
export async function load(u,c,n){return u.includes('/catalog/examples/')?n(u,{...c,format:'module'}):n(u,c)}`;
register('data:text/javascript,' + encodeURIComponent(loader));
const T = await import('three');
const {createEvaluator, buildParts, makeCutter, cut, volumeOf, topologyOf, CUTTERS} = await import(new URL('carve-boolean-solid/solid.mjs', base));
const {Brush} = await import('three-bvh-csg');

const blob = p => { const b = fs.readFileSync(new URL(p, base)); return createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'); };
const near = (a, b, tolerance, note) => assert.ok(Math.abs(a - b) <= tolerance, `${note}: ${a} vs ${b}`);

test('library and notice bytes are the reviewed ones', () => {
  assert.equal(T.REVISION, '182');
  const pins = JSON.parse(fs.readFileSync(new URL('./pinned-libraries.json', import.meta.url)));
  for (const [path, sha] of Object.entries(pins.blobs)) assert.equal(blob(path), sha, path);
  const family = fs.readFileSync(new URL('carve-boolean-solid/LICENSE-CDT2D-FAMILY.txt', base), 'utf8');
  for (const name of pins.bundled_in_three_bvh_csg) assert.ok(family.includes(`======== ${name}`), name);
  assert.equal(family.match(/Permission is hereby granted/g).length, pins.bundled_in_three_bvh_csg.length);
});
test('what is left plus what was cut equals the original, for every part and tool', () => {
  const evaluator = createEvaluator(), parts = buildParts(evaluator);
  assert.deepEqual(parts.map(p => p.name), ['casing', 'sleeve', 'core']);
  for (const kind of Object.keys(CUTTERS)) for (const distance of [1.9, 1, .35]) for (const {name, solid} of parts) {
    const cutter = makeCutter(kind); cutter.position.set(distance * .6, .13, distance * .8); cutter.rotation.y = .7;
    const all = volumeOf(solid.geometry);
    const left = volumeOf(cut(evaluator, solid, cutter, 'remove').geometry), taken = volumeOf(cut(evaluator, solid, cutter, 'keep').geometry);
    assert.ok(all > 0 && left >= -1e-6 && taken >= -1e-6);
    near(left + taken, all, all * 1e-4, `${name}/${kind}/${distance}`);
  }
});
test('a box cut from a box matches exact arithmetic', () => {
  const evaluator = createEvaluator(), solid = new Brush(new T.BoxGeometry(2, 2, 2)); solid.updateMatrixWorld(true);
  const cutter = makeCutter('block'); cutter.position.set(1.7, 0, 0); // block is 2.4 wide, so it covers x from .5 to 1
  near(volumeOf(solid.geometry), 8, 1e-6, 'whole');
  near(volumeOf(cut(evaluator, solid, cutter, 'keep').geometry), 2, 1e-6, 'removed');
  near(volumeOf(cut(evaluator, solid, cutter, 'remove').geometry), 6, 1e-6, 'left');
});
test('a tool that misses changes nothing, and bad names are refused', () => {
  const evaluator = createEvaluator(), [{solid}] = buildParts(evaluator), cutter = makeCutter('sphere');
  cutter.position.set(20, 0, 0);
  near(volumeOf(cut(evaluator, solid, cutter, 'remove').geometry), volumeOf(solid.geometry), 1e-5, 'untouched');
  near(volumeOf(cut(evaluator, solid, cutter, 'keep').geometry), 0, 1e-6, 'nothing taken');
  assert.throws(() => makeCutter('laser'), /Unknown cutter/);
  assert.throws(() => cut(evaluator, solid, cutter, 'melt'), /Unknown mode/);
});


test('strict topology diagnostics distinguish a closed box and an open triangle', () => {
 const box = new T.BoxGeometry(2,2,2);
 const open = new T.BufferGeometry(); open.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));
 try { assert.equal(topologyOf(box).passesStrictEdgeCheck,true); assert.equal(topologyOf(open).boundary,3); assert.equal(topologyOf(open).passesStrictEdgeCheck,false); assert.throws(()=>topologyOf(box,0),RangeError); }
 finally { box.dispose(); open.dispose(); }
});
test('diagnose actual Boolean output without equating volume with watertightness', t => {
 const evaluator = createEvaluator(), parts = buildParts(evaluator); let failing=0;
 try { for(const kind of Object.keys(CUTTERS)) { const cutter=makeCutter(kind); cutter.position.set(.6,.13,.8); cutter.rotation.y=.7;
  try { for(const {name,solid} of parts){const result=cut(evaluator,solid,cutter,'remove');try{const diag=topologyOf(result.geometry);t.diagnostic(name+'/'+kind+': '+JSON.stringify(diag));assert.ok(diag.triangles>0);if(!diag.passesStrictEdgeCheck)failing++;}finally{result.geometry.dispose();}} }finally{cutter.geometry.dispose();}}
  t.diagnostic('strict edge failures: '+failing+' of 9; not a geometric crack or fabrication test');
 }finally{for(const {solid} of parts)solid.geometry.dispose();}
});
