// LOUDFIELD. Reads the lists in index.html, lays them on one clock and keeps a personal plan.
(() => {
  const $ = id => document.getElementById(id), make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const KEY = 'loudfield-plan', time = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const days = [...document.querySelectorAll('.day')], acts = [];
  document.body.classList.add('js'); $('hint').hidden = $('tabs').hidden = $('plan').hidden = false;

  for (const day of days) {
    const grid = day.querySelector('.grid'), items = [...day.querySelectorAll('li')], from = Math.min(...items.map(i => +i.dataset.from)), to = Math.max(...items.map(i => +i.dataset.to));
    const start = Math.floor(from / 60) * 60, clock = make('div', {className: 'clock'}); clock.ariaHidden = 'true';
    grid.style.setProperty('--span', to - start);
    for (let m = start; m <= to; m += 60) { const mark = make('span', {textContent: time(m)}); mark.style.setProperty('--at', m - start); clock.append(mark); }
    grid.prepend(clock);
    for (const item of items) {
      const act = {day: day.id, dayName: day.querySelector('h3').firstChild.textContent.trim(), stage: item.closest('.stage').querySelector('h4').textContent, name: item.querySelector('b').textContent, from: +item.dataset.from, to: +item.dataset.to};
      act.id = act.day + ':' + act.name; item.style.setProperty('--at', act.from - start); item.style.setProperty('--long', act.to - act.from);
      const button = act.button = make('button', {type: 'button', className: 'act', onclick: () => toggle(act)}); button.append(...item.childNodes); item.append(button); acts.push(act);
    }
  }

  // Day tabs: arrow keys, Home and End move between them.
  const tabs = days.map(day => {
    const tab = make('button', {type: 'button', id: 'tab-' + day.id, textContent: day.id, onclick: () => show(day.id)});
    tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', day.id); tab.ariaLabel = day.querySelector('h3').textContent; day.setAttribute('role', 'tabpanel'); day.setAttribute('aria-labelledby', tab.id); $('tabs').append(tab); return tab;
  });
  $('tabs').addEventListener('keydown', e => {
    const at = tabs.indexOf(document.activeElement), to = {ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tabs.length - 1}[e.key];
    if (to === undefined) return; e.preventDefault(); const tab = tabs[(to + tabs.length) % tabs.length]; show(tab.id.slice(4)); tab.focus();
  });
  function show(id) { document.body.dataset.day = id; days.forEach((day, i) => { const on = day.id === id; day.hidden = !on; tabs[i].setAttribute('aria-selected', on); tabs[i].tabIndex = on ? 0 : -1; }); }

  // Storage can be blocked, so the plan also works without it.
  let plan; try { plan = new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch { plan = new Set(); }
  const picked = () => acts.filter(a => plan.has(a.id)).sort((a, b) => days.findIndex(d => d.id === a.day) - days.findIndex(d => d.id === b.day) || a.from - b.from);
  const clashes = list => list.flatMap((a, i) => list.slice(i + 1).filter(b => b.day === a.day && b.from < a.to && a.from < b.to).map(b => [a, b]));
  function toggle(act) { plan.has(act.id) ? plan.delete(act.id) : plan.add(act.id); draw(); }
  function draw() {
    const list = picked(), pairs = clashes(list);
    for (const a of acts) a.button.setAttribute('aria-pressed', plan.has(a.id));
    $('picks').replaceChildren(...list.map(a => {
      const li = make('li'), when = make('span'), what = make('span'), hit = pairs.filter(p => p.includes(a)).map(p => p.find(x => x !== a).name);
      when.append(make('b', {textContent: time(a.from)}), make('small', {textContent: a.dayName})); what.append(make('b', {textContent: a.name}), make('small', {textContent: `${a.stage}, until ${time(a.to)}`}));
      if (hit.length) what.append(make('em', {textContent: 'Clashes with ' + hit.join(' and ')}));
      const drop = make('button', {type: 'button', textContent: 'Remove', onclick: () => { const i = list.indexOf(a); toggle(a); ($('picks').querySelectorAll('button')[Math.min(i, list.length - 2)] || a.button).focus(); }}); drop.ariaLabel = 'Remove ' + a.name;
      li.append(when, what, drop); return li;
    }));
    $('plan-status').textContent = !list.length ? 'Nothing picked yet. Choose acts in the timetable above.' : `${list.length} ${list.length === 1 ? 'act' : 'acts'} picked. ` + (pairs.length ? pairs.map(([a, b]) => `${a.name} and ${b.name} overlap by ${Math.min(a.to, b.to) - Math.max(a.from, b.from)} minutes.`).join('\n') : 'No clashes.');
    $('copy').disabled = $('clear').disabled = !list.length; document.querySelector('.actions').hidden = !list.length;
    try { localStorage.setItem(KEY, JSON.stringify([...plan])); } catch {}
  }
  $('clear').onclick = () => { plan.clear(); draw(); tabs.find(t => t.tabIndex === 0).focus(); };
  $('copy').onclick = async () => {
    const text = picked().map(a => `${a.dayName} ${time(a.from)} ${a.name} (${a.stage})`).join('\n');
    try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Copying is blocked here'; }
    setTimeout(() => { $('copy').textContent = 'Copy as text'; }, 2500);
  };
  show(days[0].id); draw();
})();
