// ORION: the page around the face. The chats, the ring and the buttons live here; face.js knows nothing about them.
(() => {
'use strict';
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)');
const face = LivingFace.create($('face'));
let held = false, still = calm.matches;

/* ---------- what he can be doing ---------- */
const STATES = {
  rest: ['At rest', 'Ready'], hear: ['Listening', 'Listening'], think: ['Thinking', 'Thinking'], work: ['Working', 'Reading a note'],
  talk: ['Talking', 'Talking'], wait: ['Waiting for you', 'Waiting for you'], sleep: ['Asleep', 'Resting']
};
const plain = text => text.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
const Q = (question, rest = '') => `<div><p class="ask">${plain(question)}</p>${rest}</div>`, answer = text => `<p class="ans">${plain(text)}</p>`;
const garden = 'What do my notes say about watering the garden?', water = 'Water the raised beds every two days in summer, early in the morning. The herbs only need it twice a week.';
const first = Q(garden, answer(water));
const views = {
  work: () => first + Q('Make a watering schedule from my notes.', '<ul class="steps"><li>Checked what I remember</li><li>Searched your notes</li><li class="now">Reading Garden plan</li></ul>'),
  think: () => first + Q('What should I plant next to the tomatoes?'),
  wait: () => Q('Save that schedule to my notes.') + '<section class="okay"><h2>Add this to your note Garden plan?</h2><p>Adds three lines. Nothing is removed.</p><div><button type="button">Allow once</button><button type="button">Don’t allow</button></div></section>'
};

/* ---------- the ring: the day, or the steps he is taking ---------- */
const R = 262, point = (a, r = R) => { const t = a * Math.PI / 180; return [320 + r * Math.sin(t), 352 - r * Math.cos(t)].map(v => v.toFixed(1)); };
const arc = (a, b, color, width) => `<path d="M${point(a)}A${R} ${R} 0 ${b - a > 180 ? 1 : 0} 1 ${point(b)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
const dot = (a, r, color) => { const [x, y] = point(a); return `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`; };
function ring(state) {
  let under = `<circle cx="320" cy="352" r="${R}" fill="none" stroke="#56646d" stroke-width="1.6"/>`, over = '';
  if (state === 'work') {
    under += arc(1, 24, '#8adff0', 5) + arc(28, 50, '#8adff0', 5) + arc(54, 98, '#f3f6f7', 5);
    const [x, y] = point(78);
    over = `<g transform="translate(${x - 84} ${y - 50})"><rect width="140" height="104" rx="6" fill="#0e2a33" stroke="#8adff0" stroke-width="2"/><rect id="scan" x="2" y="16" width="136" height="17" fill="#8adff0" opacity=".3"/><path d="M16 24H72" stroke="#f3f6f7" stroke-width="5" stroke-linecap="round"/><path d="M16 45H122M16 62H108M16 79H90" stroke="#f3f6f7" stroke-width="2.6" stroke-linecap="round" opacity=".8"/></g>`;
  } else if (state === 'wait') under += arc(58, 122, '#ffbe5c', 7);
  else {
    for (let i = 0; i < 24; i++) { const b = i % 6 ? 4 : 8; under += `<path d="M${point(i * 15, R - b)}L${point(i * 15, R + b)}" stroke="#8b9aa3" stroke-width="${i % 6 ? 1.4 : 2.4}"/>`; }
    const [x, y] = point(330, R + 22);
    under += arc(292.5, 360, '#8adff0', 3) + dot(292.5, 6, '#f3f6f7') + dot(330, 8, '#8adff0') + `<text x="${x}" y="${y}" text-anchor="end">Bins out<tspan class="sub" x="${x}" dy="1.25em">10 pm</tspan></text>`;
  }
  const label = STATES[state][1];
  $('ring').innerHTML = under + `<text x="320" y="722" text-anchor="middle" class="state${state === 'wait' ? ' ask-you' : ''}">${label}</text>`;
  $('over').innerHTML = over; $('status').textContent = label;
}

/* ---------- talking: the words appear as the mouth moves ---------- */
let words = [], wordAt = 0, timer = 0;
function say(question, text) {
  $('chat').innerHTML = Q(question, `<p class="ans">${text.split(' ').map(w => `<i>${plain(w)}</i>`).join(' ')}</p>`);
  words = still ? [] : [...$('chat').querySelectorAll('i')]; words.forEach(w => w.style.opacity = 0); wordAt = face.time + .5;
}
function speak() {
  if (face.time < wordAt) return;
  const word = words.shift();
  if (!word) return set('rest', true);
  word.style.opacity = 1;
  const text = word.textContent, pause = /[.!?]$/.test(text) ? .75 : /,$/.test(text) ? .38 : 0;
  face.voice = !pause; wordAt = face.time + (pause || .13 + text.length * .035);
  if (Math.random() < .2) face.nod();
}

/* ---------- changing state ---------- */
function set(state, keepChat, question = garden, text = water) {
  clearTimeout(timer); words.forEach(w => w.style.opacity = 1); words = [];
  face.mood(state); ring(state);
  if (state === 'talk') say(question, text); else if (!keepChat) $('chat').innerHTML = (views[state] || (() => first))();
  for (const b of $('states').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.v === state);
  if (still) { settle(); finishTalking(); }
}
const settle = () => { words.forEach(w => w.style.opacity = 1); words = []; face.settle(); paint(); };
function paint() {
  face.draw();
  $('scan')?.setAttribute('y', 14 + face.line * 16);
  const [x, y] = face.pose.head; $('sky').style.transform = `translate(${-x * 9}px,${y * 6}px)`;
}

/* ---------- controls ---------- */
function group(id, list, current, change) {
  for (const [value, name] of list) {
    const b = Object.assign(document.createElement('button'), {type: 'button', textContent: name}); b.dataset.v = value; b.setAttribute('aria-pressed', value === current);
    b.onclick = () => { for (const o of $(id).querySelectorAll('button')) o.setAttribute('aria-pressed', o === b); b.scrollIntoView({block: 'nearest', inline: 'center'}); change(value); };
    $(id).append(b);
  }
}
group('states', Object.entries(STATES).map(([k, v]) => [k, v[0]]), 'rest', v => set(v));
group('faces', [[0, 'Glass'], [1, 'Starlight']], 0, v => { face.finish = v; if (still) paint(); });
group('skies', [['dome', 'Observatory'], ['open', 'Open sky'], ['none', 'Plain']], 'dome', v => { $('dome').style.opacity = v === 'dome' ? 1 : 0; $('sky').style.opacity = v === 'none' ? 0 : 1; });
const finishTalking = () => { if (face.name === 'talk') { clearTimeout(timer); timer = setTimeout(() => set('rest', true), 2500); } };
const motion = () => { still = held || calm.matches; if (still) { settle(); finishTalking(); } };
$('hold').onclick = () => { held = !held; $('hold').setAttribute('aria-pressed', held); motion(); };
$('hold').hidden = calm.matches; // the system setting already holds him still
calm.addEventListener('change', () => { $('hold').hidden = calm.matches; motion(); });

const lookAt = (x, y, seconds) => { const r = $('stage').getBoundingClientRect(); face.lookAt((x - r.left - r.width / 2) / (innerWidth * .5), (r.top + r.height * .45 - y) / (innerHeight * .5), seconds); if (still) settle(); };
let lastX = 0, lastY = 0;
$('app').addEventListener('pointermove', e => {
  if (still || !['rest', 'hear'].includes(face.name) || Math.hypot(e.clientX - lastX, e.clientY - lastY) < 26) return;
  lastX = e.clientX; lastY = e.clientY; lookAt(lastX, lastY, 2.2);
});
$('hi').addEventListener('click', () => { if (face.name === 'sleep') set('rest', true); if (still) lookAt(...centre(), 2); else face.greet(); });
const centre = () => { const r = $('stage').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * .45]; };

const box = $('msg');
box.addEventListener('input', () => {
  if (!box.value) return set('rest', true);
  if (face.name !== 'hear') set('hear', true);
  const r = box.getBoundingClientRect(); lookAt(r.left + Math.min(r.width, box.value.length * 9), r.top + 20, 1.6);
});
$('say').addEventListener('submit', e => {
  e.preventDefault(); const text = box.value.trim(); if (!text) return;
  box.value = ''; set('think', true); $('chat').innerHTML = Q(text);
  timer = setTimeout(() => set('talk', false, text, 'I heard you. I am only a face for now, so connect me to an assistant and I will have a real answer.'), 3600);
});
$('chat').addEventListener('click', e => {
  const b = e.target.closest('.okay button'); if (!b) return;
  const yes = b.textContent === 'Allow once'; set('rest', true);
  $('chat').innerHTML = Q('Save that schedule to my notes.', answer(yes ? 'Done. Garden plan has three new lines.' : 'All right. I changed nothing.'));
  box.focus({preventScroll: true}); if (!still) face.greet();
});

/* ---------- running ---------- */
if (!face.supported) { $('face').replaceWith(Object.assign(document.createElement('p'), {className: 'sorry', textContent: 'This browser can’t draw the 3D face.'})); $('hi').remove(); }
NightSky.dome($('dome'));
new ResizeObserver(() => { NightSky.draw($('sky')); if (still) paint(); }).observe($('back'));
let seen = true; new IntersectionObserver(([e]) => seen = e.isIntersecting).observe($('stage'));
set('rest');
// About 30 pictures a second. If the device can't keep up, the picture gets a little softer instead of slower.
let before = 0, slow = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const gap = t - before;
  if (still || document.hidden || gap < 30) return;
  before = t;
  slow = t > 3000 && gap > 48 && gap < 1000 ? slow + 1 : Math.max(0, slow - .25);
  if (slow > 12 && face.scale > .5) { face.scale *= .8; slow = 0; }
  face.advance(gap / 1000);
  if (words.length || face.name === 'talk') speak();
  if (seen) paint();
}
requestAnimationFrame(frame);
window.orion = {face, set}; // for trying things in the console
})();
