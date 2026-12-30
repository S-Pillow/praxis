// Host page for ELASTIC. Original Praxis code; the reusable part is elastic.mjs.
import {elasticLine, steadyWeight} from './elastic.mjs';
const $ = id => document.getElementById(id), reduced = matchMedia('(prefers-reduced-motion: reduce)');
let undo = [];
export const lines = [];
export function unmount() { for (const f of undo.splice(0)) f(); lines.length = 0; }
export async function mount() {
  unmount(); await Promise.all(['100', '900'].map(w => document.fonts.load(`${w} 40px Anybody`))).catch(() => {});
  const life = new AbortController(), on = (el, type, f) => el.addEventListener(type, f, {signal: life.signal}); undo.push(() => life.abort());
  const poster = $('poster');
  for (const el of poster.children) lines.push(elasticLine(el)); undo.push(() => lines.forEach(l => l.destroy()));
  // Lines further from the pointer feel it less, so the bulge is round rather than a column.
  const pull = (x, y) => [...poster.children].forEach((el, i) => { const r = el.getBoundingClientRect(), d = y === null ? 0 : (y - r.top - r.height / 2) / (poster.clientHeight * .42); lines[i].attend((x - r.left) / r.width, Math.exp(-d * d)); });
  const release = () => lines.forEach(l => l.attend(null));
  on(poster, 'pointermove', e => { if (!reduced.matches || e.buttons) pull(e.clientX, e.clientY); });
  on(poster, 'pointerdown', e => pull(e.clientX, e.clientY));
  on(poster, 'pointerleave', release);
  const slide = () => { const r = poster.firstElementChild.getBoundingClientRect(); pull(r.left + r.width * $('place').value / 100, null); };
  on($('place'), 'input', slide); on($('release'), 'click', release);

  let own; const write = () => { own?.destroy(); own = null; $('own').textContent = $('text').value.trim(); if ($('own').textContent) own = elasticLine($('own'), {rest: .5}); };
  on($('text'), 'input', write); write(); undo.push(() => own?.destroy());
  on($('own'), 'pointermove', e => { const r = $('own').getBoundingClientRect(); if (!reduced.matches) own?.attend((e.clientX - r.left) / r.width); }); on($('own'), 'pointerleave', () => own?.attend(null));
  const links = [...document.querySelectorAll('nav a')], current = links.find(a => a.ariaCurrent); if (current) current.removeAttribute('aria-current');
  links.forEach(a => { a.style.transition = 'none'; steadyWeight(a); }); current?.setAttribute('aria-current', 'true'); requestAnimationFrame(() => links.forEach(a => { a.style.transition = ''; }));
  return unmount;
}
mount();
