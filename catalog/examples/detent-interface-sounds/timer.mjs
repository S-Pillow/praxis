// Host page for DETENT: a kitchen timer that uses ui-sound.mjs. Original Praxis code.
import {VOICES, createSounds, render} from './ui-sound.mjs';

const $ = id => document.getElementById(id), LAST = 1800, STEP = 30, FULL = 1800; // seconds; one turn is 30 minutes
const NAMES = {tick: 'Tick', press: 'Press', on: 'On', off: 'Off', done: 'Done', refuse: 'Refuse'};
let active = null;
export function unmount() { active?.(); active = null; }
export function mount() { unmount(); active = start(); return unmount; }
export let sounds = null;
mount();

function start() {
  const life = new AbortController(), on = (t, type, f) => t.addEventListener(type, f, {signal: life.signal});
  const kit = sounds = createSounds({voice: document.querySelector('input[name=voice]:checked').value, volume: $('volume').value / 100, enabled: $('sound').getAttribute('aria-checked') === 'true'});
  let left = 0, running = false, fast = $('fast').getAttribute('aria-checked') === 'true', before = 0, timer = 0, drawing = 0;
  const dial = $('dial'), message = $('message'), title = document.title;
  const clock = s => { s = Math.ceil(s - 1e-6); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const spoken = s => { s = Math.ceil(s); const m = Math.floor(s / 60), r = s % 60; return `${m} minute${m === 1 ? '' : 's'}${r ? ` ${r} seconds` : ''}`; };
  const say = (text, bad) => { message.textContent = text; message.classList.toggle('bad', !!bad); };

  let marks = '';
  for (let i = 0; i < 60; i++) { const a = i / 60 * 2 * Math.PI, big = i % 10 === 0, r = big ? 196 : i % 2 ? 224 : 214; marks += `<path d="M${Math.sin(a) * r} ${-Math.cos(a) * r}L${Math.sin(a) * 234} ${-Math.cos(a) * 234}" stroke="#17150f" stroke-width="${big ? 6 : i % 2 ? 1.5 : 3}"/>`; if (big) marks += `<text x="${Math.sin(a) * 168}" y="${-Math.cos(a) * 168 + 10}" font-size="28" fill="#17150f">${i / 2}</text>`; }
  $('marks').innerHTML = marks;
  function paint() {
    const share = left / FULL, a = share * 2 * Math.PI;
    $('wedge').setAttribute('d', share >= .9999 ? 'M0-240A240 240 0 1 1-.01-240Z' : share ? `M0 0V-240A240 240 0 ${share > .5 ? 1 : 0} 1 ${Math.sin(a) * 240} ${-Math.cos(a) * 240}Z` : '');
    $('hand').setAttribute('transform', `rotate(${share * 360})`); $('time').textContent = clock(left);
    dial.setAttribute('aria-valuenow', Math.round(left)); dial.setAttribute('aria-valuetext', spoken(left));
    $('go').textContent = running ? 'Pause' : 'Start'; document.title = running ? clock(left) + ' left' : title;
  }
  // One click per detent crossed; higher on the dial sounds slightly higher.
  function set(seconds) {
    const next = Math.min(LAST, Math.max(0, Math.round(seconds / STEP) * STEP)); if (next === left) return;
    const crossed = Math.round(next / STEP) !== Math.round(left / STEP); left = next; say(''); paint();
    if (crossed) { kit.play('tick', {pitch: .85 + .4 * left / LAST}); }
  }
  function run(yes) { running = yes; clearInterval(timer); before = performance.now(); if (yes) timer = setInterval(count, 100); paint(); }
  function count() { // measured from the clock, so a slowed background tab still ends on time
    const now = performance.now(); left = Math.max(0, left - (now - before) / 1000 * (fast ? 60 : 1)); before = now;
    if (!left) { run(false); say('Time is up.'); kit.play('done'); } else paint();
  }
  on($('go'), 'click', () => {
    if (running) { run(false); say('Paused.'); return kit.play('press'); }
    if (!left) { say('Turn the dial first. The timer is at zero.', true); dial.classList.remove('shake'); dial.getBoundingClientRect(); dial.classList.add('shake'); return kit.play('refuse'); }
    say('Running.'); run(true); kit.play('press');
  });
  on($('clear'), 'click', () => { run(false); left = 0; say('Cleared.'); paint(); kit.play('press'); });
  const flip = (id, act) => on($(id), 'click', () => { const yes = $(id).getAttribute('aria-checked') !== 'true'; $(id).setAttribute('aria-checked', String(yes)); act(yes); });
  flip('fast', yes => { fast = yes; kit.play(yes ? 'on' : 'off'); });
  flip('sound', yes => { kit.setEnabled(yes); if (yes) kit.play('on'); });
  on($('volume'), 'input', e => { kit.setVolume(e.target.value / 100); kit.play('tick'); });

  let held = null;
  const angle = e => { const b = dial.getBoundingClientRect(); return Math.atan2(e.clientX - b.left - b.width / 2, b.top + b.height / 2 - e.clientY) / (2 * Math.PI) * FULL; };
  on(dial, 'pointerdown', e => { if (!e.isPrimary || e.button) return; dial.setPointerCapture(e.pointerId); dial.classList.add('held'); if (running) run(false); held = {at: angle(e), value: left}; });
  on(dial, 'pointermove', e => { if (!held || !e.isPrimary) return; const at = angle(e); let d = at - held.at; if (d > FULL / 2) d -= FULL; if (d < -FULL / 2) d += FULL; held.at = at; held.value = Math.min(LAST, Math.max(0, held.value + d)); set(held.value); });
  for (const type of ['pointerup', 'pointercancel']) on(dial, type, () => { held = null; dial.classList.remove('held'); });
  on(dial, 'keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const to = {ArrowUp: left + STEP, ArrowRight: left + STEP, ArrowDown: left - STEP, ArrowLeft: left - STEP, PageUp: left + 300, PageDown: left - 300, Home: 0, End: LAST}[e.key];
    if (to === undefined) return; e.preventDefault(); if (running) run(false); set(to);
  });

  const cards = Object.entries(NAMES).map(([name, text]) => { const b = document.createElement('button'), c = document.createElement('canvas'); b.type = 'button'; b.setAttribute('aria-label', 'Play ' + text); c.width = 300; c.height = 88; c.setAttribute('aria-hidden', 'true'); b.append(text, c); on(b, 'click', () => kit.play(name)); return [name, b, c]; });
  $('list').replaceChildren(...cards.map(c => c[1]));
  // The drawings are the real sounds, rendered silently and measured. Width covers 0.9 seconds.
  async function draw() {
    const turn = ++drawing, voice = kit.state.voice; if (!globalThis.OfflineAudioContext) return;
    for (const [name, , canvas] of cards) {
      const wave = await render(VOICES[voice][name], {sampleRate: 22050}); if (turn !== drawing) return;
      const g = canvas.getContext('2d'), span = 22050 * .9 / 100; g.clearRect(0, 0, 300, 88); g.fillStyle = '#17150f';
      for (let i = 0; i < 100; i++) { let top = 0; for (let k = Math.floor(i * span); k < (i + 1) * span && k < wave.length; k++) top = Math.max(top, Math.abs(wave[k])); const h = Math.max(2, Math.sqrt(Math.min(1, top)) * 84); g.fillRect(i * 3, 44 - h / 2, 2, h); }
    }
  }
  for (const input of document.querySelectorAll('input[name=voice]')) on(input, 'change', () => { kit.setVoice(input.value); draw(); kit.play('press'); });
  paint(); draw();
  return () => { life.abort(); clearInterval(timer); drawing++; kit.close(); document.title = title; dial.classList.remove('shake', 'held'); };
}
