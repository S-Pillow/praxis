// The desk and wall behind FILAMENT: an oak top, painted plaster, a window's shadow and a few things in use.
// Original Praxis code, made from numbers like the lamp itself. No image files.
import * as T from 'three';
import {PLASTER, clear, dress, limb, merge, paint, seeded, stone} from '../shared-nature-kit/nature.mjs';

const V = (...v) => new T.Vector3(...v);
// Boards run left to right, 14 cm deep, each with its own grain, under a worn satin finish. Lengths here are in meters,
// so the pattern is read at a fine scale.
const OAK = `{ float row = floor(vAt.z / .14 + .5), edge = abs(fract(vAt.z / .14 + .5) - .5) * .14, seed = fract(sin(row * 91.7) * 4371.3); vec2 q = vec2(vAt.x * .35 + seed * 7., vAt.z * 5.5 + seed);
  vec4 wide = texture2D(grainMap, q * vec2(.5, .22)), board = texture2D(grainMap, q), fine = texture2D(grainMap, q * vec2(5., 7.)); float line = .5 + .5 * sin(wide.a * 74. + board.r * 7.), cut = smoothstep(.0686, .0696, edge);
  if (facing.y > .5) { diffuseColor.rgb *= (.62 + .3 * seed + .22 * line) * (.7 + .6 * fine.r); diffuseColor.rgb *= 1. - .75 * cut; roughnessFactor = .34 + .3 * fine.r + .1 * line; facing = normalize(facing - vec3(0., 0., (fine.g - .5) * .16)); } }`;
const PAINTED = `{ vec4 n = texture2D(grainMap, vAt.xy * 1.6), roller = texture2D(grainMap, vAt.xy * 9.); facing = normalize(facing - vec3(n.yz - .5, 0.) * .1 - vec3(roller.yz - .5, 0.) * .12); diffuseColor.rgb *= .9 + .2 * n.r; float low = smoothstep(0., .22, vAt.y); shade *= mix(.45, 1., low); }`;
// A soft contact shadow under things that stand on the desk, darkest where they touch.
const CLOTHBOUND = `{ vec4 weave = texture2D(grainMap, vLocal.xz * 9. + vLocal.y * 7.); diffuseColor.rgb *= .8 + .4 * weave.r; roughnessFactor = .85; }`;

export function buildRoom() {
  const object = new T.Group(), r = seeded(4), add = (geometry, material, at = [0, 0, 0], turn = 0, cast = true) => { const m = new T.Mesh(geometry, material); m.position.set(...at); m.rotation.y = turn; m.castShadow = cast; m.receiveShadow = true; object.add(m); return m; };
  const top = add(new T.BoxGeometry(5.6, .05, 3.6).translate(0, -.025, 1.16), dress(stone(0xa9764a), OAK), [0, 0, 0], 0, false);
  const wall = add(new T.PlaneGeometry(9, 5), dress(stone(0x7f9a9d), PAINTED), [0, 1.8, -.66], 0, false);

  // A window that is out of sight. Its bars throw the pattern of daylight that lies across the wall and desk.
  const bar = (w, h, x, y) => new T.BoxGeometry(w, h, .02).translate(x, y, 0), frame = merge([bar(2.4, 1, 0, 1.03), bar(2.4, 1, 0, -1.03), bar(1, 3, 1.03, 0), bar(1, 3, -1.03, 0), bar(.028, 1.1, -.18, 0), bar(.028, 1.1, .18, 0), bar(1.1, .028, 0, .02)]);
  const unseen = new T.MeshBasicMaterial({colorWrite: false, depthWrite: false, side: T.DoubleSide}), bars = add(frame, unseen); bars.position.set(-1.05, 1.2, 1.32); bars.lookAt(0, .13, -.02); bars.receiveShadow = false;

  // Two books and an open notebook with a pencil.
  const book = (w, h, d, cloth) => merge([paint(new T.BoxGeometry(w, .003, d).translate(0, .0015, 0), cloth), paint(new T.BoxGeometry(w, .003, d).translate(0, h - .0015, 0), cloth), paint(new T.CylinderGeometry(h / 2, h / 2, d, 14, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2).scale(.55, 1, 1).translate(-w / 2, h / 2, 0), cloth), paint(new T.BoxGeometry(w - .008, h - .006, d - .01).translate(-.002, h / 2, 0), 0xe9dfc8)]), bound = dress(stone(0xffffff, {vertexColors: true}), CLOTHBOUND);
  add(book(.15, .028, .215, 0x8d3b2c), bound, [-.36, 0, -.3], .35); add(book(.135, .02, .195, 0x2f4d56), bound, [-.352, .028, -.297], .12); add(book(.12, .017, .18, 0xc79a45), bound, [-.36, .048, -.3], .5);
  const page = side => { const g = new T.PlaneGeometry(.145, .205, 16, 1).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + .0725, t = x / .145; p.setXYZ(i, side * x, .004 + .009 * Math.sin(Math.min(1, t * 2.4) * Math.PI * .5) * (1 - t * .75), p.getZ(i)); } if (side < 0) g.index.array.reverse(); g.computeVertexNormals(); return g; };
  const paper = dress(stone(0xf3ecdc, {side: T.DoubleSide}), `{ float row = fract((vLocal.z + .1) / .0085), on = smoothstep(.055, .025, abs(row - .5)) * step(.012, abs(vLocal.x)) * step(abs(vLocal.x), .134) * step(-.084, vLocal.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.35, .47, .6), on * .45);
    float line = floor((vLocal.z + .1) / .0085), ink = texture2D(grainMap, vec2(vLocal.x * 13., line * .37)).r, tall = texture2D(grainMap, vec2(vLocal.x * 95., line * .21)).r; if (vLocal.x < -.014 && vLocal.x > -.128 && line > 2. && line < 17. && ink > .4 && abs(row - .42 - (tall - .5) * 1.1) < .1) diffuseColor.rgb = vec3(.06, .08, .16); shade *= smoothstep(-.01, .03, abs(vLocal.x)) * .5 + .5; }`), pages = merge([page(1), page(-1)]);
  add(pages, paper, [.33, .003, .2], -.32); add(new T.BoxGeometry(.3, .004, .213).translate(0, .002, 0), stone(0x39302c), [.33, 0, .2], -.32);
  const pencil = merge([paint(limb([V(0, 0, 0), V(0, 0, .15)], .0036, .0036, 6), 0xd9a62e), paint(limb([V(0, 0, .15), V(0, 0, .168)], .0036, .0009, 6), 0xdcb98c), paint(limb([V(0, 0, .168), V(0, 0, .172)], .0009, .0002, 6), 0x222222), paint(limb([V(0, 0, -.012), V(0, 0, 0)], .0037, .0037, 10), 0xb9bcc0), paint(limb([V(0, 0, -.022), V(0, 0, -.012)], .0036, .0036, 10), 0xc4655c)]); const drawn = add(pencil, stone(0xffffff, {vertexColors: true, roughness: .45}), [.355, .0185, .13], .75); drawn.rotation.x = 0;
  // A glazed mug, half full.
  const mug = new T.LatheGeometry([[0, .004], [.03, .004], [.034, .0], [.0385, .005], [.041, .03], [.041, .088], [.0395, .091], [.038, .088], [.0375, .03], [.032, .01], [0, .009]].map(p => new T.Vector2(...p)), 48), handle = new T.TubeGeometry(new T.CatmullRomCurve3([V(.039, .075, 0), V(.06, .078, 0), V(.07, .055, 0), V(.06, .028, 0), V(.039, .025, 0)]), 28, .0052, 10);
  const glaze = dress(new T.MeshPhysicalMaterial({color: 0xe4ddcf, roughness: .3, clearcoat: .8, clearcoatRoughness: .12, side: T.DoubleSide}), `{ float dip = vLocal.y + (texture2D(grainMap, vec2(atan(vLocal.x, vLocal.z) * .3, .2)).a - .5) * .03; vec4 n = texture2D(grainMap, vLocal.xy * 7. + vLocal.z); diffuseColor.rgb = mix(vec3(.42, .27, .17) * (.7 + .6 * n.r), diffuseColor.rgb * (.92 + .16 * n.a), smoothstep(.022, .024, dip)); }`);
  add(merge([mug, handle]), glaze, [.2, 0, -.4], -.5); add(new T.CircleGeometry(.0378, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({color: 0x2a1408, roughness: .08}), [.2, .066, -.4], 0, false);

  // Light thrown back up from the pool under the shade. Without it the lit desk would not brighten anything around it.
  const back = new T.PointLight(0xffb27a, 0, 1.6, 1.6); object.add(back);
  const down = V(), at = V(), q = new T.Quaternion();
  return {object, wall, top,
    light(power, lamp) { lamp.root.updateMatrixWorld(true); lamp.glow.getWorldPosition(at); down.set(0, -1, 0).applyQuaternion(lamp.glow.getWorldQuaternion(q)); if (down.y < -.15) at.addScaledVector(down, Math.min(1.2, at.y / -down.y) * .82); back.position.copy(at); back.intensity = down.y < -.15 ? power * .035 : 0; },
    dispose() { clear(object); }};
}
