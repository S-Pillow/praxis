// TACTILE needs this only for the tip: tap to open, Escape to close, and no reopening until the pointer leaves.
(() => {
  for (const tip of document.querySelectorAll('.tc-tip')) {
    const button = tip.querySelector('button');
    button.addEventListener('click', () => { tip.classList.remove('shut'); tip.classList.toggle('open'); });
    tip.addEventListener('mouseleave', () => tip.classList.remove('shut', 'open'));
    tip.addEventListener('focusout', () => tip.classList.remove('shut', 'open'));
  }
  addEventListener('keydown', e => { if (e.key === 'Escape') for (const tip of document.querySelectorAll('.tc-tip')) { tip.classList.remove('open'); tip.classList.add('shut'); } });
  addEventListener('pointerdown', e => { for (const tip of document.querySelectorAll('.tc-tip.open')) if (!tip.contains(e.target)) tip.classList.remove('open'); });
})();
