// Host page for FILAMENT: room, camera and controls. Original Praxis code.
import * as T from 'three';
import {buildLamp, fromSeed, DEFAULTS, LIMITS, POSE, POSE_LIMITS, COLORS} from './lamp.mjs';
import {toGLB} from '../shared-object-kit/glb.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), status = $('status');
const VIEW = {yaw: .5, pitch: .2}, percent = v => Math.round(v * 100) + '%', cm = v => (v * 100).toFixed(1) + ' cm', mm = v => (v * 1000).toFixed(1) + ' mm', degrees = v => Math.round(v) + '°';
const SHAPE = {baseWidth: ['Base width', cm], armLength: ['Lower arm', cm], reach: ['Upper arm', cm], rod: ['Rod thickness', mm], shadeWidth: ['Shade width', cm], shadeDepth: ['Shade depth', cm], flare: ['Shade flare', percent], knobTeeth: ['Knob teeth', v => v]};
const JOINTS = {turn: ['Turn', degrees], lean: ['Lower arm lean', degrees], bend: ['Elbow', degrees], tilt: ['Shade tilt', degrees]};
const COLOR_NAMES = ['Mustard', 'Oxide red', 'Bottle green', 'Bone', 'Ink blue'];

for (const [box, set, limits] of [['shape', SHAPE, LIMITS], ['joints', JOINTS, POSE_LIMITS]]) for (const [id, [label]] of Object.entries(set)) {
  if ($(id)) continue;
  const [low, high] = limits[id], step = id === 'knobTeeth' || box === 'joints' ? 1 : id === 'rod' ? .0001 : id === 'flare' ? .01 : .001;
  $(box).insertAdjacentHTML('beforeend', `<label class="slide"><span>${label}</span><output id="${id}Out"></output><input id="${id}" type="range" min="${low}" max="${high}" step="${step}"></label>`);
}
if (!$('colors').children.length) $('colors').innerHTML = COLORS.map((c, i) => `<label class="swatch"><input type="radio" name="color" value="${c}" aria-label="${COLOR_NAMES[i]}"><span style="background:${c}"></span></label>`).join('');

let renderer = null, active = null;
export function unmount() { active?.(); active = null; }
export function mount() {
  unmount();
  try { renderer = new T.WebGLRenderer({canvas, antialias: true}); }
  catch { status.textContent = 'This browser could not start WebGL2, so a drawing is shown instead.'; return unmount; }
  active = start(); return unmount;
}
mount();

function start() {
  const life = new AbortController(), on = (t, type, f) => t.addEventListener(type, f, {signal: life.signal});
  let done = false, lost = false, frame = 0, lamp, spec = {...DEFAULTS}, seed = 0, rebuild = true, picked = null;
  const view = {...VIEW};
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .05, 20);
  const environment = room(); scene.environment = environment.texture;
  const table = new T.Mesh(new T.CircleGeometry(4, 64), new T.MeshStandardMaterial({color: 0x54433a, roughness: .55})); table.rotation.x = -Math.PI / 2; table.receiveShadow = true;
  const wall = new T.Mesh(new T.PlaneGeometry(9, 5), new T.MeshStandardMaterial({color: 0x6d858b, roughness: .95})); wall.position.set(0, 2.5, -.62); wall.receiveShadow = true;
  const sun = new T.DirectionalLight(0xdfe9ff, 1); sun.position.set(-1.2, 1.7, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0002; sun.shadow.normalBias = .002; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, {left: -.8, right: .8, top: .8, bottom: -.8, near: .5, far: 4});
  const beam = new T.SpotLight(0xffc98a, 1, 3, .95, 1, 1.6); beam.castShadow = true; beam.shadow.mapSize.set(1024, 1024); beam.shadow.bias = -.0006; beam.shadow.normalBias = .002; beam.shadow.camera.near = .03;
  scene.add(table, wall, sun, sun.target, beam, beam.target);

  const show = () => {
    for (const [id, [, write]] of Object.entries(SHAPE)) { $(id).value = spec[id]; $(id + 'Out').textContent = write(spec[id]); }
    document.querySelector(`input[name=color][value="${spec.color}"]`).checked = true;
  };
  const readJoints = () => { const p = {}; for (const [id, [, write]] of Object.entries(JOINTS)) { p[id] = Number($(id).value); $(id + 'Out').textContent = write(p[id]); } return p; };

  function draw() {
    frame = 0; if (lost || done) return;
    if (rebuild) { const next = buildLamp(spec); lamp?.dispose(); lamp = next; scene.add(lamp.root); rebuild = false; mark(null); }
    lamp.explode(0); lamp.pose(readJoints());
    const b = lamp.balance(), stands = b.margin > 0, apart = $('apart').value / 100, day = $('day').value / 100;
    $('stand').classList.toggle('tips', !stands);
    $('verdict').textContent = stands ? 'It would stand' : 'It would tip over';
    $('why').textContent = `About ${b.mass.toFixed(1)} kg. Its balance point is ${Math.abs(b.margin * 100).toFixed(1)} cm ${stands ? 'inside' : 'past'} the edge of the base. A rough estimate, not a safety check.`;
    lamp.explode(apart);
    $('apartOut').textContent = percent(apart); $('dayOut').textContent = percent(day);
    sun.intensity = 3.2 * day; scene.environmentIntensity = .3 + .7 * day; renderer.toneMappingExposure = 1.15;
    scene.background = new T.Color(0x2b3b40).multiplyScalar(.35 + day * .8);
    lamp.root.updateMatrixWorld(true);
    lamp.glow.getWorldPosition(beam.position); beam.target.position.copy(new T.Vector3(0, -1, 0).applyQuaternion(lamp.glow.getWorldQuaternion(new T.Quaternion())).add(beam.position));
    beam.intensity = 2.6 * (1 - apart * .7); lamp.materials.glass.emissiveIntensity = 2.4;
    // Frame the whole lamp however it is posed or pulled apart.
    const box = new T.Box3(); for (const m of lamp.parts) if (m.visible && m.name !== 'cord') box.expandByObject(m);
    const middle = box.getCenter(new T.Vector3()), size = box.getBoundingSphere(new T.Sphere()).radius, half = camera.fov * Math.PI / 360, away = size * .94 / Math.sin(Math.min(half, Math.atan(Math.tan(half) * camera.aspect)));
    camera.position.set(middle.x + Math.sin(view.yaw) * Math.cos(view.pitch) * away, Math.max(.04, middle.y + Math.sin(view.pitch) * away), middle.z + Math.cos(view.yaw) * Math.cos(view.pitch) * away);
    camera.lookAt(middle); camera.updateMatrixWorld();
    wall.visible = camera.position.z > wall.position.z + .1;
    renderer.render(scene, camera);
  }
  const redraw = (shape = false) => { if (done || lost) return; rebuild ||= shape; frame ||= requestAnimationFrame(draw); };

  // Point at a part to see its name, which is also its name in the saved file.
  const ray = new T.Raycaster(), spot = new T.Vector2();
  const mark = m => {
    if (picked && picked.material !== picked.userData.plain) { picked.material.dispose(); picked.material = picked.userData.plain; }
    picked = m; $('name').textContent = m ? m.name.replaceAll('-', ' ') : '';
    if (m) { m.userData.plain = m.material; m.material = m.material.clone(); m.material.emissive.set(0x6a4a10); m.material.emissiveIntensity = 1; }
  };
  const point = e => { if (!lamp || rebuild) return; const r = canvas.getBoundingClientRect(); spot.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(spot, camera); const m = ray.intersectObjects(lamp.parts.filter(p => p.visible), false)[0]?.object || null; if (m !== picked) { mark(m); redraw(); } };

  for (const id of Object.keys(SHAPE)) on($(id), 'input', () => { spec = {...spec, [id]: Number($(id).value)}; $(id + 'Out').textContent = SHAPE[id][1](spec[id]); redraw(true); });
  on($('colors'), 'change', e => { spec = {...spec, color: e.target.value}; redraw(true); });
  for (const id of [...Object.keys(JOINTS), 'apart', 'day']) on($(id), 'input', () => redraw());
  const settle = () => { for (const id of Object.keys(JOINTS)) $(id).value = POSE[id]; };
  on($('another'), 'click', () => { spec = fromSeed(++seed); settle(); show(); redraw(true); });
  on($('reset'), 'click', () => { spec = {...DEFAULTS}; seed = 0; settle(); $('apart').value = 0; $('day').value = 38; Object.assign(view, VIEW); show(); redraw(true); });
  on($('save'), 'click', () => {
    if (rebuild) draw(); mark(null); lamp.explode(0); // always save the assembled lamp, in the pose shown
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([toGLB(lamp.root)], {type: 'model/gltf-binary'})); link.download = 'filament-lamp.glb'; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000); redraw();
  });
  const turn = (dx, dy) => { view.yaw = Math.max(-1.35, Math.min(1.35, view.yaw - dx)); view.pitch = Math.max(-.04, Math.min(1.3, view.pitch + dy)); redraw(); };
  // Firefox reports no movementX for a finger, so the distance comes from the position. A second finger is left to pinch-zoom.
  let grip = null;
  on(canvas, 'pointerdown', e => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY]; });
  on(canvas, 'pointermove', e => { if (e.isPrimary && canvas.hasPointerCapture(e.pointerId)) { const dx = e.clientX - grip[0], dy = e.clientY - grip[1]; grip = [e.clientX, e.clientY]; turn(dx * .008, dy * .006); } else if (e.pointerType === 'mouse') point(e); });
  on(canvas, 'pointerup', e => { if (e.pointerType !== 'mouse') point(e); });
  on(canvas, 'pointerleave', () => { if (picked) { mark(null); redraw(); } });
  on(canvas, 'keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const step = {ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1]}[e.key]; if (step) { e.preventDefault(); turn(...step); } });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; $('controls').disabled = true; status.textContent = 'The graphics context was lost. Reload the page to continue.'; });

  const resize = () => { const r = canvas.parentElement.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); redraw(); };
  settle(); show(); canvas.hidden = false; $('still').style.display = 'none'; $('controls').disabled = false; status.textContent = '';
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement); resize();
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });

  return () => {
    if (done) return; done = true; life.abort(); observer.disconnect(); cancelAnimationFrame(frame);
    mark(null); lamp?.dispose(); for (const m of [table, wall]) { m.geometry.dispose(); m.material.dispose(); }
    sun.shadow.dispose(); beam.shadow.dispose(); environment.dispose(); renderer.dispose(); renderer = null;
    canvas.hidden = true; $('still').style.display = ''; $('controls').disabled = true;
  };

  // Soft boxes for the metal to reflect, rendered once. No image files.
  function room() {
    const s = new T.Scene(); s.background = new T.Color(0x9fb0b2);
    for (const [w, h, x, y, z, k] of [[4, 3, -5, 4, 3, 9], [3, 6, 6, 2, 2, 6], [8, 8, 0, -5, 0, .15], [6, 1, 0, 6, -3, 3]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(k, k, k), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    const g = new T.PMREMGenerator(renderer), t = g.fromScene(s, .03); g.dispose(); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
  }
}
