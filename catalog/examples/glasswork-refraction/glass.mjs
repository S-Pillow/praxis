// GLASSWORK: solid glass that bends what is behind it and focuses light onto a table.
// Original Praxis code; needs only Three.js.
//
// Two separate effects make glass believable, and most fake glass has neither:
//   1. The scene behind is bent by the shape, not just blurred (Three.js does this).
//   2. Light passing through is moved. It leaves a shadow and gathers somewhere else as
//      bright lines and spots. That is what this file adds.
//
// How the light is traced: look at the glass from the light and record its front and back
// surfaces. Send a fine grid of rays through, bending each on the way in and again on the
// way out, and draw the grid where it lands. Where the grid is squeezed together, the same
// light covers less table, so it is brighter by exactly that ratio.
import * as T from 'three';

const profile = pairs => pairs.map(([x, y]) => new T.Vector2(x, y));
// Closed shapes about 2 units tall, standing on y = 0. Normals must point outward.
export const FORMS = {
  sphere: () => new T.SphereGeometry(1, 128, 80).translate(0, 1.001, 0),
  gem: () => { const g = new T.IcosahedronGeometry(1.12, 1).rotateZ(.32).translate(0, 1.12, 0); g.computeVertexNormals(); return g; }, // flat facets
  bottle: () => {
    const g = new T.LatheGeometry(profile([[0, .002], [.72, .002], [.8, .03], [.85, .1], [.86, .18], [.86, .7], [.86, 1.1], [.82, 1.3], [.66, 1.46], [.4, 1.55], [.27, 1.62], [.25, 1.78], [.27, 1.84], [.34, 1.88], [.34, 2.22], [.3, 2.28], [0, 2.28]]), 240);
    // Shallow ribs, each one a small lens.
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > .1 && y < 1.35) { const k = 1 + .028 * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 20); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
    g.computeVertexNormals(); return g;
  },
};

const REACH = 1.75, TABLE = 4.5; // half-widths: what the light looks at, and the patch of table that can glow

const surfaceShader = side => new T.ShaderMaterial({glslVersion: T.GLSL3, side,
  vertexShader: 'out vec3 at, facing; void main() { vec4 w = modelMatrix * vec4(position, 1.0); at = w.xyz; facing = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'in vec3 at, facing; layout(location = 0) out vec4 where; layout(location = 1) out vec4 way; void main() { where = vec4(at, 1.0); way = vec4(normalize(facing), 1.0); }'});

const rayShader = () => new T.ShaderMaterial({glslVersion: T.GLSL3, side: T.DoubleSide, transparent: true, depthTest: false, depthWrite: false,
  blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor,
  uniforms: {frontAt: {value: null}, frontWay: {value: null}, backAt: {value: null}, backWay: {value: null}, toLight: {value: new T.Matrix4()}, ray: {value: new T.Vector3()}, ior: {value: 1.5}, channel: {value: new T.Vector3(1, 1, 1)}, absorb: {value: new T.Vector3()}, table: {value: TABLE}, reach: {value: REACH}},
  vertexShader: /* glsl */ `
uniform sampler2D frontAt, frontWay, backAt, backWay;
uniform mat4 toLight; uniform vec3 ray; uniform float ior, table;
out float whole, travelled; out vec2 start;
void main() {
  vec2 at = position.xy; // 0 to 1 across the light's view
  vec4 a = textureLod(frontAt, at, 0.0), b = textureLod(backAt, at, 0.0);
  whole = step(.5, a.a) * step(.5, b.a); start = at; travelled = 0.0;
  gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
  if (whole < .5) return;
  vec3 inside = refract(ray, normalize(textureLod(frontWay, at, 0.0).xyz), 1.0 / ior);
  // Find where this ray meets the back surface: guess, look up, correct.
  vec3 leave = b.xyz; vec2 seen = at;
  for (int i = 0; i < 6; i++) {
    vec3 p = a.xyz + inside * max(dot(leave - a.xyz, inside), 0.0);
    seen = (toLight * vec4(p, 1.0)).xy * .5 + .5;
    vec4 found = textureLod(backAt, seen, 0.0);
    if (found.a < .5) break;
    leave = found.xyz;
  }
  vec3 p = a.xyz + inside * max(dot(leave - a.xyz, inside), 0.0);
  vec3 outward = textureLod(backWay, seen, 0.0).xyz;
  vec3 onward = length(outward) > .1 ? refract(inside, -normalize(outward), ior) : vec3(0.0);
  if (dot(onward, onward) < .5 || onward.y > -.02) { whole = 0.0; return; } // reflected back inside, or never lands
  travelled = distance(a.xyz, p);
  vec3 lands = p + onward * (max(p.y, 0.0) / -onward.y);
  gl_Position = vec4(lands.x / table, -lands.z / table, 0.0, 1.0);
}`,
  fragmentShader: /* glsl */ `
uniform vec3 channel, absorb; uniform float reach, table;
in float whole, travelled; in vec2 start; out vec4 light;
void main() {
  if (whole < .999) discard;
  vec2 x = dFdx(start), y = dFdy(start);
  float before = abs(x.x * y.y - x.y * y.x) * 4.0 * reach * reach; // light arriving, per table pixel
  float after = 4.0 * table * table / ${(1024 * 1024).toFixed(1)};
  light = vec4(channel * exp(-absorb * travelled) * min(before / after, 60.0) * .92, 1.0); // .92: a little is lost to reflection
}`});

// `light` is your directional light; `surface` the color of the table at y = 0.
// Draw into a linear picture and convert once, or the added light will look flat.
export function createGlass(renderer, {surface = 0xffffff, light, grid = 512} = {}) {
  const material = new T.MeshPhysicalMaterial({transmission: 1, roughness: 0, thickness: 1.7, ior: 1.5, attenuationDistance: 2.4});
  const glass = new T.Mesh(FORMS.sphere(), material); glass.castShadow = true; glass.receiveShadow = false;
  const options = {count: 2, type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter};
  const front = new T.WebGLRenderTarget(grid, grid, options), back = new T.WebGLRenderTarget(grid, grid, options);
  const pool = new T.WebGLRenderTarget(1024, 1024, {type: T.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter});
  const frontLook = surfaceShader(T.FrontSide), backLook = surfaceShader(T.BackSide), eye = new T.OrthographicCamera(-REACH, REACH, REACH, -REACH, .1, 12);
  const rays = new T.Mesh(new T.PlaneGeometry(1, 1, grid - 1, grid - 1).translate(.5, .5, 0), rayShader()); rays.frustumCulled = false;
  const glow = new T.Mesh(new T.PlaneGeometry(TABLE * 2, TABLE * 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {pool: {value: pool.texture}, strength: {value: new T.Color()}, soft: {value: 0}},
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform sampler2D pool; uniform vec3 strength; uniform float soft; varying vec2 at;
void main() {
  vec3 sum = vec3(0.0); float level = .6 + soft * 4.4, step_ = exp2(level) / 1024.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) sum += textureLod(pool, at + vec2(x, y) * step_ * .7, level).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0) / 16.0;
  gl_FragColor = vec4(sum * strength, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`}));
  glow.position.y = .004; glow.renderOrder = 1;
  const object = new T.Group(); object.add(glass, glow);
  const base = new T.Color(surface), tint = new T.Color(1, 1, 1), stage = new T.Scene(), flat = new T.Camera();
  let form = 'sphere', rainbow = 0, disposed = false;

  return {
    object, glass, material, pool,
    // form, color, bend (refractive index), frost 0 to 1, rainbow 0 to 1
    set(o) {
      if (o.form && o.form !== form) { if (!Object.hasOwn(FORMS, o.form)) throw new Error(`Unknown form: ${o.form}`); form = o.form; glass.geometry.dispose(); glass.geometry = FORMS[form](); }
      if (o.bend !== undefined) material.ior = Math.min(2.333, Math.max(1, o.bend));
      if (o.frost !== undefined) { material.roughness = o.frost * .6; glow.material.uniforms.soft.value = o.frost; }
      if (o.rainbow !== undefined) { rainbow = o.rainbow; material.dispersion = rainbow * 6; }
      if (o.color) { tint.set(o.color); material.attenuationColor.copy(tint); }
    },
    // Retrace the light. Call after `set`, or after moving the glass or the light.
    update() {
      if (disposed) return;
      glass.updateWorldMatrix(true, false);
      const target = renderer.getRenderTarget(), auto = renderer.autoClear, alpha = renderer.getClearAlpha(), clear = renderer.getClearColor(new T.Color()), parent = glass.parent, own = glass.material, u = rays.material.uniforms;
      renderer.autoClear = true; renderer.setClearColor(0, 0);
      u.ray.value.copy(light.position).negate().normalize();
      eye.position.copy(light.position).normalize().multiplyScalar(6).add(new T.Vector3(0, 1.1, 0)); eye.lookAt(0, 1.1, 0); eye.updateMatrixWorld();
      u.toLight.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
      stage.add(glass);
      glass.material = frontLook; renderer.setRenderTarget(front); renderer.render(stage, eye);
      glass.material = backLook; renderer.setRenderTarget(back); renderer.render(stage, eye);
      glass.material = own; parent.add(glass);
      [u.frontAt.value, u.frontWay.value] = front.textures; [u.backAt.value, u.backWay.value] = back.textures;
      u.absorb.value.set(...['r', 'g', 'b'].map(c => -Math.log(Math.max(tint[c], .001)) / material.attenuationDistance));
      stage.add(rays); renderer.setRenderTarget(pool); renderer.clear(); renderer.autoClear = false;
      const spread = (material.ior - 1) * .025 * material.dispersion; // same spread Three.js uses for the view through the glass
      for (const [k, x, y, z] of spread ? [[-1, 1, 0, 0], [0, 0, 1, 0], [1, 0, 0, 1]] : [[0, 1, 1, 1]]) { u.ior.value = material.ior + spread * k; u.channel.value.set(x, y, z); rays.material.uniformsNeedUpdate = true; renderer.render(stage, flat); }
      stage.remove(rays); renderer.setRenderTarget(target); renderer.autoClear = auto; renderer.setClearColor(clear, alpha);
      glow.material.uniforms.strength.value.copy(base).multiply(light.color).multiplyScalar(light.intensity / Math.PI);
    },
    dispose() {
      if (disposed) return; disposed = true; object.removeFromParent();
      for (const t of [front, back, pool]) t.dispose();
      for (const m of [glass, rays, glow]) { m.geometry.dispose(); m.material.dispose(); }
      frontLook.dispose(); backLook.dispose();
    },
  };
}
