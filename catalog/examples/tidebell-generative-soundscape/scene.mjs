// Host page for TIDEBELL: joins the instrument (score.mjs) to the picture (shore.mjs).
// Nothing makes a sound, and Tone.js is not even loaded, until a person asks.
import * as T from 'three';
import {STONES, MOODS, createRig} from './score.mjs';
import {createShore} from './shore.mjs';

const $ = id => document.getElementById(id), canvas = $('view'), TURN = 1.75, FRONT = -.2; // opens facing slightly left, clear of the title
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const FLAT = 'This browser could not start WebGL2, so the shore is not drawn. The music and the stones below still work.';
let active = null;
export function unmount() { active?.dispose(); active = null; }
export function mount() { unmount(); active = start(); return unmount; }
export const inspect = () => active?.inspect();
mount();

function start() {
  const life = new AbortController(), on = (t, type, f) => t.addEventListener(type, f, {signal: life.signal});
  const mood = () => document.querySelector('input[name=mood]:checked').value;
  let renderer = null, shore = null;
  try { renderer = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'low-power'}); }
  catch { canvas.hidden = true; } // the music, the stones and their lights still work
  if (renderer) { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.autoClear = true; shore = createShore(renderer, STONES, {mood: mood(), still: reduced.matches}); canvas.hidden = false; }

  let rig = null, loading = null, wanted = false, playing = false, muted = false, yaw = FRONT, aim = FRONT, raf = 0, last = 0, moodFade = 0, sleep = 0, lost = false, disposed = false, notes = 0;
  const say = text => { $('status').textContent = text; };
  const buttons = STONES.map((s, i) => {
    const b = document.createElement('button'), bar = document.createElement('i'), name = document.createElement('span');
    b.type = 'button'; bar.style.height = s.height * 11 + 'px'; b.append(bar, name); on(b, 'click', () => strike(i)); return b;
  });
  $('stones').replaceChildren(...buttons);
  const label = () => buttons.forEach((b, i) => { const note = MOODS[mood()].notes[STONES[i].degree].replace('b', '♭').replace('#', '♯'); b.lastChild.textContent = note; b.setAttribute('aria-label', 'Ring ' + note); });

  // Called on the frame the note is heard. Also used without audio, so every ring answers.
  const lamps = [];
  function show(i, velocity) {
    notes++; shore?.strike(i, velocity); wake();
    buttons[i].classList.add('lit'); clearTimeout(lamps[i]); lamps[i] = setTimeout(() => buttons[i].classList.remove('lit'), 450);
  }
  // First request for sound: load the library inside the click, then build the instrument.
  function instrument() {
    return loading ??= (async () => {
      if (!window.Tone) await import('./lib/Tone.js');
      await window.Tone.start();
      const made = await createRig(window.Tone, {mood: mood(), volume: $('volume').value / 100, onNote: show});
      if (disposed) { made.dispose(); throw new Error('closed'); }
      made.setMuted(muted); made.setMood(mood()); made.face(yaw); return rig = made;
    })().catch(error => { loading = null; if (!disposed) say('This browser could not start audio. The stones still light up when you ring them.'); throw error; });
  }
  const context = () => window.Tone?.getContext().rawContext;
  const rest = seconds => { clearTimeout(sleep); sleep = setTimeout(() => { if (!playing) context()?.suspend(); }, seconds * 1000); }; // idle audio costs battery
  const rouse = async () => { clearTimeout(sleep); if (context()?.state !== 'running') await window.Tone.start(); };
  async function strike(i) {
    if (muted) return show(i, .8);
    try { const r = rig || await instrument(); await rouse(); r.strike(i, .8); if (!playing) rest(9); } catch { if (!disposed) show(i, .8); }
  }
  async function play(yes) {
    wanted = yes; $('play').textContent = yes ? 'Pause' : 'Play';
    if (!yes) { if (playing) { playing = false; rig.pause(); rest(.5); } return; }
    if (!rig) say('Starting the instrument.');
    try { const r = rig || await instrument(); await rouse(); if (!wanted || disposed || playing) return; playing = true; r.play(); say(!shore ? FLAT : reduced.matches ? 'Your system asks for reduced motion, so the water stays still and stones light up instead.' : muted ? 'Playing with the sound off.' : ''); wake(); }
    catch { if (!disposed) { wanted = false; $('play').textContent = 'Play'; } }
  }
  on($('play'), 'click', () => play(!wanted));
  on($('sound'), 'click', () => { muted = !muted; $('sound').textContent = muted ? 'Sound is off' : 'Sound is on'; $('sound').setAttribute('aria-pressed', String(!muted)); rig?.setMuted(muted); });
  on($('volume'), 'input', e => rig?.setVolume(e.target.value / 100));
  for (const input of document.querySelectorAll('input[name=mood]')) on(input, 'change', () => { document.body.className = mood(); label(); rig?.setMood(mood()); shore?.setMood(mood()); if (reduced.matches) shore?.finishMood(); moodFade = 4; wake(); });

  const turn = to => { aim = T.MathUtils.clamp(to, -TURN, TURN); canvas.parentElement.classList.toggle('turned', Math.abs(aim - FRONT) > .06); if (reduced.matches) yaw = aim; rig?.face(aim); wake(); };
  let grab = null;
  const at = e => { const b = canvas.getBoundingClientRect(); return shore.pick((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); };
  on(canvas, 'pointerdown', e => { if (!e.isPrimary || e.button) return; grab = {x: e.clientX, aim, moved: false}; canvas.setPointerCapture(e.pointerId); });
  on(canvas, 'pointermove', e => {
    if (!e.isPrimary) return;
    if (!grab) { canvas.classList.toggle('over', at(e) >= 0); return; }
    const dx = e.clientX - grab.x; if (Math.abs(dx) > 5) grab.moved = true;
    if (grab.moved) { canvas.classList.add('held'); turn(grab.aim - dx / canvas.clientWidth * 1.5); }
  });
  on(canvas, 'pointerup', e => { if (!grab) return; const stone = grab.moved ? -1 : at(e); grab = null; canvas.classList.remove('held'); if (stone >= 0) strike(stone); });
  on(canvas, 'pointercancel', () => { grab = null; canvas.classList.remove('held'); });
  on(canvas, 'keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); turn(aim + (e.key === 'ArrowLeft' ? -.2 : .2)); }
  });

  function wake() { if (!raf && shore && !lost && !disposed && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } }
  function tick(time) {
    raf = 0; if (disposed || lost) return;
    const dt = Math.min(last ? (time - last) / 1000 : 1 / 60, .1); last = time;
    yaw += (aim - yaw) * (1 - Math.exp(-dt * 7)); if (Math.abs(aim - yaw) < .0005) yaw = aim; moodFade = Math.max(0, moodFade - dt);
    shore.turn(yaw); shore.step(dt, playing ? rig.level() : 0); shore.draw();
    if (playing || shore.busy() || yaw !== aim || moodFade) raf = requestAnimationFrame(tick);
  }
  let resume = false;
  on(document, 'visibilitychange', () => { if (document.hidden) { resume = wanted; cancelAnimationFrame(raf); raf = 0; play(false); } else { wake(); if (resume) play(true); } });
  on(reduced, 'change', e => { shore?.setStill(e.matches); wake(); });
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); lost = true; cancelAnimationFrame(raf); raf = 0; say('The picture stopped because the graphics context was lost. The music still works; reload to see the shore.'); });
  const resize = () => { if (lost || !shore) return; const b = canvas.parentElement.getBoundingClientRect(); renderer.setSize(Math.max(1, b.width), Math.max(1, b.height), false); shore.resize(Math.max(1, b.width), Math.max(1, b.height)); shore.draw(); };
  const observer = new ResizeObserver(resize); observer.observe(canvas.parentElement); shore?.turn(yaw); resize();
  canvas.parentElement.classList.remove('turned'); document.body.className = mood(); label(); $('controls').disabled = false;
  $('play').textContent = 'Play'; $('sound').textContent = 'Sound is on'; $('sound').setAttribute('aria-pressed', 'true');
  say(shore ? '' : FLAT);
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });

  return {
    inspect: () => ({playing, muted, notes, yaw: aim, level: rig?.level() ?? 0, audio: context()?.state ?? 'none', drawing: raf !== 0}),
    dispose() {
      if (disposed) return; disposed = true; playing = false; life.abort(); observer.disconnect(); cancelAnimationFrame(raf); clearTimeout(sleep); lamps.forEach(clearTimeout);
      rig?.dispose(); context()?.suspend(); shore?.dispose(); renderer?.dispose(); $('controls').disabled = true; canvas.hidden = true;
    },
  };
}
