// MARGIN. Adds reading progress, text size, notes that open in place on small screens, and the moving-tower figure.
(() => {
  const $ = id => document.getElementById(id), root = document.documentElement, NS = 'http://www.w3.org/2000/svg';
  document.body.classList.add('js'); $('reading').hidden = $('year-label').hidden = false;

  const links = [...document.querySelectorAll('.contents a')], parts = links.map(a => document.querySelector(a.hash)), story = $('story');
  let queued = false, aimed = -1;
  function read() {
    queued = false; const box = story.getBoundingClientRect();
    root.style.setProperty('--read', Math.min(1, Math.max(0, (innerHeight * .5 - box.top) / box.height)));
    // A fixed line near the top, so a short section is not skipped on a tall window. At the very end, the last section counts.
    let at = 0; parts.forEach((h, i) => { if (h.getBoundingClientRect().top < 160) at = i; });
    if (innerHeight + scrollY >= root.scrollHeight - 2) at = parts.length - 1;
    if (aimed >= 0) at = aimed;
    links.forEach((a, i) => i === at ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  }
  // A chosen link stays marked until the reader moves on, even where the page is too short to bring its heading to the top.
  links.forEach((a, i) => a.addEventListener('click', () => { aimed = i; ask(); }));
  for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown']) addEventListener(type, () => { aimed = -1; }, {passive: true});
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(read); } };
  addEventListener('scroll', ask, {passive: true}); addEventListener('resize', ask);

  // Changing the text size keeps the paragraph you were reading in place.
  $('reading').addEventListener('change', e => {
    const mark = [...story.querySelectorAll('p,h2')].find(p => p.getBoundingClientRect().bottom > 0), old = mark.getBoundingClientRect().top;
    root.dataset.size = e.target.value; scrollBy({top: mark.getBoundingClientRect().top - old, behavior: 'instant'}); ask();
  });

  const narrow = matchMedia('(max-width: 1080px)'), refs = [...document.querySelectorAll('.ref')];
  for (const ref of refs) {
    const note = $(ref.dataset.note); ref.hidden = false; ref.ariaLabel = 'Note ' + ref.textContent;
    ref.onclick = () => { const open = note.classList.toggle('open'); ref.setAttribute('aria-expanded', open); };
  }
  // On wide screens every note is already visible in the margin, so its number is not a control there.
  const notes = () => refs.forEach(ref => { ref.tabIndex = narrow.matches ? 0 : -1; if (narrow.matches) ref.setAttribute('aria-expanded', $(ref.dataset.note).classList.contains('open')); else ref.removeAttribute('aria-expanded'); });
  narrow.addEventListener('change', notes); notes();

  // Figure: 1 metre is 1.05 units. The world is measured from the cliff edge of 1890 and moves inland to the right.
  const rows = [...$('moves').tBodies[0].rows].map(r => ({year: +r.dataset.year, before: r.dataset.before ? +r.dataset.before : null, after: r.dataset.after ? +r.dataset.after : null}));
  const stages = []; let edge = 0;
  rows.forEach((r, i) => { if (i) edge = stages[i - 1].tower - r.before; stages.push({year: r.year, edge, tower: r.after === null ? stages[i - 1].tower : edge + r.after}); });
  const SCALE = 1.05, X = m => 150 + m * SCALE, GROUND = 214, wobble = [0, 9, -5, 7, -3];
  const make = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; return e; };
  function draw() {
    const year = +$('year').value, next = stages.findIndex(s => s.year > year), i = next < 0 ? stages.length - 1 : next - 1, now = stages[i], then = stages[Math.min(i + 1, stages.length - 1)];
    const t = then === now ? 0 : (year - now.year) / (then.year - now.year), cliff = now.edge + (then.edge - now.edge) * t, gap = Math.round(now.tower - cliff), x = X(cliff), tx = X(now.tower);
    $('land').setAttribute('d', `M1000 ${GROUND}H${x}` + wobble.map((w, n) => `L${x - 4 - n * 5 + w} ${GROUND + 30 + n * 34}`).join('') + 'V380H1000Z');
    $('tower').setAttribute('transform', `translate(${tx} ${GROUND})`);
    $('ghosts').replaceChildren(...stages.slice(0, i).filter(s => s.tower !== now.tower).flatMap(s => [make('path', {d: `M${X(s.tower) - 20} ${GROUND}l7-118h26l7 118Z`}), make('text', {x: X(s.tower), y: GROUND - 128}, String(s.year))]));
    $('gap').firstElementChild.setAttribute('d', `M${x} ${GROUND + 22}H${tx}M${x} ${GROUND + 14}v16M${tx} ${GROUND + 14}v16`);
    const label = $('gap').lastElementChild; label.setAttribute('x', (x + tx) / 2); label.setAttribute('y', GROUND + 54); label.textContent = `${gap} m`;
    $('year-out').value = year; const moved = rows.find(r => r.year === year && r.before !== null && r.after !== null);
    const text = moved ? `In ${year}, with ${moved.before} metres left, the tower was moved. It then stood ${moved.after} metres from the edge.` : `In ${year} the lighthouse stood ${gap} metres from the edge.`;
    $('fig-text').textContent = text; $('year').setAttribute('aria-valuetext', text);
  }
  $('year').addEventListener('input', draw); draw(); read();
})();
