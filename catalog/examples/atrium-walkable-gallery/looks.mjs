// How ATRIUM looks: plaster, terrazzo, timber, stone, the roof, the view outside and the
// people. Every surface is drawn in code. Nothing here affects walking. Original Praxis code.
import * as T from 'three';

const seeded = seed => () => { seed = Math.imul(seed ^ seed >>> 15, seed | 1); seed ^= seed + Math.imul(seed ^ seed >>> 7, seed | 61); return ((seed ^ seed >>> 14) >>> 0) / 4294967296; };
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
export function texture(source, {repeat, color = true} = {}) {
  const t = new T.CanvasTexture(source); if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / repeat[0], 1 / repeat[1]); } if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
// Cloudy noise from 0 to 1 that repeats without a seam. `grid` cells across, down.
function clouds(size, [gx, gy], octaves, seed) {
  const out = new Float32Array(size * size); let total = 0;
  for (let o = 0, amp = 1, w = gx, h = gy; o < octaves; o++, amp *= .55, w *= 2, h *= 2) {
    const r = seeded(seed + o * 71), at = Float32Array.from({length: w * h}, r); total += amp;
    for (let y = 0; y < size; y++) { const v = y / size * h, j = Math.floor(v), f = v - j, fy = f * f * (3 - 2 * f), a = j % h * w, b = (j + 1) % h * w;
      for (let x = 0; x < size; x++) { const u = x / size * w, i = Math.floor(u), e = u - i, fx = e * e * (3 - 2 * e), i0 = i % w, i1 = (i + 1) % w; const top = at[a + i0] + (at[a + i1] - at[a + i0]) * fx, low = at[b + i0] + (at[b + i1] - at[b + i0]) * fx; out[y * size + x] += (top + (low - top) * fy) * amp; } }
  }
  return out.map(v => v / total);
}
const grey = (size, value) => canvas(size, size, g => { const i = g.createImageData(size, size); for (let k = 0; k < size * size; k++) { const v = value(k) * 255; i.data[k * 4] = i.data[k * 4 + 1] = i.data[k * 4 + 2] = v; i.data[k * 4 + 3] = 255; } g.putImageData(i, 0, 0); });

export function surfaces() {
  // Limewash: broad cloudy strokes, with a faint trowelled relief.
  const wash = clouds(512, [5, 7], 5, 11), trowel = clouds(512, [5, 22], 4, 29), plaster = {map: texture(grey(512, k => .93 + .07 * T.MathUtils.smoothstep(wash[k] * .7 + trowel[k] * .3, .3, .68)), {repeat: [3.1, 3.1]}), bump: texture(grey(512, k => trowel[k]), {repeat: [3.1, 3.1], color: false})};
  // Terrazzo: marble chips in the colors of the walls, cut into two metre slabs with brass joints.
  const r = seeded(5), CHIPS = ['#fffaf2', '#fffaf2', '#d9c4ae', '#cbb199', '#b88f78', '#a4563f', '#b8446f', '#cf963c', '#6d5a86', '#7d7570', '#4c4348'];
  const floor = canvas(1024, 1024, (g, s) => {
    g.fillStyle = '#eadccb'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 9000; i++) { const x = r() * s, y = r() * s, big = r() ** 6 * 11 + 1.4, n = 5 + Math.floor(r() * 3), turn = r() * 7; g.fillStyle = CHIPS[Math.floor(r() ** 1.35 * CHIPS.length)]; g.globalAlpha = .35 + r() * .45; g.beginPath(); for (let k = 0; k < n; k++) { const a = turn + k / n * Math.PI * 2, d = big * (.6 + r() * .5); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .8); } g.fill(); }
    g.globalAlpha = 1; g.fillStyle = '#a5803f'; g.fillRect(0, 0, s, 3); g.fillRect(0, 0, 3, s);
  });
  // Timber: long grain with a few darker bands, running along v.
  const long = clouds(512, [26, 2], 4, 3), wide = clouds(512, [5, 1], 3, 17), wood = canvas(512, 512, g => { const i = g.createImageData(512, 512); for (let k = 0; k < 262144; k++) { const v = .7 + .3 * long[k] + .05 * Math.sin(wide[k] * 30); i.data.set([196 * v + 24, 138 * v + 14, 84 * v + 6, 255], k * 4); } g.putImageData(i, 0, 0); });
  const pits = clouds(256, [9, 9], 5, 47), speck = seeded(9), rock = texture(grey(256, k => .62 + .38 * pits[k]), {repeat: [.5, .5]}), honed = texture(grey(512, k => .9 + .07 * wash[k] + .03 * speck()), {repeat: [1.3, 1.3]}), waves = clouds(256, [4, 4], 3, 61), ripple = texture(grey(256, k => waves[k]), {repeat: [1.7, 1.7], color: false});
  return {plaster, floor: texture(floor, {repeat: [2, 2]}), wood: texture(wood, {repeat: [.7, 1.6]}), rock, honed, ripple};
}

// Gives any geometry texture coordinates in metres, looking straight at each face. With
// `along` ('x', 'y' or 'z') the picture runs that way, for timber grain.
export function metres(geometry, matrix, along) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, at = g.attributes.position, uv = new Float32Array(at.count * 2), [a, b, c, n] = [0, 0, 0, 0].map(() => new T.Vector3());
  for (let i = 0; i < at.count; i += 3) {
    [a, b, c].forEach((v, k) => { v.fromBufferAttribute(at, i + k); if (matrix) v.applyMatrix4(matrix); }); n.crossVectors(b.clone().sub(a), c.clone().sub(a)); const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
    [a, b, c].forEach((v, k) => uv.set(y >= x && y >= z ? [v.x, v.z] : x >= z ? [v.z, v.y] : [v.x, v.y], (i + k) * 2));
    if (along) [a, b, c].forEach((v, k) => uv.set([along === 'x' ? v.y + v.z : along === 'y' ? v.x + v.z : v.x + v.y, v[along]], (i + k) * 2));
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
}
// A block with softened edges, which is what catches the light. Same outer size as a box.
export function block(w, h, d, soft = .012) {
  const s = new T.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new T.Vector2(x * (w / 2 - soft), y * (h / 2 - soft))));
  return new T.ExtrudeGeometry(s, {depth: d - soft * 2, bevelThickness: soft, bevelSize: soft, bevelSegments: 2}).translate(0, 0, soft - d / 2);
}

// ---- The roof: plaster with a timber skylight over each court ---------------------------
// Placed so the sun crosses the floor and never reaches a painting.
const LOW = 3.39, HIGH = 3.72, SKYLIGHTS = [[-11, -4, -3, 6], [.2, 11, -3.9, 3.1]];
const strip = (x0, x1, z0, z1, from = LOW, to = HIGH) => ({x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, from, to});
export const ROOF = [[-13, -1.9, ...SKYLIGHTS[0]], [-1.9, 13, ...SKYLIGHTS[1]]].flatMap(([a, b, x0, x1, z0, z1]) => [strip(a, b, -8.6, z0), strip(a, b, z1, 8.6), strip(a, x0, z0, z1), strip(x1, b, z0, z1)]);
const COLUMNS = [-12.8, -7.4, -2, 3.4, 8.1, 12.8];
export const BEAMS = [
  ...SKYLIGHTS.flatMap(([x0, x1, z0, z1]) => { const n = Math.round((x1 - x0) / .98); return Array.from({length: n - 1}, (_, i) => { const x = x0 + (x1 - x0) * (i + 1) / n; return strip(x - .045, x + .045, z0, z1, LOW - .06, HIGH - .04); }); }),
  strip(-13, 13, 8.27, 8.53, LOW - .3, LOW), ...COLUMNS.map(x => strip(x - .11, x + .11, 8.29, 8.51, 1, LOW - .3)),
];

// ---- What you see over the low wall: a hazy valley and a big sky -------------------------
export function outside() {
  const r = seeded(83), picture = canvas(2048, 1024, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h / 2); [[0, '#4d8fc9'], [.55, '#9cc6df'], [.85, '#e6e2d3'], [1, '#f6dcc0']].forEach(s => sky.addColorStop(...s)); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    [['#d9c3c4', 46, 3], ['#b9a9b6', 34, 5], ['#8f9a9a', 22, 8], ['#6f8a6d', 9, 13]].forEach(([color, up, k], i) => {
      const y = x => h / 2 - up - Math.sin(x / w * Math.PI * 2 * k + i * 2) * up * .32 - Math.sin(x / w * Math.PI * 2 * (k * 2 + 1) + i) * up * .16; g.fillStyle = color; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, y(x)); g.lineTo(w, h); g.fill();
      // Trees: soft round ones and a few tall cypresses, in clumps.
      if (i > 1) for (let n = 0; n < 420; n++) {
        const near = i === 3, x = (Math.floor(n / 7) / 60 + (r() - .5) * .035 + 1) % 1 * w, tall = (near ? 6 : 2.6) * (.6 + r()), slim = n % 7 === 0, foot = y(x) + 1; g.fillStyle = (near ? ['#62785c', '#6f8461', '#566c57'] : ['#86958f', '#7e8f8a', '#8d9b92'])[n % 3];
        g.beginPath(); if (slim) { g.moveTo(x - tall * .22, foot); g.quadraticCurveTo(x - tall * .3, foot - tall, x, foot - tall * 2.6); g.quadraticCurveTo(x + tall * .3, foot - tall, x + tall * .22, foot); } else g.ellipse(x, foot - tall * .45, tall * .85, tall * .6, 0, 0, 7); g.fill();
      }
    });
    const field = g.createLinearGradient(0, h / 2, 0, h * .6); field.addColorStop(0, '#93a274'); field.addColorStop(1, '#c4b787'); g.fillStyle = field; g.fillRect(0, h / 2, w, h / 2);
  });
  const dome = new T.Mesh(new T.SphereGeometry(90, 48, 24), new T.MeshBasicMaterial({map: texture(picture), side: T.BackSide, depthWrite: false})); dome.renderOrder = -1; return dome;
}

// ---- People ---------------------------------------------------------------------------
// One geometry with a color for each part, so a person is a handful of draws.
function fuse(parts) {
  const at = [], normal = [], color = [], c = new T.Color();
  for (const [geometry, paint, x = 0, y = 0, z = 0, scale = [1, 1, 1], tip = 0] of parts) { const g = geometry.toNonIndexed(); g.scale(...scale).rotateX(tip).translate(x, y, z); at.push(...g.attributes.position.array); normal.push(...g.attributes.normal.array); c.set(paint); for (let i = 0; i < g.attributes.position.count; i++) color.push(c.r, c.g, c.b); g.dispose(); geometry.dispose(); }
  const out = new T.BufferGeometry(); for (const [k, v] of [['position', at], ['normal', normal], ['color', color]]) out.setAttribute(k, new T.Float32BufferAttribute(v, 3)); return out;
}
const turned = points => new T.LatheGeometry(new T.SplineCurve(points.map(p => new T.Vector2(...p))).getPoints(22), 28), HIP = .84, KNEE = .43;
// `look`: {coat, legs, skin, hair, long: coat to the knee, cut: 'short' | 'bob' | 'bun' | 'bald', behind: hands behind the back}
export function person(look, material) {
  const {coat, legs, skin, hair, long, cut, behind} = look, body = new T.Group(), hem = long ? .5 : .76, ball = (r, w = 20, h = 14) => new T.SphereGeometry(r, w, h);
  const add = (parent, geometry, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const top = [[turned([[0, hem + .02], [long ? .215 : .172, hem], [long ? .2 : .172, hem + .06], [.158, .98], [.176, 1.16], [.196, 1.3], [.15, 1.385], [.066, 1.42], [.055, 1.43]]), coat, 0, 0, 0, [1.06, 1, .74]],
    [new T.TorusGeometry(.062, .02, 8, 20), coat, 0, 1.425, .004, [1.05, 1, .9], Math.PI / 2], [new T.CylinderGeometry(.045, .05, .12, 14), skin, 0, 1.46, 0], [ball(.1), skin, 0, 1.575, -.008, [.88, 1.16, 1]], [ball(.018, 8, 6), skin, 0, 1.563, -.106]];
  if (cut !== 'bald') top.push([new T.SphereGeometry(.108, 22, 14, 0, Math.PI * 2, 0, 1.55), hair, 0, 1.592, .012, [.92, 1.1, 1.02], .42]);
  if (cut === 'bob') top.push([ball(.1), hair, 0, 1.54, .045, [1.02, 1.15, .72]]); if (cut === 'bun') top.push([ball(.05), hair, 0, 1.68, .075]);
  add(body, fuse(top));
  const tube = (points, r, tip) => { const c = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), g = new T.TubeGeometry(c, 10, r, 10), at = g.attributes.position; for (let i = 0; i <= 10; i++) { const m = c.getPoint(i / 10), k = 1 + (tip - 1) * i / 10; for (let j = 0; j <= 10; j++) { const n = i * 11 + j; at.setXYZ(n, m.x + (at.getX(n) - m.x) * k, m.y + (at.getY(n) - m.y) * k, m.z + (at.getZ(n) - m.z) * k); } } return g; };
  const arms = [-1, 1].map(s => {
    const line = behind ? [[0, 0, 0], [s * .07, -.27, .06], [-s * .11, -.47, .165]] : [[0, 0, 0], [s * .06, -.28, .012], [s * .055, -.53, -.05]], [x, y, z] = line[2];
    return add(body, fuse([[ball(.057, 16, 12), coat, 0, 0, 0, [.96, .84, .95]], [tube(line, .053, .72), coat], [ball(.04, 12, 8), skin, x, y - .025, z, [.8, 1.25, .9]]]), s * .168, 1.305, 0);
  });
  const limbs = [-1, 1].map(s => {
    const thigh = add(body, fuse([[new T.CylinderGeometry(.088, .066, HIP - KNEE, 16), legs, 0, (KNEE - HIP) / 2, 0], [ball(.066, 14, 10), legs, 0, KNEE - HIP, 0]]), s * .082, HIP, 0);
    const shin = add(thigh, fuse([[new T.CylinderGeometry(.065, .05, KNEE - .06, 16), legs, 0, (.06 - KNEE) / 2, 0], [ball(.055, 14, 10), 0x2a2226, 0, .04 - KNEE, -.045, [.85, .72, 1.95]]]), 0, KNEE - HIP, 0); return {thigh, shin};
  });
  let phase = 0, pace = 0;
  // Steps follow the ground covered, so feet do not slide. `metres` walked in `dt` seconds.
  body.userData.walk = (metres, dt) => {
    pace += (Math.min(1, metres / dt / 1.1) - pace) * Math.min(1, dt * 7); if (pace < .004) pace = 0; phase += metres * 4.3;
    limbs.forEach((l, i) => { const a = phase + i * Math.PI; l.thigh.rotation.x = Math.sin(a) * .46 * pace; l.shin.rotation.x = -Math.max(0, Math.cos(a)) * .85 * pace - .03 * pace; }); if (!behind) arms.forEach((m, i) => { m.rotation.x = -Math.sin(phase + i * Math.PI) * .38 * pace; });
    body.children[0].position.y = -Math.abs(Math.sin(phase)) * .014 * pace;
  };
  return body;
}
