import {animate, calm, onCalmChange} from '../shared-motion/loop.mjs';
import {Spring} from '../shared-motion/spring.mjs';
import {track, bounded, throwTo, nearest, dismisses} from '../shared-motion/gesture.mjs';
import {Glide, lift} from '../shared-motion/layout.mjs';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const say = text => { $('say').textContent = text; };
/** Move with a spring, or go straight there when the system asks for less motion. */
const send = (spring, target, options) => calm() ? spring.set(target) : spring.to(target, options);

/* ---------- Tide strip: drag it, throw it, and it stops on the hour ---------- */
const HOUR = 80, tide = new Spring(-9 * HOUR, {response: .55, rest: .1});
const level = hour => 2.6 + 2.1 * Math.sin((hour - 2.2) / 12.42 * 2 * Math.PI);
{
  let d = 'M0 84'; for (let h = 0; h <= 24; h += .25) d += `L${h * HOUR} ${70 - level(h) * 11}`;
  $('wave').setAttribute('d', d + 'V84Z');
  $('hours').innerHTML = Array.from({length: 25}, (_, h) => `<text x="${h * HOUR}" y="78">${String(h).padStart(2, '0')}</text>`).join('');
  $('banks').innerHTML = [['M470 420c70-40 190-20 210 30s-120 80-190 60-90-50-20-90Z', 1.4], ['M690 560c60-26 150 0 150 44s-110 50-150 26-46-52 0-70Z', 2.5], ['M330 560c50-40 120-10 116 40s-90 70-126 40-30-54 10-80Z', 3.5], ['M960 90c50-26 110-4 108 34s-80 50-112 28-30-46 4-62Z', 2.1]].map(([path, dries]) => `<path d="${path}" data-dries="${dries}"/>`).join('');
  $('depths').innerHTML = [[520, 130, 7], [640, 220, 9], [760, 330, 11], [980, 480, 6], [430, 230, 4], [560, 330, 8], [860, 560, 5], [400, 720, 12], [1060, 640, 3], [720, 90, 10]].map(([x, y, n]) => `<text x="${x}" y="${y}">${n}</text>`).join('');
}
const banks = [...$('banks').children];
function drawTide(x) {
  const hour = clamp(-x / HOUR, 0, 24), metres = level(hour), whole = Math.floor(hour), minutes = Math.floor((hour - whole) * 60);
  $('strip').firstElementChild.style.transform = `translateX(${x}px)`;
  for (const b of banks) { const shown = clamp((+b.dataset.dries - metres) * 1.4 + .5, 0, 1); b.style.opacity = shown; b.style.strokeWidth = 1 + shown; }
  const text = `${String(whole).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  $('clock').textContent = text; $('height').textContent = `${metres.toFixed(1)} m`;
  $('strip').setAttribute('aria-valuenow', hour.toFixed(1)); $('strip').setAttribute('aria-valuetext', `${text}, tide ${metres.toFixed(1)} metres`);
}
const moveTide = now => { drawTide(tide.tick(now)); return !tide.resting; };
let tideFrom = 0;
track($('strip'), {
  grab() { tideFrom = tide.read().value; tide.set(tideFrom); },
  move({x}) { tide.set(bounded(tideFrom + x, -24 * HOUR, 0, 90)); animate(moveTide); },
  end({vx}) { goHour(Math.round(-throwTo(tide.target, vx, .5) / HOUR), vx); },
  drop() { goHour(Math.round(-tide.target / HOUR)); },
});
function goHour(hour, velocity) { send(tide, -clamp(hour, 0, 24) * HOUR, velocity === undefined ? {} : {velocity}); animate(moveTide); }
$('strip').addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const now = Math.round(-tide.target / HOUR), hour = {ArrowRight: now + 1, ArrowUp: now + 1, ArrowLeft: now - 1, ArrowDown: now - 1, PageUp: now + 6, PageDown: now - 6, Home: 0, End: 24}[e.key];
  if (hour !== undefined) { e.preventDefault(); goHour(hour); }
});

/* ---------- Sheet: three resting places, caught at any moment ---------- */
const sheet = $('sheet'), body = $('body'), EXTRA = 160; // hidden length below the screen, seen only when it is pulled too far
let stops, open;
const PLACES = ['closed', 'half open', 'open'];
let place = 1;
function measure() {
  const peek = $('handle').offsetHeight + 1, full = Math.round(innerHeight * (innerWidth > 760 ? .92 : .86));
  stops = [peek, Math.max(peek + 120, Math.round(innerHeight * .5)), full];
  sheet.style.height = full + EXTRA + 'px';
  if (open) open.set(stops[place]); else open = new Spring(stops[place], {response: .42, rest: .2});
  drawSheet(open.target); settleSheet();
}
function drawSheet(shown) {
  const full = stops[2], p = clamp((shown - stops[1]) / (full - stops[1]), 0, 1);
  sheet.style.transform = `translateY(${full - shown}px)`;
  // The chart answers to the same number, so the two can never drift apart.
  $('shade').style.opacity = p * .38; $('chart').style.transform = `scale(${1 - p * .05 + .05})`;
}
function settleSheet() { body.style.maxHeight = Math.max(0, stops[place] - $('handle').offsetHeight - 1) + 'px'; }
function moveSheet(now) { drawSheet(open.tick(now)); if (open.resting) settleSheet(); return !open.resting; }
function goSheet(next, velocity, bounce = 0) {
  place = clamp(next, 0, 2); body.inert = place === 0; $('grip').setAttribute('aria-expanded', String(place > 0));
  if (stops[place] - $('handle').offsetHeight > parseFloat(body.style.maxHeight)) settleSheet(); // growing: show the list on the way up
  send(open, stops[place], velocity === undefined ? {bounce} : {velocity, bounce}); animate(moveSheet);
}
let sheetFrom = 0;
track($('handle'), {
  axis: 'y',
  grab() { sheetFrom = open.read().value; open.set(sheetFrom); },
  move({y}) { if (sheetFrom - y > stops[place]) body.style.maxHeight = stops[2] - $('handle').offsetHeight + 'px'; open.set(bounded(sheetFrom - y, stops[0], stops[2], EXTRA * .8)); animate(moveSheetNow); },
  end({vy, cancelled}) { goSheet(cancelled ? place : stops.indexOf(nearest(throwTo(open.target, -vy), stops)), -vy, .18); },
  drop() { if (open.target !== stops[place]) goSheet(place); },
});
const moveSheetNow = () => { drawSheet(open.target); return false; };
$('grip').addEventListener('click', () => goSheet(place ? 0 : 1));
$('grip').addEventListener('keydown', e => { const next = {ArrowUp: place + 1, ArrowDown: place - 1, Home: 0, End: 2}[e.key]; if (next !== undefined && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); goSheet(next); } });
sheet.addEventListener('keydown', e => { if (e.key === 'Escape' && place) { goSheet(0); $('grip').focus(); } });

/* ---------- Boats: swipe either way, and the rest close the gap ---------- */
const BOATS = [['Merrin', 'Crab boat, berth 4, due 09:40'], ['Halcyon Row', 'Ketch, visitor mooring, due 11:15'], ['Teasel', 'Pilot cutter, outer quay, due 12:00'], ['Good Intent', 'Trawler, ice berth, due 14:30'], ['Olwen', 'Sloop, berth 11, due 16:05'], ['Bramble Jack', 'Tender, slipway, due 17:45']];
const list = $('boats'), glide = new Glide(), history = [], below = [document.querySelector('.foot'), $('say')];
const items = BOATS.map(([name, note]) => {
  const li = document.createElement('li'), strong = document.createElement('strong'), span = document.createElement('span'), button = document.createElement('button');
  strong.textContent = name; span.textContent = note; button.type = 'button'; button.textContent = 'Clear'; button.setAttribute('aria-label', `Clear ${name}`);
  li.append(strong, span, button); li.name = name; list.append(li);
  const slide = new Spring(0, {response: .35, rest: .3}); let from = 0;
  const draw = x => { li.style.transform = x ? `translateX(${x}px)` : ''; li.style.opacity = clamp(1 - Math.abs(x) / 420, 0, 1); };
  const move = now => { draw(slide.tick(now)); return !slide.resting; };
  li.settle = () => { slide.set(0); draw(0); };
  button.addEventListener('click', () => clear([li], 0, true));
  track(li, {
    grab() { from = slide.read().value; slide.set(from); },
    move({x}) { slide.set(from + x); draw(from + x); },
    end({vx, cancelled}) {
      const x = slide.target;
      if (dismisses({offset: x, velocity: vx, cancelled})) return clear([li], Math.sign(x), false, vx);
      send(slide, 0, {velocity: vx, bounce: .15}); animate(move);
    },
    drop() { send(slide, 0); animate(move); },
  });
  li.leave = (direction, velocity) => {
    if (calm() || !direction) return fade(li);
    const out = direction * (Math.max(li.getBoundingClientRect().right, innerWidth) + 60);
    slide.to(out, {velocity, bounce: 0, response: .5}); let frame;
    animate(frame = now => { if (li.back) return false; const x = slide.tick(now); draw(x); if (Math.abs(x) > 440 || slide.resting) { li.remove(); return false; } return true; });
  };
  return li;
});
function fade(li) { if (calm()) return li.remove(); li.animate([{opacity: 0}], {duration: 180, easing: 'ease-out', fill: 'forwards'}).finished.then(() => { if (!li.back) li.remove(); }, () => {}); }
const here = () => items.filter(i => i.parentNode && !i.gone);
function clear(rows, direction, focusNext, velocity) {
  const before = here(), next = before[before.indexOf(rows[0]) + 1] || before[before.indexOf(rows[0]) - 1];
  history.push(rows);
  // The state changes now. The movement only shows it.
  glide.change([...before.filter(i => !rows.includes(i)), ...below], () => { for (const li of rows) { li.gone = true; li.back = false; li.inert = true; lift(li); } });
  for (const li of rows) li.leave(direction, velocity);
  count(); say(rows.length > 1 ? `${rows.length} boats cleared.` : `${rows[0].name} cleared.`);
  if (focusNext) (next && !rows.includes(next) ? next.querySelector('button') : $('undo')).focus();
}
$('undo').addEventListener('click', () => {
  const rows = history.pop(); if (!rows) return;
  glide.change([...here(), ...below], () => { for (const li of rows) {
    li.gone = false; li.back = true; li.inert = false; li.getAnimations().forEach(a => a.cancel()); li.settle();
    for (const p of ['position', 'margin', 'left', 'top', 'width', 'height', 'pointer-events']) li.style.removeProperty(p);
    const after = items.slice(items.indexOf(li) + 1).find(i => i.parentNode && !i.gone); list.insertBefore(li, after || null);
  } });
  for (const li of rows) if (!calm()) li.animate([{opacity: 0, transform: 'translateY(8px)'}, {}], {duration: 220, easing: 'cubic-bezier(.23,1,.32,1)'});
  count(); say(rows.length > 1 ? 'All of them are back.' : `${rows[0].name} is back.`); if (!history.length) rows[0].querySelector('button').focus();
});
function count() { const n = here().length; $('count').textContent = n === 1 ? '1 boat expected today' : n ? `${n} boats expected today` : 'Nothing expected'; $('undo').disabled = !history.length; $('hold').disabled = !n; }

/* ---------- Hold to clear: a timer decides, the fill only shows it ---------- */
const HOLD = 1200, hold = $('hold'); let timer = 0, sure = 0, pressed = false;
hold.style.setProperty('--hold', HOLD + 'ms');
function press() {
  if (timer || hold.disabled) return; pressed = true;
  const fill = hold.querySelector('i'); fill.style.transition = 'none'; hold.removeAttribute('data-holding'); fill.offsetWidth; fill.style.transition = ''; // always start from empty
  hold.dataset.holding = ''; timer = setTimeout(() => { letGo(); clearAll(); }, HOLD);
}
function letGo(early) { if (!timer) return; clearTimeout(timer); timer = 0; hold.removeAttribute('data-holding'); if (early) say('Keep holding until it fills.'); }
const clearAll = () => { clear(here(), 0, false); $('undo').focus(); };
hold.addEventListener('pointerdown', e => { if (!e.button) press(); });
addEventListener('pointermove', e => { if (!timer) return; const r = hold.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) letGo(true); });
addEventListener('pointerup', () => letGo(true)); addEventListener('pointercancel', () => letGo(true)); addEventListener('blur', () => letGo());
hold.addEventListener('contextmenu', e => e.preventDefault());
hold.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) press(); } });
hold.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') letGo(true); }); hold.addEventListener('blur', () => letGo());
// Voice control and screen readers send a click with no press. They get a second question instead of a hold.
hold.addEventListener('click', () => {
  if (pressed) return;
  if (Date.now() - sure < 8000) { sure = 0; clearAll(); } else { sure = Date.now(); say('Activate again to clear every boat.'); }
});

for (const type of ['pointerup', 'pointercancel', 'keyup', 'blur']) addEventListener(type, () => setTimeout(() => { pressed = false; }));

measure(); drawTide(tide.target); count(); addEventListener('resize', measure);
onCalmChange(() => { if (calm()) { tide.set(tide.target); drawTide(tide.target); open.set(open.target); drawSheet(open.target); settleSheet(); } });
