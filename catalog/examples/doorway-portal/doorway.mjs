// DOORWAY: an opening between two worlds that you can walk through.
// Original Praxis code. The opening's material and soft edge come from Drei Vanilla (MIT).
//
// The trick: draw the other world from the same camera where the opening is, then draw this world
// around it, with the opening holding its place. Because both worlds share one set of coordinates, the view shifts
// correctly as you move, and stepping through is just swapping which world is "here".
import {BoxGeometry, ExtrudeGeometry, Group, HalfFloatType, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, Path, PerspectiveCamera, PlaneGeometry, ShaderMaterial, Shape, ShapeGeometry, Vector2, Vector3, Vector4, WebGLRenderTarget, Matrix4} from 'three';
import {MeshPortalMaterial, meshPortalMaterialApplySDF} from '../shared-drei-vanilla/drei-subset.module.js';

const arch = (path, w, h) => path.moveTo(-w / 2, 0).lineTo(-w / 2, h - w / 2).absarc(0, h - w / 2, w / 2, Math.PI, 0, true).lineTo(w / 2, 0).closePath();

// The opening stands at z = 0, its base at y = 0, facing along Z.
export function createDoorway(renderer, {width = 2.2, height = 3.5, samples = 4, material: stone = new MeshStandardMaterial({color: 0x4a4038, roughness: .8})} = {}) {
  const shape = new Shape(); arch(shape, width, height);
  const geometry = new ShapeGeometry(shape, 48), uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / width + .5, uv.getY(i) / height); // the soft edge needs 0 to 1
  const material = new MeshPortalMaterial({transparent: true, side: 2});
  const opening = new Mesh(geometry, material);
  // With a clean edge the opening only has to keep this world out: it is drawn first, writes depth and no color.
  const hold = new Mesh(geometry, new MeshBasicMaterial({colorWrite: false, side: 2})); hold.renderOrder = -1000;

  const outer = new Shape(), t = .26; arch(outer, width + t * 2, height + t);
  const hole = new Shape(); arch(hole, width - .2, height - .1); outer.holes.push(new Path(hole.getPoints(48).reverse())); // a hole must run the other way round, or its inner walls are not drawn
  const frameGeometry = new ExtrudeGeometry(outer, {depth: .4, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, curveSegments: 48}); frameGeometry.translate(0, 0, -.2);
  const frame = new Mesh(frameGeometry, stone), stepGeometry = new BoxGeometry(width + .9, .5, .9).translate(0, -.235, 0), sill = new Mesh(stepGeometry, stone); frame.receiveShadow = sill.receiveShadow = true;
  const object = new Group(); object.add(frame, sill, opening, hold);
  // An unseen copy of the frame that only casts a shadow. It stays in each world, so a world's shadows can be
  // worked out once and kept, whichever side of the door you are on.
  const unseen = new MeshBasicMaterial({colorWrite: false, depthWrite: false}), corner = new Vector3(), box = {x: 0, y: 0, w: 0, h: 0};
  // The part of the picture the opening covers, in pixels. Nothing outside it needs the other world.
  const cover = camera => {
    let x0 = 1, x1 = -1, y0 = 1, y1 = -1;
    for (const x of [-width / 2, width / 2]) for (const y of [0, height]) { corner.set(x, y, 0).applyMatrix4(camera.matrixWorldInverse); if (corner.z > -camera.near) { corner.set(0, 0, 0); x0 = y0 = -1; x1 = y1 = 1; continue; } corner.applyMatrix4(camera.projectionMatrix); x0 = Math.min(x0, corner.x); x1 = Math.max(x1, corner.x); y0 = Math.min(y0, corner.y); y1 = Math.max(y1, corner.y); }
    x0 = Math.max(0, Math.floor((x0 * .5 + .5) * size.x) - 2); x1 = Math.min(size.x, Math.ceil((x1 * .5 + .5) * size.x) + 2); y0 = Math.max(0, Math.floor((y0 * .5 + .5) * size.y) - 2); y1 = Math.min(size.y, Math.ceil((y1 * .5 + .5) * size.y) + 2);
    box.x = x0; box.y = y0; box.w = x1 - x0; box.h = y1 - y0; return box.w > 0 && box.h > 0;
  };

  // Distance-to-edge picture, made once. It needs a plain renderer state.
  const target = renderer.getRenderTarget(), tone = renderer.toneMapping; renderer.toneMapping = 0;
  meshPortalMaterialApplySDF(opening, 256, renderer);
  renderer.toneMapping = tone; renderer.setRenderTarget(target);

  // Both worlds are drawn into linear pictures and turned into screen colors once at the end.
  // Drawing one of them straight to the screen would mix its fog differently, and the
  // distance would visibly change color at the moment you step through.
  const options = {type: HalfFloatType, samples}, view = new WebGLRenderTarget(1, 1, options), picture = new WebGLRenderTarget(1, 1, options);
  const screen = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({uniforms: {picture: {value: picture.texture}}, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D picture; varying vec2 at; void main() { gl_FragColor = vec4(texture2D(picture, at).rgb, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  screen.frustumCulled = false; const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const finish = () => { renderer.setRenderTarget(null); renderer.render(screen, flat); }, show = (scene, camera) => { renderer.setRenderTarget(picture); renderer.render(scene, camera); finish(); };
  // The same camera, narrowed to the opening and starting at it. Whatever stands on this side of the opening, or
  // cannot be seen through it, is skipped before it is drawn. A clipping plane would hide it too, but switching one on
  // and off makes every material compile again, which shows as a stutter just as you reach the door.
  const through = new PerspectiveCamera(), crop = new Matrix4(), plane = new Vector4(), far4 = new Vector4(); through.matrixAutoUpdate = false;
  const narrow = (camera, side) => {
    through.matrix.copy(camera.matrixWorld); through.matrixWorld.copy(camera.matrixWorld); through.matrixWorldInverse.copy(camera.matrixWorldInverse); through.near = camera.near; through.far = camera.far;
    const sx = size.x / box.w, sy = size.y / box.h, cx = (box.x + box.w / 2) / size.x * 2 - 1, cy = (box.y + box.h / 2) / size.y * 2 - 1;
    crop.set(sx, 0, 0, -cx * sx, 0, sy, 0, -cy * sy, 0, 0, 1, 0, 0, 0, 0, 1); const m = through.projectionMatrix.multiplyMatrices(crop, camera.projectionMatrix), e = m.elements;
    // Turn the near plane into the plane of the opening (Eric Lengyel's oblique clipping).
    plane.set(0, 0, side, 0).applyMatrix4(crop.copy(camera.matrixWorld).transpose()); through.projectionMatrixInverse.copy(m).invert();
    far4.set(Math.sign(plane.x), Math.sign(plane.y), 1, 1).applyMatrix4(through.projectionMatrixInverse); plane.multiplyScalar(2 / plane.dot(far4));
    e[2] = plane.x - e[3]; e[6] = plane.y - e[7]; e[10] = plane.z - e[11]; e[14] = plane.w - e[15]; through.projectionMatrixInverse.copy(m).invert(); return through;
  };
  const size = new Vector2();
  material.map = view.texture;
  let disposed = false;
  return {
    object, frame,
    // Call once for each world whose lights cast shadows.
    shadowIn(scene) { const m = new Mesh(frameGeometry, unseen); m.castShadow = true; scene.add(m); return scene; },
    // 0 is a clean edge; 1 dissolves toward the middle.
    set softness(value) { material.blur = value * .6; },
    // `near` is the world on the +Z side, `far` the world on the -Z side.
    render(near, far, camera) {
      if (disposed) return;
      const z = camera.position.z, inFront = z >= 0, here = inFront ? near : far, there = inFront ? far : near;
      renderer.getDrawingBufferSize(size);
      if (picture.width !== size.x || picture.height !== size.y) picture.setSize(size.x, size.y);
      // In the doorway itself the opening is closer than the camera can see, so show the far world directly.
      if (Math.abs(z) < .08) { object.removeFromParent(); show(far, camera); return; }
      here.add(object);
      const soft = material.blur > 0; opening.visible = soft; hold.visible = !soft;
      if (!cover(camera)) { show(here, camera); return; }
      const target = soft ? view : picture; if (soft && (view.width !== size.x || view.height !== size.y)) view.setSize(size.x, size.y);
      target.viewport.set(box.x, box.y, box.w, box.h); renderer.setRenderTarget(target); renderer.render(there, narrow(camera, inFront ? -1 : 1)); target.viewport.set(0, 0, size.x, size.y);
      if (soft) { material.resolution.copy(size); show(here, camera); return; } // fading into the other world needs a picture of it
      // A clean edge needs no second picture, which spares a phone a lot of copying.
      const clears = renderer.autoClear, backdrop = here.background; renderer.autoClear = false; here.background = null;
      renderer.setRenderTarget(picture); renderer.clearDepth(); renderer.render(here, camera); renderer.autoClear = clears; here.background = backdrop; finish();
    },
    dispose() { if (disposed) return; disposed = true; object.removeFromParent(); material.sdf?.dispose(); view.dispose(); picture.dispose(); screen.geometry.dispose(); screen.material.dispose(); geometry.dispose(); material.dispose(); hold.material.dispose(); frameGeometry.dispose(); stepGeometry.dispose(); unseen.dispose(); stone.dispose(); },
  };
}
