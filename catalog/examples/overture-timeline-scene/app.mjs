// Scroll, slider, buttons and playback all set one number: the time in the score.
import * as T from 'three';
import {animate, stop, calm, onCalmChange} from '../shared-motion/loop.mjs';
import {Spring} from '../shared-motion/spring.mjs';
import {pacer} from '../shared-nature-kit/nature.mjs';
import {score} from './score.mjs';
import {buildPavilion} from './pavilion.mjs';

const $ = id => document.getElementById(id), canvas = $('canvas'), chapters = [...$('chapters').children];
const LENGTH = 26; // seconds from first light to lamps
let time = 0, playing = 0, ownScroll = -1, renderer, place, drawn, tempo, travelling = false, scrolled = 0, settle = 0;

$('stillFins').innerHTML = Array.from({length: 19}, (_, i) => `<rect x="${112 + i * 26.1}" y="378" width="5" height="22"/>`).join('');
try {
  renderer = new T.WebGLRenderer({canvas, antialias: true}); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  place = buildPavilion(); tempo = pacer(renderer); $('still').remove();
} catch (error) { canvas.hidden = true; $('note').textContent = 'This browser could not start WebGL2, so the plan is shown instead. The text still follows the day.'; }

const jump = new Spring(0, {response: 1.5, rest: .02});
/** With reduced motion there is no journey between chapters, only the moment that sums each one up. */
const shownTime = () => calm() ? score.cue(time).rest : time;
let words = '';
function draw(clock = 0) {
  const t = shownTime(), cue = calm() ? score.cue(time) : score.cue(t);
  if (cue.id !== words) { words = cue.id; for (const li of chapters) li.dataset.id === words ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); }
  $('scrub').value = time; $('scrub').setAttribute('aria-valuetext', `${cue.id}, ${Math.round(time)} percent`);
  if (!renderer) return false;
  const {clientWidth: w, clientHeight: h} = $('view'), rolling = playing || travelling, moving = rolling || scrolled > 0, now = `${t}|${w}|${h}|${moving ? tempo.level : 0}`; if (now === drawn || !w || !h) return false;
  drawn = now; tempo.size(w, h); tempo.before([place.scene], moving, rolling || (scrolled > 0 && matchMedia('(pointer: coarse)').matches) ? clock : 0); place.pose(score.at(t), w / h); renderer.render(place.scene, place.camera);
  return false;
}
const room = () => Math.max(1, $('track').offsetHeight - innerHeight);
/** Set the time and take the scroll position along, so all the controls always agree. */
function go(t, scroll = true) {
  time = Math.min(score.duration, Math.max(0, t));
  if (scroll) { ownScroll = Math.round(time / score.duration * room()); scrollTo({top: ownScroll, behavior: 'instant'}); }
  animate(draw);
}
addEventListener('scroll', () => { if (Math.abs(scrollY - ownScroll) <= 1.5) return; halt(); ownScroll = -1; scrolled = 1; clearTimeout(settle); settle = setTimeout(() => { scrolled = 0; animate(draw); }, 180); go(scrollY / room() * score.duration, false); }, {passive: true});

let last = 0;
const roll = now => {
  if (!playing) return false;
  // A frame can carry a time from just before the click, so never step backwards.
  go(time + playing * Math.max(0, Math.min(.1, (now - last) / 1000)) * score.duration / LENGTH); last = Math.max(last, now);
  if (playing > 0 ? time >= score.duration : time <= 0) { halt(); return false; }
  return true;
};
function play(direction) {
  if (playing === direction) return halt();
  halt(); if (calm()) return step(direction);
  if (direction > 0 && time >= score.duration) go(0); if (direction < 0 && time <= 0) return;
  playing = direction; last = performance.now(); animate(roll); buttons();
}
function halt() { playing = 0; travelling = false; stop(roll); stop(travel); buttons(); if (tempo?.level) animate(draw); }
function buttons() {
  $('play').textContent = calm() ? 'Next' : playing > 0 ? 'Pause' : 'Play'; $('back').textContent = calm() ? 'Previous' : playing < 0 ? 'Pause' : 'Rewind';
  $('play').setAttribute('aria-pressed', String(playing > 0)); $('back').setAttribute('aria-pressed', String(playing < 0));
  for (const b of [$('play'), $('back')]) if (calm()) b.removeAttribute('aria-pressed');
}
const travel = now => { go(jump.tick(now)); return travelling = !jump.resting; };
function visit(cue) { const speed = jump.resting ? 0 : jump.read().velocity; halt(); if (calm()) return go(cue.rest); jump.set(time).to(cue.rest, {velocity: speed}); travelling = true; animate(travel); }
function step(direction) { const i = score.cues.indexOf(score.cue(time)); visit(score.cues[Math.min(score.cues.length - 1, Math.max(0, i + direction))]); }

$('play').addEventListener('click', () => play(1)); $('back').addEventListener('click', () => play(-1));
$('scrub').addEventListener('input', e => { halt(); jump.set(0); go(+e.target.value); });
for (const li of chapters) li.querySelector('button').addEventListener('click', () => visit(score.cues.find(c => c.id === li.dataset.id)));
for (const type of ['wheel', 'touchmove']) addEventListener(type, () => { if (playing || !jump.resting) { halt(); jump.set(time); } }, {passive: true});
document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); });
addEventListener('resize', () => { drawn = ''; go(time); });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); halt(); $('note').textContent = 'The graphics card let go of the picture. It will come back by itself if it can.'; });
canvas.addEventListener('webglcontextrestored', () => { drawn = ''; $('note').textContent = ''; animate(draw); });
onCalmChange(() => { halt(); jump.set(time); drawn = ''; animate(draw); });
buttons(); time = scrollY / room() * score.duration; animate(draw);
