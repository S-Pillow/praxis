// ASCENT source, notices and plain geometry. Rendering is checked in browser.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {register} from 'node:module';
const base = new URL('../../catalog/examples/', import.meta.url), here = new URL('ascent-atmosphere/', base);
const loader = `export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(new URL('shared-three-r182/three.module.min.js', base).href)},format:'module',shortCircuit:true}:n(s,c)}
export async function load(u,c,n){return u.includes('/catalog/examples/')?n(u,{...c,format:'module'}):n(u,c)}`;
register('data:text/javascript,' + encodeURIComponent(loader));
const {AIR, PLANET_RADIUS, horizonDip} = await import(new URL('atmosphere.mjs', here));
const {AtmosphereParameters} = await import(new URL('lib/bruneton-atmosphere.module.js', here));
const read = name => fs.readFileSync(new URL(name, here), 'utf8');

test('no upstream data files, download addresses or local paths are shipped', () => {
  const files = fs.readdirSync(here, {recursive: true}).map(String);
  assert.ok(files.every(f => !/\.(bin|exr|png|jpe?g|webp|ktx2?)$/i.test(f)), files.join());
  for (const name of ['atmosphere.mjs', 'scene.mjs', 'index.html']) assert.doesNotMatch(read(name), /https?:\/\/|\bfetch\(/, name);
  const library = read('lib/bruneton-atmosphere.module.js');
  assert.doesNotMatch(library, /githubusercontent|stars\.bin|\bfetch\(|\/home\/|\/tmp\//);
  assert.deepEqual([...new Set([...library.matchAll(/^} from "([^"]+)"|^import .* from "([^"]+)"/gm)].map(m => m[1] || m[2]))], ['three']);
});
test('every notice the bundled code needs is present', () => {
  assert.match(read('LICENSE-TAKRAM.txt'), /MIT License[\s\S]*2024 Shota Matsuda/);
  const bruneton = read('LICENSE-BRUNETON.txt');
  for (const owner of ['Copyright (c) 2017 Eric Bruneton', 'Copyright (c) 2008 INRIA']) assert.ok(bruneton.includes(owner), owner);
  assert.equal(bruneton.match(/Neither the name of the copyright holders/g).length, 2);
  assert.match(read('LICENSE-TINY-INVARIANT.txt'), /MIT License/);
});
test('horizon geometry and air recipes are sane', () => {
  assert.equal(horizonDip(0), 0);
  assert.ok(Math.abs(horizonDip(PLANET_RADIUS) - 60) < 1e-9, 'one radius up, the horizon is 60 degrees down');
  assert.ok(horizonDip(1e5) > horizonDip(1e4));
  for (const [name, options] of Object.entries(AIR)) {
    const p = new AtmosphereParameters(options);
    assert.equal(p.bottomRadius, PLANET_RADIUS, name);
    for (const c of 'xyz') assert.ok(p.mieExtinction[c] >= p.mieScattering[c], name + ' cannot scatter more light than it removes');
  }
});
