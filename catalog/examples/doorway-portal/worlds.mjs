// Four small worlds made only from simple shapes. Original Praxis code. Everything is
// placed around the doorway at the origin, with a clear path along Z.
import * as T from 'three';

function random(seed) { return () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const wave = (x, z) => Math.sin(x * .31 + 1.3) * Math.cos(z * .23) + .5 * Math.sin(x * .13 - z * .41 + 2.1);

function base({sky, horizon, fog, sun, sunColor, sunPower, ambient, ground, hills = 1.1}) {
  const scene = new T.Scene();
  scene.fog = new T.Fog(fog ?? horizon, 14, 62); scene.background = new T.Color(horizon);
  const dome = new T.SphereGeometry(70, 32, 20), p = dome.attributes.position, colors = [], a = new T.Color(horizon), b = new T.Color(sky), c = new T.Color();
  for (let i = 0; i < p.count; i++) { c.lerpColors(a, b, Math.pow(T.MathUtils.clamp(p.getY(i) / 70 + .02, 0, 1), .6)); colors.push(c.r, c.g, c.b); }
  dome.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  scene.add(new T.Mesh(dome, new T.MeshBasicMaterial({vertexColors: true, side: T.BackSide, fog: false, depthWrite: false})));
  scene.add(new T.HemisphereLight(sky, ground, ambient));
  const light = new T.DirectionalLight(sunColor, sunPower); light.position.set(...sun); light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048); light.shadow.normalBias = .05; Object.assign(light.shadow.camera, {left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60});
  scene.add(light);
  // Level near the path, rolling further out.
  const land = new T.PlaneGeometry(130, 130, 110, 110); land.rotateX(-Math.PI / 2);
  const q = land.attributes.position, height = (x, z) => wave(x, z) * hills * T.MathUtils.smoothstep(Math.abs(x), 2.5, 16) + T.MathUtils.smoothstep(Math.hypot(x, z), 24, 60) * hills * 4;
  for (let i = 0; i < q.count; i++) q.setY(i, height(q.getX(i), q.getZ(i)));
  land.computeVertexNormals();
  const floor = new T.Mesh(land, new T.MeshStandardMaterial({color: ground, roughness: 1})); floor.receiveShadow = true; scene.add(floor);
  return {scene, height};
}
// Many copies of one shape. `place` returns [x, z, size, turn, lift] or nothing to skip.
function scatter({scene, height}, geometry, options, count, place, shade) {
  const mesh = new T.InstancedMesh(geometry, new T.MeshStandardMaterial({roughness: .9, ...options}), count), o = new T.Object3D(), color = new T.Color();
  let n = 0;
  for (let i = 0; i < count; i++) {
    const at = place(i); if (!at) continue;
    const [x, z, size, turn = 0, lift = 0] = at;
    o.position.set(x, height(x, z) + lift, z); o.rotation.set(0, turn, 0); o.scale.set(...[size].flat(), ...(Array.isArray(size) ? [] : [size, size])); o.updateMatrix();
    mesh.setMatrixAt(n, o.matrix); if (shade) mesh.setColorAt(n, color.set(shade(i))); n++;
  }
  mesh.count = n; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); return mesh;
}
const beside = (r, from, to) => { const a = r() * 6.283, d = from + Math.sqrt(r()) * (to - from), x = Math.cos(a) * d; return Math.abs(x) < 2.1 ? null : [x, Math.sin(a) * d]; };

const BUILD = {
  winter() {
    const w = base({sky: 0x9fb3c4, horizon: 0xdfe6ea, sun: [-9, 14, 10], sunColor: 0xfff0dc, sunPower: 2.2, ambient: 2.1, ground: 0xe9eef1}), r = random(3), trees = [];
    for (let i = 0; i < 190; i++) { const p = beside(r, 4, 42); if (p) trees.push([...p, .75 + r() * .75, r() * 6]); }
    scatter(w, new T.CylinderGeometry(.07, .15, 6, 7).translate(0, 3, 0), {color: 0x57504c}, trees.length, i => trees[i]);
    // Bare branches.
    const twig = new T.CylinderGeometry(.012, .045, 1.7, 5).translate(0, .85, 0), many = new T.InstancedMesh(twig, new T.MeshStandardMaterial({color: 0x625a55}), trees.length * 7), o = new T.Object3D();
    trees.forEach(([x, z, s], t) => { for (let k = 0; k < 7; k++) { o.position.set(x, w.height(x, z) + (2.3 + k * .52) * s, z); o.rotation.set(0, k * 2.4 + t, .95 - k * .05, 'YXZ'); o.scale.setScalar(s * (1.15 - k * .09)); o.updateMatrix(); many.setMatrixAt(t * 7 + k, o.matrix); } });
    many.castShadow = true; many.frustumCulled = false; w.scene.add(many);
    scatter(w, new T.SphereGeometry(1, 14, 10), {color: 0xf1f5f7}, 60, () => { const p = beside(r, 3, 26); return p && [...p, [.5 + r(), .22 + r() * .2, .5 + r()], r() * 6]; });
    return w.scene;
  },
  meadow() {
    const w = base({sky: 0x3f8fd8, horizon: 0xcfe9f2, sun: [8, 15, -8], sunColor: 0xfff2cf, sunPower: 3.6, ambient: 1.5, ground: 0x6d9c3a, hills: 1.5}), r = random(11);
    scatter(w, new T.ConeGeometry(.035, .5, 4).translate(0, .22, 0), {}, 9000, () => { const x = (r() - .5) * 44, z = (r() - .5) * 48; return Math.abs(x) < .7 ? null : [x, z, .5 + r() * .9, r() * 6]; }, () => ['#7fb043', '#5c8f31', '#96bd55'][r() * 3 | 0]);
    scatter(w, new T.SphereGeometry(.055, 7, 5), {emissive: 0xffffff, emissiveIntensity: .05}, 1500, () => { const p = beside(r, 1, 20); return p && [...p, .7 + r(), 0, .38 + r() * .2]; }, () => ['#f4d13d', '#e8586b', '#ffffff', '#a86bd1'][r() * 4 | 0]);
    const t = []; for (let i = 0; i < 26; i++) { const p = beside(r, 9, 34); if (p) t.push([...p, .9 + r() * .8, r() * 6]); }
    scatter(w, new T.CylinderGeometry(.14, .24, 2.4, 8).translate(0, 1.2, 0), {color: 0x6e4b33}, t.length, i => t[i]);
    for (const [dx, y, dz, s] of [[0, 3.1, 0, 1.45], [.9, 2.6, .3, 1], [-.8, 2.7, -.3, 1.1]]) scatter(w, new T.IcosahedronGeometry(s, 2).translate(dx, y, dz), {color: 0x4c8a34}, t.length, i => t[i]);
    return w.scene;
  },
  desert() {
    const w = base({sky: 0x5b4a86, horizon: 0xf6a869, sun: [-7, 5.5, -13], sunColor: 0xffb070, sunPower: 4.4, ambient: 1.35, ground: 0xc9763f, hills: 1.9}), r = random(23);
    const sun = new T.Mesh(new T.CircleGeometry(6, 48), new T.MeshBasicMaterial({color: 0xffe2a8, fog: false})); sun.position.set(-17, 13, -60); sun.lookAt(0, 2, 0); w.scene.add(sun);
    const rock = new T.IcosahedronGeometry(1, 1), p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const k = .82 + .3 * Math.abs(Math.sin(p.getX(i) * 7 + p.getY(i) * 5)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } rock.computeVertexNormals();
    scatter(w, rock, {flatShading: true}, 90, () => { const q = beside(r, 3, 30); return q && [...q, [.2 + r() * .7, .2 + r() * .6, .2 + r() * .7], r() * 6]; }, () => ['#a5552f', '#b8683a', '#8c4630'][r() * 3 | 0]);
    scatter(w, rock, {flatShading: true, color: 0xa3522f}, 14, i => { const s = i % 2 ? 1 : -1; return [s * (8 + r() * 16), -6 - i * 2.6, [1.3 + r(), 5 + r() * 7, 1.3 + r()], r() * 6]; });
    const arm = new T.CapsuleGeometry(.16, 1.5, 5, 10).translate(0, .85, 0);
    scatter(w, arm, {color: 0x5d7a45}, 24, () => { const q = beside(r, 3.4, 18); return q && [...q, .8 + r() * .8, 0]; });
    return w.scene;
  },
  night() {
    const w = base({sky: 0x0b1838, horizon: 0x27486e, sun: [6, 14, -10], sunColor: 0x9fc4ff, sunPower: 1.7, ambient: .8, ground: 0x1d3a3a, hills: 1.2}), r = random(41);
    const moon = new T.Mesh(new T.CircleGeometry(3, 48), new T.MeshBasicMaterial({color: 0xeaf2ff, fog: false})); moon.position.set(13, 26, -58); moon.lookAt(0, 2, 0); w.scene.add(moon);
    const t = []; for (let i = 0; i < 120; i++) { const p = beside(r, 4.5, 38); if (p) t.push([...p, .8 + r() * .8, r() * 6]); }
    scatter(w, new T.CylinderGeometry(.1, .2, 2, 7).translate(0, 1, 0), {color: 0x2a2530}, t.length, i => t[i]);
    for (const [y, s] of [[1.2, 1.35], [2.4, 1.05], [3.5, .7]]) scatter(w, new T.ConeGeometry(s, 1.9, 9).translate(0, y + .95, 0), {color: 0x1c4a4a}, t.length, i => t[i]);
    // Glowing caps, and a few real lights so the glow reaches the ground.
    const m = []; for (let i = 0; i < 90; i++) { const p = beside(r, 2.2, 13); if (p) m.push([...p, .5 + r() * 1.1, 0]); }
    scatter(w, new T.CylinderGeometry(.03, .045, .32, 6).translate(0, .16, 0), {color: 0xb9d8d0}, m.length, i => m[i]);
    scatter(w, new T.SphereGeometry(.15, 14, 8, 0, 6.284, 0, 1.6).translate(0, .28, 0), {color: 0x59f0d0, emissive: 0x36e6c2, emissiveIntensity: 1.7}, m.length, i => m[i]);
    for (const [x, z] of [[-2.8, -3], [3, -5.5], [-3.4, -9], [2.8, 2.5]]) { const l = new T.PointLight(0x4df5d2, 7, 6, 1.6); l.position.set(x, .7, z); w.scene.add(l); }
    return w.scene;
  },
};
export const WORLDS = Object.keys(BUILD);
export function buildWorld(name) { if (!Object.hasOwn(BUILD, name)) throw new Error(`Unknown world: ${name}`); return BUILD[name](); }
export function disposeWorld(scene) {
  scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); if (o.isInstancedMesh) o.dispose(); o.shadow?.dispose(); });
  scene.clear();
}
