// Host page for NAVE: the sun, the walk and the controls. Original Praxis code.
import * as T from 'three';
import {createShafts} from './shafts.mjs';
import {buildHall} from './hall.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), status = $('status');
const BOUNCE = {sea: [0x6f9ec4, 0x3f6f78], fire: [0xb98a78, 0x8a4a2c], clear: [0xa9a69c, 0x8a7a60]};
const DEFAULTS = {walk: 12, sun: 40, dust: 45}, DAY = 40; // seconds for the sun to cross
let renderer = null, active = null;

export function unmount() { active?.(); active = null; }
export function mount() {
  unmount();
  try { renderer = new T.WebGLRenderer({canvas, antialias: false}); }
  catch (error) { status.textContent = 'This browser could not start WebGL2, so the drawing is shown instead.'; return unmount; }
  active = start();
  return unmount;
}
mount();

function start() {
  const lifetime = new AbortController(), on = (target, type, handler) => target.addEventListener(type, handler, {signal: lifetime.signal});
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(62, 1, .05, 80), room = buildHall(); scene.background = new T.Color(0x05060a);
  // A far, narrow spotlight stands in for the sun: its rays are nearly parallel, and it can carry colored light.
  const sun = new T.SpotLight(0xffe2b8, 9, 0, .36, 0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.near = 25; sun.shadow.camera.far = 85; sun.shadow.bias = -.0004; sun.shadow.normalBias = .012;
  const fill = new T.HemisphereLight(0x8fa3c4, 0x6b4f3a, 1.6); scene.add(room.hall, sun, sun.target, fill); sun.target.position.set(0, 3, 0);
  const air = createShafts(renderer, scene, sun), look = {yaw: 0, pitch: 0}, picked = () => document.querySelector('input[name=glass]:checked').value;
  let frame = 0, last = 0, clock = 0, moving = false, light = true, dirty = true, glass = '', lost = false, disposed = false;

  function place() {
    const v = Object.fromEntries(Object.keys(DEFAULTS).map(id => [id, Number($(id).value)]));
    if (light) {
      // Morning to late afternoon: the sun swings along the hall, highest at midday.
      const day = v.sun / 100, along = (day - .5) * 1.5, high = .5 + .32 * Math.sin(day * Math.PI), low = 1 - Math.sin(day * Math.PI);
      sun.position.set(Math.cos(high) * Math.cos(along), Math.sin(high), Math.cos(high) * Math.sin(along)).multiplyScalar(52).add(sun.target.position); sun.color.setRGB(1, .86 - low * .2, .66 - low * .34);
      if (glass !== picked()) { glass = picked(); room.glaze(glass); fill.color.set(BOUNCE[glass][0]); fill.groundColor.set(BOUNCE[glass][1]); }
      room.glow(1.5, .34); air.updateLight(); light = false;
    }
    air.set({dust: (v.dust / 100) ** 2 * .1, swirl: .9, time: clock});
    camera.position.set(-2.4, 1.7, T.MathUtils.lerp(13.4, -13, v.walk / 100)); camera.rotation.set(.2 + look.pitch, -.42 + look.yaw, 0, 'YXZ');
    $('sunOut').textContent = v.sun < 20 ? 'early morning' : v.sun < 42 ? 'morning' : v.sun < 58 ? 'midday' : v.sun < 80 ? 'afternoon' : 'evening'; $('dustOut').textContent = v.dust < 5 ? 'clean air' : v.dust < 35 ? 'a little' : v.dust < 70 ? 'dusty' : 'thick smoke';
  }
  function draw(now) {
    frame = 0;
    if (disposed || lost || document.hidden) return;
    if (moving) {
      const dt = last ? Math.min((now - last) / 1000, .1) : 0; last = now; clock += dt; day = Math.min(100, day + dt * 100 / DAY); $('sun').value = day; light = dirty = true;
      if (day >= 100) move(false);
    }
    if (dirty) place(); air.render(camera, dirty); dirty = false;
    if (moving || !air.settled) frame = requestAnimationFrame(draw);
  }
  let day = 0;
  const redraw = (sunMoved = false) => { dirty = true; light ||= sunMoved; if (!disposed && !lost && !document.hidden) frame ||= requestAnimationFrame(draw); };
  const move = go => { moving = go; last = 0; day = Number($('sun').value); if (go && day >= 100) day = 0; $('motion').textContent = go ? 'Stop the sun' : 'Let the day pass'; redraw(); };
  on($('walk'), 'input', () => redraw()); on($('dust'), 'input', () => redraw()); on($('sun'), 'input', () => { if (moving) move(false); redraw(true); });
  for (const input of document.querySelectorAll('input[name=glass]')) on(input, 'change', () => redraw(true));
  on($('motion'), 'click', () => move(!moving));
  const turn = (x, y) => { look.yaw += x; look.pitch = T.MathUtils.clamp(look.pitch + y, -1.2, 1.2); redraw(); };
  const stride = d => { $('walk').value = Number($('walk').value) + d * (Math.cos(look.yaw) < 0 ? -1 : 1); redraw(); };
  // Firefox reports no movementX for a finger, so the distance comes from the position. A second finger is left to pinch-zoom.
  let grip = null;
  on(canvas, 'pointerdown', e => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY]; });
  on(canvas, 'pointermove', e => { if (e.isPrimary && canvas.hasPointerCapture(e.pointerId)) { const dx = e.clientX - grip[0], dy = e.clientY - grip[1]; grip = [e.clientX, e.clientY]; turn(dx * .003, dy * .003); } });
  on(canvas, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
    const act = {ArrowUp: () => stride(3), ArrowDown: () => stride(-3), ArrowLeft: () => turn(.1, 0), ArrowRight: () => turn(-.1, 0)}[e.key];
    if (act) { e.preventDefault(); act(); }
  });
  on(document, 'visibilitychange', () => { last = 0; if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else redraw(); });
  on(matchMedia('(prefers-reduced-motion: reduce)'), 'change', e => { if (e.matches && moving) move(false); });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; moving = false; $('controls').disabled = true; status.textContent = 'The graphics context was lost. Reload the page to continue.'; });
  const resize = () => {
    const box = canvas.parentElement.getBoundingClientRect(), w = Math.max(1, box.width), h = Math.max(1, box.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setSize(w, h, false); air.setSize(renderer.domElement.width, renderer.domElement.height);
    camera.aspect = w / h; camera.fov = camera.aspect < 1 ? 78 : 62; camera.updateProjectionMatrix(); redraw();
  };
  canvas.hidden = false; $('still').style.display = 'none'; $('controls').disabled = false; status.textContent = '';
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement); resize();
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return () => {
    if (disposed) return;
    disposed = true; lifetime.abort(); observer.disconnect(); cancelAnimationFrame(frame); frame = 0;
    air.dispose(); room.dispose(); sun.shadow.dispose(); scene.clear(); renderer.dispose(); renderer = null;
    $('controls').disabled = true; canvas.hidden = true; $('still').style.display = ''; $('motion').textContent = 'Let the day pass'; status.textContent = '';
  };
}
