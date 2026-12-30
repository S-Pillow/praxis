// SLIPSTREAM: running text that parts around a movable shape. Original Praxis code.
// Line breaking and measuring come from @chenglou/pretext, so nothing here asks the browser to lay text out.
import {layoutNextLine, prepareWithSegments} from './lib/pretext.module.js';
const HIDDEN = 'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%)';

/** Outline of anything drawn on a canvas, as solid stretches per pixel row. `paint(ctx, size)` draws it. */
export function silhouette(size, paint) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', {willReadFrequently: true}); paint(g, size);
  const {data} = g.getImageData(0, 0, size, size), rows = [];
  for (let y = 0; y < size; y++) { const row = []; let from = -1; for (let x = 0; x <= size; x++) { const solid = x < size && data[(y * size + x) * 4 + 3] > 40; if (solid && from < 0) from = x; else if (!solid && from >= 0) { row.push([from, x]); from = -1; } } rows.push(row); }
  return {size, rows};
}
/** Joins overlapping stretches. */
const merge = list => { list.sort((a, b) => a[0] - b[0]); const out = []; for (const [a, b] of list) { const last = out.at(-1); if (last && a <= last[1]) last[1] = Math.max(last[1], b); else out.push([a, b]); } return out; };

/** Free stretches of a band `y` to `y + tall` between `left` and `right`, `gap` clear of the shape on every side. */
export function openings(shape, y, tall, left, right, {gap = 14, least = 72, sides = 'both'} = {}) {
  const first = Math.max(0, Math.floor(y - gap - shape.y)), last = Math.min(shape.size - 1, Math.ceil(y + tall + gap - shape.y)), solid = [];
  for (let r = first; r <= last; r++) for (const [a, b] of shape.rows[r]) solid.push([a + shape.x - gap, b + shape.x + gap]);
  let from = left; const free = [];
  for (const [a, b] of merge(solid)) { if (a > from) free.push([from, Math.min(a, right)]); from = Math.max(from, b); if (from >= right) break; }
  if (from < right) free.push([from, right]);
  const wide = free.filter(([a, b]) => b - a >= least);
  return sides === 'one' && wide.length > 1 ? [wide.reduce((a, b) => b[1] - b[0] > a[1] - a[0] ? b : a)] : wide;
}

/** Sets the paragraphs of `el` in columns around `shape` ({x, y, size, rows}). The original paragraphs stay for screen readers. */
export function flow(el, {columnWidth = 380, columnGap = 44, indent = 1.4, gap = 14} = {}) {
  const source = [...el.children], style = getComputedStyle(source[0]), size = parseFloat(style.fontSize), lead = Math.round(parseFloat(style.lineHeight));
  const font = `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`, paragraphs = source.map(p => prepareWithSegments(p.textContent.replace(/\s+/g, ' ').trim(), font));
  const real = document.createElement('div'), sheet = document.createElement('div'); real.style.cssText = HIDDEN; real.append(...source); sheet.ariaHidden = 'true';
  sheet.style.cssText = `position:relative;font:${font};line-height:${lead}px`; sheet.style.fontFamily = style.fontFamily; el.append(real, sheet);
  const pool = []; let height = 0;
  function set(shape, tall, sides) {
    const width = el.clientWidth, count = Math.max(1, Math.floor((width + columnGap) / (columnWidth + columnGap))), wide = (width - columnGap * (count - 1)) / count, rows = Math.floor(tall / lead), lines = [];
    let p = 0, cursor, column = 0, row = 0;
    while (p < paragraphs.length && column < count) {
      const left = column * (wide + columnGap);
      for (const [a, b] of openings(shape, row * lead, lead, left, left + wide, {gap, sides})) {
        const inset = !cursor && p ? size * indent : 0; if (b - a - inset < 72) continue;
        const line = layoutNextLine(paragraphs[p], b - a - inset, cursor); if (!line) { p++; cursor = undefined; break; }
        if (line.end.graphemeIndex && b - a < wide) continue; // a word would be chopped: leave this opening empty
        cursor = line.end; const text = line.text.trimEnd(), spaces = text.split(' ').length - 1, last = line.end.segmentIndex >= paragraphs[p].segments.length, extra = spaces ? (b - a - inset - line.width) / spaces : 0;
        lines.push({x: a + inset, y: row * lead, text, width: line.width, room: b - a - inset, space: !last && extra < size * .5 ? Math.max(0, extra) : 0});
        if (last) { p++; cursor = undefined; break; } // the next paragraph starts on its own line
      }
      if (++row >= rows) { row = 0; column++; }
    }
    return {lines, fits: p >= paragraphs.length, count};
  }
  function draw(shape, {sides = 'both'} = {}) {
    let result = set(shape, height, sides);
    while (!result.fits) { height += lead * 2; result = set(shape, height, sides); } // grows when needed; never jumps back while dragging
    sheet.style.height = height + 'px';
    result.lines.forEach((l, i) => { const s = pool[i] ??= sheet.appendChild(Object.assign(document.createElement('span'), {style: 'position:absolute;left:0;top:0;white-space:pre'})); if (s.textContent !== l.text) s.textContent = l.text; s.style.transform = `translate(${l.x.toFixed(2)}px,${l.y}px)`; s.style.wordSpacing = l.space.toFixed(3) + 'px'; s.hidden = false; });
    for (let i = result.lines.length; i < pool.length; i++) pool[i].hidden = true;
    return result.lines;
  }
  return {draw, reset() { height = lead * 8; }, get height() { return height; }, lead, destroy() { el.replaceChildren(...source); }};
}
