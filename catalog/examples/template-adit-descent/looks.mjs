// How ADIT looks: split slate, turf, timber, steel, and the shapes of the piano, boat and people.
// Every surface is worked out in code; there are no picture or model files. Original Praxis code.
import * as T from 'three';

export const seeded = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------- Patterns: height, slope across, slope down, and a second height, repeating without a seam ----------
function clouds(size, [gx, gy], octaves, seed) {
  const out = new Float32Array(size * size); let total = 0;
  for (let o = 0, amp = 1, w = gx, h = gy; o < octaves; o++, amp *= .55, w *= 2, h *= 2) {
    const r = seeded(seed + o * 71), at = Float32Array.from({length: w * h}, r); total += amp;
    for (let y = 0; y < size; y++) { const v = y / size * h, j = Math.floor(v), f = v - j, fy = f * f * (3 - 2 * f), a = j % h * w, b = (j + 1) % h * w;
      for (let x = 0; x < size; x++) { const u = x / size * w, i = Math.floor(u), e = u - i, fx = e * e * (3 - 2 * e), i0 = i % w, i1 = (i + 1) % w, p = at[a + i0] + (at[a + i1] - at[a + i0]) * fx, q = at[b + i0] + (at[b + i1] - at[b + i0]) * fx; out[y * size + x] += (p + (q - p) * fy) * amp; } }
  }
  return out.map(v => v / total);
}
function pattern(size, height, other, steep) {
  const data = new Uint8Array(size * size * 4), at = (x, y) => height[(y + size) % size * size + (x + size) % size], byte = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k++) data.set([byte(height[k]), byte(.5 + (at(x + 1, y) - at(x - 1, y)) * steep), byte(.5 + (at(x, y + 1) - at(x, y - 1)) * steep), byte(other[k])], k * 4);
  const t = new T.DataTexture(data, size, size); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export function patterns() {
  const size = 512, rough = clouds(size, [6, 6], 6, 11), broad = clouds(size, [3, 3], 4, 29), long = clouds(size, [5, 22], 6, 47), wander = clouds(size, [4, 4], 3, 5);
  // Split slate breaks into thin leaves: a height that falls in steps, with worn steps between.
  const leaves = long.map((v, k) => { const n = (v * 1.1 + wander[k] * .5) * 9, i = Math.floor(n), f = n - i; return (i + T.MathUtils.smoothstep(f, .62, .95)) / 15 + rough[k] * .06; });
  return {grain: pattern(size, rough, broad, 3.4), split: pattern(size, leaves, long, 3)};
}

// ---------- GLSL for each surface; see `lit` in light.mjs for what it may change ----------
export const WORDS = `
uniform sampler2D grainMap, splitMap; uniform float waterLine;
// A pattern laid on from three sides. \`tilt\` is which way it slopes, in the world.
vec4 wrap(sampler2D m, vec3 p, vec3 k, out vec3 tilt) {
  vec4 x = texture2D(m, p.zy), y = texture2D(m, p.xz), z = texture2D(m, p.xy); vec2 a = x.yz - .5, b = y.yz - .5, c = z.yz - .5;
  tilt = vec3(b.x * k.y + c.x * k.z, a.y * k.x + c.y * k.z, a.x * k.x + b.y * k.y); return x * k.x + y * k.y + z * k.z;
}
vec3 sides(vec3 n) { vec3 k = pow(abs(n), vec3(5.)); return k / (k.x + k.y + k.z); }`;
// Slate, wetter and darker with depth, rust where water has run, moss where daylight reaches, white quartz here and there.
export const SLATE = `
{ vec3 k = sides(facing), a, b, c, p = vAt + vSeed * vec3(7.1, 3.7, 5.3), n0 = facing;
  vec4 leaf = wrap(splitMap, p * .42, k, a), fine = wrap(grainMap, p * 1.15, k, b), wide = wrap(grainMap, vAt * vec3(.13, .045, .13), k, c);
  vec3 d; vec4 grit = wrap(grainMap, p * 3.7, k, d); facing = normalize(facing - (a * 1.7 + b * 1.2 + d * .55));
  float deep = smoothstep(-2., -14., vAt.y), run = smoothstep(.5, .66, wide.a + (wide.r - .5) * .5), wet = deep * smoothstep(.36, .62, wide.r);
  vec3 c0 = diffuseColor.rgb * (.42 + .72 * leaf.r + .7 * (fine.r - .5) + .55 * (grit.r - .5));
  c0 = mix(c0, c0 * vec3(1.55, .95, .55), run * .55); c0 = mix(c0, vec3(.62, .6, .57), smoothstep(.60, .63, leaf.a) * smoothstep(.56, .64, wide.a) * .45);
  float moss = smoothstep(-9., -.5, vAt.y) * smoothstep(.35, .7, n0.y * .7 + fine.r * .55 + wide.r * .3); c0 = mix(c0, vec3(.085, .125, .03) * (.5 + fine.r), moss);
  diffuseColor.rgb = c0 * mix(1., .55, wet); roughnessFactor = mix(mix(.62, .5, leaf.r), .2 + .16 * fine.r, wet); roughnessFactor = mix(roughnessFactor, 1., moss);
  shade *= .55 + .45 * smoothstep(.2, .5, leaf.r); }`;
// Clear water takes red first, so everything below the surface turns green and then dark.
export const SUNK = `
{ float down = max(0., waterLine - vAt.y); if (down > 0.) { diffuseColor.rgb *= exp(-down * vec3(.62, .13, .12)); roughnessFactor = 1.; } }`;
export const PAVING = `
{ vec3 a, b, k = vec3(0., 1., 0.); float up = step(.5, facing.y), r = length(vAt.xz), t = atan(vAt.x, vAt.z);
  vec4 fine = wrap(grainMap, vAt * .9, k, a), wide = wrap(grainMap, vAt * .21, k, b); float ring = floor(r / 1.15), n = floor(ring * 5. + 7.), slab = floor(t / 6.28318 * n + ring * .37), tone = fract(sin(ring * 41.3 + slab * 17.7) * 917.3);
  vec2 cut = vec2(fract(r / 1.15), fract(t / 6.28318 * n + ring * .37)); cut = min(cut, 1. - cut) * vec2(1.15, 6.28318 * r / n); float joint = 1. - smoothstep(.006, .02, min(cut.x, cut.y)) * 1.;
  if (up > .5) { facing = normalize(facing - a * .10 - b * .05); diffuseColor.rgb *= (.72 + tone * .45) * (.8 + .4 * fine.r) * mix(vec3(1.), vec3(1.12, .94, 1.08), wide.a); roughnessFactor = .3 + .3 * smoothstep(.4, .65, wide.r); diffuseColor.rgb *= 1. - joint * .75; shade *= 1. - joint * .5; } }`;
export const WOOD = `
{ vec3 p = vLocal + vSeed * 5.; float g = texture2D(splitMap, vec2(p.z * .22 + p.y * .3, (p.x + p.y) * .8)).a, f = texture2D(grainMap, vec2(p.z * .3, (p.x + p.y) * 5.)).r, worn = texture2D(grainMap, vAt.xz * .7).a;
  diffuseColor.rgb *= (.45 + .75 * g + .35 * (f - .5)) * (.75 + .5 * vSeed) * mix(.8, 1.15, worn); roughnessFactor = .55 + .3 * f; }`;
// Painted steel: chipped and rusty in patches.
export const STEEL = `
{ vec3 a, k = sides(facing); vec4 g = wrap(grainMap, vAt * .8, k, a); float bare = smoothstep(.56, .62, g.r + (g.a - .5) * .35); diffuseColor.rgb = mix(diffuseColor.rgb * (.8 + .4 * g.a), vec3(.13, .055, .028) * (.6 + g.r), bare); roughnessFactor = mix(roughnessFactor, .92, bare); facing = normalize(facing - a * mix(.12, .5, bare)); }`;
export const TURF = `
{ vec3 a, b, a2, k = sides(facing); float r = length(vAt.xz), away = smoothstep(25., 80., r); vec4 near = wrap(grainMap, vAt * .55, k, a), far = wrap(grainMap, vAt * .037, k, b), mid = wrap(grainMap, vAt * .0083 + .4, k, a2); near = mix(near, vec4(far.a), away); a *= 1. - away; float steep = 1. - smoothstep(.72, .9, facing.y + (far.r - .5) * .5 + (mid.r - .5) * .3);
  vec3 grass = mix(vec3(.085, .125, .028), vec3(.2, .195, .07), smoothstep(.35, .68, far.a + (near.a - .5) * .5)); grass = mix(grass, vec3(.16, .075, .085), smoothstep(.55, .72, far.r) * smoothstep(40., 90., r) * .8);
  vec3 rock = mix(vec3(.075, .075, .095), vec3(.25, .24, .27), smoothstep(.3, .7, far.r * .6 + mid.r * .4)); diffuseColor.rgb = mix(grass * (.55 + .9 * near.r), rock, steep * smoothstep(30., 60., r)); facing = normalize(facing - a * .55 - (b * 1.7 + a2 * 1.4) * away); shade *= mix(.6, 1., smoothstep(4.7, 6., r)); }`;
export const CLOTH = `
{ vec3 a; vec4 g = wrap(grainMap, vLocal * 3.1 + vSeed, sides(facing), a); diffuseColor.rgb *= .78 + .44 * g.r; facing = normalize(facing - a * .25); }`;

// ---------- Shapes ----------
// Joins parts into one shape with a color for each: [geometry, color, x, y, z, scale, tip].
export function fuse(parts) {
  const at = [], normal = [], color = [], c = new T.Color();
  for (const [geometry, paint, x = 0, y = 0, z = 0, scale = [1, 1, 1], tip = 0] of parts) { const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(); g.scale(...scale).rotateX(tip).translate(x, y, z); for (const v of g.attributes.position.array) at.push(v); for (const v of g.attributes.normal.array) normal.push(v); c.set(paint); for (let i = 0; i < g.attributes.position.count; i++) color.push(c.r, c.g, c.b); g.dispose(); geometry.dispose(); }
  const out = new T.BufferGeometry(); for (const [k, v] of [['position', at], ['normal', normal], ['color', color]]) out.setAttribute(k, new T.Float32BufferAttribute(v, 3)); return out;
}
export const box = (w, h, d, soft = .008) => new T.ExtrudeGeometry(new T.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new T.Vector2(x * (w / 2 - soft), y * (h / 2 - soft)))), {depth: d - soft * 2, bevelThickness: soft, bevelSize: soft, bevelSegments: 1}).translate(0, 0, soft - d / 2);
const line = points => new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
// A round limb that narrows from `r` to `r * tip`.
export function limb(points, r, tip = 1, steps = 10, sides = 10) {
  const c = line(points), g = new T.TubeGeometry(c, steps, r, sides), at = g.attributes.position; if (tip !== 1) for (let i = 0; i <= steps; i++) { const m = c.getPointAt(i / steps), k = 1 + (tip - 1) * i / steps; for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; at.setXYZ(n, m.x + (at.getX(n) - m.x) * k, m.y + (at.getY(n) - m.y) * k, m.z + (at.getZ(n) - m.z) * k); } } return g;
}
// One block of split slate, 1 wide and 1 high, facing -z. Its face breaks along a few flat planes and its edges are chipped.
export function slab(seed) {
  const r = seeded(seed), W = 7, H = 6, planes = Array.from({length: 4}, () => [(r() - .5) * .34, (r() - .5) * .2, (r() - .5) * .1]), at = [], crease = [], grid = [], step = Array.from({length: H + 1}, () => (r() - .5) * .075);
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
    const edgeX = i === 0 || i === W, edgeY = j === 0 || j === H, x = i / W - .5 + (edgeX ? 0 : (r() - .5) * .07), y = j / H - .5 + (edgeY ? 0 : (r() - .5) * .12); let z = -.3; for (const [a, b, c] of planes) z = Math.max(z, a * x * 1.2 + b * y + c - .1);
    grid.push([x, y, z + step[j] + (edgeX ? .015 + r() * .05 : 0) + (edgeY ? .01 + r() * r() * .09 : 0), edgeX || edgeY ? 1 : 0]);
  }
  const put = (...points) => { for (const [x, y, z, e] of points) { at.push(x, y, z); crease.push(e); } }, quad = (a, b, c, d) => put(a, c, b, b, c, d);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * (W + 1) + i; quad(grid[k], grid[k + 1], grid[k + W + 1], grid[k + W + 2]); }
  const rim = [...Array.from({length: W}, (_, i) => [i + 1, i]), ...Array.from({length: W}, (_, i) => [H * (W + 1) + i, H * (W + 1) + i + 1]), ...Array.from({length: H}, (_, j) => [j * (W + 1), (j + 1) * (W + 1)]), ...Array.from({length: H}, (_, j) => [(j + 1) * (W + 1) + W, j * (W + 1) + W])];
  for (const [a, b] of rim) { const p = grid[a], q = grid[b], back = v => [v[0], v[1], .75, .9]; quad(p, q, back(p), back(q)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('crease', new T.Float32BufferAttribute(crease.map(e => e * .8), 1)); g.computeVertexNormals(); return g;
}
// Seven curved blades of grass, dark at the root. The surface direction leans up, so light falls softly.
export function tuft(seed) {
  const r = seeded(seed), at = [], normal = [], color = [];
  for (let b = 0; b < 7; b++) {
    const a = r() * 6.283, d = r() * .13, h = .55 + r() * .6, bend = .15 + r() * .4, turn = r() * 6.283, x0 = Math.sin(a) * d, z0 = Math.cos(a) * d, wx = Math.cos(turn) * .013, wz = -Math.sin(turn) * .013, lx = Math.sin(turn) * bend, lz = Math.cos(turn) * bend, dry = r() < .22;
    const p = (t, side) => { const w = side * (1 - t * t); return [x0 + lx * t * t * h + wx * w, h * t * (1 - t * bend * .3), z0 + lz * t * t * h + wz * w, t]; };
    const put = (...v) => { for (const [x, y, z, t] of v) { at.push(x, y, z); normal.push(lx * .5, 1, lz * .5); const k = .22 + .78 * t; color.push(k * (dry ? 1.5 : .85 + t * .25), k * (dry ? 1.1 : 1), k * (dry ? .75 : .6)); } };
    put(p(0, -1), p(0, 1), p(.45, 1), p(0, -1), p(.45, 1), p(.45, -1), p(.45, -1), p(.45, 1), p(1, 0));
  }
  const g = new T.BufferGeometry(); for (const [k, v] of [['position', at], ['normal', normal], ['color', color]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3)); return g;
}
// Someone sitting, facing +z, feet at height 0. Coat and hair are separate so that each person can have their own.
const lathe = points => new T.LatheGeometry(new T.SplineCurve(points.map(p => new T.Vector2(...p))).getPoints(16), 20), ball = (r, w = 18, h = 12) => new T.SphereGeometry(r, w, h);
export function sitter(playing) {
  const arms = [-1, 1].map(s => playing ? [[s * .19, .98, 0], [s * .27, .76, .1], [s * .2, .75, .38]] : [[s * .19, .98, 0], [s * .25, .72, .04], [s * .07, .62, .27]]);
  return {
    coat: fuse([[lathe([[0, .42], [.18, .42], [.2, .5], [.175, .68], [.19, .84], [.205, .96], [.155, 1.055], [.07, 1.09], [.056, 1.1]]), 0xffffff, 0, 0, 0, [1.06, 1, .76]], [new T.TorusGeometry(.064, .022, 8, 18), 0xffffff, 0, 1.1, 0, [1.05, 1, 1], Math.PI / 2], ...arms.flatMap(a => [[limb(a, .058, .74), 0xffffff], [ball(.062, 12, 8), 0xffffff, ...a[0]]])]),
    skin: fuse([[new T.CylinderGeometry(.045, .052, .12, 12), 0xffffff, 0, 1.13, 0], [ball(.1, 22, 16), 0xffffff, 0, 1.255, .008, [.87, 1.17, 1]], [ball(.017, 8, 6), 0xffffff, 0, 1.245, .108], ...[-1, 1].map(s => [ball(.02, 8, 6), 0xffffff, s * .088, 1.25, 0, [.5, 1.3, .9]]), ...arms.map(a => [ball(.042, 12, 8), 0xffffff, a[2][0], a[2][1] - .005, a[2][2] + .03, [.85, .6, 1.3]])]),
    legs: fuse([-1, 1].flatMap(s => [[limb([[s * .09, .5, -.02], [s * .1, .51, .2], [s * .1, .5, .4]], .083, .8), 0x22232c], [ball(.069, 12, 8), 0x22232c, s * .1, .495, .41], [limb([[s * .1, .5, .41], [s * .1, .3, .44], [s * .105, .08, .42]], .063, .72), 0x22232c], [ball(.055, 12, 8), 0x17131a, s * .105, .04, .48, [.85, .72, 2]]])),
    short: fuse([[new T.SphereGeometry(.108, 22, 14, 0, Math.PI * 2, 0, 1.6), 0xffffff, 0, 1.272, -.012, [.92, 1.12, 1.03], -.42]]),
    bob: fuse([[new T.SphereGeometry(.11, 22, 14, 0, Math.PI * 2, 0, 1.6), 0xffffff, 0, 1.272, -.012, [.95, 1.12, 1.03], -.36], [ball(.105, 20, 14), 0xffffff, 0, 1.215, -.04, [1, 1.2, .76]]]),
    bun: fuse([[new T.SphereGeometry(.108, 22, 14, 0, Math.PI * 2, 0, 1.6), 0xffffff, 0, 1.272, -.012, [.92, 1.12, 1.03], -.46], [ball(.05, 14, 10), 0xffffff, 0, 1.36, -.088]]),
  };
}
// A bentwood concert chair, facing +z.
export const chair = () => fuse([[box(.43, .035, .42, .01), 0xffffff, 0, .43, 0], ...[[-.18, -.17], [.18, -.17], [-.18, .17], [.18, .17]].map(([x, z]) => [limb([[x, .42, z], [x * 1.12, 0, z * 1.18]], .016, .8, 2, 6), 0xffffff]), [limb([[-.19, .42, -.18], [-.18, .82, -.235], [0, .9, -.255], [.18, .82, -.235], [.19, .42, -.18]], .015, 1, 26, 7), 0xffffff], ...[-.07, .07].map(x => [limb([[x, .44, -.19], [x, .88, -.25]], .009, 1, 3, 6), 0xffffff])]);

// A concert grand. The keyboard is at z = 0 and the tail runs toward +z; `lid` stands open.
export function grand() {
  const plan = (k = 0) => { const s = new T.Shape(), a = .75 - k; s.moveTo(a, k); s.lineTo(-a, k); s.lineTo(-a, .62); s.bezierCurveTo(.01 - a, 1.2, k - .24, 1.12, k * .6 - .12, 1.7); s.bezierCurveTo(-.02, 2.3 - k, a, 2.3 - k, a, 1.72); s.closePath(); return s; };
  const flat = (shape, depth, bevel = .012) => new T.ExtrudeGeometry(shape, {depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 20}).rotateX(Math.PI / 2), rim = plan(); rim.holes.push(new T.Path(plan(.05).getPoints(24).reverse()));
  const leg = (x, z) => [new T.LatheGeometry([[.028, .06], [.032, .1], [.045, .4], [.06, .6], [.075, .66], [.075, .7]].map(p => new T.Vector2(...p)), 14), 0x0b0b0e, x, 0, z];
  const black = fuse([[flat(rim, .34), 0x0b0b0e, 0, 1.01, 0], [flat(plan(.02), .03, 0), 0x0b0b0e, 0, .72, 0], [box(1.5, .1, .34, .012), 0x0b0b0e, 0, .68, -.15], ...[-1, 1].map(s => [box(.09, .2, .34, .015), 0x0b0b0e, s * .705, .8, -.15]), leg(-.62, .12), leg(.62, .12), leg(.35, 1.75), [box(.95, .24, .015, .005), 0x0b0b0e, 0, 1.12, .17, [1, 1, 1], .25],
    [box(.05, .52, .04), 0x0b0b0e, -.07, .4, .22], [box(.05, .52, .04), 0x0b0b0e, .07, .4, .22], [box(.26, .07, .14), 0x0b0b0e, 0, .13, .2], ...Array.from({length: 7}, (_, o) => [0, 1, 3, 4, 5].map(k => [box(.011, .014, .09, .002), 0x0b0b0e, -.6 + (o * 7 + k + 1) * .0245, .806, -.12])).flat()]);
  const gold = fuse([[flat(plan(.055), .02, 0), 0xb98235, 0, .93, 0], ...Array.from({length: 26}, (_, i) => { const x = -.62 + i * .05, end = Math.min(2.02, .75 + Math.max(0, .62 + x) * 1.5); return [new T.CylinderGeometry(.0022, .0022, end - .28, 4).rotateX(Math.PI / 2), 0xe0c080, x, .955, (end + .28) / 2]; }), ...[-.05, 0, .05].map(x => [box(.022, .012, .11, .003), 0xc79a4f, x, .1, .08])]);
  const keys = fuse([[box(1.285, .022, .148, .003), 0xf0ebdf, .015, .785, -.16], ...Array.from({length: 51}, (_, i) => [box(.0016, .024, .15, .0002), 0x3a3732, -.61 + i * .0245, .785, -.1605])]);
  return {black, gold, keys, lid: flat(plan(-.01), .022, .006).translate(-.76, 0, 0)};
}
// A clinker rowing boat, 3.6 m long: overlapping planks, ribs, three seats and a pair of oars. The waterline is y = 0.
export function rowboat() {
  const L = 1.8, half = z => { const t = Math.abs(z) / L; return .66 * Math.pow(Math.max(0, 1 - Math.pow(t, z > 0 ? 2.3 : 3.4)), .75) * (z > 0 ? 1 : .55 + .45 * (1 - t * .3)) + .012; }, keel = z => -.17 + .1 * Math.pow(Math.abs(z) / L, 4), rim = z => .3 + .2 * Math.pow(Math.abs(z) / L, 2.4), N = 6, M = 30, at = [], inside = [], point = (u, z, out = 0) => { const a = u * Math.PI / 2, w = half(z); return [Math.sin(a) * w + out * Math.sin(a), keel(z) + (rim(z) - keel(z)) * (1 - Math.pow(Math.cos(a), 1.25)) - out * Math.cos(a), z]; };
  for (const s of [-1, 1]) for (let k = 0; k < N; k++) for (let i = 0; i < M; i++) {
    const z0 = -L + i / M * 2 * L, z1 = -L + (i + 1) / M * 2 * L, u0 = k / N, u1 = (k + 1) / N, m = p => [p[0] * s, p[1], p[2]], a = m(point(u0, z0, .02)), b = m(point(u0, z1, .02)), c = m(point(u1, z0, .004)), d = m(point(u1, z1, .004)), e = m(point(u0, z0, .002)), f = m(point(u0, z1, .002)), quad = (to, p, q, r, t) => to.push(...(s > 0 ? [p, r, q, q, r, t] : [p, q, r, q, t, r]).flat());
    quad(at, a, b, c, d); quad(at, e, f, a, b); quad(inside, b, a, d, c);
  }
  const shape = list => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list, 3)); g.computeVertexNormals(); return g; }, edge = s => Array.from({length: 17}, (_, i) => { const z = -L + i / 16 * 2 * L; return [s * half(z), rim(z), z]; });
  const seat = (z, d) => [box(half(z) * 1.86, .03, d, .006), 0xffffff, 0, .14, z], oar = s => [limb([[s * .22, .34, -1.05], [s * .3, .335, .75]], .02, 1, 4, 8), 0xffffff], blade = s => [box(.13, .016, .52, .006), 0xffffff, s * .315, .335, .98];
  return {hull: shape(at), inside: shape(inside).scale(.985, 1, .99), wood: fuse([seat(-1.15, .3), seat(0, .25), seat(.95, .24), ...[-1, 1].flatMap(s => [[limb(edge(s), .024, 1, 40, 7), 0xffffff], oar(s), blade(s)]), ...Array.from({length: 11}, (_, i) => { const z = -1.4 + i * .28; return [-1, 1].map(s => [limb(Array.from({length: 7}, (_, k) => { const p = point(k / 6, z, -.012); return [p[0] * s, p[1], z]; }), .011, 1, 10, 5), 0xffffff]); }).flat()])};
}
// A straight steel beam with an H-shaped section, from the origin up `length`.
export function girder(length, w = .26, t = .035) { const a = w / 2, b = t / 2, s = new T.Shape([[-a, -a], [a, -a], [a, -a + t], [b, -a + t], [b, a - t], [a, a - t], [a, a], [-a, a], [-a, a - t], [-b, a - t], [-b, -a + t], [-a, -a + t]].map(p => new T.Vector2(...p))); return new T.ExtrudeGeometry(s, {depth: length, bevelEnabled: false}).rotateX(-Math.PI / 2); }
