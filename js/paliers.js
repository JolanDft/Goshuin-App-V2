/* Trois styles de la Collection : Kinpaku (paravent d'or), Toro (lanternes sur la mer), Kitsune (renard a neuf queues).
   Le decor fixe et les halos sont dessines une seule fois ; seul ce qui bouge est repeint a chaque image. */
import { g, W, H, gust, cached, sprite } from './seasons.js';
import { susuki, hang, wind } from './scenes.js';

const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = i => { const n = Math.sin(i * 127.1 + 11.7) * 43758.5453; return n - Math.floor(n); };
const grad = (x, y0, y1, cols) => { const q = x.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), c)); return q; };
const fond = (key, fn) => g.drawImage(cached(key + W + 'x' + H, fn), 0, 0, W, H);
const none = { max: 0, spawn: p => p, update: () => true, draw: () => {} };

function glow(x, cx, cy, r, col, a) {
  const q = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.4, `rgba(${col},${a * 0.35})`); q.addColorStop(1, `rgba(${col},0)`);
  x.fillStyle = q; x.fillRect(cx - r, cy - r, r * 2, r * 2);
}
function stars(x, n, h) {
  for (let i = 0; i < n; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`; x.beginPath(); x.arc(Math.random() * W, Math.random() * h, rand(0.4, 1.1), 0, TAU); x.fill(); }
}
function hills(x, y, amp, col, ph) {
  x.fillStyle = col; x.beginPath(); x.moveTo(0, H);
  for (let i = 0; i <= 80; i++) { const u = i / 80; x.lineTo(u * W, y - amp * (0.5 + 0.5 * Math.sin(u * 5 + ph)) - amp * 0.35 * Math.sin(u * 11 + ph * 2)); }
  x.lineTo(W, H); x.fill();
}

/* ---------- Kinpaku : grues, soleil rouge et vagues sur feuille d'or ---------- */
const NAVY = '#1d2448';
export function grue(x, y, s, f) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round';
  const wing = (sx, u, col) => {
    g.fillStyle = col; g.beginPath(); g.moveTo(8, 0); g.quadraticCurveTo(2, -22 * u, sx, -46 * u); g.quadraticCurveTo(sx - 12, -30 * u, -14, 1); g.fill();
    g.fillStyle = NAVY; g.beginPath(); g.moveTo(sx, -46 * u); g.quadraticCurveTo(sx - 12, -30 * u, -14, 1); g.quadraticCurveTo(sx - 4, -22 * u, sx, -46 * u); g.fill();
  };
  wing(12, f * 0.9, '#e4ddd0');
  g.strokeStyle = NAVY; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-14, 2); g.lineTo(-40, 6); g.moveTo(-14, 3); g.lineTo(-39, 9); g.stroke();
  g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(-2, 1, 16, 5.4, -0.06, 0, TAU); g.fill();
  g.strokeStyle = '#fffdf6'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(11, 0); g.quadraticCurveTo(24, 0, 36, -8); g.stroke();
  g.strokeStyle = NAVY; g.lineWidth = 2.6; g.beginPath(); g.moveTo(20, -1.4); g.quadraticCurveTo(28, -2.6, 34, -7); g.stroke();
  g.fillStyle = '#d8342c'; g.beginPath(); g.arc(36, -9, 2.6, 0, TAU); g.fill();
  g.strokeStyle = '#8a7a50'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(38, -8.6); g.lineTo(46, -10); g.stroke();
  wing(-6, f, '#fffdf6'); g.restore();
}
const VAGUES = [['#5f9a94', '#8cc0b4'], ['#2f5f86', '#6a9ec0'], ['#1f2f62', '#d9a94a']];
export const kinpaku = {
  max: 16,
  // paillettes d'or
  spawn: (p, first) => Object.assign(p, { x: rand(0, W), y: first ? rand(0, H) : -6, v: rand(8, 18), r: rand(1.5, 3.6), ph: rand(0, 6), k: 0 }),
  update: (p, dt, t) => { p.y += p.v * dt; p.x += (Math.sin(t * 0.7 + p.ph) * 9 + gust * 50) * dt; p.k = Math.sin(t * 1.6 + p.ph); return p.y < H + 6; },
  draw: p => { g.save(); g.translate(p.x, p.y); g.rotate(p.ph); g.scale(1, 0.25 + 0.75 * Math.abs(p.k)); g.fillStyle = p.k > 0 ? '#fff6cf' : '#c8922e'; g.fillRect(-p.r, -p.r, p.r * 2, p.r * 2); g.restore(); },
  back(t) {
    fond('kpF', x => {
      const q = W / Math.max(5, Math.round(W / 78)), or = x.createLinearGradient(0, 0, W * 0.5, H);
      ['#f8dd93', '#eec468', '#e2ab48', '#f3cf7e'].forEach((c, i) => or.addColorStop(i / 3, c)); x.fillStyle = or; x.fillRect(0, 0, W, H);
      x.strokeStyle = 'rgba(160,100,30,.2)'; x.lineWidth = 0.8;
      for (let y = 0; y < H; y += q) for (let a = 0; a < W - 1; a += q) { x.fillStyle = Math.random() < 0.5 ? `rgba(255,248,210,${Math.random() * 0.24})` : `rgba(160,96,20,${Math.random() * 0.11})`; x.fillRect(a, y, q, q); x.strokeRect(a, y, q, q); }
      const r = Math.min(W * 0.31, H * 0.17), cy = H * 0.31; x.fillStyle = grad(x, cy - r, cy + r, ['#e8463a', '#c9242f']); x.beginPath(); x.arc(W * 0.6, cy, r, 0, TAU); x.fill();
      x.fillStyle = '#fbe9b4'; const w = Math.min(W * 0.5, 240);
      for (const [X, Y] of [[W * 0.02, H * 0.4], [W * 0.62, H * 0.23]]) for (const [a, b, l] of [[0, 0, 1], [0.16, -15, 0.6], [-0.12, 15, 0.7]]) { x.lineWidth = 15.5; x.strokeStyle = '#fbe9b4'; x.beginPath(); x.moveTo(X + a * w + 8, Y + b + 8); x.lineTo(X + a * w + w * l - 8, Y + b + 8); x.stroke(); }
    });
    for (let i = 0; i < 6; i++) { const s = 0.5 + rnd(i + 5) * 0.62, span = W + 180; grue(((rnd(i) * 1.5 * W + t * 15 * s) % span) - 90, H * (0.17 + 0.085 * i) + Math.sin(t * 0.7 + i) * 7, s * 1.05, 0.72 + 0.4 * Math.sin(t * 2 + i * 1.7)); }
    VAGUES.forEach(([c, l], i) => {
      const y0 = H * (0.74 + i * 0.075), pts = []; for (let k = 0; k <= 40; k++) { const u = k / 40; pts.push(y0 + Math.sin(u * 5.2 + i * 2 + t * 0.22) * 20 + Math.sin(u * 2.3 + i + t * 0.14) * 16); }
      g.fillStyle = c; g.beginPath(); g.moveTo(0, H); pts.forEach((y, k) => g.lineTo(k / 40 * W, y)); g.lineTo(W, H); g.fill();
      g.strokeStyle = l; g.lineWidth = 1.7; for (let r = 1; r < 5; r++) { g.globalAlpha = 1 - r * 0.17; g.beginPath(); pts.forEach((y, k) => g.lineTo(k / 40 * W, y + r * 9)); g.stroke(); } g.globalAlpha = 1;
    });
  },
};

/* ---------- Toro : lanternes qui montent au-dessus d'un torii dans la mer ---------- */
function torii(x, cx, base, s, col) {
  const p = s * 0.085, h = s * 1.06, r = s / 2, top = [[1.36, 1, 0.94, 1.32, 0.92, 0.87], [1.48, 1.11, 1.01, 1.4, 0.995, 0.935]]; x.fillStyle = col;
  for (const m of [-1, 1]) { x.beginPath(); x.moveTo(cx + m * r - p / 2, base); x.lineTo(cx + m * r + p / 2, base); x.lineTo(cx + m * r * 0.93 + p / 2, base - h); x.lineTo(cx + m * r * 0.93 - p / 2, base - h); x.fill(); }
  x.fillRect(cx - r * 1.22, base - h * 0.76, s * 1.22, s * 0.07); x.fillRect(cx - s * 0.035, base - h * 0.95, s * 0.07, h * 0.2);
  for (const [a, b, c, d, e, f] of top) { x.beginPath(); x.moveTo(cx - r * a, base - h * b); x.quadraticCurveTo(cx, base - h * c, cx + r * a, base - h * b); x.lineTo(cx + r * d, base - h * e); x.quadraticCurveTo(cx, base - h * f, cx - r * d, base - h * e); x.fill(); }
}
// lanterne et son halo, centres dans un carre de 150
const lampe = () => sprite('toL', 150, 150, x => {
  glow(x, 75, 75, 75, '255,165,75', 0.52); x.translate(45, 35);
  x.fillStyle = grad(x, 8, 70, ['#d9502e', '#ff9a48', '#ffe09a', '#fff8d8']); x.beginPath(); x.moveTo(13, 14); x.quadraticCurveTo(30, 2, 47, 14); x.quadraticCurveTo(53, 42, 44, 68); x.quadraticCurveTo(30, 73, 16, 68); x.quadraticCurveTo(7, 42, 13, 14); x.fill();
  x.strokeStyle = 'rgba(150,50,30,.25)'; x.lineWidth = 1; for (const a of [22, 38]) { x.beginPath(); x.moveTo(a, 8); x.quadraticCurveTo(a + (a < 30 ? -3 : 3), 40, a, 70); x.stroke(); }
});
const reflet = () => sprite('toR', 26, 90, x => { x.fillStyle = grad(x, 0, 90, ['rgba(255,190,100,.42)', 'rgba(255,150,80,0)']); x.fillRect(0, 0, 26, 90); });
export const toro = {
  ...none,
  back(t) {
    const hz = H * 0.66;
    fond('toF', x => {
      x.fillStyle = grad(x, 0, hz, ['#070b28', '#141c55', '#3b3381', '#a8568c', '#ffab7a']); x.fillRect(0, 0, W, hz); stars(x, 110, hz * 0.6);
      hills(x, hz - 14, 46, '#4c3a7c', 0.6); hills(x, hz, 30, '#241f52', 2.4);
      x.fillStyle = grad(x, hz, H, ['#c77a8c', '#4a3d7e', '#141a4a', '#080c28']); x.fillRect(0, hz, W, H);
      const s = Math.min(W * 0.36, H * 0.2), b = hz + 34; torii(x, W * 0.5, b, s, '#160f2e');
      x.save(); x.translate(0, 2 * b); x.scale(1, -1); x.globalAlpha = 0.4; torii(x, W * 0.5, b, s, '#160f2e'); x.restore();
    });
    // rides de l'eau
    for (let i = 0; i < 26; i++) { const w = 30 + 90 * rnd(i + 9); g.fillStyle = `rgba(255,214,180,${0.05 + 0.1 * rnd(i)})`; g.fillRect(rnd(i + 3) * W + Math.sin(t * 0.5 + i) * 12 - w / 2, hz + 8 + rnd(i + 40) * (H - hz), w, 1.3); }
    const L = lampe(), R = reflet();
    // celles qui derivent sur l'eau
    for (let i = 0; i < 8; i++) { const d = i / 7, s = 0.28 + d * 0.5, y = hz + 24 + d * H * 0.22 + Math.sin(t * 0.8 + i) * 1.5, X = ((rnd(i + 70) * (W + 140) + t * (3 + 4 * d)) % (W + 140)) - 70; g.drawImage(R, X - 13 * s, y, 26 * s, 90 * s); g.drawImage(L, X - 75 * s, y - 100 * s, 150 * s, 146 * s); }
    // celles qui montent : elles naissent a l'horizon et s'effacent tout en haut
    const n = Math.min(60, Math.round(34 * Math.max(1, W / 420))), sq = hz - 20;
    for (let i = 0; i < n; i++) {
      const d = (i / (n - 1)) ** 1.7, s = 0.13 + d * 0.85, up = (rnd(i) * sq + t * (5 + d * 13)) % sq, y = hz - 20 - up + d * 40;
      const a = Math.min(clamp(up / 70, 0, 1), clamp((y - 45) / 110, 0, 1)); if (a <= 0) continue;
      g.save(); g.globalAlpha = a; g.translate(rnd(i + 20) * W + Math.sin(t * 0.4 + i * 2) * 14 * s + gust * 34 * s, y); g.rotate(Math.sin(t * 0.6 + i) * 0.07); g.drawImage(L, -75 * s, -75 * s, 150 * s, 150 * s); g.restore();
    }
  },
};

/* ---------- Kitsune : le renard blanc devant la lune, entoure de feux follets ---------- */
function feu(x, y, s, t, i) {
  g.drawImage(sprite('kiH', 92, 92, c => glow(c, 46, 46, 46, '110,200,255', 0.6)), x - 46 * s, y - 46 * s, 92 * s, 92 * s);
  g.save(); g.translate(x, y); g.scale(s, s * (1 + 0.1 * Math.sin(t * 4 + i))); const w = Math.sin(t * 3 + i) * 3;
  for (const [k, c] of [[1, '#5ab4ff'], [0.6, '#c9f0ff']]) { g.fillStyle = c; g.beginPath(); g.moveTo(w * k, -20 * k); g.bezierCurveTo(5 * k, -9 * k, 10 * k, -3 * k, 8 * k, 5 * k); g.bezierCurveTo(6 * k, 12 * k, -6 * k, 12 * k, -8 * k, 5 * k); g.bezierCurveTo(-10 * k, -3 * k, -3 * k, -8 * k, w * k, -20 * k); g.fill(); }
  g.restore();
}
function renard(t) {
  // neuf queues en eventail, celle du milieu devant
  for (const k of [0, 8, 1, 7, 2, 6, 3, 5, 4]) {
    const o = (k - 4) / 4, l = 158 - Math.abs(o) * 26, b = o * 16 + Math.sin(t * 0.9 + k * 0.7 + 1) * 4;
    g.save(); g.translate(o * 10, -22); g.rotate(o * 1.36 + Math.sin(t * 0.8 + k * 0.7) * 0.05);
    g.fillStyle = grad(g, 0, -l, ['#c8cfee', '#eef1ff', '#ffffff', '#ffd98e', '#f7a94e']); g.beginPath(); g.moveTo(-5, 0); g.bezierCurveTo(-15 + b, -l * 0.34, -27 + b, -l * 0.66, b * 1.6, -l); g.bezierCurveTo(27 + b, -l * 0.66, 15 + b, -l * 0.34, 5, 0); g.fill();
    g.strokeStyle = 'rgba(130,140,200,.35)'; g.lineWidth = 1; g.stroke(); g.restore();
  }
  // corps assis
  g.fillStyle = grad(g, -90, 14, ['#ffffff', '#f1f3ff', '#ccd3f2']); g.beginPath(); g.moveTo(0, -84); g.bezierCurveTo(24, -74, 30, -34, 33, -8); g.quadraticCurveTo(36, 12, 18, 12); g.lineTo(-18, 12); g.quadraticCurveTo(-36, 12, -33, -8); g.bezierCurveTo(-30, -34, -24, -74, 0, -84); g.fill();
  g.lineCap = 'round'; g.strokeStyle = 'rgba(120,130,195,.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -20); g.lineTo(0, 10); g.moveTo(-17, -22); g.quadraticCurveTo(-13, -4, -16, 10); g.moveTo(17, -22); g.quadraticCurveTo(13, -4, 16, 10); g.stroke();
  // collier et grelot
  g.strokeStyle = '#d8372f'; g.lineWidth = 5; g.beginPath(); g.moveTo(-17, -62); g.quadraticCurveTo(0, -50, 17, -62); g.stroke(); g.fillStyle = '#f6c24a'; g.beginPath(); g.arc(0, -52, 5, 0, TAU); g.fill();
  // tete
  g.save(); g.translate(0, -84); g.rotate(Math.sin(t * 0.5) * 0.04);
  for (const m of [-1, 1]) {
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(m * 5, -20); g.lineTo(m * 25, -50); g.quadraticCurveTo(m * 31, -26, m * 24, -6); g.fill();
    g.fillStyle = '#e8574a'; g.beginPath(); g.moveTo(m * 12, -22); g.lineTo(m * 23, -41); g.quadraticCurveTo(m * 26, -25, m * 22, -14); g.fill();
  }
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -27); g.bezierCurveTo(18, -27, 28, -14, 30, -2); g.bezierCurveTo(20, 4, 10, 17, 0, 19); g.bezierCurveTo(-10, 17, -20, 4, -30, -2); g.bezierCurveTo(-28, -14, -18, -27, 0, -27); g.fill();
  for (const m of [-1, 1]) { g.strokeStyle = '#2a2450'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(m * 7, -2); g.quadraticCurveTo(m * 13, 2, m * 18, -5); g.stroke(); g.strokeStyle = '#d8372f'; g.lineWidth = 2; g.beginPath(); g.moveTo(m * 20, 0); g.lineTo(m * 25, -2.5); g.stroke(); }
  g.fillStyle = '#d8372f'; g.beginPath(); g.ellipse(0, -15, 2.4, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#2a2450'; g.beginPath(); g.ellipse(0, 15.5, 3.2, 2.2, 0, 0, TAU); g.fill();
  g.restore();
}
export const kitsune = {
  ...none,
  back(t) {
    const cx = W * 0.5, by = H * 0.735, r = Math.min(W * 0.4, H * 0.24), s = Math.min(W / 390, H / 700);
    fond('kiF', x => {
      const my = H * 0.42; x.fillStyle = grad(x, 0, H, ['#070b26', '#131d52', '#2c3a82', '#51579c']); x.fillRect(0, 0, W, H); stars(x, 130, H * 0.6);
      glow(x, cx, my, r * 2.4, '190,205,255', 0.42); x.fillStyle = grad(x, my - r, my + r, ['#fffdf0', '#f6e6c4']); x.beginPath(); x.arc(cx, my, r, 0, TAU); x.fill();
      // mers lunaires : taches douces, serrées par zones, coupées au bord du disque
      x.save(); x.clip(); for (const [a, b, d, n] of [[-0.35, -0.42, 0.34, 16], [0.3, -0.5, 0.22, 9], [0.5, -0.05, 0.26, 10], [-0.62, 0.1, 0.22, 9], [-0.1, 0.1, 0.2, 6]]) for (let i = 0; i < n; i++) glow(x, cx + (a + (Math.random() - 0.5) * d * 1.7) * r, my + (b + (Math.random() - 0.5) * d * 1.3) * r, r * d * (0.35 + Math.random() * 0.6), '196,170,126', 0.2);
      glow(x, cx + r * 0.5, my + r * 0.75, r * 0.9, '120,110,170', 0.22); x.restore();
      hills(x, H * 0.76, 26, '#27346f', 0.4); x.fillStyle = '#101842'; x.beginPath(); x.moveTo(0, H * 0.8); x.quadraticCurveTo(cx, by - 26, W, H * 0.8); x.lineTo(W, H); x.lineTo(0, H); x.fill();
    });
    g.save(); g.translate(cx, by); g.scale(s, s); renard(t); g.restore();
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * 0.09, d = Math.min(W, H * 0.62) * (0.4 + 0.07 * Math.sin(i * 2.1)); feu(cx + Math.cos(a) * d + gust * 16, H * 0.5 + Math.sin(a) * H * 0.3 + Math.sin(t + i) * 7, 0.55 + 0.35 * rnd(i + 2), t, i); }
    for (let i = 0; i < 9; i++) hang(susuki(3 + i % 3), W * (i < 5 ? i * 0.075 : 0.7 + (i - 5) * 0.09), H + 10 - (i % 2) * 14, 65, 230, wind(t) * 0.05 + Math.sin(t * 1.2 + i) * 0.02, 0.62 + ((i * 37) % 10) / 24);
  },
};
