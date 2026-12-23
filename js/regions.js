/* Biei (Hokkaido), Juhyo (Tohoku), Tottori (Chugoku) et Kintsugi (les 47 préfectures). Les autres régions sont dans scenes.js et scenes2.js.
   Comme paliers.js : le décor fixe est dessiné une seule fois, seul ce qui bouge est repeint à chaque image. */
import { g, W, H, gust, cached, sprite } from './seasons.js';
import { PREF_PATHS } from './japan-map.js';
import { dice, disc, oval, poly, line, crag } from './scenes.js';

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

/* ---------- Biei : l'aube sur les collines enneigées de Hokkaido, au pied du Tokachi ---------- */
export { fond, lin, glow, ridge, spark, halo, twinkle, rr, rnd };   // outils repris par scenes.js
// hauteur d'une crête en un point : même courbe que ridge()
const crete = (y, amp, fq, ph) => px => { const u = (px + 5) / (W + 10); return y - amp * (Math.sin(u * fq + ph) * 0.55 + Math.sin(u * fq * 2.3 + ph * 1.7) * 0.3 + Math.sin(u * fq * 5.1 + ph * 0.3) * 0.15); };
const flou = (x, cx, cy, r, k, col, a, rot = 0) => { x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(1, k); glow(x, 0, 0, r, col, a); x.restore(); };
// colline : flancs roses côté soleil, creux bleus, sillons des champs sous la neige, grain de poudreuse
function colline(x, d, [y, amp, fq, ph], top, side, sillons = 0) {
  const h = crete(y, amp, fq, ph); x.save(); ridge(x, y, amp, fq, ph, lin(x, y - amp, y + 130, [[0, top], [1, side]])); x.clip();
  for (let i = 0; i < 9; i++) { const a = d() * W; flou(x, a, h(a) + d.r(26, 120), d.r(70, 150), 0.2, '142,160,222', 0.34, d.r(-0.22, 0.1)); }
  for (let i = 0; i < 6; i++) { const a = d() * W * 0.8; flou(x, a, h(a) + d.r(4, 60), d.r(60, 120), 0.16, '255,226,214', 0.6, d.r(-0.2, 0.05)); }
  for (let i = 0; i < sillons; i++) { const a = (i + 0.5) / sillons * W * 1.3 - W * 0.1, b = h(a); x.strokeStyle = 'rgba(126,146,212,.2)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a - 14 + (a - W * 0.6) * 0.3, b + 50, (a - W * 0.6) * 2.3 + W * 0.5, b + 150); x.stroke(); }
  for (let i = 0; i < 260; i++) { const a = d() * W, u = d(); x.fillStyle = d() < 0.6 ? 'rgba(255,255,255,.85)' : 'rgba(132,150,214,.32)'; x.fillRect(a, h(a) + 3 + u * u * 150, d.r(0.6, 1.4), d.r(0.6, 1.1)); }
  x.restore(); line(x, Array.from({ length: 61 }, (_, i) => { const a = i / 60 * (W + 10) - 5; return [a, h(a) + 0.4]; }), 'rgba(255,250,246,.9)', 1.3); return h;
}
// sapin chargé de neige : chaque branche ploie, sa neige est rose côté soleil, bleue dans l'ombre
const sapin = () => sprite('biSap', 190, 250, x => {
  const d = dice(77), cx = 95, by = 238; x.fillStyle = lin(x, 0, 0, [[0, '#7a5a5e'], [1, '#40344e']], cx - 5, cx + 5); x.fillRect(cx - 4.5, by - 26, 9, 28);
  const branche = (y, s, len, th) => {
    const X = u => cx + s * len * u, Y = u => y + len * 0.34 * u ** 1.6, n = 9; x.fillStyle = lin(x, y - th, y + len * 0.4 + th, [[0, s < 0 ? '#4c6590' : '#3a4d7c'], [1, s < 0 ? '#2c3f68' : '#222f58']]);
    x.beginPath(); x.moveTo(cx, y - th * 0.6); for (let i = 1; i <= n; i++) x.lineTo(X(i / n), Y(i / n)); for (let i = n; i >= 0; i--) { x.lineTo(X(i / n - 0.04), Y(i / n) + th * (1.05 - i / n * 0.6) * (i % 2 ? 1.15 : 0.55)); } x.fill();
    for (let i = 0; i < 8; i++) { const u = (i + 0.4) / 8, r = th * (0.62 - u * 0.3) * d.r(0.8, 1.2); oval(x, X(u), Y(u) + r * 0.2, len * 0.085 + 2, r, s < 0 ? '#dcd4ea' : '#a9b6e0', s * 0.3 * u); oval(x, X(u) - 1, Y(u) - r * 0.32, len * 0.075 + 1.6, r * 0.72, s < 0 ? '#fff4ef' : '#d9e1f7', s * 0.3 * u); }
  };
  for (let k = 0; k < 15; k++) { const u = k / 15, w = 80 * (1 - u) ** 0.86 + 5, y = by - 34 - u * 188, th = 13 * (1 - u * 0.62); for (const [f, o] of [[1, 0], [0.7, 5], [0.4, 9]]) for (const s of [1, -1]) branche(y + o * (1 - u) + d.r(-2, 2), s, w * f * d.r(0.88, 1.06), th * (0.8 + (1 - f) * 0.3)); }
  // branches tournées vers nous : elles cassent la symétrie
  for (let k = 0; k < 70; k++) { const u = k / 70, r = 9 * (1 - u) ** 0.8 * d.r(0.7, 1.15) + 2, a = cx + d.r(-1, 1) * 34 * (1 - u), y = by - 26 - u * 190; oval(x, a, y + r * 0.42, r * 0.96, r * 0.46, a < cx ? '#8f94c0' : '#7f8fc2'); oval(x, a, y + r * 0.22, r * 1.02, r * 0.5, a < cx ? '#d9d3ea' : '#b4c0e6'); oval(x, a - r * 0.1, y, r * 0.9, r * 0.4, a < cx + 3 ? '#fff5f0' : '#e3e9fa'); }
  oval(x, cx, 13, 3.4, 8, '#fff6f2');
});
// mélèze d'hiver : fines branches givrées
const meleze = k => sprite('biMel' + k, 46, 96, x => {
  const d = dice(90 + k), t = d.r(-1.5, 1.5); line(x, [[23, 94], [23 + t, 6]], '#6f6a92', 1.7);
  for (let i = 0; i < 46; i++) { const u = i / 46, y = 86 - u * 78, s = i % 2 ? 1 : -1, l = (15 * (1 - u) ** 0.8 + 2.5) * d.r(0.7, 1.15), b = y + l * d.r(-0.1, 0.32), a = 23 + t * u; line(x, [[a, y], [a + s * l * 0.5, y - 1], [a + s * l, b]], s < 0 ? '#9a92b8' : '#77779f', 0.9); line(x, [[a + s * l * 0.2, y - 1.3], [a + s * l * 0.95, b - 1]], s < 0 ? 'rgba(255,240,238,.95)' : 'rgba(214,222,246,.9)', 1.1); }
});
// la ferme : grange au toit rouge brisé, maison accolée, neige sur les toits
function ferme(x, cx, y, s) {
  const P = l => l.map(([a, b]) => [cx + a * s, y + b * s]); flou(x, cx + 34 * s, y + 6 * s, 74 * s, 0.13, '96,112,186', 0.75, 0.06);
  poly(x, P([[8, -21], [50, -21], [50, 2], [8, 2]]), '#e9d9d6'); poly(x, P([[4, -20], [14, -36], [48, -36], [54, -20]]), '#a92f42'); poly(x, P([[9, -27], [15, -38], [47, -38], [51.5, -27], [44, -24.5], [35, -27], [24, -24], [15, -26.5]]), '#f4f0fa'); poly(x, P([[36, -50], [41, -50], [41, -36], [36, -36]]), '#7c4a50'); poly(x, P([[35, -52], [42, -52], [42, -49], [35, -49]]), '#fff');
  poly(x, P([[-24, 2], [-24, -18], [-19, -32], [-6, -42], [7, -32], [12, -18], [12, 2]]), '#f6e8e2'); for (let i = -20; i < 12; i += 4) line(x, P([[i, 1], [i, -18]]), 'rgba(150,110,120,.22)', 0.6);
  line(x, P([[-27, -16], [-21, -33], [-6, -44.5], [9, -33], [15, -16]]), '#c23a4c', 4.4 * s); line(x, P([[-22.5, -34], [-6, -46.5], [10, -34.5]]), '#ffffff', 3.6 * s);
  poly(x, P([[-12, 2], [-12, -12], [0, -12], [0, 2]]), '#b03a48'); line(x, P([[-12, 1], [0, -12]]), '#f6e8e2', 0.9 * s); line(x, P([[0, 1], [-12, -12]]), '#f6e8e2', 0.9 * s);
  [[-6, -26], [20, -11], [32, -11], [43, -11]].forEach(([a, b]) => { glow(x, cx + a * s, y + b * s, 13 * s, '255,190,100', 0.75); x.fillStyle = '#ffdf96'; x.fillRect(cx + (a - 2.6) * s, y + (b - 3) * s, 5.2 * s, 6 * s); x.fillStyle = '#8a5a56'; x.fillRect(cx + (a - 0.35) * s, y + (b - 3) * s, 0.7 * s, 6 * s); });
  flou(x, cx + 10 * s, y + 3 * s, 46 * s, 0.1, '255,255,255', 1);
}
// renard roux qui trotte vers la droite ; m : allure (0 = arrêté, il écoute)
function renard(px, py, t, m) {
  const c = Math.sin(t * 9) * m, b = Math.abs(Math.sin(t * 9)) * 1.3 * m; g.save(); g.translate(px, py - b); g.scale(0.92, 0.92);
  g.lineCap = 'round'; g.lineWidth = 2.5; [[-8, c, '#8f4524'], [7, -c, '#8f4524'], [-6, -c, '#d9743a'], [9, c, '#d9743a']].forEach(([a, k, o]) => { g.strokeStyle = o; g.beginPath(); g.moveTo(a, -10); g.lineTo(a + k * 2.4, -5); g.stroke(); g.strokeStyle = '#33232c'; g.beginPath(); g.moveTo(a + k * 2.4, -5); g.lineTo(a + k * 5, b * 0.8); g.stroke(); });
  g.save(); g.translate(-11, -13); g.rotate(-0.12 + Math.sin(t * 3) * 0.1); g.fillStyle = '#d06a32'; g.beginPath(); g.moveTo(2, -2); g.bezierCurveTo(-8, -9, -20, -7, -25, 1); g.bezierCurveTo(-18, 6, -7, 6, 2, 3); g.fill(); g.fillStyle = '#fff6ee'; g.beginPath(); g.moveTo(-25, 1); g.quadraticCurveTo(-22, -5, -17, -5.4); g.quadraticCurveTo(-19, 0, -16, 4.2); g.quadraticCurveTo(-21, 4, -25, 1); g.fill(); g.restore();
  g.fillStyle = '#e07c3e'; g.beginPath(); g.moveTo(-13, -14); g.bezierCurveTo(-8, -19, 4, -18, 10, -18.5); g.bezierCurveTo(14, -16, 13, -9, 9, -8); g.bezierCurveTo(2, -7.5, -6, -7, -11, -8); g.bezierCurveTo(-14, -10, -14, -12, -13, -14); g.fill(); g.fillStyle = '#fff4ea'; g.beginPath(); g.moveTo(12, -15); g.quadraticCurveTo(14, -8, 7, -7.6); g.quadraticCurveTo(9, -12, 12, -15); g.fill();
  g.translate(13, -19); g.rotate(m > 0.5 ? 0 : -0.22); g.fillStyle = '#e07c3e'; g.beginPath(); g.moveTo(-5, 3); g.quadraticCurveTo(-5, -5, 1, -5); g.quadraticCurveTo(6, -4, 12, 1.4); g.quadraticCurveTo(6, 5, 0, 5); g.fill(); g.fillStyle = '#fff4ea'; g.beginPath(); g.moveTo(1, 5); g.quadraticCurveTo(4, 1.4, 12, 1.4); g.quadraticCurveTo(7, 5, 1, 5); g.fill();
  [[-3.4, 0], [1, 1]].forEach(([a, k]) => { g.fillStyle = k ? '#e07c3e' : '#a9532a'; g.beginPath(); g.moveTo(a - 1.8, -3.4); g.lineTo(a - 0.6, -11); g.lineTo(a + 3, -4.4); g.fill(); g.fillStyle = '#33232c'; g.beginPath(); g.moveTo(a - 1.1, -7.6); g.lineTo(a - 0.6, -11); g.lineTo(a + 1, -7.8); g.fill(); });
  g.fillStyle = '#2a1c26'; g.beginPath(); g.arc(12, 1.2, 1.3, 0, TAU); g.arc(4.6, -1, 0.95, 0, TAU); g.fill(); g.restore();
}
const BI = () => ({ h1: [H * 0.585, 22, 3, 0.4], h2: [H * 0.655, 28, 2.4, 2.2], h3: [H * 0.755, 34, 2, 4.2], h4: [H * 0.9, 30, 1.6, 1] });
export const biei = {
  max: 54, ...snow(24, -6, 1, 3),
  back(t) {
    const C = BI(), sx = W * 0.27, sy = H * 0.455, cx = W * 0.765, cy = H * 0.475 - 45;
    fond('biA', x => {
      const d = dice(31);
      x.fillStyle = lin(x, 0, H * 0.56, [[0, '#93a9de'], [0.34, '#bcb9e6'], [0.62, '#eec6da'], [0.84, '#ffd9cb'], [1, '#ffecd2']]); x.fillRect(0, 0, W, H);
      // longs nuages d'altitude, éclairés par en dessous
      for (let i = 0; i < 17; i++) { const a = d() * W, b = H * d.r(0.13, 0.4), r = d.r(60, 150), k = d.r(0.035, 0.07); flou(x, a, b - 2, r, k, '150,146,206', 0.42, -0.05); flou(x, a + 6, b + 2.4, r * 0.92, k * 0.7, '255,222,206', 0.9, -0.05); }
      glow(x, sx, sy, 300, '255,214,170', 0.62); glow(x, sx, sy, 84, '255,244,214', 1); disc(x, sx, sy - 4, 15, '#fffbea');
      // chaîne du Tokachi : roche bleue, neige rose côté soleil, couloirs dans l'ombre
      const chaine = (y, amp, seed, roche, bas, neige, ombre, n) => { const p = crag(x, y, amp, seed, lin(x, y - amp * 0.8, y + 46, [[0, roche], [1, bas]]), 0.5, H * 0.62); p.forEach(([a, b], i) => { if (!i) return; const [a0, b0] = p[i - 1], lit = b < b0; for (let j = 0; j < n; j++) { const u = d(), l = d.r(10, 46), q = lit ? -1 : 1, s = a0 + (a - a0) * u, v = b0 + (b - b0) * u; line(x, [[s, v], [s + q * l * 0.26, v + l * 0.5], [s + q * l * 0.36, v + l]], `rgba(${lit ? neige : ombre},${d.r(0.25, 0.85)})`, d.r(0.8, 2.8)); } }); line(x, p, 'rgba(255,246,240,.9)', 1); };
      chaine(H * 0.475, 128, 21, '#cfc3e2', '#d9cde6', '255,232,226', '166,166,214', 3); flou(x, W * 0.5, H * 0.53, W * 0.8, 0.11, '255,232,226', 0.9);
      chaine(H * 0.52, 74, 5, '#a9a8d4', '#d3cbe6', '255,240,234', '134,140,200', 3);
      x.fillStyle = lin(x, H * 0.5, H * 0.61, [[0, 'rgba(255,238,234,0)'], [1, 'rgba(255,242,240,.96)']]); x.fillRect(0, H * 0.5, W, H * 0.12);
    });
    // le Tokachi fume : le panache se couche dans le vent
    const pan = sprite('biPan', 64, 64, x => { glow(x, 32, 34, 30, '178,168,212', 0.5); glow(x, 28, 26, 24, '255,240,236', 0.8); });
    for (let i = 0; i < 16; i++) { const u = (i / 16 + t * 0.018) % 1, r = 8 + u * 40; g.globalAlpha = 0.62 * Math.min(1, u * 7) * (1 - u) ** 0.9; g.drawImage(pan, cx + u * u * 92 + Math.sin(i * 2.4 + t * 0.2) * 5 * u - r, cy - u ** 0.75 * 74 - r, r * 2, r * 2); } g.globalAlpha = 1;
    // colonne de lumière : le soleil dans la poudre de diamant
    const col = sprite('biCol', 60, 400, x => { x.save(); x.translate(30, 200); x.scale(0.13, 1); glow(x, 0, 0, 200, '255,238,206', 0.95); x.restore(); }), k = 0.55 + 0.16 * Math.sin(t * 0.45);
    g.globalAlpha = k; g.drawImage(col, sx - 34, sy - 300, 68, 400); g.globalAlpha = 0.35 + 0.1 * Math.sin(t * 0.6); g.drawImage(halo('255,236,200'), sx - 120, sy - 120, 240, 240); g.globalAlpha = 1;
    fond('biB', x => {
      const d = dice(32), h1 = colline(x, d, C.h1, '#fff3ef', '#d5d9f0');
      // rangée de mélèzes et leurs ombres couchées
      for (let i = 0; i < 25; i++) { const a = W * 0.4 + i * W * 0.0255 + d.r(-2, 2), b = h1(a) + 2, s = d.r(0.36, 0.56); x.strokeStyle = 'rgba(112,128,200,.26)'; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b); x.lineTo(a + 30 * s, b + 24 * s); x.stroke(); x.drawImage(meleze(i % 5), a - 23 * s, b - 94 * s, 46 * s, 96 * s); }
      const h2 = colline(x, d, C.h2, '#fff6f2', '#ccd4ef', 15), fx = W * 0.7; ferme(x, fx, h2(fx) + 9, 0.92);
      for (let i = 0; i < 4; i++) { const a = W * [0.865, 0.905, 0.945, 0.98][i], s = [0.62, 0.8, 0.7, 0.55][i]; x.drawImage(meleze(i), a - 23 * s, h2(a) + 6 - 94 * s, 46 * s, 96 * s); }
      const h3 = colline(x, d, C.h3, '#fff9f6', '#c2cdee', 0), px = W * 0.25, py = h3(px) + 12;
      // le sapin solitaire et sa longue ombre bleue
      x.save(); x.translate(px, py); x.transform(1, 0, -1.35, -0.34, 0, 0); x.globalAlpha = 0.3; const o = sprite('biOmb', 190, 250, q => { q.drawImage(sapin(), 0, 0, 190, 250); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#6478c4'; q.fillRect(0, 0, 190, 250); }); x.drawImage(o, -57, -143, 114, 150); x.restore();
      x.drawImage(sapin(), px - 57, py - 143, 114, 150); flou(x, px, py + 3, 34, 0.16, '255,255,255', 1);
      // clôture qui descend vers nous, coiffée de neige
      let q0 = null; for (let i = 0; i < 9; i++) { const u = i / 8, a = W * (0.6 + u * 0.44), s = 0.6 + u * 0.75, b = h3(a) + 16 + u * u * 46, y = b - 23 * s; if (q0) [0.3, 0.62].forEach(v => line(x, [[q0[0], q0[1] + (q0[2] - q0[1]) * v], [a, y + (b - y) * v]], '#8d7886', 1.5 * s)); q0 = [a, y, b]; }
      for (let i = 0; i < 9; i++) { const u = i / 8, a = W * (0.6 + u * 0.44), s = 0.6 + u * 0.75, b = h3(a) + 16 + u * u * 46; line(x, [[a + 1, b], [a + 19 * s, b + 7 * s]], 'rgba(104,122,196,.3)', 2.6 * s); x.fillStyle = lin(x, 0, 0, [[0, '#b0929a'], [1, '#665468']], a - 2 * s, a + 2 * s); x.fillRect(a - 2 * s, b - 24 * s, 4 * s, 25 * s); oval(x, a, b - 24.5 * s, 4.4 * s, 3 * s, '#fff'); oval(x, a, b + 1, 6 * s, 1.8 * s, '#f6f4fc'); }
      const h4 = colline(x, d, C.h4, '#ffffff', '#b4c1ea', 0);
      // congères du premier plan et brins d'herbe givrés
      flou(x, W * 0.72, H * 0.99, 190, 0.2, '255,255,255', 0.9, -0.08); for (let i = 0; i < 26; i++) { const a = W * (i < 13 ? d.r(0.02, 0.17) : d.r(0.8, 0.99)), b = h4(a) + d.r(26, 74), l = d.r(12, 30), s = d.r(-7, 9); line(x, [[a, b], [a + s * 0.4, b - l * 0.6], [a + s, b - l]], '#a08a98', 1); for (let j = 0; j < 4; j++) disc(x, a + s * (0.5 + j * 0.16), b - l * (0.62 + j * 0.13), d.r(0.7, 1.25), 'rgba(255,255,255,.95)'); }
    });
    // fumée de la cheminée
    const fx = W * 0.7 + 35, fy = crete(...C.h2)(W * 0.7) - 40, f = sprite('biFum', 32, 32, x => glow(x, 16, 16, 16, '255,250,250', 0.9)); for (let i = 0; i < 8; i++) { const u = (i / 8 + t * 0.07) % 1, r = 2.5 + u * 11; g.globalAlpha = 0.75 * Math.min(1, u * 8) * (1 - u); g.drawImage(f, fx + u * 24 + Math.sin(t * 0.9 + i) * 3 * u + gust * 26 * u - r, fy - u * 42 - r, r * 2, r * 2); } g.globalAlpha = 1;
    // le renard traverse, s'arrête pour écouter, repart ; ses traces s'effacent peu à peu
    const T = (t + 12) % 40, pas = v => v < 7 ? v * 30 : v < 10 ? 210 : 210 + (v - 10) * 30, y4 = crete(...C.h4), pose = a => y4(a) + 17, X = pas(T) - 40, m = T < 7 || T > 10 ? 1 : 0;
    g.fillStyle = '#8c9cd8'; for (let i = 0; i < 40; i++) { const a = i * 11.5 - 34; if (a > X - 6 || a > W + 8) break; g.globalAlpha = 0.6 * Math.max(0, 1 - Math.max(0, T - 17) / 20); g.beginPath(); g.ellipse(a, pose(a) + (i % 2 ? 1.6 : -0.6), 2.4, 1.1, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
    if (X < W + 40) { g.fillStyle = 'rgba(96,114,190,.3)'; g.beginPath(); g.ellipse(X + 9, pose(X) + 2, 19, 2.6, 0.05, 0, TAU); g.fill(); renard(X, pose(X), t, m); }
    // brume qui glisse au creux des collines
    const br = sprite('biBr', 200, 60, x => { x.save(); x.translate(100, 30); x.scale(1, 0.28); glow(x, 0, 0, 100, '255,244,244', 0.9); x.restore(); }); for (let i = 0; i < 4; i++) { g.globalAlpha = 0.5; g.drawImage(br, (rnd(i + 3) * W * 2 + t * (3 + i)) % (W + 420) - 320, H * (0.555 + i * 0.026), 320, 62); } g.globalAlpha = 1;
    // poudre de diamant : dorée dans la lumière, blanche ailleurs
    twinkle(26, 0, H * 0.2, H * 0.6, '255,232,196', 6, t); twinkle(38, 100, 0, H * 0.95, '255,255,255', 5, t);
  },
};

/* ---------- Juhyo : la mer de monstres de givre du mont Zao, une nuit d'illuminations ---------- */
const melange = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
// boule de givre, éclairée d'en haut à droite par la lune ; q : 0 dans l'ombre, 5 en pleine lumière
const givre = q => sprite('juB' + q, 48, 48, x => {
  const k = q / 5, L = melange([150, 168, 222], [255, 255, 255], k), M = melange([98, 116, 184], [222, 231, 252], k), O = melange([74, 90, 158], [186, 201, 240], k), r = x.createRadialGradient(30, 15, 1, 24, 24, 23);
  r.addColorStop(0, `rgb(${L})`); r.addColorStop(0.5, `rgb(${M})`); r.addColorStop(0.78, `rgba(${O},.85)`); r.addColorStop(1, `rgba(${O},0)`); x.fillStyle = r; x.beginPath(); x.arc(24, 24, 23, 0, TAU); x.fill();
});
// un sapin avalé par la neige : colonne penchée, bras chargés, plumes de givre au vent
const MO = 260;
const monstre = k => sprite('juM' + k, 220, MO, x => {
  const d = dice(610 + k * 17), base = MO - 8, h = MO * 0.93, pen = d.r(-0.09, 0.07) * h, w0 = h * d.r(0.23, 0.29), p = [d.r(0, 6), d.r(0, 6), d.r(0, 6)];
  const bras = Array.from({ length: 7 }, (_, i) => [0.14 + i * 0.105 + d.r(-0.03, 0.03), i % 2 ? 1 : -1, d.r(0.16, 0.46)]);
  const axe = u => 110 + pen * u * u + Math.sin(u * 3.4 + p[0]) * h * 0.022, larg = (u, s) => { let f = (1 - u) ** 0.62 * (0.94 + 0.09 * Math.sin(u * 13 + p[1] + s)); for (const [a, m, e] of bras) if (m === s) f += e * Math.exp(-(((u - a) / 0.05) ** 2)) * (1 - u * 0.7); return w0 * f; };
  oval(x, 110 - w0 * 0.1, base, w0 * 1.35, 9, 'rgba(70,86,152,.55)');
  // de bas en haut : chaque paquet de neige repose sur celui d'en dessous
  for (let i = 0; i < 360; i++) {
    const u = i / 360 * 0.985, s = d() < 0.5 ? -1 : 1, v = d() ** 0.72, a = axe(u) + s * v * larg(u, s) * 0.9, r = h * (d() < 0.25 ? d.r(0.07, 0.1) : d.r(0.03, 0.06)) * (1 - u * 0.45) * (1.12 - v * 0.3), q = Math.max(0, Math.min(5, Math.round(2.5 + s * v * 2.3 + d.r(-0.8, 0.8) + u * 0.6)));
    x.drawImage(givre(q), a - r * 1.12, base - u * h - r * 0.86 + v * v * r * 0.7, r * 2.24, r * 1.5);
    // plaques de neige lisses qui coiffent les paquets
    if (i % 9 === 4) { x.globalAlpha = 0.5; oval(x, a + r * 0.25, base - u * h - r * 0.42 + v * v * r * 0.7, r * 1.15, r * 0.4, s * v > -0.2 ? '#f8fbff' : '#b9c8f0', s * v * 0.25); x.globalAlpha = 1; }
  }
  // creux d'ombre sous les bras
  for (const [a, m, e] of bras) { const X = axe(a) + m * larg(a, m) * 0.5, Y = base - a * h + h * 0.034; x.save(); x.translate(X, Y); x.scale(1, 0.24); glow(x, 0, 0, w0 * (0.42 + e * 0.5), '40,52,118', 0.5); x.restore(); }
  // « queues de crevette » : le givre pousse face au vent, à gauche
  for (let i = 0; i < 190; i++) { const u = d.r(0.03, 0.97), v = d.r(0.35, 1.04), a = axe(u) - v * larg(u, -1) * 0.94, b = base - u * h, l = d.r(3, 8) * (1.1 - u * 0.4); line(x, [[a + l, b + l * 0.25], [a - l * 0.6, b - l * 0.12]], `rgba(${d() < 0.5 ? '232,240,255' : '186,202,244'},${d.r(0.35, 0.85)})`, d.r(0.7, 1.6)); }
  // congère au pied
  oval(x, 106, base + 1, w0 * 1.5, 7, '#b9c9f0'); oval(x, 112, base - 1.6, w0 * 1.28, 5, '#e6eefd');
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = lin(x, 0, 0, [[0, 'rgba(34,46,112,.5)'], [0.45, 'rgba(34,46,112,.08)'], [0.7, 'rgba(255,255,255,0)'], [1, 'rgba(250,252,255,.35)']], 110 - w0 * 1.3, 110 + w0 * 1.3); x.fillRect(0, 0, 220, MO);
  x.fillStyle = lin(x, base - h * 0.2, base, [[0, 'rgba(60,76,150,0)'], [1, 'rgba(60,76,150,.35)']]); x.fillRect(0, 0, 220, MO);
});
// le même monstre, éclairé d'en bas par un projecteur de couleur
const teinte = (k, col) => sprite('juT' + k + col, 220, MO, x => {
  x.drawImage(monstre(k), 0, 0, 220, MO); x.globalCompositeOperation = 'source-in'; x.fillStyle = lin(x, 0, MO, [[0, `rgba(${col},.12)`], [0.5, `rgba(${col},.42)`], [1, `rgba(${col},.95)`]]); x.fillRect(0, 0, 220, MO);
  x.globalCompositeOperation = 'destination-in'; const q = x.createRadialGradient(96, MO - 20, 10, 96, MO - 20, MO); q.addColorStop(0, '#000'); q.addColorStop(0.5, 'rgba(0,0,0,.6)'); q.addColorStop(1, 'rgba(0,0,0,.1)'); x.fillStyle = q; x.fillRect(0, 0, 220, MO);
});
// télécabine de Zao, éclairée
const cabine = () => sprite('juC', 44, 52, x => {
  line(x, [[22, 0], [22, 14]], '#1a2444', 2); x.fillStyle = '#1a2444'; x.fillRect(17, 0, 10, 3); x.fillStyle = lin(x, 14, 46, [[0, '#d8483e'], [0.3, '#b8322e'], [1, '#6e1a26']]); x.beginPath(); x.roundRect(5, 14, 34, 31, 7); x.fill();
  x.fillStyle = lin(x, 19, 34, [[0, '#fff3c0'], [1, '#ffc060']]); for (const a of [8, 18.6, 29.2]) { x.beginPath(); x.roundRect(a, 19, 8.6, 14, 1.6); x.fill(); } x.fillStyle = '#3a2030'; for (const a of [12, 23, 33]) { x.beginPath(); x.arc(a, 28.4, 2, 0, TAU); x.fill(); x.fillRect(a - 2.4, 30, 4.8, 3); }
  x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.ellipse(22, 14.4, 15, 2.2, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(6, 36, 32, 1.6);
});
// [x, pied, hauteur, forme, couleurs du projecteur] : du plus loin au plus proche
const LUEURS = [['120,200,255', '196,120,255'], ['255,130,190', '120,170,255'], ['110,235,220', '150,130,255']];
const JU_AV = [[0.5, 0.775, 0.215, 1, 1], [0.15, 0.86, 0.32, 0, 0], [0.9, 0.9, 0.36, 2, 2]];
const pose = (x, sp, a, b, h) => { const k = h / MO; x.drawImage(sp, a - 110 * k, b - (MO - 8) * k, 220 * k, h); };
export const juhyo = {
  max: 80, ...snow(58, -34, 0.6, 2.2),
  back(t) {
    const cable = u => [-20 + u * (W + 40), H * (0.4 - 0.13 * u) + Math.sin(u * Math.PI) * H * 0.03];
    fond('ju', x => {
      const d = dice(66);
      x.fillStyle = lin(x, 0, H * 0.6, [[0, '#040819'], [0.45, '#0e1c42'], [0.8, '#26407a'], [1, '#4a66a4']]); x.fillRect(0, 0, W, H);
      // Voie lactée, puis les étoiles
      x.save(); x.translate(W * 0.28, H * 0.16); x.rotate(-0.95); for (let i = 0; i < 26; i++) { x.save(); x.translate(d.r(-H * 0.36, H * 0.36), d.r(-14, 14)); x.scale(1, 0.42); glow(x, 0, 0, d.r(30, 74), d.of(['150,170,240', '190,160,230', '130,190,240']), 0.13); x.restore(); } for (let i = 0; i < 520; i++) { x.fillStyle = `rgba(235,240,255,${d.r(0.08, 0.5)})`; const s = d.r(0.4, 1); x.fillRect(d.r(-H * 0.4, H * 0.4), (d() + d() + d() - 1.5) * 44, s, s); } x.restore();
      for (let i = 0; i < 120; i++) { const y = d() * H * 0.42; disc(x, d() * W, y, d.r(0.3, 1.15), `rgba(255,255,255,${d.r(0.2, 0.95) * (1 - y / (H * 0.5))})`); }
      const mx = W * 0.78, my = H * 0.15; glow(x, mx, my, 170, '205,222,255', 0.42); disc(x, mx, my, 21, '#f6f9ff'); for (const [a, b, r] of [[-7, -5, 11], [2, -9, 7], [-8, 6, 7], [7, 4, 9]]) glow(x, mx + a, my + b, r, '160,178,220', 0.55);
      // chaîne enneigée : versant droit au clair de lune
      for (const [y, a, s, c] of [[0.43, 92, 81, ['#7e96cc', '#5670ae']], [0.475, 60, 87, ['#93abdc', '#6c86c0']]]) { const P = crag(x, H * y, a, s, lin(x, H * y - a, H * y + 50, [[0, c[0]], [1, c[1]]]), 0.5, H * 0.62); for (let i = 1; i < P.length; i++) { const [p, q] = P[i - 1], [r, v] = P[i]; if (v > q) poly(x, [[p, q], [r, v], [r + (v - q) * 1.4 + 5, v + 9 + (v - q) * 2.6], [p + 2, q + 4]], 'rgba(226,236,255,.26)'); else poly(x, [[p, q], [r, v], [r - 4, v + 11], [p - 6, q + 7]], 'rgba(48,64,128,.16)'); } }
      // mer de nuages dans la vallée
      for (let i = 0; i < 16; i++) { x.save(); x.translate(d() * W, H * d.r(0.495, 0.53)); x.scale(1, 0.16); glow(x, 0, 0, d.r(60, 130), '216,228,255', 0.6); x.restore(); }
      const pente = (y, a, ph, c, e) => { ridge(x, H * y, a, 1.7, ph, lin(x, H * y - a, H * y + H * 0.17, [[0, c], [1, e]])); };
      // la forêt pétrifiée, rang après rang ; l'air bleuit les plus lointains
      const foule = (n, y0, y1, h0, h1, voile) => { Array.from({ length: n }, (_, i) => [(i + d()) / n * (W + 40) - 20, H * d.r(y0, y1)]).sort((a, b) => a[1] - b[1]).forEach(([a, b]) => pose(x, monstre(Math.floor(d() * 5)), a, b, d.r(h0, h1))); if (voile) { x.fillStyle = lin(x, H * y0 - h1, H * y1 + 8, [[0, 'rgba(112,138,196,0)'], [0.6, `rgba(112,138,196,${voile})`], [1, 'rgba(150,172,222,.1)']]); x.fillRect(0, H * y0 - h1, W, H * (y1 - y0) + h1 + 8); } };
      pente(0.545, 14, 0.4, '#a4b9e6', '#6f88c4'); foule(34, 0.55, 0.575, 14, 24, 0.5);
      pente(0.585, 14, 2, '#b2c5ee', '#7890ca'); foule(20, 0.6, 0.63, 30, 48, 0.32);
      pente(0.65, 16, 3.6, '#bccdf2', '#7f96d0'); foule(10, 0.67, 0.705, 62, 88, 0.14);
      pente(0.745, 18, 0.9, '#cbd9f7', '#8399d2');
      // ombres longues, à l'opposé de la lune, et neige sculptée par le vent
      for (const [a, b, h] of JU_AV) { x.save(); x.translate(W * a - H * h * 0.34, H * b + H * h * 0.03); x.rotate(-0.08); x.scale(1, 0.14); glow(x, 0, 0, H * h * 0.62, '52,68,140', 0.8); x.restore(); }
      for (let i = 0; i < 34; i++) { const y = H * d.r(0.77, 0.99), a = d() * W, l = d.r(24, 80), e = d.r(1, 3.4); x.strokeStyle = `rgba(${i % 3 ? '96,116,186' : '248,251,255'},${d.r(0.2, 0.5)})`; x.lineWidth = e; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, y); x.quadraticCurveTo(a + l * 0.5, y - d.r(3, 9), a + l, y + d.r(-2, 3)); x.stroke(); }
      // traces de raquettes qui montent entre les géants
      for (let i = 0; i < 22; i++) { const u = i / 22, a = W * (0.34 + 0.17 * Math.sin(u * 3.1)) + (i % 2 ? 5 : -5) * (1 - u * 0.7), b = H * (0.995 - u * 0.2), r = 5.4 * (1 - u * 0.72); oval(x, a, b, r, r * 0.42, 'rgba(84,102,172,.55)'); oval(x, a + 0.6, b + r * 0.3, r * 0.9, r * 0.2, 'rgba(244,248,255,.6)'); }
      line(x, Array.from({ length: 41 }, (_, i) => cable(i / 40)), 'rgba(18,26,58,.9)', 1.1);
    });
    // la télécabine passe sans se presser
    for (let i = 0; i < 2; i++) { const u = (t / 52 + i * 0.5) % 1, [a, b] = cable(u), k = 0.46 + u * 0.24; g.globalAlpha = 0.5; g.drawImage(halo('255,206,120'), a - 40 * k, b - 6 * k, 80 * k, 80 * k); g.globalAlpha = 1; g.save(); g.translate(a, b); g.rotate(Math.sin(t * 0.9 + i) * 0.035 + gust * 0.1); g.drawImage(cabine(), -22 * k, 0, 44 * k, 52 * k); g.restore(); }
    // géants du premier plan : la lumière des projecteurs glisse d'une couleur à l'autre
    JU_AV.forEach(([a, b, h, k, c], i) => {
      const m = 0.5 + 0.5 * Math.sin(t * 0.32 + i * 2.1), [c0, c1] = LUEURS[c], px = W * a, py = H * b, ht = H * h; pose(g, monstre(k), px, py, ht);
      g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.62 * m; pose(g, teinte(k, c0), px, py, ht); g.globalAlpha = 0.62 * (1 - m); pose(g, teinte(k, c1), px, py, ht); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.16 * m; pose(g, teinte(k, c0), px, py, ht); g.globalAlpha = 0.16 * (1 - m); pose(g, teinte(k, c1), px, py, ht);
      g.translate(px, py); g.scale(1, 0.22); for (const [col, q] of [[c0, m], [c1, 1 - m]]) { g.globalAlpha = 0.42 * q; g.drawImage(halo(col), -ht * 0.55, -ht * 0.5, ht * 1.1, ht * 1.1); } g.restore();
    });
    g.drawImage(cached('juP' + W + 'x' + H, x => { ridge(x, H * 0.945, 13, 2.2, 1.4, lin(x, H * 0.92, H, [[0, '#dbe6fb'], [0.5, '#b4c5ee'], [1, '#93a7dc']])); for (let i = 0; i < 260; i++) disc(x, rr(0, W), rr(H * 0.95, H), rr(0.3, 0.9), `rgba(255,255,255,${rr(0.3, 0.9)})`); }), 0, 0, W, H);
    // neige soulevée au ras du sol
    const po = sprite('juV', 200, 40, x => { x.scale(1, 0.2); glow(x, 100, 100, 100, '236,243,255', 0.75); });
    for (let i = 0; i < 6; i++) { const v = 26 + rnd(i) * 30, a = W + 200 - ((rnd(i + 4) * (W + 400) + t * v) % (W + 400)), b = H * (0.7 + i * 0.05); g.globalAlpha = 0.3 + 0.2 * Math.sin(t * 0.7 + i * 2) + Math.min(0.3, gust * 0.4); g.drawImage(po, a - 130, b - 22, 260, 44); } g.globalAlpha = 1;
    twinkle(26, 200, H * 0.6, H, '225,238,255', 4, t);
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
