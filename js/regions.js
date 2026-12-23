/* Biei (Hokkaido), Juhyo (Tohoku), Tottori (Chugoku) et Kintsugi (les 47 préfectures). Les autres régions sont dans scenes.js et scenes2.js.
   Comme paliers.js : le décor fixe est dessiné une seule fois, seul ce qui bouge est repeint à chaque image. */
import { g, W, H, gust, cached, sprite } from './seasons.js';
import { PREF_PATHS } from './japan-map.js';

const TAU = Math.PI * 2;
// dans cached() Math.random est remplacé par un générateur fixe : le décor est toujours le même
const R = () => Math.random(), rr = (a, b) => a + Math.random() * (b - a);
const rnd = i => { const n = Math.sin(i * 127.1 + 11.7) * 43758.5453; return n - Math.floor(n); };
const fond = (key, fn) => g.drawImage(cached(key + W + 'x' + H, fn), 0, 0, W, H);
const lin = (x, y0, y1, stops, x0 = 0, x1 = 0) => { const q = x.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
const glow = (x, cx, cy, r, col, a = 1) => { const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.35, `rgba(${col},${a * 0.35})`); q.addColorStop(1, `rgba(${col},0)`); x.fillStyle = q; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); };
// crête : somme de sinus, fermée vers le bas
const ridge = (x, y, amp, fq, ph, fill, bottom = H) => { x.fillStyle = fill; x.beginPath(); x.moveTo(-5, bottom); for (let i = 0; i <= 120; i++) { const u = i / 120; x.lineTo(u * (W + 10) - 5, y - amp * (Math.sin(u * fq + ph) * 0.55 + Math.sin(u * fq * 2.3 + ph * 1.7) * 0.3 + Math.sin(u * fq * 5.1 + ph * 0.3) * 0.15)); } x.lineTo(W + 5, bottom); x.fill(); };
// paillette : halo + croix, en sprite pour la repeindre souvent sans frais
const spark = col => sprite('rgS' + col, 32, 32, x => { glow(x, 16, 16, 15, col, 0.5); x.strokeStyle = `rgba(${col},1)`; x.lineWidth = 1; x.beginPath(); x.moveTo(6, 16); x.lineTo(26, 16); x.moveTo(16, 6); x.lineTo(16, 26); x.stroke(); });
const halo = col => sprite('rgH' + col, 64, 64, x => glow(x, 32, 32, 32, col, 1));
const flake = r => sprite('rgF' + r, 16, 16, x => { x.fillStyle = '#fff'; x.shadowColor = 'rgba(110,130,200,.6)'; x.shadowBlur = 3; x.beginPath(); x.arc(8, 8, r, 0, TAU); x.fill(); });
const twinkle = (n, seed, y0, y1, col, size, t) => { const s = spark(col); for (let i = 0; i < n; i++) { const a = 0.5 + 0.5 * Math.sin(t * (1.2 + rnd(i + seed) * 2) + i * 2.3); if (a < 0.05) continue; const k = size * (0.6 + rnd(i + seed + 50) * 0.8); g.globalAlpha = a; g.drawImage(s, rnd(i + seed + 7) * W - k, y0 + rnd(i + seed + 13) * (y1 - y0) - k, 2 * k, 2 * k); } g.globalAlpha = 1; };
const snow = (vy, vx, r0, r1) => ({
  spawn: (p, first) => Object.assign(p, { x: rr(-20, W + 20), y: first ? rr(0, H) : -6, r: Math.round(rr(r0, r1) * 2) / 2, vy: rr(vy * 0.6, vy * 1.3), ph: rr(0, 6.3), a: rr(0.6, 0.95) }),
  update: (p, dt, t) => { p.y += p.vy * dt; p.x += (vx + Math.sin(t * 0.8 + p.ph) * 10 + gust * 90) * dt; return p.y < H + 8 && p.x < W + 30 && p.x > -30; },
  draw: p => { g.globalAlpha = p.a; g.drawImage(flake(p.r), p.x - 8, p.y - 8, 16, 16); g.globalAlpha = 1; },
});

/* ---------- Biei : collines enneigées à l'aube, poudre de diamant ---------- */
export { fond, lin, glow, ridge, spark, halo, twinkle, rr, rnd };   // outils repris par scenes.js
export const biei = {
  max: 50, ...snow(26, -6, 1, 3),
  back(t) {
    fond('bi', x => {
      x.fillStyle = lin(x, 0, H * 0.62, [[0, '#9fb0dc'], [0.45, '#d9c6e4'], [0.8, '#f7d9dc'], [1, '#ffe8d6']]); x.fillRect(0, 0, W, H);
      glow(x, W * 0.3, H * 0.5, 260, '255,226,200', 0.55); glow(x, W * 0.3, H * 0.5, 60, '255,246,230', 0.9);
      // chaîne du Tokachi, neige rosée sur les crêtes
      ridge(x, H * 0.5, 55, 4, 1.2, lin(x, H * 0.5 - 60, H * 0.53, [[0, '#fbeef1'], [0.45, '#ddd0e8'], [1, '#b4aed4']]));
      ridge(x, H * 0.52, 38, 6, 3.1, lin(x, H * 0.52 - 40, H * 0.55, [[0, '#fff6f5'], [1, '#c7c0de']]));
      x.fillStyle = lin(x, H * 0.48, H * 0.58, [[0, 'rgba(255,236,236,0)'], [1, 'rgba(255,240,240,.9)']]); x.fillRect(0, H * 0.48, W, H * 0.1);
      // collines : sommet éclairé rose, flanc ombré bleu
      const hill = (y, amp, fq, ph, top, side) => ridge(x, y, amp, fq, ph, lin(x, y - amp, y + 120, [[0, top], [1, side]]));
      hill(H * 0.6, 26, 3, 0.4, '#fff4f2', '#dcdcef');
      for (let i = 0; i < 26; i++) { const px = W * 0.52 + i * 6.5, py = H * 0.585 - Math.sin(i * 0.3) * 6, h = rr(16, 26); x.fillStyle = 'rgba(70,72,110,.75)'; x.beginPath(); x.moveTo(px, py - h); x.lineTo(px + 3.4, py); x.lineTo(px - 3.4, py); x.fill(); }
      hill(H * 0.68, 34, 2.4, 2.2, '#fff7f4', '#d4d8ee');
      // le sapin solitaire
      { const px = W * 0.3, py = H * 0.645; x.fillStyle = '#4b4e78'; for (let k = 0; k < 6; k++) { const w = 6 + k * 3.4, yy = py - 58 + k * 9; x.beginPath(); x.moveTo(px, yy - 8); x.lineTo(px + w, yy + 8); x.lineTo(px - w, yy + 8); x.fill(); } x.fillRect(px - 1.5, py - 4, 3, 6);
        x.fillStyle = 'rgba(255,248,248,.9)'; for (let k = 0; k < 6; k++) { const w = 6 + k * 3.4, yy = py - 58 + k * 9; x.beginPath(); x.moveTo(px - w * 0.2, yy - 4); x.quadraticCurveTo(px - w * 0.7, yy + 3, px - w, yy + 7); x.lineTo(px - w * 0.4, yy + 4); x.fill(); }
        x.fillStyle = 'rgba(120,130,190,.25)'; x.beginPath(); x.ellipse(px + 34, py + 2, 40, 4, 0, 0, TAU); x.fill(); }
      hill(H * 0.78, 40, 2, 4.2, '#fffaf8', '#c9d1ec');
      for (let i = 0; i < 9; i++) { const px = W * 0.55 + i * 22, py = H * 0.745 + i * 5; x.fillStyle = '#6b5a62'; x.fillRect(px, py - 16 + i, 2.6, 16 - i); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(px + 1.3, py - 16 + i, 3, 1.6, 0, 0, TAU); x.fill(); }
      hill(H * 0.9, 30, 1.6, 1, '#ffffff', '#bcc6e6');
      x.fillStyle = 'rgba(150,160,210,.45)'; for (let i = 0; i < 16; i++) { const u = i / 16; x.beginPath(); x.ellipse(W * 0.15 + u * W * 0.35 + (i % 2 ? 5 : -5), H * 0.98 - u * H * 0.13, 4 - u * 2.4, 1.6 - u * 0.8, 0, 0, TAU); x.fill(); }
    });
    // poudre de diamant : dorée près du soleil, blanche ailleurs
    twinkle(22, 0, H * 0.3, H * 0.7, '255,236,214', 6, t);
    twinkle(40, 100, 0, H * 0.9, '255,255,255', 5, t);
  },
};

/* ---------- Juhyo : les monstres de givre du mont Zao, la nuit ---------- */
function monster(x, px, py, h, fog, hue) {
  const tint = (r, gg, b) => `rgb(${[r, gg, b].map((v, i) => Math.round(v + ([70, 90, 150][i] - v) * fog))})`;
  const N = 46, lean = rr(-0.07, 0.07) * h, w0 = h * rr(0.26, 0.34), p = [rr(0, 6), rr(0, 6), rr(0, 6)];
  const bumps = Array.from({ length: 4 }, () => [rr(0.15, 0.8), rr(0.04, 0.09), rr(0.15, 0.45), R() < 0.5 ? -1 : 1]);   // branches prises dans la glace
  const wid = (u, sd) => { let f = (1 - u) ** 0.7 * (u < 0.1 ? 0.82 + u * 1.8 : 1) * (1 + 0.1 * Math.sin(u * 19 + p[sd < 0 ? 0 : 1]) + 0.07 * Math.sin(u * 41 + p[2])); for (const [bu, bs, ba, bd] of bumps) if (bd === sd) f += ba * Math.exp(-(((u - bu) / bs) ** 2)) * (1 - u); return w0 * f * (sd < 0 ? 1.1 : 1); };
  const L = [], Rt = [];
  for (let k = 0; k <= N; k++) { const u = k / N, yy = py - u * h, xc = px + lean * u * u; L.push([xc - wid(u, -1), yy]); Rt.push([xc + wid(u, 1), yy]); }
  const shape = () => { x.beginPath(); x.moveTo(...L[0]); L.forEach(q => x.lineTo(...q)); x.lineTo(px + lean, py - h * 1.03); for (let k = N; k >= 0; k--) x.lineTo(...Rt[k]); x.closePath(); };
  x.fillStyle = `rgba(60,70,130,${0.25 * (1 - fog)})`; x.beginPath(); x.ellipse(px - w0 * 0.6, py + 2, w0 * 1.6, w0 * 0.2, 0, 0, TAU); x.fill();
  x.fillStyle = lin(x, 0, 0, [[0, tint(168, 182, 226)], [0.4, tint(226, 233, 252)], [0.78, tint(250, 252, 255)], [1, tint(196, 208, 242)]], px - w0 * 1.1, px + w0); shape(); x.fill();
  x.save(); shape(); x.clip();
  // creux bleutés sous les bourrelets, « queues de crevette » côté vent
  for (let k = 0; k < 16; k++) { const u = rr(0.05, 0.9), yy = py - u * h, ww = wid(u, -1) + wid(u, 1); x.strokeStyle = `rgba(110,130,200,${0.35 * (1 - fog * 0.6)})`; x.lineWidth = Math.max(0.6, h / 90); x.beginPath(); x.ellipse(px + lean * u * u + rr(-0.2, 0.2) * ww, yy, ww * rr(0.2, 0.4), h * 0.025, 0, 0.2, Math.PI - 0.2); x.stroke(); }
  for (let k = 0; k < 40; k++) { const u = rr(0, 0.95), yy = py - u * h, xx = px + lean * u * u - wid(u, -1) * rr(0.55, 1); x.strokeStyle = `rgba(255,255,255,${rr(0.4, 0.9)})`; x.lineWidth = Math.max(0.5, h / 120); x.beginPath(); x.moveTo(xx + h * 0.03, yy); x.lineTo(xx - h * 0.015, yy - h * 0.008); x.stroke(); }
  if (hue) glow(x, px - w0 * 0.2, py - h * 0.15, h * 0.8, hue, 0.4 * (1 - fog));
  x.restore();
  x.fillStyle = lin(x, py - h * 0.06, py + h * 0.04, [[0, tint(236, 241, 255)], [1, tint(176, 190, 232)]]); x.beginPath(); x.ellipse(px - w0 * 0.1, py + h * 0.01, w0 * 1.45, h * 0.055, 0, Math.PI, 0); x.fill();
}
const JU_FRONT = [[0.14, 0.84, 190, '160,210,255'], [0.58, 0.8, 150, '230,170,255'], [0.9, 0.86, 210, '150,220,255']];
export const juhyo = {
  max: 90, ...snow(70, -40, 0.6, 2.4),
  back(t) {
    fond('ju', x => {
      x.fillStyle = lin(x, 0, H, [[0, '#050a1e'], [0.4, '#13234a'], [0.7, '#24386a'], [1, '#3a4c80']]); x.fillRect(0, 0, W, H);
      for (let i = 0; i < 110; i++) { const y = rr(0, H * 0.45); x.fillStyle = `rgba(255,255,255,${rr(0.15, 0.85) * (1 - y / (H * 0.5))})`; x.beginPath(); x.arc(rr(0, W), y, rr(0.3, 1.2), 0, TAU); x.fill(); }
      glow(x, W * 0.76, H * 0.18, 150, '210,225,255', 0.3); x.fillStyle = '#f4f7ff'; x.beginPath(); x.arc(W * 0.76, H * 0.18, 20, 0, TAU); x.fill();
      ridge(x, H * 0.46, 40, 2.2, 1.4, lin(x, H * 0.4, H * 0.6, [[0, '#7e93c4'], [1, '#41548a']]));
      const slope = (y, amp, ph, a, b) => ridge(x, y, amp, 1.6, ph, lin(x, y - amp, y + 160, [[0, a], [1, b]]));
      slope(H * 0.6, 30, 0.3, '#9db0de', '#5a6ca4');
      for (let i = 0; i < 26; i++) monster(x, rr(0, W), H * 0.56 + rr(0, 30), rr(18, 34), 0.65, null);
      slope(H * 0.7, 26, 2.1, '#b5c6ec', '#6a7cb4');
      for (let i = 0; i < 12; i++) monster(x, rr(-10, W + 10), H * 0.66 + rr(0, 40), rr(46, 70), 0.35, i % 3 ? '150,200,255' : '220,160,255');
      slope(H * 0.84, 22, 4, '#d4def8', '#8494c8');
      JU_FRONT.forEach(([a, b, h, c]) => monster(x, W * a, H * b, h, 0, c));
      ridge(x, H * 0.95, 14, 2, 1, lin(x, H * 0.9, H, [[0, '#e8eeff'], [1, '#b8c6ec']]));
      x.strokeStyle = 'rgba(90,110,170,.35)'; x.lineWidth = 1.4; [0, 6].forEach(o => { x.beginPath(); x.moveTo(W * 0.3 + o, H); x.quadraticCurveTo(W * 0.5 + o, H * 0.9, W * 0.42 + o, H * 0.82); x.stroke(); });
    });
    // les illuminations changent doucement de couleur
    g.save(); g.globalCompositeOperation = 'lighter';
    JU_FRONT.forEach(([a, b, h], i) => { const k = 0.5 + 0.5 * Math.sin(t * 0.35 + i * 2.1); g.globalAlpha = 0.12 + 0.1 * k; g.drawImage(halo(k > 0.5 ? '200,150,255' : '120,200,255'), W * a - h * 0.6, H * b - h * 0.9, h * 1.2, h * 1.2); });
    g.restore(); g.globalAlpha = 1;
    twinkle(24, 200, H * 0.55, H, '220,235,255', 4, t);
  },
};

/* ---------- Tottori : les dunes au crépuscule, au bord de la mer du Japon ---------- */
function dune(x, yl, px, py, yr, lit, shade, rip) {
  const crest = () => { x.moveTo(-5, H); x.lineTo(-5, yl); x.quadraticCurveTo(px * 0.55, yl - (yl - py) * 0.25, px, py); x.quadraticCurveTo(px + (W - px) * 0.4, py + (yr - py) * 0.15, W + 5, yr); x.lineTo(W + 5, H); };
  x.fillStyle = lin(x, py, H, shade); x.beginPath(); crest(); x.fill();
  x.save(); x.beginPath(); crest(); x.clip();
  // versant gauche au soleil couchant, avec ses rides de vent ; versant droit à l'ombre
  const lf = () => { x.beginPath(); x.moveTo(-5, H); x.lineTo(-5, yl - 20); x.lineTo(px, py); x.bezierCurveTo(px + 26, py + (H - py) * 0.3, px + 10, py + (H - py) * 0.7, px - 40, H + 5); x.closePath(); };
  x.fillStyle = lin(x, py, H, lit); lf(); x.fill();
  if (rip) { lf(); x.clip(); x.strokeStyle = 'rgba(130,70,60,.22)'; x.lineWidth = 1; for (let k = 0; k < rip; k++) { const y0 = py + 8 + k * (H - py) / rip; x.beginPath(); for (let xx = -5; xx <= px + 40; xx += 6) x.lineTo(xx, y0 + Math.sin(xx * 0.045 + k * 1.3) * 3.5 + (px - xx) * 0.18); x.stroke(); } }
  x.restore();
  x.strokeStyle = 'rgba(255,220,180,.75)'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(-5, yl); x.quadraticCurveTo(px * 0.55, yl - (yl - py) * 0.25, px, py); x.stroke();
}
export const tottori = {
  // sable soufflé depuis les crêtes
  max: 46,
  spawn: (p, first) => Object.assign(p, { x: first ? rr(0, W) : rr(-40, W * 0.7), y: rr(H * 0.54, H), l: rr(3, 9), v: rr(30, 70), life: rr(1.5, 3.5), t: first ? rr(0, 3) : 0 }),
  update: (p, dt) => { p.t += dt; p.x += (p.v + gust * 160) * dt; p.y -= p.v * 0.08 * dt; return p.t < p.life && p.x < W + 20; },
  draw: p => { g.globalAlpha = 0.45 * Math.sin(p.t / p.life * Math.PI); g.fillStyle = '#ffd2aa'; g.fillRect(p.x, p.y, p.l, 0.9); g.globalAlpha = 1; },
  back(t) {
    const hz = H * 0.5;
    fond('to', x => {
      x.fillStyle = lin(x, 0, hz, [[0, '#0d0f2e'], [0.45, '#2c2152'], [0.75, '#7a3f6a'], [0.92, '#d9775e'], [1, '#f7b26a']]); x.fillRect(0, 0, W, hz);
      for (let i = 0; i < 90; i++) { const y = rr(0, hz * 0.6); x.fillStyle = `rgba(255,255,255,${rr(0.2, 0.9) * (1 - y / (hz * 0.6))})`; x.beginPath(); x.arc(rr(0, W), y, rr(0.3, 1.2), 0, TAU); x.fill(); }
      // croissant de lune
      glow(x, W * 0.74, H * 0.17, 70, '255,236,200', 0.25);
      { const m = document.createElement('canvas'); m.width = m.height = 80; const o = m.getContext('2d'); o.fillStyle = '#fff0d6'; o.beginPath(); o.arc(40, 40, 30, 0, TAU); o.fill(); o.globalCompositeOperation = 'destination-out'; o.beginPath(); o.arc(54, 32, 27, 0, TAU); o.fill(); x.drawImage(m, W * 0.74 - 20, H * 0.17 - 20, 40, 40); }
      // cirrus effilochés, dessous éclairé par le couchant
      for (let k = 0; k < 9; k++) { const y = hz * rr(0.62, 0.93), px = rr(-80, W), L = rr(120, 260), th = rr(3, 8), warm = (y / hz - 0.6) / 0.35;
        x.save(); x.translate(px, y); x.rotate(rr(-0.05, 0.03)); x.globalAlpha = rr(0.35, 0.7);
        x.fillStyle = lin(x, -th, th, [[0, `rgba(${150 + warm * 60 | 0},${90 + warm * 40 | 0},140,0)`], [0.6, `rgba(255,${150 + warm * 50 | 0},${120 - warm * 30 | 0},.8)`], [1, 'rgba(255,200,150,0)']]);
        x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * 0.3, -th * 1.6, L * 0.7, -th, L, -th * 0.2); x.bezierCurveTo(L * 0.7, th * 0.6, L * 0.3, th, 0, 0); x.fill(); x.restore(); }
      x.globalAlpha = 1;
      glow(x, W * 0.3, hz, 230, '255,170,100', 0.55);
      x.fillStyle = lin(x, hz - 4, hz + 30, [[0, '#6a4a7a'], [1, '#2a2450']]); x.fillRect(0, hz - 4, W, 40);
      dune(x, hz + 22, W * 0.35, hz + 4, hz + 20, [[0, '#b07070'], [1, '#8a5466']], [[0, '#4a2e52'], [1, '#3a2448']], 0);
      dune(x, H * 0.63, W * 0.66, H * 0.555, H * 0.6, [[0, '#d9937a'], [1, '#b06e6e']], [[0, '#5e3a5c'], [1, '#4a2e52']], 9);
      dune(x, H * 0.76, W * 0.3, H * 0.68, H * 0.74, [[0, '#eaa882'], [1, '#c98070']], [[0, '#6e4560'], [1, '#583852']], 12);
      dune(x, H * 0.93, W * 0.62, H * 0.84, H * 0.9, [[0, '#f4bf94'], [1, '#e09a7c']], [[0, '#7e4e66'], [1, '#6a4058']], 8);
      x.fillStyle = 'rgba(90,50,70,.45)'; for (let i = 0; i < 22; i++) { const u = i / 22; x.beginPath(); x.ellipse(W * 0.2 + u * W * 0.25 + (i % 2 ? 3 : -3), H * 0.99 - u * H * 0.1, 3.6 - u * 2, 1.4 - u * 0.6, 0, 0, TAU); x.fill(); }
    });
    // étoile du berger, étoiles qui scintillent, reflets sur la mer
    const v = 0.85 + 0.15 * Math.sin(t * 1.7); g.globalAlpha = v; g.drawImage(halo('255,246,220'), W * 0.16 - 30, hz * 0.7 - 30, 60, 60); g.drawImage(spark('255,250,235'), W * 0.16 - 10, hz * 0.7 - 10, 20, 20); g.globalAlpha = 1;
    twinkle(10, 300, 10, hz * 0.45, '255,255,255', 7, t);
    for (let i = 0; i < 26; i++) { g.globalAlpha = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2 + i * 1.7)); g.fillStyle = '#ffbe82'; g.fillRect(W * 0.3 + (rnd(i) - 0.5) * 110 + Math.sin(t * 0.6 + i) * 4, hz + 2 + rnd(i + 5) * 26, 6 + rnd(i + 8) * 18, 1); }
    g.globalAlpha = 1;
  },
};

/* ---------- Styles ultimes (un goshuin dans chacune des 47 préfectures) : le Japon entier, dans son orientation normale ---------- */
// carte des préfectures de l'app (viewBox 600 x 560, Okinawa dans son cadre en haut à gauche)
const JP = () => { const k = (W - 12) / 600; return { k, ox: (W - 600 * k) / 2, oy: H * 0.47 - 280 * k }; };
let JPP = null;
const jpPaths = () => JPP || (JPP = Object.entries(PREF_PATHS).map(([id, d]) => {
  // centre du plus grand morceau (pas des îles lointaines, comme celles de Tokyo)
  const parts = d.split('M').filter(Boolean).map(s => s.match(/-?\d+\.?\d*/g).map(Number));
  const big = parts.reduce((a, b) => (b.length > a.length ? b : a));
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < big.length; i += 2) { x0 = Math.min(x0, big[i]); x1 = Math.max(x1, big[i]); y0 = Math.min(y0, big[i + 1]); y1 = Math.max(y1, big[i + 1]); }
  return { id, p: new Path2D(d), c: [(x0 + x1) / 2, (y0 + y1) / 2], r: Math.max(x1 - x0, y1 - y0) };
}));
const onMap = (x, m, fn) => { x.save(); x.translate(m.ox, m.oy); x.scale(m.k, m.k); fn(); x.restore(); };
const toScreen = (m, [px, py]) => [m.ox + px * m.k, m.oy + py * m.k];
const sud = () => [...jpPaths()].sort((a, b) => (b.c[1] - a.c[1]) || (a.c[0] - b.c[0]));   // du sud au nord

/* Kintsugi : l'archipel en fils d'or sur la mer de nuit, devant le soleil rouge ; les préfectures s'allument du sud au nord */
export const kintsugi = {
  // poussière d'or qui monte doucement
  max: 34,
  spawn: (p, first) => Object.assign(p, { x: rr(0, W), y: first ? rr(0, H) : H + 4, v: rr(6, 16), r: rr(0.5, 1.6), ph: rr(0, 6.3), a: rr(0.3, 0.8) }),
  update: (p, dt, t) => { p.y -= p.v * dt; p.x += (Math.sin(t * 0.6 + p.ph) * 6 + gust * 60) * dt; return p.y > -6; },
  draw: p => { g.globalAlpha = p.a; g.fillStyle = '#ffd68c'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); g.globalAlpha = 1; },
  back(t) {
    const m = JP(), P = jpPaths();
    fond('ki', x => {
      x.fillStyle = lin(x, 0, H, [[0, '#04061a'], [0.5, '#0c1238'], [1, '#060a24']]); x.fillRect(0, 0, W, H);
      for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${rr(0.1, 0.8)})`; x.beginPath(); x.arc(rr(0, W), rr(0, H), rr(0.3, 1.1), 0, TAU); x.fill(); }
      // vagues seigaiha très pâles
      x.strokeStyle = 'rgba(232,192,112,.07)'; x.lineWidth = 1;
      for (let y = 0, row = 0; y < H + 30; y += 14, row++) for (let px = (row % 2) * 16; px < W + 32; px += 32) for (let r = 16; r > 3; r -= 5) { x.beginPath(); x.arc(px, y, r, Math.PI, 0); x.stroke(); }
      // soleil rouge derrière l'archipel
      const sx = m.ox + 420 * m.k, sy = m.oy + 230 * m.k, sr = Math.min(W * 0.36, 160);
      glow(x, sx, sy, sr * 2.2, '200,40,50', 0.35); x.fillStyle = 'rgba(190,36,46,.55)'; x.beginPath(); x.arc(sx, sy, sr, 0, TAU); x.fill();
      // laque sombre, liserés d'or, cadre d'Okinawa
      onMap(x, m, () => {
        P.forEach(q => { x.fillStyle = '#141a44'; x.fill(q.p); });
        x.shadowColor = 'rgba(255,200,110,.9)'; x.shadowBlur = 6; x.strokeStyle = '#f0c870'; x.lineWidth = 1.05 / m.k;
        P.forEach(q => x.stroke(q.p));
        x.shadowBlur = 0; x.setLineDash([3 / m.k, 4 / m.k]); x.strokeStyle = 'rgba(240,200,112,.5)'; x.strokeRect(20, 155, 97, 79);
      });
    });
    const S = sud(), lamp = halo('255,190,110');
    // chaque préfecture respire, une vague de lumière remonte du sud au nord
    g.save(); g.globalCompositeOperation = 'lighter';
    S.forEach((q, i) => { const [x, y] = toScreen(m, q.c), w = Math.max(0, Math.sin(t * 0.9 - i * 0.16)), r = Math.min(16, 5 + q.r * m.k * 0.3); g.globalAlpha = 0.18 + 0.4 * w * w; g.drawImage(lamp, x - r, y - r, 2 * r, 2 * r); });
    // le shinkansen de lumière : une tête brillante et sa traîne, de Kagoshima à Hokkaido
    const pts = S.filter(q => q.id !== '47').map(q => toScreen(m, q.c)), n = pts.length - 1, head = (t * 4) % (n + 12);
    const at = f => { const i = Math.max(0, Math.min(n - 1, Math.floor(f))), u = Math.max(0, Math.min(1, f - i)); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]; };
    const hot = halo('255,236,190');
    for (let k = 0; k < 14; k++) { const f = head - k * 0.35; if (f < 0 || f > n) continue; const [x, y] = at(f), r = 12 - k * 0.7; g.globalAlpha = 0.9 * (1 - k / 14); g.drawImage(hot, x - r, y - r, 2 * r, 2 * r); }
    g.restore(); g.globalAlpha = 1;
  },
};
