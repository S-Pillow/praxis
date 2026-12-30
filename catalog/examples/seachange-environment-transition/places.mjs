// Three places on the same ground for SEACHANGE: a meadow, a sea bed and a lava field. Original Praxis code.
// The hills and the ring of standing stones never move. Everything else belongs to one place.
import * as T from 'three';

const random = seed => () => { seed = Math.imul(seed ^ seed >>> 15, seed | 1); seed ^= seed + Math.imul(seed ^ seed >>> 7, seed | 61); return ((seed ^ seed >>> 14) >>> 0) / 4294967296; };
export const REACH = 90;
export function ground(x, z) {
  const d = Math.hypot(x, z), hills = Math.sin(x * .11 + 1.3) * Math.cos(z * .09) * 1.6 + Math.sin(x * .23 - z * .17) * .7 + Math.sin(z * .31 + x * .05) * .35;
  return hills * T.MathUtils.smoothstep(d, 5, 20) + 6 * T.MathUtils.smoothstep(d, 26, 62) * (1 + Math.sin(Math.atan2(z, x) * 5 + 1) * .45) + Math.sin(x * 1.3) * Math.sin(z * 1.1) * .04;
}
const LOOK = {
  meadow: {sky: [0x2f7fd0, 0xa9d3ee, 0xe9f1e6], fog: [0xc3dbe2, 24, 110], sun: [0xfff0d0, 3.4, [-14, 22, 10]], fill: [0xbfdcff, 0x6a7a3a, 1.5], land: [0x5f8f33, 0x86a944, 0x4b7a2c], stone: 0x9b9a90},
  sea: {sky: [0x4fc4c9, 0x137a92, 0x063f5a], fog: [0x0b5a72, 5, 52], sun: [0x9ff0e4, 2.3, [4, 26, 6]], fill: [0x4bc0cc, 0x0b3a44, 1.7], land: [0xb9ad86, 0x9c9a78, 0xd0c39a], stone: 0x5d7a72},
  ember: {sky: [0x0b0a12, 0x2a1420, 0x9a2f14], fog: [0x35151a, 10, 80], sun: [0xff8a4c, 1.4, [-20, 8, -14]], fill: [0x4a3550, 0xc43a10, 1.1], land: [0x1c191c, 0x2a2426, 0x131114], stone: 0x2b2729},
};

export function buildPlace(name) {
  const look = LOOK[name], scene = new T.Scene(), r = random({meadow: 11, sea: 23, ember: 37}[name]), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), size = new T.Vector3(), tone = new T.Color();
  scene.name = name; scene.fog = new T.Fog(...look.fog);
  const sun = new T.DirectionalLight(look.sun[0], look.sun[1]); sun.position.set(...look.sun[2]).multiplyScalar(1.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .04; sun.shadow.bias = -.0005; Object.assign(sun.shadow.camera, {left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90});
  scene.add(sun, new T.HemisphereLight(...look.fill));
  // Sky: a painted dome that the boundary can cross like any other surface.
  const dome = new T.SphereGeometry(REACH, 64, 40), p = dome.attributes.position, paint = new Float32Array(p.count * 3), stops = look.sky.map(c => new T.Color(c));
  for (let i = 0; i < p.count; i++) { const h = Math.max(0, p.getY(i) / REACH); tone.copy(stops[2]).lerp(stops[1], T.MathUtils.smoothstep(h, 0, .22)).lerp(stops[0], T.MathUtils.smoothstep(h, .15, .85)); tone.toArray(paint, i * 3); }
  dome.setAttribute('color', new T.BufferAttribute(paint, 3)); scene.add(new T.Mesh(dome, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide, fog: false})));
  // Land.
  const land = new T.PlaneGeometry(150, 150, 220, 220).rotateX(-Math.PI / 2), lp = land.attributes.position, lc = new Float32Array(lp.count * 3), colors = look.land.map(c => new T.Color(c)), hot = new T.Color(0xff5a14);
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), z = lp.getZ(i); lp.setY(i, ground(x, z)); const n = .5 + .5 * Math.sin(x * .7 + Math.sin(z * .5) * 2), k = .5 + .5 * Math.sin(z * .9 - x * .4 + 2);
    tone.copy(colors[0]).lerp(colors[1], n * .7).lerp(colors[2], k * .5).toArray(lc, i * 3);
  }
  land.computeVertexNormals(); land.setAttribute('color', new T.BufferAttribute(lc, 3));
  const soil = new T.MeshStandardMaterial({vertexColors: true, roughness: name === 'ember' ? .75 : 1});
  if (name !== 'meadow') { const t = pattern(name); soil.emissiveMap = t; soil.emissive = name === 'sea' ? new T.Color(0x3c8f86) : new T.Color(0xffffff); soil.emissiveIntensity = name === 'sea' ? .55 : 2.2; }
  const base = new T.Mesh(land, soil); base.receiveShadow = true; scene.add(base);
  const scatter = (geometry, material, count, spot, shadow = true) => {
    const mesh = new T.InstancedMesh(geometry, material, count);
    for (let i = 0; i < count; i++) { const s = spot(i); at.set(s.x, ground(s.x, s.z) + (s.y || 0), s.z); mesh.setMatrixAt(i, m4.compose(at, q.setFromEuler(e.set(s.a || 0, s.turn ?? r() * 6.3, s.b || 0)), size.set(s.w, s.h ?? s.w, s.d ?? s.w))); if (s.color !== undefined) mesh.setColorAt(i, tone.set(s.color).multiplyScalar(.75 + r() * .5)); }
    mesh.castShadow = mesh.receiveShadow = shadow; mesh.computeBoundingSphere(); scene.add(mesh); return mesh;
  };
  const around = (near, far) => { const a = r() * Math.PI * 2, d = near + (far - near) * Math.sqrt(r()); return {x: Math.sin(a) * d, z: Math.cos(a) * d}; }, matte = (color, more) => new T.MeshStandardMaterial({color, roughness: .9, ...more});
  // The stones: same place and shape everywhere, so the eye has something to hold on to.
  const s = random(5), block = lumpy(new T.BoxGeometry(1, 1, 1, 5, 9, 5), .1, 3); scatter(block, matte(look.stone, {flatShading: true}), 9, i => { const a = i / 9 * Math.PI * 2 + .2, h = 2.5 + s() * 1.5; return {x: Math.sin(a) * 6, z: Math.cos(a) * 6, y: h / 2 - .25, w: 1.1 + s() * .5, h, d: .65 + s() * .25, turn: a + (s() - .5) * .3, a: (s() - .5) * .14, b: (s() - .5) * .14}; });
  if (name === 'meadow') {
    const trees = Array.from({length: 90}, () => ({...around(21, 54), k: .8 + r() * .9}));
    scatter(new T.CylinderGeometry(.11, .19, 2.4, 7), matte(0x5a4634), 90, i => ({...trees[i], y: 1.1 * trees[i].k, w: trees[i].k}));
    const crown = lumpy(new T.IcosahedronGeometry(1, 3), .28, 8); scatter(crown, matte(0xffffff, {flatShading: true}), 270, i => { const t = trees[i / 3 | 0], k = t.k; return {x: t.x + (r() - .5) * 1.1 * k, z: t.z + (r() - .5) * 1.1 * k, y: (2.5 + (i % 3) * .75) * k, w: (1.15 - (i % 3) * .22) * k, color: [0x5b8f36, 0x74a03c, 0x4a7d34][i % 3]}; });
    scatter(blade(), matte(0xffffff, {side: T.DoubleSide}), 9000, () => ({...around(0, 24), w: .7 + r() * .7, h: .5 + r() * .8, color: [0x6e9f38, 0x88b04a, 0x587f2c][r() * 3 | 0]}), false);
    scatter(new T.SphereGeometry(.05, 7, 5), matte(0xffffff), 900, () => ({...around(1, 22), y: .3 + r() * .18, w: .8 + r() * .7, color: [0xf6e27a, 0xffffff, 0xd9567c, 0x7a6fd0][r() * 4 | 0]}), false);
  }
  if (name === 'sea') {
    scatter(kelp(), matte(0xffffff, {side: T.DoubleSide}), 520, () => { const p = around(21, 46); return {...p, w: .8 + r() * .5, h: 4 + r() * 6, color: [0x5d7a2c, 0x7d8f33, 0x3f6b3a][r() * 3 | 0]}; });
    const coral = lumpy(new T.IcosahedronGeometry(1, 4), .5, 5); scatter(coral, matte(0xffffff), 130, () => ({...around(2, 13), y: .1, w: .25 + r() * .6, h: .2 + r() * .5, color: [0xd9566b, 0xe88a4a, 0xb45fc0, 0xe9c46a][r() * 4 | 0]}));
    scatter(branch(), matte(0xffffff), 110, () => ({...around(3, 13), w: .5 + r() * .8, color: [0xf07f6a, 0xf2b8a0, 0xc94f7c][r() * 3 | 0]}));
    const shoal = Array.from({length: 5}, () => ({...around(3, 11), up: 3 + r() * 4, turn: r() * 6.3})); scatter(fish(), matte(0xffffff, {roughness: .35, metalness: .3}), 170, i => { const g = shoal[i % 5], x = g.x + (r() - .5) * 4, z = g.z + (r() - .5) * 4; return {x, z, y: g.up - ground(x, z) + (r() - .5) * 1.4, w: .8 + r() * .5, turn: g.turn + (r() - .5) * .4, color: [0xbfe6ea, 0xf2c14b, 0x9fc6e8][i % 3]}; });
  }
  if (name === 'ember') {
    const spire = lumpy(new T.ConeGeometry(1, 1, 7, 6), .22, 4); scatter(spire, matte(0x211c1f, {flatShading: true, roughness: .7}), 150, () => { const h = 1.5 + r() * 6.5; return {...around(21, 56), y: h * .42, w: .7 + r() * 1.4, h, a: (r() - .5) * .3, b: (r() - .5) * .3}; });
    scatter(new T.IcosahedronGeometry(1, 0), matte(0x2a2326, {flatShading: true}), 420, () => ({...around(2, 34), y: .06, w: .1 + r() * .4, a: r() * 3}));
    scatter(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({color: new T.Color(4, 1.3, .3)}), 420, () => { const p = around(1, 26); return {...p, y: .3 + r() * r() * 9, w: .015 + r() * .03}; }, false);
  }
  return scene;

  // Glowing cracks for the lava field, rippling light for the sea bed.
  function pattern(kind) {
    const n = 512, cells = 26, dots = Array.from({length: cells}, () => [r(), r()]), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), image = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let a = 9, b = 9; const u = x / n + Math.sin(y / n * 12.566) * .018, v = y / n + Math.sin(x / n * 18.85) * .014;
      for (const [i, j] of dots) { let dx = Math.abs(u - i) % 1, dy = Math.abs(v - j) % 1; dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      const edge = b - a, k = (y * n + x) * 4, l = kind === 'sea' ? Math.exp(-edge * 34) : Math.exp(-edge * 95); image.data.set(kind === 'sea' ? [l * 210, l * 255, l * 235, 255] : [l * 255, l * l * 120, l ** 4 * 40, 255], k);
    }
    g.putImageData(image, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.setScalar(kind === 'sea' ? 17 : 11); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
}
// Push points in and out by a smooth pattern, moving matching corners together so no gap opens.
function lumpy(g, amount, scale) { const p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + amount * (Math.sin(v.x * scale + 1) * Math.sin(v.y * scale * 1.3 + 2) + Math.sin(v.z * scale * 1.1) * .6); p.setXYZ(i, v.x * k, v.y * (scale === 3 ? 1 : k), v.z * k); } g.computeVertexNormals(); return g; }
function strip(points) { const g = new T.BufferGeometry(), at = [], n = [], index = []; points.forEach(([x, y, z, w], i) => { at.push(x - w, y, z, x + w, y, z); n.push(-.3, .8, .5, .3, .8, .5); if (i) { const k = i * 2; index.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(index); return g; }
const blade = () => strip([[0, 0, 0, .035], [.02, .3, .03, .025], [.07, .55, .1, .004]]);
const kelp = () => strip(Array.from({length: 22}, (_, i) => { const h = i / 21; return [Math.sin(h * 7) * .22 * h, h, Math.cos(h * 5) * .2 * h, .16 * Math.sin(Math.min(1, h * 1.05 + .08) * Math.PI) ** .5 * (i % 2 ? 1 : .72) + .008]; }));
function join(list) { const at = [], n = [], index = []; let k = 0; for (const g of list) { at.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (const i of g.index.array) index.push(i + k); k += g.attributes.position.count; g.dispose(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(index); return g; }
function branch() { const r = random(3), parts = []; const grow = (from, way, length, width, level) => { const to = from.clone().addScaledVector(way, length), g = new T.CylinderGeometry(width * .7, width, length, 6).translate(0, length / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way)).translate(...from); parts.push(g); if (level) for (let i = 0; i < 3; i++) grow(to, way.clone().add(new T.Vector3(r() - .5, r() * .5, r() - .5).multiplyScalar(1.5)).normalize(), length * .74, width * .68, level - 1); }; grow(new T.Vector3(), new T.Vector3(0, 1, 0), .5, .09, 3); return join(parts); }
const fish = () => join([new T.SphereGeometry(.2, 10, 8).scale(.35, .55, 1.2), new T.ConeGeometry(.13, .2, 4).rotateX(Math.PI / 2).scale(.25, 1, 1).translate(0, 0, -.3)]);
export function disposePlace(scene) { scene.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.emissiveMap?.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); o.shadow?.dispose(); }); scene.clear(); }
