(() => {
  'use strict';
  const root = document.querySelector('.watch-console');
  if (!root) return;
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  function select(tab, focus = false) {
    for (const item of tabs) {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
    }
    if (focus) tab.focus();
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', event => {
      let index = tabs.indexOf(tab);
      if (event.key === 'ArrowRight') index = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') index = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = tabs.length - 1;
      else return;
      event.preventDefault();
      select(tabs[index], true);
    });
  }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  let frame = 0;
  root.addEventListener('pointermove', event => {
    if (reduced.matches || !fine.matches || document.body.classList.contains('motion-off')) return;
    const {clientX, clientY} = event;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const rect = root.getBoundingClientRect();
      root.style.setProperty('--pointer-x', (clientX - rect.left) + 'px');
      root.style.setProperty('--pointer-y', (clientY - rect.top) + 'px');
      root.classList.add('pointer-active');
    });
  });
  root.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    root.classList.remove('pointer-active');
  });
  // Ancres locales : les raccourcis restent fonctionnels si l’on clique deux fois.
  document.querySelectorAll('.watch-shortcuts a').forEach(link => {
    link.addEventListener('click', event => {
      if (location.hash !== link.hash) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;
      event.preventDefault();
      target.tabIndex = -1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start'});
    });
  });
})();
