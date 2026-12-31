// Host page for DOORWAY: walking, looking and the controls. Original Praxis code.
import * as T from 'three';
import {createDoorway} from './doorway.mjs';
import {pacer} from '../shared-nature-kit/nature.mjs';
import {buildWorld, disposeWorld, doorStone} from './worlds.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), status = $('status');
const START = 9, END = -9, EYE = 1.65, SECONDS = 9;
let renderer = null, active = null;

export function unmount() { active?.(); active = null; }
export function mount() {
  unmount();
  try { renderer = new T.WebGLRenderer({canvas, antialias: false}); /* the doorway smooths its own edges */ }
  catch (error) { status.textContent = 'This browser could not start WebGL2, so the diagram is shown instead.'; return unmount; }
  active = start();
  return unmount;
}
mount();

function start() {
  const lifetime = new AbortController(), on = (target, type, handler) => target.addEventListener(type, handler, {signal: lifetime.signal});
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const camera = new T.PerspectiveCamera(55, 1, .02, 90), doorway = createDoorway(renderer, {material: doorStone()}), home = doorway.shadowIn(buildWorld('winter'));
  const picked = () => document.querySelector('input[name=world]:checked').value;
  let name = picked(), away = doorway.shadowIn(buildWorld(name)), frame = 0, last = 0, walking = false, lost = false, disposed = false, place = Number($('walk').value);
  const look = {yaw: 0, pitch: 0}, tempo = pacer(renderer, {cap: matchMedia('(max-width: 600px)').matches ? 1.5 : 2}); let grip = null;

  function draw(now) {
    frame = 0;
    if (disposed || lost || document.hidden) return;
    if (walking) {
      place = Math.min(1000, place + (last ? Math.min((now - last) / 1000, .1) : 0) * 1000 / SECONDS); last = now; $('walk').value = place;
      if (place >= 1000) walk(false);
    }
    camera.position.set(0, EYE, T.MathUtils.lerp(START, END, place / 1000));
    camera.rotation.set(look.pitch, look.yaw, 0, 'YXZ'); camera.updateMatrixWorld();
    doorway.softness = Number($('soft').value) / 100;
    tempo.before([home, away], walking || !!grip, walking ? now : 0); doorway.render(home, away, camera);
    const through = camera.position.z < .08;
    $('whereOut').textContent = through ? 'in the ' + {meadow: 'meadow', desert: 'desert', night: 'night wood'}[name] : 'in the snow';
    if (walking) redraw();
  }
  const redraw = () => { if (!disposed && !lost && !document.hidden) frame ||= requestAnimationFrame(draw); };
  function walk(go) {
    walking = go; last = 0; if (go && place >= 1000) place = 0;
    $('motion').textContent = go ? 'Pause' : 'Walk through'; redraw();
  }
  on($('walk'), 'input', () => { if (walking) walk(false); place = Number($('walk').value); redraw(); });
  on($('soft'), 'input', redraw);
  on($('motion'), 'click', () => walk(!walking));
  on($('turn'), 'click', () => { look.yaw += Math.PI; redraw(); });
  for (const input of document.querySelectorAll('input[name=world]')) on(input, 'change', () => {
    if (picked() === name) return;
    doorway.object.removeFromParent(); disposeWorld(away); name = picked(); away = doorway.shadowIn(buildWorld(name)); redraw();
  });
  const turn = (x, y) => { look.yaw += x; look.pitch = T.MathUtils.clamp(look.pitch + y, -1.2, 1.2); redraw(); };
  const stride = d => { if (walking) walk(false); place = T.MathUtils.clamp(place + d * (Math.cos(look.yaw) < 0 ? -1 : 1), 0, 1000); $('walk').value = place; redraw(); };
  // Firefox reports no movementX for a finger, so the distance comes from the position. A second finger is left to pinch-zoom.
  on(canvas, 'pointerdown', e => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY]; });
  on(canvas, 'pointermove', e => { if (e.isPrimary && canvas.hasPointerCapture(e.pointerId)) { const dx = e.clientX - grip[0], dy = e.clientY - grip[1]; grip = [e.clientX, e.clientY]; turn(dx * .004, dy * .003); } });
  for (const end of ['pointerup', 'pointercancel']) on(canvas, end, e => { if (e.isPrimary) { grip = null; if (tempo.level) redraw(); } }); // sharp again once let go
  on(canvas, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
    const act = {ArrowUp: () => stride(25), ArrowDown: () => stride(-25), ArrowLeft: () => turn(.12, 0), ArrowRight: () => turn(-.12, 0)}[e.key];
    if (act) { e.preventDefault(); act(); }
  });
  on(document, 'visibilitychange', () => { last = 0; if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else redraw(); });
  on(matchMedia('(prefers-reduced-motion: reduce)'), 'change', e => { if (e.matches && walking) walk(false); });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; walking = false; $('controls').disabled = true; status.textContent = 'The graphics context was lost. Reload the page to continue.'; });
  const resize = () => {
    const box = canvas.parentElement.getBoundingClientRect(), w = Math.max(1, box.width), h = Math.max(1, box.height);
    tempo.size(w, h);
    camera.aspect = w / h; camera.fov = camera.aspect < 1 ? 68 : 55; camera.updateProjectionMatrix(); redraw();
  };
  canvas.hidden = false; $('still').style.display = 'none'; $('controls').disabled = false; status.textContent = '';
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement); resize();

  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return () => {
    if (disposed) return;
    disposed = true; lifetime.abort(); observer.disconnect(); cancelAnimationFrame(frame); frame = 0;
    doorway.dispose(); disposeWorld(home); disposeWorld(away); renderer.dispose(); renderer = null;
    $('controls').disabled = true; canvas.hidden = true; $('still').style.display = ''; $('motion').textContent = 'Walk through'; status.textContent = '';
  };
}
