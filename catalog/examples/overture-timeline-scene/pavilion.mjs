// An invented pavilion built from simple boxes. `pose(values)` puts every part where the score says.
import * as T from 'three';
import {wave} from './score.mjs';

export function buildPavilion() {
  const scene = new T.Scene(), made = [], keep = x => (made.push(x), x);
  scene.background = new T.Color(); scene.fog = new T.Fog(0xffffff, 40, 120);
  const camera = new T.PerspectiveCamera(30, 1, .1, 200);
  const box = keep(new T.BoxGeometry(1, 1, 1)); box.translate(0, .5, 0); // stands on its base, so it can grow upwards
  const paint = (color, roughness = .9) => keep(new T.MeshStandardMaterial({color, roughness}));
  const pink = paint(0xd6456f), ochre = paint(0xe0982f), lilac = paint(0xa79ad0), chalk = paint(0xeadfca), ground = paint(0xd9b48c), wood = paint(0x6d4630), leaf = paint(0x4f7a4d), cloth = paint(0x24303d);
  const water = paint(0x2f6d78, .12), glow = keep(new T.MeshStandardMaterial({color: 0x3a2a20, emissive: 0xffb45e, emissiveIntensity: 0}));
  const put = (material, [w, h, d], [x, y, z], parent = scene) => { const m = new T.Mesh(box, material); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  const land = new T.Mesh(keep(new T.PlaneGeometry(400, 400)), ground); land.rotation.x = -Math.PI / 2; land.receiveShadow = true; scene.add(land);
  put(chalk, [16.4, .18, 11], [0, 0, 0]); put(chalk, [15.4, .16, 10], [0, .18, 0]);
  const floor = .34, HIGH = 4.4;
  put(water, [5.4, .03, 2.6], [-3.6, floor, 2.4]); put(chalk, [5.6, .1, .1], [-3.6, floor, 1.05]); put(chalk, [5.6, .1, .1], [-3.6, floor, 3.75]);
  const walls = [
    put(pink, [14, 1, .4], [0, floor, -4.4]), put(ochre, [.4, 1, 8.4], [-7, floor, -.2]),
    put(ochre, [.4, 1, 3.4], [2.6, floor, -2.5]), put(pink, [3.2, 1, .4], [5.4, floor, .9]), put(chalk, [.4, 1, 4.8], [7, floor, -2]),
  ];
  const FINS = 19, fins = Array.from({length: FINS}, (_, i) => put(lilac, [.13, 1, .62], [-7 + i * 14 / (FINS - 1), floor, 4.3]));
  // Roof: two beams and a row of slats that turn together.
  const beams = [put(wood, [14.6, .26, .22], [0, floor + HIGH, -4.4]), put(wood, [14.6, .26, .22], [0, floor + HIGH, 4.3])];
  const SLATS = 30, slats = Array.from({length: SLATS}, (_, i) => {
    const pivot = new T.Group(); pivot.position.set(-7 + (i + .5) * 14 / SLATS, floor + HIGH + .34, 0); scene.add(pivot);
    const m = put(chalk, [.455, .05, 9.3], [0, -.025, 0], pivot); m.userData.x = pivot.position.x; return pivot;
  });
  const tree = new T.Group(); tree.position.set(.2, floor, -1.6); scene.add(tree); put(wood, [.16, 1.9, .16], [0, 0, 0], tree);
  const clump = keep(new T.IcosahedronGeometry(1, 1));
  for (const [x, y, z, r] of [[0, 2.5, 0, .85], [.65, 2.2, .3, .6], [-.6, 2.25, -.2, .62], [.1, 3.05, .1, .55], [-.2, 2.1, .6, .5]]) { const m = new T.Mesh(clump, leaf); m.position.set(x, y, z); m.scale.setScalar(r); m.castShadow = m.receiveShadow = true; tree.add(m); }
  put(wood, [3.2, .42, .5], [4.9, floor, -3.7]);
  // Two people, for size.
  const body = keep(new T.CapsuleGeometry(.17, 1, 4, 10)), head = keep(new T.SphereGeometry(.13, 12, 10));
  const people = [[4.6, -1.2, 1], [-1.2, -3, .95]].map(([x, z, s]) => { const g = new T.Group(); for (const [geometry, y] of [[body, .72], [head, 1.5]]) { const m = new T.Mesh(geometry, cloth); m.position.y = y; m.castShadow = true; g.add(m); } g.position.set(x, floor, z); g.scale.setScalar(s); scene.add(g); return g; });

  const strips = [put(glow, [6, .06, .08], [-3.4, floor + 3.7, -4.14]), put(glow, [2.8, .06, .08], [5.4, floor + 3.7, .66])];
  const lamps = [[-3.6, 3.2, -3], [4.8, 3, -1.6]].map(([x, y, z]) => { const l = new T.PointLight(0xffa95c, 0, 16, 1.7); l.position.set(x, y, z); scene.add(l); return l; });
  const sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, {left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 90}); scene.add(sun, sun.target);
  const fill = new T.HemisphereLight(0xffffff, 0xc79a78, 1); scene.add(fill);

  function pose(v, aspect = 1.4) {
    // A narrow picture needs a wider lens to keep the building in it, except indoors.
    const back = aspect < 1.5 && v.lens < 50 ? 1.5 / aspect : 1;
    camera.position.fromArray(v.camera); camera.position.lerpVectors(new T.Vector3(...v.look), camera.position, back);
    scene.fog.near = 60 * back; scene.fog.far = 150 * back; camera.fov = v.lens; camera.aspect = aspect; camera.lookAt(...v.look); camera.updateProjectionMatrix();
    const turn = v.sunTurn * Math.PI / 180, up = v.sunHeight * Math.PI / 180;
    sun.position.set(Math.sin(turn) * Math.cos(up) * 45, Math.sin(up) * 45, Math.cos(turn) * Math.cos(up) * 45);
    sun.color.setRGB(...v.sunColour, T.SRGBColorSpace); sun.intensity = v.sunPower;
    scene.background.setRGB(...v.sky, T.SRGBColorSpace); scene.fog.color.copy(scene.background); fill.color.copy(scene.background).lerp(new T.Color(1, 1, 1), .45); fill.intensity = v.fill;
    for (const w of walls) w.scale.y = HIGH * v.walls;
    fins.forEach((f, i) => { const k = wave(v.fins, i, FINS); f.scale.y = Math.max(.02, HIGH * k); f.rotation.y = (1 - k) * 1.2; });
    for (const b of beams) { b.scale.x = Math.max(.001, 14.6 * Math.min(1, v.roof * 4)); b.position.x = -7.3 + b.scale.x / 2; b.visible = v.roof > 0; }
    slats.forEach((s, i) => { const k = wave(v.roof, i, SLATS, 9); s.visible = k > 0; s.position.y = floor + HIGH + .34 + (1 - k) * 5; s.position.x = s.children[0].userData.x + (1 - k) * 3; s.rotation.z = (1 - k) * 1.4 + v.slats * 1.25; });
    tree.scale.setScalar(v.tree); people.forEach(p => { p.visible = v.walls > .98; }); strips.forEach(s => { s.visible = v.walls > .98; });
    glow.emissiveIntensity = v.lamps * 3; for (const l of lamps) l.intensity = v.lamps * 26;
  }
  return {scene, camera, pose, dispose() { for (const x of made) x.dispose(); sun.shadow.dispose(); sun.dispose(); }};
}
