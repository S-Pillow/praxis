// Host page for CADENCE. Original Praxis code; the reusable part is cadence.mjs.
import {onScroll, readAlong, reducedMotion, reveal, swapper} from './cadence.mjs';
import './lib/number-flow.module.js';

const $ = id => document.getElementById(id), chosen = name => document.querySelector(`input[name=${name}]:checked`).value;
const PACE = {letter: {stagger: 34, duration: 760}, word: {stagger: 110, duration: 820}, line: {stagger: 190, duration: 980}};
let act, undo = [];
const label = () => { $('play').textContent = act.running ? 'Pause' : 'Play'; };

export function unmount() { act?.destroy(); act = null; for (const f of undo.splice(0)) f(); $('controls').disabled = true; }
export async function mount() {
  unmount(); await document.fonts.ready;
  const life = new AbortController(), on = (el, type, f) => el.addEventListener(type, f, {signal: life.signal}); undo.push(() => life.abort());
  $('controls').disabled = false;
  const status = () => { $('status').textContent = reducedMotion.matches ? 'Your system asks for less motion, so Play goes straight to the end. The slider still works.' : ''; };
  function compose(play) {
    act?.destroy(); const by = chosen('by');
    act = reveal($('line'), {effect: chosen('effect'), by, order: chosen('order'), ...PACE[by], onframe(p) { $('scrub').value = Math.round(p * 1000); if (act) label(); }});
    if (play) act.play(); else act.seek(1); label();
  }
  on($('controls'), 'change', e => { if (e.target.type === 'radio') compose(true); });
  on($('scrub'), 'input', e => { act.seek(e.target.value / 1000); label(); });
  on($('play'), 'click', () => { if (act.running) act.pause(); else { if (act.progress >= 1) act.seek(0); act.play(); } label(); });
  on($('back'), 'click', () => { if (act.progress <= 0) act.seek(1); act.reverse(); label(); });
  on(reducedMotion, 'change', status); status(); compose(true);

  undo.push(readAlong($('read'), {waiting: '#c07a97'}));

  const word = swapper($('word')); undo.push(() => word.destroy());
  const press = (box, button) => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  on($('words'), 'click', e => { const b = e.target.closest('button'); if (b) { press($('words'), b); word.to(b.textContent); } });

  const figure = $('figure'), show = b => {
    figure.format = b.dataset.style === 'currency' ? {style: 'currency', currency: 'EUR', maximumFractionDigits: 0} : b.dataset.style === 'unit' ? {style: 'unit', unit: 'gram', maximumFractionDigits: 1} : {};
    figure.update(Number(b.dataset.value));
  };
  figure.locales = 'en-GB'; on($('sums'), 'click', e => { const b = e.target.closest('button'); if (b) { press($('sums'), b); show(b); } });
  show($('sums').querySelector('[aria-pressed=true]'));

  // The sentence travels as the page scrolls. With reduced motion it is set smaller and rests with the whole phrase in view.
  const road = $('road').getTotalLength(), walker = $('walker'), wide = walker.getComputedTextLength();
  const place = p => walker.setAttribute('startOffset', reducedMotion.matches ? 1590 : 1500 + 1500 - p * (wide + 1000));
  if (road) undo.push(onScroll($('curve'), place, {enter: 1, leave: 0}));
  on(reducedMotion, 'change', () => dispatchEvent(new Event('resize')));
  return unmount;
}
mount();
