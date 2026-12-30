// Host page for SLIPSTREAM. Original Praxis code; the reusable part is flow.mjs.
import {flow, silhouette} from './flow.mjs';
const $ = id => document.getElementById(id), reduced = matchMedia('(prefers-reduced-motion: reduce)'), chosen = n => document.querySelector(`input[name=${n}]:checked`).value;
let undo = [];
export function unmount() { for (const f of undo.splice(0).reverse()) f(); $('controls').disabled = true; $('shape').hidden = true; }
export async function mount() {
  unmount(); await Promise.all([document.fonts.load('18px Literata'), document.fonts.load('800 80px Fraunces')]).catch(() => {});
  const life = new AbortController(), on = (el, type, f) => el.addEventListener(type, f, {signal: life.signal}); undo.push(() => life.abort());
  const field = $('field'), handle = $('shape'), text = flow($('story')); undo.push(() => text.destroy());
  const shape = {x: 0, y: 0, size: 0, rows: []}; let raf = 0, drifting = false, clock = 0, last = 0, anchor, width = 0;
  const paint = kind => (g, s) => { g.fillStyle = getComputedStyle(handle).color; if (kind === 'disc') { g.beginPath(); g.arc(s / 2, s / 2, s * .47, 0, 7); return g.fill(); }
    let px = s; const fit = () => { g.font = `800 ${px}px Fraunces, Georgia, serif`; const m = g.measureText(kind); return {m, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent}; };
    let f = fit(); px *= .96 * Math.min(s / f.w, s / f.h); f = fit(); g.fillText(kind, (s - f.w) / 2 + f.m.actualBoundingBoxLeft, (s - f.h) / 2 + f.m.actualBoundingBoxAscent); };
  function reshape() {
    const size = Math.round(Math.min(field.clientWidth * .52, 380)), kind = chosen('kind'), center = shape.size ? [shape.x + shape.size / 2, shape.y + shape.size / 2] : null;
    Object.assign(shape, silhouette(size, paint(kind))); if (center) { shape.x = center[0] - size / 2; shape.y = center[1] - size / 2; }
    const c = handle.firstElementChild, dpr = Math.min(devicePixelRatio || 1, 2); c.width = c.height = size * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr); paint(kind)(g, size); handle.style.width = handle.style.height = size + 'px';
  }
  function render() {
    // At least a third of the shape stays inside, so it can always be fetched back.
    const third = shape.size / 3; shape.x = Math.min(field.clientWidth - third * 2, Math.max(-third, shape.x)); shape.y = Math.min(Math.max(0, text.height - third * 2), Math.max(-third, shape.y));
    const start = performance.now(), lines = text.draw(shape, {sides: chosen('sides')}); field.dataset.ms = (performance.now() - start).toFixed(2); field.dataset.lines = lines.length;
    handle.style.transform = `translate(${shape.x}px,${shape.y}px)`;
  }
  const ask = () => { raf ||= requestAnimationFrame(tick); };
  function tick(now) { raf = 0; if (drifting) { clock += last ? Math.min(50, now - last) / 1000 : 0; last = now; shape.x = anchor[0] + Math.sin(clock * .5) * field.clientWidth * .22; shape.y = anchor[1] + Math.sin(clock * .83) * 90; } render(); if (drifting && !document.hidden) ask(); }
  function drift(go) { drifting = go; last = 0; clock = 0; anchor = [shape.x, shape.y]; $('drift').setAttribute('aria-pressed', String(go)); $('drift').textContent = go ? 'Hold still' : 'Drift'; if (go) ask(); }
  function start() { width = field.clientWidth; text.reset(); reshape(); render(); shape.x = (width - shape.size) * (width > 800 ? .5 : .85); shape.y = text.lead * 3; text.reset(); render(); }
  $('controls').disabled = false; handle.hidden = false; start(); undo.push(() => cancelAnimationFrame(raf));
  let grab = null;
  on(handle, 'pointerdown', e => { if (e.button) return; drift(false); handle.setPointerCapture(e.pointerId); grab = [e.clientX - shape.x, e.clientY - shape.y]; });
  on(handle, 'pointermove', e => { if (!grab) return; shape.x = e.clientX - grab[0]; shape.y = e.clientY - grab[1]; ask(); });
  for (const type of ['pointerup', 'pointercancel']) on(handle, type, () => { grab = null; });
  on(handle, 'keydown', e => { const move = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key]; if (!move || e.altKey || e.ctrlKey || e.metaKey) return; e.preventDefault(); drift(false); const by = e.shiftKey ? 60 : 18; shape.x += move[0] * by; shape.y += move[1] * by; ask(); });
  on($('controls'), 'change', () => { reshape(); ask(); }); on($('drift'), 'click', () => drift(!drifting));
  on(reduced, 'change', () => { if (reduced.matches) drift(false); }); on(document, 'visibilitychange', () => { last = 0; if (drifting) ask(); });
  const sized = new ResizeObserver(() => { if (field.clientWidth !== width) { drift(false); start(); } }); sized.observe(field); undo.push(() => sized.disconnect());
  return unmount;
}
mount();
