// Light for a round space, such as a shaft: what lamps and sky throw on the rock, and what the rock passes on.
// Worked out once at start by tracing rays, kept in one small 3D texture and read by every material. Nothing
// is added per frame. Also here: many small lamps for the price of three, and a mirror for a floor or water.
// Original Praxis code; needs only Three.js.
import * as T from 'three';

// `radius(y)`: how wide the space is at each height, from `bottom` up to an open `top`.
// `floor`: {y, hole}, a ring-shaped floor with a round hole. `color(y)` and `floor.color`: how much light rock returns, linear.
// `lamps`: {at, color: [r, g, b], spot?: {toward, angle}}, in candela. Those marked `soft` are lit from here only.
// `sun`: {toward, color}, `sky(direction)`: [r, g, b]. Returns {map, min, span, grid, dispose}.
export function bakeShaft({radius, top, bottom, floor, color, lamps, sun, sky, reach, cell = .8, rays = 56}) {
  const STEP = .05, count = Math.ceil((top - bottom) / STEP) + 2, wide = Float32Array.from({length: count}, (_, i) => radius(top - i * STEP)), R = y => wide[Math.max(0, Math.min(count - 1, Math.round((top - y) / STEP)))];
  let hx = 0, hy = 0, hz = 0; // where the last ray ended
  // 0: got as far as `limit`. 1: rock. 2: floor from above. 3: floor from below. 4: out to the sky.
  function cast(x, y, z, dx, dy, dz, limit) {
    let gone = 0;
    for (let i = 0; i < 70 && gone < limit; i++) {
      if (y >= top) return 4;
      if (y <= bottom) { hx = x; hy = bottom; hz = z; return 1; }
      const gap = R(y) - Math.sqrt(x * x + z * z); if (gap < .03 && i) { hx = x; hy = y; hz = z; return 1; }
      const s = Math.min(limit - gone, Math.max(.14, Math.min(gap * .6, 1.4))), next = y + dy * s;
      if ((y - floor.y) * (next - floor.y) < 0) { const t = (floor.y - y) / dy, fx = x + dx * t, fz = z + dz * t; if (fx * fx + fz * fz > floor.hole * floor.hole) { hx = fx; hy = floor.y; hz = fz; return dy < 0 ? 2 : 3; } }
      x += dx * s; y = next; z += dz * s; gone += s;
    }
    hx = x; hy = y; hz = z; return gone < limit ? 1 : 0;
  }
  const s = sun.toward.clone().normalize(), spread = Array.from({length: rays}, (_, i) => { const y = 1 - (i + .5) * 2 / rays, r = Math.sqrt(1 - y * y), a = i * 2.399963 + .1; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), skies = spread.map(sky);
  // The rock and the floor as a grid of patches, each with the light it sends back.
  const AROUND = 40, rows = Math.ceil((top - bottom) / .5), RINGS = 7, far = R(floor.y), patches = [], TURN = Math.PI * 2;
  for (let j = 0; j < rows; j++) for (let i = 0; i < AROUND; i++) { const a = (i + .5) / AROUND * TURN, y = top - (j + .5) * .5, r = R(y) - .12, lean = (R(y + .3) - R(y - .3)) / .6, k = 1 / Math.hypot(1, lean); patches.push({p: [Math.sin(a) * r, y, Math.cos(a) * r], n: [-Math.sin(a) * k, lean * k, -Math.cos(a) * k], c: color(y)}); }
  for (const up of [1, -1]) for (let j = 0; j < RINGS; j++) for (let i = 0; i < AROUND; i++) { const a = (i + .5) / AROUND * TURN, r = floor.hole + (j + .5) / RINGS * (far - floor.hole); patches.push({p: [Math.sin(a) * r, floor.y + up * .06, Math.cos(a) * r], n: [0, up, 0], c: floor.color}); }
  const patchAt = kind => { const i = Math.floor((Math.atan2(hx, hz) / TURN + 1) * AROUND) % AROUND; if (kind === 1) return Math.max(0, Math.min(rows - 1, Math.floor((top - hy) / .5))) * AROUND + i; const j = Math.max(0, Math.min(RINGS - 1, Math.floor((Math.hypot(hx, hz) - floor.hole) / (far - floor.hole) * RINGS))); return rows * AROUND + ((kind === 3 ? RINGS : 0) + j) * AROUND + i; };
  // Light from one lamp at a point, and the way it came. Null when something is between.
  function from(l, x, y, z) {
    const dx = l.at[0] - x, dy = l.at[1] - y, dz = l.at[2] - z, d = Math.hypot(dx, dy, dz); if (d > 16) return null;
    let k = 1 / Math.max(d * d, .16); if (l.spot) { const c = -(dx * l.spot.toward[0] + dy * l.spot.toward[1] + dz * l.spot.toward[2]) / d, edge = Math.cos(l.spot.angle); if (c < edge) return null; k *= Math.min(1, (c - edge) / (1 - edge) * 3); }
    return d > .3 && cast(x, y, z, dx / d, dy / d, dz / d, d - .2) ? null : [dx / d, dy / d, dz / d, k];
  }
  const out = new Float32Array(patches.length * 3), direct = new Float32Array(patches.length * 3);
  patches.forEach(({p, n, c}, i) => {
    for (const l of lamps) { const f = from(l, ...p); if (!f) continue; const w = Math.max(0, f[0] * n[0] + f[1] * n[1] + f[2] * n[2]) * f[3]; for (let m = 0; m < 3; m++) direct[i * 3 + m] += l.color[m] * w * c[m] / Math.PI; }
    const w = s.x * n[0] + s.y * n[1] + s.z * n[2]; if (w > 0 && cast(...p, s.x, s.y, s.z, 90) === 4) for (let m = 0; m < 3; m++) direct[i * 3 + m] += sun.color[m] * w * c[m] / Math.PI;
  });
  out.set(direct);
  const seen = [0, 0, 0], look = (x, y, z, q) => { const d = spread[q], kind = cast(x, y, z, d[0], d[1], d[2], 90); if (kind === 4 || !kind) { seen[0] = skies[q][0]; seen[1] = skies[q][1]; seen[2] = skies[q][2]; } else { const o = patchAt(kind) * 3; seen[0] = out[o]; seen[1] = out[o + 1]; seen[2] = out[o + 2]; } };
  for (let pass = 0; pass < 2; pass++) { // the rock lights the rock, twice
    const next = direct.slice();
    patches.forEach(({p, n, c}, i) => { for (let q = 0; q < rays; q++) { const d = spread[q], w = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (w <= 0) continue; look(...p, q); for (let m = 0; m < 3; m++) next[i * 3 + m] += seen[m] * w * 4 / rays * c[m]; } });
    out.set(next);
  }
  // Light arriving from six sides at every point of a grid. Points outside the space take their neighbors' light.
  const min = [-reach, bottom, -reach], max = [reach, top, reach], [nx, ny, nz] = min.map((v, k) => Math.ceil((max[k] - v) / cell) + 1), step = [nx, ny, nz].map((c, k) => (max[k] - min[k]) / (c - 1)), cells = nx * ny * nz, light = new Float32Array(cells * 18), known = new Uint8Array(cells), soft = lamps.filter(l => l.soft);
  for (let k = 0, c = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, c++) {
    const x = min[0] + i * step[0], y = min[1] + j * step[1], z = min[2] + k * step[2], r = Math.hypot(x, z); if (r > R(y) - .1 || Math.abs(y - floor.y) < .05 && r > floor.hole) continue; known[c] = 1;
    const add = (d, w) => { for (let m = 0; m < 3; m++) { const o = c * 18 + (m * 2 + (d[m] < 0 ? 1 : 0)) * 3, a = Math.abs(d[m]) * w; light[o] += seen[0] * a; light[o + 1] += seen[1] * a; light[o + 2] += seen[2] * a; } };
    for (let q = 0; q < rays; q++) { look(x, y, z, q); add(spread[q], 4 * Math.PI / rays); }
    for (const l of soft) { const f = from(l, x, y, z); if (f) { seen[0] = l.color[0]; seen[1] = l.color[1]; seen[2] = l.color[2]; add(f, Math.min(f[3], 1.5)); } }
  }
  for (let pass = 0; pass < 3; pass++) { const was = known.slice(); for (let c = 0; c < cells; c++) if (!was[c]) {
    const i = c % nx, j = Math.floor(c / nx) % ny, k = Math.floor(c / nx / ny), add = new Float32Array(18); let sum = 0;
    for (const [u, v, w] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1], ...pass ? [[0, 1, 0], [0, -1, 0]] : []]) { const a = i + u, b = j + v, e = k + w; if (a < 0 || b < 0 || e < 0 || a >= nx || b >= ny || e >= nz) continue; const o = a + nx * (b + ny * e); if (!was[o]) continue; sum++; for (let m = 0; m < 18; m++) add[m] += light[o * 18 + m]; }
    if (sum) { known[c] = 1; for (let m = 0; m < 18; m++) light[c * 18 + m] = add[m] / sum; }
  } }
  const data = new Uint16Array(cells * 24), half = T.DataUtils.toHalfFloat;
  for (let c = 0; c < cells; c++) { const i = c % nx, j = Math.floor(c / nx) % ny, k = Math.floor(c / nx / ny); for (let f = 0; f < 6; f++) { const o = (i + nx * (j + f * ny + ny * 6 * k)) * 4; for (let m = 0; m < 3; m++) data[o + m] = half(light[c * 18 + f * 3 + m]); data[o + 3] = half(1); } }
  const map = new T.Data3DTexture(data, nx, ny * 6, nz); map.type = T.HalfFloatType; map.format = T.RGBAFormat; map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true;
  return {map, min: new T.Vector3(...min), span: new T.Vector3(...max).sub(new T.Vector3(...min)), grid: new T.Vector3(nx, ny, nz), dispose: () => map.dispose()};
}

// Shader words shared by every material. `vAt` is the place in the world.
const READ = `
uniform highp sampler3D bakedLight; uniform vec3 bakedMin, bakedSpan, bakedGrid, skyAbove, skyBelow; varying vec3 vAt;
uniform vec3 bulbs[BULBS]; uniform vec3 bulbColor; uniform float bulbTop, bulbStep;
vec3 side(vec3 at, float n) { return texture(bakedLight, vec3(at.x, (at.y + n) / 6., at.z)).rgb; }
vec3 lightAt(vec3 p, vec3 n) { // light arriving at p on a surface facing n
  vec3 at = (clamp((p + n * .4 - bakedMin) / bakedSpan, 0., 1.) * (bakedGrid - 1.) + .5) / bakedGrid, k = n * n;
  vec3 under = side(at, n.x < 0. ? 1. : 0.) * k.x + side(at, n.y < 0. ? 3. : 2.) * k.y + side(at, n.z < 0. ? 5. : 4.) * k.z;
  float open = max(smoothstep(-1.4, .1, p.y), smoothstep(11.5, 12.5, length(p.xz)));
  return mix(under, mix(skyBelow, skyAbove, n.y * .5 + .5), open);
}`;
// Small lamps in a row down the shaft: each point is lit by the three nearest, found by height.
const BULB = `
{ int near = int(floor((bulbTop - vAt.y) / bulbStep + .5));
  for (int i = -1; i < 2; i++) { int n = near + i; if (n < 0 || n >= BULBS) continue;
    vec3 to = bulbs[n] - vAt; float d2 = dot(to, to), fade = 1. - smoothstep(bulbStep * .7, bulbStep * 1.45, abs(to.y));
    directLight.direction = normalize((viewMatrix * vec4(to, 0.)).xyz); directLight.color = bulbColor * fade / (d2 + .1); directLight.visible = true;
    RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); } }`;

// Everything the materials share. `bulbs`: points in falling order, `gap` meters of height apart.
export function lighting(baked, {bulbs, color, gap, above, below}) {
  return {count: bulbs.length, uniforms: {bakedLight: {value: baked.map}, bakedMin: {value: baked.min}, bakedSpan: {value: baked.span}, bakedGrid: {value: baked.grid}, skyAbove: {value: above}, skyBelow: {value: below}, bulbs: {value: bulbs}, bulbColor: {value: color}, bulbTop: {value: bulbs[0].y}, bulbStep: {value: gap}}};
}
// Gives a MeshStandardMaterial the shaft's light. `surface` is optional GLSL that may change `diffuseColor`,
// `roughnessFactor`, `facing` (the surface direction in the world) and `shade` (how open the spot is, 0 to 1).
export function lit(material, light, {surface = '', words = '', uniforms = {}, mirror, name = ''} = {}) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, light.uniforms, uniforms, mirror?.uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vAt, vLocal; varying float vSeed, vOpen; attribute float crease;`).replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 at = vec4(transformed, 1.); vLocal = transformed; vSeed = 0.; vOpen = 1. - crease;
#ifdef USE_INSTANCING
  at = instanceMatrix * at; vLocal *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vSeed = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.99, 78.23, 37.72))) * 437.58);
#endif
  vAt = (modelMatrix * at).xyz; }`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#define BULBS ${light.count}
#include <common>${READ}
varying vec3 vLocal; varying float vSeed, vOpen;${words}${mirror ? '\nuniform sampler2D mirrorMap; uniform mat4 mirrorView; uniform float mirrorOn, mirrorRipple, mirrorBlur, mirrorGain;' : ''}`)
      .replace('#include <normal_fragment_maps>', `vec3 facing = inverseTransformDirection(normal, viewMatrix); float shade = vOpen;
${surface}
normal = normalize((viewMatrix * vec4(facing, 0.)).xyz);`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>${BULB}`)
      .replace('#include <lights_fragment_maps>', `
{ vec3 back = reflect(normalize(vAt - cameraPosition), facing); iblIrradiance = lightAt(vAt, facing) * shade; radiance = lightAt(vAt, back) * .32 * shade;
  ${mirror ? `vec4 on = mirrorView * vec4(vAt, 1.); vec2 spot = on.xy / on.w + facing.xz * mirrorRipple; vec3 seen = vec3(0.);
  for (int i = 0; i < 9; i++) { float a = float(i) * 2.4, r = sqrt(float(i) / 9.) * mirrorBlur; seen += textureLod(mirrorMap, spot + vec2(cos(a), sin(a) * 1.8) * r, mirrorBlur > 0. ? 1.5 : 0.).rgb; }
  radiance = mix(radiance, seen / 9. * mirrorGain, mirrorOn);` : ''} }`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= mix(.45, 1., shade); reflectedLight.directSpecular *= shade;');
  };
  material.customProgramCacheKey = () => 'shaft-' + name + (mirror ? '-mirror' : '');
  return material;
}

// What a level surface at height `y` reflects, drawn from below it. Things under the surface are cut away.
export class Mirror {
  constructor(y, {scale = .5, ripple = 0, blur = 0, gain = 1} = {}) {
    this.y = y; this.scale = scale; this.target = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter}); this.camera = new T.PerspectiveCamera();
    this.uniforms = {mirrorMap: {value: this.target.texture}, mirrorView: {value: new T.Matrix4()}, mirrorOn: {value: 0}, mirrorRipple: {value: ripple}, mirrorBlur: {value: blur}, mirrorGain: {value: gain}};
  }
  // Call before the main picture. `hide`: things that must not be in the reflection, at least the surface itself.
  draw(renderer, scene, camera, hide = []) {
    if (camera.position.y <= this.y) { this.uniforms.mirrorOn.value = 0; return; }
    const m = this.camera, size = renderer.getDrawingBufferSize(new T.Vector2()), w = Math.max(1, Math.round(size.x * this.scale)), h = Math.max(1, Math.round(size.y * this.scale)); if (this.target.width !== w || this.target.height !== h) this.target.setSize(w, h);
    camera.updateMatrixWorld(); const eye = camera.position, ahead = new T.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = new T.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    m.position.set(eye.x, 2 * this.y - eye.y, eye.z); m.up.set(up.x, -up.y, up.z); m.lookAt(m.position.x + ahead.x, m.position.y - ahead.y, m.position.z + ahead.z); m.updateMatrixWorld();
    const p = m.projectionMatrix.copy(camera.projectionMatrix), e = p.elements; e[8] = -e[8]; // seen from below, left and right change places
    this.uniforms.mirrorView.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(p).multiply(m.matrixWorldInverse);
    // Tilts the near side of the view so that it lies on the surface (Lengyel's oblique clipping).
    const plane = new T.Plane(new T.Vector3(0, 1, 0), -this.y - .01).applyMatrix4(m.matrixWorldInverse), c = new T.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), q = new T.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q));
    e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; m.projectionMatrixInverse.copy(p).invert();
    const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; }); this.uniforms.mirrorOn.value = 0;
    renderer.setRenderTarget(this.target); renderer.render(scene, m); renderer.setRenderTarget(null); hide.forEach((o, i) => { o.visible = was[i]; }); this.uniforms.mirrorOn.value = 1;
  }
  dispose() { this.target.dispose(); }
}
