// The hall for NAVE: piers, vaults, tall windows and their glass, all made in code. Original Praxis code.
import * as T from 'three';

export const BAYS = 6, BAY = 5, WIDE = 6.4, TALL = 15;
// A pointed window outline, `w` half wide, standing on `sill`, springing at `spring`.
function lancet(shape, w, sill, spring, dx = 0) {
  const tip = spring + w * 1.732; shape.moveTo(dx - w, sill); shape.lineTo(dx + w, sill); shape.lineTo(dx + w, spring);
  shape.absarc(dx - w, spring, w * 2, 0, Math.PI / 3, false); shape.absarc(dx + w, spring, w * 2, Math.PI * 2 / 3, Math.PI, false); shape.closePath(); return tip;
}
const random = seed => () => { seed = Math.imul(seed ^ seed >>> 15, seed | 1); seed ^= seed + Math.imul(seed ^ seed >>> 7, seed | 61); return ((seed ^ seed >>> 14) >>> 0) / 4294967296; };

// Leaded glass: leaning shards of color between dark lines. A new pattern for each window.
export const GLASS = {
  sea: ['#0d3f8f', '#1569b8', '#29a3c7', '#7fd3cf', '#dff3e6', '#0a2560', '#f2c14b'],
  fire: ['#a81616', '#d8431a', '#f08a1c', '#f7c948', '#fbeec2', '#6b0f1e', '#2c4fa0'],
  clear: ['#fff6e2', '#fdf0d4', '#f6ead0', '#fffaf0', '#f3e6c8', '#fbf1dc', '#fff6e2'],
};
function pane(name, index) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d'), r = random(index * 977 + 13), colors = GLASS[name];
  g.fillStyle = '#000'; g.fillRect(0, 0, 256, 1024);
  const cols = 4, rows = 15, at = []; for (let j = 0; j <= rows; j++) { at.push([]); for (let i = 0; i <= cols; i++) at[j].push([(i + (i % cols ? (r() - .5) * .75 : 0)) / cols * 256, (j + (j % rows ? (r() - .5) * .8 : 0)) / rows * 1024 + (i - 2) * 18 * Math.sin(j * .7 + index)]); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const q = [at[j][i], at[j][i + 1], at[j + 1][i + 1], at[j + 1][i]], split = r() > .5, wave = Math.sin(j * .55 + index * 1.3) * .5 + .5;
    for (const tri of split ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) { g.fillStyle = colors[Math.min(6, Math.floor((wave * .6 + r() * .55) * 6))]; g.beginPath(); tri.forEach((k, n) => g[n ? 'lineTo' : 'moveTo'](...q[k])); g.closePath(); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 5; g.stroke(); }
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

// Courses of cut stone, three metres to a repeat.
function courses() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = random(41); g.fillStyle = '#9d9486'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0, at = y % 2 * -48; at < 512; x++) { const w = at + 150 > 512 ? 512 - at : 84 + r() * 60, k = 205 + r() * 45; g.fillStyle = `rgb(${k},${k * .985},${k * .96})`; g.fillRect(at + 2, y * 64 + 2, w - 4, 60); at += w; }
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,250,240' : '60,50,40'},${r() * .09})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 7, 1 + r() * 4); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 3, 1 / 3); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
// Joins several shapes into one, so the hall draws in few steps.
function join(list) {
  const total = list.reduce((n, g) => n + g.attributes.position.count, 0), position = new Float32Array(total * 3), normal = new Float32Array(total * 3), index = [], out = new T.BufferGeometry(); let at = 0;
  for (const g of list) { position.set(g.attributes.position.array, at * 3); normal.set(g.attributes.normal.array, at * 3); for (const i of g.index.array) index.push(i + at); at += g.attributes.position.count; g.dispose(); }
  out.setAttribute('position', new T.BufferAttribute(position, 3)); out.setAttribute('normal', new T.BufferAttribute(normal, 3)); out.setIndex(index); return out;
}

export function buildHall() {
  const hall = new T.Group(), long = BAYS * BAY, stone = new T.MeshStandardMaterial({color: 0xb9ab95, roughness: .95, shadowSide: T.DoubleSide}), dark = new T.MeshStandardMaterial({color: 0x8d8170, roughness: .55, shadowSide: T.DoubleSide});
  const masonry = stone.clone(); masonry.map = courses(); masonry.color.set(0xcbbda6);
  const solid = (geometry, material = stone) => { const m = new T.Mesh(geometry, material); m.castShadow = m.receiveShadow = true; hall.add(m); return m; };
  // Both side walls, with an opening in every bay.
  for (const side of [1, -1]) {
    const wall = new T.Shape(); wall.moveTo(-long / 2 - .4, -.5); wall.lineTo(long / 2 + .4, -.5); wall.lineTo(long / 2 + .4, TALL + .4); wall.lineTo(-long / 2 - .4, TALL + .4); wall.closePath();
    for (let i = 0; i < BAYS; i++) { const hole = new T.Path(); lancet(hole, .95, 2.4, 6.7, (i - (BAYS - 1) / 2) * BAY); wall.holes.push(hole); }
    const g = new T.ExtrudeGeometry(wall, {depth: .7, bevelEnabled: false, curveSegments: 10}); g.rotateY(side * Math.PI / 2); g.translate(side * WIDE, 0, 0); solid(g, masonry);
  }
  // Round piers with thin shafts, set in from the walls, carrying pointed arches across the hall.
  const parts = [], arch = [];
  for (let i = 0; i <= BAYS; i++) for (const side of [1, -1]) {
    const z = (i - BAYS / 2) * BAY, x = side * (WIDE - 1.25), put = (g, dx, y, dz) => parts.push(g.translate(x + dx, y, z + dz));
    put(new T.CylinderGeometry(.34, .34, 8, 20), 0, 4, 0); for (const [dx, dz] of [[.36, 0], [-.36, 0], [0, .36], [0, -.36]]) put(new T.CylinderGeometry(.1, .1, 7.7, 10), dx, 4, dz);
    put(new T.CylinderGeometry(.62, .72, .4, 20), 0, .2, 0); put(new T.CylinderGeometry(.5, .6, .18, 20), 0, .48, 0); put(new T.CylinderGeometry(.68, .46, .5, 20), 0, 8, 0); put(new T.BoxGeometry(1.3, .16, 1.3), 0, 8.3, 0);
    // From this pier up to the crown of the vault.
    const w = WIDE - 1.25, curve = new T.CurvePath(), points = []; for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI / 3; points.push(new T.Vector3(side * (-w * .5 + w * 1.5 * Math.cos(a)), 8.3 + Math.sin(a) * w * 1.32, z)); }
    points[14].x = 0; arch.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), 28, .2, 8));
  }
  solid(join(parts)); solid(join(arch));
  // Vault skin above the ribs, ends, roof and floor.
  const skin = new T.Shape(), w = WIDE - 1.25; skin.moveTo(-WIDE - .3, TALL); skin.lineTo(-WIDE - .3, 8.4); skin.lineTo(-w, 8.4); for (let k = 0; k <= 16; k++) { const a = k / 16 * Math.PI / 3; skin.lineTo(-(-w * .5 + w * 1.5 * Math.cos(a)) * (k === 16 ? 0 : 1), 8.45 + Math.sin(a) * w * 1.32); }
  for (let k = 15; k >= 0; k--) { const a = k / 16 * Math.PI / 3; skin.lineTo(-w * .5 + w * 1.5 * Math.cos(a), 8.45 + Math.sin(a) * w * 1.32); } skin.lineTo(w, 8.4); skin.lineTo(WIDE + .3, 8.4); skin.lineTo(WIDE + .3, TALL); skin.closePath();
  solid(new T.ExtrudeGeometry(skin, {depth: long, bevelEnabled: false}).translate(0, 0, -long / 2), masonry);
  for (const end of [-1, 1]) { const g = new T.BoxGeometry(WIDE * 2 + 1.4, TALL, .5).translate(0, TALL / 2, end * (long / 2 + .25)), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * WIDE * 2, uv.getY(i) * TALL); solid(g, masonry); }
  // Flagstones, each a slightly different tone.
  const flags = [], r = random(5), tone = []; for (let i = 0; i < 13; i++) for (let j = 0; j < 29; j++) { const g = new T.BoxGeometry(1.02, .1, 1.01).translate((i - 6) * 1.05, -.05 + r() * .008, (j - 14) * 1.05), k = .72 + r() * .34; flags.push(g); for (let n = 0; n < g.attributes.position.count; n++) tone.push(k, k * .98, k * .94); }
  const floor = join(flags); floor.setAttribute('color', new T.Float32BufferAttribute(tone, 3)); const flagstone = dark.clone(); flagstone.vertexColors = true; solid(floor, flagstone);
  solid(new T.BoxGeometry(WIDE * 2 + 1.4, .3, long).translate(0, -.26, 0), dark);
  // Glass. `userData.glass` tells the light to pass through and take the color.
  const panes = [], outline = new T.Shape(); lancet(outline, .95, 2.4, 6.7);
  const g = new T.ShapeGeometry(outline, 12), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + .95) / 1.9, (p.getY(i) - 2.4) / 5.95);
  for (const side of [1, -1]) for (let i = 0; i < BAYS; i++) {
    const m = new T.Mesh(g, new T.MeshBasicMaterial({side: T.DoubleSide, fog: false})); m.userData = {glass: true, index: i + (side > 0 ? 0 : 20)}; m.position.set(side * (WIDE + .45), 0, (i - (BAYS - 1) / 2) * BAY); m.rotation.y = Math.PI / 2; panes.push(m); hall.add(m);
  }
  return {
    hall,
    glaze(name) { for (const m of panes) { m.material.map?.dispose(); m.material.map = pane(name, m.userData.index); m.material.needsUpdate = true; } },
    // How bright each window looks from inside: strong on the sunny side.
    glow(sunny, shady) { for (const m of panes) m.material.color.setScalar(m.position.x > 0 ? sunny : shady); },
    dispose() { for (const m of panes) m.material.map?.dispose(); masonry.map.dispose(); hall.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); },
  };
}
