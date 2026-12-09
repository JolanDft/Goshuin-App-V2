/* Thème Matsuri : feux d'artifice façon dessin au trait, en fond.
   Une gerbe part quand on fait défiler, et de temps en temps toute seule. */
const COLORS = ['#ff3d6e', '#ffc93c', '#3cc8ff', '#ff6a2b', '#b77cff', '#7dffb0', '#fff1c9'];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

let cv, g, W = 0, H = 0, dpr = 1, bursts = [], raf = 0, on = false, lastSpawn = 0, idle = 0;

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// Un trait un peu tremblé, comme au pinceau
function wobblyLine(x0, y0, x1, y1, seed, wob) {
  const n = 6, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  g.beginPath(); g.moveTo(x0, y0);
  for (let i = 1; i <= n; i++) {
    const f = i / n, o = Math.sin(seed + f * 5.3) * wob * f;
    g.lineTo(x0 + dx * f + nx * o, y0 + dy * f + ny * o);
  }
  g.stroke();
}

function star(x, y, r) {
  g.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  g.stroke();
}

function spawn(x, y) {
  if (!on || bursts.length > 6) return;
  const kind = pick(['chrysantheme', 'chrysantheme', 'pivoine', 'saule', 'anneau']);
  const c1 = pick(COLORS), c2 = pick(COLORS);
  const R = rand(Math.min(W, H) * 0.14, Math.min(W, H) * 0.26);
  const tx = x ?? rand(W * 0.12, W * 0.88), ty = y ?? rand(H * 0.12, H * 0.55);
  const n = kind === 'anneau' ? 28 : Math.round(rand(14, 22));
  const rays = Array.from({ length: n }, (_, i) => ({
    a: i / n * Math.PI * 2 + rand(-0.08, 0.08),
    l: kind === 'anneau' ? 1 : rand(0.75, 1.05),
    s: rand(0, 10),
    c: i % 2 ? c1 : c2,
  }));
  bursts.push({ kind, x: tx, y: ty, R, rays, t0: performance.now(), rise: 380, life: kind === 'saule' ? 2100 : 1600, sx: tx + rand(-30, 30) });
  if (!raf) raf = requestAnimationFrame(frame);
}

const easeOut = t => 1 - Math.pow(1 - t, 3);

function frame(now) {
  raf = 0;
  g.clearRect(0, 0, W, H);
  g.lineCap = 'round'; g.lineJoin = 'round';
  bursts = bursts.filter(b => now - b.t0 < b.rise + b.life);
  for (const b of bursts) {
    const t = now - b.t0;
    if (t < b.rise) {
      // montée : petite traînée en pointillés
      const f = easeOut(t / b.rise), y = H + 10 - (H + 10 - b.y) * f, x = b.sx + (b.x - b.sx) * f;
      g.strokeStyle = b.rays[0].c; g.globalAlpha = 0.8; g.lineWidth = 2;
      g.setLineDash([3, 6]);
      wobblyLine(x, Math.min(H, y + 70), x, y, b.rays[0].s, 3);
      g.setLineDash([]);
      continue;
    }
    const u = (t - b.rise) / b.life, grow = easeOut(Math.min(1, u / 0.45));
    const fade = u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45;
    g.globalAlpha = Math.max(0, fade);
    for (const r of b.rays) {
      const len = b.R * r.l * grow, ca = Math.cos(r.a), sa = Math.sin(r.a);
      const drop = b.kind === 'saule' ? 0.9 * b.R * u * u : 0.18 * b.R * u * u;
      const ex = b.x + ca * len, ey = b.y + sa * len + drop;
      g.strokeStyle = r.c;
      if (b.kind === 'anneau') {
        g.lineWidth = 3; star(ex, ey, 4 + 3 * (1 - u));
        continue;
      }
      // trait principal (la base s'efface en premier)
      const inner = b.kind === 'pivoine' ? 0.55 : Math.min(0.85, 0.15 + u * 0.9);
      g.lineWidth = b.kind === 'saule' ? 2.2 : 3.2;
      if (b.kind === 'saule') {
        g.beginPath();
        const steps = 8;
        for (let k = 0; k <= steps; k++) {
          const f = inner + (1 - inner) * k / steps, l2 = b.R * r.l * grow * f;
          const px = b.x + ca * l2, py = b.y + sa * l2 + drop * f * f;
          k ? g.lineTo(px, py) : g.moveTo(px, py);
        }
        g.stroke();
      } else {
        wobblyLine(b.x + ca * len * inner, b.y + sa * len * inner + drop * inner, ex, ey, r.s, 2.5);
      }
      // étincelles au bout
      if (b.kind === 'pivoine') { g.lineWidth = 2; g.beginPath(); g.arc(ex, ey, 2.6, 0, 7); g.stroke(); }
      else if (u > 0.35 && (r.s * 10 | 0) % 3 === 0) { g.lineWidth = 1.6; star(ex + ca * 7, ey + sa * 7, 3.5); }
    }
    // cœur de la gerbe
    if (u < 0.3) { g.globalAlpha = 1 - u / 0.3; g.strokeStyle = '#fff6dc'; g.lineWidth = 2; star(b.x, b.y, 8 * (1 - u / 0.3) + 3); }
  }
  g.globalAlpha = 1;
  if (bursts.length) raf = requestAnimationFrame(frame);
}

function onScroll() {
  const now = performance.now();
  if (now - lastSpawn < 420) return;
  lastSpawn = now;
  spawn();
}

export function setFireworks(enable) {
  cv = cv || document.getElementById('fx');
  if (!cv) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  enable = enable && !reduce;
  if (enable === on) return;
  on = enable;
  if (on) {
    g = cv.getContext('2d');
    resize();
    addEventListener('resize', resize);
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    idle = setInterval(() => { if (!document.hidden) spawn(); }, 6500);
    setTimeout(() => spawn(), 200);
    setTimeout(() => spawn(), 650);
  } else {
    removeEventListener('resize', resize);
    document.removeEventListener('scroll', onScroll, { capture: true });
    clearInterval(idle);
    bursts = [];
    cancelAnimationFrame(raf); raf = 0;
    g?.clearRect(0, 0, W, H);
  }
}

export const firework = () => spawn();
