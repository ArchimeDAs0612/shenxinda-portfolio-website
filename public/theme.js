// Shared by the React homepage and the standalone notes. No external libraries.
(() => {
  const key = 'portfolio-color';
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let transition;
  const renderButtons = () => {
    for (const el of document.querySelectorAll('[data-theme-toggle]')) {
      if (!el.firstElementChild) {
        el.innerHTML = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.6"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor"/></svg>';
      }
      el.title = root.dataset.theme === 'dark' ? '切换到浅色' : '切换到深色';
      el.setAttribute('aria-label', '切换明暗主题');
      el.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
    }
  };
  const apply = mode => {
    root.dataset.theme = mode;
    root.style.colorScheme = mode;
    renderButtons();
  };
  let initial = 'light';
  try { if (localStorage.getItem(key) === 'dark') initial = 'dark'; } catch { /* private mode */ }
  apply(initial);
  document.addEventListener('DOMContentLoaded', renderButtons, {once: true});
  addEventListener('pageshow', () => {
    try { apply(localStorage.getItem(key) === 'dark' ? 'dark' : 'light'); } catch { renderButtons(); }
  });
  addEventListener('storage', event => {
    if (event.key === key) apply(event.newValue === 'dark' ? 'dark' : 'light');
  });
  document.addEventListener('click', event => {
    const action = event.target.closest('button:not(:disabled), .contact-button, .button, .role-notes summary');
    if (action && !reduce.matches && action.animate) {
      action.animate([
        {scale: '1'}, {scale: '.934 1.04', offset:.22},
        {scale:'1.032 .965', offset:.5}, {scale:'.991 1.009', offset:.78}, {scale:'1'}
      ], {duration:405, easing:'ease-out'});
    }
    const button = event.target.closest('[data-theme-toggle]');
    if (!button) return;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    const flip = () => {
      apply(next);
      try { localStorage.setItem(key, next); } catch { /* Session-only fallback */ }
    };
    transition?.skipTransition();
    if (reduce.matches || !document.startViewTransition) { flip(); return; }
    const box = button.getBoundingClientRect();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(flip);
    transition = vt;
    vt.ready.then(() => {
      const center = ' at ' + x + 'px ' + y + 'px)';
      const timing = { duration: 545, easing: 'cubic-bezier(.23,.68,.23,1)', fill: 'both' };
      // A convex reflection uncovers the new surface. Text is never reversed.
      root.animate({
        clipPath: ['circle(0px' + center, 'circle(' + (radius + 2) + 'px' + center],
        transform: ['perspective(1600px) rotateY(-8deg) scale(1.13)', 'perspective(1600px) rotateY(0) scale(1)'],
        transformOrigin: [x + 'px ' + y + 'px', x + 'px ' + y + 'px'],
        filter: ['brightness(1.45) saturate(.6)', 'brightness(1) saturate(1)'],
        opacity: [1, 1], mixBlendMode: ['normal', 'normal']
      }, { ...timing, pseudoElement:'::view-transition-new(root)' });
      root.animate({ opacity: [1, 1], transform:['scale(1)', 'scale(.986)'], mixBlendMode:['normal','normal'] },
        { ...timing, pseudoElement:'::view-transition-old(root)' });
    }).catch(() => { /* A skipped transition still applies the theme. */ });
  });
})();
