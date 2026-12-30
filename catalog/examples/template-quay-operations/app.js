// QUAY. The table in index.html is the only copy of the data; the timeline is drawn from it.
(() => {
  const $ = id => document.getElementById(id), make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const WINDOW = 48, FROM = -4, NOW = 1 / 3; // hours relative to 14:00
  const tbody = $('table').tBodies[0], rows = [...tbody.rows], split = document.querySelector('.split');
  const calls = rows.map(row => ({row, id: row.dataset.id, status: row.dataset.status, name: row.cells[0].textContent, berth: row.cells[2].textContent,
    arrives: row.cells[3].textContent, leaves: row.cells[4].textContent, moves: row.cells[5].textContent, state: row.cells[1].textContent,
    start: +row.dataset.start, hours: +row.dataset.hours, line: row.dataset.line, cargo: row.dataset.cargo, note: row.dataset.note}));

  // Timeline
  const chart = $('chart'), berths = [...new Set(calls.map(c => c.berth))].sort(), column = hour => Math.round(hour - FROM) + 2;
  chart.style.gridTemplateRows = `auto repeat(${berths.length}, auto)`; // explicit rows, so the hour rules and the now line reach the bottom
  for (let h = 0; h < WINDOW; h += 6) {
    const clock = (14 + FROM + h) % 24, day = ['Tue', 'Wed', 'Thu'][Math.floor((14 + FROM + h) / 24)];
    const tick = make('div', {className: 'tick', textContent: `${day} ${String(clock).padStart(2, '0')}:00`}), rule = make('div', {className: 'rule'});
    tick.style.gridColumn = `${h + 2} / span 6`; rule.style.gridColumn = h + 2; tick.ariaHidden = rule.ariaHidden = 'true'; chart.append(tick, rule);
  }
  berths.forEach((berth, i) => {
    const name = make('div', {className: 'berth', textContent: berth}), lane = make('div', {className: 'lane'});
    name.style.gridRow = lane.style.gridRow = i + 2; chart.append(name, lane);
    for (const c of calls.filter(c => c.berth === berth).sort((a, b) => a.start - b.start)) {
      const from = Math.max(c.start, FROM), to = Math.min(c.start + c.hours, FROM + WINDOW);
      const b = c.block = make('button', {type: 'button', className: 'call' + (c.start < FROM ? ' starts-before' : '')});
      b.dataset.status = c.status; b.style.gridArea = `${i + 2} / ${column(from)} / auto / ${column(to)}`;
      b.setAttribute('aria-pressed', 'false'); b.ariaLabel = `${c.name}, berth ${c.berth.slice(1)}, ${c.state}, ${c.arrives} to ${c.leaves}`;
      b.append(make('b', {textContent: c.name}), make('span', {textContent: c.state})); b.onclick = () => select(c, b); chart.append(b);
    }
  });
  const now = make('div', {className: 'now'}); now.ariaHidden = 'true'; now.style.gridColumn = 2 - FROM; now.style.marginLeft = NOW * 100 + '%'; chart.append(now);
  $('plan').hidden = $('filters').hidden = $('theme').hidden = false;

  // Selection links the timeline, the table and the detail panel.
  let chosen = null, opener = null;
  function select(call, from) {
    if (call && chosen === call) call = null;
    chosen = call; if (call) opener = from;
    for (const c of calls) { const on = c === call; c.row.classList.toggle('on', on); c.block.setAttribute('aria-pressed', on); c.open.setAttribute('aria-pressed', on); }
    const panel = $('detail'); panel.hidden = !call; split.classList.toggle('open', !!call);
    if (!call) { panel.removeAttribute('data-status'); opener?.focus(); return; }
    panel.dataset.status = call.status;
    const list = make('dl'); for (const [k, v] of [['Berth', call.berth], ['Line', call.line], ['Cargo', call.cargo], ['Arrives', call.arrives], ['Leaves', call.leaves], ['Moves', call.moves]]) list.append(make('dt', {textContent: k}), make('dd', {textContent: v}));
    const close = make('button', {type: 'button', className: 'quiet', textContent: 'Close', onclick: () => select(null)});
    $('detail-body').replaceChildren(make('p', {className: 'state', textContent: call.state}), make('h2', {id: 'detail-title', textContent: call.name}), list, make('p', {className: 'note', textContent: call.note}), close);
    panel.focus({preventScroll: innerWidth > 940});
  }
  for (const c of calls) { const cell = c.row.cells[0]; c.open = make('button', {type: 'button', textContent: c.name, onclick: () => select(c, c.open)}); c.open.setAttribute('aria-pressed', 'false'); cell.replaceChildren(c.open); }
  $('detail').addEventListener('keydown', e => { if (e.key === 'Escape') select(null); });

  // Filter and sort
  function filter() {
    const words = $('find').value.trim().toLowerCase().split(/\s+/).filter(Boolean), status = $('status').value; let shown = 0;
    for (const c of calls) {
      const text = `${c.name} ${c.line} ${c.cargo} ${c.berth}`.toLowerCase(), ok = (!status || c.status === status) && words.every(w => text.includes(w));
      c.row.hidden = !ok; c.block.classList.toggle('off', !ok); shown += ok;
    }
    $('count').textContent = shown ? `Showing ${shown} of ${calls.length} calls` : 'No calls match. Clear the search or choose another status.';
  }
  $('filters').addEventListener('input', filter); $('filters').addEventListener('submit', e => e.preventDefault());
  [...$('table').tHead.rows[0].cells].forEach((head, i) => {
    const b = make('button', {type: 'button', textContent: head.textContent}); head.replaceChildren(b);
    b.onclick = () => {
      const up = head.getAttribute('aria-sort') !== 'ascending', value = r => r.cells[i].dataset.value ?? r.cells[i].textContent;
      for (const h of head.parentNode.cells) h.removeAttribute('aria-sort'); head.setAttribute('aria-sort', up ? 'ascending' : 'descending');
      tbody.append(...rows.sort((a, b) => (head.dataset.sort === 'number' ? value(a) - value(b) : value(a).localeCompare(value(b))) * (up ? 1 : -1)));
    };
  });
  const theme = dark => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; $('theme').setAttribute('aria-pressed', dark); };
  $('theme').onclick = () => theme(document.documentElement.dataset.theme !== 'dark'); theme(matchMedia('(prefers-color-scheme: dark)').matches);
  filter();
})();
