/** Confete leve (canvas, ~2 s), sem biblioteca. Respeita quem prefere menos animação. */
export function soltarConfete(qtd = 90): void {
  if (typeof window === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas');
  cv.className = 'confete';
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  ctx.scale(dpr, dpr);
  const cores = ['#f2b50f', '#1576c8', '#3aa72b', '#e0457b', '#8a56d6', '#0b3b82'];
  const ps = Array.from({ length: qtd }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 80,
    y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 9,
    vy: -Math.random() * 10 - 4,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    c: cores[Math.floor(Math.random() * cores.length)]!,
    w: 6 + Math.random() * 6,
  }));
  const t0 = performance.now();
  const passo = (t: number) => {
    const dt = t - t0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      p.vy += 0.28;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.globalAlpha = Math.max(0, 1 - dt / 2200);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2);
      ctx.restore();
    }
    if (dt < 2200) requestAnimationFrame(passo);
    else cv.remove();
  };
  requestAnimationFrame(passo);
}
