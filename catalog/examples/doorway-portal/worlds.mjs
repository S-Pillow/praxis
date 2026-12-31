// Four worlds for DOORWAY: a snowy wood, a meadow, a desert and a night wood. Original Praxis code.
// Everything is placed around the doorway at the origin, with a clear path along Z.
import * as T from 'three';
import {BARK, LICHEN, MOSS, SAND, SNOW, SNOWY, STONE, STRATA, TURF, bareTree, blades, cactus, clear, dress, fir, flower, leaves, plant, plantMixed, rock, seeded, sky, stone, tree, tuft} from '../shared-nature-kit/nature.mjs';

const {smoothstep: smooth} = T.MathUtils, wave = (x, z) => Math.sin(x * .31 + 1.3) * Math.cos(z * .23) + .5 * Math.sin(x * .13 - z * .41 + 2.1);
// The path wanders a little but always meets the door in the middle.
const bend = z => (Math.sin(z * .33) * .55 + Math.sin(z * .13 + .4) * 1.1) * smooth(Math.abs(z), 5, 16);

function base({toward, sunColor, sunPower, above, below, ambient, fog, hills = 1.1, far = 4, ground, dish = .07, air}) {
  const scene = new T.Scene(), sun = {toward: toward.clone().normalize(), color: new T.Color(sunColor).multiplyScalar(sunPower)}; scene.fog = new T.Fog(...fog); scene.background = new T.Color(fog[0]);
  scene.add(sky({horizon: fog[0], sun: sun.toward, sunColor, ...air}), new T.HemisphereLight(above, below, ambient));
  const light = new T.DirectionalLight(sunColor, sunPower); light.position.copy(sun.toward).multiplyScalar(34); light.castShadow = true; light.shadow.mapSize.set(4096, 4096); light.shadow.normalBias = .03; light.shadow.bias = -.0004; light.shadow.radius = 2.5; Object.assign(light.shadow.camera, {left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80}); scene.add(light);
  // Nothing in these worlds moves, so their shadows are worked out once and kept. That is most of the saving while walking.
  light.shadow.autoUpdate = false; light.shadow.needsUpdate = true;
  // Close together near the path, where you look down at it; wide apart in the distance.
  const land = new T.PlaneGeometry(2, 2, 200, 200).rotateX(-Math.PI / 2), q = land.attributes.position, open = v => Math.sign(v) * (Math.abs(v) * 9 + Math.abs(v) ** 3 * 57);
  const height = (x, z) => { const d = Math.abs(x - bend(z)), rough = Math.sin(x * 1.9 + z * .7) * Math.sin(z * 1.6 - x * .4) * .045; return wave(x, z) * hills * smooth(d, 2.2, 16) + smooth(Math.hypot(x, z), 24, 60) * hills * far + rough * smooth(d, .3, 1.5) - dish * (1 - smooth(d, .25, .9)); };
  for (let i = 0; i < q.count; i++) { const x = open(q.getX(i)), z = open(q.getZ(i)); q.setXYZ(i, x, height(x, z), z); }
  land.computeVertexNormals(); 
  // Tiles that share one set of points, so ground behind you is skipped.
  const soil = ground(sun), side = 201, tiles = 8, step = 200 / tiles, corner = new T.Vector3(); for (let a = 0; a < tiles; a++) for (let b = 0; b < tiles; b++) {
    const tile = new T.BufferGeometry(), index = [], box = new T.Box3(); for (const k of ['position', 'normal', 'uv']) tile.setAttribute(k, land.attributes[k]);
    for (let j = b * step; j < (b + 1) * step; j++) for (let i = a * step; i < (a + 1) * step; i++) { const p = j * side + i, n = p + side; index.push(p, n, p + 1, n, n + 1, p + 1); for (const v of [p, n, p + 1, n + 1]) box.expandByPoint(corner.fromBufferAttribute(q, v)); }
    tile.setIndex(index); tile.boundingBox = box; tile.boundingSphere = box.getBoundingSphere(new T.Sphere()); const floor = new T.Mesh(tile, soil); floor.receiveShadow = true; scene.add(floor);
  }
  return {scene, height, sun};
}
// `count` places between two distances, off the path. `need` can turn a place down.
function around(world, r, count, near, reach, make = () => ({}), {off = 1.6, power = .5, need = () => true} = {}) {
  const out = []; for (let i = 0; i < count; i++) { const a = r() * 6.283, d = near + r() ** power * (reach - near), x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x - bend(z)) < off || !need(x, z)) continue; const s = {x, z, turn: r() * 6.283, ...make(x, z, d)}; s.y = world.height(x, z) + (s.y ?? 0); out.push(s); } return out;
}
const PATH = `float off = abs(vAt.x - (sin(vAt.z * .33) * .55 + sin(vAt.z * .13 + .4) * 1.1) * smoothstep(5., 16., abs(vAt.z)));`;
const wild = (x, z) => Math.sin(x * .55 + 1) * Math.cos(z * .47) + Math.sin(x * .21 - z * .33) * .8;

const BUILD = {
  winter() {
    const w = base({toward: new T.Vector3(-11, 7.5, -9), sunColor: 0xffd9a8, sunPower: 3.3, above: 0xa9c4ec, below: 0xb9c4d4, ambient: 1.25, fog: [0xd6dce6, 12, 66], air: {top: 0x6f9bd0, glow: .55, clouds: .5, cloudColor: 0xfff1e0, cloudShade: 0xb3bfd0, disc: .9994}, dish: .1,
      ground: sun => dress(stone(0xe4ebf5), SNOW + `{ ${PATH} float trod = 1. - smoothstep(.2, .62, off + (texture2D(grainMap, vAt.xz * .8).r - .5) * .7); vec4 lump = texture2D(grainMap, vAt.xz * 1.1); facing = normalize(facing - vec3(lump.y - .5, 0., lump.z - .5) * 2.4 * trod); diffuseColor.rgb *= mix(vec3(1.), vec3(.8, .84, .9) * (.75 + .5 * lump.r), trod); }`, {sun})}), r = seeded(3);
    const bark = dress(stone(0x8c776a), BARK + SNOWY, {sun: w.sun}), far = (x, z) => Math.abs(x) > 2.2;
    plantMixed(w.scene, [5, 9, 14, 21].map(bareTree), bark, around(w, r, 105, 3.6, 44, () => ({size: .8 + r() * .55, lean: (r() - .5) * .09}), {need: far}));
    // Firs behind, their boughs carrying snow.
    const firs = [2, 8].map(s => fir(s)), spots = around(w, r, 120, 13, 52, () => ({size: .8 + r() * .9}), {off: 4}); plantMixed(w.scene, firs.map(f => f.wood), bark, spots);
    plantMixed(w.scene, firs.map(f => f.leaves), leaves('needle', 0x34553d, w.sun, {extra: `{ float s = smoothstep(.3, .62, texture2D(grainMap, vLocal.xz * .9 + vSeed).r * .75 + vColor.g * .35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .86, .95), s * .85); }`, thin: .15}), spots);
    plantMixed(w.scene, [rock(4), rock(6)], dress(stone(0x6d6a68), STONE + SNOWY, {sun: w.sun}), around(w, r, 46, 2.6, 24, () => { const s = .2 + r() * r() * .9; return {size: [s * 1.2, s * .8, s], y: s * .1}; }));
    // Dry stems standing out of the snow.
    plantMixed(w.scene, [1, 2, 3].map(s => tuft(s, {count: 7, height: .5, width: .006, color: 0xa98a56, dry: 1, bend: .3, tip: 1})), blades(w.sun), around(w, r, 420, 1.2, 20, () => ({size: .6 + r() * .8}), {off: 1.1, need: (x, z) => wild(x, z) > .1}));
    return w.scene;
  },
  meadow() {
    const w = base({toward: new T.Vector3(10, 9, -13), sunColor: 0xffe6b8, sunPower: 4, above: 0xb4d2f5, below: 0x6d7a35, ambient: 1.25, fog: [0xc6dcea, 16, 78], hills: 1.5, air: {top: 0x2468b8, clouds: .62, glow: .4, cloudShade: 0x93abc6},
      ground: sun => dress(stone(0x5f7f2c), TURF + `{ ${PATH} vec4 g = texture2D(grainMap, vAt.xz * .75); float trod = 1. - smoothstep(.22, .6, off + (g.r - .5) * .9); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .145, .085) * (.5 + g.r), trod * .85); }`, {sun})}), r = seeded(11);
    // Dense near the path, thinner and taller further off, where the ground's own color takes over.
    const tufts = more => [1, 2, 3, 4, 5].map(s => tuft(s, {color: [0x7c9c36, 0x6b9334, 0x8aa444, 0x7f9a3a, 0x5f8a30][s - 1], dry: s === 3 ? .5 : .12, ...more})), grass = blades(w.sun);
    const all = around(w, r, 12000, .4, 32, (x, z, d) => ({size: (.55 + r() * .6) * (.8 + .35 * wild(x, z) * .5) * (1 + d * .018) * smooth(Math.abs(x - bend(z)), .15, 1.3) + .12}), {off: .42, power: .72}), close = s => Math.abs(s.x) < 5 && Math.abs(s.z) < 13;
    plantMixed(w.scene, tufts(), grass, all.filter(close), {cast: false}); plantMixed(w.scene, tufts({light: true, count: 6, width: .019}), grass, all.filter(s => !close(s)), {cast: false});
    const kinds = [flower(0xe5402e, {petals: 5, size: .06, cup: .55, middle: 0x2a1c1c, height: .5}), flower(0xf7f4ea, {petals: 11, size: .046, height: .42}), flower(0x6d72d8, {petals: 8, size: .042, height: .5, middle: 0x8f7be0}), flower(0xf5c927, {petals: 6, size: .032, height: .36})];
    kinds.forEach((g, k) => plant(w.scene, g, blades(w.sun, {thin: .8}), around(w, r, 1300, .7, 22, () => ({size: .8 + r() * .7, lean: (r() - .5) * .3, roll: (r() - .5) * .3}), {off: .55, need: (x, z) => wild(x + k * 9, z - k * 5) > .55}), {cast: false}));
    const trees = [3, 12, 27].map(s => tree(s, {twigs: false})), spots = [...around(w, r, 26, 10, 26, () => ({size: 1 + r() * .7}), {off: 4}), ...around(w, r, 120, 34, 58, () => ({size: 1.2 + r() * .9}))]; for (const s of spots) s.y -= .1;
    plantMixed(w.scene, trees.map(t => t.wood), dress(stone(0x8a7462), BARK, {sun: w.sun}), spots); plantMixed(w.scene, trees.map(t => t.leaves), leaves('leaf', 0x7f9f3c, w.sun), spots);
    plantMixed(w.scene, [rock(4), rock(9)], dress(stone(0x8b867a), STONE + LICHEN, {sun: w.sun}), around(w, r, 26, 2, 20, () => { const s = .15 + r() * r() * .75; return {size: [s * 1.3, s * .85, s], y: s * .1}; }));
    return w.scene;
  },
  desert() {
    const w = base({toward: new T.Vector3(-8, 4.6, -15), sunColor: 0xffbe88, sunPower: 4.6, above: 0x9a86c8, below: 0xb88a68, ambient: 1.15, fog: [0xe9a173, 18, 88], hills: 1.9, dish: .03, air: {top: 0x3d4f97, below: 0xd98a5c, glow: .75, clouds: .42, cloudColor: 0xffc08a, cloudShade: 0xa86a80, disc: .9982, discPower: 9, curve: .5},
      ground: sun => dress(stone(0xcfa47c), SAND, {sun})}), r = seeded(23);
    // Tall layered rocks in the distance, with broken stone at their feet.
    const cliff = dress(stone(0xc08a68), STRATA, {sun: w.sun}), towers = Array.from({length: 17}, (_, i) => { const s = i % 2 ? 1 : -1, z = -10 - i * 2.7, x = s * (8 + r() * 15 + i * .5), h = 5 + r() * 8; return {x, z, y: w.height(x, z) + h * .55, turn: r() * 6, size: [2.2 + r() * 2.6, h, 2 + r() * 2]}; });
    towers.push(...Array.from({length: 7}, (_, i) => ({x: (i % 2 ? 1 : -1) * (12 + r() * 14), z: 8 + i * 5, y: 3, turn: r() * 6, size: [3 + r() * 3, 4 + r() * 5, 3]})));
    plantMixed(w.scene, [31, 36, 44].map(s => rock(s, {planes: 9, worn: .09, box: true, detail: 14})), cliff, towers);
    const rubble = towers.flatMap(t => Array.from({length: 7}, () => { const a = r() * 6.283, d = t.size[0] * (.7 + r() * .6), x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d, s = .2 + r() * .7; return {x, z, y: w.height(x, z) + s * .1, turn: r() * 6, size: [s, s * .8, s]}; }));
    plantMixed(w.scene, [3, 8, 15].map(s => rock(s, {detail: 3})), cliff, [...rubble, ...around(w, r, 90, 2.6, 28, () => { const s = .06 + r() ** 3 * .75; return {size: [s * 1.3, s * .8, s], y: s * .1}; }, {off: 1.2})]);
    plantMixed(w.scene, [cactus(2), cactus(5), cactus(9)], dress(stone(0x5f7a46), `{ vec4 g = texture2D(grainMap, vec2(vLocal.y * .7, vSeed)); diffuseColor.rgb *= .7 + .6 * g.r; roughnessFactor = .7; }`, {sun: w.sun, thin: .06}), around(w, r, 24, 4.2, 26, () => ({size: .75 + r() * .55, y: -.02}), {off: 2.6}));
    plantMixed(w.scene, [6, 7, 8].map(s => tuft(s, {count: 22, height: .42, width: .007, spread: .1, bend: 1.1, color: 0xb59a5a, dry: .8, tip: 1.1})), blades(w.sun, {thin: .9}), around(w, r, 420, 1.6, 28, () => ({size: .7 + r() * .9}), {off: 1, need: (x, z) => wild(x, z) > -.1}));
    return w.scene;
  },
  night() {
    const w = base({toward: new T.Vector3(7, 7.6, -17), sunColor: 0xa9c8ff, sunPower: 2.3, above: 0x3d5f9a, below: 0x16302c, ambient: .95, fog: [0x1a3252, 6, 52], hills: 1.2, air: {top: 0x040a1c, below: 0x14283f, glow: .1, disc: .99905, discPower: 2.4, stars: 2.6, clouds: .28, cloudColor: 0x5673a0, cloudShade: 0x1d2f4c, curve: .45},
      ground: sun => dress(stone(0x2c4030), TURF + `{ ${PATH} vec4 g = texture2D(grainMap, vAt.xz * .75); float trod = 1. - smoothstep(.22, .62, off + (g.r - .5) * .9); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .07, .07) * (.5 + g.r), trod * .85); }`, {sun})}), r = seeded(41);
    const firs = [2, 8, 17].map(s => fir(s)), spots = around(w, r, 125, 4.2, 46, () => ({size: .95 + r() * .95}), {off: 3}); plantMixed(w.scene, firs.map(f => f.wood), dress(stone(0x4a3d38), BARK, {sun: w.sun}), spots); plantMixed(w.scene, firs.map(f => f.leaves), leaves('needle', 0x3f6a52, w.sun, {thin: .35}), spots);
    plantMixed(w.scene, [1, 2, 3].map(s => tuft(s, {count: 8, light: true, width: .013, color: 0x3f6a4a, dry: .05, height: .42, bend: .8, tip: 1.1})), blades(w.sun), around(w, r, 5200, .5, 22, () => ({size: .5 + r() * .7}), {off: .45, power: .75}), {cast: false});
    plantMixed(w.scene, [rock(4), rock(9)], dress(stone(0x565c62), STONE + MOSS, {sun: w.sun}), around(w, r, 44, 2.2, 20, () => { const s = .15 + r() * r() * .9; return {size: [s * 1.3, s * .85, s], y: s * .08}; }));
    // Mushrooms in small groups. A few real lights carry their glow to the ground and the trees.
    const groups = around(w, r, 34, 1.4, 14, () => ({}), {off: 1.1}), caps = groups.flatMap(g => Array.from({length: 3 + (r() * 5 | 0)}, () => { const x = g.x + (r() - .5) * .8, z = g.z + (r() - .5) * .8; return {x, z, y: w.height(x, z) - .02, size: .35 + r() * r() * 1.3, turn: r() * 6, lean: (r() - .5) * .35}; }));
    const spin = points => new T.LatheGeometry(new T.SplineCurve(points.map(p => new T.Vector2(...p))).getPoints(11), 14);
    plant(w.scene, spin([[.032, 0], [.022, .1], [.019, .22], [.026, .3]]), new T.MeshStandardMaterial({color: 0xcfe8de, emissive: 0x2fc9a6, emissiveIntensity: .35, roughness: .6}), caps);
    plant(w.scene, spin([[.02, .285], [.09, .272], [.145, .255], [.15, .27], [.125, .33], [.07, .385], [.001, .405]]), dress(new T.MeshStandardMaterial({color: 0x2f8f80, emissive: 0x35e8c4, emissiveIntensity: 1, roughness: .35, side: T.DoubleSide}), `{ float rim = length(vLocal.xz) / .15, dots = smoothstep(.58, .64, texture2D(grainMap, vLocal.xz * 3.1 + vSeed).r); totalEmissiveRadiance *= .25 + 1.1 * rim * rim + dots * 1.5; if (facing.y < -.1) totalEmissiveRadiance *= 1.8; }`), caps);
    for (const [x, z] of [[-2.2, -3], [2.6, -5.5], [-2.8, -9], [2.4, 2.5]]) { const l = new T.PointLight(0x4df5d2, 3.2, 6, 1.8); l.position.set(x, w.height(x, z) + .45, z); w.scene.add(l); }
    const flies = around(w, r, 130, 1.5, 18, () => ({y: .3 + r() ** 2 * 2.6, size: .5 + r()}), {off: .5}); plant(w.scene, new T.IcosahedronGeometry(.011, 1), new T.MeshBasicMaterial({color: new T.Color(3.2, 3.4, .9)}), flies, {cast: false, receive: false});
    return w.scene;
  },
};
export const WORLDS = Object.keys(BUILD);
export function buildWorld(name) { if (!Object.hasOwn(BUILD, name)) throw new Error(`Unknown world: ${name}`); return BUILD[name](); }
export const disposeWorld = clear;
// Cut stone for the doorway: level courses up the sides, wedge-shaped blocks around the arch. `spring` is where the arch begins.
export const doorStone = (spring = 2.4) => dress(stone(0xd8ccb8), `{ vec2 p = vLocal.xy; bool arch = p.y > ${spring.toFixed(2)}; float along = arch ? atan(p.x, p.y - ${spring.toFixed(2)}) / 3.14159 * 11. + 50.5 : (p.y + .2) / .4 + (p.x > 0. ? 20. : 0.), n = floor(along), cut = min(fract(along), 1. - fract(along)) * (arch ? .36 : .4), tone = fract(sin(n * 91.7) * 4371.3);
  diffuseColor.rgb *= .78 + .4 * tone; float joint = smoothstep(.004, .022, cut); diffuseColor.rgb *= .35 + .65 * joint; shade *= .4 + .6 * joint; }` + STONE + SNOWY);
