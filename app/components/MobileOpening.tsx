'use client';

import { useEffect, useRef } from 'react';

const openingKey = 'portfolio-opening-shown';
const duration = 1220;
const tau = Math.PI * 2;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

/** Cassini ovals turn two disjoint drops into a single continuous surface. */
function surface(ctx: CanvasRenderingContext2D, a: number, radius: number) {
  const b2 = 2 * radius * Math.max(a, radius);
  const outer = Math.sqrt(a * a + b2);
  const inner = Math.sqrt(Math.max(0, a * a - b2));
  const edge = (left: number, right: number) => {
    for (const sign of [1, -1]) {
      for (let i = 0; i <= 80; i++) {
        const x = (right + left - sign * (right - left) * Math.cos(Math.PI * i / 80)) / 2;
        const y = Math.sqrt(Math.max(0, Math.hypot(2 * a * x, b2) - x * x - a * a));
        if (sign === 1 && !i) ctx.moveTo(x, y);
        else ctx.lineTo(x, sign * y);
      }
    }
    ctx.closePath();
  };
  ctx.beginPath();
  if (inner > 0) {
    edge(-outer, -inner);
    edge(inner, outer);
  } else edge(-outer, outer);
  return outer;
}

function draw(ctx: CanvasRenderingContext2D, t: number, dark: boolean) {
  ctx.clearRect(-180, -110, 360, 220);
  const gather = smooth(t / .54);
  const release = smooth((t - .53) / .34);
  const ink = dark ? '#81ddbd' : '#0d6455';
  const gold = dark ? '#ffcf86' : '#b2732b';
  ctx.save();
  ctx.rotate(-.23 + .32 * gather);
  // The expanding surface rings follow the impact, then break into dots.
  for (let i = 0; i < 3; i++) {
    const phase = clamp((t - .27 - i * .08) / .56);
    if (!phase) continue;
    const radius = 18 + 132 * (1 - (1 - phase) ** 2);
    ctx.globalAlpha = .42 * Math.sin(Math.PI * phase);
    ctx.lineWidth = .9;
    ctx.strokeStyle = i === 1 ? gold : ink;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * .48, -.25, 0, tau);
    ctx.stroke();
  }
  if (release < .998) {
    ctx.save();
    const a = 102 * (1 - gather);
    const r = 29 * (.76 + .24 * smooth(t / .22)) * (1 - release);
    const wobble = 1 + .15 * Math.sin((t - .36) * 32) * Math.sin(Math.PI * smooth((t - .36) / .35));
    ctx.scale(1 / wobble, wobble);
    const outer = surface(ctx, a, r);
    const shade = ctx.createLinearGradient(-outer * .8, -r, outer * .8, r);
    shade.addColorStop(0, '#f8cc83');
    shade.addColorStop(.25, '#b87a3b');
    shade.addColorStop(.51, '#478878');
    shade.addColorStop(.82, '#064638');
    shade.addColorStop(1, '#298768');
    ctx.globalAlpha = 1 - release;
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = dark ? '#ffdd9f' : '#fcf0c8';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.clip();
    for (const center of [-a, a]) {
      const glow = ctx.createRadialGradient(center - r * .24, -r * .72, 0, center, 0, 1.1 * r);
      glow.addColorStop(0, '#fffdf2e6');
      glow.addColorStop(.22, '#fffef940');
      glow.addColorStop(.8, '#051e2700');
      glow.addColorStop(1, '#031d2f66');
      ctx.fillStyle = glow;
      ctx.fillRect(center - r * 1.6, -r * 1.5, r * 3.2, r * 3);
    }
    ctx.restore();
  }
  if (t > .46) {
    // Low-discrepancy angles keep the flecks evenly spaced on both sizes.
    for (let i = 1; i <= 126; i++) {
      const phase = clamp((t - .46 - .18 * ((i * .317) % 1)) / .36);
      if (!phase || phase === 1) continue;
      const spread = 1 - (1 - phase) ** 3;
      const angle = i * 2.39996 + spread * .65;
      const length = 21 + spread * (40 + 100 * ((i * .713) % 1));
      const x = length * Math.cos(angle);
      const y = length * Math.sin(angle) * .56 + 9 * Math.sin(x * .044);
      ctx.globalAlpha = Math.sin(Math.PI * phase) ** .65;
      ctx.fillStyle = i % 3 ? ink : gold;
      ctx.beginPath();
      ctx.arc(x, y, (.85 + (i % 7) * .32) * (1 - phase ** 2), 0, tau);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function MobileOpening() {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const query = new URLSearchParams(location.search);
    if (location.hash || query.has('from') || reduced.matches || document.hidden || window.scrollY > 8) return;
    try { if (sessionStorage.getItem(openingKey)) return; } catch { /* Private tab. */ }

    const mobile = window.matchMedia('(max-width: 639px)');
    const dialog = dialogRef.current;
    const modal = mobile.matches && query.get('view') !== 'career' && dialog?.showModal ? dialog : null;
    const host = modal?.querySelector('.arrival-mark') ?? document.querySelector('.portrait-wrap');
    if (!host) return;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.className = modal ? 'arrival-drops' : 'arrival-drops arrival-corner';
    canvas.setAttribute('aria-hidden', 'true');
    const dark = document.documentElement.dataset.theme === 'dark';
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    let frame: number;
    let timeout: number;
    const stop = () => {
      listeners.abort();
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
      if (modal?.open) modal.close();
      canvas.remove();
    };

    frame = requestAnimationFrame(start => {
      if (!host.isConnected || location.hash || window.scrollY > 8 || reduced.matches) return stop();
      host.appendChild(canvas);
      if (modal) {
        modal.showModal();
        modal.querySelector('button')?.focus({ preventScroll: true });
        modal.addEventListener('close', stop, options);
      } else {
        window.addEventListener('scroll', stop, options);
      }
      try { sessionStorage.setItem(openingKey, '1'); } catch { /* Automatic exit still applies. */ }
      const scale = Math.min(2, devicePixelRatio || 1) * canvas.clientWidth / 360;
      canvas.width = Math.ceil(360 * scale);
      canvas.height = Math.ceil(220 * scale);
      ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
      timeout = window.setTimeout(stop, duration + 30);
      const tick = (now: number) => {
        const t = (now - start) / duration;
        if (t >= 1) return stop();
        draw(ctx, t, dark);
        frame = requestAnimationFrame(tick);
      };
      tick(start);
    });
    mobile.addEventListener('change', stop, options);
    reduced.addEventListener('change', stop, options);
    window.addEventListener('hashchange', stop, options);
    window.addEventListener('pagehide', stop, options);
    document.addEventListener('visibilitychange', stop, options);
    return stop;
  }, []);

  return (
    <dialog className="mobile-opening arrival" ref={dialogRef} aria-labelledby="mobile-opening-name" aria-describedby="mobile-opening-welcome">
      <button type="button" className="arrival-skip" onClick={() => dialogRef.current?.close()}>跳过开场 <span aria-hidden="true">↗</span></button>
      <div className="arrival-mark" aria-hidden="true" />
      <p className="arrival-name" id="mobile-opening-name">阿基米达</p>
      <p className="arrival-signature" aria-hidden="true">ARCHIMEDAS</p>
      <p className="arrival-focus" id="mobile-opening-welcome">统计建模 · 智能决策 · Agent 研发</p>
    </dialog>
  );
}
