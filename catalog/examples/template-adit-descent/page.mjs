// Joins the page to the place: scrolling, the depth gauge and drawing only when something changed. Original Praxis code.
import * as T from 'three';
import {createJourney, place, linger} from './journey.mjs';
import {buildMine} from './mine.mjs';

const $ = id => document.getElementById(id), root = document.documentElement, canvas = $('view'), chapters = [...document.querySelectorAll('[data-stop]')], links = [...document.querySelectorAll('#gauge a')], calm = matchMedia('(prefers-reduced-motion: reduce)');
let active = null;
export function unmount() { active?.(); active = null; }
export function mount() {
  unmount(); let renderer;
  try { renderer = new T.WebGLRenderer({canvas, antialias: true}); } catch { return unmount; } // the page keeps its drawn background
  active = start(renderer); return unmount;
}
mount();

function start(renderer) {
  const lifetime = new AbortController(), on = (target, type, handler, more) => target.addEventListener(type, handler, {signal: lifetime.signal, ...more});
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const camera = new T.PerspectiveCamera(50, 1, .08, 400), mine = buildMine(), journey = createJourney(mine.stops), sway = {x: 0, y: 0, tx: 0, ty: 0};
  let marks = [], end = 0, frame = 0, last = 0, lost = false, disposed = false, shown = -1, sharp = 1.75, slow = 0;

  const hidden = () => document.hidden || lost || disposed || scrollY >= end - 1; // the visitor information covers the view completely
  const redraw = () => { if (!hidden()) frame ||= requestAnimationFrame(draw); };
  function draw(now) {
    frame = 0; if (hidden()) return;
    const dt = last ? Math.min((now - last) / 1000, .1) : 1 / 60; last = now;
    let moving = false;
    if (calm.matches) { journey.aim(Math.round(place(scrollY, marks))); journey.jump(); sway.x = sway.y = 0; }
    else {
      journey.aim(linger(place(scrollY, marks))); moving = journey.tick(dt);
      for (const k of ['x', 'y']) { sway[k] += (sway['t' + k] - sway[k]) * (1 - Math.exp(-dt * 4)); if (Math.abs(sway['t' + k] - sway[k]) < .0004) sway[k] = sway['t' + k]; else moving = true; }
    }
    journey.pose(camera, sway); mine.light(camera.position.y); if (mine.draw) mine.draw(renderer, camera); else renderer.render(mine.scene, camera);
    // A graphics card that cannot keep up gets fewer pixels, never fewer than one for each CSS pixel.
    slow = moving && dt > .03 ? slow + 1 : 0; if (slow > 12 && sharp > 1 && devicePixelRatio > 1) { slow = 0; sharp = Math.max(1, Math.min(sharp, devicePixelRatio) * .8); measure(); }
    if (moving) redraw(); else last = 0;
  }
  // The gauge follows the page itself, not the camera, so it is right even when nothing is drawn.
  function gauge() {
    const at = place(scrollY, marks), i = Math.floor(at), depth = n => Number(chapters[Math.min(n, chapters.length - 1)].dataset.depth);
    $('depth').textContent = Math.round(depth(i) + (depth(i + 1) - depth(i)) * (at - i)); root.style.setProperty('--at', at / (chapters.length - 1));
    const here = Math.round(at); if (here !== shown) { shown = here; links.forEach((a, n) => n === here ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')); }
    root.classList.toggle('arrived', scrollY > end - innerHeight * .4);
  }
  const measure = () => {
    const h = innerHeight, tops = chapters.map(c => { const b = c.getBoundingClientRect(); return b.top + scrollY + b.height / 2 - h / 2; }); marks = tops.map(t => Math.max(0, t)); end = $('visit').getBoundingClientRect().top + scrollY;
    const w = root.clientWidth; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, sharp)); renderer.setSize(w, canvas.clientHeight || h, false); const ch = canvas.clientHeight || h; camera.aspect = w / ch; camera.fov = camera.aspect < 1 ? 66 : 50;
    // Wide screens: the words sit on the left, so the middle of the view moves right. Tall ones: up.
    if (camera.aspect > 1.1) camera.setViewOffset(w, ch, -w * .17, 0, w, ch); else camera.setViewOffset(w, ch, 0, ch * .16, w, ch);
    camera.updateProjectionMatrix(); gauge(); redraw();
  };
  on(window, 'scroll', () => { gauge(); redraw(); }, {passive: true});
  on(window, 'pointermove', e => { if (e.pointerType !== 'mouse' || calm.matches) return; sway.tx = (e.clientX / innerWidth - .5) * .09; sway.ty = (e.clientY / innerHeight - .5) * .06; redraw(); }, {passive: true});
  on(document, 'visibilitychange', () => { last = 0; redraw(); }); on(calm, 'change', redraw);
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; root.classList.remove('live'); });
  on(canvas, 'webglcontextrestored', () => mount());
  root.classList.add('live');
  const observer = new ResizeObserver(measure); observer.observe(document.body); on(window, 'resize', measure); measure(); journey.jump();
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return () => { if (disposed) return; disposed = true; lifetime.abort(); observer.disconnect(); cancelAnimationFrame(frame); mine.dispose(); renderer.dispose(); root.classList.remove('live', 'arrived'); };
}
