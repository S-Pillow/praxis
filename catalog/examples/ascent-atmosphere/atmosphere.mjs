// ASCENT: a planet with a physically based atmosphere, from the ground to orbit.
// Original Praxis code. The scattering tables and the functions that read them come
// from the bundled library (Takram, MIT; Eric Bruneton and INRIA, BSD-3-Clause).
//
// There is no geometry and no image. One full-screen pass follows each pixel's ray:
// ground, clouds, air, then stars. Air in front of anything is two numbers from the
// tables, how much light gets through and how much is added, so the same few lines
// give blue sky, red sunset, distance haze and the glowing edge seen from space.
import {GLSL3, Mesh, PlaneGeometry, Vector3} from 'three';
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
in vec3 vRay;
layout(location = 0) out vec4 outputColor;

const float CLOUD_HEIGHT = 7.0; // km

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
float cloudsAt(vec3 n, float width) {
  n = PLACE * n;
  vec3 q = n * 9.0; q.y *= 1.7;
  vec3 swirl = vec3(noise(q * .8 + 3.0), noise(q * .8 + 11.0), noise(q * .8 + 23.0)) - .5;
  float d = fbm(q + swirl * 1.8, width * 9.0) + (noise(n * 3.1 + 7.0) - .5) * .28;
  d += ((fbm(n * 520.0, width * 520.0) - .5) * .85 + .07) * (1.0 - smoothstep(4e-4, 2e-3, width)); // individual clouds, close up
  return smoothstep(.66 - cloudCover * .3, .88 - cloudCover * .26, d);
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
vec3 surface(vec3 n, float width, out float gloss, out float land, out vec3 slope) {
  slope = vec3(0.0);
  float h = fbm(n * 2.6 + 4.7, width * 2.6) + (noise(n * 1.3 + 9.0) - .5) * .34;
  float coast = mix(.545, -1.0, barren);
  land = smoothstep(coast - .0002 - width, coast + .0002 + width, h);
  float rough = fbm(n * 41.0, width * 41.0), latitude = abs(n.y) + (rough - .5) * .22;
  vec3 sea = mix(vec3(.006, .022, .045), vec3(.012, .075, .085), smoothstep(coast - .05, coast, h));
  vec3 green = mix(vec3(.03, .062, .02), vec3(.085, .105, .035), rough), sand = mix(vec3(.3, .2, .105), vec3(.2, .125, .065), rough);
  vec3 ground = mix(green, sand, smoothstep(.42, .16, latitude) * smoothstep(.36, .62, noise(n * 5.3 + 2.0) + (rough - .5) * .5));
  ground = mix(ground, vec3(.13, .115, .1), smoothstep(.62, .74, h + (rough - .5) * .1));
  // Close up: a patchwork of ground cover, and slopes that catch the light.
  float near = 1.0 - smoothstep(1e-4, 6e-4, width);
  if (near > 0.0) {
    ground *= mix(1.0, .55 + .9 * noise(n * 5200.0), near * .8);
    vec3 q = n * 2400.0; float w = width * 2400.0, here = fbm(q, w);
    slope = near * land * (vec3(fbm(q + vec3(.12, 0, 0), w), fbm(q + vec3(0, .12, 0), w), fbm(q + vec3(0, 0, .12), w)) - here) / .12;
  }
  vec3 rust = mix(vec3(.33, .14, .06), vec3(.12, .06, .04), smoothstep(.35, .7, h + (rough - .5) * .4));
  ground = mix(ground, rust, barren);
  vec3 color = mix(sea, ground, land);
  float ice = smoothstep(.83, .87, latitude + barren * -.06);
  gloss = (1.0 - land) * (1.0 - ice);
  land *= 1.0 - ice;
  return mix(color, vec3(.72, .76, .8), ice);
}
float stars(vec3 d) {
  float total = 0.0;
  for (int k = 0; k < 2; k++) {
    float grid = k == 0 ? 90.0 : 190.0; vec3 cell = floor(d * grid);
    float seed = hash(cell + float(k) * 71.0);
    vec3 at = normalize((cell + .3 + .4 * vec3(hash(cell + 5.0), hash(cell + 9.0), hash(cell + 13.0))) / grid);
    float spread = max(fwidth(d.x) + fwidth(d.y) + fwidth(d.z), 4e-4) * .62;
    total += step(.988, seed) * pow(hash(cell + 2.0), 5.0) * exp(-dot(d - at, d - at) / (spread * spread)) * 1.6;
  }
  return total;
}
// Filmic curve fit by Krzysztof Narkowicz, then sRGB.
vec3 display(vec3 x) {
  x = clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0.0, 1.0);
  return mix(x * 12.92, 1.055 * pow(x, vec3(1.0 / 2.4)) - .055, step(.0031308, x));
}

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
    vec3 slope, albedo = surface(PLACE * n, width, gloss, land, slope);
    vec3 light = lit(n * ATMOSPHERE.bottom_radius, normalize(n - transpose(PLACE) * slope * .55), day);
    float shade = 1.0;
    if (cloudCover > 0.0 && altitude > .5) shade = 1.0 - .6 * cloudsAt(normalize(n * ATMOSPHERE.bottom_radius + sunDirection * CLOUD_HEIGHT / max(dot(n, sunDirection), .12)), width);
    color = albedo * light * shade / PI;
    // Sunlight and sky on water.
    vec3 wave = normalize(n + (vec3(noise(n * 9e3), noise(n * 9e3 + 40.0), noise(n * 9e3 + 80.0)) - .5) * .05 * (1.0 - smoothstep(5e-5, 2e-4, width)));
    float edge = .02 + .98 * pow(1.0 - clamp(dot(-ray, wave), 0.0, 1.0), 5.0);
    float glint = pow(max(dot(wave, normalize(sunDirection - ray)), 0.0), 260.0);
    color += gloss * shade * light * (glint * 2.4 * (edge * 3.0 + .1) + min(edge, .5) * .16);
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
    color += through * stars(ray) * starlight / exposure;
  }

  // Clouds sit in front of the ground from above, and in front of the sky from below.
  bool under = altitude < CLOUD_HEIGHT;
  float toCloud = under ? (toGround > 0.0 ? -1.0 : hit(b, CLOUD_HEIGHT, true)) : (ray.y < 0.0 ? hit(b, CLOUD_HEIGHT, false) : -1.0);
  if (cloudCover > 0.0 && toCloud > 0.0) {
    vec3 point = eye + ray * toCloud, n = normalize(point);
    float slant = abs(dot(ray, n)), width = pixel * toCloud / ATMOSPHERE.bottom_radius / sqrt(max(slant, .02));
    float amount = cloudsAt(n, width) * smoothstep(.0, .06, slant) * smoothstep(0.0, .9, abs(altitude - CLOUD_HEIGHT));
    if (amount > .002) {
      float day, thick = cloudsAt(normalize(point + sunDirection * 9.0), width);
      vec3 light = lit(point, normalize(n + sunDirection * .35), day);
      vec3 cloud = light * (under ? .62 - .34 * amount : .84 - .3 * thick) / PI, cloudThrough;
      vec3 air = GetSkyRadianceToPoint(eye, point, 0.0, sunDirection, cloudThrough);
      color = mix(color, cloud * cloudThrough + air, amount * .94);
    }
  }
  color = display(max(color, 0.0) * exposure);
  outputColor = vec4(color + (hash(vec3(gl_FragCoord.xy, 1.0)) - .5) / 255.0, 1.0); // dither hides banding in smooth sky
}`;

class PlanetMaterial extends AtmosphereMaterialBase {
  constructor() {
    super({glslVersion: GLSL3, vertexShader, correctAltitude: false,
      fragmentShader: resolveIncludes(fragmentShader, {core: {raySphereIntersection}, bruneton: {common, definitions, runtime}})});
    for (const [name, value] of Object.entries({altitude: 1, exposure: 10, cloudCover: .5, starlight: 0, barren: 0})) this.uniforms[name] = {value};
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
        u.exposure.value = (10 - 5.6 * Math.min(1, u.altitude.value / 60)) * Math.pow(26, dusk * (1 - high * .82));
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
    dispose() { if (disposed) return; disposed = true; tables?.dispose(); mesh.removeFromParent(); mesh.geometry.dispose(); material.dispose(); },
  };
}

// Angle in degrees from level down to the visible horizon.
export const horizonDip = altitude => Math.acos(PLANET_RADIUS / (PLANET_RADIUS + altitude)) * 180 / Math.PI;
