import {animate, calm} from '../shared-motion/loop.mjs';
import {Spring} from '../shared-motion/spring.mjs';
import {record, analyse} from '../shared-motion/measure.mjs';

const $ = id => document.getElementById(id), LASTS = 600;
const WAYS = [
  ['keyframes', 'Keyframe animation', 'Always plays from its first frame.'],
  ['locked', 'Transition with a lock', 'Ignores clicks until it has finished.'],
  ['transition', 'Transition', 'Turns round from where it is, but its speed starts again.'],
  ['spring', 'Spring', 'Turns round from where it is and carries its speed.'],
];
const lanes = WAYS.map(([kind, name, note]) => {
  const el = document.createElement('section'); el.className = 'lane';
  el.innerHTML = `<div class="info"><h2>${name}</h2><p>${note}</p><div class="rail"><div class="panel ${kind}"></div></div></div><div class="chart"><svg preserveAspectRatio="none" role="img" aria-label="${name}: no recording yet"></svg></div><p class="verdict">Not measured yet.</p>`;
  $('lanes').append(el);
  const panel = el.querySelector('.panel'), lane = {kind, name, el, panel, open: false, wanted: false, refused: 0};
  if (kind === 'spring') {
    const s = new Spring(-100, {response: .42, bounce: 0, rest: .05}), move = now => { panel.style.transform = `translateX(${s.tick(now)}%)`; return !s.resting; };
    panel.style.transform = 'translateX(-100%)';
    lane.set = open => { s.to(open ? 0 : -100); animate(move); };
    lane.reset = () => { s.set(-100); panel.style.transform = 'translateX(-100%)'; };
  } else {
    let busy = 0;
    lane.set = open => {
      if (kind === 'locked') { if (performance.now() < busy) return false; busy = performance.now() + LASTS; }
      panel.classList.toggle('opened', open); panel.classList.toggle('closed', !open);
    };
    lane.reset = () => { busy = 0; panel.style.transition = 'none'; panel.classList.remove('opened', 'closed'); panel.offsetWidth; panel.style.transition = ''; };
  }
  /** One click. A lane may refuse it, which is exactly what the bench is looking for. */
  lane.click = open => { lane.wanted = open; if (lane.set(open) === false) lane.refused++; else lane.open = open; };
  /** What is on screen now: 0 shut, 100 open. Read from the browser, not from our own variables. */
  lane.read = () => 100 + new DOMMatrixReadOnly(getComputedStyle(panel).transform).m41 / panel.offsetWidth * 100;
  return lane;
});

const wait = ms => new Promise(r => setTimeout(r, ms));
let running = false;
async function run(clicks) {
  if (running) return; running = true; for (const id of ['run', 'five', 'hand']) $(id).disabled = true;
  for (const lane of lanes) { lane.reset(); lane.open = lane.wanted = false; lane.refused = 0; } $('hand').setAttribute('aria-pressed', 'false');
  $('say').textContent = 'Recording.'; await wait(60);
  const takes = lanes.map(lane => record(lane.read)); let open = false, at = 0;
  for (const [i, t] of clicks.entries()) {
    await wait(t - at); at = t; open = !open;
    for (const [n, lane] of lanes.entries()) { lane.click(open); if (i) takes[n].mark(open ? 'open' : 'close'); }
  }
  const results = await Promise.all(takes.map(t => t.done));
  const end = Math.max(1200, ...results.map(r => r.samples.at(-1).t));
  results.forEach((r, i) => report(lanes[i], r, end));
  $('say').textContent = lanes.map(l => `${l.name}: ${l.verdict}`).join(' '); $('hand').setAttribute('aria-pressed', String(open));
  running = false; for (const id of ['run', 'five', 'hand']) $(id).disabled = false;
  return results;
}
function report(lane, take, end) {
  const a = analyse(take), wrong = lane.open !== lane.wanted; let good = false, text;
  const sure = a.jumps.filter(j => j.dt <= 40), jump = sure.sort((x, y) => Math.abs(y.by) - Math.abs(x.by))[0];
  if (lane.refused) text = `<b>Ignored ${lane.refused === 1 ? 'a click' : lane.refused + ' clicks'}.</b> ${wrong ? `It should have ended ${lane.wanted ? 'open' : 'shut'} and it is ${lane.open ? 'open' : 'shut'}.` : 'It ended in the right place by luck.'}`;
  else if (jump) text = `<b>Jumped ${Math.round(Math.abs(jump.by))}% of its width in one frame</b>${sure.length > 1 ? `, ${sure.length} times in all` : ''}, then finished correctly.`;
  else if (a.longestFrame > 90 || a.jumps.length) text = `No verdict: this browser paused for ${Math.round(a.longestFrame)} ms while recording. Run it again.`;
  else { good = true; text = `<b>No jump.</b> ${a.abruptness === null ? '' : a.abruptness < .5 ? 'It slowed, stopped and came back.' : 'It turned in a single frame, already at speed the other way.'}`; }
  Object.assign(lane, {analysis: a, take, verdict: text.replace(/<\/?b>/g, '')});
  const v = lane.el.querySelector('.verdict'); v.innerHTML = text; v.className = 'verdict ' + (good ? 'good' : jump || lane.refused ? 'bad' : '');
  plot(lane, take, a, end);
}
function plot(lane, {samples, marks}, a, end) {
  const svg = lane.el.querySelector('svg'), W = 800, H = 176, x = t => 34 + t / end * (W - 50), y = v => H - 26 - v / 100 * (H - 46);
  let grid = ''; for (let t = 0; t <= end; t += 100) grid += `<path d="M${x(t)} 0V${H}" stroke-width="${t % 500 ? .7 : 1.6}"/>`; for (let v = 0; v <= 100; v += 25) grid += `<path d="M0 ${y(v)}H${W}" stroke-width="${v % 100 ? .7 : 1.6}"/>`;
  const line = samples.map((s, i) => `${i ? 'L' : 'M'}${x(s.t).toFixed(1)} ${y(s.value).toFixed(1)}`).join('');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('aria-label', `${lane.name}: ${lane.verdict}`);
  svg.innerHTML = `<g stroke="var(--grid)" vector-effect="non-scaling-stroke">${grid}</g>${marks.map(m => `<path d="M${x(m.t)} 0V${H}" stroke="var(--ink)" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/>`).join('')}<path d="${line}" fill="none" stroke="var(--pen)" stroke-width="2.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>${a.jumps.map(j => `<circle cx="${x(j.t)}" cy="${y(samples.find(s => s.t === j.t).value)}" r="6" fill="none" stroke="var(--pen)" stroke-width="2" vector-effect="non-scaling-stroke"/>`).join('')}`;
}
$('when').addEventListener('input', () => { $('whenText').textContent = Math.round($('when').value / 100 * LASTS) + ' ms'; });
$('run').addEventListener('click', () => run([0, $('when').value / 100 * LASTS]));
$('five').addEventListener('click', () => run([0, 120, 240, 360, 480]));
$('hand').addEventListener('click', () => { const open = $('hand').getAttribute('aria-pressed') !== 'true'; $('hand').setAttribute('aria-pressed', String(open)); for (const l of lanes) l.click(open); });
if (calm()) $('say').textContent = 'Your system asks for less motion. Nothing moves until you press a button, and then four small panels slide for about a second.';
globalThis.bench = {run, lanes}; // for automated checks and the console
