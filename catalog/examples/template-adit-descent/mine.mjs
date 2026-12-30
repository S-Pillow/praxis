// The place: a hill, a shaft lined with split slate, a hall and a lake. Original Praxis code.
// Everything is made from numbers in meters; y is height above the grass, so -30 is 30 m down.
// To use another place, keep the shape of what `buildMine` returns: {scene, stops, light(y), dispose()},
// plus `draw(renderer, camera)` if it needs more than one picture, as the reflections here do.
import * as T from 'three';
import {bakeShaft, lighting, lit, Mirror} from './light.mjs';
import {seeded, patterns, WORDS, SLATE, SUNK, PAVING, WOOD, STEEL, TURF, CLOTH, fuse, box, limb, slab, tuft, sitter, chair, grand, rowboat, girder} from './looks.mjs';

const LAKE = -52, HALL = -33;
// How wide the shaft is at each depth.
const WIDTH = [[0, 4.4], [-5, 3.5], [-11, 3.9], [-16, 4.3], [-21, 3.5], [-24, 3.6], [-26, 6.6], [-29, 8.8], [HALL, 9.2], [HALL - .6, 3.7], [-42, 3.7], [-45, 6.5], [-48, 9], [LAKE - .5, 10], [-55, 9], [-58, 7]];
export function width(y) { for (let i = 1; i < WIDTH.length; i++) if (y >= WIDTH[i][0]) { const [a, p] = WIDTH[i - 1], [b, q] = WIDTH[i]; return T.MathUtils.lerp(p, q, T.MathUtils.smoothstep((a - y) / (a - b), 0, 1)); } return WIDTH.at(-1)[1]; }

export const stops = [
  {eye: [-9.5, 4.6, 13], look: [1, 1.4, 0], via: [{eye: [-2.2, 4.4, 4.2], look: [.6, -5, -.6]}, {eye: [-.6, -1.5, 1.2], look: [1.2, -9, -1.4]}]}, // on the grass, then over the edge
  {eye: [-1.3, -9.5, 1.6], look: [2.6, -11.9, -2.4], via: [{eye: [-.2, -22, .8], look: [1, -29, -2]}, {eye: [.2, -26.4, 2.2], look: [1.4, -31.5, -2.4]}]}, // in the seam
  {eye: [.6, -29.6, 8], look: [1.6, -32.2, -1.5], via: [{eye: [.8, -31.4, 3], look: [.6, -36, -.6]}, {eye: [.6, -35, .8], look: [.6, -43, -1]}, {eye: [1, -44, 1.2], look: [.8, -50, -1.6]}]}, // behind the audience, then down through the floor
  {eye: [4.6, -50.2, 4.8], look: [-.1, -50.7, -3.5]},    // just above the lake
];
const day = {fog: new T.Color(0xc3cdd6), near: 60, far: 430}, dark = {fog: new T.Color(0x0b0c14), near: 10, far: 46};
const BOTTOM = -57.5, F = HALL + .3, TURN = -.42, stair = y => Math.min(width(y) - .75, 2.9), LAMP = [1, .67, .38];

export function buildMine() {
  const scene = new T.Scene(), r = seeded(7), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), size = new T.Vector3(), tone = new T.Color(), waste = [];
  const keep = thing => { waste.push(thing); return thing; };
  const many = (parent, geometry, material, list, shadow = true) => {
    const mesh = keep(new T.InstancedMesh(keep(geometry), material, list.length));
    list.forEach((o, i) => { mesh.setMatrixAt(i, m.compose(at.set(...o.at), q.setFromEuler(e.set(...(o.turn || [0, 0, 0]))), size.set(...(o.size || [1, 1, 1])))); if (o.color) mesh.setColorAt(i, o.color); });
    mesh.castShadow = mesh.receiveShadow = shadow; mesh.computeBoundingSphere(); parent.add(mesh); return mesh;
  };
  const solid = (parent, geometry, material, where = [0, 0, 0]) => { const mesh = new T.Mesh(keep(geometry), material); mesh.position.set(...where); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };

  // ---------- Where the lamps are, and the light they make ----------
  const treads = [], inner = [], outer = [], RISE = .24, EVERY = 12;
  for (let y = -.2; y > LAKE + .5; y -= RISE) { const a = y * TURN - 2.45, d = stair(y); treads.push({at: [Math.sin(a) * d, y, Math.cos(a) * d], turn: [0, a, 0]}); for (const [rail, k] of [[outer, .6], [inner, -.6]]) rail.push(new T.Vector3(Math.sin(a) * (d + k), y, Math.cos(a) * (d + k))); }
  const bulbs = []; for (let i = 6; i < inner.length; i += EVERY) { const p = inner[i], k = 1 + .05 / Math.hypot(p.x, p.z); bulbs.push(new T.Vector3(p.x * k, p.y + 1.24, p.z * k)); }
  const globes = []; for (let i = 0; globes.length < 24; i++) { const a = i * 2.4, d = 3.2 + (i % 7) * .72, x = Math.sin(a) * d, z = Math.cos(a) * d; if (z < 3.6) globes.push([x, F + ((x - .6) / (8 - z) > .18 ? 5 : 3) + Math.sin(i * 1.9) * .8, z]); } // higher on the right, clear of the piano and the depth gauge
  const PIANO = [3.9, F + .24, -5.1], FACE = .95, spotFrom = [1.2, F + 6.2, -1.2], spotTo = [4.7, F + .8, -4.5], lantern = new T.Vector3(1.3, LAKE + 1.36, -1.6), sunk = [[-3.2, LAKE - 2.6, -5.2], [4.6, LAKE - 2.4, -5.4], [-1, LAKE - 3, 1.5]]; // lamps left burning under the water
  const aim = new T.Vector3(...spotTo).sub(new T.Vector3(...spotFrom)).normalize().toArray(), sunAt = new T.Vector3(-26, 24, 12), glow = k => LAMP.map(c => c * k);
  const heather = new T.Color(0x74698a), blue = new T.Color(0x64789a), green = new T.Color(0x6c8874), earth = new T.Color(0x5a4430), vein = y => Math.sin(y * .55) + Math.sin(y * 1.7) * .4, stone = y => y > -1.1 ? earth : vein(y) > .75 ? green : vein(y) < -.35 ? blue : heather;
  const greyish = new T.Color(0x86868c), above = new T.Color(1.5, 1.7, 2), below = new T.Color(.5, .5, .34);
  const baked = keep(bakeShaft({
    radius: width, top: 0, bottom: BOTTOM, reach: 10.4, floor: {y: F, hole: 3.75, color: [.13, .1, .14]}, color: y => y < LAKE ? [.05, .13, .12] : stone(y).toArray().map(c => c * .9),
    sun: {toward: sunAt, color: [3.6, 2.9, 2.1]}, sky: ([, y]) => [.62 + y * .3, .78 + y * .3, 1 + y * .32],
    lamps: [...bulbs.map(b => ({at: b.toArray(), color: glow(9)})), ...globes.map(g => ({at: g, color: glow(2), soft: true})), ...sunk.map(p => ({at: p, color: [2.2, 9, 9.8], soft: true})), {at: spotFrom, color: [330, 250, 160], spot: {toward: aim, angle: .42}}, {at: lantern.toArray(), color: glow(34)}],
  }));
  const light = lighting(baked, {bulbs, color: new T.Vector3(...glow(9)), gap: RISE * EVERY, above, below});

  // ---------- Materials ----------
  const {grain, split} = patterns(), uniforms = {grainMap: {value: keep(grain)}, splitMap: {value: keep(split)}, waterLine: {value: LAKE}};
  const make = (name, surface, look, mirror) => keep(lit(new T.MeshStandardMaterial(look), light, {name, surface, words: WORDS, uniforms, mirror}));
  const slate = make('slate', SLATE + SUNK, {roughness: .6}), dry = make('dry', SLATE.replace('smoothstep(-9., -.5, vAt.y)', '.55 * step(.62, wide.a)'), {roughness: .8}), oak = make('wood', WOOD + SUNK, {color: 0xa87a50}), ash = make('wood', WOOD + SUNK, {color: 0xdcb07c, vertexColors: true}), iron = make('steel', STEEL + SUNK, {color: 0x30353c, roughness: .45, metalness: .55}), red = make('steel', STEEL, {color: 0xb03a22, roughness: .5}), concrete = make('cloth', CLOTH, {color: 0x8f8a80, roughness: .95});
  const gloss = make('plain', '', {vertexColors: true, roughness: .12}), brass = make('plain', '', {vertexColors: true, metalness: .9, roughness: .32}), cloth = make('cloth', CLOTH, {vertexColors: true, roughness: .95}), skin = make('plain', '', {vertexColors: true, roughness: .58}), hairy = make('cloth', CLOTH, {vertexColors: true, roughness: .7});
  const hot = keep(new T.MeshBasicMaterial({color: new T.Color(5, 3.1, 1.4), fog: false})), blackIron = keep(iron.clone()); lit(blackIron, light, {name: 'steel', surface: STEEL + SUNK, words: WORDS, uniforms}); blackIron.color.set(0x191b20);

  // ---------- Slate: rows of split blocks, laid ring by ring, in bands so that hidden depths are not drawn ----------
  // Behind the blocks, so that no gap shows the sky.
  solid(scene, new T.LatheGeometry(Array.from({length: 290}, (_, i) => new T.Vector2(width(-.5 - i * .2) + .85, -.5 - i * .2)), 40), keep(new T.MeshBasicMaterial({color: 0x050507, side: T.DoubleSide}))).castShadow = false;
  const cuts = [3, 8, 21, 34, 55].map(slab), bands = new Map(), DEEP = 6.5;
  for (let y = -.32; y > BOTTOM;) {
    const h = .2 + r() * r() * .85, mid = y - h / 2, wide = width(mid), n = Math.max(12, Math.round(2 * Math.PI * wide / (1.1 + r() * .9))), twist = r() * 6.3, row = stone(mid), ledge = (r() - .4) * .22;
    for (let i = 0; i < n; i++) { const a = twist + (i + (r() - .5) * .3) / n * 2 * Math.PI, out = (r() - .35) * .34 + ledge, back = wide + .3 + out, key = Math.floor(-mid / DEEP) + ':' + Math.floor(r() * cuts.length); if (!bands.has(key)) bands.set(key, []); bands.get(key).push({at: [Math.sin(a) * back, mid + Math.sin(a) * .1, Math.cos(a) * back], turn: [(r() - .5) * .06, a, .03 + (r() - .5) * .03], size: [2 * Math.PI * wide / n * 1.24 + .12, h * 1.14, 1], color: tone.clone().copy(row).lerp(heather, r() * .25).multiplyScalar((.72 + r() * .5) * (1 - T.MathUtils.clamp(out, -.1, .35) * .9))}); }
    y -= h;
  }
  for (const [key, list] of bands) many(scene, cuts[key.split(':')[1]].clone(), slate, list); cuts.forEach(c => c.dispose());

  // ---------- The hill, the mountains and the winding tower ----------
  const soft = (x, z) => { const n = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return T.MathUtils.lerp(T.MathUtils.lerp(n(i, j), n(i + 1, j), a), T.MathUtils.lerp(n(i, j + 1), n(i + 1, j + 1), a), b); };
  const ridge = (x, z) => { let h = 0, amp = 1, k = .011; for (let o = 0; o < 6; o++, amp *= .5, k *= 2.03) h += (1 - Math.abs(2 * soft(x * k + o * 9.2, z * k + 3.1) - 1)) ** 1.6 * amp; return h; };
  const rise = (x, z) => { const d = Math.hypot(x, z), dip = T.MathUtils.smoothstep(d, 34, 95), up = T.MathUtils.smoothstep(d, 110, 330); return ((soft(x * .05, z * .05) - .5) * 4 + (soft(x * .3 + 5, z * .3) - .5) * .5) * T.MathUtils.smoothstep(d, 7, 30) - dip * 17 + up * ridge(x, z) * 58; };
  const hill = new T.RingGeometry(4.5, 5, 260, 110).rotateX(-Math.PI / 2), hp = hill.attributes.position; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), z = hp.getZ(i), d = Math.hypot(x, z), t = Math.max(0, (d - 4.5) / .5), k = (4.5 + 345 * (t * .12 + t ** 2.2 * .88)) / d; hp.setXYZ(i, x * k, rise(x * k, z * k), z * k); } hill.computeVertexNormals();
  solid(scene, hill, make('turf', TURF, {roughness: 1})).castShadow = false;
  const green1 = [0x7d9440, 0x5f7a38, 0xa59b58, 0x74883f].map(c => new T.Color(c)), lawn = make('blades', 'facing.y = abs(facing.y); facing = normalize(facing);', {vertexColors: true, roughness: .9, side: T.DoubleSide});
  for (let k = 0; k < 6; k++) many(scene, tuft(k + 1), lawn, Array.from({length: 3000}, () => { const a = (k + r()) / 6 * 6.283, d = 5.15 + 30 * r() ** 1.35, x = Math.sin(a) * d, z = Math.cos(a) * d, tall = .5 + soft(x * .35, z * .35) * .75; return {at: [x, rise(x, z) - .02, z], turn: [(r() - .5) * .2, r() * 6.3, (r() - .5) * .2], size: [1 + d * .035, tall * (.34 + r() * .3) * Math.min(1, .45 + (d - 5) * .4), 1 + d * .035], color: green1[r() * 4 | 0].clone().multiplyScalar(.7 + r() * .5)}; }), false);
  // A slate kerb round the opening, and a fence of upright slates wired together, as on Welsh hill farms.
  const kerb = Array.from({length: 34}, (_, i) => { const a = i / 34 * 6.283; return {at: [Math.sin(a) * 4.72, .02 + r() * .05, Math.cos(a) * 4.72], turn: [(r() - .5) * .04, a, (r() - .5) * .04], size: [.9, .24, .8], color: tone.clone().copy(r() < .5 ? heather : blue).lerp(greyish, .5).multiplyScalar(.9 + r() * .4)}; });
  many(scene, box(1, 1, 1, .06), dry, kerb);
  const pale = [], posts = 170; for (let i = 0; i < posts; i++) { const t = i / posts, x = -34 + t * 66, z = -17 + Math.sin(t * 5) * 2.4 - t * 5; pale.push({at: [x, rise(x, z) + .42, z], turn: [(r() - .5) * .12, .1 + (r() - .5) * .3, (r() - .5) * .14], size: [.3 + r() * .1, 1.05 + r() * .4, .045], color: tone.clone().copy(r() < .6 ? heather : blue).lerp(greyish, .6).multiplyScalar(.8 + r() * .5)}); }
  many(scene, box(1, 1, 1, .05), dry, pale);
  many(scene, box(1, 1, 1, .07), dry, Array.from({length: 60}, () => { const a = 2.4 + r() * 2.2, d = 11 + r() * 13, x = Math.sin(a) * d, z = Math.cos(a) * d, s = .3 + r() * r() * .9; return {at: [x, rise(x, z) + .1, z], turn: [(r() - .5) * .7, r() * 6, (r() - .5) * .6], size: [s * 1.5, .1 + r() * .22, s], color: tone.clone().copy(blue).lerp(greyish, .5).multiplyScalar(.8 + r() * .5)}; }));
  const yUp = new T.Vector3(0, 1, 0), beam = (a, b, w) => { const v = new T.Vector3(...b).sub(new T.Vector3(...a)), mesh = solid(scene, girder(v.length(), w, w * .13), red, a); mesh.quaternion.setFromUnitVectors(yUp, v.normalize()); return mesh; }, legAt = h => T.MathUtils.lerp(4.7, 1.1, (h + .2) / 9.4), corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  corners.forEach(([x, z], i) => { const [u, v] = corners[(i + 1) % 4]; beam([x * 4.7, -.2, z * 4.7], [x * 1.1, 9.2, z * 1.1], .3); solid(scene, box(.95, .7, .95, .05), concrete, [x * 4.78, -.1, z * 4.78]);
    for (const h of [3, 6, 9.1]) { const w = legAt(h); beam([x * w, h, z * w], [u * w, h, v * w], .17); } for (const [h, g] of [[3, 6], [6, 9.1]]) { const a = legAt(h), b = legAt(g); beam([x * a, h, z * a], [u * b, g, v * b], .085); beam([u * a, h, v * a], [x * b, g, z * b], .085); } });
  // Gusset plates with rivets, where the beams meet.
  const plates = [], rivets = []; for (const h of [3, 6]) for (const [x, z] of corners) for (const side of [0, 1]) { const w = legAt(h) + .165, p = [x * (side ? w : w - .17), h, z * (side ? w - .17 : w)]; plates.push({at: p, turn: [0, side ? Math.PI / 2 : 0, 0], size: [.62, .5, .02]}); for (let i = 0; i < 6; i++) { const u = (i % 3 - 1) * .2, v = (i < 3 ? -1 : 1) * .16; rivets.push({at: [p[0] + (side ? x * .015 : u), h + v, p[2] + (side ? u : z * .015)]}); } }
  many(scene, box(1, 1, 1, .05), red, plates); many(scene, new T.SphereGeometry(.024, 8, 6), red, rivets);
  const wheel = new T.Group(); wheel.position.set(-.05, 10.3, 0); scene.add(wheel); for (const z of [-.07, .07]) solid(wheel, new T.TorusGeometry(1.45, .055, 10, 72), blackIron, [0, 0, z]); solid(wheel, new T.CylinderGeometry(.16, .16, .5, 18).rotateX(Math.PI / 2), blackIron);
  many(wheel, new T.CylinderGeometry(.028, .028, 1.4, 8).translate(0, .72, 0), blackIron, Array.from({length: 10}, (_, i) => ({at: [0, 0, 0], turn: [0, 0, i / 10 * 6.283]}))); for (const z of [-1, 1]) { beam([-1.1, 9.2, z * .4], [0, 10.3, z * .3], .13); beam([1.1, 9.2, z * .4], [0, 10.3, z * .3], .13); }
  // The hoist: ropes over the wheel and a cage waiting at the hall.
  const cage = new T.Group(); cage.position.set(-1.5, F + 1.1, 0); scene.add(cage); solid(scene, new T.CylinderGeometry(.02, .02, 10.3 - F - 3.5, 7), blackIron, [-1.5, (10.3 + F + 3.5) / 2, 0]);
  const bars = []; for (let i = 0; i < 44; i++) { const k = (i % 11) / 11 * 1.4 - .7, [x, z] = [[k, -.7], [.7, k], [-k, .7], [-.7, -k]][Math.floor(i / 11)]; if (Math.floor(i / 11) !== 1 || Math.abs(k) > .55) bars.push({at: [x, 1.1, z], size: i % 11 ? [1, 1, 1] : [2.6, 1, 2.6]}); }
  many(cage, new T.CylinderGeometry(.012, .012, 2.2, 6), iron, bars); solid(cage, box(1.5, .07, 1.5), oak); for (const y of [.12, 1.1, 2.2]) for (const s of [-1, 1]) { if (y !== 1.1) solid(cage, box(.05, .07, 1.46), iron, [s * .7, y, 0]); else if (s < 0) solid(cage, box(.04, .05, 1.46), iron, [s * .7, y, 0]); solid(cage, box(1.46, .07, .05), iron, [0, y, s * .7]); }
  solid(cage, new T.ConeGeometry(1.12, .42, 4, 1).rotateY(Math.PI / 4), iron, [0, 2.45, 0]);

  // ---------- Stair: oak treads on two steel strings, with a hand rail and a lamp every twelve steps ----------
  many(scene, box(.33, .055, 1.16, .01), oak, treads); solid(scene, box(1.6, .08, 3, .01), oak, [-2.55, .06, -2.5]).rotation.y = -2.36;
  many(scene, new T.CylinderGeometry(.011, .011, 1.0, 6).translate(0, .5, 0), iron, treads.map((t, i) => ({at: inner[i].toArray()})));
  for (const [rail, up, t, sides] of [[outer, -.07, .05, 6], [inner, -.07, .05, 6], [inner, 1, .026, 8], [inner, .5, .009, 5], [outer, .95, .02, 6]]) for (let from = 0; from < rail.length - 1; from += 54) { const part = rail.slice(from, from + 55).map(p => p.clone().setY(p.y + up)); if (part.length > 1) solid(scene, new T.TubeGeometry(new T.CatmullRomCurve3(part), part.length * 2, t, sides), iron); }
  many(scene, new T.CylinderGeometry(.014, .014, .95, 6).translate(0, .475, 0), iron, outer.filter((_, i) => i % 6 === 3).map(p => ({at: p.toArray()})));
  const lampAt = bulbs.map(b => b.toArray()); many(scene, new T.SphereGeometry(.042, 14, 10), hot, lampAt.map(p => ({at: p, size: [1, 1.25, 1]})), false);
  many(scene, new T.LatheGeometry([[0, .13], [.03, .13], [.045, .085], [.1, .06], [.105, .05], [.04, .06]].map(p => new T.Vector2(...p)), 18), blackIron, lampAt.map(p => ({at: p})), false); many(scene, new T.CylinderGeometry(.009, .009, .26, 6), iron, lampAt.map(p => ({at: [p[0], p[1] - .13, p[2]]})), false);

  // ---------- The hall: a slate floor with the shaft going through it, a piano and an audience ----------
  const shine = keep(new Mirror(F, {blur: .012, gain: 1.5})), floor = new T.Shape().absarc(0, 0, 10.5, 0, Math.PI * 2); floor.holes.push(new T.Path().absarc(0, 0, 3.75, 0, Math.PI * 2, true));
  const paving = solid(scene, new T.ExtrudeGeometry(floor, {depth: .3, bevelEnabled: false, curveSegments: 96}).rotateX(Math.PI / 2), make('paving', PAVING, {color: 0x67656f, roughness: .4}, shine), [0, F, 0]);
  const guard = (d, y, t) => solid(scene, new T.TorusGeometry(d, t, 8, 120, 5.25).rotateX(Math.PI / 2).rotateY(-F * TURN - 5.05), iron, [0, F + y, 0]); // open where the stair arrives
  many(scene, new T.CylinderGeometry(.014, .016, 1, 8).translate(0, .5, 0), iron, Array.from({length: 17}, (_, i) => { const a = i / 16 * 5.25 + Math.PI / 2 + F * -TURN; return a; }).map(a => ({at: [Math.sin(a) * 3.98, F, Math.cos(a) * 3.98]})));
  guard(3.98, 1, .022); guard(3.98, .52, .009); guard(3.98, .1, .009);
  const stage = new T.Shape().absarc(0, 0, 2.15, 0, Math.PI * 2); solid(scene, new T.ExtrudeGeometry(stage, {depth: .22, bevelEnabled: true, bevelSize: .015, bevelThickness: .01, bevelSegments: 1, curveSegments: 48}).rotateX(Math.PI / 2), oak, [4.55, F + .23, -4.65]);
  const piano = new T.Group(), parts = grand(); piano.position.set(...PIANO); piano.rotation.y = FACE; scene.add(piano); solid(piano, parts.black, gloss); solid(piano, parts.gold, brass); solid(piano, parts.keys, gloss);
  const lid = solid(piano, parts.lid, make('plain', '', {color: 0x0b0b0e, roughness: .1}), [.76, 1.045, 0]); lid.rotation.z = -.68; solid(piano, limb([[-.55, 1.0, .7], [-.3, 1.72, .72]], .012, 1, 2, 6), make('plain', '', {color: 0x0b0b0e, roughness: .2}));
  const coats = [0x8c3140, 0x35608a, 0xc8963c, 0x3f6b50, 0x9a92a6, 0x67407a, 0xb7573a, 0x2a2f3d].map(c => new T.Color(c)), skins = [0xe3b795, 0xa06e4c, 0x5f3e2c, 0xd19f79].map(c => new T.Color(c)), hairs = [0x1c1412, 0x4b2c1a, 0x8a5a2e, 0xb9b3ab, 0x2c1d17].map(c => new T.Color(c));
  const seats = [], people = [], hair = {short: [], bob: [], bun: []}, sit = (x, y, z, face) => { const one = {at: [x, y, z], turn: [0, face, 0], size: Array(3).fill(.95 + r() * .1)}; people.push({...one, coat: coats[r() * 8 | 0], skin: skins[r() * 4 | 0]}); hair[['short', 'bob', 'bun'][r() * 3 | 0]].push({...one, color: hairs[r() * 5 | 0]}); };
  for (const [d, n, from, to] of [[5.1, 9, 5.35, 7.35], [6.3, 11, 5.3, 7.4], [7.5, 15, 5.3, 7.45]]) for (let i = 0; i < n; i++) { const a = from + i / (n - 1) * (to - from), x = Math.sin(a) * d, z = Math.cos(a) * d, face = Math.atan2(4.6 - x, -4.6 - z) + (r() - .5) * .14; if (Math.hypot(x - .6, z - 8) < 1.2) continue; seats.push({at: [x, F, z], turn: [0, face, 0], color: tone.clone().setScalar(.8 + r() * .3)}); if (r() > .1) sit(x, F, z, face); }
  many(scene, chair(), ash, seats); const shapes = sitter(); many(scene, shapes.coat, cloth, people.map(p => ({...p, color: p.coat}))); many(scene, shapes.skin, skin, people.map(p => ({...p, color: p.skin}))); many(scene, shapes.legs, cloth, people); for (const k in hair) if (hair[k].length) many(scene, shapes[k], hairy, hair[k]); else shapes[k].dispose();
  const player = new T.Group(), self = sitter(true); player.position.set(0, .06, -.62); piano.add(player); for (const [k, material, color] of [['coat', cloth, 0x20222c], ['skin', skin, 0xa06e4c], ['legs', cloth, 0xffffff], ['bun', hairy, 0x1c1412]]) many(player, self[k], material, [{at: [0, 0, 0], color: new T.Color(color)}]); self.short.dispose(); self.bob.dispose();
  solid(piano, box(.8, .07, .36, .015), make('plain', '', {color: 0x17120f, roughness: .45}), [0, .44, -.64]); many(piano, new T.CylinderGeometry(.022, .017, .42, 8), iron, [[-.34, -.78], [.34, -.78], [-.34, -.5], [.34, -.5]].map(([x, z]) => ({at: [x, .21, z]})));
  many(scene, new T.SphereGeometry(.06, 16, 12), hot, globes.map(p => ({at: p})), false); many(scene, new T.CylinderGeometry(.02, .026, .07, 10), blackIron, globes.map(([x, y, z]) => ({at: [x, y + .085, z]})), false); many(scene, new T.CylinderGeometry(.005, .005, 1, 4).translate(0, .5, 0), blackIron, globes.map(([x, y, z]) => ({at: [x, y + .1, z], size: [1, 5.5, 1]})), false);
  const can = solid(scene, new T.CylinderGeometry(.09, .12, .3, 18, 1, true).translate(0, .1, 0), blackIron, spotFrom); can.quaternion.setFromUnitVectors(yUp, new T.Vector3(...aim).negate()); can.castShadow = false;

  // ---------- The lake: clear water over a drowned level, one boat ----------
  const calm = keep(new Mirror(LAKE, {ripple: .035, gain: 1.15}));
  const water = solid(scene, new T.CircleGeometry(12, 96).rotateX(-Math.PI / 2), make('water', `{ vec3 a, b, k = vec3(0., 1., 0.); wrap(grainMap, vAt * .19, k, a); wrap(grainMap, vAt.zyx * .47 + 3., k, b); facing = normalize(vec3(0., 1., 0.) - a * .16 - b * .07); shade = 1.; }`, {color: 0x020605, roughness: .05, transparent: true, opacity: .12, depthWrite: false, fog: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor}, calm), [0, LAKE, 0]); water.castShadow = false;
  many(scene, slab(91), slate, Array.from({length: 170}, () => { const a = r() * 6.283, d = 1 + r() * 8.2, s = .35 + r() * r() * 1.1; return {at: [Math.sin(a) * d, BOTTOM + 1.1 + d * d * .025 + r() * .3, Math.cos(a) * d], turn: [1.2 + r() * .7, r() * 6, r() * .5], size: [s * 1.5, s, .5 + s * .4], color: tone.clone().copy(r() < .5 ? heather : blue).multiplyScalar(.6 + r() * .5)}; }), false);
  const boat = new T.Group(), hull = rowboat(), paint = {roughness: .42, side: T.DoubleSide}; boat.position.set(1.3, LAKE + .02, -1.6); boat.rotation.set(.012, 1.15, .02); scene.add(boat); solid(boat, hull.hull, make('steel', STEEL + SUNK, {color: 0xc23a22, ...paint})); solid(boat, hull.inside, make('wood', WOOD, {color: 0xc89a66, side: T.DoubleSide})); solid(boat, hull.wood, ash);
  boat.updateMatrixWorld(); const post = boat.worldToLocal(lantern.clone()), pole = [post.x, post.y, post.z + 1.5]; boat.localToWorld(lantern.set(...pole)); solid(boat, limb([[pole[0], .1, pole[2]], [pole[0], pole[1] + .3, pole[2]], [pole[0], pole[1] + .34, pole[2] - .06]], .014, 1, 10, 7), blackIron).castShadow = false;
  solid(boat, new T.SphereGeometry(.05, 16, 12), hot, pole).castShadow = false; for (const [y, a, b] of [[.13, .02, .1], [-.11, .085, .085]]) solid(boat, new T.CylinderGeometry(a, b, .04, 14), blackIron, [pole[0], pole[1] + y, pole[2]]).castShadow = false; many(boat, new T.CylinderGeometry(.005, .005, .24, 5), blackIron, [0, 1, 2, 3].map(i => ({at: [pole[0] + Math.sin(i * 1.571) * .078, pole[1] + .01, pole[2] + Math.cos(i * 1.571) * .078]})), false);

  // ---------- Light that moves shadows, and light you can see in the air ----------
  const sun = new T.DirectionalLight(0xffe2ba, 4.2); sun.position.copy(sunAt); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .04; sun.shadow.radius = 2; Object.assign(sun.shadow.camera, {left: -24, right: 24, top: 22, bottom: -22, near: 1, far: 90});
  const spot = new T.SpotLight(0xffdca8, 330, 18, .42, .55, 2); spot.position.set(...spotFrom); spot.target.position.set(...spotTo); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.normalBias = .02; spot.shadow.radius = 3; spot.shadow.camera.near = .5;
  const lamp = (p, power, far) => { const l = new T.PointLight(new T.Color(...LAMP), power, far, 2); l.position.copy(p); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.normalBias = .04; l.shadow.radius = 3; l.shadow.camera.near = .2; return l; };
  const hall = lamp(new T.Vector3(.4, F + 4.4, .8), 30, 15), row = lamp(lantern, 34, 16), lights = [sun, spot, hall, row]; scene.add(...lights, spot.target);
  const halo = new T.BufferGeometry(), spots = [...lampAt.map(p => [p, .85]), ...globes.map(p => [p, .75]), [lantern.toArray(), 1.5]]; halo.setAttribute('position', new T.Float32BufferAttribute(spots.flatMap(s => s[0]), 3)); halo.setAttribute('wide', new T.Float32BufferAttribute(spots.map(s => s[1]), 1)); keep(halo);
  const glare = keep(new T.ShaderMaterial({uniforms: {tall: {value: 800}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute float wide; uniform float tall; varying float far; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); far = -p.z; gl_Position = projectionMatrix * p; gl_PointSize = min(tall * .5 * projectionMatrix[1][1] * wide / max(far, .3), 900.); }', fragmentShader: 'varying float far; void main() { float r = length(gl_PointCoord - .5) * 2., g = max(0., 1. - r); g = g * g * .3 + pow(g, 6.) * .7; gl_FragColor = vec4(vec3(1., .56, .24) * g * smoothstep(.25, 1.4, far) * exp(-far * .035), 1.); }'})), haze = new T.Points(halo, glare); scene.add(haze);
  // The sun reaching into the opening, and the lamp over the piano, as pale shapes in dusty air.
  const air = (color, power, flat) => keep(new T.ShaderMaterial({uniforms: {tint: {value: new T.Color(...color)}, power: {value: power}}, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 n, v; varying float t; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); t = uv.y; n = normalMatrix * normal; v = p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: `uniform vec3 tint; uniform float power; varying vec3 n, v; varying float t; void main() { float edge = pow(abs(dot(normalize(n), normalize(v))), 2.5); gl_FragColor = vec4(tint * power * edge * ${flat ? 'smoothstep(0., .6, t) * smoothstep(1., .86, t)' : 'pow(t, 2.2)'} * smoothstep(.4, 3., -v.z), 1.); }`}));
  const down = sunAt.clone().normalize().negate(), ray = new T.Mesh(keep(new T.CylinderGeometry(3.4, 3.4, 9, 48, 1, true)), air([1, .86, .62], .16, true)); ray.quaternion.setFromUnitVectors(yUp, down.clone().negate()); ray.position.copy(down).multiplyScalar(3.4); scene.add(ray);
  const cone = new T.Mesh(keep(new T.CylinderGeometry(.12, 2.5, 6.3, 48, 1, true)), air([1, .78, .5], .13)); cone.quaternion.setFromUnitVectors(yUp, new T.Vector3(...aim).negate()); cone.position.set(...spotFrom).addScaledVector(new T.Vector3(...aim), 3.1); scene.add(cone);
  const dome = solid(scene, new T.SphereGeometry(380, 40, 24), keep(new T.ShaderMaterial({uniforms: {grainMap: uniforms.grainMap}, side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 v; void main() { v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D grainMap; varying vec3 v;
void main() {
  vec3 d = normalize(v), sun = normalize(vec3(-26., 12., 12.)); float h = max(d.y, 0.), s = max(dot(d, sun), 0.);
  vec3 c = mix(vec3(.74, .74, .72), vec3(.36, .53, .74), smoothstep(0., .3, h)); c = mix(c, vec3(.14, .29, .55), smoothstep(.2, .9, h)); c += vec3(.5, .3, .12) * pow(s, 6.);
  vec2 p = d.xz / (h + .16); float wide = texture2D(grainMap, p * .055).a, fine = texture2D(grainMap, p * .13 + .3).r, up = texture2D(grainMap, p * .055 + sun.xz * .02).a, cloud = smoothstep(.46, .66, wide * .68 + fine * .36) * smoothstep(.0, .12, h);
  c = mix(c, mix(vec3(.60, .64, .71), vec3(1.02, .98, .92), clamp(.55 + (wide - up) * 9. + (fine - .5) * .8, 0., 1.)), cloud * .9);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`})));
  dome.castShadow = dome.receiveShadow = false; dome.renderOrder = -1;
  scene.fog = new T.Fog(day.fog.clone(), day.near, day.far);
  // Shadows are worked out once, on the first picture: nothing here moves.
  for (const l of lights) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; }

  let bright = 1;
  return {
    scene, stops,
    // Daylight gives way to lamplight as the camera goes below the grass, and the eye opens up.
    light(y) { const k = T.MathUtils.smoothstep(-y, -.5, 9); scene.fog.color.copy(day.fog).lerp(dark.fog, k); scene.fog.near = T.MathUtils.lerp(day.near, dark.near, k); scene.fog.far = T.MathUtils.lerp(day.far, dark.far, k); sun.intensity = 4.2 * (1 - T.MathUtils.smoothstep(-y, 12, 22)); bright = T.MathUtils.lerp(.95, 1.5, T.MathUtils.smoothstep(-y, 1, 12)) + T.MathUtils.smoothstep(-y, 38, 48) * .7; ray.visible = y < 3; dome.visible = y > -20; },
    // The picture, with the reflection of whichever polished surface is in sight.
    draw(renderer, camera) {
      const y = camera.position.y; glare.uniforms.tall.value = renderer.getDrawingBufferSize(new T.Vector2()).y; renderer.toneMappingExposure = bright;
      for (const [mirror, on, hide] of [[shine, y > F && y < F + 7.5, [paving, water]], [calm, y > LAKE && y < F - 6, [water, paving]]]) if (on) mirror.draw(renderer, scene, camera, [...hide, haze, cone, ray]); else mirror.uniforms.mirrorOn.value = 0;
      renderer.render(scene, camera);
    },
    dispose() { for (const w of waste) w.dispose(); for (const l of lights) l.dispose(); },
  };
}
