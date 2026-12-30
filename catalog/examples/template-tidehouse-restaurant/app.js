// TIDEHOUSE. Everything is readable without this file; it adds the menu filter, live hours and form checks.
(() => {
  const $ = id => document.getElementById(id), dishes = [...document.querySelectorAll('[data-diet]')];
  const boxes = [...$('diet').querySelectorAll('input')]; $('diet').hidden = false;
  $('diet').addEventListener('change', () => {
    const want = boxes.filter(b => b.checked).map(b => b.value); let fit = 0;
    for (const dish of dishes) { const has = dish.dataset.diet.split(' '), ok = want.every(w => has.includes(w)); dish.classList.toggle('no', !ok); dish.querySelector('.hide')?.remove(); if (!ok) dish.querySelector('b').insertAdjacentHTML('afterend', '<span class="hide">Does not match your choice</span>'); fit += ok; }
    $('menu-count').textContent = want.length ? `${fit} of ${dishes.length} dishes match. The others are crossed out.` : '';
  });

  // Hours come from the table. Uses the visitor's clock: use the restaurant's time zone in production.
  const now = new Date(), clock = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; }, minutes = now.getHours() * 60 + now.getMinutes();
  const days = [...$('hours').rows], today = days.find(r => +r.dataset.day === now.getDay()); today.classList.add('now');
  const {open, close} = today.dataset, status = $('open-now'), isOpen = open && minutes >= clock(open) && minutes < clock(close);
  if (isOpen) status.textContent = `Open now until ${close}`;
  else if (open && minutes < clock(open)) status.textContent = `Opens today at ${open}`;
  else for (let i = 1; i < 8; i++) { const next = days.find(r => +r.dataset.day === (now.getDay() + i) % 7); if (next.dataset.open) { status.textContent = `Closed now. Opens ${next.cells[0].textContent} at ${next.dataset.open}`; break; } }
  status.dataset.open = !!isOpen;

  const form = $('form'), local = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  form.noValidate = true; $('day').min = local(now);
  const closed = value => { const row = days.find(r => +r.dataset.day === new Date(value + 'T12:00').getDay()); return !row.dataset.open; };
  function check() {
    const day = $('day').value, time = form.elements.time.value;
    return [[$('who'), !$('who').value.trim() && 'Tell us your name.'], [$('email'), !$('email').validity.valid && 'Enter an email address like name@example.com.'],
      [$('day'), !day ? 'Choose a day.' : day < local(new Date()) ? 'Choose today or a later day.' : closed(day) && 'We are closed on Monday and Tuesday. Choose another day.'],
      [form.elements.time[0], !time && 'Choose a time.']].filter(([field, text]) => { field.toggleAttribute('aria-invalid', false); if (text) field.setAttribute('aria-invalid', 'true'); return text; });
  }
  form.addEventListener('submit', e => {
    e.preventDefault(); const wrong = check(), box = $('problems'); box.hidden = !wrong.length; box.textContent = wrong.map(w => w[1]).join('\n');
    if (wrong.length) { wrong[0][0].focus(); return; }
    const date = new Date($('day').value + 'T12:00').toLocaleDateString('en', {weekday: 'long', day: 'numeric', month: 'long'}), n = +$('people').value;
    $('done').querySelector('.big').textContent = `A table for ${n === 1 ? 'one person' : n + ' people'}, ${date} at ${form.elements.time.value}.`;
    form.hidden = true; $('done').hidden = false; $('done').focus();
  });
  $('again').onclick = () => { form.hidden = false; $('done').hidden = true; $('who').focus(); };
})();
