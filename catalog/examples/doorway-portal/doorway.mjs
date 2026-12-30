// DOORWAY: an opening between two worlds that you can walk through.
// Original Praxis code. The opening's material and soft edge come from Drei Vanilla (MIT).
//
// The trick: draw the other world from the same camera, then show that picture only
// through the opening. Because both worlds share one set of coordinates, the view shifts
// correctly as you move, and stepping through is just swapping which world is "here".
import {ExtrudeGeometry, Group, HalfFloatType, Mesh, MeshStandardMaterial, OrthographicCamera, Path, Plane, PlaneGeometry, ShaderMaterial, Shape, ShapeGeometry, Vector2, Vector3, WebGLRenderTarget} from 'three';
import {MeshPortalMaterial, meshPortalMaterialApplySDF} from '../shared-drei-vanilla/drei-subset.module.js';

const arch = (path, w, h) => path.moveTo(-w / 2, 0).lineTo(-w / 2, h - w / 2).absarc(0, h - w / 2, w / 2, Math.PI, 0, true).lineTo(w / 2, 0).closePath();

// The opening stands at z = 0, its base at y = 0, facing along Z.
export function createDoorway(renderer, {width = 2.2, height = 3.5, samples = 4} = {}) {
  const shape = new Shape(); arch(shape, width, height);
  const geometry = new ShapeGeometry(shape, 48), uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / width + .5, uv.getY(i) / height); // the soft edge needs 0 to 1
  const material = new MeshPortalMaterial({transparent: true, side: 2});
  const opening = new Mesh(geometry, material);

  const outer = new Shape(), t = .2; arch(outer, width + t * 2, height + t);
  const hole = new Path(); arch(hole, width - .2, height - .1); outer.holes.push(hole);
  const frameGeometry = new ExtrudeGeometry(outer, {depth: .3, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, curveSegments: 48}); frameGeometry.translate(0, 0, -.15);
  const frame = new Mesh(frameGeometry, new MeshStandardMaterial({color: 0x4a4038, roughness: .8})); frame.castShadow = frame.receiveShadow = true;
  const object = new Group(); object.add(frame, opening);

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
  const show = (scene, camera) => { renderer.setRenderTarget(picture); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(screen, flat); };
  const size = new Vector2(), clip = new Plane(new Vector3(0, 0, -1), 0);
  material.map = view.texture;
  let disposed = false;
  return {
    object, frame,
    // 0 is a clean edge; 1 dissolves toward the middle.
    set softness(value) { material.blur = value * .6; },
    // `near` is the world on the +Z side, `far` the world on the -Z side.
    render(near, far, camera) {
      if (disposed) return;
      const z = camera.position.z, inFront = z >= 0, here = inFront ? near : far, there = inFront ? far : near;
      renderer.getDrawingBufferSize(size);
      if (view.width !== size.x || view.height !== size.y) { view.setSize(size.x, size.y); picture.setSize(size.x, size.y); }
      // In the doorway itself the opening is closer than the camera can see, so show the far world directly.
      if (Math.abs(z) < .08) { object.removeFromParent(); show(far, camera); return; }
      object.removeFromParent();
      material.resolution.copy(size);
      // Hide whatever stands between the camera and the opening on the other side.
      clip.normal.z = inFront ? -1 : 1;
      const planes = renderer.clippingPlanes; renderer.clippingPlanes = [clip];
      renderer.setRenderTarget(view); renderer.render(there, camera);
      renderer.clippingPlanes = planes;
      here.add(object); show(here, camera);
    },
    dispose() { if (disposed) return; disposed = true; object.removeFromParent(); material.sdf?.dispose(); view.dispose(); picture.dispose(); screen.geometry.dispose(); screen.material.dispose(); geometry.dispose(); material.dispose(); frameGeometry.dispose(); frame.material.dispose(); },
  };
}
