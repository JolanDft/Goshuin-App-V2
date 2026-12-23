/* Quatre styles de la Collection : Kinpaku (paravent d'or), Fujidana (tunnel de glycines), Toro (lanternes sur la mer), Kitsune (renard a neuf queues).
   Le decor fixe et les halos sont dessines une seule fois ; seul ce qui bouge est repeint a chaque image. */
import { g, W, H, gust, cached, sprite } from './seasons.js';
import { susuki, hang, wind, falling, imgs, dice, disc, oval, poly, line, light, greenLeaf, crag, mirror, shimmer, crown } from './scenes.js';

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

/* ---------- Fujidana : sous le tunnel de glycines, du lavande au blanc vers la lumière ---------- */
// teintes d'une grappe, de la fleur ouverte au bouton : clair, plein, ombre
const GLYCINE = [['#d9cdfb', '#b3a0f0', '#8d78d8'], ['#b7a2f2', '#8a70de', '#5f46ba'], ['#e6c0f2', '#c48fe0', '#9a62c0'], ['#fbd6e6', '#efa9ca', '#cf7ea8'], ['#ffffff', '#f3eefc', '#d3c8ea']];
const grappe = (c, k) => sprite('fjG' + c + k, 64, 230, x => {
  const d = dice(300 + c * 7 + k), [lite, plein, ombre] = GLYCINE[c], ax = u => 32 + Math.sin(u * 2.4 + k * 2) * 5 * u;
  line(x, [[32, 0], [ax(0.3), 66], [ax(0.7), 154]], '#8a9a62', 1.4);
  // de la pointe vers le haut : chaque rang de fleurs couvre le suivant
  for (let i = 54; i >= 0; i--) {
    const u = i / 54, w = 23 * (1 - u) ** 0.62 * Math.min(1, 0.45 + u * 5), y = 6 + u * 216, n = u > 0.86 ? 2 : 6;
    for (let j = 0; j < n; j++) {
      const v = n > 2 ? d.r(-1, 1) : d.r(-0.6, 0.6), px = ax(u) + v * w, py = y + d.r(-3, 3) + Math.abs(v) * 3, r = (5.2 - 3 * u) * d.r(0.8, 1.12), a = v * 0.7 + d.r(-0.4, 0.4);
      if (u > 0.86) { oval(x, px, py, r * 0.6, r * 0.9, d() < 0.5 ? plein : ombre, a); continue; }
      // étendard clair, deux ailes plus foncées, cœur jaune
      oval(x, px, py + r * 0.55, r * 0.62, r * 0.78, ombre, a); oval(x, px, py - r * 0.1, r * 1.04, r * 0.76, v > d.r(-0.8, 0.5) ? lite : plein, a);
      if (r > 3.4 && d() < 0.55) { oval(x, px, py + r * 0.12, r * 0.3, r * 0.22, '#fff7c4', a); oval(x, px, py + r * 0.5, r * 0.4, r * 0.4, plein, a); }
    }
  }
});
const feuillage = k => sprite('fjL' + k, 70, 44, x => { const d = dice(340 + k); for (let q = 0; q < 3; q++) { const a = d.r(0.15, 0.9) * (q % 2 ? -1 : 1) + (q === 2 ? Math.PI : 0), bx = 35, by = 18; for (let i = 0; i < 6; i++) { const u = 5 + i * 5, px = bx + Math.cos(a) * u, py = by + Math.sin(a) * u * 0.7; for (const m of [-1, 1]) greenLeaf(x, px, py, 11 - i, a + m * 0.95, d.of([['#cfe08a', '#a6c65e', '#7fa544'], ['#b4d070', '#8ab44e', '#668f3a']])); } } });
const fleurette = imgs(3, k => sprite('fjP' + k, 24, 24, x => { const [a, b] = GLYCINE[[0, 1, 2][k]]; oval(x, 12, 12, 10, 7, b); oval(x, 11, 10.6, 8, 4.6, a); }));
// une arche à la distance z : tout se resserre vers le point de fuite
const ARCHES = [1, 1.24, 1.54, 1.92, 2.4, 3, 3.8, 4.9, 6.4, 8.6];
const fuite = () => [W * 0.5, H * 0.585];
const arc = (th, z) => { const [vx, vy] = fuite(); return [vx + Math.cos(th) * W * 0.66 / z, vy - H * (0.12 + Math.sin(th) * 0.49) / z]; };
function rang(x, z, i, t) {
  const n = 15, k = Math.min(W / 375, 1.5) / z, c = [0, 1, 1, 2, 2, 3, 3, 4, 4, 4][i];
  for (let j = 0; j < n; j++) {
    const u = (j + 0.5 + (i % 2 ? 0.25 : -0.25)) / n, th = Math.PI * (0.03 + 0.94 * u), side = Math.abs(u - 0.5) * 2, [a, b] = arc(th, z), q = i * 20 + j;
    // plus longues sur les côtés, courtes au milieu : la vue reste ouverte
    const l = k * (0.5 + side * side * 0.62 + rnd(q) * 0.26), sp = grappe(rnd(q + 7) < 0.26 ? Math.min(4, c + 1) : c, q % 3);
    const s = t === null ? 0 : wind(t - side * 0.3 - j * 0.09) * 0.045 + Math.sin(t * 1.1 + q * 1.7) * 0.022;
    x.save(); x.translate(a, b); x.rotate(s); x.drawImage(sp, -34 * k, -6 * k, 68 * k, 236 * l * 1.05); x.restore();
  }
}
function arche(x, z, i) {
  const k = 1 / z, d = dice(400 + i);
  line(x, Array.from({ length: 31 }, (_, j) => arc(Math.PI * j / 30, z)), '#8d7c78', Math.max(0.8, 6 * k));
  for (const m of [0, Math.PI]) { const [a, b] = arc(m, z); line(x, [[a, b], [a, fuite()[1] + H * 0.44 * k]], '#8d7c78', Math.max(0.8, 7 * k)); }
  for (let j = 0; j < 16; j++) { const [a, b] = arc(Math.PI * (j + d()) / 16, z), s = k * d.r(1, 1.5); x.drawImage(feuillage(j % 3), a - 35 * s, b - 26 * s, 70 * s, 44 * s); }
}
// xylocope, l'abeille charpentière qui aime les glycines : corps noir, thorax jaune
function kumabachi(x, y, s, t) { g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = 0.4; oval(g, -3, -6, 7, 3 + Math.abs(Math.sin(t * 60)) * 2, '#e8f0ff', -0.5); oval(g, 3, -6, 6, 3 + Math.abs(Math.cos(t * 60)) * 2, '#e8f0ff', 0.5); g.globalAlpha = 1; oval(g, -5, 1, 6.4, 5, '#2a2230'); oval(g, 2.4, -0.4, 4.6, 4.4, '#f2c230'); disc(g, 7, 0.6, 3, '#2a2230'); g.restore(); }
export const fujidana = {
  ...falling({ n: 24, img: fleurette, size: [2.6, 4.4], vy: [16, 30], ground: z => H * (0.8 + z * 0.11) }),
  back(t) {
    const [vx, vy] = fuite(), sol = z => vy + H * 0.44 / z;
    fond('fjF', x => {
      const d = dice(31);
      x.fillStyle = grad(x, 0, H * 0.7, ['#f3eefc', '#f4f3f4', '#eef5e2', '#fffbea']); x.fillRect(0, 0, W, H);
      // jardin clair autour du tunnel
      for (let i = 0; i < 9; i++) { const m = i % 2 ? 1 : -1; crown(x, vx + m * W * d.r(0.12, 0.56), vy - d.r(-6, 34), W * 0.15, 40, 22, ['#e6f2c8', '#cfe4a8', '#b4d190', '#9cc07e'], d); }
      x.fillStyle = grad(x, vy, H, ['#eef4d6', '#c4d9a4', '#8fb07c']); x.fillRect(0, vy, W, H - vy);
      x.fillStyle = grad(x, vy - 26, vy + 60, ['rgba(238,244,214,0)', 'rgba(240,245,218,.95)', 'rgba(228,238,200,0)']); x.fillRect(0, vy - 26, W, 86);
      // allée de sable
      poly(x, [[vx - 7, vy + 6], [vx + 7, vy + 6], [vx + W * 0.42, H], [vx - W * 0.42, H]], grad(x, vy, H, ['#fffaf0', '#f3e8e2', '#dccad6']));
      glow(x, vx, vy - 10, W * 0.5, '255,250,226', 1);
      // tapis de fleurs tombées, plus dense au bord de l'allée
      for (let i = 0; i < 1100; i++) { const z = 1 / (0.12 + d() ** 0.7 * 0.94), m = d() < 0.5 ? -1 : 1, e = 0.44 + (d() + d() - 1) * 0.5, r = d.r(1.6, 3.2) / z ** 0.8; x.globalAlpha = d.r(0.45, 0.95); oval(x, vx + m * e * W / z, sol(z) + d.r(-3, 3) / z, r * 1.2, r * 0.5, GLYCINE[d.of([0, 0, 1, 2, 3])][d() < 0.6 ? 0 : 1], d.r(-0.5, 0.5)); } x.globalAlpha = 1;
      // du fond vers nous ; la lumière mange les arches lointaines
      for (let i = ARCHES.length - 1; i > 2; i--) {
        const z = ARCHES[i]; arche(x, z, i); rang(x, z, i, null);
        for (const th of [0.25, 0.5, 0.75]) line(x, [arc(Math.PI * th, z), arc(Math.PI * th, ARCHES[i - 1])], 'rgba(141,124,120,.8)', Math.max(0.6, 3 / z));
        glow(x, vx, vy - H * 0.06, W * (0.16 + 0.5 / z), '255,251,238', 0.05 + i * 0.05);
      }
    });
    // rayons de soleil qui passent entre les grappes
    const ray = sprite('fjR', 90, 300, x => { for (let i = 0; i < 90; i++) { x.fillStyle = grad(x, 0, 300, ['rgba(255,247,214,0)', `rgba(255,247,214,${0.5 * Math.sin(i / 90 * Math.PI) ** 2})`, 'rgba(255,247,214,0)']); x.fillRect(i, 0, 1.2, 300); } });
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { g.globalAlpha = 0.35 + 0.3 * Math.sin(t * 0.35 + i * 1.9); g.save(); g.translate(W * (0.36 + i * 0.2), H * 0.06); g.rotate(0.42); g.drawImage(ray, -30, 0, 60 + i * 14, H * 0.86); g.restore(); } g.restore();
    // taches de soleil sur l'allée
    for (let i = 0; i < 9; i++) { const z = 1.05 + rnd(i) * 2.2, a = vx + (rnd(i + 4) - 0.5) * W * 0.62 / z; g.save(); g.translate(a + Math.sin(t * 0.5 + i) * 3, sol(z)); g.scale(1, 0.26); light(0, 0, 44 / z, '255,252,226', 0.5 + 0.3 * Math.sin(t * 0.8 + i * 2)); g.restore(); }
    // les trois arches proches, vivantes
    for (let i = 2; i >= 0; i--) { g.drawImage(cached('fjA' + i + W + 'x' + H, x => arche(x, ARCHES[i], i)), 0, 0, W, H); rang(g, ARCHES[i], i, t); }
    // deux abeilles qui vont de grappe en grappe
    for (let i = 0; i < 2; i++) { const p = t * 0.22 + i * 2.6, a = W * (0.5 + 0.38 * Math.sin(p * 1.3 + i)), b = H * (0.36 + 0.09 * Math.sin(p * 2.1 + i * 2)); kumabachi(a + Math.sin(t * 5 + i) * 2, b + Math.sin(t * 7 + i) * 2, 0.8 - i * 0.15, t + i); }
  },
};

/* ---------- Toro : lanternes posées sur la mer devant le grand torii ---------- */
// grand torii à six pieds, éclairé d'en bas par les lanternes
function torii(x, cx, base, s) {
  const h = s * 1.04, bois = (a, b) => grad(x, b, a, ['#4a1626', '#8e2a2c', '#d4532f', '#f08a48']), pied = (a, w, top, pen) => { x.fillStyle = bois(base, base - h); x.beginPath(); x.moveTo(a - w * 0.62, base); x.quadraticCurveTo(a - w * 0.42 + pen, base - top * 0.5, a - w * 0.42 + pen, base - top); x.lineTo(a + w * 0.42 + pen, base - top); x.quadraticCurveTo(a + w * 0.42 + pen, base - top * 0.5, a + w * 0.62, base); x.fill(); x.fillStyle = 'rgba(20,8,34,.38)'; x.beginPath(); x.moveTo(a + w * 0.62, base); x.quadraticCurveTo(a + w * 0.42 + pen, base - top * 0.5, a + w * 0.42 + pen, base - top); x.lineTo(a + w * 0.12 + pen, base - top); x.lineTo(a + w * 0.2, base); x.fill(); };
  const barre = (a, b, w, e) => { x.fillStyle = bois(base, base - h); x.fillRect(a, b, w, e); x.fillStyle = 'rgba(255,196,120,.4)'; x.fillRect(a, b + e - 1.2, w, 1.2); x.fillStyle = 'rgba(20,8,34,.35)'; x.fillRect(a, b, w, e * 0.35); };
  for (const m of [-1, 1]) {
    const c = cx + m * s * 0.46; for (const q of [-1, 1]) { pied(c + q * s * 0.17, s * 0.06, h * 0.44, 0); poly(x, [[c + q * s * 0.17 - s * 0.06, base - h * 0.43], [c + q * s * 0.17, base - h * 0.475], [c + q * s * 0.17 + s * 0.06, base - h * 0.43]], '#1c1030'); }
    barre(c - s * 0.21, base - h * 0.36, s * 0.42, s * 0.035); barre(c - s * 0.21, base - h * 0.17, s * 0.42, s * 0.03); pied(c, s * 0.115, h * 0.9, -m * s * 0.02);
  }
  barre(cx - s * 0.66, base - h * 0.74, s * 1.32, s * 0.062); barre(cx - s * 0.05, base - h * 0.9, s * 0.1, h * 0.18); x.fillStyle = '#1c1030'; x.fillRect(cx - s * 0.036, base - h * 0.885, s * 0.072, h * 0.13); x.strokeStyle = '#e8a850'; x.lineWidth = 1; x.strokeRect(cx - s * 0.036, base - h * 0.885, s * 0.072, h * 0.13);
  // deux linteaux relevés aux bouts, coiffés d'écorce
  const lint = (r, y, e, k, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(cx - r, y - k); x.quadraticCurveTo(cx, y + k * 0.7, cx + r, y - k); x.lineTo(cx + r * 0.965, y - k + e); x.quadraticCurveTo(cx, y + k * 0.7 + e, cx - r * 0.965, y - k + e); x.fill(); };
  lint(s * 0.76, base - h * 0.945, s * 0.07, s * 0.045, bois(base - h * 0.6, base - h)); lint(s * 0.84, base - h * 1.01, s * 0.06, s * 0.055, bois(base - h * 0.5, base - h)); lint(s * 0.9, base - h * 1.055, s * 0.05, s * 0.062, '#170d2a');
  x.strokeStyle = 'rgba(255,190,150,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - s * 0.9, base - h * 1.055 - s * 0.062); x.quadraticCurveTo(cx, base - h * 1.055 + s * 0.043, cx + s * 0.9, base - h * 1.055 - s * 0.062); x.stroke();
}
// lanterne volante : papier froissé, flamme au fond
const lampe = () => sprite('toL', 150, 150, x => {
  glow(x, 75, 75, 75, '255,165,75', 0.5); x.translate(45, 35);
  const corps = () => { x.beginPath(); x.moveTo(12, 16); x.bezierCurveTo(16, 3, 44, 3, 48, 16); x.bezierCurveTo(54, 36, 48, 56, 43, 69); x.lineTo(17, 69); x.bezierCurveTo(12, 56, 6, 36, 12, 16); };
  x.fillStyle = grad(x, 6, 70, ['#c8452c', '#f08440', '#ffc878', '#fff3c4']); corps(); x.fill(); x.save(); corps(); x.clip(); glow(x, 30, 62, 36, '255,252,220', 0.95);
  x.fillStyle = 'rgba(130,40,24,.2)'; x.fillRect(38, 0, 20, 80); for (const [a, b] of [[20, -3], [30, 0], [40, 3]]) { x.strokeStyle = 'rgba(150,56,28,.3)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(a, 4); x.quadraticCurveTo(a + b * 1.6, 40, a - b * 0.4, 70); x.stroke(); } x.restore();
  oval(x, 30, 69, 13, 2.6, '#7a3020'); oval(x, 30, 69, 11, 1.8, '#fff6d0'); oval(x, 30, 65.5, 2.6, 5, '#fffdf0');
});
// lanterne flottante : cadre de bois, papier éclairé du dedans, petit radeau
const MOTIF = [x => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57; oval(x, 40 + Math.cos(a) * 5, 36 + Math.sin(a) * 5, 4.6, 3, 'rgba(216,84,80,.75)', a); } }, x => { x.strokeStyle = 'rgba(60,96,150,.7)'; x.lineWidth = 1.6; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(40, 45, 5 + i * 4, Math.PI, 0); x.stroke(); } }, x => { for (const a of [-2.3, -1.57, -0.85]) greenLeaf(x, 40, 45, 17, a, ['#a8bc60', '#7f9e44', '#5f7e34']); }];
const flotte = k => sprite('toN' + k, 80, 76, x => {
  const p = [['#ffd890', '#fff6d4', '#ffb45a'], ['#ffc0a0', '#fff0dc', '#f79a68'], ['#f6dc98', '#fffbe0', '#f0b45c']][k];
  oval(x, 40, 66, 29, 5.6, '#3a1f1c'); poly(x, [[12, 60], [68, 60], [64, 67], [16, 67]], '#6e432c'); poly(x, [[12, 60], [68, 60], [66, 62.5], [14, 62.5]], '#c98a52');
  poly(x, [[18, 14], [54, 14], [54, 60], [18, 60]], grad(x, 14, 60, [p[2], p[0], p[1]])); poly(x, [[54, 14], [63, 11], [63, 56], [54, 60]], grad(x, 11, 60, ['#d9763a', '#ffc070', '#ffe6a8'])); glow(x, 38, 48, 26, '255,255,236', 0.9);
  x.save(); x.translate(-4, 0); MOTIF[k](x); x.restore();
  for (const [a, b, c, e] of [[18, 12, 18, 61], [54, 12, 54, 61], [63, 9, 63, 57], [17, 14, 55, 14], [54, 14, 63, 11], [18, 60, 54, 60], [18, 14, 27, 11], [27, 11, 63, 11]]) line(x, [[a, b], [c, e]], '#5a2f22', 1.8); poly(x, [[19, 13.4], [27, 11.6], [62, 11.6], [54, 13.4]], '#ffeeb8');
});
export const toro = {
  ...none,
  back(t) {
    const hz = H * 0.62, by = hz + H * 0.055, s = Math.min(W * 0.46, H * 0.26);
    fond('toF', x => {
      const d = dice(44);
      x.fillStyle = grad(x, 0, hz, ['#070b28', '#121a4e', '#2f2c78', '#7a4488', '#d87a80', '#ffb482']); x.fillRect(0, 0, W, hz + 1); stars(x, 130, hz * 0.6);
      glow(x, W * 0.5, hz, W * 0.7, '255,190,130', 0.5); for (let i = 0; i < 11; i++) oval(x, d() * W, hz - d.r(24, 150), d.r(40, 120), d.r(1.2, 4), `rgba(${d() < 0.5 ? '255,170,140' : '120,70,140'},${d.r(0.15, 0.4)})`);
      // île boisée derrière le torii, puis la rive et ses pavillons éclairés
      crag(x, hz - 26, 78, 71, grad(x, hz - 90, hz, ['#5a4488', '#8a5c94']), 0.5, hz); crag(x, hz - 8, 44, 77, grad(x, hz - 50, hz, ['#38306e', '#4e3a78']), 0.52, hz);
      for (let i = 0; i < 40; i++) { const a = i / 39 * (W + 20) - 10, e = Math.abs(a - W / 2) / W; oval(x, a, hz - 1, d.r(8, 15), d.r(4, 9) + e * 16, '#1d1a48'); }
      const toit = (a, w, h) => { x.fillStyle = '#c8683c'; x.fillRect(a - w * 0.4, hz - h * 0.55, w * 0.8, h * 0.55); x.fillStyle = '#ffd88a'; for (let i = 0; i < 6; i++) x.fillRect(a - w * 0.36 + i * w * 0.128, hz - h * 0.44, w * 0.08, h * 0.3); x.fillStyle = '#120e30'; x.beginPath(); x.moveTo(a - w * 0.58, hz - h * 0.5); x.quadraticCurveTo(a - w * 0.3, hz - h * 0.66, a - w * 0.2, hz - h); x.lineTo(a + w * 0.2, hz - h); x.quadraticCurveTo(a + w * 0.3, hz - h * 0.66, a + w * 0.58, hz - h * 0.5); x.fill(); };
      toit(W * 0.13, 40, 18); toit(W * 0.9, 66, 24); toit(W * 0.79, 40, 16);
      // pagode à cinq étages
      for (let i = 0; i < 5; i++) { const y = hz - 8 - i * 9.5, w = 15 - i * 1.7; x.fillStyle = '#b85a38'; x.fillRect(W * 0.05 - w * 0.45, y - 5, w * 0.9, 6); x.fillStyle = '#120e30'; x.beginPath(); x.moveTo(W * 0.05 - w, y - 3.4); x.quadraticCurveTo(W * 0.05, y - 8, W * 0.05 + w, y - 3.4); x.lineTo(W * 0.05 + w * 0.5, y - 9); x.lineTo(W * 0.05 - w * 0.5, y - 9); x.fill(); } line(x, [[W * 0.05, hz - 54], [W * 0.05, hz - 68]], '#120e30', 1.4);
      for (let i = 0; i < 26; i++) { const a = d() * W, b = hz - d.r(1, 5); glow(x, a, b, 7, '255,200,120', 0.6); disc(x, a, b, 0.9, '#ffeec0'); }
      // la mer renvoie le ciel
      x.fillStyle = grad(x, hz, H, ['#c4707e', '#5e4080', '#1e2058', '#0a0e30']); x.fillRect(0, hz, W, H - hz); mirror(x, hz, H - hz, 0.55, 1.3); x.fillStyle = grad(x, hz, H, ['rgba(12,14,48,0)', 'rgba(10,12,42,.55)', 'rgba(8,10,34,.86)']); x.fillRect(0, hz, W, H - hz); x.fillStyle = 'rgba(255,210,170,.5)'; x.fillRect(0, hz - 0.5, W, 1);
      // reflet du torii, haché par les rides
      const r = document.createElement('canvas'), k = x.canvas.width / W; r.width = x.canvas.width; r.height = x.canvas.height; const q = r.getContext('2d'); q.scale(k, k); q.translate(0, 2 * by); q.scale(1, -1); torii(q, W * 0.5, by, s);
      for (let y = by; y < H; y += 2) { const u = (y - by) / s; if (u > 1.2) break; x.globalAlpha = 0.5 * (1 - u * 0.7); x.drawImage(r, 0, y * k, r.width, 2 * k, Math.sin(y * 0.8) * (0.6 + u * 3), y, W, 2.1); } x.globalAlpha = 1;
      torii(x, W * 0.5, by, s); for (const m of [-0.63, -0.46, -0.29, 0.29, 0.46, 0.63]) { oval(x, W * 0.5 + m * s, by, s * 0.075, 1.8, 'rgba(255,206,160,.55)'); oval(x, W * 0.5 + m * s, by + 0.8, s * 0.05, 1, '#241a40'); }
    });
    light(W * 0.5, by - s * 0.1, s * 0.95, '255,130,60', 0.3 + 0.05 * Math.sin(t * 1.7));
    // au loin, une nuée de lanternes déjà parties
    for (let i = 0; i < 26; i++) { const u = rnd(i + 11), a = (rnd(i + 31) * (W + 40) + t * (0.8 + u)) % (W + 40) - 20, b = hz + 5 + u * H * 0.05, f = 0.6 + 0.3 * Math.sin(t * 2 + i * 2.3); light(a, b, 6 + u * 5, '255,176,90', f); g.fillStyle = `rgba(255,226,160,${f})`; g.fillRect(a - 1, b - 1.6, 1.6 + u, 2 + u); g.fillStyle = `rgba(255,170,90,${f * 0.35})`; g.fillRect(a - 1, b + 2, 1.6 + u, 5 + u * 5); }
    shimmer(t, hz + 6, H, 30, '255,206,170', 0.34);
    // lanternes volantes : elles s'allument à l'horizon et s'effacent tout en haut
    const L = lampe(), n = Math.min(40, Math.round(19 * Math.max(1, W / 420))), sq = hz - 10;
    for (let i = 0; i < n; i++) {
      const d = (i / (n - 1)) ** 1.9, z = 0.1 + d * 0.62, up = (rnd(i) * sq + t * (5 + d * 11)) % sq, y = hz - 14 - up, a = Math.min(clamp(up / 70, 0, 1), clamp((y - 40) / 110, 0, 1)); if (a <= 0) continue;
      g.save(); g.globalAlpha = a * (0.94 + 0.06 * Math.sin(t * 5 + i * 3)); g.translate(rnd(i + 20) * W + Math.sin(t * 0.4 + i * 2) * 14 * z + gust * 34 * z, y); g.rotate(Math.sin(t * 0.6 + i) * 0.07); g.drawImage(L, -75 * z, -75 * z, 150 * z, 150 * z); g.restore();
    }
    // lanternes sur l'eau, des plus lointaines aux plus proches, chacune avec son reflet brisé
    for (let i = 0; i < 12; i++) {
      const d = i / 11, z = 0.2 + d ** 1.3 * 0.92, y = hz + H * 0.045 + d ** 1.25 * H * 0.29 + Math.sin(t * 0.9 + i * 2) * 1.6 * z, X = (((i * 0.382 + 0.12) % 1) * (W + 160) + t * (2 + 5 * d) + gust * 20) % (W + 160) - 80, sp = flotte(i % 3), f = 0.9 + 0.1 * Math.sin(t * 3.1 + i * 2) * Math.sin(t * 5.3 + i), w = 80 * z, kx = sp.width / 80;
      for (let r = 0; r < 9; r++) { const o = Math.sin(t * 2.1 + r * 1.1 + i) * (0.8 + r * 0.55) * z; g.globalAlpha = (0.5 - r * 0.052) * f; g.save(); g.translate(X + o, y + (r * 6.4 + 6.4) * z); g.scale(1, -1); g.drawImage(sp, 0, (58 - r * 6.4) * kx, sp.width, 6.4 * kx, -w / 2, 0, w, 5.2 * z); g.restore(); }
      light(X, y - 26 * z, 92 * z, '255,166,76', 0.62 * f); light(X, y + 14 * z, 60 * z, '255,150,70', 0.3 * f);
      g.save(); g.translate(X, y); g.rotate(Math.sin(t * 0.9 + i * 2 + 1) * 0.03); g.drawImage(sp, -w / 2, -64 * z, w, 76 * z); g.restore();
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
