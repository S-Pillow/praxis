// Host page for PRESSING: chooses a sound, listens and prints. Original Praxis code.
import {createTap, makeGroove, toWav} from './listen.mjs';
import {createPrint, INK} from './print.mjs';

const $ = id => document.getElementById(id), player = $('player'), view = $('view'), MIC_SECONDS = 180;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let active = null;
export function unmount() { active?.dispose(); active = null; }
export function mount() { unmount(); active = start(); return unmount; }
export const inspect = () => active?.inspect();
mount();

function start() {
  const life = new AbortController(), on = (t, type, f) => t.addEventListener(type, f, {signal: life.signal});
  const print = createPrint(), g = view.getContext('2d');
  let context = null, tap = null, gain = null, element = null, micNode = null, stream = null, address = '', kind = '', name = '', raf = 0, last = 0, spent = 0, heard = null, job = 0, disposed = false;
  const say = text => { $('status').textContent = text; };
  const mark = which => { kind = which; $('groove').setAttribute('aria-pressed', String(which === 'groove')); $('mic').setAttribute('aria-pressed', String(which === 'mic')); $('fileLabel').classList.toggle('on', which === 'file'); };
  const loudness = () => { const v = $('volume').value / 100; return v * v; };

  // Runs inside a click. The song goes to the speakers; the microphone goes only to the analyser.
  async function audio() {
    if (!context) {
      const Context = window.AudioContext || window.webkitAudioContext; if (!Context) throw new Error('This browser cannot analyse sound.');
      context = new Context(); tap = createTap(context); gain = context.createGain(); gain.gain.value = loudness();
      element = context.createMediaElementSource(player); element.connect(gain).connect(context.destination);
    }
    if (context.state !== 'running') await context.resume();
  }
  function release() { // let go of whatever was sounding, including the microphone light
    cancelAnimationFrame(raf); raf = 0; player.pause(); stream?.getTracks().forEach(t => t.stop()); stream = null; micNode?.disconnect(); micNode = null;
    if (tap) try { element.disconnect(tap.node); } catch { /* was not connected */ }
    if (address) { URL.revokeObjectURL(address); address = ''; }
  }
  const live = () => kind === 'mic' ? !!stream && context.state === 'running' : !!kind && !player.paused && !player.ended;
  function buttons() { $('play').disabled = !kind; $('play').textContent = live() ? 'Pause' : 'Play'; $('stop').disabled = !kind; $('save').disabled = !print.strokes; }
  function begin(seconds, title) { name = title; spent = 0; last = 0; heard = null; tap = createTap(context); print.begin(seconds); view.setAttribute('aria-label', 'A spiral print of ' + title + ', growing while it plays.'); }

  async function song(which, blob, title) {
    const mine = ++job; release(); mark('');
    try {
      await audio(); if (mine !== job || disposed) return;
      address = URL.createObjectURL(await blob()); if (mine !== job || disposed) return;
      player.src = address;
      await new Promise((yes, no) => { player.onloadedmetadata = yes; player.onerror = () => no(new Error('This browser could not read that file as sound. Try an MP3, M4A or WAV file.')); });
      if (mine !== job || disposed) return;
      mark(which); begin(Number.isFinite(player.duration) ? player.duration : MIC_SECONDS, title); element.connect(tap.node); await player.play(); say('Printing ' + title + '.'); go();
    } catch (error) { if (mine === job && !disposed) { release(); mark(''); say(error.message); } }
    if (!disposed) buttons();
  }
  async function microphone() {
    const mine = ++job; release(); mark(''); buttons();
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('The microphone needs a secure page: https or localhost.');
      say('Waiting for permission to use the microphone.');
      const got = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}}); // speech clean-up would erase music
      if (mine !== job || disposed) return got.getTracks().forEach(t => t.stop());
      stream = got; await audio(); mark('mic'); begin(MIC_SECONDS, 'what the microphone hears'); micNode = context.createMediaStreamSource(stream); micNode.connect(tap.node);
      stream.getTracks()[0].addEventListener('ended', () => { if (stream === got) stop('The microphone was turned off.'); });
      say('Listening for up to three minutes. The microphone is not played back or recorded.'); go();
    } catch (error) { if (mine === job && !disposed) { release(); mark(''); say(error.name === 'NotAllowedError' ? 'The microphone was not allowed, so nothing is being heard. You can still play the groove or a file.' : error.name === 'NotFoundError' ? 'No microphone was found.' : error instanceof DOMException ? 'The microphone could not be started. Another program may be using it.' : error.message); } }
    if (!disposed) buttons();
  }
  function stop(text = 'Stopped. The print so far is kept.') { job++; release(); mark(''); heard = null; draw(); buttons(); say(text); context?.suspend(); }
  async function toggle() {
    if (kind === 'mic') { if (live()) { await context.suspend(); say('Paused. The microphone stays connected until you press Stop.'); } else { await context.resume(); say('Listening.'); go(); } }
    else if (live()) player.pause(); else { if (player.ended) begin(player.duration, name), element.connect(tap.node); await context.resume(); await player.play(); say('Printing ' + name + '.'); go(); }
    buttons();
  }

  function go() { if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(tick); } }
  function tick(time) {
    raf = 0; if (disposed || !live()) return draw();
    const dt = Math.min(last ? (time - last) / 1000 : 1 / 60, .25); last = time; spent += dt;
    heard = tap.hear(dt); print.add(kind === 'mic' ? spent : player.currentTime, heard); draw(); if ($('save').disabled) buttons();
    if (kind === 'mic' && print.full) return stop('The sheet is full. Save it or start another.');
    raf = requestAnimationFrame(tick);
  }
  // The sheet, plus a label in the middle that answers the sound and a needle at the current time.
  function draw() {
    const s = view.width, m = s / 2; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = INK.paper; g.fillRect(0, 0, s, s);
    if (print.strokes || kind) g.drawImage(print.canvas, 0, 0, s, s); else { g.strokeStyle = '#c4c7cf'; g.lineWidth = s / 900; for (let i = 0; i < 13; i++) { g.beginPath(); g.arc(m, m, s * (.472 - i * .0259), 0, 7); g.stroke(); } }
    const quiet = reduced.matches || !heard, beat = quiet ? 0 : heard.pulse, bass = quiet ? 0 : heard.bands[0];
    g.fillStyle = INK.blue; g.beginPath(); g.arc(m, m, s * (.082 + .018 * bass), 0, 7); g.fill(); g.fillStyle = INK.red; g.beginPath(); g.arc(m, m, s * (.04 + .022 * beat), 0, 7); g.fill(); g.fillStyle = INK.paper; g.beginPath(); g.arc(m, m, s * .008, 0, 7); g.fill();
    if (kind && live()) { const p = print.place(kind === 'mic' ? spent : player.currentTime); g.fillStyle = INK.key; g.beginPath(); g.arc(m + Math.cos(p.angle) * p.radius * s, m + Math.sin(p.angle) * p.radius * s, s * .009, 0, 7); g.fill(); }
  }

  on($('groove'), 'click', () => { say('Preparing the groove.'); song('groove', () => makeGroove().then(toWav), 'the built-in groove'); });
  on($('file'), 'change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) song('file', () => f, f.name); });
  on($('mic'), 'click', microphone); on($('play'), 'click', () => toggle().catch(error => say(error.message))); on($('stop'), 'click', () => stop());
  on($('volume'), 'input', () => gain?.gain.setTargetAtTime(loudness(), context.currentTime, .02));
  on($('save'), 'click', () => print.canvas.toBlob(blob => { const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = 'pressing.png'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); say('Saved as pressing.png.'); }));
  for (const type of ['dragover', 'dragleave', 'drop']) on($('sheet'), type, e => { e.preventDefault(); $('sheet').classList.toggle('over', type === 'dragover'); const f = type === 'drop' && e.dataTransfer.files[0]; if (f) song('file', () => f, f.name); });
  on(player, 'ended', () => { heard = null; draw(); buttons(); view.setAttribute('aria-label', 'The finished spiral print of ' + name + '.'); say('Finished. Save the print or play it again.'); });
  on(player, 'pause', () => { if (kind && kind !== 'mic' && !player.ended) { say('Paused.'); buttons(); } });
  // A hidden tab gets no frames, so it would leave blank arcs. Pause instead of printing silence.
  on(document, 'visibilitychange', () => { if (document.hidden && live()) toggle().catch(() => {}); });
  on(reduced, 'change', draw);
  const fit = () => { const px = Math.max(200, Math.round(view.clientWidth * Math.min(2, devicePixelRatio || 1))); if (view.width !== px) { view.width = view.height = px; } draw(); };
  const observer = new ResizeObserver(fit); observer.observe(view); fit(); mark(''); buttons();
  on(window, 'pagehide', e => { if (!e.persisted) unmount(); });
  return {
    inspect: () => ({kind, live: live(), strokes: print.strokes, heard, audio: context?.state ?? 'none', microphone: !!stream, at: kind === 'mic' ? spent : player.currentTime}),
    dispose() { if (disposed) return; disposed = true; job++; life.abort(); observer.disconnect(); release(); player.removeAttribute('src'); player.onerror = player.onloadedmetadata = null; element?.disconnect(); context?.close(); for (const id of ['play', 'stop', 'save']) $(id).disabled = true; },
  };
}
