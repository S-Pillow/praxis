// SPINE: folds an app sidebar to a rail without moving its icons. No page code and no library.
// Adapted from "Sidebar nav" in Motion Brew, MIT License, Copyright (c) 2026 Md Eftakher. See LICENSE-MOTION-BREW.txt.
// The markup it expects is in README.md. Without this script the links still work.
(function (root) {
  'use strict';
  function create(aside, options) {
    const o = Object.assign({folded: false, foldBelow: 1000, onGo: null, onFold: null}, options);
    const doc = aside.ownerDocument, all = s => [...aside.querySelectorAll(s)];
    const still = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-width: 639.98px)'), narrow = matchMedia(`(max-width: ${o.foldBelow - .02}px)`);
    const rows = all('.sb-row:not(.sb-brand)'), children = all('.sb-child'), links = [...rows, ...children].filter(r => r.href), fold = aside.querySelector('.sb-fold');
    const make = (name, parent) => { const e = doc.createElement('span'); e.className = name; e.setAttribute('aria-hidden', 'true'); if (parent) parent.append(e); return e; };
    const pill = make('sb-pill'), hover = make('sb-hover'), tick = make('sb-tick'), tip = make('sb-tip', aside.parentNode);
    const sheet = doc.createElement('div'); sheet.className = 'sb-sheet'; aside.after(sheet);
    let folded = null, chosen = null, sheetFor = null, tipFor = null, away = 0;

    // Moves one element into another row, and slides it there from wherever it is now, even halfway.
    const spring = typeof CSS !== 'undefined' && CSS.supports('transition-timing-function', 'linear(0, 1)') ? 'linear(0, .27 12%, .68 27%, .93 42%, 1.02 55%, 1.025 65%, 1)' : 'cubic-bezier(.22, 1, .36, 1)';
    function slide(e, row, ms) {
      if (e.parentNode === row) return;
      const a = e.getClientRects()[0]; e.getAnimations().forEach(x => x.cancel()); row.prepend(e);
      const b = e.getClientRects()[0]; if (!a || !b || still.matches) return;
      e.animate([{translate: `${a.x - b.x}px ${a.y - b.y}px`, width: a.width + 'px', height: a.height + 'px'}, {translate: '0 0', width: b.width + 'px', height: b.height + 'px'}], {duration: ms, easing: spring});
    }
    const groupOf = button => doc.getElementById(button.getAttribute('aria-controls'));
    const parentOf = child => { const g = child.closest('.sb-group') || sheetFor && groupOf(sheetFor); return rows.find(r => r.hasAttribute('aria-controls') && groupOf(r) === g); };
    const id = link => (link.getAttribute('href') || '').split('#')[1];

    // Marks the chosen page. A page inside a group marks its group too.
    function mark(page) {
      const link = links.find(l => id(l) === page); if (!link) return false;
      const row = link.classList.contains('sb-child') ? parentOf(link) : link, same = chosen === row;
      links.forEach(l => l === link ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'));
      rows.forEach(r => r.classList.toggle('is-chosen', r === row)); chosen = row; slide(pill, row, 520);
      if (row !== link) { slide(tick, link, 420); if (!phone.matches) open(row, true); } else tick.remove();
      if (phone.matches && !same) { const r = row.getBoundingClientRect(); aside.scrollTo({left: aside.scrollLeft + r.x + r.width / 2 - innerWidth / 2, behavior: still.matches ? 'auto' : 'smooth'}); }
      return true;
    }
    function open(button, yes) {
      const group = groupOf(button);
      button.setAttribute('aria-expanded', String(yes)); group.classList.toggle('is-closed', !yes);
    }
    // On a phone the list itself moves into the sheet: inside the swiping bar, Safari would cut it off.
    function showSheet(button) {
      const old = sheetFor; if (old) { groupOf(old).append(sheet.firstElementChild); open(old, false); sheet.classList.remove('is-on'); }
      sheetFor = button; if (!button) return;
      const cs = getComputedStyle(aside); ['paper', 'ink', 'soft', 'line', 'chosen', 'hover', 'mark', 'on-mark', 'glide'].forEach(k => sheet.style.setProperty('--sb-' + k, cs.getPropertyValue('--sb-' + k)));
      open(button, true); sheet.append(groupOf(button).firstElementChild); sheet.classList.add('is-on'); sheet.setAttribute('role', 'group'); sheet.setAttribute('aria-label', button.querySelector('.sb-label').textContent);
    }
    function setFold(yes, quiet) {
      yes = !!yes; if (yes === folded) return; folded = yes; aside.classList.toggle('is-folded', yes); hideTip(true);
      if (fold) fold.querySelector('.sb-label').textContent = yes ? 'Unfold' : 'Fold';
      if (o.onFold && !quiet) o.onFold(yes);
    }
    function showTip(row) {
      clearTimeout(away); if (!folded || phone.matches || !row) return hideTip(true);
      const r = row.getBoundingClientRect(), css = getComputedStyle(aside), count = row.querySelector('.sb-count:not([hidden])'), fresh = !tip.classList.contains('is-on');
      tip.textContent = row.querySelector('.sb-label').textContent + (count ? ', ' + count.textContent.trim().replace(/\s+/g, ' ') : ''); tipFor = row;
      if (fresh) tip.style.transition = 'none';
      tip.style.translate = `${aside.getBoundingClientRect().x + parseFloat(css.getPropertyValue('--sb-slim')) + parseFloat(css.paddingLeft) + 6}px ${r.y + r.height / 2 - 16}px`; if (fresh) { tip.getBoundingClientRect(); tip.style.transition = ''; }
      tip.classList.add('is-on');
    }
    function hideTip(now) { clearTimeout(away); tipFor = null; away = setTimeout(() => tip.classList.remove('is-on'), now ? 0 : 90); }
    // Sets or clears a count: a number on the open sidebar, a dot on the rail.
    function count(page, n, words) {
      const link = links.find(l => id(l) === page); if (!link) return; let c = link.querySelector('.sb-count');
      if (!c) { c = doc.createElement('span'); c.className = 'sb-count'; link.querySelector('.sb-words').append(c); }
      c.hidden = !n; c.textContent = n ? String(n) : ''; if (n && words) { const h = doc.createElement('span'); h.className = 'sb-hint'; h.textContent = ' ' + words; c.append(h); }
      dots();
    }
    function dots() {
      links.forEach(l => l.classList.toggle('has-count', !!l.querySelector('.sb-count:not([hidden])')));
      // A closed group carries the dot of the pages inside it.
      rows.filter(r => r.hasAttribute('aria-controls')).forEach(r => r.classList.toggle('has-count', children.some(c => parentOf(c) === r && c.classList.contains('has-count'))));
    }
    const play = row => { row.classList.remove('is-played'); void row.offsetWidth; row.classList.add('is-played'); setTimeout(() => row.classList.remove('is-played'), 700); };

    function click(e) {
      const row = e.target.closest('.sb-row, .sb-child'); if (!row || e.defaultPrevented) return;
      if (row === fold) return setFold(!folded);
      if (row.hasAttribute('aria-controls')) {
        play(row); if (!phone.matches) return open(row, row.getAttribute('aria-expanded') !== 'true');
        showSheet(sheetFor === row ? null : row); if (sheetFor && e.detail === 0) sheet.querySelector('.sb-child').focus(); return;
      }
      if (!row.href || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const page = id(row); if (row.classList.contains('sb-row')) play(row);
      if (mark(page)) { const back = sheetFor; showSheet(null); if (back && row.classList.contains('sb-child') && e.detail === 0) back.focus(); if (o.onGo) o.onGo(page, e); }
    }
    function keys(e) {
      if (e.key === 'Escape') { hideTip(true); if (sheetFor) { const b = sheetFor; showSheet(null); b.focus(); } return; }
      const row = e.target.closest('.sb-row, .sb-child'); if (!row || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const list = [...(sheet.contains(row) ? sheet : aside).querySelectorAll('.sb-row, .sb-child')].filter(r => r.getClientRects().length && !r.closest('.is-closed')), at = list.indexOf(row), group = row.hasAttribute('aria-controls') && !phone.matches;
      const across = phone.matches && !sheetFor;
      let to = {[across ? 'ArrowRight' : 'ArrowDown']: list[at + 1], [across ? 'ArrowLeft' : 'ArrowUp']: list[at - 1], Home: list[0], End: list[list.length - 1]}[e.key];
      if (!across && e.key === 'ArrowRight' && group) { open(row, true); e.preventDefault(); }
      if (!across && e.key === 'ArrowLeft') { if (group) { open(row, false); e.preventDefault(); } else if (row.classList.contains('sb-child') && !sheetFor) to = parentOf(row); }
      if (to) { e.preventDefault(); to.focus(); }
    }
    const over = e => { if (e.pointerType === 'touch') return; const row = e.target.closest('.sb-row, .sb-child'); if (!row) return; if (row !== tipFor) showTip(row); if (row.classList.contains('sb-brand')) return;
      if (row.classList.contains('sb-row')) { if (hover.style.opacity === '0') hover.remove(); hover.style.opacity = 1; slide(hover, row, 300); } else hover.style.opacity = 0; };
    const out = () => { hover.style.opacity = 0; hideTip(); };
    const focus = e => { const row = e.target.closest('.sb-row, .sb-child'); if (row && row.matches(':focus-visible')) showTip(row); };
    const outside = e => { if (sheetFor && !sheet.contains(e.target) && !sheetFor.contains(e.target)) showSheet(null); };
    const resize = () => { showSheet(null); hideTip(true); rows.filter(r => r.hasAttribute('aria-controls')).forEach(r => open(r, !phone.matches && (r === chosen || r.dataset.open !== undefined))); };
    const squeeze = () => setFold(narrow.matches);
    const scrolled = () => hideTip(true);

    [...rows, ...children].forEach((r, i) => r.querySelector('.sb-words').style.setProperty('--i', i));
    aside.addEventListener('click', click); sheet.addEventListener('click', click); aside.addEventListener('keydown', keys); sheet.addEventListener('keydown', keys);
    aside.addEventListener('pointerover', over); aside.addEventListener('pointerleave', out); aside.addEventListener('focusin', focus); aside.addEventListener('focusout', out);
    aside.addEventListener('scroll', scrolled, true); doc.addEventListener('pointerdown', outside); phone.addEventListener('change', resize); narrow.addEventListener('change', squeeze);
    if (fold) fold.hidden = false;
    aside.style.transition = 'none'; setFold(o.folded || narrow.matches, true); resize(); dots(); void aside.offsetWidth; aside.style.transition = '';

    return {mark, count, fold: setFold, get folded() { return folded; }, destroy() {
      showSheet(null); clearTimeout(away); [pill, hover, tick, tip, sheet].forEach(e => e.remove()); aside.classList.remove('is-folded'); if (fold) fold.hidden = true; rows.filter(r => r.hasAttribute('aria-controls')).forEach(r => open(r, true));
      aside.removeEventListener('click', click); aside.removeEventListener('keydown', keys); aside.removeEventListener('pointerover', over); aside.removeEventListener('pointerleave', out); aside.removeEventListener('focusin', focus); aside.removeEventListener('focusout', out);
      aside.removeEventListener('scroll', scrolled, true); doc.removeEventListener('pointerdown', outside); phone.removeEventListener('change', resize); narrow.removeEventListener('change', squeeze);
    }};
  }
  root.FoldingSidebar = {create};
})(window);
