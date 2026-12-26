// The section links and native disclosures work without this enhancement.
(() => {
  const bar = document.querySelector('.toolbar');
  const meter = bar.querySelector('.meter');
  const chapters = [...bar.querySelectorAll('.contents a')].map(link => ({
    link, target: document.getElementById(link.hash.slice(1))
  }));
  let active;
  let frame;
  const update = () => {
    frame = 0;
    const length = document.documentElement.scrollHeight - innerHeight;
    const fraction = length > 0 ? Math.min(1, Math.max(0, scrollY / length)) : 1;
    const level = bar.getBoundingClientRect().bottom + 54;
    let current;
    for (const { link, target } of chapters) {
      if (target.getBoundingClientRect().top <= level) current = link;
    }
    if (fraction === 1) {
      // The last chapters can share a viewport. Preserve the selected anchor.
      const selected = chapters.find(({link}) => link.hash === location.hash);
      current = selected && selected.target.getBoundingClientRect().top >= level - 60
        ? selected.link : chapters.at(-1).link;
    }
    meter.style.transform = 'scaleX(' + fraction + ')';
    if (current === active) return;
    active?.removeAttribute('aria-current');
    current?.setAttribute('aria-current', 'location');
    active = current;
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('hashchange', schedule);
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  update();
})();
