// An invented pavilion with a pool, a tree and a planted garden. `pose(values)` puts every part where the score says.
import * as T from 'three';
import {BARK, PLASTER, STONE, blades, clear, dress, leaves, limb, merge, paint, plant, plantMixed, rock, seeded, sky, stone, tree, tuft, wood} from '../shared-nature-kit/nature.mjs';
import {wave} from './score.mjs';

const floor = .34, HIGH = 4.4;
// What the walls and the closed roof do to the soft light around them. `roofed` is 0 open to 1 shut, `risen` is how high the walls
// stand, `warm` is how much sunlight there is to throw back. The pink and ochre walls tint what stands near them.
const PLACE = `{ vec2 g = vAt.xz; float back = length(max((abs(g - vec2(0., -4.4)) - vec2(7., .2)), 0.)), west = length(max((abs(g - vec2(-7., -.2)) - vec2(.2, 4.2)), 0.)), mid = length(max((abs(g - vec2(2.6, -2.5)) - vec2(.2, 1.7)), 0.)), front = length(max((abs(g - vec2(5.4, .9)) - vec2(1.6, .2)), 0.)), east = length(max((abs(g - vec2(7., -2.)) - vec2(.2, 2.4)), 0.)), wall = min(min(min(back, west), min(mid, front)), east), up = max(facing.y, 0.);
  float corner = mix(1., mix(.42, 1., smoothstep(0., 1.5, wall)), up * risen) * mix(1., mix(.55, 1., smoothstep(.3, 1.6, vAt.y)), (1. - up) * risen);
  float inside = smoothstep(.25, -.6, max(abs(g.x) - 7., abs(g.y) - 4.35)) * smoothstep(5., 4.4, vAt.y); shade *= corner * mix(1., .34, inside * roofed);
  vec3 toss = vec3(.62, .06, .14) * exp(-back * .75) * step(-4.17, g.y) + vec3(.6, .27, .03) * exp(-west * .8) * step(-6.77, g.x) + vec3(.6, .27, .03) * exp(-mid * 1.1) * .6; totalEmissiveRadiance += diffuseColor.rgb * toss * warm * inside * risen * (1. - .5 * roofed) * .32 * exp(-max(0., vAt.y - 3.) * .5); }`;
const PAVING = `{ vec2 g = vAt.xz / 1.12 + .5, cut = min(fract(g), 1. - fract(g)) * 1.12; float joint = smoothstep(.004, .014, min(cut.x, cut.y)), tone = fract(sin(dot(floor(g), vec2(12.9, 78.2))) * 4375.5); vec4 n = texture2D(grainMap, vAt.xz * .35), f = texture2D(grainMap, vAt.xz * 2.3); if (facing.y > .5) { diffuseColor.rgb *= (.8 + .14 * tone + .22 * (n.r - .5) + .2 * (f.r - .5)) * (.45 + .55 * joint); roughnessFactor = .38 + .5 * n.a; } }`;
const EARTH = `{ vec4 far = texture2D(grainMap, vAt.xz * .017), mid = texture2D(grainMap, vAt.xz * .13), near = texture2D(grainMap, vAt.xz * 1.3); float d = length(vAt - cameraPosition), close = 1. - smoothstep(10., 40., d); diffuseColor.rgb *= (.75 + .5 * mid.r) * mix(1., .55 + .9 * near.r, close); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .19, .085) * (.6 + .8 * mid.r), smoothstep(.5, .64, far.a + (mid.r - .5) * .4) * .75);
  vec2 t = (near.yz - .5) * .9 * close + (mid.yz - .5) * .6; facing = normalize(facing - vec3(t.x, 0., t.y)); vec2 q = max(abs(vAt.xz) - vec2(8.2, 5.5), 0.); shade *= mix(.4, 1., smoothstep(0., 1.1, length(q))); }`;
// Shallow water over small tiles. It mirrors the sky at a low angle and glitters toward the sun.
const WATER = `{ vec3 look = normalize(vAt - cameraPosition); vec2 a = texture2D(grainMap, vAt.xz * .21).yz - .5, b = texture2D(grainMap, vAt.xz * .55 + .3).yz - .5; facing = normalize(vec3(-(a.x * .16 + b.x * .07), 1., -(a.y * .16 + b.y * .07)));
  vec3 bent = refract(look, facing, .75); vec2 under = vAt.xz + bent.xz / max(.2, -bent.y) * .5, tile = under / .17, cut = min(fract(tile), 1. - fract(tile)); float tone = fract(sin(dot(floor(tile), vec2(12.9, 78.2))) * 4375.5), line = smoothstep(.02, .07, min(cut.x, cut.y)), web = pow(1. - min(1., abs(texture2D(grainMap, under * .3).a - texture2D(grainMap, under * .41 + .4).a) * 9.), 5.);
  diffuseColor.rgb *= (.75 + .5 * tone) * mix(1.5, 1., line) * (1. + web * .9); float bounce = .03 + .97 * pow(1. - max(0., dot(-look, facing)), 5.); totalEmissiveRadiance += skyTone * bounce * .85; diffuseColor.rgb *= 1. - bounce; roughnessFactor = .06; }`;

export function buildPavilion() {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .1, 400), r = seeded(5); scene.background = new T.Color(); scene.fog = new T.Fog(0xffffff, 40, 120);
  const sun = new T.DirectionalLight(0xffffff, 3), toward = new T.Vector3(0, 1, 0), uniforms = {roofed: {value: 0}, risen: {value: 0}, warm: {value: 0}, skyTone: {value: new T.Color()}};
  const dome = sky({radius: 220, top: 0xffffff, horizon: 0xffffff, sun: toward, clouds: .55, glow: .3, disc: .99985, curve: .5}), air = dome.userData.uniforms; scene.add(dome);
  const surface = (color, code, more) => dress(stone(color, more), code, {uniforms}), around = code => code + PLACE, box = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0); // stands on its base, so it can grow upwards
  const pink = surface(0xd8507a, around(PLASTER)), ochre = surface(0xe2a03c, around(PLASTER)), chalk = surface(0xeee3d2, around(PLASTER)), lilac = surface(0xa99bd4, around('roughnessFactor = .5;')), paving = surface(0xe6dac6, around(PAVING)), metal = surface(0x2d2a2b, around('roughnessFactor = .5;'));
  const glow = new T.MeshStandardMaterial({color: 0x3a2a20, emissive: 0xffb45e, emissiveIntensity: 0});
  const put = (material, [w, h, d], [x, y, z], parent = scene) => { const m = new T.Mesh(box, material); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const timber = (size, at, seed = 0, parent = scene, color = 0xa8744c) => put(surface(color, around(wood(size, seed))), size, at, parent);

  // The ground is flat near the building and rises to low hills far away.
  const land = new T.PlaneGeometry(2, 2, 120, 120).rotateX(-Math.PI / 2), lp = land.attributes.position; for (let i = 0; i < lp.count; i++) { const open = v => Math.sign(v) * (Math.abs(v) * 30 + Math.abs(v) ** 3 * 190), x = open(lp.getX(i)), z = open(lp.getZ(i)), d = Math.hypot(x, z); lp.setXYZ(i, x, T.MathUtils.smoothstep(d, 60, 170) * (7 + 6 * Math.sin(Math.atan2(z, x) * 5 + 1) + 4 * Math.sin(Math.atan2(z, x) * 11)) , z); }
  land.computeVertexNormals(); const earth = new T.Mesh(land, surface(0xc9a27c, EARTH)); earth.receiveShadow = true; scene.add(earth);
  put(paving, [16.4, .18, 11], [0, 0, 0]); put(paving, [15.4, .16, 10], [0, .18, 0]);
  const pool = put(surface(0x2f9a9c, around(WATER)), [5.4, .03, 2.6], [-3.6, floor, 2.4]); pool.castShadow = false;
  for (const [size, at] of [[[5.72, .09, .14], [-3.6, floor, 1.05]], [[5.72, .09, .14], [-3.6, floor, 3.75]], [[.14, .09, 2.6], [-6.37, floor, 2.4]], [[.14, .09, 2.6], [-.83, floor, 2.4]]]) put(chalk, size, at);
  const walls = [put(pink, [14, 1, .4], [0, floor, -4.4]), put(ochre, [.4, 1, 8.4], [-7, floor, -.2]), put(ochre, [.4, 1, 3.4], [2.6, floor, -2.5]), put(pink, [3.2, 1, .4], [5.4, floor, .9]), put(chalk, [.4, 1, 4.8], [7, floor, -2])];
  const FINS = 19, fins = Array.from({length: FINS}, (_, i) => put(lilac, [.1, 1, .62], [-7 + i * 14 / (FINS - 1), floor, 4.3]));
  // Roof: two beams and a row of slats that turn together.
  const beams = [timber([14.6, .26, .22], [0, floor + HIGH, -4.4], 1), timber([14.6, .26, .22], [0, floor + HIGH, 4.3], 2)], boards = [3, 4, 5, 6].map(s => surface(0xd9b48a, around(wood([.455, .05, 9.3], s))));
  const SLATS = 30, slats = Array.from({length: SLATS}, (_, i) => { const pivot = new T.Group(); pivot.position.set(-7 + (i + .5) * 14 / SLATS, floor + HIGH + .34, 0); scene.add(pivot); put(boards[i * 7 % 4], [.455, .05, 9.3], [0, -.025, 0], pivot).userData.x = pivot.position.x; return pivot; });

  // An olive tree in a round bed, and a dry garden outside. All of it grows together.
  const garden = new T.Group(), olive = tree(12, {size: .8, cards: 3}), grown = new T.Group(), sunny = {toward, color: 0}, foliage = (kind, color) => leaves(kind, color, sunny, {thin: 0}); scene.add(garden, grown); grown.position.set(.2, floor, -1.6);
  const trunk = new T.Mesh(olive.wood, surface(0x9c8672, BARK)), crown = new T.Mesh(olive.leaves, foliage('leaf', 0x8d9f72)); for (const m of [trunk, crown]) { m.scale.setScalar(.66); m.position.y = .02; m.castShadow = m.receiveShadow = true; grown.add(m); }
  const bed = new T.Mesh(new T.CylinderGeometry(.72, .72, .05, 48), surface(0x6b5140, STONE)); bed.position.set(.2, floor + .012, -1.6); bed.receiveShadow = true; scene.add(bed);
  const outside = (count, near, far, make, clump = 0) => { const out = []; for (let i = 0; i < count; i++) { const a = r() * 6.283, d = near + r() ** .8 * (far - near), x = Math.sin(a) * d * 1.25, z = Math.cos(a) * d; if (Math.abs(x) < 9 && Math.abs(z) < 6.3) continue; for (let k = 0; k <= clump; k++) out.push({x: x + (k ? (r() - .5) * 1.6 : 0), z: z + (k ? (r() - .5) * 1.6 : 0), turn: r() * 6.283, ...make()}); } return out; };
  plantMixed(garden, [1, 2, 3].map(s => tuft(s, {count: 26, height: .62, width: .008, spread: .12, bend: 1, color: 0xa9a05a, dry: .6, tip: 1.1})), blades(sunny, {thin: 0}), outside(230, 6.5, 34, () => ({size: .7 + r() * .9}), 3));
  // Agave: thick pointed leaves in a rosette.
  const agave = merge(Array.from({length: 26}, (_, i) => { const a = i * 2.4, up = .25 + i / 26 * 1.15, l = .75 - i / 26 * .2, out = new T.Vector3(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)); return limb([0, .3, .65, 1].map(t => out.clone().multiplyScalar(l * t).add(new T.Vector3(0, t * t * .12, 0))), .06, .003, 5); }));
  plant(garden, agave, surface(0x8fae9c, `diffuseColor.rgb *= .5 + .9 * length(vLocal); roughnessFactor = .6;`), outside(34, 6.6, 20, () => ({size: .7 + r() * .7})));
  plantMixed(garden, [rock(4), rock(9)], surface(0xc4a98e, STONE), outside(46, 6.6, 30, () => { const s = .12 + r() ** 2 * .8; return {size: [s * 1.3, s * .8, s], y: s * .1}; }));
  const others = [3, 27].map(s => tree(s, {twigs: false})), spots = outside(46, 26, 78, () => ({size: .8 + r() * .7, y: -.1})); plantMixed(garden, others.map(t => t.wood), trunk.material, spots); plantMixed(garden, others.map(t => t.leaves), crown.material, spots);

  // A bench, and two people for size.
  timber([3.2, .07, .5], [4.9, floor + .38, -3.7], 7); for (const x of [3.6, 6.2]) put(chalk, [.1, .38, .42], [x, floor, -3.7]);
  const V = (...v) => new T.Vector3(...v), ball = (s, x, y, z, k = [1, 1, 1]) => new T.SphereGeometry(s, 18, 14).scale(...k).translate(x, y, z), coat = new T.LatheGeometry(new T.SplineCurve([[0, .5], [.2, .5], [.19, .8], [.165, 1.02], [.19, 1.26], [.13, 1.4], [.055, 1.45], [.05, 1.5]].map(p => new T.Vector2(...p))).getPoints(20), 22).scale(1.05, 1, .72);
  const person = (cloth, hair) => merge([paint(coat.clone(), cloth), ...[-1, 1].flatMap(s => [paint(limb([V(s * .085, .56, 0), V(s * .09, .3, .015), V(s * .095, .05, -.01)], .075, .05, 9), 0x2c2a33), paint(ball(.055, s * .095, .035, .05, [.85, .65, 1.9]), 0x1d1a1f), paint(limb([V(s * .185, 1.31, 0), V(s * .235, 1.05, -.01), V(s * .215, .8, .06)], .052, .034, 9), cloth), paint(ball(.036, s * .213, .765, .068), 0xc08a68)]), paint(ball(.098, 0, 1.6, .008, [.86, 1.18, 1]), 0xc08a68), paint(ball(.106, 0, 1.63, -.018, [.9, 1.08, .98]), hair)]);
  const people = [[4.6, -1.2, 1, 2.4, 0x2f4a63, 0x2a1d18], [-1.2, -3, .95, .7, 0xe9e2d4, 0x5a3a24]].map(([x, z, s, turn, cloth, hair]) => { const m = new T.Mesh(person(cloth, hair), surface(0xffffff, around('roughnessFactor = .9;'), {vertexColors: true})); m.position.set(x, floor, z); m.rotation.y = turn; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; scene.add(m); return m; }); coat.dispose();

  const strips = [put(glow, [6, .06, .08], [-3.4, floor + 3.7, -4.14]), put(glow, [2.8, .06, .08], [5.4, floor + 3.7, .66])];
  const lamps = [[-3.6, 3.2, -3], [4.8, 3, -1.6]].map(([x, y, z]) => { const l = new T.PointLight(0xffa95c, 0, 16, 1.7); l.position.set(x, y, z); scene.add(l); return l; });
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0012; sun.shadow.normalBias = .06; sun.shadow.radius = 2; Object.assign(sun.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 90}); scene.add(sun, sun.target);
  const fill = new T.HemisphereLight(0xffffff, 0xc79a78, 1), day = new T.Color(), white = new T.Color(1, 1, 1); scene.add(fill);

  function pose(v, aspect = 1.4) {
    // A narrow picture needs a wider lens to keep the building in it, except indoors.
    const back = aspect < 1.5 && v.lens < 50 ? 1.5 / aspect : 1;
    camera.position.fromArray(v.camera); camera.position.lerpVectors(V(...v.look), camera.position, back);
    scene.fog.near = 45 * back; scene.fog.far = 240 * back; camera.fov = v.lens; camera.aspect = aspect; camera.lookAt(...v.look); camera.updateProjectionMatrix();
    const turn = v.sunTurn * Math.PI / 180, up = v.sunHeight * Math.PI / 180, low = 1 - T.MathUtils.smoothstep(v.sunHeight, 3, 30);
    toward.set(Math.sin(turn) * Math.cos(up), Math.sin(up), Math.cos(turn) * Math.cos(up)); sun.position.copy(toward).multiplyScalar(45); air.sunToward.value.copy(toward);
    sun.color.setRGB(...v.sunColour, T.SRGBColorSpace); sun.intensity = v.sunPower * 1.15; day.setRGB(...v.sky, T.SRGBColorSpace);
    // The horizon is the score's sky, a little paler. Overhead it is deeper. Low sun warms one side of it.
    air.skyEdge.value.copy(day).lerp(white, .38 * (1 - low)).lerp(sun.color, low * .16); air.skyBelow.value.copy(air.skyEdge.value); air.skyTop.value.copy(day).multiply(white).multiplyScalar(.62); air.skyTop.value.r *= .55; air.skyTop.value.g *= .8;
    air.skySun.value.copy(sun.color); air.skySet.value.z = .3 + low * .8 * Math.min(1, v.sunPower / 2); air.cloudLit.value.copy(sun.color).multiplyScalar(.35 + .22 * v.sunPower); air.cloudDark.value.copy(day).multiplyScalar(.8);
    scene.background.copy(air.skyEdge.value); scene.fog.color.copy(scene.background); fill.color.copy(day).lerp(white, .45); fill.intensity = v.fill; uniforms.skyTone.value.copy(day);
    uniforms.risen.value = T.MathUtils.smoothstep(v.walls, .3, 1); uniforms.roofed.value = v.roof * (1 - .55 * v.slats); uniforms.warm.value = v.sunPower * Math.sin(up);
    for (const w of walls) w.scale.y = HIGH * v.walls;
    fins.forEach((f, i) => { const k = wave(v.fins, i, FINS); f.scale.y = Math.max(.02, HIGH * k); f.rotation.y = (1 - k) * 1.2; });
    for (const b of beams) { b.scale.x = Math.max(.001, 14.6 * Math.min(1, v.roof * 4)); b.position.x = -7.3 + b.scale.x / 2; b.visible = v.roof > 0; }
    slats.forEach((s, i) => { const k = wave(v.roof, i, SLATS, 9); s.visible = k > 0; s.position.y = floor + HIGH + .34 + (1 - k) * 5; s.position.x = s.children[0].userData.x + (1 - k) * 3; s.rotation.z = (1 - k) * 1.4 + v.slats * 1.25; });
    grown.scale.setScalar(v.tree); garden.visible = v.tree > .26; garden.scale.y = Math.max(.01, T.MathUtils.smoothstep(v.tree, .25, .9)); people.forEach(p => { p.visible = v.walls > .98; }); strips.forEach(s => { s.visible = v.walls > .98; });
    glow.emissiveIntensity = v.lamps * 3; for (const l of lamps) l.intensity = v.lamps * 26;
  }
  return {scene, camera, pose, dispose() { clear(scene); glow.dispose(); sun.dispose(); }};
}
