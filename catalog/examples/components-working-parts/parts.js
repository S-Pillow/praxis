// WORKING PARTS: six dependency-free interface parts. Plain script, so it also runs from a file.
// Call WorkingParts.compare(el), .hold(el, {onConfirm}), .notices(), .reorder(list, {onChange}),
// .command(dialog, commands) or .prices(el). Each returns an object with destroy().
window.WorkingParts = (() => {
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  // Collects listeners so destroy() can remove all of them.
  const scope = () => { const stop = new AbortController(); return {on: (target, type, fn, options) => target.addEventListener(type, fn, {signal: stop.signal, ...options}), destroy: () => stop.abort()}; };

  function compare(el) {
    const {on, destroy} = scope(), range = el.querySelector('input[type=range]');
    const draw = () => { el.style.setProperty('--at', range.value + '%'); range.setAttribute('aria-valuetext', `${range.value}% ${range.dataset.before || 'before'}`); };
    on(range, 'input', draw); draw(); return {destroy};
  }

  // Pointer or Space/Enter held for `time` ms. A short press explains, and offers a two-step choice for people who cannot hold.
  function hold(el, {time = 1200, onConfirm = () => {}} = {}) {
    const {on, destroy} = scope(), button = el.querySelector('button'), label = button.querySelector('span'), text = label.textContent, ask = el.querySelector('.ask'), status = el.querySelector('[role=status]');
    let from = 0, frame = 0, source = null;
    const set = v => button.style.setProperty('--held', v);
    const done = () => { stop(); ask.hidden = true; button.hidden = false; onConfirm(); };
    const tick = now => { const share = Math.min(1, (now - from) / time); set(share); if (share === 1) done(); else frame = requestAnimationFrame(tick); };
    const start = kind => { if (source || button.disabled) return; source = kind; from = performance.now(); label.textContent = 'Keep holding'; frame = requestAnimationFrame(tick); };
    function stop() { cancelAnimationFrame(frame); source = null; set(0); label.textContent = text; }
    const release = kind => { if (source !== kind) return; const short = performance.now() - from < 350; stop(); if (short) { button.hidden = true; ask.hidden = false; ask.querySelector('.no').focus(); } else status.textContent = 'Let go too early. Nothing was changed.'; };
    on(button, 'pointerdown', e => { if (e.button) return; status.textContent = ''; button.setPointerCapture(e.pointerId); start('pointer'); });
    on(button, 'pointerup', () => release('pointer')); on(button, 'pointercancel', stop); on(button, 'contextmenu', e => source && e.preventDefault());
    on(button, 'keydown', e => { if (e.key !== ' ' && e.key !== 'Enter') { if (e.key === 'Escape') stop(); return; } e.preventDefault(); if (!e.repeat) { status.textContent = ''; start('key'); } });
    on(button, 'keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release('key'); } }); on(button, 'blur', () => source && stop());
    // Assistive technology sends a click with no press before it.
    on(button, 'click', e => { if (e.detail === 0 && !source && !button.hidden) { button.hidden = true; ask.hidden = false; ask.querySelector('.no').focus(); } });
    const close = () => { ask.hidden = true; button.hidden = false; button.focus(); };
    on(ask.querySelector('.no'), 'click', close); on(ask.querySelector('.yes'), 'click', () => { done(); button.focus(); }); on(ask, 'keydown', e => { if (e.key === 'Escape') close(); });
    return {destroy: () => { stop(); destroy(); }};
  }

  // One live region. Timers stop while the stack is hovered or focused, or the tab is hidden.
  function notices({time = 7000, max = 3} = {}) {
    const {on, destroy} = scope(), list = make('ul', {className: 'wp-notices'}), live = make('div', {className: 'wp-hide'}); live.setAttribute('role', 'status'); list.setAttribute('aria-label', 'Notices');
    document.body.append(list, live); let items = [], frame = 0, last = 0;
    const paused = () => document.hidden || list.matches(':hover') || list.contains(document.activeElement);
    function remove(item, returnFocus) { const had = item.el.contains(document.activeElement); items = items.filter(i => i !== item); item.el.remove(); if (had) (returnFocus?.isConnected ? returnFocus : items.at(-1)?.el.querySelector('button'))?.focus(); }
    function tick(now) { const step = Math.min(100, now - last); last = now; if (!paused()) for (const i of [...items]) { i.left -= step; i.bar.style.setProperty('--left', Math.max(0, i.left / time)); if (i.left <= 0) remove(i); } frame = items.length ? requestAnimationFrame(tick) : 0; }
    function show(text, {undo, returnFocus = document.activeElement} = {}) {
      const el = make('li'), bar = make('span', {className: 'left'}), item = {el, bar, left: time}; el.append(make('p', {textContent: text}));
      if (undo) el.append(make('button', {type: 'button', className: 'undo', textContent: 'Undo', onclick: () => { undo(); remove(item, returnFocus); live.textContent = 'Undone'; }}));
      const close = make('button', {type: 'button', textContent: '✕', onclick: () => remove(item, returnFocus)}); close.ariaLabel = 'Dismiss: ' + text; bar.ariaHidden = 'true'; el.append(close, bar);
      items.push(item); list.append(el); while (items.length > max) remove(items[0]); live.textContent = text + (undo ? '. Undo is available.' : '');
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } return () => remove(item, returnFocus);
    }
    on(list, 'keydown', e => { if (e.key === 'Escape') { const item = items.find(i => i.el.contains(document.activeElement)); if (item) remove(item); } });
    return {show, destroy: () => { cancelAnimationFrame(frame); destroy(); list.remove(); live.remove(); }};
  }

  // Drag the grip, or press Space to lift, arrows to move, Space to drop, Escape to put it back.
  function reorder(list, {onChange = () => {}} = {}) {
    const {on, destroy} = scope(), live = make('p', {className: 'wp-hide'}); live.setAttribute('role', 'status'); list.after(live);
    const rows = () => [...list.children], name = row => row.dataset.name || row.textContent.trim(), order = () => rows().map(r => r.dataset.id); let held = null;
    // Neighbours slide from where they were to where they now are.
    const slide = (change, skip) => { const old = new Map(rows().map(r => [r, r.getBoundingClientRect().top])); change(); if (!calm()) for (const r of rows()) if (r !== skip) { const dy = old.get(r) - r.getBoundingClientRect().top; if (dy) r.animate([{transform: `translateY(${dy}px)`}, {transform: 'none'}], {duration: 180, easing: 'cubic-bezier(.2,.8,.3,1)'}); } };
    const place = row => `${rows().indexOf(row) + 1} of ${rows().length}`;
    const lift = (row, by) => { held = {row, by, before: rows()}; row.classList.add('lifted'); row.querySelector('.grip').setAttribute('aria-pressed', 'true'); };
    function drop(cancel) { if (!held) return; const {row, before} = held, grip = row.querySelector('.grip'); if (cancel) slide(() => list.append(...before)); row.classList.remove('lifted'); row.style.transform = ''; grip.setAttribute('aria-pressed', 'false'); held = null; grip.focus(); live.textContent = cancel ? `${name(row)} put back at ${place(row)}` : `${name(row)} dropped at ${place(row)}`; if (!cancel && before.some((r, i) => r !== rows()[i])) onChange(order()); }
    on(list, 'keydown', e => {
      const grip = e.target.closest('.grip'); if (!grip) return; const row = grip.closest('li');
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; if (held) drop(); else { lift(row, 'key'); live.textContent = `${name(row)} lifted, ${place(row)}. Use the arrow keys, then Space to drop or Escape to put it back.`; } }
      else if (held?.by === 'key' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); const next = e.key === 'ArrowUp' ? row.previousElementSibling : row.nextElementSibling; if (next) { slide(() => e.key === 'ArrowUp' ? next.before(row) : next.after(row)); grip.focus(); live.textContent = `${name(row)}, ${place(row)}`; } }
      else if (held && e.key === 'Escape') { e.preventDefault(); drop(true); }
    });
    on(list, 'focusout', e => { if (held?.by === 'key' && e.relatedTarget && !held.row.contains(e.relatedTarget)) drop(); });
    on(list, 'pointerdown', e => {
      const grip = e.target.closest('.grip'); if (!grip || e.button || held) return; e.preventDefault(); const row = grip.closest('li'); row.getAnimations().forEach(a => a.cancel()); lift(row, 'pointer'); grip.setPointerCapture(e.pointerId); let grab = e.clientY - row.getBoundingClientRect().top; const mine = new AbortController();
      const move = ev => {
        // The neighbours move, never the held row: moving a node in the page would end its pointer capture.
        // offsetTop ignores the neighbours' slide, so a quick drag is judged by where rows belong, not where they are mid-slide.
        row.style.transform = ''; const y = ev.clientY - grab, mid = y + row.offsetHeight / 2 - (row.getBoundingClientRect().top - row.offsetTop), centre = r => r.offsetTop + r.offsetHeight / 2; let next;
        while ((next = row.previousElementSibling) && mid < centre(next)) slide(() => row.after(next), row);
        while ((next = row.nextElementSibling) && mid > centre(next)) slide(() => row.before(next), row);
        row.style.transform = `translateY(${y - row.getBoundingClientRect().top}px)`;
      };
      const end = cancel => { mine.abort(); if (held?.row === row) drop(cancel); }, opts = {signal: mine.signal};
      grip.addEventListener('pointermove', move, opts); grip.addEventListener('pointerup', () => end(false), opts); grip.addEventListener('pointercancel', () => end(true), opts);
    });
    return {destroy: () => { drop(true); destroy(); live.remove(); }};
  }

  // commands: [{name, hint, words, run}]. Every typed word must match the start of a word in the name, hint or words.
  function command(dialog, commands) {
    const {on, destroy} = scope(), input = dialog.querySelector('input'), list = dialog.querySelector('ul'), none = dialog.querySelector('.none'); let shown = [], at = 0, opener = null;
    list.id ||= 'wp-command-list'; list.setAttribute('role', 'listbox'); input.setAttribute('role', 'combobox'); input.setAttribute('aria-controls', list.id); input.setAttribute('aria-expanded', 'true'); input.setAttribute('aria-autocomplete', 'list');
    const paint = () => { [...list.children].forEach((li, i) => { li.setAttribute('aria-selected', i === at); if (i === at) li.scrollIntoView({block: 'nearest'}); }); shown.length ? input.setAttribute('aria-activedescendant', `${list.id}-${at}`) : input.removeAttribute('aria-activedescendant'); };
    function mark(text, words) { const out = make('span'); for (const part of text.split(/(\s+)/)) { const w = words.filter(w => part.toLowerCase().startsWith(w)).sort((a, b) => b.length - a.length)[0]; if (w) out.append(make('mark', {textContent: part.slice(0, w.length)}), part.slice(w.length)); else out.append(part); } return out; }
    function filter() {
      const words = input.value.toLowerCase().split(/\s+/).filter(Boolean); at = 0;
      shown = commands.filter(c => { const all = `${c.name} ${c.hint || ''} ${c.words || ''}`.toLowerCase().split(/\s+/); return words.every(w => all.some(a => a.startsWith(w))); });
      list.replaceChildren(...shown.map((c, i) => { const li = make('li', {id: `${list.id}-${i}`}); li.setAttribute('role', 'option'); li.append(mark(c.name, words), make('small', {textContent: c.hint || ''})); return li; }));
      none.hidden = !!shown.length; paint();
    }
    const open = () => { if (dialog.open) return; opener = document.activeElement; input.value = ''; dialog.showModal(); filter(); input.focus(); };
    const run = i => { const c = shown[i]; if (!c) return; dialog.close(); c.run(); };
    on(input, 'input', filter); on(dialog, 'close', () => opener?.focus?.()); on(dialog, 'click', e => { if (e.target === dialog) dialog.close(); });
    on(list, 'mousedown', e => e.preventDefault()); on(list, 'click', e => { const li = e.target.closest('li'); if (li) run([...list.children].indexOf(li)); }); on(list, 'pointermove', e => { const i = [...list.children].indexOf(e.target.closest('li')); if (i >= 0 && i !== at) { at = i; paint(); } });
    on(input, 'keydown', e => { if (e.isComposing) return; const n = shown.length, to = {ArrowDown: at + 1, ArrowUp: at - 1}[e.key]; if (to !== undefined && n) { e.preventDefault(); at = (to + n) % n; paint(); } else if (e.key === 'Enter') { e.preventDefault(); run(at); } });
    on(window, 'keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); dialog.open ? dialog.close() : open(); } });
    return {open, destroy: () => { destroy(); if (dialog.open) dialog.close(); }};
  }

  // Each [data-price] holds data-month and data-year. A quick second change continues from the number on screen.
  function prices(el) {
    const {on, destroy} = scope(), all = [...el.querySelectorAll('[data-price]')].map(node => ({node, now: +node.textContent})); let frame = 0;
    const show = p => { p.node.textContent = Math.round(p.now); };
    on(el, 'change', e => {
      const plan = e.target.value; cancelAnimationFrame(frame); const from = all.map(p => p.now), to = all.map(p => +p.node.dataset[plan]), start = performance.now(), time = calm() ? 0 : 420;
      for (const note of el.querySelectorAll('[data-for]')) note.hidden = note.dataset.for !== plan;
      const step = now => { const t = time ? Math.min(1, Math.max(0, (now - start) / time)) : 1, k = 1 - (1 - t) ** 3; all.forEach((p, i) => { p.now = from[i] + (to[i] - from[i]) * k; show(p); }); if (t < 1) frame = requestAnimationFrame(step); }; step(start);
    });
    return {destroy: () => { cancelAnimationFrame(frame); destroy(); }};
  }
  return {compare, hold, notices, reorder, command, prices};
})();
