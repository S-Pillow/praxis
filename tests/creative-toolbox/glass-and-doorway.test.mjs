// DOORWAY and GLASSWORK source, notices and plain geometry. Rendering is checked in browser.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {register} from 'node:module';
const base = new URL('../../catalog/examples/', import.meta.url);
const loader = `export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(new URL('shared-three-r182/three.module.min.js', base).href)},format:'module',shortCircuit:true}:n(s,c)}
export async function load(u,c,n){return u.includes('/catalog/examples/')?n(u,{...c,format:'module'}):n(u,c)}`;
register('data:text/javascript,' + encodeURIComponent(loader));
const {FORMS} = await import(new URL('glasswork-refraction/glass.mjs', base));
const read = name => fs.readFileSync(new URL(name, base), 'utf8');

test('nothing is downloaded, and the Drei subset holds only the reviewed part with its notice', () => {
  for (const folder of ['doorway-portal', 'glasswork-refraction', 'shared-drei-vanilla']) for (const f of fs.readdirSync(new URL(folder, base))) {
    assert.match(f, /\.(mjs|js|html|md|txt)$/); if (/\.(mjs|js|html)$/.test(f) && f !== 'build.mjs') assert.doesNotMatch(read(folder + '/' + f), /\bfetch\(|TextureLoader|\/home\/|\/tmp\/|shadertoy/i, f);
  }
  const library = read('shared-drei-vanilla/drei-subset.module.js');
  assert.deepEqual([...new Set([...library.matchAll(/from\s*"([^"]+)"/g)].map(m => m[1]))], ['three']);
  assert.match(library, /MeshPortalMaterial/); assert.doesNotMatch(library, /Caustics|MeshTransmission|softShadows|Splat/);
  assert.match(read('shared-drei-vanilla/LICENSE-DREI-VANILLA.txt'), /MIT License[\s\S]*Copyright/);
  assert.doesNotMatch(read('glasswork-refraction/glass.mjs') + read('glasswork-refraction/scene.mjs'), /from '[^']*drei/);
});
test('glass shapes stand on the table and face outward, which the light tracing depends on', () => {
  for (const [name, make] of Object.entries(FORMS)) {
    const g = make(), p = g.attributes.position, at = k => { const i = g.index ? g.index.getX(k) : k; return [p.getX(i), p.getY(i), p.getZ(i)]; };
    let volume = 0; for (let k = 0, n = g.index ? g.index.count : p.count; k < n; k += 3) { const [a, b, c] = [at(k), at(k + 1), at(k + 2)]; volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; }
    assert.ok(volume > .5, `${name} faces outward: ${volume}`); g.computeBoundingBox(); assert.ok(Math.abs(g.boundingBox.min.y) < .06, `${name} stands on the table: ${g.boundingBox.min.y}`);
    assert.ok(g.attributes.normal.array.every(Number.isFinite), name);
  }
});
