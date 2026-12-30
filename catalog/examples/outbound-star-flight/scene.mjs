// The page: scrolling, the button that scrolls for you, star names and the distance. The flight itself is flight.mjs.
import * as T from 'three';
import {createStarFlight} from './flight.mjs';

const $ = id => document.getElementById(id), root = document.documentElement, canvas = $('view'), sections = [...document.querySelectorAll('main section')], calm = matchMedia('(prefers-reduced-motion: reduce)');
const STEMS = {Bellatrix: -1, Betelgeuse: -2, Alnilam: -1, Saiph: 1, Rigel: 2}; // which side of the line each name goes, and how far
const FLIGHT = 40; // seconds for the button to scroll the whole way
let active = null;
export function unmount() { active?.(); active = null; }
export function mount() {
  unmount(); let renderer;
  try { renderer = new T.WebGLRenderer({canvas, antialias: true}); } catch { return unmount; } // the words stay readable over a still sky
  active = start(renderer); return unmount;
}
mount();

function start(renderer) {
  const lifetime = new AbortController(), on = (target, type, handler, more) => target.addEventListener(type, handler, {signal: lifetime.signal, ...more});
  const small = Math.min(innerWidth, innerHeight) < 600, scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, .06, 60), flight = createStarFlight({small}), sway = {x: 0, y: 0, tx: 0, ty: 0}, spot = new T.Vector3();
  scene.background = new T.Color(0x05070f); scene.add(flight.object);
  let marks = [], frame = 0, last = 0, now = null, wide = 1, high = 1, tall = false, lost = false, over = false, flying = null;
  const labels = ['Betelgeuse', 'Bellatrix', 'Alnilam', 'Rigel', 'Saiph', 'home'].map(name => { const el = document.createElement('span'), far = document.createElement('i'), home = name === 'home'; el.textContent = home ? 'Home' : name; if (!home) far.textContent = `${flight.names[name].toLocaleString('en')} light-years`; el.append(far); $('names').append(el); return {name, el, far, home}; });

  // Scroll position to stops: 1.5 is halfway between the second section and the third. It lingers near each.
  function reader() {
    const y = scrollY; let at = marks.length - 1;
    if (y <= marks[0]) at = 0; else for (let i = 1; i < marks.length; i++) if (y < marks[i]) { at = i - 1 + (y - marks[i - 1]) / (marks[i] - marks[i - 1]); break; }
    if (calm.matches) return Math.round(at);
    const i = Math.floor(at), t = at - i; return i + t + (t * t * t * (t * (6 * t - 15) + 10) - t) * .55;
  }
  const redraw = () => { if (!document.hidden && !lost && !over) frame ||= requestAnimationFrame(draw); };
  function draw(time) {
    frame = 0; if (document.hidden || lost || over) return;
    const dt = last ? Math.min(Math.max(0, time - last) / 1000, .1) : 1 / 60; last = time; let moving = false;
    if (flying !== null) { flying = Math.min(marks.at(-1), flying + marks.at(-1) * dt / FLIGHT); scrollTo(0, flying); moving = true; if (flying >= marks.at(-1)) land(); }
    const aim = reader();
    if (calm.matches) { now = aim; sway.x = sway.y = 0; }
    else {
      now += (aim - now) * (1 - Math.exp(-dt * 5)); if (Math.abs(aim - now) < .0004) now = aim; else moving = true;
      for (const k of ['x', 'y']) { sway[k] += (sway['t' + k] - sway[k]) * (1 - Math.exp(-dt * 4)); if (Math.abs(sway['t' + k] - sway[k]) < .0003) sway[k] = sway['t' + k]; else moving = true; }
    }
    const s = flight.set(camera, now, {tall, fov: tall ? 64 : 50, sway}); renderer.render(scene, camera); name(s); dial(s);
    if (moving) redraw(); else last = 0;
  }
  // From home the names sit beside their stars. From the side they stand on stems, with distances.
  function name(s) {
    const spread = s.side > .55;
    for (const l of labels) {
      const stem = STEMS[l.name] || 0, seen = l.home ? s.home : spread ? s.names : l.name === 'Alnilam' || s.side > .02 ? 0 : s.names;
      if (seen <= .01) { if (l.on) { l.el.style.opacity = 0; l.on = false; } continue; }
      flight.where(l.name, spot).project(camera); const x = (spot.x * .5 + .5) * wide, y = (-spot.y * .5 + .5) * high; l.far.hidden = !spread; let kind = '', px, py;
      const stems = spread && !tall && !l.home, reach = Math.abs(stem) * Math.min(56, high * .075) - (high < 560 ? 18 : 26); if (stems) kind = stem < 0 ? 'up' : 'down'; if (l.home) kind = s.far < .3 && !tall ? 'home under' : 'home';
      l.el.className = kind; l.el.style.setProperty('--stem', `${reach}px`); const w = l.el.offsetWidth, h = l.el.offsetHeight;
      if (l.home) { px = x - 9; py = y - h / 2; }
      else if (stems) { px = x; if (x + w > wide - 8) { px = x - w; l.el.className += ' end'; } py = stem < 0 ? y - reach - h : y + reach; }
      else { const flip = x + 14 + w > wide - 8 || (spread ? stem < 0 : l.name === 'Betelgeuse' || l.name === 'Saiph'); px = flip ? Math.max(4, x - w - 14) : x + 14; py = y - h / 2; }
      l.on = true; l.el.style.opacity = spot.z > 1 ? 0 : seen; l.el.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
    }
  }
  const big = $('dial').firstElementChild, little = $('dial').lastElementChild, write = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  function dial(s) { const ly = flight.distance, step = 10 ** Math.max(1, Math.floor(Math.log10(Math.max(ly, 10))) - 1); write(big, s.side > 0 ? (Math.round(ly / step) * step).toLocaleString('en') : '0'); write(little, 'light-years from home'); }

  const button = $('fly'), land = () => { flying = null; button.textContent = 'Fly for me'; };
  on(button, 'click', () => { if (flying !== null) return land(); flying = scrollY >= marks.at(-1) - 2 ? 0 : scrollY; button.textContent = 'Stop here'; redraw(); });
  for (const type of ['wheel', 'touchstart', 'keydown']) on(window, type, e => { if (flying !== null && e.target !== button) land(); }, {passive: true}); // any scrolling of your own takes over
  function measure() {
    marks = sections.map(c => { const b = c.getBoundingClientRect(); return Math.max(0, b.top + scrollY + b.height / 2 - innerHeight / 2); });
    const w = root.clientWidth, h = canvas.clientHeight || innerHeight, ratio = Math.min(devicePixelRatio || 1, small ? 2 : 1.75);
    if (w !== wide || h !== high || ratio !== renderer.getPixelRatio()) { wide = w; high = h; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); }
    camera.aspect = w / h; tall = camera.aspect < 1.1; if (tall) camera.setViewOffset(w, h, 0, h * (h < 700 ? .19 : .13), w, h); else camera.setViewOffset(w, h, -w * .17, 0, w, h); // the words take the left, or the bottom
    flight.resize(w, h, ratio); now ??= reader(); redraw();
  }
  on(window, 'scroll', redraw, {passive: true}); on(window, 'resize', measure); on(document, 'visibilitychange', () => { last = 0; redraw(); }); on(calm, 'change', () => { land(); redraw(); });
  on(window, 'pointermove', e => { if (e.pointerType !== 'mouse' || calm.matches) return; sway.tx = (e.clientX / innerWidth - .5) * .1; sway.ty = (e.clientY / innerHeight - .5) * .06; redraw(); }, {passive: true});
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; land(); root.classList.remove('live'); }); on(canvas, 'webglcontextrestored', () => mount());
  root.classList.add('live'); const observer = new ResizeObserver(measure); observer.observe(document.body); measure();
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return () => { over = true; land(); lifetime.abort(); observer.disconnect(); cancelAnimationFrame(frame); $('names').replaceChildren(); flight.dispose(); renderer.dispose(); root.classList.remove('live'); };
}
