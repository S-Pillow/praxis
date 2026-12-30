// CADENCE: text motion without a framework. Original Praxis code, no dependencies.
// The real sentence always stays in the page for screen readers, search and copying;
// the moving pieces are a hidden-from-assistive-technology copy.
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const HIDDEN = 'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
const JOINED = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Mongolian}\p{Script=Nko}]/u; // letters connect, so never separate them
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const cut = (text, granularity, lang) => Intl.Segmenter ? [...new Intl.Segmenter(lang || undefined, {granularity}).segment(text)].map(s => s.segment) : granularity === 'grapheme' ? [...text] : [text];
const span = style => { const s = document.createElement('span'); s.style.cssText = style; return s; };

/** Replace an element's plain text with a readable original plus a movable copy. Nested markup is refused rather than lost. */
export function split(el, {letters = false} = {}) {
  if (el.firstElementChild) throw new Error('split() needs an element that contains only text');
  const text = el.textContent.replace(/\s+/g, ' ').trim(), lang = el.closest('[lang]')?.lang;
  const real = span(HIDDEN), copy = span(''); real.textContent = text; copy.ariaHidden = 'true';
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const words = [], pieces = [];
  const piece = (holder, value) => { const outer = span('display:inline-block;white-space:pre'), inner = span('display:inline-block;white-space:pre;will-change:transform'); inner.textContent = value; outer.append(inner); holder.append(outer); return {outer, inner, value}; };
  text.split(' ').forEach((chunk, i) => {
    if (i) copy.append(' ');
    for (const part of UNSPACED.test(chunk) ? cut(chunk, 'word', lang) : [chunk]) {
      const box = span('display:inline-block;white-space:nowrap'); copy.append(box);
      const mine = (letters && !JOINED.test(part) ? cut(part, 'grapheme', lang) : [part]).map(value => ({...piece(box, value), word: words.length}));
      words.push(box); pieces.push(...mine);
    }
  });
  el.replaceChildren(real, copy);
  return {text, words, pieces, copy, real, restore() { el.textContent = text; }};
}

const EFFECTS = {
  rise: {mask: true, from: {transform: 'translateY(115%)'}, to: {transform: 'none'}},
  focus: {from: {opacity: 0, filter: 'blur(.32em)', transform: 'scale(1.12)'}, to: {opacity: 1, filter: 'blur(0)', transform: 'none'}},
  fold: {from: {opacity: 0, transform: 'perspective(5em) rotateX(-96deg)'}, to: {opacity: 1, transform: 'perspective(5em) rotateX(0)'}, origin: '50% 100%'},
  spread: {from: {opacity: 0, transform: 'scaleX(0)'}, to: {opacity: 1, transform: 'none'}, origin: '0 50%'},
  type: {from: {opacity: 0}, to: {opacity: 1}, easing: 'steps(1, end)', duration: 1},
};
export const effects = Object.keys(EFFECTS);

/**
 * One reversible entrance. `by`: letter, word or line. `order`: start, end, center or scatter.
 * Lines are found from the real layout and found again when the width changes.
 */
export function reveal(el, {effect = 'rise', by = 'word', order = 'start', duration = 700, stagger = 45, easing = 'cubic-bezier(.2,.8,.2,1)', onframe = () => {}} = {}) {
  const look = EFFECTS[effect], parts = split(el, {letters: by === 'letter'}), {pieces, words} = parts;
  const span_ = look.duration ?? duration; let total = 1, raf = 0, dead = false, width = -1;
  const moves = pieces.map(({outer, inner}) => {
    if (look.mask) outer.style.clipPath = 'inset(-.12em -.3em -.22em)'; // room for accents, descenders and overhang
    if (look.origin) inner.style.transformOrigin = look.origin;
    const a = inner.animate([look.from, look.to], {duration: span_, easing: look.easing ?? easing, fill: 'both'}); a.pause(); return a;
  });
  function time() {
    let line = -1, top = -1e9; const lines = words.map(w => { if (w.offsetTop > top + 2) { line++; top = w.offsetTop; } return line; });
    const slot = pieces.map((p, i) => by === 'line' ? lines[p.word] : i), count = Math.max(...slot) + 1;
    const turn = s => order === 'end' ? count - 1 - s : order === 'center' ? Math.abs(s - (count - 1) / 2) : order === 'scatter' ? (s * 0.6180339887 % 1) * (count - 1) : s;
    const delays = slot.map(s => turn(s) * stagger), before = moves.length ? progress() : 0, lead = Math.min(...delays);
    total = Math.max(...delays) - lead + span_;
    moves.forEach((a, i) => { a.effect.updateTiming({delay: delays[i] - lead, endDelay: total - span_ - delays[i] + lead}); });
    return before;
  }
  // Every piece shares one clock, so reversing halfway retraces the same path.
  const now = () => Number(moves[0]?.currentTime ?? 0), progress = () => Math.min(1, Math.max(0, now() / total));
  const seek = p => { stop(); for (const a of moves) { a.pause(); a.currentTime = p * total; } onframe(progress()); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  const watch = () => { raf = 0; if (dead) return; onframe(progress()); if (moves.some(a => a.playState === 'running')) raf = requestAnimationFrame(watch); };
  function go(rate) {
    if (dead) return; const at = progress();
    if (reducedMotion.matches) return seek(rate > 0 ? 1 : 0);
    if (rate > 0 ? at >= 1 : at <= 0) return onframe(at);
    for (const a of moves) { const t = a.currentTime; a.pause(); a.playbackRate = rate; a.currentTime = t; a.play(); }
    stop(); raf = requestAnimationFrame(watch);
  }
  const calm = () => { if (reducedMotion.matches && moves[0]?.playState === 'running') seek(moves[0].playbackRate > 0 ? 1 : 0); };
  reducedMotion.addEventListener('change', calm);
  const sized = new ResizeObserver(() => { if (el.clientWidth === width) return; width = el.clientWidth; if (by !== 'line') return; const running = moves[0]?.playState === 'running', rate = moves[0]?.playbackRate, at = time(); seek(at); if (running) go(rate); });
  time(); seek(0); width = el.clientWidth; sized.observe(el);
  return {
    play: () => go(1), reverse: () => go(-1), pause() { stop(); moves.forEach(a => a.pause()); onframe(progress()); }, seek,
    get progress() { return progress(); }, get running() { return moves[0]?.playState === 'running'; }, get length() { return total; },
    /** Put the untouched text back. Do this once an entrance is done, so kerning and ligatures return. */
    destroy() { if (dead) return; dead = true; stop(); sized.disconnect(); reducedMotion.removeEventListener('change', calm); moves.forEach(a => a.cancel()); parts.restore(); },
  };
}

/** Calls `fn` with 0 to 1 as an element's middle crosses the viewport from `enter` to `leave` (fractions of its height). Reversible. */
export function onScroll(el, fn, {enter = .85, leave = .35, root = window} = {}) {
  let raf = 0; const measure = () => { raf = 0; const r = el.getBoundingClientRect(), h = innerHeight, from = h * enter - r.top, all = h * (enter - leave) + r.height; fn(Math.min(1, Math.max(0, from / all))); };
  const ask = () => { raf ||= requestAnimationFrame(measure); };
  root.addEventListener('scroll', ask, {passive: true}); addEventListener('resize', ask); measure();
  return () => { cancelAnimationFrame(raf); root.removeEventListener('scroll', ask); removeEventListener('resize', ask); };
}

/** Words take on full color as the paragraph is scrolled. Give the waiting color enough contrast to be read early. */
export function readAlong(el, {waiting, reading = 'currentColor', ...range} = {}) {
  const parts = split(el), n = parts.pieces.length; let last = -1;
  for (const p of parts.pieces) p.inner.style.cssText += ';will-change:auto;transition:color .25s';
  const off = onScroll(el, p => { const lit = Math.round(p * n); if (lit === last) return; last = lit; parts.pieces.forEach((q, i) => { q.inner.style.color = i < lit ? reading : waiting; }); }, range);
  return () => { off(); parts.restore(); };
}

/** One word gives way to another and the line closes up around it. Calling again midway continues from what is on screen. */
export function swapper(el, {duration = 520, stagger = 22, easing = 'cubic-bezier(.2,.8,.2,1)'} = {}) {
  let word = el.textContent.trim(), layer, resize; const real = span(HIDDEN); real.textContent = word;
  el.style.cssText += ';display:inline-grid;position:relative;white-space:pre;vertical-align:baseline'; el.replaceChildren(real);
  const build = value => {
    const box = span('grid-area:1/1;justify-self:start;white-space:pre'); box.ariaHidden = 'true';
    const bits = (JOINED.test(value) ? [value] : cut(value, 'grapheme', el.closest('[lang]')?.lang)).map(v => { const s = span('display:inline-block;white-space:pre'); s.textContent = v; box.append(s); return s; });
    el.append(box); return {box, bits, moves: []};
  };
  layer = build(word);
  return {
    get word() { return word; },
    to(next) {
      if (next === word) return; word = next; real.textContent = next;
      const old = layer, from = el.getBoundingClientRect().width; resize?.cancel(); layer = build(next);
      old.box.style.position = 'absolute'; const wide = layer.box.getBoundingClientRect().width;
      if (reducedMotion.matches) { el.querySelectorAll('[aria-hidden]').forEach(b => { if (b !== layer.box) b.remove(); }); return; }
      const last = old.bits.map((b, i) => { const s = getComputedStyle(b), at = {transform: s.transform, opacity: s.opacity}; old.moves[i]?.cancel(); return b.animate([at, {transform: 'translateY(-.7em) rotate(-6deg)', opacity: 0}], {duration: duration * .6, delay: i * stagger * .6, easing: 'cubic-bezier(.4,0,1,1)', fill: 'both'}); });
      Promise.allSettled(last.map(a => a.finished)).then(() => old.box.remove());
      layer.moves = layer.bits.map((b, i) => b.animate([{transform: 'translateY(.75em) rotate(8deg)', opacity: 0}, {transform: 'none', opacity: 1}], {duration, delay: 90 + i * stagger, easing, fill: 'both'}));
      resize = el.animate([{width: from + 'px'}, {width: wide + 'px'}], {duration, easing});
    },
    destroy() { resize?.cancel(); el.removeAttribute('style'); el.textContent = word; },
  };
}
