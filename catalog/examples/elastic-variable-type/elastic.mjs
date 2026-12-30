// ELASTIC: width and weight as material, using a variable font's own axes. Original Praxis code, no dependencies.
// Needs a font with width (wdth) and weight (wght) axes that is already loaded.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const HIDDEN = 'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
const STOPS = 12, clamp = x => Math.min(1, Math.max(0, x)), mix = (a, b, t) => a + (b - a) * t;
const dress = (s, [width, weight]) => { s.fontStretch = width + '%'; s.fontWeight = weight; };

/** Advance width of each distinct letter, in ems, at steps from the thinnest to the fullest setting. */
function measure(el, letters, thin, full) {
  const box = document.createElement('span'); box.ariaHidden = 'true'; box.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font-size:200px;letter-spacing:0;font-kerning:none;text-rendering:geometricPrecision;left:0;top:0';
  const cells = new Map();
  for (const letter of new Set(letters)) cells.set(letter, Array.from({length: STOPS + 1}, (_, i) => { const s = document.createElement('span'); s.style.display = 'inline-block'; s.textContent = letter; dress(s.style, [mix(thin[0], full[0], i / STOPS), mix(thin[1], full[1], i / STOPS)]); box.append(s); return s; }));
  el.append(box); const out = new Map([...cells].map(([k, list]) => [k, list.map(s => s.getBoundingClientRect().width / 200)])); box.remove(); return out;
}

/**
 * A line of display type that always fills its container exactly. Letters near the point of attention swell,
 * and the rest give up precisely that much width. `thin` and `full` are [width %, weight] pairs.
 */
export function elasticLine(el, {thin = [50, 260], full = [150, 900], rest = .42, reach = .16, swell = .95} = {}) {
  const text = el.textContent.trim(), letters = [...text], table = measure(el, letters, thin, full);
  const real = document.createElement('span'); real.style.cssText = HIDDEN; real.textContent = text;
  const row = document.createElement('span'); row.ariaHidden = 'true'; row.style.cssText = 'display:flex;font-kerning:none;white-space:pre;letter-spacing:0;text-rendering:geometricPrecision';
  const cells = letters.map(l => { const s = document.createElement('span'); s.textContent = l; row.append(s); return s; });
  el.style.position ||= 'relative'; el.style.contain = 'inline-size'; // the container sets the width, never the type
  el.replaceChildren(real, row);
  const wide = (letter, t) => { const w = table.get(letter), x = clamp(t) * STOPS, i = Math.min(STOPS - 1, Math.floor(x)); return mix(w[i], w[i + 1], x - i); };
  const total = f => letters.reduce((sum, l, i) => sum + wide(l, f(i)), 0);
  let size = 0, slack = 0, at = .5, force = 0, goalAt = .5, goalForce = 0, raf = 0, last = 0, centers = [];
  function draw() {
    const lift = i => { const d = (centers[i] - at) / reach; return force * swell * Math.exp(-d * d); };
    // Find the common setting that makes the widths add up to the container.
    const goal = el.clientWidth / size; let low = -1, high = 1; for (let k = 0; k < 24; k++) { const mid = (low + high) / 2; if (total(i => mid + lift(i)) > goal) high = mid; else low = mid; }
    cells.forEach((s, i) => { const t = clamp(low + lift(i)); dress(s.style, [mix(thin[0], full[0], t).toFixed(2), mix(thin[1], full[1], t).toFixed(1)]); });
    // Browsers may round letters to whole pixels, so share what is left over (a fraction of a pixel each) between them.
    const drawn = cells.reduce((sum, s) => sum + s.getBoundingClientRect().width, 0) - slack * cells.length;
    slack = (el.clientWidth - drawn) / cells.length; row.style.letterSpacing = slack.toFixed(4) + 'px'; slack = Number(slack.toFixed(4));
  }
  function layout() {
    size = el.clientWidth / total(() => rest); row.style.fontSize = size + 'px';
    let x = 0; const sum = total(() => rest); centers = letters.map(l => { const w = wide(l, rest), c = (x + w / 2) / sum; x += w; return c; }); draw();
  }
  function step(now) {
    raf = 0; const dt = Math.min(.05, last ? (now - last) / 1000 : 1 / 60), k = reduced.matches ? 1 : 1 - Math.exp(-11 * dt); last = now;
    at += (goalAt - at) * k; force += (goalForce - force) * k;
    if (Math.abs(goalAt - at) + Math.abs(goalForce - force) < .002) { at = goalAt; force = goalForce; last = 0; } else raf = requestAnimationFrame(step);
    draw();
  }
  const ask = () => { raf ||= requestAnimationFrame(step); };
  let width = 0; const sized = new ResizeObserver(() => { if (el.clientWidth !== width) { width = el.clientWidth; layout(); } }); sized.observe(el); layout();
  return {
    /** Where attention sits, 0 to 1 along the line, or null to let go. */
    attend(x, strength = 1) { if (x === null) goalForce = 0; else { if (force < .01) at = x; goalAt = x; goalForce = strength; } ask(); },
    get settled() { return !raf; }, get strain() { return force; },
    destroy() { cancelAnimationFrame(raf); sized.disconnect(); el.textContent = text; },
  };
}

/** Lets a label go bold without moving its neighbors: finds the narrower width at which the bold is as long as the regular. */
export function steadyWeight(el, {weight = 850, range = [50, 150]} = {}) {
  el.style.textRendering = 'geometricPrecision'; // letters keep fractional widths, or the match is only as close as a pixel per letter
  const probe = el.cloneNode(true); probe.removeAttribute('id'); probe.ariaHidden = 'true'; probe.inert = true;
  probe.style.cssText = 'position:absolute;visibility:hidden;width:max-content;transition:none'; el.after(probe);
  const now = getComputedStyle(el), plain = [parseFloat(now.fontStretch), now.fontWeight]; dress(probe.style, plain);
  const goal = probe.getBoundingClientRect().width; let [low, high] = range;
  for (let i = 0; i < 14; i++) { const mid = (low + high) / 2; dress(probe.style, [mid, weight]); if (probe.getBoundingClientRect().width > goal) high = mid; else low = mid; }
  probe.remove(); el.style.setProperty('--steady-width', low.toFixed(2) + '%'); el.style.setProperty('--steady-weight', weight); return low;
}
