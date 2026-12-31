// Outdoor things made in code: skies, ground, grass, flowers, trees, firs, rocks and cacti. Original Praxis code.
// Needs only Three.js. There are no picture or model files: the few small textures are drawn when first used.
// Everything uses ordinary Three.js materials, so shadows, fog, instancing and clipping work as usual.
import * as T from 'three';

export const seeded = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const {smoothstep: smooth, lerp, clamp} = T.MathUtils, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

// ---------- Small textures, made once and shared ----------
let grain = null; const sprigs = {};
// Red: height. Green and blue: how it slopes. Alpha: a second, broader height. It repeats without a seam.
export function grainTexture() {
  if (grain) return grain;
  const size = 512, layer = (cells, octaves, seed) => {
    const out = new Float32Array(size * size); let total = 0;
    for (let o = 0, amp = 1, n = cells; o < octaves; o++, amp *= .55, n *= 2) {
      const r = seeded(seed + o * 71), at = Float32Array.from({length: n * n}, r); total += amp;
      for (let y = 0; y < size; y++) { const v = y / size * n, j = Math.floor(v), f = v - j, fy = f * f * (3 - 2 * f), a = j * n, b = (j + 1) % n * n;
        for (let x = 0; x < size; x++) { const u = x / size * n, i = Math.floor(u), e = u - i, fx = e * e * (3 - 2 * e), k = (i + 1) % n, p = lerp(at[a + i], at[a + k], fx), q = lerp(at[b + i], at[b + k], fx); out[y * size + x] += lerp(p, q, fy) * amp; } }
    }
    return out.map(v => v / total);
  };
  const fine = layer(6, 6, 11), broad = layer(3, 4, 29), data = new Uint8Array(size * size * 4), at = (x, y) => fine[(y & 511) * size + (x & 511)], byte = v => clamp(Math.round(v * 255), 0, 255);
  for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k++) data.set([byte(fine[k]), byte(.5 + (at(x + 1, y) - at(x - 1, y)) * 3.4), byte(.5 + (at(x, y + 1) - at(x, y - 1)) * 3.4), byte(broad[k])], k * 4);
  return grain = tiled(new T.DataTexture(data, size, size));
}
function tiled(t) { t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t; }
// A spray of leaves ('leaf') or a fir bough ('needle'), drawn on a small canvas in shades of gray and tinted by the material.
function sprigTexture(kind) {
  if (sprigs[kind]) return sprigs[kind];
  const n = 256, c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently: true}), r = seeded(kind === 'leaf' ? 7 : 19); c.width = c.height = n;
  const gray = v => `rgb(${v},${v},${v})`;
  if (kind === 'leaf') for (let i = 0; i < 46; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * n * .36, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, l = 22 + r() * 13, w = l * (.3 + r() * .14), v = 120 + r() * 120 | 0;
    g.save(); g.translate(x, y); g.rotate(a + (r() - .5) * 1.8); g.fillStyle = gray(v); g.beginPath(); g.moveTo(-l, 0); g.bezierCurveTo(-l * .4, -w * 1.5, l * .5, -w, l, 0); g.bezierCurveTo(l * .5, w, -l * .4, w * 1.5, -l, 0); g.fill();
    g.fillStyle = gray(v * .8 | 0); g.beginPath(); g.moveTo(-l, 0); g.bezierCurveTo(-l * .4, w * 1.5, l * .5, w, l, 0); g.fill(); g.restore();
  } else {
    g.lineCap = 'round'; const twig = (x, y, a, l, w) => { g.strokeStyle = gray(70); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
      for (let k = 2; k < l; k += 2.1) for (const s of [-1, 1]) { const b = a + s * (.75 + r() * .35), m = 13 * (1 - k / l * .55) * (.8 + r() * .4), v = 120 + r() * 130 | 0; g.strokeStyle = gray(v); g.lineWidth = 2.1; g.beginPath(); g.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k); g.lineTo(x + Math.cos(a) * k + Math.cos(b) * m, y + Math.sin(a) * k + Math.sin(b) * m); g.stroke(); } };
    twig(6, n / 2, 0, 230, 5); for (let k = 0; k < 11; k++) for (const s of [-1, 1]) twig(14 + k * 19, n / 2, s * (.95 - k * .03) + (r() - .5) * .12, 112 * (1 - k / 13) * (.85 + r() * .3), 3);
  }
  // Where nothing is drawn keep a middle gray, so no dark rim appears when the picture is shown small.
  const image = g.getImageData(0, 0, n, n), data = new Uint8Array(image.data.buffer); for (let i = 0; i < data.length; i += 4) if (data[i + 3] < 12) data[i] = data[i + 1] = data[i + 2] = 150;
  const t = tiled(new T.DataTexture(data, n, n)); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return sprigs[kind] = t;
}

// ---------- Surfaces ----------
const WORDS = /* glsl */ `
varying vec3 vAt, vLocal; varying float vSeed; uniform sampler2D grainMap; uniform vec3 sunToward, sunLight; uniform float thin;
vec4 wrap(vec3 p, vec3 k, out vec3 tilt) { // the grain laid on from three sides; tilt is which way it slopes
  vec4 x = texture2D(grainMap, p.zy), y = texture2D(grainMap, p.xz), z = texture2D(grainMap, p.xy); vec2 a = x.yz - .5, b = y.yz - .5, c = z.yz - .5;
  tilt = vec3(b.x * k.y + c.x * k.z, a.y * k.x + c.y * k.z, a.x * k.x + b.y * k.y); return x * k.x + y * k.y + z * k.z;
}
vec3 sides(vec3 n) { vec3 k = pow(abs(n), vec3(5.)); return k / (k.x + k.y + k.z); }`;
// Changes a built-in material with a few lines of GLSL. They may read vAt (place in the world), vLocal (place on the
// shape) and vSeed (0 to 1, different for each copy), and may change diffuseColor, roughnessFactor, facing and shade.
// `thin` lets low sun shine through leaves and grass. `uniforms` may hold extra pictures, colors and
// numbers for the code to read. Edits made earlier to the same material are kept.
export function dress(material, code, {sun, thin = 0, uniforms = {}} = {}) {
  const before = material.onBeforeCompile, declare = Object.entries(uniforms).map(([k, u]) => `\nuniform ${u.value.isTexture ? 'sampler2D' : u.value.isColor || u.value.isVector3 ? 'vec3' : 'float'} ${k};`).join(''), more = {grainMap: {value: grainTexture()}, sunToward: {value: (sun?.toward ?? V(0, 1, 0)).clone().normalize()}, sunLight: {value: new T.Color(sun?.color ?? 0)}, thin: {value: thin}, ...uniforms};
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer); Object.assign(shader.uniforms, more);
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vAt, vLocal; varying float vSeed;\nvoid main() {').replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 natureAt = vec4(transformed, 1.0); vSeed = 0.5;
  #ifdef USE_INSTANCING
    natureAt = instanceMatrix * natureAt; vSeed = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);
  #endif
  vLocal = transformed; vAt = (modelMatrix * natureAt).xyz; }`);
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', WORDS + declare + '\nvoid main() {\n  float shade = 1.0;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  vec3 facing = inverseTransformDirection(normal, viewMatrix);
  ${code}
  normal = normalize((viewMatrix * vec4(facing, 0.0)).xyz);
  if (thin > 0.0) totalEmissiveRadiance += diffuseColor.rgb * sunLight * thin * shade * pow(max(dot(normalize(vAt - cameraPosition), sunToward), 0.0), 3.0);`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n  reflectedLight.indirectDiffuse *= shade; reflectedLight.indirectSpecular *= shade; reflectedLight.directDiffuse *= mix(1.0, shade, .6);');
  };
  material.customProgramCacheKey = () => 'nature' + code; return material;
}
// Lines for `dress`. Combine them by adding strings together.
export const BARK = `{ vec3 a, k = sides(facing); vec4 g = wrap(vec3(vLocal.x * 2.2, vLocal.y * .5, vLocal.z * 2.2) + vSeed * 7., k, a); diffuseColor.rgb *= .3 + 1.6 * g.r; facing = normalize(facing - a * vec3(1.2, .3, 1.2)); roughnessFactor = .95; }`;
export const STONE = `{ vec3 a, b, c, k = sides(facing), p = vAt + vSeed * 9.; vec4 wide = wrap(p * .23, k, a), near = wrap(p * .9, k, b), grit = wrap(p * 3.3, k, c);
  diffuseColor.rgb *= (.35 + .8 * near.r + .5 * wide.a) * (.75 + .5 * grit.r); facing = normalize(facing - a * .5 - b * 1.1 - c * .6); shade *= .45 + .55 * smoothstep(.32, .52, near.r); roughnessFactor = .85; }`;
export const LICHEN = `{ vec3 a, k = sides(facing); vec4 g = wrap(vAt * .75 + 3., k, a), h = wrap(vAt * .31 + 8., k, a); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .4, .25), smoothstep(.56, .62, g.r) * .75); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .2, .05), smoothstep(.63, .67, h.r) * .7); }`;
export const MOSS = `{ vec3 a; vec4 g = wrap(vAt * .5, sides(facing), a); float m = smoothstep(.55, .95, facing.y * .8 + g.r * .6); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .11, .025) * (.6 + g.r), m); roughnessFactor = mix(roughnessFactor, 1., m); }`;
// Snow lying on whatever faces up.
export const SNOWY = `{ vec3 a; vec4 g = wrap(vAt * .9, sides(facing), a); float s = smoothstep(.42, .6, facing.y + (g.r - .5) * .7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .96), s); facing = normalize(mix(facing, normalize(facing + vec3(0., .5, 0.)), s)); roughnessFactor = mix(roughnessFactor, .75, s); shade = mix(shade, 1., s); }`;
export const SNOW = `{ vec4 broad = texture2D(grainMap, vAt.xz * .045), mid = texture2D(grainMap, vAt.xz * .28), fine = texture2D(grainMap, vAt.xz * 1.9); float away = smoothstep(6., 40., length(vAt - cameraPosition));
  vec2 t = (broad.yz - .5) * 1.3 + (mid.yz - .5) * .55 * (1. - away * .7) + (fine.yz - .5) * .22 * (1. - away); facing = normalize(facing - vec3(t.x, 0., t.y)); diffuseColor.rgb *= .93 + .09 * mid.r; shade *= .8 + .3 * broad.r; roughnessFactor = .7;
  vec2 cell = floor(vAt.xz * 90.); float h = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5), look = fract(h * 91.7 + dot(cameraPosition, vec3(.31, .17, .43)) * .6); totalEmissiveRadiance += sunLight * .35 * step(.9965, h) * smoothstep(.5, 1., look) * (1. - smoothstep(3., 9., length(vAt - cameraPosition))); }`;
// Soil and short turf under grass. Set the material's color to the grass color.
export const TURF = `{ vec4 far = texture2D(grainMap, vAt.xz * .021), mid = texture2D(grainMap, vAt.xz * .13), near = texture2D(grainMap, vAt.xz * .9); float away = smoothstep(8., 45., length(vAt - cameraPosition));
  vec3 c = diffuseColor.rgb * mix(.45 + 1.1 * near.r, 1., away) * (.6 + .8 * mid.r); c = mix(c, c * vec3(1.55, 1.12, .7), smoothstep(.45, .62, far.a + (mid.r - .5) * .5) * .7); diffuseColor.rgb = c * (.75 + .5 * far.r);
  vec2 t = (near.yz - .5) * .9 * (1. - away) + (mid.yz - .5) * .5; facing = normalize(facing - vec3(t.x, 0., t.y)); }`;
// Wind-blown sand: ripples that wander, fading before they are too small to draw.
export const SAND = `{ vec4 far = texture2D(grainMap, vAt.xz * .016), mid = texture2D(grainMap, vAt.xz * .11), near = texture2D(grainMap, vAt.xz * 1.7); float d = length(vAt - cameraPosition), w = vAt.z * 1.0 + vAt.x * .35 + (far.r - .5) * 26. + (mid.r - .5) * 2.6, s = cos(w * 17.);
  float r = (1. - smoothstep(9., 30., d)) * smoothstep(.3, .5, mid.a + .1); facing = normalize(facing - vec3(.35, 0., 1.) * s * .095 * r - vec3(mid.y - .5, 0., mid.z - .5) * .7 - vec3(near.y - .5, 0., near.z - .5) * .3 * (1. - smoothstep(4., 14., d)));
  diffuseColor.rgb *= (.82 + .25 * mid.r + .12 * near.r) * (1. + .06 * sin(w * 17.) * r); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, .92, .8), far.a); roughnessFactor = .95; }`;
// Layered desert rock, banded by height.
export const STRATA = `{ vec3 a, b, k = sides(facing); vec4 g = wrap(vec3(vAt.x * .3, vAt.y * .9, vAt.z * .3), k, a), h = wrap(vAt * .09, k, b); float y = vAt.y * 1.1 + h.r * 2.4, band = .5 + .5 * sin(y * 2.3) * sin(y * 5.9 + 1.) , edge = cos(y * 9.) * .5;
  diffuseColor.rgb *= mix(.55, 1.35, band) * (.6 + .8 * g.r); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.2, 1.05), smoothstep(.55, .8, band)); facing = normalize(facing - a * vec3(1., 1.5, 1.) - vec3(0., edge * .45 * (1. - abs(facing.y)), 0.)); shade *= .55 + .45 * smoothstep(.3, .55, g.r); roughnessFactor = .95; }`;

// Hand-finished plaster, with soft patches and trowel marks.
export const PLASTER = `{ vec3 a, b, k = sides(facing); vec4 wide = wrap(vAt * .17, k, a), near = wrap(vAt * .8, k, b); diffuseColor.rgb *= (.8 + .4 * wide.r) * (.9 + .2 * near.r); facing = normalize(facing - a * .22 - b * .16); roughnessFactor = .92; }`;
// Sawn wood for a box of this size, made from a 1 m cube. The grain runs along the longest side.
export const wood = ([w, h, d], seed = 0) => { const far = w >= h && w >= d ? 'p.x, p.y + p.z' : h >= d ? 'p.y, p.x + p.z' : 'p.z, p.x + p.y'; return `{ vec3 p = vLocal * vec3(${[w, h, d].map(v => v.toFixed(3))}); vec2 q = vec2(${far}) + ${(seed * 1.37).toFixed(2)}; vec4 board = texture2D(grainMap, q * vec2(.12, 1.7)), fine = texture2D(grainMap, q * vec2(.5, 9.)); float line = .5 + .5 * sin(board.a * 60. + board.r * 9.); diffuseColor.rgb *= (.55 + .6 * board.r + .22 * line) * (.8 + .4 * fine.r); roughnessFactor = .55 + .35 * fine.r; }`; };
export const stone = (color, more = {}) => new T.MeshStandardMaterial({color, roughness: .9, ...more});
// Grass, leaves and boughs. Shapes from this file carry how deep in the plant each point is as a vertex color.
const LEAF = `facing *= faceDirection; diffuseColor.rgb *= vec3(.85 + .3 * vSeed, .92 + .16 * fract(vSeed * 7.3), .8 + .4 * fract(vSeed * 3.1)); shade *= .35 + .65 * vColor.g; roughnessFactor = .8;`;
export function leaves(kind, color, sun, {extra = '', thin = .5} = {}) {
  const m = new T.MeshStandardMaterial({color, map: sprigTexture(kind), vertexColors: true, side: T.DoubleSide, alphaTest: .45, roughness: .8});
  // Small copies of a cut-out picture lose their thin parts, so far leaves would vanish. Give some of that back.
  m.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', '{ vec2 px = max(abs(dFdx(vMapUv)), abs(dFdy(vMapUv))) * 256.0; diffuseColor.a *= 1.0 + max(0.0, log2(max(max(px.x, px.y), 1.0))) * 0.3; }\n#include <alphatest_fragment>'); };
  return dress(m, LEAF + extra, {sun, thin});
}
export const blades = (sun, {extra = '', thin = .55} = {}) => dress(new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: .75}), 'facing *= faceDirection;' + extra, {sun, thin});

// ---------- Shapes ----------
export function merge(list) {
  const at = [], normal = [], color = [], uv = [];
  for (const g0 of list) { const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count; for (const v of g.attributes.position.array) at.push(v); for (const v of g.attributes.normal.array) normal.push(v); if (g.attributes.color) for (const v of g.attributes.color.array) color.push(v); else for (let i = 0; i < n * 3; i++) color.push(1); if (g.attributes.uv) for (const v of g.attributes.uv.array) uv.push(v); else for (let i = 0; i < n * 2; i++) uv.push(0); g.dispose(); g0.dispose(); }
  return shape(at, normal, color, uv);
}
function shape(at, normal, color, uv) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); if (normal) g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3)); else g.computeVertexNormals(); if (color) g.setAttribute('color', new T.Float32BufferAttribute(color, 3)); if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g; }
export function paint(g, color) { const c = new T.Color(color), n = g.attributes.position.count; g.setAttribute('color', new T.Float32BufferAttribute(Array.from({length: n}, () => [c.r, c.g, c.b]).flat(), 3)); return g; }
// A round limb along a line of points that narrows from r0 to r1.
export function limb(points, r0, r1, sides = 6) {
  const rings = [], n = points.length, up = V(0, 1, 0), way = V(), a = V(), b = V(), at = [], normal = [];
  points.forEach((p, i) => { way.copy(points[Math.min(n - 1, i + 1)]).sub(points[Math.max(0, i - 1)]).normalize(); if (!i) { a.crossVectors(Math.abs(way.y) > .9 ? V(1, 0, 0) : up, way); } a.addScaledVector(way, -a.dot(way)).normalize(); b.crossVectors(way, a); const r = lerp(r0, r1, i / (n - 1)); rings.push(Array.from({length: sides}, (_, k) => { const t = k / sides * Math.PI * 2, d = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t)); return [d.clone().multiplyScalar(r).add(p), d]; })); });
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const p = rings[i][k], q = rings[i][(k + 1) % sides], s = rings[i + 1][k], t = rings[i + 1][(k + 1) % sides]; for (const [v, d] of [p, q, s, q, t, s]) { at.push(v.x, v.y, v.z); normal.push(d.x, d.y, d.z); } }
  return shape(at, normal);
}
// A branching frame, for trees, coral or lightning. Returns the wood and every place where a twig ends.
export function grow(seed, {height, radius, levels, split, spread, lift, shrink, from: trunk = .45, wobble = .12, twigs = true}) {
  const r = seeded(seed), wood = [], tips = [];
  const go = (from, way, length, width, level) => {
    const steps = level === levels ? 6 : level > 1 ? 3 : level ? 2 : 1, points = [from.clone()], dir = way.clone(), at = from.clone();
    for (let i = 0; i < steps; i++) { dir.add(V((r() - .5) * wobble * 2, lift * .5, (r() - .5) * wobble * 2)).normalize(); at.addScaledVector(dir, length / steps); points.push(at.clone()); }
    if (level || twigs) wood.push(limb(points, width, width * (level ? .55 : .25), level === levels ? 9 : level > 1 ? 5 : 3)); if (level < 2) tips.push(at.clone()); if (!level) return;
    const count = split[levels - level], turn = r() * 6.283, low = level === levels ? trunk : .35;
    for (let i = 0; i < count; i++) { const t = low + (1 - low) * (i + .6) / count, k = t * steps, j = Math.min(steps - 1, Math.floor(k)), p = points[j].clone().lerp(points[j + 1], k - j), a = turn + i * 2.4 + r() * .5, side = V(Math.cos(a), 0, Math.sin(a)), open = spread * (.8 + r() * .4) * (level === levels ? 1.25 - t * .45 : 1); const d = dir.clone().multiplyScalar(Math.cos(open)).addScaledVector(side, Math.sin(open)).normalize(); go(p, d, length * shrink * (1.15 - t * .35) * (.8 + r() * .4), width * (.62 - t * .22), level - 1); }
  };
  go(V(0, -.15, 0), V(0, 1, 0), height, radius, levels); return {wood: merge(wood), tips, r};
}
// Two flat cards at each twig end. Light is worked out as if the crown were one soft round thing.
function card(at, normal, color, uv, center, u, v, face, shade, w, h) { const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => center.clone().addScaledVector(u, x * w / 2).addScaledVector(v, y * h / 2)); for (const i of [0, 1, 2, 0, 2, 3]) { at.push(p[i].x, p[i].y, p[i].z); normal.push(face.x, face.y, face.z); color.push(shade, shade, shade); uv.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); } }
// A broad-leaved tree about 5 m tall: {wood, leaves}. Leave out `twigs` for trees that are never close; the leaves hide them.
export function tree(seed, {size = 1.15, cards = 2, twigs = true} = {}) {
  const {wood, tips, r} = grow(seed, {height: 3.6, radius: .2, levels: 3, split: [7, 4, 3], spread: 1.0, lift: .22, shrink: .55, from: .38, twigs}), at = [], normal = [], color = [], uv = [], box = new T.Box3().setFromPoints(tips), mid = box.getCenter(V()), span = box.getSize(V()).multiplyScalar(.5), u = V(), v = V(), face = V();
  for (const tip of tips) for (let k = 0; k < cards; k++) {
    const p = tip.clone().add(V(r() - .5, r() - .5, r() - .5).multiplyScalar(.5)); u.set(r() - .5, (r() - .5) * .6, r() - .5).normalize(); v.set(r() - .5, r() - .5, r() - .5).cross(u).normalize(); face.copy(p).sub(mid).divide(span); const deep = clamp(face.length(), 0, 1.2), s = size * (.75 + r() * .5); face.normalize().add(V(0, .35, 0)).normalize();
    card(at, normal, color, uv, p, u, v, face, clamp(.12 + .5 * smooth(deep, .3, 1.1) + .42 * smooth(p.y, box.min.y, box.max.y), 0, 1), s, s);
  }
  return {wood, leaves: shape(at, normal, color, uv)};
}
export const bareTree = seed => grow(seed, {height: 5.6, radius: .15, levels: 3, split: [11, 4, 3], spread: .95, lift: .16, shrink: .36, from: .28, wobble: .1}).wood;
// A fir about 5.5 m tall: rings of drooping boughs.
export function fir(seed, {rings = 15, height = 5.4} = {}) {
  const r = seeded(seed), at = [], normal = [], color = [], uv = [], down = V(0, 1, 0);
  for (let i = 0; i < rings; i++) { const t = i / (rings - 1), y = .55 + t * (height - .75), reach = lerp(1.65, .22, t ** .85), n = Math.round(lerp(8, 4, t)), turn = r() * 6.283;
    for (let k = 0; k < n; k++) for (const twist of [0, 1]) { const a = turn + k / n * 6.283 + (r() - .5) * .3, l = reach * (.8 + r() * .4), out = V(Math.cos(a), 0, Math.sin(a)), droop = lerp(-.32, .35, t) + (r() - .5) * .15, way = out.clone().add(V(0, droop, 0)).normalize(), side = V().crossVectors(way, down).normalize(), up = V().crossVectors(side, way); const across = twist ? side.clone().multiplyScalar(.45).addScaledVector(up, .8).normalize() : side, w = l * .8;
      const root = V(0, y, 0), bend = l * .16, line = [0, .5, 1].map(q => root.clone().addScaledVector(way, l * q).add(V(0, -bend * q * q, 0)));
      for (let m = 0; m < 2; m++) { const p = [line[m].clone().addScaledVector(across, -w / 2), line[m].clone().addScaledVector(across, w / 2), line[m + 1].clone().addScaledVector(across, w / 2), line[m + 1].clone().addScaledVector(across, -w / 2)], q = [[m / 2, 0], [m / 2, 1], [(m + 1) / 2, 1], [(m + 1) / 2, 0]]; for (const j of [0, 1, 2, 0, 2, 3]) { const far = q[j][0], s = .15 + .75 * far; at.push(p[j].x, p[j].y, p[j].z); normal.push(out.x * .75, .7, out.z * .75); color.push(s, s, s); uv.push(...q[j]); } } } }
  return {wood: limb([V(0, -.2, 0), V(0, height * .5, 0), V(0, height, 0)], .15, .015, 7), leaves: shape(at, normal, color, uv)};
}
// A tuft of curved blades, dark at the root. `light` uses three triangles a blade instead of five, for grass that is never close. The surface direction leans up, so light falls softly.
export function tuft(seed, {count = 9, height = .55, width = .011, spread = .16, bend = .5, color = 0x7fa03a, dry = .2, tip = 1.35, light = false} = {}) {
  const r = seeded(seed), at = [], normal = [], colors = [], base = new T.Color(color), straw = new T.Color(0xc2ae68);
  for (let b = 0; b < count; b++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * spread, h = height * (.55 + r() * .75), lean = bend * (.3 + r()), turn = r() * 6.283, x0 = Math.sin(a) * d, z0 = Math.cos(a) * d, wx = Math.cos(turn) * width, wz = -Math.sin(turn) * width, lx = Math.sin(turn) * lean, lz = Math.cos(turn) * lean, c = base.clone().lerp(straw, r() < dry ? .5 + r() * .4 : r() * .15).multiplyScalar(.8 + r() * .4);
    const p = (t, side) => { const w = side * (1 - t ** 2.2); return [x0 + lx * t * t * h + wx * w, h * t * (1 - t * lean * .4), z0 + lz * t * t * h + wz * w, t]; }, put = (...v) => { for (const [x, y, z, t] of v) { const k = lerp(.12, tip, t ** .8); at.push(x, y, z); normal.push(lx * .45, 1, lz * .45); colors.push(c.r * k, c.g * k, c.b * k); } };
    const joints = light ? [0, .6] : [0, .4, .75], last = joints.at(-1); for (let i = 1; i < joints.length; i++) { const t0 = joints[i - 1], t1 = joints[i]; put(p(t0, -1), p(t0, 1), p(t1, 1), p(t0, -1), p(t1, 1), p(t1, -1)); } put(p(last, -1), p(last, 1), p(1, 0));
  }
  return shape(at, normal, colors);
}
// A small flower on a stem: `petals` cupped petals around a middle. Instance color tints all of it a little; pass the real color here.
export function flower(color, {petals = 6, size = .05, height = .42, middle = 0xe8b52a, cup = .35} = {}) {
  const at = [], normal = [], colors = [], c = new T.Color(color), m = new T.Color(middle), g = new T.Color(0x5b7a2a), put = (p, k, f = 1, n = [0, 1, 0]) => { at.push(...p); normal.push(...n); colors.push(k.r * f, k.g * f, k.b * f); };
  for (let i = 0; i < petals; i++) { const a = i / petals * 6.283, w = Math.PI / petals * 1.05, e = (q, l) => [Math.sin(q) * size * l, height + size * cup * l * l, Math.cos(q) * size * l], root = [0, height, 0], l = e(a - w, .8), r = e(a + w, .8), t = e(a - w * .45, 1.12), u = e(a + w * .45, 1.12); for (const [x, y, z] of [[root, l, r], [l, t, r], [t, u, r]]) { put(x, c, x === root ? .45 : 1); put(y, c); put(z, c); } }
  for (let i = 0; i < 6; i++) { const e = q => [Math.sin(q) * size * .27, height + size * .16, Math.cos(q) * size * .27]; put([0, height + size * .28, 0], m); put(e(i / 6 * 6.283), m, .8); put(e((i + 1) / 6 * 6.283), m, .8); }
  for (const [x, z] of [[.004, 0], [0, .004]]) for (const p of [[-x, 0, -z], [x, 0, z], [x, height, z], [-x, 0, -z], [x, height, z], [-x, height, -z]]) put(p, g, p[1] ? 1 : .3);
  return shape(at, normal, colors);
}
// A stone cut by a few flat planes, then worn. `box` gives an upright block, 1 m each way before scaling.
export function rock(seed, {detail = 5, planes = 11, worn = .1, box = false} = {}) {
  const r = seeded(seed), cuts = Array.from({length: planes}, () => [V(r() - .5, (r() - .5) * .9, r() - .5).normalize(), .72 + r() * .25]), wave = V(r() * 9, r() * 9, r() * 9); if (box) { cuts.length = 5; for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) cuts.push([V(x + (r() - .5) * .13, y + (r() - .5) * .22, z + (r() - .5) * .13).normalize(), .5]); for (const c of cuts.slice(0, 5)) c[1] = .62 + r() * .08; }
  const far = d => { const s = box ? 26 : 14; let k = 9, sum = Math.exp(s / 1.12); for (const [n, w] of cuts) { const q = d.dot(n) / w; sum += Math.exp(Math.min(60, s * q)); } k = s / Math.log(sum); const x = d.x * 3 + wave.x, y = d.y * 3 + wave.y, z = d.z * 3 + wave.z; return k * (1 + worn * (Math.sin(x + Math.sin(y * 1.7)) * Math.cos(z * 1.2 + y) * .6 + Math.sin(x * 2.9 + z * 2.3) * Math.sin(y * 3.1) * .35)); };
  const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, n = g.attributes.normal, d = V(), u = V(), v = V(), a = V(), b = V(), c = V(), place = (o, q) => o.copy(q).normalize().multiplyScalar(far(o));
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); u.set(-d.z, 0, d.x); if (u.lengthSq() < 1e-4) u.set(1, 0, 0); u.normalize(); v.crossVectors(d, u); place(a, d); place(b, c.copy(d).addScaledVector(u, .02)); b.sub(a); place(v, c.copy(d).addScaledVector(v, .02)); v.sub(a); b.cross(v).normalize(); if (b.dot(d) < 0) b.negate(); p.setXYZ(i, a.x, a.y, a.z); n.setXYZ(i, b.x, b.y, b.z); }
  g.deleteAttribute('uv'); return g;
}
// A ribbed cactus with two or three arms, about 3 m tall.
export function cactus(seed) {
  const r = seeded(seed), ribs = 13, stem = (points, w) => { const line = new T.CatmullRomCurve3(points), N = 14, S = ribs * 4, at = [], index = [], f = line.computeFrenetFrames(N), p = V(); for (let i = 0; i <= N; i++) { line.getPointAt(i / N, p); const t = i / N, k = w * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - .86) / .14) ** 2)) * (.86 + .14 * Math.min(1, t * 4)) + .002; for (let j = 0; j < S; j++) { const a = j / S * 6.283, q = k * (1 + .13 * Math.cos(a * ribs)); at.push(p.x + (f.normals[i].x * Math.cos(a) + f.binormals[i].x * Math.sin(a)) * q, p.y + (f.normals[i].y * Math.cos(a) + f.binormals[i].y * Math.sin(a)) * q, p.z + (f.normals[i].z * Math.cos(a) + f.binormals[i].z * Math.sin(a)) * q); if (i < N) { const n = (j + 1) % S; index.push(i * S + j, i * S + n, i * S + S + j, i * S + n, i * S + S + n, i * S + S + j); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals(); return g; };
  const h = 2.6 + r() * .8, parts = [stem([V(0, -.1, 0), V(.02, h * .5, 0), V(0, h, .03)], .2)], turn = r() * 6.283;
  for (let i = 0; i < 2 + (r() * 2 | 0); i++) { const a = turn + i * 2.5, y = h * (.3 + r() * .25), l = .42 + r() * .16, up = .6 + r() * .7, o = (d, e) => V(Math.cos(a) * d, e, Math.sin(a) * d); parts.push(stem([o(.1, y), o(l * .75, y + .05), o(l, y + .3), o(l + .01, y + .3 + up * .5), o(l, y + .3 + up)], .125)); }
  return merge(parts);
}

// ---------- Sky ----------
// A dome that any Three.js material effect can act on, because it is an ordinary mesh.
// Colors are linear light, so the sun and moon can be brighter than white.
export function sky({radius = 70, top, horizon, below = horizon, sun, sunColor = 0xffffff, disc = .9996, discPower = 14, glow = .5, clouds = 0, cloudColor = 0xffffff, cloudShade = 0x9fb0c2, stars = 0, curve = .55}) {
  const m = new T.MeshBasicMaterial({side: T.BackSide, fog: false, depthWrite: true}), C = c => ({value: new T.Color(c)}), u = {grainMap: {value: grainTexture()}, skyTop: C(top), skyEdge: C(horizon), skyBelow: C(below), skySun: C(sunColor), cloudLit: C(cloudColor), cloudDark: C(cloudShade), sunToward: {value: sun.clone().normalize()}, skySet: {value: new T.Vector4(disc, discPower, glow, clouds)}, skyMore: {value: new T.Vector2(stars, curve)}};
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vSky;\nvoid main() {\n  vSky = position;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `varying vec3 vSky; uniform sampler2D grainMap; uniform vec3 skyTop, skyEdge, skyBelow, skySun, cloudLit, cloudDark, sunToward; uniform vec4 skySet; uniform vec2 skyMore;
float puff(vec2 p) { return textureLod(grainMap, p * .11, 0.).r * .62 + textureLod(grainMap, p * .47 + .3, 0.).r * .28 + textureLod(grainMap, p * 1.9, 0.).r * .1; }
void main() {`).replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 d = normalize(vSky); float up = max(d.y, 0.), s = max(dot(d, sunToward), 0.);
    vec3 c = mix(skyEdge, skyTop, pow(up, skyMore.y)); c = mix(c, skyBelow, smoothstep(0., -.12, d.y));
    c += skySun * skySet.z * (pow(s, 6.) * .28 + pow(s, 60.) * .5 + pow(s, 900.) * 1.2);
    if (skyMore.x > 0.) { vec2 g = vec2(atan(d.x, d.z) * 70., d.y * 90.), id = floor(g); float h = fract(sin(dot(id, vec2(41.3, 289.1))) * 45758.5); vec2 q = fract(g) - .5 - (vec2(fract(h * 77.), fract(h * 191.)) - .5) * .6; c += skyMore.x * step(.93, h) * fract(h * 911.) * smoothstep(.12, .0, length(q)) * smoothstep(.02, .3, d.y); }
    float disc = smoothstep(skySet.x, skySet.x + (1. - skySet.x) * .25, dot(d, sunToward)); 
    if (skySet.w > 0. && d.y > 0.) { vec2 p = d.xz / (d.y + .13); vec2 bend = vec2(textureLod(grainMap, p * .05, 0.).a, textureLod(grainMap, p * .05 + .5, 0.).a) * 1.6; float n = puff(p + bend), lit = n - puff(p + bend + normalize(sunToward.xz + .001) * .14);
      float k = smoothstep(.62 - skySet.w * .22, .74 - skySet.w * .16, n) * smoothstep(.015, .16, d.y); vec3 body = mix(cloudDark, cloudLit, clamp(.55 + lit * 6. + (.62 - n) * 1.1, 0., 1.)) + skySun * skySet.z * pow(s, 8.) * .35; c = mix(c, body, k * .94); disc *= 1. - k; }
    diffuseColor.rgb = c + skySun * skySet.y * disc * (skySet.y < 4. ? .45 + .9 * smoothstep(.34, .62, textureLod(grainMap, (d.xy + d.z) * 1.9, 0.).a) : 1.); }`);
  };
  m.customProgramCacheKey = () => 'nature-sky'; const mesh = new T.Mesh(new T.SphereGeometry(radius, 48, 32), m); mesh.name = 'sky'; mesh.renderOrder = 1; /* drawn last, only where nothing hides it */ mesh.userData.uniforms = u; return mesh; // change `userData.uniforms` to move the sun or the time of day
}

// ---------- Placing ----------
// Many copies of one shape. Each spot is {x, y, z, size (number or [w, h, d]), turn, lean, roll, color}.
// Heavy plantings are split into squares, so the ones behind you or off to the side cost nothing.
const SQUARE = 12, MANY = 300, HEAVY = 20000; // meters, copies and triangles
export function plant(scene, geometry, material, spots, {cast = true, receive = true, whole = false} = {}) {
  const heavy = (geometry.index ?? geometry.attributes.position).count / 3 * spots.length > HEAVY;
  if (!whole && spots.length > 4 && (heavy || (!cast && spots.length > MANY))) {
    const squares = new Map(), bed = new T.Group(), wide = cast ? SQUARE * 2 : SQUARE; for (const s of spots) { const k = `${Math.floor(s.x / wide)} ${Math.floor(s.z / wide)}`; squares.has(k) ? squares.get(k).push(s) : squares.set(k, [s]); }
    for (const part of squares.values()) plant(bed, geometry, material, part, {cast, receive, whole: true}); scene.add(bed); return bed;
  }
  const mesh = new T.InstancedMesh(geometry, material, Math.max(1, spots.length)), o = new T.Object3D(), c = new T.Color(); mesh.count = spots.length;
  spots.forEach((s, i) => { o.position.set(s.x, s.y ?? 0, s.z); o.rotation.set(s.lean ?? 0, s.turn ?? 0, s.roll ?? 0, 'YXZ'); if (Array.isArray(s.size)) o.scale.set(...s.size); else o.scale.setScalar(s.size ?? 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); if (s.color !== undefined) mesh.setColorAt(i, c.set(s.color)); });
  mesh.castShadow = cast; mesh.receiveShadow = receive; if (!cast && receive) mesh.userData.all = spots.length; /* grass and flowers: `pacer` may draw fewer */ mesh.computeBoundingSphere(); scene.add(mesh); return mesh;
}
// Plants several shapes over the same spots in turn, so neighbors differ.
export const plantMixed = (scene, shapes, material, spots, options) => shapes.map((g, k) => plant(scene, g, material, spots.filter((_, i) => i % shapes.length === k), options));
// ---------- Keeping up ----------
// Sharpness, and the share of grass and flowers kept, at each step down.
const STEPS = [[1, 1], [.78, .7], [.6, .45]], SMALL = 600;
// Draws less while things move if a device falls behind, and everything again at rest. A narrow screen starts with fewer
// plants, which are too small to tell apart there. Call `size` on resize and `before` ahead of each drawing. Pass `now`
// only while frames follow one another by themselves, because a gap between two key presses says nothing about speed.
export function pacer(renderer, {cap = 2, limit = 26} = {}) {
  let level = 0, slow = 0, last = 0, w = 1, h = 1, sharpness = 0, sized = '';
  return {
    get level() { return level; },
    size(width, height) { w = width; h = height; },
    before(scenes, moving = false, now = 0) {
      const gap = now && last ? now - last : 0; last = now; slow = gap > limit ? slow + 1 : 0;
      if (slow > 5 && level < STEPS.length - 1) { level++; slow = 0; }
      const [sharp, share] = STEPS[moving ? level : 0], full = Math.min(globalThis.devicePixelRatio || 1, cap), keep = share * (w < SMALL ? .6 : 1);
      sharpness = Math.min(full, Math.max(.7, full * sharp)); const next = `${sharpness} ${w} ${h}`;
      if (next !== sized) { sized = next; renderer.setPixelRatio(sharpness); renderer.setSize(w, h, false); }
      for (const scene of scenes) scene.traverse(o => { if (o.userData.all !== undefined) o.count = Math.ceil(o.userData.all * keep); });
    },
  };
}
// Frees a scene built from this kit. The shared textures upload again by themselves if another scene needs them.
export function clear(scene) { scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material ?? []].flat()) m.dispose(); if (o.isInstancedMesh) o.dispose(); o.shadow?.dispose(); }); scene.clear(); grain?.dispose(); for (const t of Object.values(sprigs)) t.dispose(); }
