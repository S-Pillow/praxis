// Small kit for building objects from numbers. Original Praxis code.
//
// Every builder returns a plain solid, {positions, index}, that shares vertices
// and is closed by construction. `finish` turns one into a Three.js geometry with
// crisp or soft edges. No DOM, no renderer and no image files. There are no UVs,
// so image textures need a projection of your own.
import {BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2, Vector3} from 'three';

const TAU = Math.PI * 2;

// Repeatable random numbers: the same seed always gives the same object.
export function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Round the corners of a [x, y, radius?] outline. Points without a radius stay sharp.
// `closed` also rounds the first and last points.
export function rounded(points, {closed = false, steps = 5} = {}) {
  const out = [], n = points.length;
  points.forEach(([x, y, r = 0], i) => {
    const a = points[(i + n - 1) % n], b = points[(i + 1) % n];
    if (!r || (!closed && (i === 0 || i === n - 1))) return out.push([x, y]);
    const la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y);
    const cut = Math.min(r, la * .49, lb * .49);
    const p = [x + (a[0] - x) / la * cut, y + (a[1] - y) / la * cut], q = [x + (b[0] - x) / lb * cut, y + (b[1] - y) / lb * cut];
    for (let k = 0; k <= steps; k++) { const t = k / steps, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * x + t * t * q[0], u * u * p[1] + 2 * u * t * y + t * t * q[1]]); }
  });
  return out;
}

// Run a smooth curve through [x, y] points, but keep a real corner wherever the line
// turns by more than `corner` degrees. Fewer points then still give a round shape.
export function curved(points, {closed = false, corner = 50, steps = 6} = {}) {
  const n = points.length, at = i => points[(i + n) % n], minus = (p, q) => [p[0] - q[0], p[1] - q[1]], size = v => Math.hypot(...v);
  if (n < 3) return points.map(p => [...p]);
  const bend = points.map((p, i) => { // travel direction at a smooth point, or null at a corner
    if (!closed && (i === 0 || i === n - 1)) return null;
    const a = minus(p, at(i - 1)), b = minus(at(i + 1), p), la = size(a), lb = size(b);
    if (Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) > corner * Math.PI / 180) return null;
    const v = [a[0] / la * lb + b[0] / lb * la, a[1] / la * lb + b[1] / lb * la], l = size(v); return [v[0] / l, v[1] / l];
  }), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = at(i), q = at(i + 1), d = minus(q, p), l = size(d), s = bend[i], e = bend[(i + 1) % n]; out.push([...p]);
    if (!s && !e) continue;
    const straight = [d[0] / l, d[1] / l], other = v => { const k = 2 * (v[0] * straight[0] + v[1] * straight[1]); return [k * straight[0] - v[0], k * straight[1] - v[1]]; };
    const u = s || other(e), w = e || other(s); // at a corner, mirror the far end so the piece is an even arc
    for (let k = 1; k < steps; k++) { const t = k / steps, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(c => (2 * t3 - 3 * t2 + 1) * p[c] + (t3 - 2 * t2 + t) * l * u[c] + (3 * t2 - 2 * t3) * q[c] + (t3 - t2) * l * w[c])); }
  }
  if (!closed) out.push([...points[n - 1]]);
  return out;
}

// Spin a [radius, height] outline around the Y axis.
// Open outline: list it bottom to top, starting and ending at radius 0.
// closed: true joins the end to the start, for hollow parts such as a shade or ring
// (list the outside upward, then the inside downward).
export function turned(outline, {segments = 48, closed = false} = {}) {
  const last = outline.length - 1;
  if (outline.length < 3) throw new RangeError('an outline needs at least three points');
  outline.forEach(([r], i) => {
    const pole = !closed && (i === 0 || i === last);
    if (pole ? r !== 0 : !(r > 0)) throw new RangeError(pole ? 'an open outline must start and end at radius 0' : 'only the ends may touch the axis');
  });
  const positions = [], index = [], rings = [];
  for (const [r, y] of outline) {
    rings.push(positions.length / 3);
    for (let s = 0; s < (r === 0 ? 1 : segments); s++) { const a = s / segments * TAU; positions.push(r * Math.cos(a), y, -r * Math.sin(a)); }
  }
  for (let i = 0; i < (closed ? outline.length : last); i++) {
    const j = (i + 1) % outline.length, a = rings[i], b = rings[j], from = outline[i][0] === 0, to = outline[j][0] === 0;
    for (let s = 0; s < segments; s++) {
      const t = (s + 1) % segments;
      if (!from) index.push(a + s, a + t, to ? b : b + t);
      if (!to) index.push(from ? a : a + s, b + t, b + s);
    }
  }
  return {positions, index};
}

// Sweep a round section along a list of Vector3 points. `radius` may be a function
// of 0..1. The section is carried along without twisting (double reflection).
export function swept(path, radius, {sides = 12} = {}) {
  if (path.length < 2) throw new RangeError('a path needs at least two points');
  const n = path.length, size = typeof radius === 'function' ? radius : () => radius, positions = [], index = [];
  const along = i => path[Math.min(n - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize();
  let t = along(0), r = new Vector3(Math.abs(t.x) < .9 ? 1 : 0, Math.abs(t.x) < .9 ? 0 : 1, 0);
  r.addScaledVector(t, -r.dot(t)).normalize();
  const point = v => positions.push(v.x, v.y, v.z);
  for (let i = 0; i < n; i++) {
    if (i) {
      const next = along(i), v1 = path[i].clone().sub(path[i - 1]), c1 = v1.dot(v1);
      if (!c1) throw new RangeError('repeated point in path');
      const rl = r.clone().addScaledVector(v1, -2 / c1 * v1.dot(r)), tl = t.clone().addScaledVector(v1, -2 / c1 * v1.dot(t));
      const v2 = next.clone().sub(tl), c2 = v2.dot(v2);
      r = c2 > 1e-12 ? rl.addScaledVector(v2, -2 / c2 * v2.dot(rl)) : rl; t = next;
    }
    const b = new Vector3().crossVectors(t, r), w = size(i / (n - 1));
    for (let s = 0; s < sides; s++) { const a = s / sides * TAU; point(path[i].clone().addScaledVector(r, Math.cos(a) * w).addScaledVector(b, Math.sin(a) * w)); }
  }
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < sides; s++) {
    const a = i * sides + s, b = i * sides + (s + 1) % sides; index.push(a, b, b + sides, a, b + sides, a + sides);
  }
  const start = n * sides, end = start + 1; point(path[0]); point(path[n - 1]);
  for (let s = 0; s < sides; s++) { const u = (s + 1) % sides, o = (n - 1) * sides; index.push(start, u, s, end, o + s, o + u); }
  return {positions, index};
}

const area = loop => loop.reduce((sum, [x, y], i) => { const [u, v] = loop[(i + 1) % loop.length]; return sum + x * v - u * y; }, 0) / 2;

// Cut a flat plate from an [x, y] outline, with optional holes and a bevel on both faces.
// Lies in XY and is centred on z = 0. The bevel shrinks when an edge is too short for it.
export function plate(outline, depth, {holes = [], bevel = 0} = {}) {
  const loops = [area(outline) > 0 ? outline : [...outline].reverse(), ...holes.map(h => area(h) < 0 ? h : [...h].reverse())];
  const shortest = Math.min(...loops.flatMap(l => l.map(([x, y], i) => { const [u, v] = l[(i + 1) % l.length]; return Math.hypot(u - x, v - y); })));
  if (!(shortest > 0) || !(depth > 0)) throw new RangeError('a plate needs distinct points and a positive depth');
  // Insetting shortens an edge by an amount set by its two corners. Stop before one vanishes.
  const pull = (p, q, r) => { const a = [q[0] - p[0], q[1] - p[1]], b = [r[0] - q[0], r[1] - q[1]]; return Math.tan(Math.max(-1.4, Math.min(1.4, Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) / 2))); };
  let room = Infinity;
  for (const l of loops) l.forEach((q, i) => { const n = l.length, r = l[(i + 1) % n], loss = pull(l[(i + n - 1) % n], q, r) + pull(q, r, l[(i + 2) % n]); if (loss > 0) room = Math.min(room, Math.hypot(r[0] - q[0], r[1] - q[1]) / loss); });
  const cut = Math.min(bevel, depth * .45, room * .9);
  const inset = loop => loop.map(([x, y], i) => { // move each corner into the material
    const n = loop.length, [px, py] = loop[(i + n - 1) % n], [qx, qy] = loop[(i + 1) % n];
    const l1 = Math.hypot(x - px, y - py), l2 = Math.hypot(qx - x, qy - y), a = [-(y - py) / l1, (x - px) / l1], b = [-(qy - y) / l2, (qx - x) / l2];
    const k = cut / Math.max(.05, 1 + a[0] * b[0] + a[1] * b[1]); return [x + (a[0] + b[0]) * k, y + (a[1] + b[1]) * k];
  });
  const faces = cut > 0 ? loops.map(inset) : loops, half = depth / 2;
  const layers = cut > 0 ? [[faces, -half], [loops, cut - half], [loops, half - cut], [faces, half]] : [[loops, -half], [loops, half]];
  const positions = [], index = [], count = loops.reduce((s, l) => s + l.length, 0);
  for (const [set, z] of layers) for (const loop of set) for (const [x, y] of loop) positions.push(x, y, z);
  const flat = faces.map(l => l.map(([x, y]) => new Vector2(x, y))), top = (layers.length - 1) * count;
  for (const [a, b, c] of ShapeUtils.triangulateShape(flat[0], flat.slice(1))) index.push(c, b, a, top + a, top + b, top + c);
  for (let k = 0; k < layers.length - 1; k++) { let o = k * count; for (const loop of loops) { const n = loop.length; for (let i = 0; i < n; i++) { const a = o + i, b = o + (i + 1) % n; index.push(a, b, b + count, a, b + count, a + count); } o += n; } }
  return {positions, index};
}

// Points along a coil spring on the Y axis, from 0 to `length`.
export function coil(radius, length, turns, perTurn = 14) {
  return Array.from({length: Math.round(turns * perTurn) + 1}, (_, i, a) => { const t = i / (Math.round(turns * perTurn)), w = t * turns * TAU; return new Vector3(Math.cos(w) * radius, t * length, Math.sin(w) * radius); });
}

// Closed means every edge is used once in each direction. It does not rule out
// surfaces that pass through each other.
export function isClosed({index}) {
  const edges = new Set();
  for (let i = 0; i < index.length; i += 3) for (const [a, b] of [[index[i], index[i + 1]], [index[i + 1], index[i + 2]], [index[i + 2], index[i]]]) { const k = a + '>' + b; if (a === b || edges.has(k)) return false; edges.add(k); }
  for (const k of edges) if (!edges.has(k.split('>').reverse().join('>'))) return false;
  return edges.size > 0;
}

// Volume and centre of mass of a closed solid of even density.
export function measure({positions: p, index}) {
  let volume = 0; const centre = new Vector3(), a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(p, index[i] * 3); b.fromArray(p, index[i + 1] * 3); c.fromArray(p, index[i + 2] * 3);
    const v = a.dot(new Vector3().crossVectors(b, c)) / 6; volume += v; centre.addScaledVector(a.add(b).add(c), v / 4);
  }
  return {volume, centre: centre.divideScalar(volume || 1)};
}

// Solid to geometry. Edges sharper than `crease` degrees stay crisp; gentler ones are
// shaded smooth. Pass `colors` (one linear r, g, b per solid vertex) to paint it.
export function finish({positions: p, index, colors}, crease = 35) {
  const limit = Math.cos(crease * Math.PI / 180), faces = index.length / 3, normals = [], around = Array.from({length: p.length / 3}, () => []);
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  for (let f = 0; f < faces; f++) {
    a.fromArray(p, index[f * 3] * 3); b.fromArray(p, index[f * 3 + 1] * 3); c.fromArray(p, index[f * 3 + 2] * 3);
    const n = b.sub(a).cross(c.sub(a)), size = n.length(); normals.push({n: n.clone().divideScalar(size || 1), size});
    for (let k = 0; k < 3; k++) around[index[f * 3 + k]].push(f);
  }
  const position = [], normal = [], color = [], order = [], made = new Map(), sum = new Vector3();
  for (let f = 0; f < faces; f++) for (let k = 0; k < 3; k++) {
    const v = index[f * 3 + k]; sum.set(0, 0, 0);
    for (const g of around[v]) if (normals[g].n.dot(normals[f].n) >= limit) sum.addScaledVector(normals[g].n, normals[g].size);
    if (sum.lengthSq() === 0) sum.copy(normals[f].n); sum.normalize();
    const key = v + '|' + sum.toArray().map(x => Math.round(x * 1e4)).join();
    let at = made.get(key);
    if (at === undefined) { at = position.length / 3; made.set(key, at); position.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); normal.push(sum.x, sum.y, sum.z); if (colors) color.push(...colors.slice(v * 3, v * 3 + 3)); }
    order.push(at);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3)); g.setAttribute('normal', new Float32BufferAttribute(normal, 3));
  if (colors) g.setAttribute('color', new Float32BufferAttribute(color, 3));
  g.setIndex(order); return g;
}
