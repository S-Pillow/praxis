// TRACE: one picture of an object in, an editable 3D object out.
// Original Praxis code. No DOM, renderer, network or machine-learning model.
//
//   picture -> cutOut -> readTurned or readFlat -> spec (plain JSON) -> build -> match
//
// A picture shows one side. The outline and front colors are read from it. Depth, the
// back and the inside are not in it, so they are assumptions and the spec says so.
// Picture data is {width, height, data} with RGBA bytes, as canvas getImageData returns.
import {Color} from 'three';
import {curved, plate, turned} from '../shared-object-kit/shapes.mjs';

const middle = list => { const s = [...list].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

// Separate the object from a plain backdrop. Uses transparency when the picture has it,
// otherwise distance from the backdrop color found around the border.
export function cutOut({width: w, height: h, data}, sensitivity = 50) {
  const n = w * h, solid = new Uint8Array(n), border = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 1; y < h - 1; y++) border.push(y * w, y * w + w - 1);
  const clear = border.filter(i => data[i * 4 + 3] < 16).length > border.length / 2;
  const back = [0, 1, 2].map(k => middle(border.map(i => data[i * 4 + k]))), limit = 8 + (100 - sensitivity) * 1.2;
  for (let i = 0; i < n; i++) solid[i] = clear ? +(data[i * 4 + 3] > 127) : +(Math.hypot(data[i * 4] - back[0], data[i * 4 + 1] - back[1], data[i * 4 + 2] - back[2]) > limit);
  const label = groups(solid, w, h, 1); if (!label.sizes.length) throw new Error('No object found. Try a plainer backdrop or a higher sensitivity.');
  const big = label.sizes.indexOf(Math.max(...label.sizes)) + 1, mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = +(label.of[i] === big);
  const size = label.sizes[big - 1], touches = border.some(i => mask[i]);
  if (size < n * .004) throw new Error('No object found. Try a plainer backdrop or a higher sensitivity.');
  // Gaps that do not reach the border are holes. Tiny ones are treated as noise and filled.
  const gaps = groups(mask, w, h, 0), open = new Set(border.map(i => gaps.of[i])); let holes = 0;
  gaps.sizes.forEach((s, k) => { if (open.has(k + 1)) return; if (s >= size * .002 && s >= 6) holes++; else for (let i = 0; i < n; i++) if (gaps.of[i] === k + 1) mask[i] = 1; });
  return {width: w, height: h, mask, holes, touches, dropped: label.sizes.filter((s, k) => k !== big - 1 && s > size * .02).length};
}

function groups(bits, w, h, want) { // 4-connected regions
  const of = new Uint32Array(w * h), sizes = [], stack = [];
  for (let i = 0; i < of.length; i++) {
    if (bits[i] !== want || of[i]) continue;
    const id = sizes.length + 1; let size = 0; of[i] = id; stack.push(i);
    while (stack.length) { const j = stack.pop(), x = j % w; size++; for (const k of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (k >= 0 && k < of.length && bits[k] === want && !of[k]) { of[k] = id; stack.push(k); } }
    sizes.push(size);
  }
  return {of, sizes};
}

function bounds({width: w, height: h, mask}) {
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return {x0, x1: x1 + 1, y0, y1: y1 + 1};
}

// Left and right edge of every row, and one upright axis for the whole object.
function rows(cut) {
  const box = bounds(cut), list = [];
  for (let y = box.y0; y < box.y1; y++) { let l = -1, r = -1; for (let x = box.x0; x < box.x1; x++) if (cut.mask[y * cut.width + x]) { if (l < 0) l = x; r = x + 1; } list.push([l, r]); }
  return {box, list, axis: middle(list.map(([l, r]) => (l + r) / 2))};
}

// 1 means the left and right halves mirror each other, as a turned object's must.
export function symmetry(cut) {
  const {list, axis} = rows(cut); let off = 0, all = 0;
  for (const [l, r] of list) { off += Math.abs((l + r) / 2 - axis) * 2; all += r - l; }
  return Math.max(0, 1 - off / all);
}

// Drop points that lie within `slack` of the line through their neighbors (Douglas-Peucker).
export function simplify(points, slack) {
  if (points.length < 3) return points;
  const [ax, ay] = points[0], [bx, by] = points[points.length - 1], l = Math.hypot(bx - ax, by - ay); let far = 0, at = 0;
  for (let i = 1; i < points.length - 1; i++) { const [x, y] = points[i], d = l ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / l : Math.hypot(x - ax, y - ay); if (d > far) { far = d; at = i; } }
  return far <= slack ? [points[0], points[points.length - 1]] : [...simplify(points.slice(0, at + 1), slack).slice(0, -1), ...simplify(points.slice(at), slack)];
}

const ASSUMED = {turned: ['round all the way around', 'solid inside', 'back matches the front colors', 'real height'], flat: ['thickness', 'flat front and back', 'back matches the front colors', 'real height']};

// Vases, lamps, bottles, chess pieces: one half of the outline, to be spun.
// Points are [radius, height] with the picture height of the object as 1.
export function readTurned(picture, cut, {slack = 1.2} = {}) {
  const {box, list, axis} = rows(cut), h = box.y1 - box.y0;
  const half = list.map(([l, r], i) => [(r - l) / 2 / h, 1 - (i + .5) / h]).reverse();
  half[0][1] = 0; half[half.length - 1][1] = 1;
  return {kind: 'turned', height: .3, corner: 50, frame: {axis, bottom: box.y1, pixels: h}, points: tidy(simplify(half, slack / h)), colors: bands(picture, cut, box, axis), assumed: ASSUMED.turned};
}

// Keys, leaves, signs, tools: the whole outline with its holes, to be cut from a plate.
export function readFlat(picture, cut, {slack = 1.2} = {}) {
  const box = bounds(cut), h = box.y1 - box.y0, axis = (box.x0 + box.x1) / 2;
  const loops = outlines(cut).map(loop => {
    let far = 0; loop.forEach((p, i) => { if (Math.hypot(p[0] - loop[0][0], p[1] - loop[0][1]) > Math.hypot(loop[far][0] - loop[0][0], loop[far][1] - loop[0][1])) far = i; });
    const kept = [...simplify(loop.slice(0, far + 1), slack).slice(0, -1), ...simplify([...loop.slice(far), loop[0]], slack).slice(0, -1)];
    return kept.map(([x, y]) => [(x - axis) / h, (box.y1 - y) / h]);
  }).filter(l => l.length > 2);
  const size = l => Math.abs(l.reduce((s, [x, y], i) => { const [u, v] = l[(i + 1) % l.length]; return s + x * v - u * y; }, 0));
  loops.sort((a, b) => size(b) - size(a));
  return {kind: 'flat', height: .3, corner: 50, depth: .08, bevel: .008, frame: {axis, bottom: box.y1, pixels: h}, points: tidy(loops[0]), holes: loops.slice(1).map(tidy), colors: bands(picture, cut, box, null), assumed: ASSUMED.flat};
}
const tidy = points => points.map(p => p.map(v => +v.toFixed(5)));

// Walk the pixel edges with the object on the left. Outer edges and holes come out separately.
function outlines({width: w, height: h, mask}) {
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x], next = new Map(), key = (x, y) => y * (w + 1) + x;
  const add = (x, y, dx, dy) => { const k = key(x, y); if (!next.has(k)) next.set(k, []); next.get(k).push([x, y, dx, dy]); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) { if (!at(x, y + 1)) add(x, y + 1, 1, 0); if (!at(x + 1, y)) add(x + 1, y + 1, 0, -1); if (!at(x, y - 1)) add(x + 1, y, -1, 0); if (!at(x - 1, y)) add(x, y, 0, 1); }
  const loops = [];
  for (const starts of next.values()) while (starts.length) {
    let e = starts.pop(); const loop = [], home = key(e[0], e[1]);
    for (;;) {
      loop.push([e[0], e[1]]); const [x, y, dx, dy] = e, k = key(x + dx, y + dy); if (k === home) break;
      const list = next.get(k); let pick = 0; // where two pixels meet at a corner, stay on our own pixel
      if (list.length > 1) pick = Math.max(0, list.findIndex(([, , ex, ey]) => dx * ey - dy * ex < 0));
      [e] = list.splice(pick, 1);
    }
    loops.push(loop);
  }
  return loops;
}

// Typical color of the object in 96 bands from bottom to top, as sRGB hex. Light and
// shadow in the picture are part of these colors; they are not separated out.
function bands(picture, cut, box, axis) {
  const count = 96, out = [], h = box.y1 - box.y0;
  for (let b = 0; b < count; b++) {
    const y0 = Math.floor(box.y1 - (b + 1) / count * h), y1 = Math.max(y0 + 1, Math.ceil(box.y1 - b / count * h)), pick = [[], [], []];
    for (let y = Math.max(box.y0, y0); y < Math.min(box.y1, y1); y++) {
      let l = -1, r = -1; for (let x = box.x0; x < box.x1; x++) if (cut.mask[y * cut.width + x]) { if (l < 0) l = x; r = x; }
      const inner = (r - l) * .2; // skip the edges, which are blended with the backdrop
      for (let x = Math.ceil(l + inner); x <= r - inner; x++) { const i = y * cut.width + x; if (cut.mask[i]) for (let k = 0; k < 3; k++) pick[k].push(picture.data[i * 4 + k]); }
    }
    out.push(pick[0].length ? '#' + pick.map(p => middle(p).toString(16).padStart(2, '0')).join('') : out[b - 1] || '#888888');
  }
  return out;
}

// The line actually built: smooth through the points, sharp at real corners.
export function outlineOf(spec, points = spec.points) {
  const line = curved(points, {closed: spec.kind === 'flat', corner: spec.corner});
  if (spec.kind === 'turned') line.forEach((p, i) => { p[0] = Math.max(.002, p[0]); if (i) p[1] = Math.max(line[i - 1][1], Math.min(points[points.length - 1][1], p[1])); });
  return line;
}

// Turn a spec back into a closed solid, one unit tall, with a color at every vertex.
export function build(spec, {segments = 64} = {}) {
  let solid;
  if (spec.kind === 'turned') {
    spec.points.forEach(([r, y], i, p) => { if (!(r > 0) || (i && y < p[i - 1][1])) throw new RangeError('points must go upward with a radius above 0'); });
    const p = outlineOf(spec), line = [[0, p[0][1]]]; // extra rings between the points carry the color bands
    p.forEach(([r, y], i) => { line.push([r, y]); const q = p[i + 1]; if (q) { const steps = Math.ceil((q[1] - y) * 192); for (let k = 1; k < steps; k++) line.push([r + (q[0] - r) * k / steps, y + (q[1] - y) * k / steps]); } });
    line.push([0, p[p.length - 1][1]]); solid = turned(line, {segments});
  } else if (spec.kind === 'flat') solid = plate(outlineOf(spec), spec.depth, {holes: spec.holes.map(h => outlineOf(spec, h)), bevel: spec.bevel});
  else throw new RangeError('unknown kind: ' + spec.kind);
  const paint = spec.colors.map(c => new Color(c).toArray()), colors = [];
  for (let i = 1; i < solid.positions.length; i += 3) { const t = Math.min(paint.length - 1, Math.max(0, solid.positions[i] * paint.length - .5)), a = Math.floor(t), b = Math.min(paint.length - 1, a + 1); for (let k = 0; k < 3; k++) colors.push(paint[a][k] + (paint[b][k] - paint[a][k]) * (t - a)); }
  return {...solid, colors};
}

// The front silhouette of the finished solid, drawn at the picture's own size and place.
export function silhouette({positions: p, index}, {axis, bottom, pixels}, width, height) {
  const mask = new Uint8Array(width * height), X = i => axis + p[index[i] * 3] * pixels, Y = i => bottom - p[index[i] * 3 + 1] * pixels;
  for (let i = 0; i < index.length; i += 3) {
    const ax = X(i), ay = Y(i), bx = X(i + 1), by = Y(i + 1), cx = X(i + 2), cy = Y(i + 2), turn = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (turn >= 0) continue; // faces away from the viewer, or edge-on
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy) - .5)); y <= Math.min(height - 1, Math.floor(Math.max(ay, by, cy) - .5)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - .5)); x <= Math.min(width - 1, Math.floor(Math.max(ax, bx, cx) - .5)); x++) {
      const u = x + .5, v = y + .5;
      if ((bx - ax) * (v - ay) - (by - ay) * (u - ax) <= 1e-9 && (cx - bx) * (v - by) - (cy - by) * (u - bx) <= 1e-9 && (ax - cx) * (v - cy) - (ay - cy) * (u - cx) <= 1e-9) mask[y * width + x] = 1;
    }
  }
  return mask;
}

// Overlap of two silhouettes: 1 is identical. This only judges the front outline.
export function match(a, b) { let both = 0, either = 0; for (let i = 0; i < a.length; i++) { both += a[i] & b[i]; either += a[i] | b[i]; } return either ? both / either : 0; }
