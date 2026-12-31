// Three places on the same ground for SEACHANGE: a meadow, a sea bed and a lava field. Original Praxis code.
// The hills and the ring of standing stones never move. Everything else belongs to one place.
import * as T from 'three';
import {BARK, LICHEN, MOSS, STONE, TURF, blades, clear, dress, flower, grow, leaves, merge, paint, plant, plantMixed, rock, seeded, sky, stone, tree, tuft} from '../shared-nature-kit/nature.mjs';

export const REACH = 90;
export function ground(x, z) {
  const d = Math.hypot(x, z), hills = Math.sin(x * .11 + 1.3) * Math.cos(z * .09) * 1.6 + Math.sin(x * .23 - z * .17) * .7 + Math.sin(z * .31 + x * .05) * .35;
  return hills * T.MathUtils.smoothstep(d, 5, 20) + 6 * T.MathUtils.smoothstep(d, 26, 62) * (1 + Math.sin(Math.atan2(z, x) * 5 + 1) * .45) + Math.sin(x * 1.3) * Math.sin(z * 1.1) * .04;
}
const V = (...v) => new T.Vector3(...v);
const LOOK = {
  meadow: {fog: [0xc3d9e8, 26, 120], sun: [0xffe9c2, 4, [-14, 11, 9]], fill: [0xb4d2f5, 0x6d7a35, 1.3], sky: {top: 0x2468b8, clouds: .62, glow: .35, cloudShade: 0x93abc6}},
  sea: {fog: [0x0f5c74, 5, 48], sun: [0xe6fff4, 3, [5, 24, 7]], fill: [0x86cdd6, 0x4a7470, 1.5], sky: {top: 0x7fe0e0, below: 0x0a3a4c, glow: .8, disc: .9985, discPower: 2.5, curve: 1.5}},
  ember: {fog: [0x3a1712, 8, 78], sun: [0xffa468, 2.6, [-20, 9, -14]], fill: [0x8a6a78, 0xe0582a, 2.1], sky: {top: 0x07060b, below: 0x8a2a10, glow: .35, disc: .99999, discPower: 0, clouds: .95, cloudColor: 0x7a2f1c, cloudShade: 0x140d12, curve: .4}},
};
// Light rippling on whatever lies under the water, and strongest on what faces up.
const RIPPLE = `{ vec2 p = vAt.xz * .16 + vAt.y * vec2(.05, .08), q = (texture2D(grainMap, p * .7).yz - .5) * .8; float a = texture2D(grainMap, p + q).a, b = texture2D(grainMap, p * 1.35 - q + .37).a, line = pow(1. - min(1., abs(a - b) * 9.), 5.); totalEmissiveRadiance += diffuseColor.rgb * sunLight * line * max(0., facing.y * .8 + .2) * .5 * exp(-length(vAt - cameraPosition) * .035); }`;
const SEABED = `{ vec4 far = texture2D(grainMap, vAt.xz * .021), mid = texture2D(grainMap, vAt.xz * .12), near = texture2D(grainMap, vAt.xz * 1.6); float d = length(vAt - cameraPosition), w = vAt.x * 1.1 + vAt.z * .5 + (far.r - .5) * 22. + (mid.r - .5) * 3.2, r = 1. - smoothstep(8., 26., d);
  facing = normalize(facing - vec3(1.1, 0., .5) * cos(w * 9.) * .16 * r - vec3(mid.y - .5, 0., mid.z - .5) * .6 - vec3(near.y - .5, 0., near.z - .5) * .5 * r); diffuseColor.rgb *= (.7 + .4 * mid.r + .25 * near.r) * (1. + .1 * sin(w * 9.) * r); }`;

export function buildPlace(name) {
  const look = LOOK[name], scene = new T.Scene(), r = seeded({meadow: 11, sea: 23, ember: 37}[name]), toward = V(...look.sun[2]).normalize(), sun = {toward, color: new T.Color(look.sun[0]).multiplyScalar(look.sun[1])};
  scene.name = name; scene.fog = new T.Fog(...look.fog);
  const light = new T.DirectionalLight(look.sun[0], look.sun[1]); light.position.copy(toward).multiplyScalar(45); light.castShadow = true; light.shadow.mapSize.set(4096, 4096); light.shadow.normalBias = .03; light.shadow.bias = -.0004; light.shadow.radius = 2.5; Object.assign(light.shadow.camera, {left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 95});
  // The sky is a mesh, so the boundary can cross it like any other surface.
  scene.add(light, new T.HemisphereLight(...look.fill), sky({radius: REACH, horizon: look.fog[0], sun: toward, sunColor: look.sun[0], ...look.sky}));
  // Land: close together where the stones stand, wide apart in the distance.
  const land = new T.PlaneGeometry(2, 2, 220, 220).rotateX(-Math.PI / 2), lp = land.attributes.position, open = v => Math.sign(v) * (Math.abs(v) * 20 + Math.abs(v) ** 3 * 58);
  for (let i = 0; i < lp.count; i++) { const x = open(lp.getX(i)), z = open(lp.getZ(i)); lp.setXYZ(i, x, ground(x, z), z); }
  land.computeVertexNormals();
  const spots = (count, near, far, make = () => ({}), {power = .5, need = () => true} = {}) => { const out = []; for (let i = 0; i < count; i++) { const a = r() * 6.283, d = near + r() ** power * (far - near), x = Math.sin(a) * d, z = Math.cos(a) * d; if (!need(x, z)) continue; const s = {x, z, turn: r() * 6.283, ...make(x, z, d)}; s.y = ground(x, z) + (s.y ?? 0); out.push(s); } return out; };
  const wild = (x, z) => Math.sin(x * .55 + 1) * Math.cos(z * .47) + Math.sin(x * .21 - z * .33) * .8, boulder = (from, to) => () => { const s = from + r() ** 2 * (to - from); return {size: [s * 1.3, s * .85, s], y: s * .1}; };
  // The stones: same place and shape everywhere, so the eye has something to hold on to.
  const q = seeded(5), ring = Array.from({length: 9}, (_, i) => { const a = i / 9 * Math.PI * 2 + .2, h = 2.6 + q() * 1.5, x = Math.sin(a) * 6, z = Math.cos(a) * 6; return {x, z, y: ground(x, z) + h * .5 - .2, size: [1.25 + q() * .5, h * 1.08, .75 + q() * .3], turn: a + (q() - .5) * .3, lean: (q() - .5) * .14, roll: (q() - .5) * .14}; });
  const stones = m => plantMixed(scene, [51, 57, 63].map(s => rock(s, {box: true, detail: 12, worn: .05})), m, ring);
  let soil;
  if (name === 'meadow') {
    soil = dress(stone(0x5f7f2c), TURF, {sun}); stones(dress(stone(0xa8a296), STONE + LICHEN + MOSS, {sun}));
    // Dense near the ring, taller and thinner further off, where the ground's own color takes over.
    plantMixed(scene, [1, 2, 3, 4, 5].map(s => tuft(s, {color: [0x7c9c36, 0x6b9334, 0x8aa444, 0x7f9a3a, 0x5f8a30][s - 1], dry: s === 3 ? .5 : .12, light: true, count: 7, width: .016})), blades(sun), spots(12500, 0, 34, (x, z, d) => ({size: (.6 + r() * .6) * (.85 + .2 * wild(x, z)) * (1 + d * .016)}), {power: .62}), {cast: false});
    [flower(0xe5402e, {petals: 5, size: .06, cup: .55, middle: 0x2a1c1c, height: .5}), flower(0xf7f4ea, {petals: 11, size: .046, height: .44}), flower(0x6d72d8, {petals: 8, size: .042, height: .5, middle: 0x8f7be0}), flower(0xf5c927, {petals: 6, size: .034, height: .4})]
      .forEach((g, k) => plant(scene, g, blades(sun, {thin: .8}), spots(1300, .5, 24, () => ({size: .9 + r() * .7, lean: (r() - .5) * .3, roll: (r() - .5) * .3}), {need: (x, z) => wild(x + k * 9, z - k * 5) > .5}), {cast: false}));
    const trees = [3, 12, 27].map(s => tree(s, {twigs: false})), at = [...spots(75, 21, 40, () => ({size: .95 + r() * .8, y: -.1})), ...spots(110, 40, 62, () => ({size: 1.2 + r() * .9, y: -.1}))];
    plantMixed(scene, trees.map(t => t.wood), dress(stone(0x8a7462), BARK, {sun}), at); plantMixed(scene, trees.map(t => t.leaves), leaves('leaf', 0x7f9f3c, sun), at);
    plantMixed(scene, [rock(4), rock(9)], dress(stone(0x8b867a), STONE + LICHEN, {sun}), spots(40, 3, 26, boulder(.12, .8)));
  } else if (name === 'sea') {
    soil = dress(stone(0xb3a585), SEABED + RIPPLE, {sun}); stones(dress(stone(0x7f958c), STONE + MOSS + RIPPLE, {sun}));
    const living = (color, code = '', more = {}) => dress(stone(color, {vertexColors: true, roughness: .75, ...more}), `{ vec3 a; vec4 g = wrap(vLocal * 2.3 + vSeed, sides(facing), a); diffuseColor.rgb *= .65 + .7 * g.r; facing = normalize(facing - a * .7); shade *= .55 + .45 * smoothstep(-.1, .45, vLocal.y); }` + code + RIPPLE, {sun});
    // Branching coral with pale tips, grooved round coral, and flat fans.
    const branch = seed => { const g = grow(seed, {height: .5, radius: .085, levels: 2, split: [6, 4], spread: .85, lift: .5, shrink: .62, from: .15}).wood, p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < c.count; i++) { const k = .8 + 1.1 * T.MathUtils.smoothstep(p.getY(i), .25, .95); c.setXYZ(i, k, k, k); } return g; };
    const tones = [0xf07f6a, 0xf2b38a, 0xd2527c, 0xe9c46a, 0x9a6fd0], pick = () => tones[r() * 5 | 0], thickets = Array.from({length: 13}, () => { const a = r() * 6.283, d = 3.4 + r() * 10; return [Math.sin(a) * d, Math.cos(a) * d, pick()]; }), near = (count, spread, make) => thickets.flatMap(([x0, z0, color]) => Array.from({length: count}, () => { const x = x0 + (r() + r() - 1) * spread, z = z0 + (r() + r() - 1) * spread; return {x, z, y: ground(x, z) - .03, turn: r() * 6.283, color: r() < .7 ? color : pick(), ...make()}; }));
    plantMixed(scene, [3, 7, 12].map(branch), living(0xffffff), near(17, 1.5, () => ({size: .5 + r() * .8, lean: (r() - .5) * .4, roll: (r() - .5) * .4})));
    plantMixed(scene, [rock(4, {planes: 3, worn: .06}), rock(9, {planes: 4, worn: .08})].map(g => paint(g, 0xffffff)), living(0xffffff, `{ vec4 g = texture2D(grainMap, vLocal.xz * .9 + vLocal.y * .4 + vSeed); float groove = abs(sin(g.r * 38. + g.a * 9.)); diffuseColor.rgb *= .45 + .75 * groove; shade *= .6 + .4 * groove; }`), near(4, 1.6, () => { const s = .16 + r() * .34; return {size: [s, s * .75, s], color: [0xd8a05a, 0xb9c46a, 0xc77a8a, 0x8fb8a0][r() * 4 | 0]}; }));
    const fan = merge(Array.from({length: 13}, (_, i) => { const a = (i / 12 - .5) * 2.1, bone = Array.from({length: 6}, (_, k) => V(Math.sin(a * (.4 + k * .12)) * k * .16, Math.cos(a * (.4 + k * .12)) * k * .16, Math.sin(k + i) * .02)); return new T.TubeGeometry(new T.CatmullRomCurve3(bone), 7, .011, 4); })); plant(scene, fan, living(0xffffff, '', {side: T.DoubleSide}), near(2, 1.4, () => ({size: .7 + r() * .8, color: [0xb0489a, 0xe0607a, 0xe8a04a][r() * 3 | 0]})));
    plantMixed(scene, [rock(5), rock(14)], dress(stone(0x6f8580), STONE + MOSS + RIPPLE, {sun}), [...near(4, 1.7, boulder(.1, .5)), ...spots(60, 12, 34, boulder(.2, 1.6))]);
    // Kelp: a stem with long ruffled leaves, in stands around the clearing.
    const kelp = seed => { const k = seeded(seed), parts = [], sway = t => V(Math.sin(t * 5 + seed) * .35 * t, t * 7, Math.cos(t * 4 + seed) * .3 * t); for (let i = 0; i < 30; i++) { const t = .04 + i / 30 * .95, p = sway(t), a = i * 2.4, out = V(Math.cos(a), 0, Math.sin(a)), l = 1 + k() * .6, at = [], n = [], c = [], ring = []; for (let m = 0; m <= 6; m++) { const u = m / 6, w = .15 * Math.sin(Math.min(1, u * 1.1 + .06) * Math.PI) ** .6, mid = p.clone().addScaledVector(out, l * u * .8).add(V(0, l * (.42 * u - .55 * u * u), 0)); ring.push([-1, 1].map(s => mid.clone().add(V(-out.z * s * w, Math.sin(u * 14 + s) * .025, out.x * s * w)))); } for (let m = 0; m < 6; m++) for (const [b, s] of [[m, 0], [m, 1], [m + 1, 1], [m, 0], [m + 1, 1], [m + 1, 0]]) { const v = ring[b][s]; at.push(v.x, v.y, v.z); n.push(out.x * .4, .9, out.z * .4); const f = (.45 + .55 * t) * (.8 + b * .05); c.push(f, f, f); } const g = new T.BufferGeometry(); for (const [key, v] of [['position', at], ['normal', n], ['color', c]]) g.setAttribute(key, new T.Float32BufferAttribute(v, 3)); parts.push(g); } parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length: 9}, (_, i) => sway(i / 8))), 20, .02, 4)); return merge(parts); };
    plantMixed(scene, [1, 4, 8].map(kelp), dress(stone(0x8f8c34, {vertexColors: true, side: T.DoubleSide, roughness: .5}), 'facing *= faceDirection; shade *= vColor.g;' + RIPPLE, {sun, thin: .5}), spots(240, 14, 34, () => ({size: .7 + r() * .75}), {need: (x, z) => wild(x * .7, z * .7) > -.1}));
    // Low sea grass between the stones.
    plantMixed(scene, [1, 2, 3].map(s => tuft(s, {count: 9, height: .7, width: .012, color: 0x5f9a52, dry: 0, bend: .7})), blades(sun), spots(2600, 1, 22, () => ({size: .5 + r() * .7}), {need: (x, z) => wild(x, z) > .55}), {cast: false});
    // Fish in five shoals, each facing the way its shoal swims.
    const body = new T.SphereGeometry(.2, 10, 8), bp = body.attributes.position; for (let i = 0; i < bp.count; i++) { const z = bp.getZ(i) / .2, k = 1 - .45 * T.MathUtils.smoothstep(-z, .1, 1); bp.setXYZ(i, bp.getX(i) * .34 * k, bp.getY(i) * .62 * k, z * .27); } body.computeVertexNormals();
    const fin = (...p) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; }, fish = merge([body, fin(0, 0, -.22, 0, .12, -.4, 0, .02, -.34), fin(0, 0, -.22, 0, .02, -.34, 0, -.12, -.4), fin(0, .1, .08, 0, .17, -.08, 0, .07, -.14), fin(0, -.09, .02, 0, -.15, -.1, 0, -.06, -.12)]);
    const shoals = Array.from({length: 5}, (_, i) => { const a = i * 1.35 + .5; return {x: Math.sin(a) * (4 + r() * 5), z: Math.cos(a) * (4 + r() * 5), up: 2.4 + r() * 3.4, turn: r() * 6.283}; });
    plant(scene, fish, dress(stone(0xffffff, {side: T.DoubleSide, roughness: .3, metalness: .35}), `{ float back = smoothstep(-.02, .07, vLocal.y), bar = smoothstep(.0, .03, abs(fract(vLocal.z * 7.) - .5) - .3); diffuseColor.rgb = mix(vec3(.75, .82, .82), diffuseColor.rgb * (.6 + .4 * bar), back); if (length(vLocal - vec3(sign(vLocal.x) * .045, .02, .17)) < .02) diffuseColor.rgb = vec3(.01); }`, {sun}), Array.from({length: 190}, (_, i) => { const g = shoals[i % 5], x = g.x + (r() + r() - 1) * 2.6, z = g.z + (r() + r() - 1) * 2.6; return {x, z, y: Math.max(ground(x, z) + .8, g.up + (r() + r() - 1) * .9), size: .6 + r() * .5, turn: g.turn + (r() - .5) * .35, lean: (r() - .5) * .2, color: [0x3f8fc0, 0xf2b02b, 0x4aa6a0, 0xe8743a, 0x5a78c8][i % 5]}; }));
  } else {
    // Dark crust with glowing cracks, wider and brighter where the rock is thin.
    const GLOW = `{ vec4 far = texture2D(grainMap, vAt.xz * .03), mid = texture2D(grainMap, vAt.xz * .3); vec4 crack = texture2D(crackMap, vAt.xz * .075 + (mid.yz - .5) * .05); float heat = smoothstep(.47, .66, far.a + (mid.r - .5) * .25) * smoothstep(-2.5, .2, 1.2 - max(0., vAt.y)), edge = crack.r, melt = smoothstep(.75 - heat * .55, .98 - heat * .3, edge);
  vec3 fire = mix(vec3(1.4, .07, .01), vec3(5., 1.5, .22), smoothstep(.72, 1., edge) * (.35 + .65 * heat)); totalEmissiveRadiance += fire * melt * (.25 + heat) + vec3(.55, .05, .01) * heat * edge * edge; diffuseColor.rgb *= 1. - .6 * melt; facing = normalize(facing - vec3(crack.g - .5, 0., crack.b - .5) * 1.8); shade *= 1. - .5 * edge; }`, cracks = {crackMap: {value: pattern()}};
    soil = dress(stone(0x5c5150, {roughness: .8}), STONE + GLOW, {sun, uniforms: cracks}); soil.userData.map = cracks.crackMap.value;
    stones(dress(stone(0x7d6f6c), STONE + `{ float low = 1. - smoothstep(.0, 1.3, vAt.y); totalEmissiveRadiance += vec3(.5, .075, .015) * low * low * (.5 + .5 * texture2D(grainMap, vAt.xy * .3).r); }`, {sun}));
    // Six-sided basalt columns in stepped clusters, like a cooled lava flow.
    const column = new T.CylinderGeometry(.5, .52, 1, 6, 1).toNonIndexed(); column.computeVertexNormals(); const basalt = dress(stone(0x71635f), STONE + `{ float low = 1. - smoothstep(0., 2.2, vAt.y - vSeed); totalEmissiveRadiance += vec3(.3, .035, .008) * low * low; }`, {sun}), clusters = [];
    for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = 19 + r() * 32, cx = Math.sin(a) * d, cz = Math.cos(a) * d, tall = 1.5 + r() * 6; for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) { const x = (u + v / 2) * .88, z = v * .76, e = Math.hypot(x, z); if (e > 2.6 || r() < .12) continue; const h = tall * (1.1 - e * .3) * (.75 + r() * .5) + .3; clusters.push({x: cx + x, z: cz + z, y: ground(cx + x, cz + z) + h / 2 - .6, size: [1, h + .6, 1], turn: 0, lean: .06 * Math.sin(i), roll: .06 * Math.cos(i * 2)}); } }
    plant(scene, column, basalt, clusters); plantMixed(scene, [[4, .16], [9, .16], [17, .2]].map(([s, worn]) => rock(s, {worn, detail: 3})), dress(stone(0x665a58), STONE, {sun}), [...spots(420, 2, 32, boulder(.05, .6)), ...spots(60, 12, 40, boulder(.4, 1.8))]);
    plant(scene, new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({color: new T.Color(2.6, .55, .05)}), spots(520, 1, 26, () => ({y: .2 + r() * r() * 9, size: .008 + r() * r() * .022})), {cast: false, receive: false});
  }
  const base = new T.Mesh(land, soil); base.receiveShadow = true; scene.add(base); return scene;

  // Cracks: how close each point is to the border between two cells, and which way it slopes.
  function pattern() {
    const n = 512, cells = 30, dots = Array.from({length: cells}, () => [r(), r()]), h = new Float32Array(n * n), data = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 9, b = 9; const u = x / n + Math.sin(y / n * 12.566) * .018 + Math.sin(y / n * 50.27) * .005, v = y / n + Math.sin(x / n * 18.85) * .014 + Math.sin(x / n * 62.83) * .004; for (const [i, j] of dots) { let dx = Math.abs(u - i) % 1, dy = Math.abs(v - j) % 1; dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } h[y * n + x] = Math.exp(-(b - a) * 42); }
    const at = (x, y) => h[(y + n) % n * n + (x + n) % n]; for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) data.set([at(x, y) * 255, 127.5 - (at(x + 1, y) - at(x - 1, y)) * 500, 127.5 - (at(x, y + 1) - at(x, y - 1)) * 500, 255].map(v => Math.max(0, Math.min(255, v))), k);
    const t = new T.DataTexture(data, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
  }
}
export function disposePlace(scene) { scene.traverse(o => o.material?.userData?.map?.dispose()); clear(scene); }
