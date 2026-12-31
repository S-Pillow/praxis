// ASCENT: a planet with a physically based atmosphere, from the ground to orbit.
// Original Praxis code. The scattering tables and the functions that read them come
// from the bundled library (Takram, MIT; Eric Bruneton and INRIA, BSD-3-Clause).
//
// There is no geometry and no image file. One full-screen pass follows each pixel's ray:
// ground, clouds, air, then stars. Close by, the clouds have real depth: the ray steps
// through them. From orbit they are a flat layer, because nobody can tell from there. Air in front of anything is two numbers from the
// tables, how much light gets through and how much is added, so the same few lines
// give blue sky, red sunset, distance haze and the glowing edge seen from space.
import {Data3DTexture, GLSL3, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, PlaneGeometry, RawShaderMaterial, RepeatWrapping, RGFormat, Vector2, Vector3, WebGLRenderTarget} from 'three';
import {AtmosphereMaterialBase, AtmosphereParameters, PrecomputedTexturesGenerator, raySphereIntersection, resolveIncludes, common, definitions, runtime} from './lib/bruneton-atmosphere.module.js';

export const PLANET_RADIUS = 6360000; // metres
export const AIR_TOP = 60000;

// Air is a list of ingredients. Scattering is per kilometre at ground level, for red, green and blue.
export const AIR = {
  clear: {},
  hazy: {mieScattering: new Vector3(.032, .032, .032), mieExtinction: new Vector3(.0356, .0356, .0356)},
  // An invented dusty world, not a model of Mars.
  dusty: {rayleighScattering: new Vector3(.0195, .0122, .0058), mieScattering: new Vector3(.021, .0165, .0105), mieExtinction: new Vector3(.0225, .0195, .0155), miePhaseFunctionG: .72, absorptionExtinction: new Vector3(0, 0, 0)},
};

// One small repeating block of noise, made once, read many times. Red is soft billows,
// green is fine cauliflower. Reading it costs far less than computing noise per step.
function noiseBlock(size = 64) {
  const data = new Uint8Array(size ** 3 * 2);
  const layer = (cells, seed) => {
    const points = new Float32Array(cells ** 3 * 3);
    for (let i = 0; i < points.length; i++) { const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; points[i] = v - Math.floor(v); }
    // Distance to the nearest scattered point, wrapped so the block repeats without a seam.
    return (x, y, z) => {
      x *= cells / size; y *= cells / size; z *= cells / size;
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let best = 9;
      for (let c = Z - 1; c <= Z + 1; c++) for (let b = Y - 1; b <= Y + 1; b++) for (let a = X - 1; a <= X + 1; a++) {
        const k = (((c + cells) % cells) * cells * cells + ((b + cells) % cells) * cells + (a + cells) % cells) * 3;
        const dx = a + points[k] - x, dy = b + points[k + 1] - y, dz = c + points[k + 2] - z, d = dx * dx + dy * dy + dz * dz;
        if (d < best) best = d;
      }
      return Math.max(0, 1 - Math.sqrt(best));
    };
  };
  const wide = layer(4, 1), middle = layer(9, 2), fine = layer(17, 3);
  for (let z = 0, i = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const m = middle(x, y, z), f = fine(x, y, z);
    data[i++] = 255 * (wide(x, y, z) * .62 + m * .26 + f * .12); data[i++] = 255 * (m * .55 + f * .45);
  }
  const texture = new Data3DTexture(data, size, size, size);
  texture.format = RGFormat; texture.wrapS = texture.wrapT = texture.wrapR = RepeatWrapping;
  texture.magFilter = LinearFilter; texture.minFilter = LinearMipmapLinearFilter; texture.generateMipmaps = true; texture.unpackAlignment = 1; texture.needsUpdate = true;
  return texture;
}

const vertexShader = /* glsl */ `
precision highp float;
uniform mat4 inverseProjectionMatrix, inverseViewMatrix;
in vec3 position;
out vec3 vRay;
void main() {
  vec4 view = inverseProjectionMatrix * vec4(position.xy, 1.0, 1.0);
  vRay = (inverseViewMatrix * vec4(view.xyz, 0.0)).xyz;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}`;

const fragmentShader = /* glsl */ `
precision highp float;
precision highp sampler3D;
#include "core/raySphereIntersection"
#include "bruneton/definitions"
uniform AtmosphereParameters ATMOSPHERE;
uniform vec3 SUN_SPECTRAL_RADIANCE_TO_LUMINANCE;
uniform vec3 SKY_SPECTRAL_RADIANCE_TO_LUMINANCE;
uniform sampler2D transmittance_texture;
uniform sampler3D scattering_texture;
uniform sampler2D irradiance_texture;
uniform sampler3D single_mie_scattering_texture;
uniform sampler3D higher_order_scattering_texture;
#include "bruneton/common"
#include "bruneton/runtime"

uniform vec3 sunDirection;
uniform float altitude;     // km. Passed separately: height is lost when subtracting two large numbers.
uniform float exposure, cloudCover, starlight, barren;
uniform sampler3D noiseBlock;
uniform sampler2D cloudPicture;
uniform float cloudScale; // full-size pixels in one cloud pixel
in vec3 vRay;
layout(location = 0) out vec4 outputColor;

const float CLOUD_BASE = 3.2, CLOUD_TOP = 5.4, CLOUD_HEIGHT = 4.0; // km

float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
// Adds detail only while a feature is larger than a pixel, so nothing shimmers
// far away and nothing goes blurry close up. 'width' is one pixel, in the units of p.
float fbm(vec3 p, float width) {
  float sum = 0.0, size = .5;
  for (int i = 0; i < 14; i++) {
    float keep = 1.0 - smoothstep(.25, .8, width);
    sum += size * (mix(.5, noise(p), keep) - .5);
    if (keep <= 0.0) break;
    p = p * 2.03 + vec3(17.1, 9.2, 5.7); width *= 2.03; size *= .52;
  }
  return sum + .5;
}
// Turns the planet so the viewer stands over a warm coast instead of the pole.
const mat3 PLACE = mat3(-0.884935, 0.170460, -0.433398, -0.282919, 0.542436, 0.791025, 0.369929, 0.822622, -0.431794);
// The noise block at 'g', in kilometres from the point under the viewer, blurred to one pixel.
vec2 block(vec2 g, float often, float slice, float px) { return textureLod(noiseBlock, vec3(g * often, slice), log2(max(px * often * 64.0, 1.0))).rg; }
// How far inside a cloud this spot is, seen from above. Below zero is clear sky.
float puffBody(vec2 g, float system, float px) {
  float cell = block(g, .062, .31, px).r * .62 + block(mat2(.8, .6, -.6, .8) * g, .171, .67, px).r * .38;
  float area = block(g, .0087, .13, px).r;
  return cell + (area - .45) * .55 + system - (.86 - cloudCover * .52);
}
float weather(vec3 n) { // clear regions and cloudy ones, hundreds of kilometres across
  n = PLACE * n;
  return clamp((noise(n * 21.0 + 5.0) - .5) * .22 + (noise(n * 7.0) - .5) * .12, -.1, .12);
}
float cloudsAt(vec3 n, float width) {
  vec2 ground = n.xz * ATMOSPHERE.bottom_radius;
  float px = width * ATMOSPHERE.bottom_radius, local = 1.0 - smoothstep(.2, 1.4, px);
  float close = local > 0.0 && n.y > .9 ? smoothstep(.0, .13, puffBody(ground, weather(n), px)) : 0.0;
  if (n.y <= .9) local = 0.0; else local *= smoothstep(.9, .97, n.y) * (1.0 - smoothstep(24.0, 60.0, altitude));
  if (local >= 1.0) return close;
  n = PLACE * n;
  vec3 q = n * 9.0; q.y *= 1.7;
  vec3 swirl = vec3(noise(q * .8 + 3.0), noise(q * .8 + 11.0), noise(q * .8 + 23.0)) - .5;
  float d = fbm(q + swirl * 1.8, width * 9.0) + (noise(n * 3.1 + 7.0) - .5) * .28;
  d += ((fbm(n * 520.0 + swirl * 9.0, width * 520.0) - .5) * .62 + .05) * (1.0 - smoothstep(4e-4, 2e-3, width)); // individual clouds, close up
  return mix(smoothstep(.66 - cloudCover * .3, .88 - cloudCover * .26, d), close, local);
}
// Nearest hit on a sphere 'above' km over the ground. Written so it stays exact near the surface.
float hit(float b, float above, bool inside) {
  float c = (altitude - above) * (2.0 * ATMOSPHERE.bottom_radius + altitude + above);
  float d = b * b - c;
  if (d < 0.0) return -1.0;
  float s = sqrt(d);
  return inside ? (b < 0.0 ? -b + s : -c / (b + s)) : c / (-b + s);
}
vec3 lit(vec3 point, vec3 normal, out float day) {
  vec3 sky, sun = GetSunAndSkyIrradiance(point, normal, sunDirection, sky);
  day = clamp(dot(sun, vec3(.3)), 0.0, 1.0);
  return sun + sky;
}
// Land from low down: woods, fields with hedges, and hills that catch the light.
// 'g' is in kilometres, 'px' is one pixel there. 'slope' leans the ground.
vec3 countryside(vec3 base, vec2 g, float px, vec2 sunward, inout vec2 slope) {
  vec2 e = vec2(max(.05, px), 0.0);
  float here = block(g, .11, .2, px).r;
  slope += vec2(block(g + e.xy, .11, .2, px).r - here, block(g + e.yx, .11, .2, px).r - here) / e.x * .36;
  // Rough open ground first.
  vec2 rough = block(g, 3.1, .5, px);
  vec3 open = base * (.62 + .5 * rough.r + .35 * block(g, .7, .8, px).r);
  // Fields: the nearest of nine scattered middles, measured square rather than round.
  float turn = floor(block(g, .021, .9, .5).r * 7.0), c = cos(turn), s = sin(turn);
  vec2 q = mat2(c, s, -s, c) * g / .42, cell = floor(q); float first = 9.0, second = 9.0; vec2 which = cell;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 at = cell + vec2(x, y); vec3 k = vec3(at, turn);
    vec2 d = abs(at + .2 + .6 * vec2(hash(k), hash(k + 7.0)) - q); float far = max(d.x, d.y * 1.35);
    if (far < first) { second = first; first = far; which = at; } else second = min(second, far);
  }
  float crop = hash(vec3(which, turn + 3.0)), fieldPx = px / .42;
  vec3 field = crop < .34 ? vec3(.062, .098, .026) : crop < .58 ? vec3(.105, .135, .04) : crop < .78 ? vec3(.2, .175, .075) : crop < .92 ? vec3(.12, .088, .052) : vec3(.045, .075, .028);
  float rows = sin((crop > .5 ? q.x : q.y) * 95.0) * .1 * (1.0 - smoothstep(.006, .02, fieldPx));
  field *= .9 + rows + .25 * (rough.g - .4);
  field = mix(field, vec3(.03, .045, .016), (1.0 - smoothstep(.022, .022 + max(fieldPx, .012), second - first)) * (1.0 - smoothstep(.05, .3, fieldPx)));
  field = mix(field, vec3(.1, .115, .042), smoothstep(.3, 1.2, fieldPx));
  float farmed = smoothstep(.4, .47, block(g, .043, .42, px).r + .06 * rough.r) * (1.0 - smoothstep(.12, .3, length(slope)));
  vec3 color = mix(open, field, farmed * .92);
  // Woods, with the shade they throw on the ground beside them.
  #define WOODS(at) (block(at, .23, .55, px).r * .62 + block(at, 1.3, .35, px).r * .38)
  float wood = WOODS(g), edge = .47 + farmed * .07;
  color *= 1.0 - .55 * smoothstep(edge, edge + .02, WOODS(g + sunward * .03)) * (1.0 - smoothstep(.03, .12, px));
  float tree = block(g, 9.0, .7, px).g;
  return mix(color, vec3(.022, .042, .013) * (.35 + 1.75 * tree), smoothstep(edge, edge + .012 + px * .2, wood));
}
// Steps along the ray through the cloud layer. Color without air in front, and how much is covered.
vec4 puffs(vec3 ray, float b, float pixel, out float distance) {
  distance = 0.0;
  bool under = altitude < CLOUD_BASE, over = altitude > CLOUD_TOP;
  float from = under ? hit(b, CLOUD_BASE, true) : over ? (ray.y < 0.0 ? hit(b, CLOUD_TOP, false) : -1.0) : 0.0;
  if (from < 0.0 || (under && ray.y < 0.0 && hit(b, 0.0, false) > 0.0)) return vec4(0.0);
  float floorAt = !under && ray.y < 0.0 ? hit(b, CLOUD_BASE, false) : -1.0;
  float to = floorAt > 0.0 ? floorAt : hit(b, CLOUD_TOP, true);
  float reach = min(to - from, 42.0 + from * .3);
  float bend = (1.0 - ray.y * ray.y) / (2.0 * ATMOSPHERE.bottom_radius);
  vec3 middle = normalize(vec3(ray.x * (from + min(reach, 20.0) * .4), ATMOSPHERE.bottom_radius, ray.z * (from + min(reach, 20.0) * .4)));
  float system = weather(middle);
  vec3 sky, sun = GetSunAndSkyIrradiance(middle * (ATMOSPHERE.bottom_radius + CLOUD_TOP), sunDirection, sunDirection, sky);
  float toward = max(dot(ray, sunDirection), 0.0), silver = .8 + 1.5 * pow(toward, 10.0);
  float clear = 1.0, weight = 0.0, jitter;
  ivec2 odd = ivec2(gl_FragCoord.xy) & 1; // four starting points in every 2 by 2 block, evened out when the picture is read
  jitter = .125 + .25 * float((odd.x ^ odd.y) * 2 + odd.y);
  vec3 color = vec3(0.0);
  float need = system - (.86 - cloudCover * .52), t = from + jitter * (.1 + from * .008);
  for (int i = 0; i < 60 && t < from + reach; i++) {
    float h = altitude + t * ray.y + t * t * bend, f = (h - CLOUD_BASE) / (CLOUD_TOP - CLOUD_BASE);
    vec2 g = ray.xz * t; float px = pixel * t;
    // A cheap look first: the broad shape alone says whether any cloud can be near.
    float broad = block(g, .062, .31, px).r * .62 + (block(g, .0087, .13, px).r - .45) * .55 + need, gap = broad + .33;
    if (gap < 0.0) { t += max(.12 + t * .01, -gap * 2.2); continue; }
    vec2 lean = textureLod(noiseBlock, vec3(g.x, h * 1.6, g.y) * .19, log2(max(px * 12.0, 1.0))).rg - .43; // bulges and overhangs
    float body = puffBody(g + lean * 2.4, system, px);
    // Long strides through clear sky, short ones inside a cloud.
    float thick = .1 + t * .0085; if (body < 0.0) thick = max(thick, -body * 1.7);
    t += thick;
    if (body <= 0.0 || f <= 0.0 || f >= 1.0) continue;
    // Flat below, heaped above: the deeper inside the cloud, the taller it stands.
    vec3 p = vec3(g.x, h, g.y);
    float bumps = textureLod(noiseBlock, p * .33, log2(max(px * 21.0, 1.0))).g * .6 + textureLod(noiseBlock, p.zxy * 1.13, log2(max(px * 72.0, 1.0))).g * .4;
    float heap = 1.0 - exp(-body * 5.5), inside = heap * 1.12 - f * f * .95 - (1.0 - bumps) * (.5 + .45 * f) + .12;
    float density = clamp(inside * 3.0, 0.0, 1.0) * smoothstep(0.0, .05, f);
    if (density <= .004) continue;
    // Shade: how much cloud stands between here and the sun.
    vec3 s = p + sunDirection * .42; float sf = (s.y - CLOUD_BASE) / (CLOUD_TOP - CLOUD_BASE);
    float shade = clamp((1.0 - exp(-max(broad + (block(s.xz, .062, .31, px).r - block(g, .062, .31, px).r) * .62 + .19, 0.0) * 5.5) - sf * sf * .95 - .12) * 2.2, 0.0, 1.0) * step(sf, 1.0);
    float sunlit = exp(-shade * 2.4 - max(inside, 0.0) * 1.5) * (.55 + .7 * bumps) + .07;
    vec3 light = (sun * sunlit * silver * .84 + sky * (.4 + .6 * f)) / PI;
    float stay = exp(-density * thick * 5.0), add = clear * (1.0 - stay);
    color += add * light; distance += add * t; weight += add; clear *= stay;
    if (clear < .02) { clear = 0.0; break; }
  }
  if (weight < .002) return vec4(0.0);
  distance /= weight;
  // Thin out where the marching ran out of reach, so nothing ends in a line.
  return vec4(color / weight, 1.0 - clear);
}
vec3 surface(vec3 n, float width, out float gloss, out float land, out vec2 slope) {
  slope = vec2(0.0);
  float h = fbm(n * 2.6 + 4.7, width * 2.6) + (noise(n * 1.3 + 9.0) - .5) * .34;
  float coast = mix(.545, -1.0, barren);
  vec2 g = (transpose(PLACE) * n).xz * ATMOSPHERE.bottom_radius; float px = width * ATMOSPHERE.bottom_radius;
  float low = (1.0 - smoothstep(.02, .3, px)) * (1.0 - smoothstep(14.0, 60.0, altitude));
  if (low > 0.0) h += low * ((block(g, .19, .6, px).r - .45) * .0013 + (block(g, 1.3, .1, px).r - .45) * .0003);
  land = smoothstep(coast - .00003 - width, coast + .00003 + width, h);
  float rough = fbm(n * 41.0, width * 41.0), latitude = abs(n.y) + (rough - .5) * .22;
  vec3 sea = mix(vec3(.005, .02, .042), vec3(.012, .07, .08), smoothstep(coast - .05, coast, h) * .6);
  sea = mix(sea, vec3(.05, .19, .17), low * (.12 * smoothstep(coast - .006, coast, h) + .88 * smoothstep(coast - .0009, coast, h)));
  vec3 green = mix(vec3(.03, .062, .02), vec3(.085, .105, .035), rough), sand = mix(vec3(.3, .2, .105), vec3(.2, .125, .065), rough);
  vec3 ground = mix(green, sand, smoothstep(.42, .16, latitude) * smoothstep(.36, .62, noise(n * 5.3 + 2.0) + (rough - .5) * .5));
  ground = mix(ground, vec3(.13, .115, .1), smoothstep(.62, .74, h + (rough - .5) * .1));
  if (low > 0.0 && land > 0.0) {
    if (barren < .5) {
      ground = mix(ground, countryside(ground, g, px, sunDirection.xz / max(sunDirection.y, .12), slope), low);
      ground = mix(vec3(.3, .25, .16), ground, smoothstep(coast + .00005, coast + .00025, h + (block(g, 2.3, .3, px).r - .4) * .0003)); // beach
    } else {
      vec2 e = vec2(max(.03, px), 0.0);
      for (int k = 0; k < 3; k++) { float often = k == 0 ? .16 : k == 1 ? .9 : 4.3, here = block(g, often, .4, px).r;
        slope += vec2(block(g + e.xy, often, .4, px).r - here, block(g + e.yx, often, .4, px).r - here) / e.x * (k == 0 ? .5 : k == 1 ? .11 : .02); }
    }
    slope *= low;
  }
  vec3 rust = mix(vec3(.33, .14, .06), vec3(.12, .06, .04), smoothstep(.35, .7, h + (rough - .5) * .4));
  ground = mix(ground, rust * (low > 0.0 ? mix(1.0, .7 + .7 * block(g, 1.9, .8, px).r, low) : 1.0), barren);
  vec3 color = mix(sea, ground, land);
  float ice = smoothstep(.83, .87, latitude + barren * -.06);
  gloss = (1.0 - land) * (1.0 - ice);
  land *= 1.0 - ice;
  return mix(color, vec3(.72, .76, .8), ice);
}
float stars(vec3 d, float pixel) {
  float total = 0.0, spread = max(pixel, 4e-4) * .85;
  for (int k = 0; k < 3; k++) {
    float grid = k == 0 ? 60.0 : k == 1 ? 130.0 : 210.0; vec3 cell = floor(d * grid);
    float seed = hash(cell + float(k) * 71.0);
    vec3 at = normalize((cell + .3 + .4 * vec3(hash(cell + 5.0), hash(cell + 9.0), hash(cell + 13.0))) / grid), off = d - at;
    total += step(.985, seed) * (.04 + 1.5 * pow(hash(cell + 2.0), 7.0)) * exp(-dot(off, off) / (spread * spread)) * (k == 0 ? 1.5 : .8);
  }
  return total;
}
// Filmic curve fit by Krzysztof Narkowicz, then sRGB.
vec3 display(vec3 x) {
  x = clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0.0, 1.0);
  return mix(x * 12.92, 1.055 * pow(x, vec3(1.0 / 2.4)) - .055, step(.0031308, x));
}

#ifdef CLOUD_PICTURE
// The slow part, drawn smaller: clouds with the air in front of them, times how much they cover.
void main() {
  vec3 ray = normalize(vRay), eye = vec3(0.0, ATMOSPHERE.bottom_radius + altitude, 0.0);
  float distance; vec4 cloud = puffs(ray, eye.y * ray.y, length(fwidth(ray)) * .7, distance);
  cloud.a *= (1.0 - smoothstep(24.0, 60.0, altitude)) * (1.0 - smoothstep(34.0, 70.0, distance - altitude));
  outputColor = vec4(0.0);
  if (cloud.a < .002) return;
  vec3 through, point = eye + ray * distance; point *= max(1.0, (ATMOSPHERE.bottom_radius + .01) / length(point));
  vec3 air = GetSkyRadianceToPoint(eye, point, 0.0, sunDirection, through);
  outputColor = vec4(cloud.rgb * through + air, 1.0) * cloud.a;
}
#else
void main() {
  vec3 ray = normalize(vRay), eye = vec3(0.0, ATMOSPHERE.bottom_radius + altitude, 0.0);
  float pixel = length(fwidth(ray)) * .7, b = eye.y * ray.y;
  float toGround = ray.y < 0.0 ? hit(b, 0.0, false) : -1.0;
  vec3 through, color;

  if (toGround > 0.0) {
    vec3 point = eye + ray * toGround, n = normalize(point);
    // Pixel size on the ground, stretched where the view skims along it.
    float width = pixel * toGround / ATMOSPHERE.bottom_radius / sqrt(max(-dot(ray, n), .02));
    float gloss, land, day;
    vec2 slope; vec3 albedo = surface(PLACE * n, width, gloss, land, slope);
    vec3 light = lit(n * ATMOSPHERE.bottom_radius, normalize(n - vec3(slope.x, 0.0, slope.y)), day);
    float shade = 1.0;
    if (cloudCover > 0.0 && altitude > .5) shade = 1.0 - .6 * cloudsAt(normalize(n * ATMOSPHERE.bottom_radius + sunDirection * CLOUD_HEIGHT / max(dot(n, sunDirection), .12)), width);
    color = albedo * light * shade / PI;
    // Water mirrors the sky above it, and the sun where a wave happens to face it.
    if (gloss > 0.0) {
      vec2 g = point.xz; float px = width * ATMOSPHERE.bottom_radius, calm = smoothstep(.004, .2, px);
      vec2 chop = altitude < 60.0 ? (vec2(block(g, 5.3, .2, px).r, block(g, 5.3, .7, px).r) - .43) * .5 + (vec2(block(g, 1.1, .4, px).r, block(g, 1.1, .9, px).r) - .43) * .4 : vec2(0.0);
      vec3 wave = normalize(n + vec3(chop.x, 0.0, chop.y) * .22 * (1.0 - calm * .6)), bounce = reflect(ray, wave);
      bounce = normalize(bounce + n * (max(0.0, .06 - dot(bounce, n)) + .1)); // rough water looks a little higher
      float edge = .02 + .98 * pow(1.0 - clamp(dot(-ray, wave) + .13, 0.0, 1.0), 5.0);
      vec3 unused, above = GetSkyRadiance(n * ATMOSPHERE.bottom_radius, bounce, 0.0, sunDirection, unused);
      float facing = max(dot(wave, normalize(sunDirection - ray)), 0.0);
      color = mix(color, color * (1.0 - edge) + (above * edge * .8 + light * shade * (pow(facing, 900.0) * 1.1 + pow(facing, 140.0) * .05)), gloss);
    }
    // Settlements, seen only where the sun is down.
    float town = smoothstep(.6, .8, fbm(n * 23.0 + 31.0, width * 23.0)) * smoothstep(.5, .9, noise(n * 700.0) * (1.0 - smoothstep(4e-4, 3e-3, width)) + .62 * smoothstep(4e-4, 3e-3, width));
    color += vec3(1.0, .56, .2) * town * land * (1.0 - barren) * .0022 * (1.0 - smoothstep(0.0, .02, day));
    vec3 air = GetSkyRadianceToPoint(eye, n * ATMOSPHERE.bottom_radius, 0.0, sunDirection, through);
    color = color * through + air;
  } else {
    color = GetSkyRadiance(eye, ray, 0.0, sunDirection, through);
    float toSun = acos(clamp(dot(ray, sunDirection), -1.0, 1.0)), size = ATMOSPHERE.sun_angular_radius;
    color += through * GetSolarRadiance() * (1.0 - smoothstep(size - pixel, size + pixel, toSun)) * .02;
    color += through * (vec3(1.0, .93, .82) * .05 * exp(-toSun * 48.0));
    color += through * stars(ray, pixel) * starlight / exposure;
  }

  // Clouds sit in front of the ground from above, and in front of the sky from below.
  float detail = 1.0 - smoothstep(24.0, 60.0, altitude); // depth close by, a flat layer from high up
  bool under = altitude < CLOUD_HEIGHT;
  float toCloud = under ? (toGround > 0.0 ? -1.0 : hit(b, CLOUD_HEIGHT, true)) : (ray.y < 0.0 ? hit(b, CLOUD_HEIGHT, false) : -1.0);
  if (cloudCover > 0.0 && toCloud > 0.0) {
    vec3 point = eye + ray * toCloud, n = normalize(point);
    float slant = abs(dot(ray, n)), width = pixel * toCloud / ATMOSPHERE.bottom_radius / sqrt(max(slant, .02));
    float amount = cloudsAt(n, width) * smoothstep(.0, .06, slant) * smoothstep(0.0, .9, abs(altitude - CLOUD_HEIGHT));
    amount *= 1.0 - detail * (1.0 - smoothstep(28.0, 52.0, toCloud - altitude));
    if (amount > .002) {
      float day, thick = cloudsAt(normalize(point + sunDirection * 9.0), width);
      vec3 light = lit(point, normalize(n + sunDirection * .35), day);
      vec3 cloud = light * (under ? .62 - .34 * amount : .84 - .3 * thick) / PI, cloudThrough;
      vec3 air = GetSkyRadianceToPoint(eye, point, 0.0, sunDirection, cloudThrough);
      color = mix(color, cloud * cloudThrough + air, amount * .94);
    }
  }
  if (cloudCover > 0.0 && detail > 0.0) {
    // Four reads between the small picture's pixels smooth it back up to full size.
    vec2 at = gl_FragCoord.xy / vec2(textureSize(cloudPicture, 0)) / cloudScale, off = .5 / vec2(textureSize(cloudPicture, 0));
    vec4 cloud = (texture(cloudPicture, at + off) + texture(cloudPicture, at - off) + texture(cloudPicture, at + vec2(off.x, -off.y)) + texture(cloudPicture, at + vec2(-off.x, off.y))) * .25;
    color = color * (1.0 - cloud.a) + cloud.rgb;
  }
  color = display(max(color, 0.0) * exposure);
  outputColor = vec4(color + (hash(vec3(gl_FragCoord.xy, 1.0)) - .5) / 255.0, 1.0); // dither hides banding in smooth sky
}
#endif`;

class PlanetMaterial extends AtmosphereMaterialBase {
  constructor() {
    super({glslVersion: GLSL3, vertexShader, correctAltitude: false,
      fragmentShader: resolveIncludes(fragmentShader, {core: {raySphereIntersection}, bruneton: {common, definitions, runtime}})});
    for (const [name, value] of Object.entries({altitude: 1, exposure: 10, cloudCover: .5, starlight: 0, barren: 0, noiseBlock: noiseBlock(), cloudPicture: null, cloudScale: 2})) this.uniforms[name] = {value};
    this.uniforms.inverseProjectionMatrix = {value: null}; this.uniforms.inverseViewMatrix = {value: null};
  }
  onBeforeRender(renderer, scene, camera) {
    this.uniforms.inverseProjectionMatrix.value = camera.projectionMatrixInverse;
    this.uniforms.inverseViewMatrix.value = camera.matrixWorld;
  }
}

// Adds a planet to your own renderer. The viewer always stands at the top of the
// planet (+Y is up), so moving means changing `altitude`, not the camera position.
export function createPlanet(renderer) {
  const material = new PlanetMaterial(), mesh = new Mesh(new PlaneGeometry(2, 2), material), u = material.uniforms;
  mesh.frustumCulled = false; mesh.renderOrder = -1;
  const picture = new WebGLRenderTarget(1, 1, {type: HalfFloatType, depthBuffer: false}), size = new Vector2();
  const clouds = new Mesh(mesh.geometry, new RawShaderMaterial({glslVersion: GLSL3, vertexShader, fragmentShader: material.fragmentShader, uniforms: u, defines: {...material.defines, CLOUD_PICTURE: 1}, depthTest: false, depthWrite: false}));
  clouds.frustumCulled = false; u.cloudPicture.value = picture.texture;
  // Runs just before the planet is drawn, at whatever size it is about to be drawn.
  mesh.onBeforeRender = (renderer, scene, camera) => {
    if (!u.cloudCover.value || u.altitude.value >= 60) return;
    const target = renderer.getRenderTarget(), scale = u.cloudScale.value;
    if (target) size.set(target.width, target.height); else renderer.getDrawingBufferSize(size);
    picture.setSize(Math.ceil(size.x / scale), Math.ceil(size.y / scale));
    material.onBeforeRender(renderer, scene, camera);
    renderer.setRenderTarget(picture); renderer.render(clouds, camera); renderer.setRenderTarget(target);
  };
  let tables = null, busy = Promise.resolve(), disposed = false, request = 0;
  return {
    mesh,
    // Height in metres, sun height in degrees above the horizon, sun compass direction in degrees.
    set({altitude, sunHeight, sunTurn = 0, clouds}) {
      if (altitude !== undefined) u.altitude.value = Math.max(altitude, 20) / 1000;
      if (clouds !== undefined) u.cloudCover.value = clouds;
      if (sunHeight !== undefined) {
        const e = sunHeight * Math.PI / 180, a = sunTurn * Math.PI / 180;
        u.sunDirection.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
        // Eyes adapt: open up as the viewer's own sky goes dark, but not in full view of the day side.
        const dusk = 1 - Math.min(1, Math.max(0, (sunHeight + 9) / 15)), high = Math.min(1, u.altitude.value / 900);
        u.exposure.value = (6.4 - 2 * Math.min(1, u.altitude.value / 60)) * Math.pow(26, dusk * (1 - high * .82));
        const airless = Math.min(1, Math.max(0, (u.altitude.value - 25) / 60)), night = Math.min(1, Math.max(0, (-sunHeight - 5) / 8));
        u.starlight.value = Math.max(airless * .8, night);
      }
    },
    // Computes the scattering tables on the graphics card. Resolves false if a newer
    // request replaced this one. Do not render the planet until the first one is done.
    // `bounces` is how often light may scatter, 1 to 4. Fewer start faster but skies are darker.
    prepare(kind = 'clear', bounces = 4) {
      if (!(kind in AIR)) return Promise.reject(new Error(`Unknown air: ${kind}`));
      const mine = ++request;
      return busy = busy.catch(() => {}).then(async () => {
        if (disposed || mine !== request) return false;
        const parameters = new AtmosphereParameters(AIR[kind]), next = new PrecomputedTexturesGenerator(renderer);
        const stages = next.precompute; // stops after one step, then one more per bounce
        next.precompute = function* (...args) { let left = 1 + bounces; for (const stage of stages.apply(this, args)) { yield stage; if (!--left) return; } };
        const t = await next.update(parameters);
        if (disposed || mine !== request) { next.dispose(); return false; }
        for (const key of ['transmittanceTexture', 'scatteringTexture', 'irradianceTexture', 'higherOrderScatteringTexture']) material[key] = t[key];
        Object.assign(u.ATMOSPHERE.value, parameters.toUniform().value);
        u.barren.value = kind === 'dusty' ? 1 : 0;
        tables?.dispose(); tables = next;
        return true;
      });
    },
    dispose() { if (disposed) return; disposed = true; tables?.dispose(); mesh.removeFromParent(); mesh.geometry.dispose(); u.noiseBlock.value.dispose(); picture.dispose(); clouds.material.dispose(); material.dispose(); },
  };
}

// Angle in degrees from level down to the visible horizon.
export const horizonDip = altitude => Math.acos(PLANET_RADIUS / (PLANET_RADIUS + altitude)) * 180 / Math.PI;
