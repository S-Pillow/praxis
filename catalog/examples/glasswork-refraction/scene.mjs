// Host page for GLASSWORK: the table, light, view and controls. Original Praxis code.
import * as T from 'three';
import {createGlass} from './glass.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), status = $('status');
const CLOTH = 0xe9dfca, DEFAULTS = {bend: 150, frost: 0, rainbow: 15, sun: 32}, COLORS = {clear: '#eef6f4', amber: '#e08a1e', sea: '#2f9f8a'};
const MATERIALS = [[1.02, 'air'], [1.2, 'barely there'], [1.4, 'water'], [1.6, 'window glass'], [1.95, 'crystal'], [2.3, 'very dense crystal'], [9, 'near diamond']];
let renderer = null, active = null;

export function unmount() { active?.(); active = null; }
export function mount() {
  unmount();
  try { renderer = new T.WebGLRenderer({canvas, antialias: true}); }
  catch (error) { status.textContent = 'This browser could not start WebGL2, so the diagram is shown instead.'; return unmount; }
  active = start();
  return unmount;
}
mount();

function start() {
  const lifetime = new AbortController(), on = (target, type, handler) => target.addEventListener(type, handler, {signal: lifetime.signal});
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new T.Scene(); scene.background = new T.Color(0xd9cfbb);
  const camera = new T.PerspectiveCamera(44, 1, .1, 60), environment = windowLight(); scene.environment = environment.texture; scene.environmentIntensity = .75;
  const key = new T.DirectionalLight(0xfff0d6, 2.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = .02; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, {left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 24}); scene.add(key);
  const add = (geometry, color, x, y, z, turn = 0) => { const m = new T.Mesh(geometry, new T.MeshStandardMaterial({color, roughness: .75})); m.position.set(x, y, z); m.rotation.y = turn; m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  add(new T.CylinderGeometry(9, 9, .3, 96), CLOTH, 0, -.151, 0).castShadow = false;
  const cloth = lines(); { const m = new T.Mesh(new T.CircleGeometry(8.9, 96), new T.MeshStandardMaterial({map: cloth, roughness: .85})); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); }
  // Upright shapes all round, so there is always something behind the glass to bend.
  const PAINT = [0x1f5f66, 0xc2502e, 0xe2a63a, 0x27364a, 0x7d9b76, 0xf2ead9];
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, d = 5.9 + (i % 3) * .8, h = 1.5 + (i * 7 % 5) * .62; add(i % 4 === 3 ? new T.SphereGeometry(.52, 32, 20) : i % 4 === 1 ? new T.CylinderGeometry(.3, .3, h, 32) : new T.BoxGeometry(.58, h, .58), PAINT[i * 5 % 6], Math.sin(a) * d, i % 4 === 3 ? .52 : h / 2, Math.cos(a) * d, a); }
  // Light is added up in a linear picture first, then turned into screen colors once at the end.
  const picture = new T.WebGLRenderTarget(1, 1, {type: T.HalfFloatType, samples: 4});
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({uniforms: {picture: {value: picture.texture}}, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D picture; varying vec2 at; void main() { gl_FragColor = vec4(texture2D(picture, at).rgb, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  screen.frustumCulled = false; const flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const studio = createGlass(renderer, {surface: CLOTH, light: key}), view = {yaw: .1, pitch: .42}, sun = new T.Vector3();
  scene.add(studio.object);
  const picked = name => document.querySelector(`input[name=${name}]:checked`).value;
  let frame = 0, changed = true, lost = false, disposed = false;

  function draw() {
    frame = 0;
    if (disposed || lost || document.hidden) return;
    if (changed) {
      const v = Object.fromEntries(Object.keys(DEFAULTS).map(id => [id, Number($(id).value)])), a = v.sun * Math.PI / 180;
      sun.set(Math.sin(a) * 5, 6.2, Math.cos(a) * 5 * -1); key.position.copy(sun).multiplyScalar(1.5);
      studio.set({form: picked('form'), color: COLORS[picked('color')], bend: v.bend / 100, frost: v.frost / 100, rainbow: v.rainbow / 100, });
      studio.update(); changed = false;
      $('bendOut').textContent = MATERIALS.find(([limit]) => v.bend / 100 < limit)[1]; $('frostOut').textContent = v.frost + '%'; $('rainbowOut').textContent = v.rainbow + '%'; $('sunOut').textContent = v.sun + '°';
    }
    const d = camera.aspect < 1 ? 5.4 : 4.9;
    camera.position.set(Math.sin(view.yaw) * Math.cos(view.pitch) * d, .85 + Math.sin(view.pitch) * d, Math.cos(view.yaw) * Math.cos(view.pitch) * d); camera.lookAt(0, .85, 0);
    renderer.setRenderTarget(picture); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(screen, flat);
  }
  const redraw = (light = false) => { changed ||= light; if (!disposed && !lost && !document.hidden) frame ||= requestAnimationFrame(draw); };
  for (const id of Object.keys(DEFAULTS)) on($(id), 'input', () => redraw(true));
  for (const input of document.querySelectorAll('.pick input')) on(input, 'change', () => redraw(true));
  on($('reset'), 'click', () => { for (const [id, value] of Object.entries(DEFAULTS)) $(id).value = value; for (const id of ['sphere', 'clear']) document.querySelector(`input[value=${id}]`).checked = true; Object.assign(view, {yaw: .1, pitch: .42}); redraw(true); });
  const turn = (x, y) => { view.yaw += x; view.pitch = T.MathUtils.clamp(view.pitch + y, .04, 1.4); redraw(); };
  // Firefox reports no movementX for a finger, so the distance comes from the position. A second finger is left to pinch-zoom.
  let grip = null;
  on(canvas, 'pointerdown', e => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY]; });
  on(canvas, 'pointermove', e => { if (e.isPrimary && canvas.hasPointerCapture(e.pointerId)) { const dx = e.clientX - grip[0], dy = e.clientY - grip[1]; grip = [e.clientX, e.clientY]; turn(dx * -.007, dy * .005); } });
  on(canvas, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
    const step = {ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08]}[e.key];
    if (step) { e.preventDefault(); turn(...step); }
  });
  on(document, 'visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else redraw(); });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; $('controls').disabled = true; status.textContent = 'The graphics context was lost. Reload the page to continue.'; });
  const resize = () => {
    const box = canvas.parentElement.getBoundingClientRect(), w = Math.max(1, box.width), h = Math.max(1, box.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); picture.setSize(renderer.domElement.width, renderer.domElement.height); camera.aspect = w / h; camera.fov = camera.aspect < 1 ? 56 : 44; camera.updateProjectionMatrix(); redraw();
  };
  canvas.hidden = false; $('still').style.display = 'none'; $('controls').disabled = false; status.textContent = '';
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement); resize();

  // Tall windows for the glass to reflect, drawn once. No image files.
  function windowLight() {
    const room = new T.Scene(); room.background = new T.Color(0x9c927f);
    for (const [w, h, x, y, z, k] of [[2, 5, 6, 3, 2, 9], [2, 5, 6, 3, -2, 9], [6, 3, -5, 6, 0, 2.5], [14, 14, 0, -5, 0, .55]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(k, k * .96, k * .88), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); }
    const generator = new T.PMREMGenerator(renderer), target = generator.fromScene(room, .02); generator.dispose();
    room.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return target;
  }
  // A cloth with fine lines, so bending is easy to see.
  function lines() {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
    g.fillStyle = '#e9dfca'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 36; i++) { g.fillStyle = i % 6 ? 'rgba(31,95,102,.34)' : 'rgba(168,57,31,.6)'; const at = i / 36 * 1024; g.fillRect(at, 0, i % 6 ? 1.6 : 3, 1024); g.fillRect(0, at, 1024, i % 6 ? 1.6 : 3); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return () => {
    if (disposed) return;
    disposed = true; lifetime.abort(); observer.disconnect(); cancelAnimationFrame(frame); frame = 0;
    studio.dispose(); picture.dispose(); cloth.dispose(); screen.geometry.dispose(); screen.material.dispose(); scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); key.shadow.dispose(); environment.dispose(); scene.clear(); renderer.dispose(); renderer = null;
    $('controls').disabled = true; canvas.hidden = true; $('still').style.display = ''; status.textContent = '';
  };
}
