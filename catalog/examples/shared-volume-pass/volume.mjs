// Draws fog, cloud, dust or any other see-through volume into an ordinary Three.js scene.
// Original Praxis code; needs only Three.js. Used by CUMULUS and NAVE.
//
//   1. The scene is drawn once into a picture that also keeps its depth.
//   2. Your `march` walks each view line through the volume at reduced size. It knows where the
//      first solid object is, so things stand inside the volume rather than behind it.
//   3. The small result is enlarged without leaking across the edges of solid objects.
//
// While the view changes, one rough walk is drawn. At rest, REFINE walks with different starting
// offsets are averaged, so a still picture is clean and a moving one stays affordable.
import * as T from 'three';

export const REFINE = 16;
const COVER = 'out vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const COMMON = /* glsl */ `
precision highp float; precision highp sampler3D;
in vec2 at;
uniform sampler2D depth; uniform mat4 unproject, toWorld; uniform vec3 eye;
vec3 place(vec2 uv, float d) { vec4 v = unproject * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return (toWorld * vec4(v.xyz / v.w, 1.0)).xyz; }
`;

// `common` holds your own uniforms and functions, shared by both snippets below.
// `march` must define:  vec4 march(vec3 ray, float limit, float jitter)   color so far, share of light left
//     `limit` is the distance to the first solid object, or 1e4 for open sky. `jitter` is 0 to 1.
// `surface` must define: vec3 surface(vec3 color, vec3 where, vec3 ray, bool open)   final color of what is behind
export function createVolumePass(renderer, {common = '', march, surface = 'vec3 surface(vec3 c, vec3 p, vec3 r, bool open) { return c; }', uniforms = {}, scale = .5, samples = 0}) {
  const picture = new T.WebGLRenderTarget(1, 1, {type: T.HalfFloatType, samples, depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType)});
  const small = () => new T.WebGLRenderTarget(1, 1, {type: T.HalfFloatType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter});
  let fresh = small(), kept = small(), spare = small(), count = 0, full = [1, 1];
  const fit = () => { for (const t of [fresh, kept, spare]) t.setSize(Math.max(1, Math.round(full[0] * scale)), Math.max(1, Math.round(full[1] * scale))); count = 0; };
  const shared = {...uniforms, depth: {value: picture.depthTexture}, unproject: {value: new T.Matrix4()}, toWorld: {value: new T.Matrix4()}, eye: {value: new T.Vector3()}};
  const pass = (fragmentShader, own, glslVersion = T.GLSL3) => new T.ShaderMaterial({glslVersion, vertexShader: COVER, fragmentShader, uniforms: {...shared, ...own}, depthTest: false, depthWrite: false});
  const walk = pass(/* glsl */ `${COMMON}${common}${march}
uniform float turn; out vec4 result;
void main() {
  float d = textureLod(depth, at, 0.0).r; vec3 far = place(at, min(d, .99999)) - eye;
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + turn * .61803399);
  result = march(normalize(far), d >= 1.0 ? 1e4 : length(far), jitter);
}`, {turn: {value: 0}});
  const blend = pass('precision highp float; in vec2 at; uniform sampler2D fresh, old; uniform float share; out vec4 result; void main() { result = mix(textureLod(old, at, 0.0), textureLod(fresh, at, 0.0), share); }', {fresh: {value: null}, old: {value: null}, share: {value: 1}});
  // No GLSL version here, so Three.js can add its own tone mapping and screen color steps.
  const join = pass(/* glsl */ `${COMMON}${common}${surface}
uniform sampler2D picture, volume; uniform float sharp;
void main() {
  float d = textureLod(depth, at, 0.0).r; vec3 p = place(at, min(d, .99999));
  vec2 size = vec2(textureSize(volume, 0)), spot = at * size; vec4 sum = vec4(0.0); float total = 0.0, here = length(p - eye);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 q = clamp(floor(spot) + vec2(x, y) + .5, vec2(.5), size - .5), gap = q - spot; float e = textureLod(depth, q / size, 0.0).r;
    float there = length(place(q / size, min(e, .99999)) - eye), w = exp(-dot(gap, gap) * sharp) * (1e-5 + exp(-abs(there - here) / (here * .05 + .01)));
    sum += texelFetch(volume, ivec2(q), 0) * w; total += w;
  }
  sum /= total;
  // Working out the surface can be slow. Where the volume hides everything behind it, there is nothing to work out.
  vec3 color = sum.a > .002 ? surface(textureLod(picture, at, 0.0).rgb, p, normalize(p - eye), d >= 1.0) : vec3(0.0);
  gl_FragColor = vec4(color * sum.a + sum.rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`, {picture: {value: picture.texture}, volume: {value: null}, sharp: {value: 1}}, null);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
  const draw = (material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(quad, flat); };
  return {
    get settled() { return count >= REFINE; },
    // Real pixels, not CSS pixels.
    setSize(width, height) { full = [width, height]; picture.setSize(width, height); fit(); },
    // The size of the volume picture against the screen. Lower it while things move if frames come too slowly.
    get scale() { return scale; }, set scale(value) { if (value !== scale) { scale = value; fit(); } },
    // Pass `changed` as true after anything moves or a value changes. Then keep calling with false until `settled`.
    render(scene, camera, changed) {
      if (changed || !count) {
        count = 0; camera.updateMatrixWorld(); shared.unproject.value.copy(camera.projectionMatrixInverse); shared.toWorld.value.copy(camera.matrixWorld); shared.eye.value.setFromMatrixPosition(camera.matrixWorld);
        renderer.setRenderTarget(picture); renderer.clear(); renderer.render(scene, camera);
      }
      if (count < REFINE) {
        walk.uniforms.turn.value = count; draw(walk, fresh);
        blend.uniforms.fresh.value = fresh.texture; blend.uniforms.old.value = kept.texture; blend.uniforms.share.value = 1 / (count + 1); draw(blend, spare); [kept, spare] = [spare, kept]; count++;
      }
      join.uniforms.volume.value = kept.texture; join.uniforms.sharp.value = count > 6 ? 2.2 : 1; draw(join, null);
    },
    dispose() { for (const x of [picture.depthTexture, picture, fresh, kept, spare, walk, blend, join, quad.geometry]) x.dispose(); },
  };
}
