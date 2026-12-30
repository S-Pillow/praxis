import {animate, calm, clock, onCalmChange} from '../shared-motion/loop.mjs';
import {Spring} from '../shared-motion/spring.mjs';
import {track, bounded, throwTo} from '../shared-motion/gesture.mjs';
import {Glide, between} from '../shared-motion/layout.mjs';
import {MOTHS, FAMILIES, drawMoth} from './moths.mjs';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const say = text => { $('say').textContent = text; };
const send = (spring, target, options) => calm() ? spring.set(target) : spring.to(target, options);
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/* ---------- The drawer: filter, sort and rearrange, even while it is moving ---------- */
const drawer = $('drawer'), glide = new Glide({response: .42});
const tiles = MOTHS.map(moth => {
  const art = make('span', {className: 'art', innerHTML: drawMoth(moth, 't-' + moth.id)});
  const open = make('button', {className: 'open', type: 'button'}, art, make('span', {className: 'label'}, moth.name, make('small', {textContent: `${moth.span} mm`})));
  const grip = make('button', {className: 'grip', type: 'button', innerHTML: '<svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><circle cx="6" cy="3" r="1.7"/><circle cx="12" cy="3" r="1.7"/><circle cx="6" cy="9" r="1.7"/><circle cx="12" cy="9" r="1.7"/><circle cx="6" cy="15" r="1.7"/><circle cx="12" cy="15" r="1.7"/></svg>'});
  grip.setAttribute('aria-label', `Move ${moth.name}. Use the arrow keys.`);
  const li = make('li', {}, open, grip); Object.assign(li, {moth, art, open, grip}); drawer.append(li);
  open.addEventListener('click', () => show(li));
  reorder(li); return li;
});
let family = 'All', sort = 'own';
const inOrder = () => [...drawer.children], shown = () => inOrder().filter(li => !li.classList.contains('out'));

function arrange(act) {
  // Tiles that are leaving fade where they stand while the others close up around them.
  const visible = inOrder().filter(li => !li.hidden);
  glide.change(visible, act);
}
/** Hide a tile once it has faded. A tile caught before it was ever seen has no fade to wait for, so do not count on an event. */
function hideAfterFade(li) {
  const turn = li.turn = {};
  Promise.allSettled(li.getAnimations().map(a => a.finished)).then(() => { if (li.turn === turn && li.classList.contains('out')) li.hidden = true; });
}
function filter(next) {
  family = next; const wanted = li => family === 'All' || li.moth.family === family, back = [];
  arrange(() => {
    const spots = new Map(shown().map(li => [li, [li.offsetLeft, li.offsetTop, li.offsetWidth]]));
    for (const li of inOrder()) {
      const out = li.classList.contains('out');
      if (wanted(li)) { if (out) { back.push(li); li.hidden = false; li.style.cssText = li.style.translate ? `translate:${li.style.translate}` : ''; } }
      else if (!out) { const [left, top, width] = spots.get(li); Object.assign(li.style, {position: 'absolute', left: left + 'px', top: top + 'px', width: width + 'px'}); li.classList.add('out'); if (calm()) li.hidden = true; else hideAfterFade(li); li.inert = true; }
    }
  });
  if (back.length) { drawer.offsetWidth; for (const li of back) { li.classList.remove('out'); li.inert = false; } }
  $('tabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.textContent === family)));
  slideTab(); say(`${shown().length} moths shown.`);
}
let own = [...tiles];
function sortBy(next) {
  sort = next; const order = {own: () => own, name: () => [...tiles].sort((a, b) => a.moth.name.localeCompare(b.moth.name)), span: () => [...tiles].sort((a, b) => b.moth.span - a.moth.span)}[sort]();
  arrange(() => drawer.append(...order)); pressSort(); say(sort === 'own' ? 'In your order.' : sort === 'name' ? 'Sorted by name.' : 'Largest first.');
}
const pressSort = () => document.querySelectorAll('[data-sort]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sort === sort)));
document.querySelectorAll('[data-sort]').forEach(b => b.addEventListener('click', () => sortBy(b.dataset.sort)));

/** Step one tile past its neighbours. The neighbours move in the page, never the tile in hand, so it keeps the pointer and the focus. */
function moveTo(li, index) {
  const row = shown(), from = row.indexOf(li); if (index === from || index < 0 || index >= row.length) return false;
  arrange(() => { if (index > from) for (const other of row.slice(from + 1, index + 1)) drawer.insertBefore(other, li); else { let after = li; for (const other of row.slice(index, from).reverse()) { after.after(other); after = li; } } });
  own = inOrder(); sort = 'own'; pressSort(); return true;
}
function reorder(li) {
  let from, home;
  const place = () => ({x: li.offsetLeft, y: li.offsetTop});
  track(li.grip, {
    axis: 'both', slop: 3,
    grab() { from = glide.spot(li); home = place(); },
    move({x, y}) {
      glide.hold(li); li.classList.add('held');
      let now = place(); const left = home.x + from.x + x, top = home.y + from.y + y, cx = left + li.offsetWidth / 2, cy = top + li.offsetHeight / 2;
      const row = shown(), over = row.findIndex(o => cx > o.offsetLeft && cx < o.offsetLeft + o.offsetWidth && cy > o.offsetTop && cy < o.offsetTop + o.offsetHeight);
      if (over >= 0 && moveTo(li, over)) now = place();
      li.at = {x: left - now.x, y: top - now.y}; li.style.translate = `${li.at.x}px ${li.at.y}px`;
    },
    end({vx, vy}) { li.classList.remove('held'); glide.release(li, {...li.at, vx, vy}); say(`${li.moth.name} is now number ${shown().indexOf(li) + 1} of ${shown().length}.`); },
  });
  li.grip.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const row = shown(), at = row.indexOf(li), columns = Math.max(1, row.filter(o => o.offsetTop === row[0].offsetTop).length);
    const to = {ArrowLeft: at - 1, ArrowRight: at + 1, ArrowUp: at - columns, ArrowDown: at + columns, Home: 0, End: row.length - 1}[e.key];
    if (to === undefined) return; e.preventDefault();
    if (moveTo(li, to)) { li.scrollIntoView({block: 'nearest'}); say(`${li.moth.name} is now number ${to + 1} of ${row.length}.`); }
  });
}

/* ---------- Tabs: one dark copy of the row, uncovered where the choice is ---------- */
const edge = {left: new Spring(0, {response: .32, rest: .2}), right: new Spring(0, {response: .32, rest: .2})};
for (const name of FAMILIES) { const b = make('button', {type: 'button', textContent: name}); b.setAttribute('aria-pressed', String(name === family)); b.addEventListener('click', () => filter(name)); $('tabs').append(b); $('tabsOn').append(make('span', {textContent: name})); }
function drawTab(now) { const l = edge.left.tick(now), r = edge.right.tick(now); $('tabsOn').style.clipPath = `inset(0 ${$('tabsOn').offsetWidth - r}px 0 ${l}px)`; return !(edge.left.resting && edge.right.resting); }
function slideTab(jump) { const b = $('tabs').children[FAMILIES.indexOf(family)], l = b.offsetLeft, r = l + b.offsetWidth; if (jump) { edge.left.set(l); edge.right.set(r); drawTab(0); } else { send(edge.left, l); send(edge.right, r); animate(drawTab); } }

/* ---------- Opening: the same picture travels, both ways, and can turn round anywhere ---------- */
let serial = 0, current = null; const views = new Set();
function show(tile) {
  if (tile.classList.contains('out')) return; // it is leaving, so it has no place in the row to open from
  const again = [...views].find(v => v.tile === tile); if (again) return again.open();
  current?.close(false); const view = new View(tile); views.add(view); view.open();
}
class View {
  constructor(tile) {
    this.row = shown(); this.index = this.row.indexOf(tile); this.tile = tile; this.key = ++serial;
    this.p = new Spring(0, {response: .5, bounce: .08, rest: .003}); this.s = new Spring(this.index, {response: .45, rest: .002});
    const q = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };
    this.el = q(`<div class="view" role="dialog" tabindex="-1" aria-modal="true" aria-label="Moth"><div class="back"></div><div class="case"><div class="big"></div><div class="words"><div class="entries"></div><div class="go"><button type="button" data-go="-1">Previous</button><button type="button" data-go="1">Next</button><button type="button" data-close>Close</button></div></div></div></div>`);
    [this.back, this.big, this.words, this.entries, this.go] = ['.back', '.big', '.words', '.entries', '.go'].map(c => this.el.querySelector(c));
    this.plates = new Map(); document.body.append(this.el);
    this.el.addEventListener('click', e => { const b = e.target.closest('button'); if (b?.dataset.go) this.page(this.index + +b.dataset.go); else if (b || e.target === this.el || e.target === this.back) this.close(); });
    this.el.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.close(); else if (e.key === 'ArrowRight') this.page(this.index + 1); else if (e.key === 'ArrowLeft') this.page(this.index - 1);
      else if (e.key === 'Tab') { const all = [...this.go.querySelectorAll('button:not(:disabled)')], end = e.shiftKey ? all[0] : all.at(-1); if (document.activeElement === end || document.activeElement === this.el) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); } }
    });
    let from = 0;
    track(this.big, {
      grab: () => { from = this.s.read().value; this.s.set(from); },
      move: ({x}) => { this.s.set(bounded(from - x / this.big.offsetWidth, 0, this.row.length - 1, .25)); animate(this.draw); },
      end: ({vx}) => { const speed = -vx / this.big.offsetWidth, to = clamp(Math.round(throwTo(this.s.target, speed, .25)), this.index - 1, this.index + 1); this.page(clamp(to, 0, this.row.length - 1), speed); },
      drop: () => { send(this.s, this.index); animate(this.draw); },
    });
  }
  open() { current = this; this.el.classList.add('live'); this.el.inert = false; $('page').inert = true; this.goTo(1); this.label(); this.go.querySelector('[data-close]').focus({preventScroll: true}); }
  close(focus = true) {
    // The page answers again from this instant, long before the picture has landed.
    this.el.classList.remove('live'); this.el.inert = true; if (current === this) { current = null; $('page').inert = false; if (focus) { this.tile.open.focus({preventScroll: true}); this.tile.scrollIntoView({block: 'nearest'}); } }
    this.goTo(0);
  }
  goTo(p) { this.hide(); if (calm()) { this.p.set(p); if (!p) return this.end(); this.el.animate([{opacity: 0}, {opacity: 1}], 150); } else this.p.to(p, {bounce: p ? .08 : 0}); this.draw(clock()); animate(this.draw); }
  page(next, velocity) {
    const to = clamp(next, 0, this.row.length - 1); this.index = to; send(this.s, to, velocity === undefined ? {} : {velocity});
    this.tile = this.row[to]; this.hide(); this.label(); animate(this.draw);
  }
  label() { const m = this.tile.moth; this.el.setAttribute('aria-label', m.name); const [a, b] = this.go.children; const lost = document.activeElement; a.disabled = this.index === 0; b.disabled = this.index === this.row.length - 1; if (lost?.disabled) (lost === a ? b : a).focus(); say(`${m.name}, ${this.index + 1} of ${this.row.length}. ${m.note}`); }
  hide() { for (const t of this.row) if (![...views].some(v => v !== this && v.tile === t)) t.art.style.visibility = ''; this.tile.art.style.visibility = 'hidden'; }
  end() { this.el.remove(); views.delete(this); this.tile.art.style.visibility = ''; }
  draw = now => {
    if (!views.has(this)) return false;
    const p = this.p.tick(now), s = this.s.tick(now);
    if (this.p.resting && !this.p.target) { this.end(); return false; }
    for (const [i, plate] of this.plates) if (Math.abs(i - s) >= 1 && i !== this.index) { plate.art.remove(); plate.entry.remove(); this.plates.delete(i); }
    let height = 0, weight = 0;
    for (let i = Math.max(0, Math.floor(s)); i <= Math.min(this.row.length - 1, Math.ceil(s)); i++) if (!this.plates.has(i)) this.add(i);
    if (!this.plates.has(this.index)) this.add(this.index);
    for (const [i, {art, entry}] of this.plates) {
      const d = i - s, near = Math.max(0, 1 - Math.abs(d));
      art.style.transform = `translateX(${d * 100}%)`; entry.style.opacity = clamp(1 - Math.abs(d) * 2.4, 0, 1); entry.style.transform = `translateX(${d * 40}px)`;
      entry.inert = i !== this.index; height += entry.offsetHeight * near; weight += near;
    }
    this.entries.style.height = height / (weight || 1) + 'px';
    // Both boxes are read every frame, so scrolling or resizing mid-flight still lands in the right place.
    if (p === 1) { this.big.style.transform = this.big.style.clipPath = ''; this.big.style.clipPath = 'inset(0 round 4px)'; }
    else { this.big.style.transform = 'none'; const m = between(this.tile.art.getBoundingClientRect(), this.big.getBoundingClientRect(), p, [2, 4]); this.big.style.transform = m.transform; this.big.style.clipPath = m.clipPath; }
    this.back.style.opacity = clamp(p * 1.15, 0, 1); this.words.style.opacity = clamp((p - .5) / .45, 0, 1); this.words.style.transform = p === 1 ? '' : `translateY(${(1 - p) * 18}px)`;
    return !(this.p.resting && this.s.resting);
  };
  add(i) {
    const {moth} = this.row[i], art = make('div', {innerHTML: drawMoth(moth, `v${this.key}-${moth.id}`)});
    const entry = make('div', {className: 'entry'}, make('h2', {textContent: moth.name}), make('p', {className: 'fact', textContent: `${moth.family}, ${moth.span} mm across`}), make('p', {textContent: moth.note}));
    this.big.append(art); this.entries.append(entry); this.plates.set(i, {art, entry});
  }
}
addEventListener('resize', () => { slideTab(true); current?.draw(clock()); });
onCalmChange(() => { if (calm()) for (const v of [...views]) { v.p.set(v.p.target); v.s.set(v.s.target); v.draw(clock()); } });
slideTab(true); document.fonts?.ready.then(() => slideTab(true));
