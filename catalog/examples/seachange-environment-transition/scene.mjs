// Host page for SEACHANGE: choosing a place, the view and the controls. Original Praxis code.
import * as T from 'three';
import {createPassage} from './passage.mjs';
import {pacer} from '../shared-nature-kit/nature.mjs';
import {buildPlace, disposePlace, ground} from './places.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), status = $('status');
const SECONDS = 5, NAMES = ['meadow', 'sea', 'ember'], GLOW = {meadow: 0xffe9a0, sea: 0x8ffff0, ember: 0xff7a2a};
let renderer = null, active = null;

export function unmount() { active?.(); active = null; }
export function mount() {
  unmount();
  try { renderer = new T.WebGLRenderer({canvas, antialias: true}); }
  catch (error) { status.textContent = 'This browser could not start WebGL2, so the drawing is shown instead.'; return unmount; }
  active = start();
  return unmount;
}
mount();

function start() {
  const lifetime = new AbortController(), on = (target, type, handler) => target.addEventListener(type, handler, {signal: lifetime.signal});
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  const camera = new T.PerspectiveCamera(52, 1, .1, 220), passage = createPassage(), places = Object.fromEntries(NAMES.map(n => [n, passage.adopt(buildPlace(n))])), calm = matchMedia('(prefers-reduced-motion: reduce)'), shadowed = new Set();
  const view = {yaw: .5, pitch: .16}, picked = name => document.querySelector(`input[name=${name}]:checked`).value, origin = new T.Vector3(), tempo = pacer(renderer); let grip = null;
  let from = picked('place'), to = NAMES[(NAMES.indexOf(from) + 1) % 3], next = null, amount = 0, way = 0, frame = 0, last = 0, lost = false, disposed = false;

  function draw(now) {
    frame = 0;
    if (disposed || lost || document.hidden) return;
    if (way) {
      amount = T.MathUtils.clamp(amount + way * (last ? Math.min((now - last) / 1000, .1) : 0) / SECONDS, 0, 1); last = now;
      if (amount === (way > 0 ? 1 : 0)) { way = 0; if (next) { const n = next; next = null; head(n); } }
    }
    const d = camera.aspect < 1 ? 19 : 15; camera.position.set(Math.sin(view.yaw) * Math.cos(view.pitch) * d, 1.4 + Math.sin(view.pitch) * d, Math.cos(view.yaw) * Math.cos(view.pitch) * d); camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + .7); camera.lookAt(0, 1.9, 0);
    passage.set({way: picked('way'), from: origin, glow: GLOW[to]});
    // Nothing in these places moves, so each one's shadows are worked out once.
    for (const name of [amount < 1 && from, amount > 0 && to]) if (name) places[name].traverse(o => { if (o.isDirectionalLight) { o.shadow.autoUpdate = false; if (!shadowed.has(name)) { o.shadow.needsUpdate = true; shadowed.add(name); } } });
    tempo.before([places[from], places[to]], !!way || !!grip, way ? now : 0); passage.render(renderer, places[from], places[to], camera, ease(amount));
    $('change').value = amount * 100;
    if (way) redraw();
  }
  const ease = t => t * t * (3 - 2 * t), redraw = () => { if (!disposed && !lost && !document.hidden) frame ||= requestAnimationFrame(draw); };
  const mark = name => { document.querySelector(`input[value=${name}]`).checked = true; };
  // Set off toward a place. Asking for the old place midway turns back; asking for a third one waits its turn.
  function head(name) {
    if (amount > 0 && amount < 1) { if (name === from) { way = -1; next = null; } else if (name === to) { way = 1; next = null; } else { next = name; way ||= 1; } }
    else { const here = amount ? to : from; if (name === here) return; if (name === (amount ? from : to)) way = amount ? -1 : 1; else { from = here; to = name; amount = 0; way = 1; } }
    if (calm.matches) { const goal = next || (way > 0 ? to : from); if (next) { from = way > 0 ? to : from; to = next; next = null; amount = 1; } else amount = way > 0 ? 1 : 0; way = 0; mark(goal); }
    last = 0; redraw();
  }
  for (const input of document.querySelectorAll('input[name=place]')) on(input, 'change', () => head(input.value));
  for (const input of document.querySelectorAll('input[name=way]')) on(input, 'change', redraw);
  on($('change'), 'input', () => { way = 0; next = null; amount = Number($('change').value) / 100; mark(amount > .5 ? to : from); redraw(); });
  const turn = (x, y) => { view.yaw += x; view.pitch = T.MathUtils.clamp(view.pitch + y, .02, 1.2); redraw(); };
  // A tap chooses where Spread begins; a drag looks around.
  const caster = new T.Raycaster(), spot = new T.Vector2(); let moved = 0;
  // Firefox reports no movementX for a finger, so the distance comes from the position. A second finger is left to pinch-zoom.
  on(canvas, 'pointerdown', e => { if (!e.isPrimary) return; canvas.setPointerCapture(e.pointerId); grip = [e.clientX, e.clientY]; moved = 0; });
  on(canvas, 'pointermove', e => { if (e.isPrimary && canvas.hasPointerCapture(e.pointerId)) { const dx = e.clientX - grip[0], dy = e.clientY - grip[1]; grip = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 4) turn(dx * -.005, dy * .004); } });
  for (const end of ['pointerup', 'pointercancel']) on(canvas, end, e => { if (e.isPrimary) { grip = null; if (tempo.level) redraw(); } }); // sharp again once let go
  on(canvas, 'pointerup', e => {
    if (moved > 4 || way) return; const box = canvas.getBoundingClientRect(); caster.setFromCamera(spot.set((e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2), camera);
    for (let t = 1; t < 70; t += .1) { caster.ray.at(t, origin); if (origin.y < ground(origin.x, origin.z)) break; }
    if (picked('way') === 'spread' && (amount === 0 || amount === 1)) { const here = amount ? to : from, name = NAMES[(NAMES.indexOf(here) + 1) % 3]; mark(name); head(name); } else redraw();
  });
  on(canvas, 'keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
    const step = {ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06]}[e.key];
    if (step) { e.preventDefault(); turn(...step); }
  });
  on(document, 'visibilitychange', () => { last = 0; if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else redraw(); });
  on(calm, 'change', () => { if (calm.matches && way) { amount = way > 0 ? 1 : 0; way = 0; next = null; mark(amount ? to : from); redraw(); } });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; way = 0; $('controls').disabled = true; status.textContent = 'The graphics context was lost. Reload the page to continue.'; });
  const resize = () => {
    const box = canvas.parentElement.getBoundingClientRect(), w = Math.max(1, box.width), h = Math.max(1, box.height);
    tempo.size(w, h); camera.aspect = w / h; camera.fov = camera.aspect < 1 ? 62 : 52; camera.updateProjectionMatrix(); redraw();
  };
  canvas.hidden = false; $('still').style.display = 'none'; $('controls').disabled = false; status.textContent = '';
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement); resize();
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return () => {
    if (disposed) return;
    disposed = true; lifetime.abort(); observer.disconnect(); cancelAnimationFrame(frame); frame = 0;
    Object.values(places).forEach(disposePlace); renderer.dispose(); renderer = null; mark(amount > .5 ? to : from); $('change').value = 0;
    $('controls').disabled = true; canvas.hidden = true; $('still').style.display = ''; status.textContent = '';
  };
}
