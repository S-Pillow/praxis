// The place: a hill, a shaft lined with split slate, a hall and a lake. Original Praxis code.
// Everything is made from numbers in meters; y is height above the grass, so -30 is 30 m down.
// To use another place, keep the shape of what `buildMine` returns: {scene, stops, light(y), dispose()}.
import * as T from 'three';

const random = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const LAKE = -52, HALL = -33;
// How wide the shaft is at each depth.
const WIDTH = [[0, 4.4], [-5, 3.5], [-11, 3.9], [-16, 4.3], [-21, 3.5], [-24, 3.6], [-26, 6.6], [-29, 8.8], [HALL, 9.2], [HALL - .6, 3.7], [-42, 3.7], [-45, 6.5], [-48, 9], [LAKE - .5, 10]];
export function width(y) { for (let i = 1; i < WIDTH.length; i++) if (y >= WIDTH[i][0]) { const [a, p] = WIDTH[i - 1], [b, q] = WIDTH[i]; return T.MathUtils.lerp(p, q, T.MathUtils.smoothstep((a - y) / (a - b), 0, 1)); } return WIDTH.at(-1)[1]; }

export const stops = [
  {eye: [-9.5, 4.6, 13], look: [1, 1.4, 0], via: [{eye: [-2.2, 4.4, 4.2], look: [.6, -5, -.6]}, {eye: [-.6, -1.5, 1.2], look: [1.2, -9, -1.4]}]}, // on the grass, then over the edge
  {eye: [-1.3, -9.5, 1.6], look: [2.6, -11.9, -2.4], via: [{eye: [-.2, -22, .8], look: [1, -29, -2]}, {eye: [.2, -26.4, 2.2], look: [1.4, -31.5, -2.4]}]}, // in the seam
  {eye: [.6, -29.6, 8], look: [1.6, -32.2, -1.5], via: [{eye: [.8, -31.4, 3], look: [.6, -36, -.6]}, {eye: [.6, -35, .8], look: [.6, -43, -1]}, {eye: [1, -44, 1.2], look: [.8, -50, -1.6]}]}, // behind the audience, then down through the floor
  {eye: [4.6, -50.2, 4.8], look: [-.1, -50.7, -3.5]},    // just above the lake
];
const day = {fog: new T.Color(0xb9c8d6), near: 40, far: 200}, dark = {fog: new T.Color(0x0b0c14), near: 9, far: 34};

export function buildMine() {
  const scene = new T.Scene(), r = random(7), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), size = new T.Vector3(), tone = new T.Color(), waste = [];
  const keep = thing => { waste.push(thing); return thing; }, paint = (color, more) => keep(new T.MeshStandardMaterial({color, roughness: .85, ...more}));
  const many = (parent, geometry, material, list, shadow = true) => {
    const mesh = keep(new T.InstancedMesh(keep(geometry), material, list.length));
    list.forEach((o, i) => { mesh.setMatrixAt(i, m.compose(at.set(...o.at), q.setFromEuler(e.set(...(o.turn || [0, 0, 0]))), size.set(...(o.size || [1, 1, 1])))); if (o.color) mesh.setColorAt(i, o.color); });
    mesh.castShadow = mesh.receiveShadow = shadow; mesh.computeBoundingSphere(); parent.add(mesh); return mesh;
  };
  const solid = (parent, geometry, material, where = [0, 0, 0]) => { const mesh = new T.Mesh(keep(geometry), material); mesh.position.set(...where); mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };

  // ---------- Slate: rows of split blocks, laid ring by ring ----------
  const heather = new T.Color(0x6b5a78), blue = new T.Color(0x56657c), green = new T.Color(0x5e7466), earth = new T.Color(0x4a3a2c), stone = paint(0xffffff, {roughness: .58, metalness: .05, flatShading: true});
  const block = () => { const g = new T.BoxGeometry(1, 1, 1, 2, 1, 3).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 37 + z * 91 + y * 17); p.setXYZ(i, x + n * .035, y + Math.sin(n * 50) * .05, z); } g.computeVertexNormals(); return g; };
  function wall(parent, top, bottom) {
    const list = [];
    for (let y = top; y > bottom;) {
      const h = .22 + r() * r() * .75, mid = y - h / 2, wide = width(mid), n = Math.max(10, Math.round(2 * Math.PI * wide / 1.7)), twist = r() * 6.3, vein = Math.sin(mid * .55) + Math.sin(mid * 1.7) * .4;
      const row = mid > -1.2 ? earth : vein > .75 ? green : vein < -.35 ? blue : heather;
      for (let i = 0; i < n; i++) { const a = twist + i / n * 2 * Math.PI, deep = 5, back = wide + deep / 2 + (r() - .35) * .55; list.push({at: [Math.sin(a) * back, mid + Math.sin(a) * .12, Math.cos(a) * back], turn: [(r() - .5) * .05, a, .035], size: [2 * Math.PI * wide / n * 1.35 + .35, h * 1.22, deep], color: tone.clone().copy(row).multiplyScalar(.72 + r() * .5)}); }
      y -= h;
    }
    return many(parent, block(), stone, list);
  }
  wall(scene, -.4, -43);

  // ---------- The hill, its grass and the winding tower ----------
  const rise = (x, z) => { const d = Math.hypot(x, z); return (Math.sin(x * .06 + 1) * Math.cos(z * .05) * 3 + Math.sin(x * .19 + z * .13) * .5) * T.MathUtils.smoothstep(d, 7, 40) - T.MathUtils.smoothstep(d, 45, 140) * 16; };
  const hill = new T.RingGeometry(4.5, 170, 96, 60).rotateX(-Math.PI / 2), hp = hill.attributes.position; for (let i = 0; i < hp.count; i++) { const d = Math.hypot(hp.getX(i), hp.getZ(i)); if (d > 4.6) { const k = 4.5 + (d - 4.5) ** 1.45 / 1.0; const s = Math.min(k, 170) / d; hp.setX(i, hp.getX(i) * s); hp.setZ(i, hp.getZ(i) * s); } hp.setY(i, rise(hp.getX(i), hp.getZ(i))); } hill.computeVertexNormals();
  const turf = solid(scene, hill, paint(0x66753e, {roughness: 1})); turf.castShadow = false;
  const blade = new T.ConeGeometry(.05, 1, 3, 1, true).translate(0, .5, 0), greens = [0x7f8f45, 0x5e7038, 0xa39a55].map(c => new T.Color(c));
  many(scene, blade, paint(0xffffff, {roughness: 1}), Array.from({length: 9000}, () => { const a = r() * 6.283, d = 4.6 + 26 * r() ** 1.5, x = Math.sin(a) * d, z = Math.cos(a) * d; return {at: [x, rise(x, z) - .03, z], turn: [(r() - .5) * .7, r() * 6, (r() - .5) * .7], size: [1, .18 + r() * .42, 1], color: greens[r() * 3 | 0]}; }), false);
  const peaks = []; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + r() * .1, d = 128 + r() * 34, h = 10 + r() * 20; peaks.push({at: [Math.sin(a) * d, h * .32 - 16, Math.cos(a) * d], turn: [0, r() * 6, 0], size: [22 + r() * 22, h, 20 + r() * 16]}); }
  many(scene, new T.IcosahedronGeometry(1, 1), paint(0x7f8da0, {flatShading: true, roughness: 1}), peaks, false);
  const iron = paint(0x2f3237, {roughness: .5, metalness: .6}), oak = paint(0x7a5a3c), rust = paint(0xa4492c, {roughness: .6, metalness: .3}), beams = [], beam = (a, b, t = .2) => { const v = new T.Vector3(...b).sub(new T.Vector3(...a)), g = new T.BoxGeometry(t, v.length(), t); const mesh = solid(scene, g, rust); mesh.position.set(...a).addScaledVector(v, .5); mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); beams.push(mesh); };
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam([x * 4.7, -.4, z * 4.7], [x * 1.1, 9, z * 1.1], .3);
  for (const [h, w] of [[3, 3.55], [6, 2.35], [9, 1.15]]) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) beam([a[0] * w, h, a[1] * w], [b[0] * w, h, b[1] * w], .16);
  const wheel = solid(scene, new T.TorusGeometry(1.5, .09, 8, 48), iron, [0, 10.1, 0]); for (let i = 0; i < 6; i++) { const s = solid(wheel, new T.CylinderGeometry(.035, .035, 3, 6), iron); s.rotation.z = i / 6 * Math.PI; }
  // The hoist: a rope over the wheel and a cage waiting at the hall.
  const F = HALL + .3, cage = new T.Group(); cage.position.set(-1.5, F + 1.1, 0); scene.add(cage); solid(scene, new T.CylinderGeometry(.025, .025, 10.1 - F - 3.3, 5), iron, [-1.5, (10.1 + F + 3.3) / 2, 0]);
  for (const y of [0, 2.2]) solid(cage, new T.BoxGeometry(1.5, .1, 1.5), y ? iron : oak, [0, y, 0]); for (let i = 0; i < 16; i++) { const k = (i % 4) / 4 * 1.4 - .7, [x, z] = [[k, -.7], [.7, k], [-k, .7], [-.7, -k]][i >> 2]; solid(cage, new T.CylinderGeometry(.02, .02, 2.2, 5), iron, [x, 1.1, z]); }

  // ---------- Stair: one tread every 24 cm, hung from two rails ----------
  const treads = [], outer = [], inner = [], stair = y => Math.min(width(y) - .75, 2.9), TURN = -.42;
  for (let y = -.2; y > LAKE + 1.4; y -= .24) { const a = y * TURN - 2.45, d = stair(y); treads.push({at: [Math.sin(a) * d, y, Math.cos(a) * d], turn: [0, a, 0], size: [.34, .06, 1.15]}); for (const [rail, k, up] of [[outer, .55, 0], [inner, -.55, 1]]) rail.push(new T.Vector3(Math.sin(a) * (d + k), y + up, Math.cos(a) * (d + k))); }
  many(scene, new T.BoxGeometry(1, 1, 1), oak, treads);
  many(scene, new T.CylinderGeometry(.014, .014, 1, 4).translate(0, .5, 0), iron, treads.map((t, i) => ({at: [inner[i].x, t.at[1], inner[i].z]})), false);
  for (const [line, t] of [[outer, .05], [inner, .028]]) solid(scene, new T.TubeGeometry(new T.CatmullRomCurve3(line), 700, t, 5), iron);
  // Lamps on the stair. They glow; only the few real lights below light the rock.
  const glow = keep(new T.MeshBasicMaterial({color: new T.Color(3, 1.9, .9), fog: false})), bulbs = []; for (let i = 14; i < outer.length; i += 13) bulbs.push({at: [inner[i].x, inner[i].y + .12, inner[i].z]});
  many(scene, new T.SphereGeometry(.055, 10, 8), glow, bulbs, false);

  // ---------- The hall: a floor with the shaft going through it ----------
  const floor = new T.Shape().absarc(0, 0, 10.5, 0, Math.PI * 2); floor.holes.push(new T.Path().absarc(0, 0, 3.75, 0, Math.PI * 2, true));
  solid(scene, new T.ExtrudeGeometry(floor, {depth: .3, bevelEnabled: false, curveSegments: 64}).rotateX(Math.PI / 2), paint(0x6a5c74, {roughness: .5}), [0, HALL + .3, 0]);
  const piano = new T.Group(); piano.position.set(4.7, F, -4.4); piano.rotation.y = 2.35; scene.add(piano);
  const lid = new T.Shape(); lid.moveTo(-.75, 0); lid.lineTo(.75, 0); lid.lineTo(.75, .7); lid.bezierCurveTo(.72, 1.25, .2, 1.1, .1, 1.7); lid.bezierCurveTo(0, 2.25, -.75, 2.25, -.75, 1.7); lid.closePath();
  const lacquer = paint(0x0c0c10, {roughness: .18, metalness: .2}), body = new T.ExtrudeGeometry(lid, {depth: .34, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2}).rotateX(Math.PI / 2);
  solid(piano, body, lacquer, [0, 1, 0]); const open = solid(piano, new T.ExtrudeGeometry(lid, {depth: .03, bevelEnabled: false}).rotateX(Math.PI / 2).translate(.75, 0, 0), lacquer, [-.75, 1.05, 0]); open.rotation.z = .62;
  solid(piano, new T.BoxGeometry(1.4, .05, .24), paint(0xe9e4d8, {roughness: .4}), [0, .78, -.12]); solid(piano, new T.BoxGeometry(.75, .08, .34), paint(0x231a1a), [0, .5, -.65]);
  many(piano, new T.CylinderGeometry(.05, .035, .68, 8), lacquer, [[-.62, .15], [.62, .15], [-.3, 1.75]].map(([x, z]) => ({at: [x, .34, z]})));
  // People: a coat and a head each. Seated in two curved rows, facing the piano.
  const coats = [0x7d2f3a, 0x31506b, 0xb98a3e, 0x3d5a47, 0x8a8494, 0x5a3c62].map(c => new T.Color(c)), skins = [0xe0b696, 0x9a6a4a, 0x5f3f2e, 0xcf9d78].map(c => new T.Color(c)), bodies = [], heads = [], seats = [], person = (x, z, a, h = 0) => { bodies.push({at: [x, F + .72 + h, z], turn: [.06, a, 0], size: [1, 1, .8], color: coats[r() * 6 | 0]}); heads.push({at: [x, F + 1.24 + h, z], color: skins[r() * 4 | 0]}); };
  for (const [d, n, from] of [[5.2, 9, .1], [6.4, 11, .05], [7.6, 13, 0]]) for (let i = 0; i < n; i++) { const a = 3.0 + from + i / (n - 1) * 2.3 + 2.2, x = Math.sin(a) * d, z = Math.cos(a) * d, face = Math.atan2(4.7 - x, -4.4 - z); seats.push({at: [x, F + .22, z], turn: [0, face, 0], size: [.46, .44, .44]}); if (r() > .12) person(x, z, face); }
  person(4.7 + Math.sin(2.35) * -.62, -4.4 + Math.cos(2.35) * -.62, 2.35, .04);
  many(scene, new T.BoxGeometry(1, 1, 1), oak, seats); many(scene, new T.CapsuleGeometry(.2, .42, 4, 10), paint(0xffffff, {roughness: 1}), bodies); many(scene, new T.SphereGeometry(.125, 14, 10), paint(0xffffff, {roughness: .8}), heads);
  const cords = [], globes = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 3.4 + (i % 7) * .62, y = F + 2.7 + Math.sin(i * 1.9) * .7; if (Math.cos(a) * d > 4.4) continue; globes.push({at: [Math.sin(a) * d, y, Math.cos(a) * d], size: [1.2, 1.2, 1.2]}); cords.push({at: [Math.sin(a) * d, y, Math.cos(a) * d], size: [1, 5, 1]}); }
  many(scene, new T.SphereGeometry(.055, 12, 8), glow, globes, false); many(scene, new T.CylinderGeometry(.006, .006, 1, 3).translate(0, .5, 0), iron, cords, false);

  // ---------- The lake: still water is a second, upside-down cave seen through dark glass ----------
  const cave = new T.Group(); scene.add(cave); wall(cave, -43, LAKE - .2);
  const hull = new T.SphereGeometry(1, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), hu = hull.attributes.position; for (let i = 0; i < hu.count; i++) { const z = hu.getZ(i); hu.setXYZ(i, hu.getX(i) * .55 * (1 - z * z * .25), hu.getY(i) * .38 + z * z * .16, z * 1.7); } hull.computeVertexNormals();
  const boat = new T.Group(); boat.position.set(1.3, LAKE + .28, -1.6); boat.rotation.y = 1.15; cave.add(boat); const shell = solid(boat, hull, paint(0xb9452e, {side: T.DoubleSide, roughness: .55})); shell.castShadow = false;
  solid(boat, new T.BoxGeometry(.98, .04, .26), oak, [0, .02, -.3]); solid(boat, new T.BoxGeometry(.9, .04, .24), oak, [0, .04, .7]); solid(boat, new T.CylinderGeometry(.015, .015, .95, 6), iron, [0, .5, 1.3]); solid(boat, new T.SphereGeometry(.09, 14, 10), glow, [0, 1, 1.3]).castShadow = false;
  const still = cave.clone(); still.scale.y = -1; still.position.y = LAKE * 2; scene.add(still);
  solid(scene, new T.CircleGeometry(6, 32).rotateX(-Math.PI / 2), keep(new T.MeshBasicMaterial({color: 0x0a0a11, fog: false})), [0, LAKE * 2 + 43.2, 0]).castShadow = false; // the dark shaft, mirrored
  solid(scene, new T.CircleGeometry(12, 64).rotateX(-Math.PI / 2), keep(new T.MeshBasicMaterial({color: 0x07101a, transparent: true, opacity: .56, depthWrite: false})), [0, LAKE, 0]).castShadow = false;

  // ---------- Light ----------
  const sun = new T.DirectionalLight(0xffe3bd, 3.4); sun.position.set(-26, 24, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .06; Object.assign(sun.shadow.camera, {left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90});
  const sky = new T.HemisphereLight(0xc9dcf2, 0x5a5a48, 1.6), lamps = [];
  scene.add(sun, sky);
  const lamp = (x, y, z, power, reach, color = 0xffd0a0, shadow = false) => { const l = new T.PointLight(color, power, reach, 1.7); l.position.set(x, y, z); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.normalBias = .05; l.shadow.radius = 3; } scene.add(l); lamps.push(l); };
  lamp(0, -3, 0, 14, 9, 0xcfe0f5); lamp(.2, -10.2, .6, 40, 12); lamp(0, -24, 0, 14, 9); lamp(-1.6, -19, -1, 16, 9);
  lamp(.6, F + 5, 1.2, 120, 17, 0xffcf9a, true); lamp(-1, -39, .5, 14, 9);
  const lantern = boat.localToWorld(new T.Vector3(0, 1.05, 1.3)); lamp(lantern.x, lantern.y, lantern.z, 40, 13, 0xffc48a); lamp(lantern.x, 2 * LAKE - lantern.y, lantern.z, 40, 13, 0xffc48a); lamp(-1.5, -46.5, -1.5, 16, 13, 0x86a8d8);
  const dome = solid(scene, new T.SphereGeometry(260, 32, 20), keep(new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 v; void main() { v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 v; void main() { float h = max(v.y, 0.0); vec3 c = mix(vec3(.72, .70, .66), vec3(.36, .50, .68), smoothstep(0.0, .28, h)); c = mix(c, vec3(.13, .24, .42), smoothstep(.2, .9, h)); c += vec3(.5, .28, .1) * pow(max(dot(v, normalize(vec3(-26.0, 12.0, 12.0))), 0.0), 5.0); gl_FragColor = vec4(c, 1.0); #include <colorspace_fragment>
}`.replace('gl_FragColor = vec4(c, 1.0); #include', 'gl_FragColor = vec4(c, 1.0);\n#include')})));
  dome.castShadow = dome.receiveShadow = false;
  // From the grass a shaft looks black. These veils darken it and lift as the camera goes in.
  const veil = keep(new T.MeshBasicMaterial({color: 0x07080d, transparent: true, depthWrite: false, fog: false})); for (let y = -1; y > -8; y -= 1) { const v = solid(scene, new T.CircleGeometry(5.2, 40).rotateX(-Math.PI / 2), veil, [0, y, 0]); v.castShadow = v.receiveShadow = false; }
  scene.fog = new T.Fog(day.fog.clone(), day.near, day.far);
  // Shadows are worked out once: nothing here moves.
  for (const l of [sun, ...lamps]) if (l.castShadow) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; }

  return {
    scene, stops,
    // Daylight gives way to lamplight as the camera goes below the grass.
    light(y) { const k = T.MathUtils.smoothstep(-y, -.5, 9); veil.opacity = .42 * (1 - T.MathUtils.smoothstep(-y, -4, 0)); veil.visible = veil.opacity > 0; scene.fog.color.copy(day.fog).lerp(dark.fog, k); scene.fog.near = T.MathUtils.lerp(day.near, dark.near, k); scene.fog.far = T.MathUtils.lerp(day.far, dark.far, k); sky.intensity = T.MathUtils.lerp(1.6, .22, k); sun.intensity = 3.4 * (1 - T.MathUtils.smoothstep(-y, 6, 20)); },
    dispose() { for (const w of waste) w.dispose(); for (const l of [sun, ...lamps]) l.dispose(); },
  };
}
