// The made-up Palmhouse app: shows one page at a time and tells the sidebar what changed.
(function () {
  'use strict';
  const root = document.documentElement, $ = id => document.getElementById(id), pages = [...document.querySelectorAll('main section')], scene = $('scene');
  root.classList.add('js');
  let here = null;
  const nav = FoldingSidebar.create($('sidebar'), {onGo: page => show(page, true)});
  function show(page, asked) {
    const section = pages.find(s => s.id === page); if (!section || here === page) return;
    here = page; pages.forEach(s => s.classList.toggle('is-here', s === section)); nav.mark(page); Glasshouse.paint(scene, page, root.classList.contains('evening'));
    document.title = section.querySelector('h1').textContent + ' · Palmhouse'; if (asked) scrollTo(0, 0);
    if (page === 'notes') nav.count('notes', 0);
  }
  addEventListener('hashchange', () => show(location.hash.slice(1) || 'today'));
  const light = $('light'), say = light.querySelector('.sb-label'); light.hidden = false;
  light.addEventListener('click', () => { const on = root.classList.toggle('evening'); say.textContent = on ? 'Daylight' : 'Evening'; Glasshouse.paint(scene, here, on); });
  $('water').addEventListener('click', e => { nav.count('desert', 0); document.querySelector('.thirst').textContent = 'Both watered. See you in spring, gentlemen.'; e.target.hidden = true; });
  show(pages.some(s => '#' + s.id === location.hash) ? location.hash.slice(1) : 'today');
})();
