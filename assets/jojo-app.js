(() => {
  'use strict';

  const body = document.body;
  const main = document.querySelector('main');
  const sidebar = document.getElementById('sb');
  const menuButton = document.getElementById('ham');
  const menuBackdrop = document.getElementById('overlay');
  const transition = document.querySelector('.stand-transfer');
  const menuPortrait = sidebar.querySelector('.stand-menu-portrait');
  const menuStand = sidebar.querySelector('.stand-menu-name');
  const bread = document.getElementById('bread');
  const pages = Array.from(main.querySelectorAll('.page'));
  const menuLinks = Array.from(sidebar.querySelectorAll('[data-page]'));
  const links = Array.from(document.querySelectorAll('[data-page]'));
  const small = matchMedia('(max-width: 768px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motionButton = document.querySelector('.motion-toggle');
  let visiblePage;
  let cancelEffect;
  let pendingPage;

  function setMenu(open, restoreFocus = false) {
    sidebar.classList.toggle('open', open);
    menuBackdrop.classList.toggle('show', open);
    menuButton.classList.toggle('open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Fermer la navigation' : 'Ouvrir la navigation');
    sidebar.inert = small.matches && !open;
    if (restoreFocus && small.matches) menuButton.focus();
  }

  function route() {
    const anchor = document.getElementById(location.hash.slice(1));
    return {anchor, page: anchor?.closest('.page') || pages[0]};
  }

  function paint({page, anchor}, focus) {
    visiblePage = page;
    body.dataset.chapter = page.id;
    const portrait = page.querySelector('.stand-frame');
    const standImage = portrait.querySelector('.stand-character');
    body.dataset.stand = portrait.dataset.portrait;
    menuStand.textContent = portrait.querySelector('figcaption strong').textContent;
    const nextPortrait = standImage.getAttribute('src');
    if (menuPortrait.getAttribute('src') !== nextPortrait) menuPortrait.setAttribute('src', nextPortrait);
    for (const candidate of pages) {
      const active = candidate === page;
      candidate.hidden = !active;
      candidate.inert = !active;
      candidate.classList.toggle('on', active);
    }
    for (const link of links) {
      const active = page.id === link.dataset.page;
      link.classList.toggle('on', active);
      if (active && sidebar.contains(link)) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    const label = menuLinks.find(link => link.dataset.page === page.id)?.querySelector('.sb-lbl')?.firstChild?.textContent;
    bread.textContent = label || 'Accueil';
    setMenu(false);
    const withinPage = anchor && anchor !== page;
    const focusTarget = withinPage ? anchor : page.querySelector('h1');
    if (focus && focusTarget) {
      focusTarget.tabIndex = -1;
      focusTarget.focus({preventScroll: true});
    }
    if (withinPage) anchor.scrollIntoView({block: 'start'});
    else page.scrollTop = 0;
    document.dispatchEvent(new CustomEvent('jojo:chapter', {detail: page.id}));
  }

  function clearMotion() {
    if (cancelEffect) cancelEffect();
    cancelEffect = undefined;
    pendingPage = undefined;
    main.removeAttribute('aria-busy');
  }

  function menuOrigin(page) {
    if (sidebar.inert) {
      const button = menuButton.getBoundingClientRect();
      return {x:button.left, y:button.top + button.height / 2, edge:button.right};
    }
    const row = menuLinks.find(link => link.dataset.page === page.id).getBoundingClientRect();
    const list = sidebar.querySelector('.sb-nav').getBoundingClientRect();
    const center = row.top + row.height / 2;
    return {
      x:row.left + 12,
      y:Math.min(Math.max(center, list.top + 16), list.bottom - 16),
      edge:sidebar.getBoundingClientRect().right
    };
  }

  function navigate(focus = true) {
    clearMotion();
    const destination = route();
    if (!focus || visiblePage === destination.page || reduced.matches || body.classList.contains('motion-off') || !window.standTransition) {
      paint(destination, focus);
      return;
    }

    const portrait = destination.page.querySelector('.stand-frame');
    const destinationImage = portrait.querySelector('.stand-character');
    const {effect, title, accent} = portrait.dataset;
    const scene = {
      effect, title, accent,
      stand: portrait.querySelector('figcaption strong').textContent,
      art: destinationImage.getAttribute('src'),
      destinationImage,
      origin: effect === 'omen' ? menuOrigin(destination.page) : undefined,
      stage: main
    };
    main.setAttribute('aria-busy', 'true');
    if (effect !== 'omen') setMenu(false);
    pendingPage = destination;
    cancelEffect = window.standTransition.run(transition, scene, () => {
      pendingPage = undefined;
      paint(destination, true);
    }, () => {
      cancelEffect = undefined;
      main.removeAttribute('aria-busy');
    });
  }

  addEventListener('hashchange', () => navigate());
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.hash !== location.hash) return;
      event.preventDefault();
      navigate();
    });
  }
  sidebar.addEventListener('keydown', event => {
    const index = menuLinks.indexOf(event.target);
    if (index < 0) return;
    const offset = {ArrowUp: -1, ArrowDown: 1}[event.key];
    if (offset === undefined) return;
    event.preventDefault();
    menuLinks[(index + offset + menuLinks.length) % menuLinks.length].focus();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (sidebar.classList.contains('open')) setMenu(false, true);
    if (cancelEffect) dropTransition();
  });
  menuButton.addEventListener('click', () => {
    const open = !sidebar.classList.contains('open');
    setMenu(open);
    if (open) (menuLinks.find(link => link.hasAttribute('aria-current')) || menuLinks[0]).focus();
  });
  menuBackdrop.addEventListener('click', () => setMenu(false, true));
  small.addEventListener('change', () => setMenu(false));
  const dropTransition = () => {
    const pending = pendingPage;
    clearMotion();
    if (pending) paint(pending, true);
  };
  motionButton.addEventListener('click', dropTransition);
  reduced.addEventListener('change', dropTransition);
  for (const link of menuLinks) {
    // Prime the next portrait only on genuine hover or keyboard focus.
    const preload = () => {
      const art = document.getElementById(link.dataset.page).querySelector('.stand-character');
      const image = new Image();
      image.src = art.getAttribute('src');
    };
    link.addEventListener('pointerenter', preload, {once:true});
    link.addEventListener('focus', preload, {once:true});
  }
  navigate(false);
})();
