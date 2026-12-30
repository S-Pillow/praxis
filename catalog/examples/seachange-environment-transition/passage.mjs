// SEACHANGE: turn one whole place into another, across the ground rather than across the screen.
// Original Praxis code; needs only Three.js.
//
// A crossfade or a wipe treats two places as two pictures. Here both places share one space, and
// a boundary travels through that space. Every surface asks where it stands: ahead of the boundary
// it belongs to the old place, behind it to the new one. Both are drawn into the same picture with
// the same depth, so a tree can be half old and half new, and hills hide the change behind them.
//
// Nothing is faked with extra pictures, so the camera can move freely while the change happens,
// and `progress` can run forward, stop, or go back at any point.
import * as T from 'three';

export const WAYS = ['spread', 'rise', 'sweep', 'scatter'];
const RULE = /* glsl */ `
uniform float passEdge, passSide, passReach; uniform int passWay; uniform vec3 passFrom, passGlow; varying vec3 vPass;
float passHash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float passNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 o = vec2(0.0, 1.0);
  return mix(mix(mix(passHash(i), passHash(i + o.yxx), f.x), mix(passHash(i + o.xyx), passHash(i + o.yyx), f.x), f.y), mix(mix(passHash(i + o.xxy), passHash(i + o.yxy), f.x), mix(passHash(i + o.xyy), passHash(i + o.yyy), f.x), f.y), f.z); }
// When the boundary reaches this point, as a share of the whole change, 0 to 1.
// Distances are squeezed so nearby ground and the far sky each get a fair part of the time.
float passWhen(vec3 p) {
  float v, far = length(p), rough = passNoise(p * (far > passReach * .8 ? 9.0 / far : .55));
  if (passWay == 0) v = log(1.0 + distance(p, passFrom) / 5.0) / log(1.0 + passReach * 1.25 / 5.0);
  else if (passWay == 1) v = log(1.0 + max(p.y + 4.0, 0.0) / 2.0) / log(1.0 + (passReach + 4.0) / 2.0);
  else if (passWay == 2) v = .5 + .5 * sign(p.x + p.z * .3) * log(1.0 + abs(p.x + p.z * .3) / 5.0) / log(1.0 + passReach * 1.05 / 5.0);
  else return clamp((passNoise(p * (far > passReach * .8 ? 14.0 / far : .32)) * .7 + rough * .3 - .1) / .8, 0.0, 1.0);
  return clamp(v * .94 + rough * .06, 0.0, 1.0);
}`;

export function createPassage({reach = 90, glow = 0xffffff} = {}) {
  const shared = {passEdge: {value: 0}, passWay: {value: 0}, passReach: {value: reach}, passFrom: {value: new T.Vector3()}, passGlow: {value: new T.Color(glow)}}, sides = new WeakMap();
  return {
    // Call once for each place, after its objects are in it. Works with built-in Three.js materials, including instanced ones.
    // Materials must not be shared between two places. Leave out anything with `userData.stay = true`.
    adopt(scene) {
      const side = {value: 1}; sides.set(scene, side);
      scene.traverse(o => {
        if (!o.material || o.userData.stay) return;
        for (const material of [o.material].flat()) {
          if (material.userData.passage) continue; material.userData.passage = true; const before = material.onBeforeCompile;
          material.onBeforeCompile = (shader, renderer) => {
            before.call(material, shader, renderer); Object.assign(shader.uniforms, shared, {passSide: side});
            shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vPass;\nvoid main() {').replace('#include <project_vertex>', `#include <project_vertex>
  { vec4 passAt = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    passAt = instanceMatrix * passAt;
  #endif
  vPass = (modelMatrix * passAt).xyz; }`);
            shader.fragmentShader = shader.fragmentShader.replace('void main() {', RULE + '\nvoid main() {\n  float passGap = passEdge - passWhen(vPass);\n  if (passGap * passSide < 0.0 || (passGap == 0.0 && passSide < 0.0)) discard;')
              .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.rgb += passGlow * (exp(-abs(passGap) * 170.0) * 1.3 + exp(-abs(passGap) * 34.0) * .3) * smoothstep(0.0, .03, passEdge) * smoothstep(1.01, .97, passEdge);');
          };
          const key = material.customProgramCacheKey.bind(material); material.customProgramCacheKey = () => key() + 'passage'; material.needsUpdate = true;
        }
      });
      return scene;
    },
    set({way, from, glow} = {}) { if (way) shared.passWay.value = WAYS.indexOf(way); if (from) shared.passFrom.value.copy(from); if (glow !== undefined) shared.passGlow.value.set(glow); },
    // progress 0 shows only the old place, 1 only the new one. At either end just one place is drawn.
    render(renderer, old, next, camera, progress) {
      const auto = renderer.autoClear; renderer.autoClear = false; renderer.clear();
      shared.passEdge.value = progress <= 0 ? -1 : progress >= 1 ? 2 : progress;
      if (progress < 1) { sides.get(old).value = -1; renderer.render(old, camera); }
      if (progress > 0) { sides.get(next).value = 1; renderer.render(next, camera); }
      renderer.autoClear = auto;
    },
  };
}
