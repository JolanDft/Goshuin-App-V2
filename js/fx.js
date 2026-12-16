/* Thème Matsuri : feux d'artifice façon dessin au trait, en fond.
   Une gerbe part quand on fait défiler, et de temps en temps toute seule. */
const COLORS = ['#ff3d6e', '#ffc93c', '#3cc8ff', '#ff6a2b', '#b77cff', '#7dffb0', '#fff1c9'];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

let cv, g, W = 0, H = 0, dpr = 1, bursts = [], raf = 0, on = false, lastSpawn = 0, idle = 0, embers = [], lastT = 0;
const EMBER_COLORS = ['#ffc93c', '#ff6a2b', '#ff3d6e', '#fff1c9', '#3cc8ff'];
function newEmber(anywhere) {
  return { x: rand(0, W), y: anywhere ? rand(0, H) : H + rand(5, 40), r: rand(1.2, 3.2), vy: rand(14, 38), sw: rand(0.6, 1.8), ph: rand(0, 6.3), c: pick(EMBER_COLORS), tw: rand(2, 5) };
}

function resize() { if (innerWidth !== W || innerHeight !== H) setup(); }
function setup() {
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
  if (!on || paused || bursts.length > 7) return;
  const kind = pick(['chrysantheme', 'chrysantheme', 'pivoine', 'saule', 'anneau']);
  const c1 = pick(COLORS), c2 = pick(COLORS);
  const R = rand(Math.min(W, H) * 0.18, Math.min(W, H) * 0.34);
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

// Braise et son halo, dessinés une fois par couleur (l'ombre floutée coûte cher à chaque image)
const glows = new Map();
function glow(c) {
  if (!glows.has(c)) {
    const k = document.createElement('canvas'), x = k.getContext('2d');
    k.width = k.height = 48; x.scale(2, 2);
    x.fillStyle = x.shadowColor = c; x.shadowBlur = 16;
    x.beginPath(); x.arc(12, 12, 2.2, 0, 7); x.fill();
    glows.set(c, k);
  }
  return glows.get(c);
}

// Braises qui montent doucement, en continu
function drawEmbers(now, dt) {
  if (embers.length < 34) embers.push(newEmber(embers.length < 20));
  for (const e of embers) {
    e.y -= e.vy * dt;
    e.x += Math.sin(now / 1000 * e.sw + e.ph) * 12 * dt;
    if (e.y < -10) Object.assign(e, newEmber(false));
    const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(now / 1000 * e.tw + e.ph));
    g.globalAlpha = a * Math.min(1, e.y / (H * 0.25));
    const s = 12 * e.r / 2.2;
    g.drawImage(glow(e.c), e.x - s, e.y - s, s * 2, s * 2);
  }
  g.globalAlpha = 1;
}

const easeOut = t => 1 - Math.pow(1 - t, 3);

let paused = false;   // fond entièrement caché (carte, carnet ouvert, photo plein écran)
export function pauseFireworks(p) { paused = p; wake(); }
function frame(now) {
  raf = 0;
  // écrans 120 Hz : une image sur deux suffit pour un fond
  if (lastT && now - lastT < 10) { raf = requestAnimationFrame(frame); return; }
  const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
  g.clearRect(0, 0, W, H);
  drawEmbers(now, dt);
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
    if (u < 0.25) {
      const fl = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.R * 1.1);
      fl.addColorStop(0, b.rays[0].c); fl.addColorStop(1, 'transparent');
      g.globalAlpha = 0.28 * (1 - u / 0.25); g.fillStyle = fl;
      g.fillRect(b.x - b.R * 1.1, b.y - b.R * 1.1, b.R * 2.2, b.R * 2.2);
    }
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
  if (on && !paused && !document.hidden) raf = requestAnimationFrame(frame);
}

function onScroll() {
  const now = performance.now();
  if (now - lastSpawn < 320) return;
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
    setup();
    addEventListener('resize', resize);
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    idle = setInterval(() => { if (!document.hidden) { spawn(); if (Math.random() < 0.35) setTimeout(() => spawn(), 260); } }, 3200);
    document.addEventListener('visibilitychange', wake);
    embers = []; lastT = 0;
    if (!raf) raf = requestAnimationFrame(frame);
    setTimeout(() => spawn(), 200);
    setTimeout(() => spawn(), 650);
  } else {
    removeEventListener('resize', resize);
    document.removeEventListener('scroll', onScroll, { capture: true });
    clearInterval(idle);
    document.removeEventListener('visibilitychange', wake);
    embers = [];
    bursts = [];
    cancelAnimationFrame(raf); raf = 0;
    g?.clearRect(0, 0, W, H);
  }
}

export const firework = () => spawn();
function wake() { if (on && !paused && !document.hidden && !raf) { lastT = 0; raf = requestAnimationFrame(frame); } }
