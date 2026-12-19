/* Styles des régions (un goshuin dans la région les débloque) : Biei (Hokkaido), Juhyo (Tohoku), Arashiyama (Kansai),
   Tottori (Chugoku), Iya (Shikoku), Sakurajima (Kyushu). Kanto, Chubu et Okinawa gardent Neo Tokyo, Fuji-san et Okinawa (seasons.js).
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

/* ---------- Arashiyama : bambouseraie vue du sentier, en vraie perspective ---------- */
// caméra à hauteur d'homme, les yeux un peu levés : le monde (X, hauteur, profondeur z) se projette vers le point de fuite
const AR = () => ({ F: Math.min(W, H * 0.46) * 0.85, vx: W * 0.5, vy: H * 0.6, HC: 1.05 });
const arP = (X, Y, z) => { const { F, vx, vy, HC } = AR(); return [vx + X * F / z, vy + (HC - Y) * F / z]; };
const arLeaf = (x, px, py, l, a, col) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.5, -l * 0.15, l, 0); x.quadraticCurveTo(l * 0.5, l * 0.11, 0, 0); x.fill(); x.restore(); };
export const arashiyama = {
  max: 12,
  spawn: (p, first) => Object.assign(p, { x: rr(0, W), y: first ? rr(0, H) : -10, l: rr(12, 19), vy: rr(18, 34), rot: rr(0, 6.3), vr: rr(-1.5, 1.5), flip: rr(0, 6.3), vf: rr(1.5, 3), c: `rgba(${120 + Math.random() * 50 | 0},${150 + Math.random() * 40 | 0},60,.9)` }),
  update: (p, dt, t) => { p.y += p.vy * dt; p.x += (Math.sin(t * 0.7 + p.rot) * 12 + gust * 80) * dt; p.rot += p.vr * dt; p.flip += p.vf * dt; return p.y < H + 20; },
  draw: p => { g.save(); g.translate(p.x, p.y); g.scale(Math.cos(p.flip), 1); arLeaf(g, -p.l / 2, 0, p.l, p.rot, p.c); g.restore(); },
  back(t) {
    const { F, vx, vy } = AR(), FOG = [236, 243, 218];
    fond('ar', x => {
      x.fillStyle = lin(x, 0, H, [[0, '#fbfdf0'], [0.5, '#e6f0d2'], [1, '#b9cf98']]); x.fillRect(0, 0, W, H);
      glow(x, vx, H * 0.12, Math.max(W, H) * 0.38, '255,253,226', 1);
      x.fillStyle = lin(x, vy, H, [[0, 'rgb(220,230,196)'], [0.3, '#9fb878'], [1, '#6d8c4e']]); x.fillRect(0, vy, W, H - vy);
      const path = (hw, col) => { const a = arP(-hw, 0, 0.9), b = arP(hw, 0, 0.9); x.fillStyle = col; x.beginPath(); x.moveTo(vx, vy); x.lineTo(...b); x.lineTo(...a); x.fill(); };
      path(1.25, lin(x, vy, H, [[0, 'rgb(232,228,206)'], [1, '#cdbd94']])); path(0.45, lin(x, vy, H, [[0, 'rgba(255,252,232,0)'], [1, 'rgba(255,250,226,.5)']]));
      // ombres des bambous en travers du sentier, feuilles mortes
      for (let k = 0; k < 26; k++) { const z = 1.1 + (k / 26) ** 2 * 30, a = arP(-1.25, 0, z), b = arP(1.25, 0, z), d = 0.12 * F / z * rr(0.3, 1); x.fillStyle = `rgba(80,90,50,${0.16 * Math.min(1, 6 / z)})`; x.beginPath(); x.moveTo(...a); x.lineTo(b[0], b[1] - d * 0.3); x.lineTo(b[0], b[1] + d * 0.3); x.lineTo(a[0], a[1] + d); x.fill(); }
      for (let k = 0; k < 40; k++) { const z = rr(1.1, 12), q = arP(rr(-1.2, 1.2), 0, z); x.fillStyle = `rgba(${150 + R() * 40 | 0},${130 + R() * 30 | 0},70,.6)`; x.beginPath(); x.ellipse(q[0], q[1], 6 / z, 2 / z, R() * 3, 0, TAU); x.fill(); }
      const S = [];
      for (let i = 0; i < 900; i++) { const sd = R() < 0.5 ? -1 : 1, X = sd * (1.75 + R() ** 1.4 * 9), z = 1.5 + R() ** 1.7 * 70, [sx] = arP(X, 0, z); if (sx > -40 && sx < W + 40) S.push([X, z, rr(0.05, 0.085)]); }
      S.push([-1.62, 2.4, 0.12], [-1.9, 1.7, 0.13], [1.7, 2.1, 0.12], [1.62, 3.1, 0.11], [-1.8, 3.6, 0.1], [1.95, 1.55, 0.14]);   // fûts qui encadrent l'image
      S.sort((a, b) => b[1] - a[1]);
      const fence = sd => { // palissade de branchages (shibagaki)
        for (let k = 0; k < 260; k++) { const z = 1.15 + (k / 260) ** 2 * 60, [px, py] = arP(sd * 1.38, 0, z), top = arP(sd * 1.38, 0.95, z)[1], f = 1 - Math.exp(-z / 16); x.strokeStyle = `rgb(${[128 + R() * 30, 96 + R() * 24, 58 + R() * 16].map((v, i) => Math.round(v + (FOG[i] - v) * f))})`; x.lineWidth = Math.max(0.4, 9 / z); x.beginPath(); x.moveTo(px, py); x.lineTo(px + sd * 1.5 / z, top); x.stroke(); }
        x.strokeStyle = 'rgba(72,52,30,.7)'; x.lineWidth = 1.4; x.beginPath(); for (let k = 0; k <= 40; k++) x.lineTo(...arP(sd * 1.38, 0.7, 1.15 + (k / 40) ** 2 * 60)); x.stroke();
      };
      let misted = false, fenced = false;
      for (const [X, z, r] of S) {
        if (!misted && z < 9) { misted = true; x.fillStyle = lin(x, vy - 160, vy + 30, [[0, 'rgba(246,250,230,0)'], [0.7, 'rgba(246,250,230,.75)'], [1, 'rgba(246,250,230,0)']]); x.fillRect(0, vy - 160, W, 190); }
        if (!fenced && z < 4) { fenced = true; fence(-1); fence(1); }
        const [px, yb] = arP(X, 0, z), w = 2 * r * F / z, fg = 1 - Math.exp(-z / 15), mix = c => c.map((v, i) => Math.round(v + (FOG[i] - v) * fg));
        const dark = mix([30, 70, 28]), base = mix([66, 124, 48]), lite = mix([170, 210, 116]);
        const xt = vx + (px - vx) * 0.86, wt = w * 0.92, q = x.createLinearGradient(px - w / 2, 0, px + w / 2, 0);
        q.addColorStop(0, `rgb(${dark})`); q.addColorStop(0.3, `rgb(${base})`); q.addColorStop(0.7, `rgb(${lite})`); q.addColorStop(0.88, `rgb(${base})`); q.addColorStop(1, `rgb(${dark})`);
        x.fillStyle = q; x.beginPath(); x.moveTo(px - w / 2, yb); x.lineTo(xt - wt / 2, -20); x.lineTo(xt + wt / 2, -20); x.lineTo(px + w / 2, yb); x.fill();
        const gap = 0.42 * F / z * rr(0.9, 1.15);   // nœuds tous les ~40 cm
        if (gap > 7) for (let y = yb - gap * rr(0.3, 1); y > -10; y -= gap * rr(0.92, 1.08)) { const xx = px + (xt - px) * (yb - y) / (yb + 20); x.fillStyle = `rgba(${mix([236, 244, 206])},.8)`; x.fillRect(xx - w / 2, y, w, Math.max(0.7, w * 0.06)); x.fillStyle = `rgba(${dark},.45)`; x.fillRect(xx - w / 2, y + Math.max(0.7, w * 0.06), w, Math.max(0.6, w * 0.09)); }
      }
    });
    // rayons de soleil qui respirent
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 9; k++) { const x0 = vx + (rnd(k) - 0.5) * 140, x1 = x0 + (x0 - vx) * 2.4 + (rnd(k + 9) - 0.5) * 60, w = 10 + rnd(k + 3) * 20; g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 0.4 + k * 1.7); g.fillStyle = lin(g, 0, H, [[0, 'rgba(255,250,214,.17)'], [0.8, 'rgba(255,250,214,0)']]); g.beginPath(); g.moveTo(x0 - 4, 0); g.lineTo(x0 + 4, 0); g.lineTo(x1 + w, H); g.lineTo(x1 - w, H); g.fill(); }
    // poussière dorée qui flotte dans la lumière
    const d = halo('255,250,214');
    for (let i = 0; i < 40; i++) { const y = (rnd(i) * H * 0.7 + H * 0.15 - t * (3 + rnd(i + 4) * 5)) % (H * 0.7); g.globalAlpha = 0.5 + 0.4 * Math.sin(t + i); g.drawImage(d, vx + (rnd(i + 2) - 0.5) * 260 + Math.sin(t * 0.3 + i) * 10 - 4, H * 0.15 + (y < 0 ? y + H * 0.7 : y) - 4, 8, 8); }
    g.restore(); g.globalAlpha = 1;
    // canopée en contre-jour, balancée par le vent
    const c = cached('arC' + W + 'x' + H, x => { for (let i = 0; i < 600; i++) { const px = rr(-30, W + 30), dd = Math.abs(px - vx) / (W / 2), py = rr(-10, 30 + dd * dd * H * 0.32); arLeaf(x, px, py, rr(10, 26), rr(0, TAU), `rgba(${150 - dd * 90 | 0},${196 - dd * 70 | 0},${80 - dd * 40 | 0},${0.3 + dd * 0.6})`); } });
    g.drawImage(c, Math.sin(t * 0.5) * 4 + gust * 14, Math.sin(t * 0.37) * 1.5, W, H);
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

/* ---------- Iya : la gorge dans la brume, le pont de lianes, la rivière émeraude ---------- */
const maple = col => sprite('rgM' + col, 24, 24, x => { x.translate(12, 12); x.fillStyle = col; x.beginPath(); for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.5, l = 10 * (1 - Math.abs(k - 3) * 0.14); x.lineTo(Math.cos(a - 0.14) * l * 0.35, Math.sin(a - 0.14) * l * 0.35); x.lineTo(Math.cos(a) * l, Math.sin(a) * l); x.lineTo(Math.cos(a + 0.14) * l * 0.35, Math.sin(a + 0.14) * l * 0.35); } x.lineTo(0, 3); x.fill(); x.strokeStyle = col; x.lineWidth = 0.8; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 7); x.stroke(); });
const MAPLES = ['#d8432c', '#e8603a', '#c8302a', '#f08040'];
export const iya = {
  max: 10,
  spawn: (p, first) => Object.assign(p, { x: rr(W * 0.4, W + 20), y: first ? rr(0, H) : rr(-20, 60), s: rr(0.5, 0.9), vy: rr(20, 34), rot: rr(0, 6.3), vr: rr(-1.6, 1.6), flip: rr(0, 6.3), vf: rr(1.5, 3), c: MAPLES[Math.random() * 4 | 0] }),
  update: (p, dt, t) => { p.y += p.vy * dt; p.x += (-10 + Math.sin(t * 0.8 + p.rot) * 16 + gust * 90) * dt; p.rot += p.vr * dt; p.flip += p.vf * dt; return p.y < H + 20 && p.x > -30; },
  draw: p => { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(Math.cos(p.flip) * p.s, p.s); g.drawImage(maple(p.c), -12, -12, 24, 24); g.restore(); },
  back(t) {
    fond('iy', x => {
      x.fillStyle = lin(x, 0, H, [[0, '#dfeef0'], [0.5, '#eef4ec'], [1, '#cfe2d6']]); x.fillRect(0, 0, W, H);
      glow(x, W * 0.7, H * 0.12, 220, '255,250,230', 0.8);
      // crêtes en couches, de plus en plus nettes vers l'avant
      ['#c3d8d6', '#a8c8bf', '#86b0a2', '#5f9381', '#3f735f'].forEach((c, i) => { ridge(x, H * (0.26 + i * 0.07), 60 + i * 10, 3 + i, i * 1.7, c); x.fillStyle = lin(x, H * (0.22 + i * 0.07), H * (0.36 + i * 0.07), [[0, 'rgba(240,246,242,0)'], [0.7, 'rgba(240,246,242,.7)'], [1, 'rgba(240,246,242,0)']]); x.fillRect(0, H * (0.22 + i * 0.07), W, H * 0.14); });
      // parois de la gorge et rivière
      x.fillStyle = '#2f5e4a'; x.beginPath(); x.moveTo(0, H * 0.52); x.lineTo(W * 0.38, H * 0.82); x.lineTo(0, H); x.fill(); x.beginPath(); x.moveTo(W, H * 0.5); x.lineTo(W * 0.6, H * 0.82); x.lineTo(W, H); x.fill();
      x.fillStyle = lin(x, H * 0.78, H, [[0, '#3fb8a2'], [1, '#1d8a7c']]); x.beginPath(); x.moveTo(W * 0.38, H * 0.82); x.lineTo(W * 0.6, H * 0.82); x.lineTo(W * 0.75, H); x.lineTo(W * 0.2, H); x.fill();
      for (let i = 0; i < 7; i++) { x.fillStyle = '#e8e4d8'; x.beginPath(); x.ellipse(W * (0.3 + R() * 0.4), H * (0.86 + R() * 0.12), rr(6, 16), rr(3, 6), 0, 0, TAU); x.fill(); }
      // cèdres : le pied toujours sous la crête de la paroi
      const cedar = (px, py, h, c) => { x.fillStyle = '#2a2a1e'; x.fillRect(px - h * 0.025, py - h * 0.12, h * 0.05, h * 0.14); for (let k = 0; k < 4; k++) { const ty = py - h * 0.1 - k * h * 0.22, tw = h * (0.2 - k * 0.04); x.fillStyle = c; x.beginPath(); x.moveTo(px, ty - h * 0.36); x.lineTo(px + tw, ty); x.lineTo(px - tw, ty); x.fill(); x.fillStyle = 'rgba(120,170,140,.25)'; x.beginPath(); x.moveTo(px, ty - h * 0.36); x.lineTo(px + tw, ty); x.lineTo(px + tw * 0.35, ty); x.fill(); } };
      const trees = [];
      for (let i = 0; i < 90; i++) { const sd = i % 2, u = rr(0.03, 0.95), px = sd ? W - u * W * 0.4 : u * W * 0.38, top = sd ? H * 0.5 + u * H * 0.32 : H * 0.52 + u * H * 0.3; trees.push([px, top + rr(6, 26 + (1 - u) * 120)]); }
      trees.sort((a, b) => a[1] - b[1]).forEach(([px, py]) => { const d = (py - H * 0.5) / (H * 0.5); cedar(px, py, rr(26, 44) * (0.8 + d * 0.6), d < 0.3 ? '#2c5a46' : '#1d4433'); });
      // pont de lianes : chaînette, planches, garde-corps
      const x0 = W * 0.06, x1 = W * 0.94, y0 = H * 0.6, sag = 46, cat = u => y0 + sag * 4 * u * (1 - u);
      x.strokeStyle = '#6b5434'; x.lineWidth = 3;
      [0, 1].forEach(k => { x.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; x.lineTo(x0 + (x1 - x0) * u, cat(u) - 34 + k * 14 + (k ? 0 : -6 * 4 * u * (1 - u))); } x.stroke(); });
      for (let i = 0; i <= 44; i++) { const u = i / 44, px = x0 + (x1 - x0) * u; x.strokeStyle = '#7a6040'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, cat(u)); x.lineTo(px + 2, cat(u) - 40); x.stroke(); x.strokeStyle = '#5a4428'; x.lineWidth = 4; x.beginPath(); x.moveTo(px - 1.5, cat(u)); x.lineTo(px + 1.5, cat(u) + 1); x.stroke(); }
      x.strokeStyle = '#4e3a22'; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40; x.lineTo(x0 + (x1 - x0) * u, cat(u) + 2); } x.stroke();
      x.strokeStyle = 'rgba(90,110,60,.8)'; x.lineWidth = 1; for (let i = 0; i < 18; i++) { const u = R(), px = x0 + (x1 - x0) * u, py = cat(u); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 3, py + 10, px + rr(-2, 4), py + rr(10, 24)); x.stroke(); }
      // pèlerin en blanc au chapeau conique
      { const u = 0.42, px = x0 + (x1 - x0) * u, py = cat(u); x.fillStyle = '#fbfaf4'; x.beginPath(); x.moveTo(px - 5, py); x.lineTo(px - 3, py - 18); x.lineTo(px + 3, py - 18); x.lineTo(px + 5, py); x.fill(); x.fillStyle = '#d9c48c'; x.beginPath(); x.moveTo(px - 9, py - 19); x.lineTo(px, py - 27); x.lineTo(px + 9, py - 19); x.fill(); x.strokeStyle = '#6b5434'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px + 7, py - 2); x.lineTo(px + 9, py - 22); x.stroke(); }
      // branche d'érable en haut à droite
      x.strokeStyle = '#3a2a22'; x.lineWidth = 3; x.beginPath(); x.moveTo(W + 5, 8); x.quadraticCurveTo(W - 70, 30, W - 150, 20); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.moveTo(W - 60, 26); x.quadraticCurveTo(W - 90, 60, W - 110, 90); x.stroke();
      for (let i = 0; i < 110; i++) { const a = R(), px = W + 5 - a * 160 + rr(-14, 14), py = 20 + Math.sin(a * 3) * 10 + rr(-12, 40) * (a < 0.6 ? 1 : 0.7); x.save(); x.translate(px, py); x.rotate(R() * 6); x.globalAlpha = 0.7 + R() * 0.3; const L = rr(6, 10) / 10; x.scale(L, L); x.drawImage(maple(MAPLES[R() * 4 | 0]), -12, -12, 24, 24); x.restore(); }
    });
    // rides de la rivière qui descendent
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) { const f = ((i / 14) + t * 0.05) % 1, y = H * 0.83 + f * H * 0.17, px = W * 0.48 + (rnd(i) - 0.5) * 60 * (1 + f), s = 1 + f; g.globalAlpha = Math.sin(f * Math.PI); g.beginPath(); g.moveTo(px - 10 * s, y); g.quadraticCurveTo(px, y - 3, px + 12 * s, y); g.stroke(); }
    // bancs de brume qui traversent la vallée
    for (let i = 0; i < 6; i++) { const y = H * (0.3 + i * 0.09), sp = 6 + rnd(i) * 6, px = ((rnd(i + 3) * (W + 400) + t * sp) % (W + 400)) - 200; g.globalAlpha = 1; g.fillStyle = lin(g, y - 20, y + 20, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]); g.beginPath(); g.ellipse(px, y, 180, 18, 0, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  },
};

/* ---------- Sakurajima : le volcan en éruption, la nuit, au-dessus de la baie de Kagoshima ---------- */
const SK = () => ({ bay: H * 0.56, vx: W * 0.52 });
let bolt = null, nextBolt = 0;
export const sakurajima = {
  // projections de lave : partent du cratère et retombent sur les flancs
  max: 26,
  spawn: (p, first) => { const { bay, vx } = SK(), a = -Math.PI / 2 + rr(-0.8, 0.8), v = rr(70, 190); return Object.assign(p, { x: vx + rr(-6, 6), y: bay - 134, vx: Math.cos(a) * v * 0.5, vy: Math.sin(a) * v, t: first ? rr(0, 2) : 0, life: rr(1.4, 2.6), c: Math.random() < 0.5 ? '255,210,110' : '255,120,50' }); },
  update: (p, dt) => { p.t += dt; p.vy += 140 * dt; p.x += (p.vx + gust * 30) * dt; p.y += p.vy * dt; return p.t < p.life; },
  draw: p => { const a = 1 - p.t / p.life; g.strokeStyle = `rgba(${p.c},${a})`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke(); },
  back(t) {
    const { bay, vx } = SK();
    fond('sk', x => {
      x.fillStyle = lin(x, 0, bay, [[0, '#06040e'], [0.5, '#1e0c20'], [0.85, '#4a1424'], [1, '#6a2026']]); x.fillRect(0, 0, W, bay);
      for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${rr(0.1, 0.6)})`; x.beginPath(); x.arc(rr(0, W), rr(0, H * 0.2), rr(0.3, 1), 0, TAU); x.fill(); }
      // panache de cendre, éclairé par-dessous
      for (let i = 0; i < 90; i++) { const u = R(), y = bay - 120 - u * 420, px = vx + Math.sin(u * 4) * 40 * u + rr(-1, 1) * (30 + u * 110), r = 24 + u * 60 * R() + 12, lit = Math.max(0, 1 - u * 1.8);
        const q = x.createRadialGradient(px - r * 0.2, y - r * 0.3, r * 0.1, px, y, r); q.addColorStop(0, `rgba(${90 + lit * 140 | 0},${70 + lit * 50 | 0},${80 - lit * 30 | 0},.5)`); q.addColorStop(1, `rgba(${40 + lit * 80 | 0},${26 + lit * 20 | 0},36,0)`); x.fillStyle = q; x.beginPath(); x.arc(px, y, r, 0, TAU); x.fill(); }
      // le massif à deux sommets et ses coulées
      x.fillStyle = lin(x, bay - 140, bay, [[0, '#2a1218'], [1, '#120a10']]); x.beginPath(); x.moveTo(-10, bay); x.quadraticCurveTo(W * 0.2, bay - 40, vx - 46, bay - 120); x.lineTo(vx - 20, bay - 132); x.lineTo(vx + 8, bay - 126); x.lineTo(vx + 30, bay - 138); x.quadraticCurveTo(W * 0.8, bay - 50, W + 10, bay - 10); x.lineTo(W + 10, bay); x.fill();
      x.save(); x.globalCompositeOperation = 'lighter';
      [[vx - 18, 1], [vx + 22, -1], [vx + 4, 0.2]].forEach(([px, d]) => { x.strokeStyle = 'rgba(255,90,30,.85)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(px, bay - 128); let X = px, Y = bay - 128; for (let i = 0; i < 9; i++) { X += d * rr(2, 9) + rr(-3, 3); Y += rr(6, 12); x.lineTo(X, Y); } x.stroke(); });
      x.restore();
      // baie
      x.fillStyle = lin(x, bay, H, [[0, '#2a1016'], [0.4, '#120a14'], [1, '#06040a']]); x.fillRect(0, bay, W, H - bay);
      // ferry illuminé
      { const px = W * 0.24, py = bay + 70; x.fillStyle = '#0c0810'; x.beginPath(); x.moveTo(px - 40, py); x.lineTo(px + 44, py); x.lineTo(px + 36, py + 9); x.lineTo(px - 34, py + 9); x.fill(); x.fillRect(px - 24, py - 10, 46, 10); x.fillRect(px - 8, py - 18, 20, 8); x.fillStyle = '#ffd88a'; for (let k = 0; k < 9; k++) x.fillRect(px - 20 + k * 5, py - 7, 2.5, 2.5); glow(x, px, py - 4, 40, '255,200,120', 0.3); x.fillStyle = 'rgba(255,200,120,.35)'; for (let k = 0; k < 10; k++) x.fillRect(px - 20 + k * 5, py + 12 + k % 3 * 4, 2, 14); }
      // quai de Kagoshima : lumières de la ville, palmiers bordés de lueur
      x.fillStyle = '#050308'; x.beginPath(); x.moveTo(0, H); x.lineTo(0, H * 0.86); for (let i = 0; i <= 20; i++) x.lineTo(i * W / 20, H * 0.86 - (i % 3 ? 8 : 20) - (i % 5 ? 0 : 14)); x.lineTo(W, H); x.fill();
      for (let i = 0; i < 70; i++) { x.fillStyle = ['#ffd27a', '#ffffff', '#ffb066'][i % 3]; x.globalAlpha = rr(0.4, 1); x.fillRect(rr(0, W), H * 0.86 - rr(-4, 24) + 10, 1.6, 1.6); } x.globalAlpha = 1;
      const palm = (px, py, h) => { x.strokeStyle = '#030206'; x.lineWidth = 3; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 6, py - h * 0.5, px + 3, py - h); x.stroke(); x.fillStyle = '#030206'; for (let k = 0; k < 7; k++) { x.save(); x.translate(px + 3, py - h); x.rotate(-Math.PI / 2 + (k - 3) * 0.5); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(18, -6, 34, 8); x.quadraticCurveTo(18, 0, 0, 0); x.fill(); x.restore(); } };
      x.save(); x.shadowColor = 'rgba(255,110,50,.55)'; x.shadowBlur = 6; palm(W * 0.82, H, 150); palm(W * 0.93, H, 120); palm(W * 0.06, H, 110); x.restore();
    });
    // le cratère pulse
    const k = 0.75 + 0.25 * Math.sin(t * 2.2) * Math.sin(t * 0.7 + 1);
    g.save(); g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.55 * k; g.drawImage(halo('255,110,40'), vx - 150, bay - 280, 300, 300);
    g.globalAlpha = 0.7 * k; g.drawImage(halo('255,220,140'), vx - 45, bay - 175, 90, 90);
    // reflets de la lave sur la baie
    for (let i = 0; i < 50; i++) { const y = bay + 2 + rnd(i) * 200, w = 8 + rnd(i + 3) * 32; g.globalAlpha = (0.15 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.8 + i))) * (1 - (y - bay) / 220) * k; g.fillStyle = '#ff8a3a'; g.fillRect(vx + (rnd(i + 6) - 0.5) * 100 + Math.sin(t * 0.7 + i) * 4 - w / 2, y, w, 1.4); }
    // éclairs volcaniques, de temps en temps, dans le panache
    if (!nextBolt) nextBolt = t + rr(2, 5);
    if (t > nextBolt && !bolt) { const pts = []; let px = vx + rr(-30, 20), py = bay - rr(160, 220); pts.push([px, py]); for (let i = 0; i < 12; i++) { px += rr(-14, 14); py -= rr(6, 18); pts.push([px, py]); } bolt = { pts, t }; nextBolt = t + rr(4, 9); }
    if (bolt) {
      const e = t - bolt.t, on = e < 0.35 && (e < 0.08 || (e > 0.14 && e < 0.22) || e > 0.28);
      if (on) { g.globalAlpha = 0.35; g.drawImage(halo('200,170,255'), bolt.pts[6][0] - 160, bolt.pts[6][1] - 160, 320, 320); g.globalAlpha = 0.9; g.strokeStyle = '#f4ecff'; g.lineWidth = 1.5; g.beginPath(); bolt.pts.forEach(q => g.lineTo(...q)); g.stroke(); }
      if (e > 0.4) bolt = null;
    }
    g.restore(); g.globalAlpha = 1;
    // cendre fine qui tombe
    g.fillStyle = 'rgba(200,160,150,.35)';
    for (let i = 0; i < 40; i++) g.fillRect((rnd(i) * W + Math.sin(t * 0.3 + i) * 10 + gust * 40) % W, (rnd(i + 1) * H + t * (8 + rnd(i + 2) * 10)) % H, 1.6, 1.6);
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

/* Shuin : le Japon fait de 47 sceaux vermillon sur washi ; ils se tamponnent un par un, puis le sceau « 完 » */
const SHU = ['#c8371d', '#d0402a', '#bf3020', '#c93a24'];
const KANJI = { 1: '北', 2: '青', 3: '岩', 5: '秋', 7: '福', 15: '新', 20: '長', 16: '富', 21: '岐', 22: '静', 28: '兵', 32: '島', 34: '広', 36: '徳', 39: '高', 43: '熊', 46: '鹿', 13: '東' };
const kan = () => sprite('shK', 80, 80, x => {
  x.translate(40, 40); x.rotate(-0.06); x.fillStyle = '#c8371d'; x.fillRect(-35, -35, 70, 70); x.strokeStyle = '#f5efe2'; x.lineWidth = 3; x.strokeRect(-30, -30, 60, 60);
  x.fillStyle = '#f5efe2'; x.font = '700 46px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('完', 0, 2);
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 70; k++) { x.fillStyle = `rgba(245,239,226,${0.3 + r() * 0.5})`; x.beginPath(); x.arc(-35 + r() * 70, -35 + r() * 70, 0.4 + r() * 1.2, 0, TAU); x.fill(); }
});
export const shuin = {
  // feuilles d'or qui tombent en tournoyant
  max: 10,
  spawn: (p, first) => Object.assign(p, { x: rr(0, W), y: first ? rr(0, H) : -10, w: rr(3, 10), vy: rr(10, 22), rot: rr(0, 6.3), vr: rr(-1.5, 1.5), flip: rr(0, 6.3), vf: rr(1, 2.5), a: rr(0.4, 0.75) }),
  update: (p, dt, t) => { p.y += p.vy * dt; p.x += (Math.sin(t * 0.7 + p.rot) * 8 + gust * 70) * dt; p.rot += p.vr * dt; p.flip += p.vf * dt; return p.y < H + 12; },
  draw: p => { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(Math.cos(p.flip), 1); g.globalAlpha = p.a; g.fillStyle = '#d6aa50'; g.fillRect(-p.w / 2, -p.w / 3, p.w, p.w * 0.66); g.restore(); },
  back(t) {
    const m = JP(), P = jpPaths();
    fond('sh', x => {
      x.fillStyle = '#f5efe2'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < W * H / 120; i++) { x.fillStyle = `rgba(140,110,70,${rr(0.02, 0.07)})`; x.fillRect(rr(0, W), rr(0, H), rr(1, 3), rr(0.5, 1.5)); }
      for (let i = 0; i < 220; i++) { x.strokeStyle = `rgba(150,120,80,${rr(0.04, 0.1)})`; x.lineWidth = 0.5; const px = rr(0, W), py = rr(0, H), a = rr(0, TAU), l = rr(6, 22); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 0.5) * l / 2, py + Math.sin(a + 0.5) * l / 2, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
      for (let i = 0; i < 22; i++) { x.save(); x.translate(rr(0, W), rr(0, H)); x.rotate(rr(0, TAU)); x.fillStyle = `rgba(214,170,80,${rr(0.35, 0.7)})`; const w = rr(3, 12); x.fillRect(-w / 2, -w / 3, w, w * 0.66); x.restore(); }
      // grand ensō à l'encre et 日本 au pinceau, très pâles
      x.strokeStyle = 'rgba(30,26,22,.09)'; x.lineWidth = 24; x.beginPath(); x.arc(W * 0.55, m.oy + 290 * m.k, Math.min(W * 0.46, 190), -1.2, 4.6); x.stroke();
      x.fillStyle = 'rgba(30,26,22,.07)'; x.font = '700 120px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif'; x.fillText('日', W * 0.04, H * 0.82); x.fillText('本', W * 0.36, H * 0.82);
      x.fillStyle = 'rgba(30,26,22,.75)'; x.font = '20px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif'; ['四', '十', '七'].forEach((c, i) => x.fillText(c, W - 40, m.oy + 330 * m.k + 40 + i * 26));
      onMap(x, m, () => { x.setLineDash([3 / m.k, 4 / m.k]); x.strokeStyle = 'rgba(30,26,22,.35)'; x.lineWidth = 1 / m.k; x.strokeRect(20, 155, 97, 79); });
    });
    // les sceaux, dessinés une fois : vermillon irrégulier, papier qui transparaît, quelques kanji
    const seals = cached('shS' + W + 'x' + H, x => {
      onMap(x, m, () => P.forEach((q, i) => {
        x.fillStyle = SHU[i % 4]; x.globalAlpha = 0.9; x.fill(q.p); x.globalAlpha = 1;
        x.save(); x.clip(q.p); for (let k = 0; k < 60; k++) { x.fillStyle = `rgba(245,239,226,${rr(0.2, 0.6)})`; x.beginPath(); x.arc(q.c[0] + rr(-1, 1) * q.r, q.c[1] + rr(-1, 1) * q.r, rr(0.3, 1.4), 0, TAU); x.fill(); } x.restore();
        x.strokeStyle = '#f5efe2'; x.lineWidth = 1.4 / m.k; x.stroke(q.p);
      }));
      x.fillStyle = 'rgba(255,248,236,.92)'; x.textAlign = 'center'; x.textBaseline = 'middle';
      P.forEach(q => { const ch = KANJI[q.id]; if (!ch) return; const [px, py] = toScreen(m, q.c); x.font = `${q.id === '1' ? 26 : 10}px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif`; x.fillText(ch, px, py); });
    });
    // à l'ouverture du style, les sceaux se posent un par un du nord au sud, puis « 完 »
    if (this.st == null) this.st = t;
    const e = t - this.st, N = [...sud()].reverse(), step = 0.08, done = N.length * step + 0.3;
    if (e > done) g.drawImage(seals, 0, 0, W, H);
    else N.forEach((q, i) => {
      const u = Math.max(0, Math.min(1, (e - i * step) / 0.25)); if (!u) return;
      const [cx, cy] = toScreen(m, q.c), s = 1 + 0.35 * (1 - u) ** 2;
      g.save(); g.globalAlpha = u; g.translate(cx, cy); g.scale(s, s); g.translate(-cx, -cy);
      g.translate(m.ox, m.oy); g.scale(m.k, m.k); g.clip(q.p); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(seals, 0, 0); g.restore();
    });
    // le sceau final, avec un petit rebond
    const u = Math.max(0, Math.min(1, (e - done - 0.2) / 0.3));
    if (u) { const s = 1 + 0.5 * (1 - u) ** 2, w = 74 * s, x = W - 64, y = m.oy + 560 * m.k + 70; g.globalAlpha = u; g.drawImage(kan(), x - w / 2, y - w / 2, w, w); g.globalAlpha = 1; }
  },
};
