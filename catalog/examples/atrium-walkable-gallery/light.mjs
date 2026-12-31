// Room light for a building made of boxes: sky through the openings, sun on the floor and
// the color that walls throw on each other. Worked out once at start by tracing rays through
// the floor plan, kept in one small 3D texture and read by every material. No light maps, no
// texture coordinates, no extra passes. Original Praxis code.
import * as T from 'three';

// `boxes`: {x, z, w, d, from, to, albedo: [r, g, b]} in metres, colors linear.
// `sun`: {toward: Vector3, color: [r, g, b]}, `sky(direction)`: [r, g, b] radiance.
// `size`: {min, max} of the space to light. Returns {uniforms, dispose}.
export function bakeRoom({boxes, sun, sky, size: {min, max}, cell = .45, rays = 72, bounce = [.5, .5, .5]}) {
  const n = [0, 1, 2].map(k => Math.max(2, Math.ceil((max[k] - min[k]) / cell) + 1)), [nx, ny, nz] = n, step = n.map((c, k) => (max[k] - min[k]) / (c - 1));
  const count = boxes.length, lo = new Float64Array(count * 3), hi = new Float64Array(count * 3);
  boxes.forEach((b, i) => { lo.set([b.x - b.w / 2, b.from, b.z - b.d / 2], i * 3); hi.set([b.x + b.w / 2, b.to, b.z + b.d / 2], i * 3); });
  // Nearest box along a ray. Leaves the distance in `near` and the side it hit in `axis`.
  let near = 0, axis = 0;
  function cast(px, py, pz, dx, dy, dz, any) {
    near = Infinity; let found = -1; const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    for (let i = 0, o = 0; i < count; i++, o += 3) {
      let a = (lo[o] - px) * ix, b = (hi[o] - px) * ix, t0 = a < b ? a : b, t1 = a < b ? b : a, side = 0;
      a = (lo[o + 1] - py) * iy; b = (hi[o + 1] - py) * iy; let e = a < b ? a : b, f = a < b ? b : a; if (e > t0) { t0 = e; side = 1; } if (f < t1) t1 = f; if (t0 > t1) continue;
      a = (lo[o + 2] - pz) * iz; b = (hi[o + 2] - pz) * iz; e = a < b ? a : b; f = a < b ? b : a; if (e > t0) { t0 = e; side = 2; } if (f < t1) t1 = f;
      if (t0 > t1 || t1 < 1e-4 || t0 < 1e-4 || t0 >= near) continue;
      near = t0; axis = side; found = i; if (any) return i;
    }
    return found;
  }
  const inside = (x, y, z) => { for (let o = 0; o < count * 3; o += 3) if (x > lo[o] && x < hi[o] && y > lo[o + 1] && y < hi[o + 1] && z > lo[o + 2] && z < hi[o + 2]) return true; return false; };
  // An even spread of directions, never exactly along an axis.
  const spread = Array.from({length: rays}, (_, i) => { const y = 1 - (i + .5) * 2 / rays, r = Math.sqrt(1 - y * y), a = i * 2.399963 + .1; return [Math.cos(a) * r, y, Math.sin(a) * r]; }), skies = spread.map(sky);
  const s = sun.toward.clone().normalize(), facing = [Math.abs(s.x), Math.abs(s.y), Math.abs(s.z)], toSun = [s.x, s.y, s.z];
  // Light arriving from six sides at every grid point, stacked one above another.
  const cells = nx * ny * nz, light = new Float32Array(cells * 18), known = new Uint8Array(cells), weight = 4 * Math.PI / rays;
  for (let k = 0, c = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, c++) {
    const x = min[0] + i * step[0], y = min[1] + j * step[1], z = min[2] + k * step[2]; if (inside(x, y, z)) continue; known[c] = 1;
    for (let q = 0; q < rays; q++) {
      const d = spread[q], hit = cast(x, y, z, d[0], d[1], d[2]); let r, g, b;
      if (hit < 0) [r, g, b] = skies[q];
      else {
        const far = near, side = axis, lit = toSun[side] * d[side] < 0; let direct = 0;
        if (lit) { const t = far - .02; direct = cast(x + d[0] * t, y + d[1] * t, z + d[2] * t, ...toSun, true) < 0 ? facing[side] : 0; }
        const a = boxes[hit].albedo; r = a[0] * (sun.color[0] * direct / Math.PI + bounce[0]); g = a[1] * (sun.color[1] * direct / Math.PI + bounce[1]); b = a[2] * (sun.color[2] * direct / Math.PI + bounce[2]);
      }
      for (let m = 0; m < 3; m++) { const w = Math.abs(d[m]) * weight, o = c * 18 + (m * 2 + (d[m] < 0 ? 1 : 0)) * 3; light[o] += r * w; light[o + 1] += g * w; light[o + 2] += b * w; }
    }
  }
  // Points buried in a wall take the average of their lit neighbors, so walls do not go dark at the edges.
  for (let pass = 0; pass < 2; pass++) { const was = known.slice(); for (let c = 0; c < cells; c++) if (!was[c]) {
    const i = c % nx, j = Math.floor(c / nx) % ny, k = Math.floor(c / nx / ny); let sum = 0; const add = new Float32Array(18);
    for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (let w = -1; w < 2; w++) { const a = i + u, b = j + v, e = k + w; if (a < 0 || b < 0 || e < 0 || a >= nx || b >= ny || e >= nz) continue; const o = a + nx * (b + ny * e); if (!was[o]) continue; sum++; for (let m = 0; m < 18; m++) add[m] += light[o * 18 + m]; }
    if (sum) { known[c] = 1; for (let m = 0; m < 18; m++) light[c * 18 + m] = add[m] / sum; }
  } }
  const data = new Uint16Array(cells * 24), half = T.DataUtils.toHalfFloat;
  for (let c = 0; c < cells; c++) { const i = c % nx, j = Math.floor(c / nx) % ny, k = Math.floor(c / nx / ny); for (let f = 0; f < 6; f++) { const o = (i + nx * (j + f * ny + ny * 6 * k)) * 4; for (let m = 0; m < 3; m++) data[o + m] = half(light[c * 18 + f * 3 + m]); data[o + 3] = half(1); } }
  const map = new T.Data3DTexture(data, nx, ny * 6, nz); map.type = T.HalfFloatType; map.format = T.RGBAFormat; map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true;
  return {uniforms: {roomLight: {value: map}, roomMin: {value: new T.Vector3(...min)}, roomSpan: {value: new T.Vector3(...max).sub(new T.Vector3(...min))}, roomGrid: {value: new T.Vector3(nx, ny, nz)}}, dispose: () => map.dispose()};
}

const READ = `
uniform highp sampler3D roomLight; uniform vec3 roomMin, roomSpan, roomGrid; varying vec3 vRoom;
vec3 roomSide(vec3 at, float side) { return texture(roomLight, vec3(at.x, (at.y + side) / 6., at.z)).rgb; }
vec3 roomIrradiance(vec3 p, vec3 n) { // light arriving at p on a surface facing n
  vec3 at = (clamp((p + n * .24 - roomMin) / roomSpan, 0., 1.) * (roomGrid - 1.) + .5) / roomGrid, k = n * n;
  return roomSide(at, n.x < 0. ? 1. : 0.) * k.x + roomSide(at, n.y < 0. ? 3. : 2.) * k.y + roomSide(at, n.z < 0. ? 5. : 4.) * k.z;
}`;
// Makes a MeshStandardMaterial take its soft light from the room. With `mirror`
// ({map, on, pixels} of a Mirror, plus ripple, blur and gain) it also
// reflects the picture that Mirror drew, for a polished floor or water.
export function inRoom(material, room, mirror) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, room.uniforms, mirror && {mirrorMap: mirror.map, mirrorOn: mirror.on, mirrorPixels: mirror.pixels, mirrorRipple: {value: mirror.ripple ?? 0}, mirrorBlur: {value: mirror.blur ?? 0}, mirrorGain: {value: mirror.gain ?? 1}});
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoom;').replace('#include <project_vertex>', '#include <project_vertex>\nvRoom = (modelMatrix * vec4(transformed, 1.)).xyz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>' + READ + (mirror ? '\nuniform sampler2D mirrorMap; uniform vec2 mirrorPixels; uniform float mirrorOn, mirrorRipple, mirrorBlur, mirrorGain;' : ''))
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
{ vec3 facing = inverseTransformDirection(normal, viewMatrix); iblIrradiance = roomIrradiance(vRoom, facing);
  radiance *= clamp(dot(iblIrradiance, vec3(.3)) * .55, .12, 1.);
  ${mirror ? `vec2 on = gl_FragCoord.xy / mirrorPixels; on.y = 1. - on.y; on += facing.xz * mirrorRipple;
  vec3 seen = vec3(0.); for (int i = 0; i < 9; i++) { float a = float(i) * 2.4, r = sqrt(float(i) / 9.) * mirrorBlur; seen += textureLod(mirrorMap, on + vec2(cos(a), sin(a) * 1.8) * r, mirrorBlur > 0. ? 1.5 : 0.).rgb; }
  radiance = mix(radiance, seen / 9. * mirrorGain, mirrorOn);` : ''} }`);
  };
  material.customProgramCacheKey = () => 'room' + (mirror ? 'mirror' : '');
  return material;
}

// The room as a floor at height 0 would reflect it: seen from the same spot below the floor,
// looking up instead of down. Only for a camera that turns and tips but never rolls.
export class Mirror {
  constructor(scale = .5) {
    this.scale = scale; this.target = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter}); this.camera = new T.PerspectiveCamera();
    this.map = {value: this.target.texture}; this.on = {value: 0}; this.pixels = {value: new T.Vector2(1, 1)};
  }
  resize(w, h) { this.pixels.value.set(w, h); this.target.setSize(Math.max(1, Math.round(w * this.scale)), Math.max(1, Math.round(h * this.scale))); }
  draw(renderer, scene, camera, hide) {
    const m = this.camera; m.fov = camera.fov; m.aspect = camera.aspect; m.near = camera.near; m.far = camera.far; m.updateProjectionMatrix();
    m.position.set(camera.position.x, -camera.position.y, camera.position.z); m.rotation.set(-camera.rotation.x, camera.rotation.y, 0, 'YXZ');
    const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; });
    renderer.setRenderTarget(this.target); renderer.render(scene, m); renderer.setRenderTarget(null); hide.forEach((o, i) => { o.visible = was[i]; });
  }
  dispose() { this.target.dispose(); }
}
