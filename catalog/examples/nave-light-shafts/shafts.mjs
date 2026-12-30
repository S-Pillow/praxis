// NAVE: sunlight you can see in the air, colored by the glass it came through.
// Original Praxis code; needs only Three.js and the sibling shared-volume-pass folder.
//
// Painted light cones ignore what is in the way. Here every view line is walked through the dusty
// air, and at each step the light itself is asked two things: did anything block it, and which
// pane did it cross? So columns cut real gaps, open doors let light in, and the color in the air
// matches the color on the floor.
import * as T from 'three';
import {createVolumePass} from '../shared-volume-pass/volume.mjs';

const COMMON = /* glsl */ `
uniform sampler2D lightDepth, lightColor; uniform mat4 toLight; uniform vec3 sunDirection, sunColor, haze;
uniform float dust, forward, time, swirl;
`;
const MARCH = /* glsl */ `
uniform int steps; uniform float reach;
float speck(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float drift(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 o = vec2(0.0, 1.0);
  return mix(mix(mix(speck(i), speck(i + o.yxx), f.x), mix(speck(i + o.xyx), speck(i + o.yyx), f.x), f.y), mix(mix(speck(i + o.xxy), speck(i + o.yxy), f.x), mix(speck(i + o.xyy), speck(i + o.yyy), f.x), f.y), f.z); }
vec4 march(vec3 ray, float limit, float jitter) {
  float far = min(limit, reach), stride = far / float(steps), light = 1.0; vec3 sum = vec3(0.0);
  // Dust throws most light onward, so shafts are brightest when you face the sun.
  float c = dot(ray, sunDirection), k = 1.0 + forward * forward - 2.0 * forward * c, lobe = (1.0 - forward * forward) / (k * sqrt(k)) * .5 + .3;
  for (int i = 0; i < steps; i++) {
    vec3 p = eye + ray * (float(i) + jitter) * stride;
    float thick = dust;
    if (swirl > 0.0) thick *= 1.0 + swirl * (drift(p * .9 + vec3(time * .05, -time * .03, time * .02)) + .5 * drift(p * 2.3 - vec3(0.0, time * .06, 0.0)) - .75) * 1.6;
    vec4 q = toLight * vec4(p, 1.0); vec3 s = q.xyz / q.w * .5 + .5; vec3 lit = vec3(0.0);
    if (q.w > 0.0 && all(greaterThan(s, vec3(0.0))) && all(lessThan(s, vec3(1.0))) && textureLod(lightDepth, s.xy, 0.0).r >= s.z - .0006) lit = textureLod(lightColor, s.xy, 0.0).rgb;
    float pass = exp(-max(thick, 0.0) * stride);
    sum += light * (1.0 - pass) * (lit * sunColor * lobe + haze); light *= pass;
  }
  return vec4(sum, light);
}`;

// `spot` must be a SpotLight that casts shadows. Use a far one with a narrow angle and decay 0 for the sun.
// Any mesh with `userData.glass = true` tints the light instead of blocking it.
export function createShafts(renderer, scene, spot, {size = 2048, scale = .5, steps = 48, reach = 60, samples = 4} = {}) {
  const depth = new T.WebGLRenderTarget(size, size, {depthTexture: new T.DepthTexture(size, size, T.UnsignedIntType)}), tint = new T.WebGLRenderTarget(size, size, {type: T.HalfFloatType});
  const plain = new T.MeshBasicMaterial({side: T.DoubleSide}), value = v => ({value: v});
  const uniforms = {lightDepth: value(depth.depthTexture), lightColor: value(tint.texture), toLight: value(new T.Matrix4()), sunDirection: value(new T.Vector3()), sunColor: value(new T.Color()), haze: value(new T.Color(0x05060a)), dust: value(.03), forward: value(.55), time: value(0), swirl: value(0), steps: value(steps), reach: value(reach)};
  const pass = createVolumePass(renderer, {common: COMMON, march: MARCH, uniforms, scale, samples});
  spot.map = tint.texture; // Three.js then colors every surface the light reaches, through the same picture
  const camera = spot.shadow.camera, white = new T.Color(1, 1, 1);
  function look() {
    // The same view of the scene the light's own shadows use.
    spot.updateMatrixWorld(); spot.target.updateMatrixWorld(); scene.updateMatrixWorld(); spot.shadow.updateMatrices(spot);
    const glass = [], solid = [], background = scene.background, old = new T.Color(), alpha = renderer.getClearAlpha(); renderer.getClearColor(old);
    scene.traverseVisible(o => { if (o.isMesh) (o.userData.glass ? glass : solid).push(o); });
    scene.background = null; for (const o of glass) o.visible = false; const idle = solid.filter(o => !o.castShadow); for (const o of idle) o.visible = false;
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
    scene.overrideMaterial = plain; renderer.setRenderTarget(depth); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = null;
    for (const o of glass) o.visible = true; for (const o of solid) o.visible = false;
    const bright = glass.map(o => { const c = o.material.color.clone(); o.material.color.copy(white); return c; });
    renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(tint); renderer.clear(); renderer.render(scene, camera);
    glass.forEach((o, i) => o.material.color.copy(bright[i])); for (const o of solid) o.visible = true;
    renderer.setClearColor(old, alpha); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = auto; scene.background = background;
    uniforms.toLight.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    uniforms.sunDirection.value.setFromMatrixPosition(spot.matrixWorld).sub(new T.Vector3().setFromMatrixPosition(spot.target.matrixWorld)).normalize();
    uniforms.sunColor.value.copy(spot.color).multiplyScalar(spot.intensity);
  }
  return {
    get settled() { return pass.settled; },
    // dust: share of light caught per unit of length. swirl: 0 for even air, 1 for drifting clumps.
    set({dust, swirl, time, haze} = {}) { for (const [k, v] of Object.entries({dust, swirl, time})) if (v !== undefined) uniforms[k].value = v; if (haze) uniforms.haze.value.set(haze); },
    // Call after the light, the glass or anything that casts a shadow moves.
    updateLight: look,
    setSize: pass.setSize, render: (camera, changed) => pass.render(scene, camera, changed),
    dispose() { spot.map = null; pass.dispose(); for (const x of [depth.depthTexture, depth, tint, plain]) x.dispose(); },
  };
}
