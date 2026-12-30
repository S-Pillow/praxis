// CUMULUS: clouds with real thickness, drawn into any Three.js scene.
// Original Praxis code; needs only Three.js and the sibling shared-volume-pass folder.
//
// A cloud here is not a picture. It is a density at every point in a layer of air, and each
// pixel walks a line through that layer:
//   1. Noise says how much water is at a point (heap shapes first, then wisps eaten out of the edges).
//   2. At each step a second, short walk toward the sun says how much light got that far.
//   3. Light and shade add up front to back, and the walk stops at the first solid object.
// Because step 3 reads the scene's own depth, mountains and aircraft sit inside the cloud correctly.
import * as T from 'three';
import {createVolumePass} from '../shared-volume-pass/volume.mjs';

const SIZE = 64;

// Repeating 3D noise, made once on the processor. Red: heaped cloud shapes. Green, blue: finer cells.
export function cloudNoise(size = SIZE, seed = 7) {
  const hash = (x, y, z, k) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ seed) ^ Math.imul(k + seed, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); h = Math.imul(h ^ h >>> 16, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
  const wrap = (v, n) => (v % n + n) % n, fade = t => t * t * t * (t * (t * 6 - 15) + 10), mix = (a, b, t) => a + (b - a) * t;
  // Smooth value noise with `n` cells across, repeating at the edges.
  const cells = new Map(), table = (n, k) => { const id = n * 100 + k; if (!cells.has(id)) { const a = new Float32Array(n ** 3 * 4); for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) a[i++] = hash(x, y, z, k * 4 + c); cells.set(id, a); } return cells.get(id); };
  const smooth = (x, y, z, n, k) => {
    const a = table(n, k), X = Math.floor(x * n), Y = Math.floor(y * n), Z = Math.floor(z * n), u = fade(x * n - X), v = fade(y * n - Y), w = fade(z * n - Z), g = (i, j, l) => a[(wrap(Z + l, n) * n * n + wrap(Y + j, n) * n + wrap(X + i, n)) * 4];
    return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w);
  };
  // Round bumps: 1 at scattered points, falling to 0 between them.
  const bumps = (x, y, z, n, k) => {
    const a = table(n, k), X = Math.floor(x * n), Y = Math.floor(y * n), Z = Math.floor(z * n); let best = 9;
    for (let l = -1; l < 2; l++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const o = (wrap(Z + l, n) * n * n + wrap(Y + j, n) * n + wrap(X + i, n)) * 4, dx = X + i + a[o + 1] - x * n, dy = Y + j + a[o + 2] - y * n, dz = Z + l + a[o + 3] - z * n, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; }
    return Math.max(0, 1 - Math.sqrt(best));
  };
  const data = new Uint8Array(size ** 3 * 4);
  for (let k = 0, o = 0; k < size; k++) for (let j = 0; j < size; j++) for (let i = 0; i < size; i++, o += 4) {
    const x = i / size, y = j / size, z = k / size;
    const soft = smooth(x, y, z, 4, 0) * .55 + smooth(x, y, z, 8, 1) * .3 + smooth(x, y, z, 16, 2) * .15;
    const b4 = bumps(x, y, z, 4, 3), b8 = bumps(x, y, z, 8, 4), b16 = bumps(x, y, z, 16, 5), heap = b4 * .6 + b8 * .28 + b16 * .12;
    data[o] = 255 * Math.min(1, Math.max(0, soft * .45 + heap * .85)); data[o + 1] = 255 * (b8 * .65 + b16 * .35); data[o + 2] = 255 * smooth(x, y, z, 3, 6); data[o + 3] = 255;
  }
  return data;
}

const COMMON = /* glsl */ `
uniform sampler3D noise; uniform vec3 sun, sunColor, zenith, horizon;
uniform float bottom, top, cover, thickness, time, haze;
float remap(float v, float a, float b) { return clamp((v - a) / (b - a), 0.0, 1.0); }
// How much cloud is at this point, 0 to 1. Lengths are kilometres.
float density(vec3 p, bool fine) {
  float h = (p.y - bottom) / (top - bottom);
  if (h <= 0.0 || h >= 1.0) return 0.0;
  p.xz += vec2(.9, .25) * time * .02;
  // Large weather patches decide where clouds stand and how tall they grow.
  float weather = textureLod(noise, vec3(p.x / 21.0, .37, p.z / 21.0), 0.0).b * .6 + textureLod(noise, vec3(p.z / 9.3, .71, p.x / 9.3), 0.0).b * .4;
  float amount = clamp(cover * 1.5 - .25 + (weather - .5) * 1.5 * (1.0 - cover * .6), 0.0, 1.0) * smoothstep(0.0, .1, cover);
  if (amount <= 0.0) return 0.0; // clear sky: no need to look any closer
  float tall = mix(.3, 1.0, remap(weather, .38, .68));
  // Flat bases, rounded tops.
  float body = smoothstep(0.0, .1, h) * (1.0 - smoothstep(tall * .45, tall, h));
  if (body <= 1.0 - amount * .82) return 0.0; // even the thickest heap would not reach here
  float heap = textureLod(noise, p / vec3(4.3, 3.6, 4.3), 0.0).r;
  float d = remap(heap * body, 1.0 - amount * .82, 1.0);
  if (d <= 0.0 || !fine) return d;
  vec3 q = p * 1.45 + vec3(0.0, -time * .012, 0.0);
  float wisps = textureLod(noise, q, 0.0).g * .6 + textureLod(noise, q * 3.1, 0.0).g * .4;
  return remap(d, mix(wisps, 1.0 - wisps, clamp(h * 4.0, 0.0, 1.0)) * .42, 1.0);
}
vec3 skyColor(vec3 d) {
  float up = max(d.y, 0.0), s = max(dot(d, sun), 0.0);
  vec3 c = mix(horizon, zenith, 1.0 - exp(-up * 4.2));
  c += sunColor * (pow(s, 5.0) * .07 + pow(s, 60.0) * .16) * smoothstep(-.2, .05, d.y);
  return c + sunColor * 9.0 * smoothstep(.99985, .99993, dot(d, sun)) * step(0.0, d.y);
}
// Share of light left after crossing the clouds between a point and the sun.
float sunlight(vec3 p) {
  float reach = (top - p.y) / max(sun.y, .08), from = max(0.0, (bottom - p.y) / max(sun.y, .08)), sum = 0.0;
  if (reach <= 0.0) return 1.0;
  float stride = (min(reach, from + 9.0) - from) / 10.0;
  for (int i = 0; i < 10; i++) sum += density(p + sun * (from + (float(i) + .5) * stride), false);
  return exp(-sum * stride * thickness * .6);
}`;
const MARCH = /* glsl */ `
uniform int steps;
float lobe(float c, float g) { float k = 1.0 + g * g - 2.0 * g * c; return (1.0 - g * g) / (12.566 * k * sqrt(k)); }
vec4 march(vec3 ray, float limit, float jitter) {
  vec4 nothing = vec4(0.0, 0.0, 0.0, 1.0);
  // The stretch of this line that lies inside the cloud layer.
  float a = (bottom - eye.y) / ray.y, b = (top - eye.y) / ray.y;
  if (abs(ray.y) < 1e-4) { if (eye.y < bottom || eye.y > top) return nothing; a = 0.0; b = 60.0; }
  float start = max(min(a, b), 0.0), end = min(min(max(a, b), limit), 60.0);
  if (end <= start) return nothing;
  float c = dot(ray, sun);
  // Near steps are short, far steps long.
  float stretch = min(end - start, 34.0), ratio = 1.0 + stretch * 1.4, t0 = start, light = 1.0; vec3 sum = vec3(0.0); float mean = 0.0, weight = 0.0;
  for (int i = 0; i < steps; i++) {
    float f = (float(i) + jitter) / float(steps), g = (float(i) + 1.0) / float(steps);
    float t = start + stretch * (pow(ratio, f) - 1.0) / (ratio - 1.0), t1 = start + stretch * (pow(ratio, g) - 1.0) / (ratio - 1.0), dt = t1 - t0; t0 = t1;
    vec3 p = eye + ray * t; float water = density(p, true);
    if (water <= .001) continue;
    float extinct = water * thickness, tau = 0.0, stride = .035;
    // Deep inside, where little of what is seen comes from, two longer steps toward the sun are enough.
    vec3 q = p; if (light < .3) { tau = density(p + sun * .06, false) * .12 + density(p + sun * .36, false) * .75; } else for (int k = 0; k < 6; k++) { q += sun * stride; tau += density(q, k < 2) * stride; stride *= 1.7; }
    tau *= thickness;
    // Light bounces many times in a cloud. Each round is weaker, spreads wider and gets deeper.
    float shine = 0.0, w = 1.0, e = 1.0;
    for (int k = 0; k < 4; k++) { shine += w * exp(-tau * e) * mix(lobe(c, .8 * e), lobe(c, -.25 * e), .35); w *= .62; e *= .42; }
    float h = clamp((p.y - bottom) / (top - bottom), 0.0, 1.0);
    vec3 glow = sunColor * shine * 4.6 + mix(horizon * .2, zenith * .5 + horizon * .16, h) * (.4 + .6 * h);
    float pass = exp(-extinct * dt), part = light * (1.0 - pass);
    sum += glow * part; mean += t * part; weight += part; light *= pass;
    if (light < .012) { light = 0.0; break; }
  }
  if (weight > 0.0) { float dim = exp(-mean / weight * haze); sum = mix(skyColor(normalize(vec3(ray.x, max(ray.y, .015), ray.z))) * (1.0 - light), sum, dim); }
  return vec4(sum, light);
}`;
const SURFACE = /* glsl */ `
vec3 surface(vec3 color, vec3 where, vec3 ray, bool open) {
  if (open) return skyColor(ray);
  color *= mix(.5, 1.0, sunlight(where)); // cloud shadows on the ground
  return mix(skyColor(normalize(vec3(ray.x, max(ray.y, .015), ray.z))), color, exp(-length(where - eye) * haze));
}`;

// Lengths are kilometres. `scale` is the size of the cloud picture against the screen; lower is faster.
export function createClouds(renderer, {bottom = 1.2, top = 2.9, scale = .5, steps = 72} = {}) {
  const noise = new T.Data3DTexture(cloudNoise(), SIZE, SIZE, SIZE);
  Object.assign(noise, {wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, wrapR: T.RepeatWrapping, minFilter: T.LinearFilter, magFilter: T.LinearFilter, needsUpdate: true});
  const value = v => ({value: v}), uniforms = {noise: value(noise), sun: value(new T.Vector3(0, 1, 0)), sunColor: value(new T.Color()), zenith: value(new T.Color()), horizon: value(new T.Color()), bottom: value(bottom), top: value(top), cover: value(.5), thickness: value(26), time: value(0), haze: value(.022), steps: value(steps)};
  const pass = createVolumePass(renderer, {common: COMMON, march: MARCH, surface: SURFACE, uniforms, scale});
  return {
    get settled() { return pass.settled; },
    // `detail` is the size of the cloud picture against the screen, like `scale`; it can be changed at any time.
    get detail() { return pass.scale; }, set detail(value) { pass.scale = value; },
    setSize: pass.setSize, render: pass.render,
    // cover 0 to 1, thickness (how quickly cloud blocks light), haze, time in seconds, and the light from `daylight`.
    set({cover, thickness, time, haze, sun, sunColor, zenith, horizon} = {}) {
      for (const [k, v] of Object.entries({cover, thickness, time, haze})) if (v !== undefined) uniforms[k].value = v;
      for (const [k, v] of Object.entries({sun, sunColor, zenith, horizon})) if (v) uniforms[k].value.copy(v);
    },
    dispose() { pass.dispose(); noise.dispose(); },
  };
}

// Sun and sky colors for a sun height in degrees. A quick approximation; ASCENT computes the real thing.
export function daylight(degrees) {
  const s = Math.sin(degrees * Math.PI / 180), air = 1 / (Math.max(s, 0) + .07), up = T.MathUtils.smoothstep(s, -.05, .5);
  const sunColor = new T.Color(Math.exp(-.04 * air), Math.exp(-.14 * air), Math.exp(-.32 * air)).multiplyScalar(3.5 * T.MathUtils.smoothstep(s, -.06, .1));
  const zenith = new T.Color(.055, .1, .24).lerp(new T.Color(.09, .24, .62), up), horizon = new T.Color(.62, .36, .3).lerp(new T.Color(.5, .68, .88), T.MathUtils.smoothstep(s, .02, .42));
  return {sunColor, zenith, horizon};
}
