// The gold particle field from the original homepage.
export function startBackground(canvas) {
  const ctx = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  let w, hgt, mouse = { x: -1000, y: -1000 }, frame;
  const size = () => { w = canvas.width = canvas.clientWidth; hgt = canvas.height = canvas.clientHeight; if (still.matches) draw(); };
  const ps = Array.from({ length: 60 }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: Math.random() * 1.5 + .5, o: Math.random() * .5, f: Math.random() * .005 + .001 }));
  function draw() {
    ctx.clearRect(0, 0, w, hgt);
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const d = Math.hypot(ps[i].x - ps[j].x, ps[i].y - ps[j].y);
      if (d < 150) { ctx.beginPath(); ctx.moveTo(ps[i].x, ps[i].y); ctx.lineTo(ps[j].x, ps[j].y); ctx.strokeStyle = `rgba(255,255,255,${(1 - d / 150) * .15})`; ctx.lineWidth = .5; ctx.stroke(); }
    }
    for (const p of ps) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fillStyle = `rgba(212,175,55,${Math.max(0, p.o)})`; ctx.fill(); }
  }
  function tick() {
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > hgt) p.vy *= -1;
      p.o += p.f; if (p.o > .8 || p.o < .1) p.f *= -1;
      const dx = mouse.x - p.x, dy = mouse.y - p.y;
      if (Math.hypot(dx, dy) < 100) { p.x -= dx * .01; p.y -= dy * .01; }
    }
    draw(); frame = requestAnimationFrame(tick);
  }
  addEventListener('resize', size); addEventListener('mousemove', e => mouse = { x: e.clientX, y: e.clientY });
  const go = () => { cancelAnimationFrame(frame); still.matches ? draw() : tick(); };
  let seen = false;
  still.addEventListener('change', () => seen && go());
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { size(); go(); } else cancelAnimationFrame(frame); }).observe(canvas);
}
