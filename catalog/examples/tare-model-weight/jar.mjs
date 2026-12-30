// A deliberately heavy test object: a painted jar with far more triangles and a far larger
// picture than any page needs, the way sculpting and scanning tools export. Original Praxis code.
import {curved, random} from '../shared-object-kit/shapes.mjs';
import {Document, WebIO} from './lib/model-tools.module.js';

const TAU = Math.PI * 2;
const OUTSIDE = curved([[0, 0], [.05, 0], [.058, .004], [.083, .06], [.098, .125], [.088, .19], [.06, .226], [.054, .24], [.06, .25]], {steps: 8});
const INSIDE = curved([[.06, .25], [.055, .252], [.049, .24], [.054, .222], [.082, .186], [.091, .125], [.076, .062], [.045, .012], [0, .01]], {steps: 8});
const LID = curved([[0, .243], [.044, .243], [.046, .252], [.062, .253], [.062, .258], [.045, .27], [.016, .277], [.011, .286], [.017, .297], [.012, .305], [0, .307]], {steps: 8});

// Spin a profile into an even grid with texture positions. `relief` moves the surface outward a little.
function spun(profile, around, along, top, relief = () => 0) {
  const run = [0]; for (let i = 1; i < profile.length; i++) run.push(run[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  const total = run.at(-1), at = t => { const d = Math.max(0, Math.min(1, t)) * total; let i = 1; while (i < run.length - 1 && run[i] < d) i++; const k = (d - run[i - 1]) / (run[i] - run[i - 1] || 1); return [0, 1].map(c => profile[i - 1][c] + (profile[i][c] - profile[i - 1][c]) * k); };
  const point = (u, t) => { const [r, y] = at(t), a = u * TAU, R = Math.max(0, r + (r > .02 ? relief(u, t) : 0)); return [Math.cos(a) * R, y, -Math.sin(a) * R]; };
  const position = new Float32Array((around + 1) * (along + 1) * 3), normal = new Float32Array(position.length), uv = new Float32Array(position.length / 3 * 2), index = new Uint32Array(around * along * 6);
  let v = 0, n = 0; const e = .5 / along, f = .5 / around;
  for (let j = 0; j <= along; j++) for (let i = 0; i <= around; i++, v++) {
    const u = i / around, t = j / along, end = j === 0 ? e : j === along ? 1 - e : t;
    const a = point(u - f, end), b = point(u + f, end), c = point(u, end - e), d = point(u, end + e), p = b.map((x, k) => x - a[k]), q = d.map((x, k) => x - c[k]);
    const m = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = Math.hypot(...m) || 1;
    position.set(point(i === around ? 0 : u, t), v * 3); normal.set(m.map(x => x / l), v * 3); uv.set([u, (1 - t) * top], v * 2);
    if (i < around && j < along) { const w = around + 1; index.set([v, v + 1, v + w, v + 1, v + w + 1, v + w], n); n += 6; }
  }
  return {position, normal, uv, index};
}

// image: {bytes, mime} for the outside of the jar. detail 1 is about 230,000 triangles.
export async function jarFile(image, detail = 1) {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('jar scene'), jar = doc.createNode('jar'); scene.addChild(jar);
  const n = v => Math.max(12, Math.round(v * Math.sqrt(detail))), store = (type, a) => doc.createAccessor().setType(type).setArray(a).setBuffer(buffer);
  const ridges = (u, t) => .00035 * Math.sin(t * TAU * 46 + u * TAU) + .0009 * Math.max(0, 1 - Math.abs(t - .3) / .16) * Math.cos(u * TAU * 28);
  const paint = doc.createMaterial('painted stoneware').setRoughnessFactor(.42).setMetallicFactor(0).setBaseColorTexture(doc.createTexture('jar painting').setImage(image.bytes).setMimeType(image.mime));
  const glaze = doc.createMaterial('pale glaze').setRoughnessFactor(.35).setMetallicFactor(0).setBaseColorFactor([.6, .57, .5, 1]), blue = doc.createMaterial('blue glaze').setRoughnessFactor(.22).setMetallicFactor(0).setBaseColorFactor([.018, .05, .19, 1]);
  for (const [name, material, s] of [['outside', paint, spun(OUTSIDE, n(320), n(220), 1, ridges)], ['inside', glaze, spun(INSIDE, n(320), n(70), 1)], ['lid', blue, spun(LID, n(320), n(70), 1)]]) {
    const p = doc.createPrimitive().setMaterial(material).setIndices(store('SCALAR', s.index)).setAttribute('POSITION', store('VEC3', s.position)).setAttribute('NORMAL', store('VEC3', s.normal)).setAttribute('TEXCOORD_0', store('VEC2', s.uv));
    jar.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(p)));
  }
  return new WebIO().writeBinary(doc);
}

// Brush the pattern onto any 2D canvas context: speckled clay, blue bands and a ring of leaves.
export function paintJar(g, w, h) {
  const next = random(11), blue = a => `rgba(24,52,128,${a})`;
  g.fillStyle = '#e9e2d2'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 900; i++) { const r = (.3 + next() * 1.3) * w / 4096; g.fillStyle = next() < .3 ? 'rgba(96,70,44,.55)' : 'rgba(150,128,98,.28)'; g.beginPath(); g.arc(next() * w, next() * h, r * 1.6, 0, TAU); g.fill(); }
  const band = (y, size) => { for (let k = 0; k < 7; k++) { g.strokeStyle = blue(.2 + next() * .2); g.lineWidth = size * h * (.4 + next() * .6); g.beginPath(); const a = next() * TAU; for (let x = 0; x <= 64; x++) g.lineTo(x / 64 * w, y * h + Math.sin(x / 64 * TAU * 3 + a) * h * .0012); g.stroke(); } };
  band(.09, .014); band(.2, .005); band(.225, .01); band(.665, .01); band(.69, .004);
  // One leaf is many thin strokes, darker along one side, as a loaded brush leaves it.
  const leaf = (x, y, angle, length, width) => { g.save(); g.translate(x, y); g.rotate(angle); for (let k = -9; k <= 9; k++) { const s = k / 9; g.strokeStyle = blue(.28 + .3 * (s + 1) / 2 + next() * .14); g.lineWidth = width / 8; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(length * .45, s * width * 1.5, length * (.94 + next() * .06), 0); g.stroke(); } g.restore(); };
  const plants = 9, step = w / plants;
  for (let i = 0; i < plants; i++) for (const wrap of i === 0 ? [0, w] : [0]) {
    const x = i * step + wrap, foot = h * .645, tall = h * .37; g.strokeStyle = blue(.8); g.lineWidth = w * .0018; g.beginPath(); g.moveTo(x, foot); g.quadraticCurveTo(x + step * .1, foot - tall * .5, x, foot - tall); g.stroke();
    for (let k = 0; k < 6; k++) { const t = .12 + k * .15, y = foot - tall * t, size = step * (.47 - k * .045), bend = x + step * .2 * t * (1 - t); leaf(bend, y, -.5 - k * .09, size, step * .075); leaf(bend, y - tall * .05, Math.PI + .5 + k * .09, size, step * .075); }
    leaf(x, foot - tall, -Math.PI / 2, step * .24, step * .07);
  }
}
