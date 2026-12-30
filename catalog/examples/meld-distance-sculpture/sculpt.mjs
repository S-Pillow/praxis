// MELD: solid shapes that flow into each other, drawn without a single triangle of their own.
// Original Praxis code; needs only Three.js.
//
// Each shape is a rule that answers one question: how far is this point from my surface? With
// that, joining two shapes is taking the smaller answer, carving is flipping the sign of one, and
// a soft seam is blending the two answers where they are close. The picture is found by stepping
// along each view line by exactly the distance the rule reports, so no step can pass through.
// The same rule gives soft shadows, dark creases and light through thin wax.
//
// The rule exists twice, in GLSL for drawing and in JavaScript for picking. Keep the two in step.
import * as T from 'three';

export const KINDS = ['ball', 'ring', 'block', 'rod'], MOST = 8;
export const LOOKS = {
  porcelain: {color: 0xf1efe8, gloss: 1, metal: 0, soft: .15},
  wax: {color: 0xd9682f, gloss: .35, metal: 0, soft: 1},
  bronze: {color: 0xa8733c, gloss: .8, metal: 1, soft: 0},
};
const LOW = new T.Vector3(-2.7, -.02, -2.7), HIGH = new T.Vector3(2.7, 4.6, 2.7), local = new T.Vector3(), back = new T.Quaternion();

// Distance from a point to one shape. `size` is the radius, or half the longest side.
export function shapeAt(piece, p) {
  local.copy(p).sub(piece.at).applyQuaternion(back.copy(piece.turn).invert()); const s = piece.size, {x, y, z} = local;
  if (piece.kind === 'ball') return Math.hypot(x, y, z) - s;
  if (piece.kind === 'ring') return Math.hypot(Math.hypot(x, y) - s, z) - s * .34;
  if (piece.kind === 'rod') return Math.hypot(x, y - Math.max(-s, Math.min(s, y)), z) - s * .3;
  const r = s * .16, a = Math.abs(x) - s + r, b = Math.abs(y) - s * .8 + r, c = Math.abs(z) - s * .7 + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r;
}
export const softJoin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0); return Math.min(a, b) - h * h / Math.max(k, 1e-5) * .25; };
export function fieldAt(pieces, softness, p) {
  let d = 1e3; for (const piece of pieces) if (!piece.carve) d = softJoin(d, shapeAt(piece, p), softness);
  for (const piece of pieces) if (piece.carve) d = -softJoin(-d, shapeAt(piece, p), softness * .5);
  return d;
}

const FIELD = /* glsl */ `
#define MOST ${MOST}
uniform int many; uniform vec4 at[MOST], turn[MOST], form[MOST]; uniform float softness; // form: kind, size, carve
float shape(int i, vec3 p) {
  p -= at[i].xyz; vec4 q = turn[i]; p += 2.0 * cross(-q.xyz, cross(-q.xyz, p) + q.w * p);
  float s = form[i].y; int kind = int(form[i].x);
  if (kind == 0) return length(p) - s;
  if (kind == 1) return length(vec2(length(p.xy) - s, p.z)) - s * .34;
  if (kind == 3) { p.y -= clamp(p.y, -s, s); return length(p) - s * .3; }
  float r = s * .16; vec3 b = abs(p) - s * vec3(1.0, .8, .7) + r;
  return length(max(b, 0.0)) + min(max(b.x, max(b.y, b.z)), 0.0) - r;
}
float softJoin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0); return min(a, b) - h * h / max(k, 1e-5) * .25; }
float field(vec3 p) {
  float d = 1e3;
  for (int i = 0; i < many; i++) if (form[i].z < .5) d = softJoin(d, shape(i, p), softness);
  for (int i = 0; i < many; i++) if (form[i].z > .5) d = -softJoin(-d, shape(i, p), softness * .5);
  return d;
}
// 1 in full light, 0 in full shade, with an edge that softens as the shadow gets longer.
float shade(vec3 p, vec3 toLight) {
  float open = 1.0, t = .02;
  for (int i = 0; i < 64; i++) { float d = field(p + toLight * t); open = min(open, .5 + .5 * d / (.09 * t)); if (open < 0.0 || t > 7.0) break; t += clamp(d, .02, .3); }
  open = max(open, 0.0); return open * open * (3.0 - 2.0 * open);
}
// How open a point is to the sky. Creases read darker because surfaces crowd them.
float openness(vec3 p, vec3 n) { float sum = 0.0, w = 1.0; for (int i = 1; i <= 5; i++) { float h = float(i) * .11; sum += (h - field(p + n * h)) * w; w *= .72; } return mix(.2, 1.0, clamp(1.0 - sum * 1.1, 0.0, 1.0)); }
`;
const SOLID = /* glsl */ `
${FIELD}
in vec3 where; uniform vec3 low, high, toLight, color; uniform mat4 seen; uniform float gloss, metal, soft, pixel;
// An invented studio for the surface to reflect: a tall window, a strip light and a pale floor.
vec3 studio(vec3 d) {
  vec3 c = mix(vec3(.5, .52, .5), vec3(.86, .9, .9), smoothstep(-.2, .9, d.y));
  vec2 w = vec2(atan(d.x, d.z), d.y); vec2 a = smoothstep(vec2(.42, .5), vec2(.36, .44), abs(w - vec2(-1.1, .42)));
  c += vec3(1.0, .96, .9) * a.x * a.y * 3.4 * step(.018, abs(w.x + 1.1)) * step(.016, abs(w.y - .46));
  a = smoothstep(vec2(.12, .62), vec2(.08, .5), abs(w - vec2(1.5, .35))); return c + vec3(.8, .92, 1.0) * a.x * a.y * 1.7;
}
void main() {
  vec3 ray = normalize(where - cameraPosition), a = (low - cameraPosition) / ray, b = (high - cameraPosition) / ray, n = min(a, b), f = max(a, b);
  float t = max(max(n.x, max(n.y, n.z)), 0.0), end = min(f.x, min(f.y, f.z)), near = 1e3, best = t; bool hit = false;
  for (int i = 0; i < 160 && t < end; i++) {
    float d = field(cameraPosition + ray * t), share = d / (pixel * t);
    if (share < near) { near = share; best = t; }
    if (d < .0006 * t) { hit = true; best = t; break; }
    t += d;
  }
  // A line that only just misses still covers part of the pixel. This keeps outlines smooth.
  float cover = hit ? 1.0 : clamp(1.0 - near, 0.0, 1.0); if (cover < .02) discard;
  vec3 p = cameraPosition + ray * best; vec2 e = vec2(.0012, -.0012);
  vec3 normal = normalize(e.xyy * field(p + e.xyy) + e.yyx * field(p + e.yyx) + e.yxy * field(p + e.yxy) + e.xxx * field(p + e.xxx)); p += normal * .003;
  float lit = max(dot(normal, toLight), 0.0), sun = lit > 0.0 ? shade(p, toLight) : 0.0, open = openness(p, normal), up = normal.y * .5 + .5;
  float face = max(dot(normal, -ray), 0.0), edge = pow(1.0 - face, 5.0); vec3 bounce = reflect(ray, normal), sheen = studio(bounce) * mix(.55, 1.0, open);
  vec3 body = color * (vec3(1.0, .95, .86) * lit * sun * 2.1 + mix(vec3(.36, .37, .33), vec3(.62, .68, .7), up) * open);
  // Light that entered elsewhere and came through: strongest where the solid behind is thin.
  if (soft > 0.0) { float thick = 0.0; for (int i = 1; i <= 5; i++) { float s = float(i) * .13; thick += max(-field(p - normal * .02 + toLight * s), 0.0); } body += color * color * exp(-thick * 2.6) * soft * (.35 + .65 * pow(max(dot(ray, toLight), 0.0), 2.0)) * 1.5 * mix(.5, 1.0, open); }
  vec3 mirror = metal > .5 ? color * 1.5 : vec3(.04); vec3 shine = mix(mirror, vec3(1.0), edge * (metal > .5 ? .7 : .9)) * gloss;
  vec3 result = body * (1.0 - metal * .82) + sheen * shine + vec3(1.0, .95, .88) * pow(max(dot(bounce, toLight), 0.0), mix(20.0, 260.0, gloss)) * sun * gloss * 2.0;
  gl_FragColor = vec4(result, cover);
  vec4 q = seen * vec4(p, 1.0); gl_FragDepth = q.z / q.w * .5 + .5;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const FLOOR = /* glsl */ `
${FIELD}
in vec3 where; uniform vec3 toLight, ground, beyond;
void main() {
  float r = length(where.xz), sun = r < 6.0 ? mix(shade(where + vec3(0.0, .004, 0.0), toLight), 1.0, smoothstep(2.6, 5.4, r)) : 1.0, open = r < 4.5 ? openness(where, vec3(0.0, 1.0, 0.0)) : 1.0;
  gl_FragColor = vec4(ground * mix(.62, 1.0, sun) * mix(.45, 1.0, open), 1.0);
  #include <tonemapping_fragment>
  gl_FragColor.rgb = mix(gl_FragColor.rgb, beyond, smoothstep(2.6, 9.0, r)); // meets the page background exactly
  #include <colorspace_fragment>
}`;
const VERTEX = 'out vec3 where; void main() { vec4 w = modelMatrix * vec4(position, 1.0); where = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';

// Put a piece together: kind, position, size, turn in degrees, and whether it carves instead of joins.
export const piece = (kind, [x, y, z], size, turn = [0, 0, 0], carve = false) => ({kind, at: new T.Vector3(x, y, z), size, carve, turn: new T.Quaternion().setFromEuler(new T.Euler(...turn.map(a => a * Math.PI / 180)))});

export function createSculpture({background = 0xc4ccc4, ground = 0xb9c1b8} = {}) {
  const value = v => ({value: v}), list = () => Array.from({length: MOST}, () => new T.Vector4());
  const shared = {many: value(0), at: value(list()), turn: value(list()), form: value(list()), softness: value(.3), toLight: value(new T.Vector3(-.55, .72, .42).normalize())};
  const skin = new T.ShaderMaterial({vertexShader: VERTEX, fragmentShader: SOLID, side: T.BackSide, transparent: true, uniforms: {...shared, low: value(LOW), high: value(HIGH), color: value(new T.Color()), gloss: value(1), metal: value(0), soft: value(0), pixel: value(.001), seen: value(new T.Matrix4())}});
  const plane = new T.ShaderMaterial({vertexShader: VERTEX, fragmentShader: FLOOR, uniforms: {...shared, ground: value(new T.Color(ground)), beyond: value(new T.Color(background))}});
  const size = HIGH.clone().sub(LOW), solid = new T.Mesh(new T.BoxGeometry(...size).translate(...LOW.clone().add(size.clone().multiplyScalar(.5))), skin), floor = new T.Mesh(new T.CircleGeometry(40, 96).rotateX(-Math.PI / 2), plane), object = new T.Group();
  object.add(floor, solid); solid.frustumCulled = false; const buffer = new T.Vector2();
  solid.onBeforeRender = (renderer, scene, camera) => { skin.uniforms.seen.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); renderer.getDrawingBufferSize(buffer); skin.uniforms.pixel.value = 2 / camera.projectionMatrix.elements[5] / buffer.y; skin.uniformsNeedUpdate = true; };
  let pieces = [], softness = .3; const p = new T.Vector3();
  return {
    object, floor,
    // Shapes must stay between LOW and HIGH, a box about 5 units wide and 4.6 tall.
    set(next, soft = softness) {
      pieces = next.slice(0, MOST); softness = shared.softness.value = soft; shared.many.value = pieces.length;
      pieces.forEach((q, i) => { shared.at.value[i].set(q.at.x, q.at.y, q.at.z, 0); shared.turn.value[i].copy(q.turn); shared.form.value[i].set(KINDS.indexOf(q.kind), q.size, q.carve ? 1 : 0, 0); });
    },
    look(name) { const l = LOOKS[name]; skin.uniforms.color.value.set(l.color); for (const k of ['gloss', 'metal', 'soft']) skin.uniforms[k].value = l[k]; },
    // Which piece is under this line? Returns its place in the list and the point touched, or null.
    pick(ray) {
      for (let t = 0, i = 0; i < 200 && t < 40; i++) {
        const d = fieldAt(pieces, softness, ray.at(t, p));
        if (d < .003) { let best = 0, near = 1e3; pieces.forEach((q, k) => { const e = Math.abs(shapeAt(q, p)); if (e < near) { near = e; best = k; } }); return {index: best, point: p.clone()}; }
        t += d;
      }
      return null;
    },
    dispose() { skin.dispose(); plane.dispose(); solid.geometry.dispose(); floor.geometry.dispose(); },
  };
}
