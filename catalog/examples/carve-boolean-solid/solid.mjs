// CARVE: real solid geometry, cut with real boolean operations.
// Original Praxis code. The boolean evaluator is three-bvh-csg (MIT), unmodified.
//
// Nothing here is masked or clipped at draw time. Results are new triangle
// meshes with cut surfaces. They are not certified watertight or manifold;
// signed volumes are estimates for visual studies, not CAD/fabrication.
// No DOM or renderer is needed to use this file.
import {BoxGeometry, CylinderGeometry, SphereGeometry, TorusKnotGeometry} from 'three';
import {Brush, Evaluator, SUBTRACTION, INTERSECTION} from 'three-bvh-csg';

export const OPERATIONS = {remove: SUBTRACTION, keep: INTERSECTION};
export const CUTTERS = {
  block: () => new BoxGeometry(2.4, 3.2, 2.4),
  sphere: () => new SphereGeometry(1.15, 64, 40),
  drill: () => new CylinderGeometry(.62, .62, 4.4, 64),
};

export function createEvaluator() {
  const evaluator = new Evaluator();
  evaluator.attributes = ['position', 'normal']; // no textures, so skip UVs
  evaluator.useGroups = false;                   // one material per result
  return evaluator;
}

const brush = geometry => { const b = new Brush(geometry); b.updateMatrixWorld(true); return b; };

// Three nested parts. Each outer part is hollowed by the next one, so all three
// are separate solids that fit together exactly.
export function buildParts(evaluator) {
  const casing = brush(new CylinderGeometry(1.5, 1.5, 2.3, 96));
  const sleeve = brush(new CylinderGeometry(1.2, 1.2, 1.9, 96));
  const chamber = brush(new SphereGeometry(.84, 64, 40));
  const parts = [
    {name: 'casing', solid: evaluator.evaluate(casing, sleeve, SUBTRACTION)},
    {name: 'sleeve', solid: evaluator.evaluate(sleeve, chamber, SUBTRACTION)},
    {name: 'core', solid: brush(new TorusKnotGeometry(.44, .15, 160, 24))},
  ];
  for (const b of [casing, sleeve, chamber]) b.geometry.dispose();
  return parts;
}

export function makeCutter(kind) {
  if (!CUTTERS[kind]) throw new Error(`Unknown cutter: ${kind}`);
  return brush(CUTTERS[kind]());
}

// Cut one part. Pass the previous result as `target` to reuse its buffers.
export function cut(evaluator, solid, cutter, mode, target) {
  if (!(mode in OPERATIONS)) throw new Error(`Unknown mode: ${mode}`);
  cutter.updateMatrixWorld(true);
  return evaluator.evaluate(solid, cutter, OPERATIONS[mode], target);
}

// Signed volume from the triangles themselves (divergence theorem). Only
// meaningful for a closed mesh, which is the point: a clipped view has none.
export function volumeOf(geometry) {
  const p = geometry.attributes.position, index = geometry.index;
  const start = geometry.drawRange.start, total = index ? index.count : p.count;
  const end = Math.min(total, start + geometry.drawRange.count);
  const at = i => index ? index.getX(i) : i;
  let sum = 0;
  for (let i = start; i < end; i += 3) {
    const a = at(i), b = at(i + 1), c = at(i + 2);
    const ax = p.getX(a), ay = p.getY(a), az = p.getZ(a);
    const bx = p.getX(b), by = p.getY(b), bz = p.getZ(b);
    const cx = p.getX(c), cy = p.getY(c), cz = p.getZ(c);
    sum += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  return sum / 6;
}

// Strict edge-incidence diagnostic, after positional quantization. A T-junction
// can appear as unmatched edges; this does not establish the cause, nor prove
// absence of self-intersections or geometric cracks even when counts are zero.
export function topologyOf(geometry, tolerance = 1e-5) {
  if (!Number.isFinite(tolerance) || tolerance <= 0) throw new RangeError('positive finite tolerance required');
  const p = geometry.attributes.position, index = geometry.index;
  const end = Math.min(index ? index.count : p.count, geometry.drawRange.start + geometry.drawRange.count);
  const key = i => { const v = index ? index.getX(i) : i; return [p.getX(v), p.getY(v), p.getZ(v)].map(x => Math.round(x / tolerance)).join(','); };
  const edges = new Map(); let degenerate = 0, triangles = 0;
  for (let i = geometry.drawRange.start; i + 2 < end; i += 3) {
    const a = key(i), b = key(i+1), c = key(i+2); triangles++;
    if (a === b || b === c || c === a) { degenerate++; continue; }
    for (const [u,v] of [[a,b],[b,c],[c,a]]) {
      const forward = u < v, k = forward ? u+'|'+v : v+'|'+u;
      const e = edges.get(k) || {count:0,balance:0}; e.count++; e.balance += forward ? 1 : -1; edges.set(k,e);
    }
  }
  let boundary = 0, nonManifold = 0, inconsistent = 0;
  for (const e of edges.values()) { if (e.count === 1) boundary++; else if (e.count > 2) nonManifold++; else if (e.balance !== 0) inconsistent++; }
  return {triangles, edges:edges.size, boundary, nonManifold, inconsistent, degenerate, passesStrictEdgeCheck: triangles > 0 && boundary === 0 && nonManifold === 0 && inconsistent === 0 && degenerate === 0};
}
