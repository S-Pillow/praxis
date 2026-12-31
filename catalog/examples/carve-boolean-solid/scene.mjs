// Host page for CARVE: view, lighting and controls. Original Praxis code.
import * as T from 'three';
import {createEvaluator, buildParts, makeCutter, cut, volumeOf} from './solid.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), status = $('status');
const DEFAULTS = {shape: 'block', mode: 'remove', depth: 62, angle: 38, apart: 0};
const START = {yaw: .15, pitch: .42};
const LOOK = {casing: [0x3f5b5f, .35, .42], sleeve: [0xc08a35, .75, .34], core: [0xa8391f, .1, .5]};
const picked = name => document.querySelector(`input[name=${name}]:checked`).value;

let renderer, frame = 0, dirtyCut = true, lost = false;
let active = null;
export function unmount() { active?.(); active = null; }
export function mount() {
  unmount();
  try { renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: true}); }
  catch (error) { status.textContent = 'This browser could not start WebGL2, so the diagram is shown instead.'; return unmount; }
  active = start();
  return unmount;
}
mount();

function start() {
  const lifetime = new AbortController();
  const on = (target, type, handler) => target.addEventListener(type, handler, {signal: lifetime.signal});
  let disposed = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .1, 60);
  lost = false; dirtyCut = true; frame = 0;
  const environment = studio();
  scene.environment = environment.texture;
  scene.environmentIntensity = .55;
  const key = new T.DirectionalLight(0xfff1dc, 3.4);
  key.position.set(3.2, 5.2, 4.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, {left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16});
  const floor = new T.Mesh(new T.CircleGeometry(14, 64), new T.ShadowMaterial({color: 0x21403f, opacity: .34}));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.17; floor.receiveShadow = true;
  scene.add(key, floor);

  const evaluator = createEvaluator(), parts = buildParts(evaluator);
  const whole = parts.reduce((sum, part) => sum + volumeOf(part.solid.geometry), 0);
  for (const part of parts) {
    const [color, metalness, roughness] = LOOK[part.name];
    part.material = new T.MeshStandardMaterial({color, metalness, roughness});
    part.result = null;
  }
  let shape = '', cutter;
  const view = {...START};

  function recut() {
    if (shape !== picked('shape')) { cutter?.geometry.dispose(); shape = picked('shape'); cutter = makeCutter(shape); }
    const depth = Number($('depth').value) / 100, angle = Number($('angle').value) * Math.PI / 180;
    // At depth 0 the tool only just touches the casing; at 1 it reaches past the axis.
    const reach = {block: 2.72, sphere: 2.66, drill: 2.13}[shape], distance = reach - depth * (reach - .35);
    cutter.position.set(Math.sin(angle) * distance, shape === 'block' ? .55 : .1, Math.cos(angle) * distance);
    cutter.rotation.y = angle;
    let left = 0;
    for (const part of parts) {
      const result = cut(evaluator, part.solid, cutter, picked('mode'), part.result || undefined);
      if (!part.result) { result.castShadow = result.receiveShadow = true; scene.add(result); part.result = result; }
      result.material = part.material;
      left += volumeOf(result.geometry);
    }
    $('depthOut').textContent = $('depth').value + '%';
    $('angleOut').textContent = $('angle').value + '°';
    $('volume').textContent = (100 * left / whole).toFixed(1) + '%';
  }

  function draw() {
    frame = 0;
    if (lost || disposed) return;
    if (dirtyCut) { recut(); dirtyCut = false; }
    const apart = Number($('apart').value) / 100;
    $('apartOut').textContent = $('apart').value + '%';
    parts[1].result.position.y = apart * 2.35; parts[2].result.position.y = apart * 4.1;
    const radius = 8.6 + apart * 5, middle = apart * 2;
    camera.position.set(Math.sin(view.yaw) * Math.cos(view.pitch) * radius, middle + Math.sin(view.pitch) * radius, Math.cos(view.yaw) * Math.cos(view.pitch) * radius);
    camera.lookAt(0, middle, 0);
    renderer.render(scene, camera);
  }
  const redraw = (geometry = false) => { if (disposed || lost) return; dirtyCut ||= geometry; frame ||= requestAnimationFrame(draw); };

  for (const id of ['depth', 'angle']) on($(id), 'input', () => redraw(true));
  on($('apart'), 'input', () => redraw());
  for (const input of document.querySelectorAll('.pick input')) on(input, 'change', () => redraw(true));
  on($('reset'), 'click', () => {
    for (const name of ['shape', 'mode']) document.querySelector(`input[name=${name}][value=${DEFAULTS[name]}]`).checked = true;
    for (const id of ['depth', 'angle', 'apart']) $(id).value = DEFAULTS[id];
    Object.assign(view, START); redraw(true);
  });
  const turn = (dx, dy) => { view.yaw -= dx; view.pitch = Math.max(-.05, Math.min(1.35, view.pitch + dy)); redraw(); };
  // Firefox reports no movementX for a finger, so the distance comes from the position. A second finger is left to pinch-zoom.
  let grip = null;
  on(canvas, 'pointerdown', e => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY]; });
  on(canvas, 'pointermove', e => { if (e.isPrimary && canvas.hasPointerCapture(e.pointerId)) { const dx = e.clientX - grip[0], dy = e.clientY - grip[1]; grip = [e.clientX, e.clientY]; turn(dx * .008, dy * .006); } });
  on(canvas, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
    const step = {ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1]}[e.key];
    if (step) { e.preventDefault(); turn(...step); }
  });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; $('controls').disabled = true; status.textContent = 'The graphics context was lost. Reload the page to continue.'; });

  const resize = () => {
    const box = canvas.parentElement.getBoundingClientRect();
    renderer.setSize(Math.max(1, box.width), Math.max(1, box.height), false);
    camera.aspect = Math.max(1, box.width) / Math.max(1, box.height);
    camera.fov = camera.aspect < 1 ? 30 / Math.max(.55, camera.aspect) : 30; // keep the part in frame when narrow
    camera.updateProjectionMatrix(); redraw();
  };
  canvas.hidden = false; $('still').style.display = 'none'; $('controls').disabled = false; status.textContent = '';
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement);
  resize();

  const dispose = () => {
    if (disposed) return;
    disposed = true; lifetime.abort(); observer.disconnect(); cancelAnimationFrame(frame); frame = 0;
    const geometries = new Set(), materials = new Set();
    const collect = o => { if (o.geometry) geometries.add(o.geometry); if (o.material) for (const m of [o.material].flat()) materials.add(m); };
    scene.traverse(collect);
    for (const part of parts) collect(part.solid);
    if (cutter) collect(cutter);
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    key.shadow.dispose(); environment.dispose(); scene.clear();
    renderer.dispose(); renderer = null;
    $('controls').disabled = true; canvas.hidden = true; $('still').style.display = '';
  };
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return dispose;

  // Soft boxes for the metal to reflect, rendered once. No image files.
  function studio() {
    const room = new T.Scene();
    room.background = new T.Color(0x8fa19d);
    const panel = (w, h, x, y, z, strength) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(strength, strength, strength * .95), side: T.DoubleSide}));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
    };
    panel(5, 3, 0, 6, 1, 7); panel(1.4, 6, 6, 1, 2, 5); panel(2, 5, -6, 1, 3, 2.4); panel(9, 2, 0, -6, 0, .12);
    const generator = new T.PMREMGenerator(renderer), target = generator.fromScene(room, .03);
    generator.dispose();
    room.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
    return target;
  }
}
