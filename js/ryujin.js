/* Ryujin, dernier palier : le dragon d'or au-dessus de la mer en tempete.
   Le corps est un vrai volume : 33 bandes d'ecailles eclairees pixel par pixel (une par angle de roulis),
   posees en tranches le long du chemin de la tete. Tout ce qui est lourd est dessine une seule fois. */
import { g, W, H, gust, caches, cached, sprite } from './seasons.js';

const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Corps : bandes d'ecailles ---------- */
const ROLLS = 33, TR = 56, UNIT = 24, TILE = UNIT * 8;   // demi-hauteur de la bande, longueur d'une ecaille, longueur de bande
const GOLD = [[26, 6, 10], [112, 44, 8], [206, 122, 20], [250, 200, 74], [255, 246, 200]];
const RUBY = [[20, 2, 12], [92, 8, 22], [178, 24, 24], [246, 92, 40], [255, 214, 140]];
const IVORY = [[30, 10, 14], [128, 72, 38], [222, 170, 98], [255, 232, 178], [255, 252, 232]];
const ramp = (R, v) => { v = clamp(v, 0, 0.999) * 4; const i = v | 0, k = v - i; return [0, 1, 2].map(c => mix(R[i][c], R[i + 1][c], k)); };
const bands = [];   // independantes de l'ecran : fabriquees une fois
function* makeBands() {
  const HT = TR * 2, unit = document.createElement('canvas'); unit.width = UNIT; unit.height = HT;
  const ux = unit.getContext('2d'), im = ux.createImageData(UNIT, HT), px = im.data;
  for (let k = 0; k < ROLLS; k++) {
    const d = -0.8 + 1.6 * k / (ROLLS - 1), roll = Math.asin(d), s = d / 0.8;
    const lv = 0.72 * s, lz = Math.sqrt(1 - lv * lv);
    for (let y = 0; y < HT; y++) {
      const v = 1 - 2 * (y + 0.5) / HT, phi = Math.asin(v), cz = Math.cos(phi), th = Math.abs(phi - roll);
      const dif = Math.max(0, v * lv + cz * lz), edge = clamp((1 - Math.abs(v)) * 9, 0, 1), rim = Math.pow(1 - cz, 2.2) * clamp(0.35 - v * s, 0, 1);
      for (let x = 0; x < UNIT; x++) {
        const u = 1 - (x + 0.5) / UNIT; let c;
        if (th > 1.75) {   // ventre : plaques d'ivoire
          const f = (u + (th - 1.75) * 0.25) % 1, t = 0.28 + 0.62 * Math.pow(f, 0.6) - (f > 0.9 ? 0.5 : 0);
          c = ramp(IVORY, t * (0.3 + 0.8 * dif));
        } else {
          const q = th / 0.3; let du = -1, e = 1;
          for (let j = Math.floor(q) - 1; j <= q + 1; j++) for (let i = -2; i <= 1; i++) {
            const a = u - i - (j & 1 ? 0.5 : 0), b = Math.hypot(a / 1.12, (q - j) / 0.78);
            if (a >= 0 && b < 1 && a > du) { du = a; e = b; }
          }
          const t = du < 0 ? 0.1 : e > 0.9 ? 0.12 : 0.26 + 0.42 * du + (e > 0.74 ? 0.2 : 0);
          const hot = du > 0 && e < 0.9 ? Math.pow(dif, 10) * (0.12 + 0.4 * du) : 0;
          const lum = t * (0.28 + 0.95 * dif) + hot, B = ramp(RUBY, lum), m = clamp((0.62 - th) * 5, 0, 1);
          c = ramp(GOLD, lum).map((z, n) => mix(z, B[n], m));
        }
        const o = (y * UNIT + x) * 4;
        px[o] = (c[0] + rim * 190) * edge + 22 * (1 - edge); px[o + 1] = (c[1] + rim * 50) * edge + 4 * (1 - edge); px[o + 2] = (c[2] + rim * 120) * edge + 14 * (1 - edge); px[o + 3] = 255;
      }
    }
    ux.putImageData(im, 0, 0);
    const c = document.createElement('canvas'); c.width = TILE; c.height = HT;
    const cx = c.getContext('2d'); for (let x = 0; x < TILE; x += UNIT) cx.drawImage(unit, x, 0);
    bands.push(c); yield;
  }
}

/* ---------- Pinceaux ---------- */
// forme effilee le long d'une courbe de Bezier : cornes, moustaches, meches
function taper(x, p, w0, w1, n = 14) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, m = 1 - t, b = k => m * m * m * p[k] + 3 * m * m * t * p[2 + k] + 3 * m * t * t * p[4 + k] + t * t * t * p[6 + k];
    const dd = k => m * m * (p[2 + k] - p[k]) + 2 * m * t * (p[4 + k] - p[2 + k]) + t * t * (p[6 + k] - p[4 + k]);
    const a = Math.atan2(dd(1), dd(0)), w = mix(w0, w1, t), X = b(0), Y = b(1);
    L.push([X + Math.sin(a) * w, Y - Math.cos(a) * w]); R.push([X - Math.sin(a) * w, Y + Math.cos(a) * w]);
  }
  x.beginPath(); L.forEach(q => x.lineTo(q[0], q[1])); R.reverse().forEach(q => x.lineTo(q[0], q[1])); x.closePath();
}
const lin = (x, a, b, c, d, st) => { const gr = x.createLinearGradient(a, b, c, d); st.forEach((s, i) => gr.addColorStop(i / (st.length - 1), s)); return gr; };
const path = (x, d) => { const p = new Path2D(d); return { fill: f => { x.fillStyle = f; x.fill(p); }, line: (s, w) => { x.strokeStyle = s; x.lineWidth = w; x.stroke(p); }, clip: () => x.clip(p) }; };
// halo pret a poser (un seul degrade par couleur)
function halo(x, y, r, col, a = 1) {
  const c = sprite('rjH' + col, 64, 64, q => { const gr = q.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(0.35, `rgba(${col},.38)`); gr.addColorStop(1, `rgba(${col},0)`); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); });
  g.globalAlpha = clamp(a, 0, 1); g.drawImage(c, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
}
// meche de flamme, pointe vers la gauche, base en (70, 20)
const fin = tail => sprite('rjF' + tail, 76, 40, x => {
  path(x, tail ? 'M76 24 C60 34 38 29 26 18 C18 11 9 10 0 12 C12 1 32 2 46 10 C56 16 66 20 76 24 Z' : 'M75 31 C56 35 38 29 26 18 C18 11 9 10 0 12 C12 1 32 2 46 12 C56 19 66 20 75 17 Z').fill(lin(x, 0, 0, 76, 0, ['#ffd27a', '#ff7a2c', '#c01a22', tail ? '#d8741c' : '#5c0820']));
  path(x, 'M72 25 C52 27 34 15 10 9').line('rgba(255,236,180,.55)', 1.2);
});
const scaleArcs = (x, x0, y0, x1, y1, s, col) => {
  x.strokeStyle = col; x.lineWidth = 1.1;
  for (let j = 0, y = y0; y < y1; y += s * 0.62, j++) for (let a = x0 + (j & 1 ? s / 2 : 0); a < x1; a += s) { x.beginPath(); x.arc(a, y, s * 0.52, Math.PI * 0.55, Math.PI * 1.45); x.stroke(); }
};

/* ---------- Tete (profil droit, attache du cou en 110,130) ---------- */
const HX = 110, HY = 130;
const headTop = () => sprite('rjHead', 260, 200, x => {
  x.translate(HX, HY); x.lineJoin = 'round';
  const horn = (p, w, far) => { taper(x, p, w, 0.8); x.fillStyle = lin(x, p[0], p[1], p[6], p[7], far ? ['#6a4630', '#a88660'] : ['#7a4a26', '#e2c48c', '#fff8e0']); x.fill(); x.strokeStyle = '#2a0e10'; x.lineWidth = 1.1; x.stroke(); };
  // bois du fond puis du devant, oreille
  horn([22, -42, 6, -78, -18, -88, -44, -116], 6, 1); horn([-2, -76, 0, -92, 8, -100, 14, -112], 3.6, 1);
  horn([8, -38, -18, -62, -48, -62, -96, -88], 9.5); horn([-24, -58, -30, -76, -24, -88, -30, -108], 5.6); horn([-50, -66, -62, -62, -72, -54, -94, -54], 4.8);
  x.strokeStyle = 'rgba(90,50,24,.6)'; x.lineWidth = 1.2; for (const [a, b] of [[0, -44], [-7, -49], [-14, -53]]) { x.beginPath(); x.moveTo(a - 5, b - 5); x.lineTo(a + 3, b + 7); x.stroke(); }
  path(x, 'M4 -30 C-16 -46 -36 -46 -54 -38 C-40 -26 -20 -18 2 -18 Z').fill(lin(x, -54, 0, 4, 0, ['#ffcf6a', '#c46a14', '#6a1c14'])); path(x, 'M0 -27 C-16 -36 -30 -38 -44 -36').line('rgba(40,4,12,.6)', 2);
  // crane, arcade, museau retrousse, joue
  const P = path(x, 'M-26 -27 C-14 -40 4 -47 22 -46 C32 -52 44 -50 52 -40 C60 -34 70 -33 80 -35 C88 -46 104 -48 114 -40 C124 -34 129 -24 126 -14 C124 -6 116 -4 108 -8 C98 -4 88 -10 78 -6 C66 0 54 -2 44 6 C38 12 34 20 24 27 C8 36 -12 34 -26 25 Z');
  P.fill(lin(x, 0, -50, 0, 34, ['#fff3bc', '#f6c24a', '#c9780f', '#5c2008']));
  x.save(); P.clip();
  scaleArcs(x, -28, -40, 20, 36, 11, 'rgba(84,26,6,.7)');
  x.save(); x.translate(1.4, 1.4); scaleArcs(x, -28, -40, 20, 36, 11, 'rgba(255,244,190,.5)'); x.restore();
  // ombres : sous l'arcade, sous la joue, le long du museau
  const sh = (a, b, r, c) => { const q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(40,4,12,0)'); x.fillStyle = q; x.fillRect(-60, -70, 220, 130); };
  sh(48, -22, 24, 'rgba(50,6,10,.95)'); sh(6, 38, 34, 'rgba(60,8,14,.8)'); sh(86, -10, 20, 'rgba(90,24,6,.6)');
  // plis du museau
  for (const [a, b, c, e] of [[70, -32, 62, -8], [79, -33, 73, -9], [88, -38, 84, -11]]) { path(x, `M${a} ${b} C${a + 5} ${b + 8} ${c + 6} ${e - 8} ${c} ${e}`).line('rgba(80,22,4,.75)', 2); path(x, `M${a + 2.5} ${b + 1} C${a + 7.5} ${b + 9} ${c + 8.5} ${e - 8} ${c + 3} ${e}`).line('rgba(255,244,190,.7)', 1.3); }
  x.restore();
  P.line('#2a0810', 1.8);
  // levre superieure claire
  path(x, 'M126 -14 C124 -6 116 -4 108 -8 C98 -4 88 -10 78 -6 C66 0 54 -2 44 6 C38 12 34 18 28 22').line('#ffe9a6', 3);
  path(x, 'M124 -8 C118 -2 112 -3 107 -5 C98 -1 88 -7 79 -3 C67 3 56 1 46 9 C40 15 36 20 30 25').line('#4a0c12', 1.4);
  // naseau et son bourrelet
  path(x, 'M100 -24 C100 -36 116 -38 120 -27 C122 -19 112 -15 108 -20 C106 -23 109 -27 113 -26').fill('#5a1408'); path(x, 'M98 -22 C98 -38 118 -41 122 -28').line('#fff0b4', 2.4);
  // crocs du haut
  x.fillStyle = lin(x, 0, -6, 0, 22, ['#fff', '#f2dcae']); x.strokeStyle = '#4a1c14'; x.lineWidth = 0.9;
  for (const [a, b, w, l] of [[114, -6, 4, 15], [104, -6, 3, 8], [94, -7, 3, 8], [84, -5, 3.4, 10], [73, -2, 4.2, 18], [62, 1, 3, 8], [53, 3, 2.8, 7]]) { x.beginPath(); x.moveTo(a - w, b); x.quadraticCurveTo(a - w * 0.2, b + l * 0.6, a - w * 0.9, b + l); x.quadraticCurveTo(a + w * 0.9, b + l * 0.6, a + w, b); x.closePath(); x.fill(); x.stroke(); }
  // oeil de braise sous une arcade lourde
  const eye = path(x, 'M36 -22 C42 -32 54 -31 62 -23 C54 -17 44 -16 36 -22 Z'); eye.fill(lin(x, 36, 0, 62, 0, ['#ff5a1c', '#ffd23c', '#fffbd0'])); eye.line('#22040a', 2);
  x.fillStyle = '#1a0206'; x.beginPath(); x.ellipse(51, -24, 1.7, 5.6, 0.12, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(54, -27, 1.5, 0, TAU); x.fill();
  path(x, 'M66 -26 C58 -38 44 -40 30 -32 C24 -28 18 -30 12 -36 C18 -46 32 -54 46 -48 C56 -44 64 -36 66 -26 Z').fill(lin(x, 0, -52, 0, -26, ['#fff6cc', '#f2b63a', '#8a3a0c'])); path(x, 'M66 -26 C58 -38 44 -40 30 -32').line('#2a0810', 2);
  for (const [a, b, l] of [[40, -46, 30], [30, -46, 36], [20, -43, 34]]) { taper(x, [a, b, a - 8, b - 12, a - l * 0.6, b - 14, a - l, b - 24], 4.4, 0.4); x.fillStyle = lin(x, a, b, a - l, b - 24, ['#fff6d0', '#ffb43c', '#e0401c']); x.fill(); }
  // collerette de la joue
  for (let k = 0; k < 6; k++) {
    const a = 2.15 + k * 0.23, l = 44 - Math.abs(k - 2.5) * 5, bx = 12 - k * 7, by = 22 - k * 5, ca = Math.cos(a) * l, sa = Math.sin(a) * l;
    taper(x, [bx, by, bx + ca * 0.4 + 4, by + sa * 0.5, bx + ca * 0.8, by + sa * 0.7, bx + ca - 8, by + sa * 0.8], 6, 0.4);
    x.fillStyle = lin(x, bx, by, bx + ca, by + sa, ['#8a1418', '#e8481e', '#ffd070']); x.fill(); x.strokeStyle = 'rgba(40,4,12,.55)'; x.lineWidth = 0.9; x.stroke();
  }
  // lumiere de lune sur l'arete
  path(x, 'M-22 -28 C-12 -39 4 -45 21 -44').line('rgba(255,255,236,.9)', 1.8); path(x, 'M70 -33.5 C78 -33 82 -35 86 -39 C94 -46 106 -45 113 -38').line('rgba(255,255,236,.95)', 2);
});
const headJaw = () => sprite('rjJaw', 160, 110, x => {
  x.translate(30, 30); x.lineJoin = 'round';   // charniere en 30,30
  path(x, 'M-8 -12 L88 -14 L84 4 L20 12 L-8 10 Z').fill(lin(x, 0, 0, 90, 0, ['#2a0410', '#7a0c1c', '#b01e22']));
  taper(x, [8, 2, 34, -2, 56, -2, 82, -15], 6, 1.5); x.fillStyle = lin(x, 0, 0, 84, 0, ['#8a1020', '#ff6a5a']); x.fill();
  x.fillStyle = '#fff3d6'; x.strokeStyle = '#4a1c14'; x.lineWidth = 0.9;
  for (const [a, b, w, l] of [[86, 4, 3.8, 16], [76, 5, 2.8, 8], [66, 6, 2.8, 8], [56, 7, 3, 9], [45, 8, 3, 8], [34, 9, 2.6, 7]]) { x.beginPath(); x.moveTo(a - w, b); x.quadraticCurveTo(a, b - l * 0.6, a - w * 0.6, b - l); x.quadraticCurveTo(a + w, b - l * 0.5, a + w, b); x.closePath(); x.fill(); x.stroke(); }
  const P = path(x, 'M-14 -4 C-2 6 18 10 36 8 C56 6 74 4 88 0 C98 0 100 8 94 14 C84 24 60 28 40 28 C16 30 -8 24 -20 12 Z');
  P.fill(lin(x, 0, 0, 0, 30, ['#ffdf8c', '#d88a1c', '#6a260a'])); x.save(); P.clip(); scaleArcs(x, -18, 6, 46, 34, 10, 'rgba(84,26,6,.6)'); x.restore(); P.line('#2a0810', 1.7);
  path(x, 'M0 6 C18 11 40 9 60 6 C74 5 84 2 92 3').line('rgba(255,250,214,.85)', 1.6);
  for (let k = 0; k < 7; k++) { const a = 76 - k * 12, l = 34 - Math.abs(k - 2) * 4; taper(x, [a, 22, a - 4, 22 + l * 0.5, a - 18, 22 + l * 0.6, a - 24, 22 + l], 4.4, 0.3); x.fillStyle = lin(x, 0, 22, 0, 22 + l, ['#c01a22', '#ff8a34', '#ffe6a0']); x.fill(); }
});
// pattes : cuisse puis avant-bras et serres
const thigh = () => sprite('rjT', 70, 50, x => {
  const P = path(x, 'M8 24 C6 6 28 0 42 8 C54 14 64 18 66 26 C62 34 50 34 40 40 C26 48 10 42 8 24 Z'); P.fill(lin(x, 0, 2, 0, 46, ['#ffe694', '#d88a1c', '#5c1c0a']));
  x.save(); P.clip(); scaleArcs(x, 4, 4, 70, 48, 9, 'rgba(84,26,6,.75)'); x.restore(); P.line('#2a0810', 1.5);
});
const claw = () => sprite('rjC', 96, 66, x => {
  x.lineJoin = 'round';
  for (const [a, b, c, e] of [[50, 24, 70, 4], [56, 28, 84, 14], [56, 32, 86, 32], [50, 36, 74, 52]]) {
    taper(x, [a - 8, b, a, b - 2, (a + c) / 2, e - 4, c, e], 5.4, 3.6); x.fillStyle = lin(x, a, b - 8, a, b + 8, ['#ffe694', '#c9780f', '#6a260a']); x.fill(); x.strokeStyle = '#2a0810'; x.lineWidth = 1.2; x.stroke();
    taper(x, [c - 2, e, c + 6, e - 1, c + 9, e + 4, c + 8, e + 12], 3.6, 0.3); x.fillStyle = lin(x, c, e, c + 8, e + 12, ['#fffaf0', '#cfae84']); x.fill(); x.stroke();
  }
  const P = path(x, 'M4 20 C16 14 30 18 44 18 C56 18 62 26 58 34 C52 42 40 38 30 38 C18 40 6 40 4 32 Z'); P.fill(lin(x, 0, 16, 0, 42, ['#ffe694', '#d88a1c', '#5c1c0a']));
  x.save(); P.clip(); scaleArcs(x, 4, 16, 60, 44, 8, 'rgba(84,26,6,.75)'); x.restore(); P.line('#2a0810', 1.5);
});
const put = (s, ax, ay) => g.drawImage(s, -ax, -ay, s.w, s.h);

/* ---------- Le dragon entier ---------- */
const STEP = 5, LEN = 158;
const girth = k => k < 0.28 ? mix(17, 25, Math.sin(k / 0.28 * Math.PI / 2)) : 25 * Math.pow(Math.max(0, 1 - (k - 0.28) / 0.72), 0.72) + 1.6;
function drawDragon(pts, t, open, K) {
  const N = pts.length; if (N < 20) return null;
  let U = 0;
  const F = pts.map((p, i) => {
    const a0 = pts[Math.max(0, i - 2)], a1 = pts[Math.min(N - 1, i + 2)], a = Math.atan2(a0[1] - a1[1], a0[0] - a1[0]), w = girth(i / (LEN - 1)) * K;
    U += STEP * K / w;
    // d : ou se trouve le dos (haut de l'ecran), passe par zero quand il monte ou descend a pic
    return { x: p[0], y: p[1], a, w, u: U, d: 0.8 * Math.tanh(2.6 * Math.cos(a) + 0.12 * Math.sin(t * 0.7 - i * 0.05)) };
  });
  const turn = f => { const s = f.d / 0.8; return Math.abs(s) < 0.3 ? (s < 0 ? -0.3 : 0.3) : s; };
  const leg = (i, near, ph) => {
    const f = F[i]; if (!f) return;
    const s = turn(f), sw = Math.sin(t * 1.6 + ph), z = f.w / 25 * (near ? 1.05 : 0.9);
    g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.scale(z, z * s); g.translate(near ? 0 : 14, near ? 8 : 10);
    g.rotate(2.2 + sw * 0.16); put(thigh(), 14, 24);
    g.save(); g.scale(0.8, 0.7); g.rotate(0.5); put(fin(false), 70, 20); g.restore();
    g.translate(46, 2); g.rotate(-1.75 - sw * 0.3); put(claw(), 12, 28);
    g.restore();
  };
  // halo du corps
  g.globalCompositeOperation = 'lighter';
  for (let i = 4; i < N; i += 12) halo(F[i].x, F[i].y, F[i].w * 3.6, '255,130,40', 0.2);
  g.globalCompositeOperation = 'source-over';

  const tail = F[N - 1];
  for (const [o, l] of [[-0.95, 0.8], [0.95, 0.8], [-0.62, 1.15], [0.62, 1.1], [-0.3, 1.5], [0.3, 1.4], [0, 1.8]]) { g.save(); g.translate(tail.x, tail.y); g.rotate(tail.a + o + Math.sin(t * 2.6 + o * 3) * 0.16); g.scale(l * K, l * K * (o < 0 ? -0.62 : 0.62)); put(fin(true), 72, 24); g.restore(); }
  // de la queue vers le cou : chaque tranche recouvre la precedente, les boucles passent l'une sur l'autre
  for (let i = N - 2; i >= 0; i--) {
    const f = F[i];
    if (i === 34 || i === 92) leg(i, false, i + 2);
    const b = bands[Math.round((f.d / 0.8 + 1) / 2 * (ROLLS - 1))], px = TR / f.w, L = STEP * K + 2.4;
    const sx = ((-f.u * TR) % (UNIT * 4) + UNIT * 4) % (UNIT * 4);
    g.save(); g.translate(f.x, f.y); g.rotate(f.a);
    g.drawImage(b, sx, 0, Math.min(L * px, TILE - sx), TR * 2, -L / 2, -f.w, L, f.w * 2);
    if (i % 3 === 0 && i > 8 && i < N - 4) {   // crete de flammes
      const z = f.w / 25 * (i % 2 ? 0.92 : 1.22), s = f.d / 0.8;
      g.translate(0, -f.d * f.w * 0.94); g.rotate((0.42 + 0.1 * Math.sin(t * 3 - i * 0.22)) * s); g.scale(z * 0.78, z * 0.8 * (0.35 + 0.65 * Math.abs(s)) * (s < 0 ? -1 : 1)); put(fin(false), 68, 25);
    }
    g.restore();
    if (i === 30 || i === 88) leg(i, true, i);
  }
  // tete
  const h = F[1], s = turn(F[2]), hz = 0.74 * K;
  g.save(); g.translate(h.x, h.y); g.rotate(h.a + Math.sin(t * 1.1) * 0.05); g.scale(hz, hz * s);
  const hair = (n, len, w, cols, ph) => {   // criniere au vent
    const fills = cols.map(c => lin(g, 10, 0, -len, 0, c));
    for (let j = 0; j < n; j++) {
      const k = (j * 7) % n, f = k / (n - 1), a = (0.5 - f) * 1.5, l = len * (0.72 + (k * 37 % 29) / 100), v = t * 2.3 - k * 0.6 + ph, wv = Math.sin(v) * 9, w2 = Math.sin(v - 1.1) * 20;
      const bx = 2 - Math.sin(f * Math.PI) * 14, by = -36 + f * 62, dx = -Math.cos(a) * l, dy = -Math.sin(a) * l;
      taper(g, [bx, by, bx + dx * 0.35, by + dy * 0.5 - 6, bx + dx * 0.7, by + dy * 0.55 + wv + 8, bx + dx * (1 + gust * 0.25), by + dy * 0.75 + w2 - 4], w, 0.3, 10);
      g.fillStyle = fills[k % fills.length]; g.fill();
    }
  };
  hair(13, 168, 9, [['#3a0418', '#7a0c20', '#b01c22'], ['#4c0620', '#981424', '#d8401e']], 0);
  hair(15, 138, 6.5, [['#8a1020', '#e0301c', '#ffa03a'], ['#a81820', '#ff6a24', '#ffd88a'], ['#701022', '#c82420', '#ff7a2c']], 1.5);
  const whisk = (y0, up, ph, far) => { const a = Math.sin(t * 1.5 + ph) * 16, b = Math.sin(t * 1.5 + ph - 1) * 24; taper(g, [112, y0, 168, y0 + up * 30 + a * 0.4, 128, y0 + up * 84 + a, 40 - gust * 30, y0 + up * 92 + b], 3, 0.3, 18); g.fillStyle = far ? '#b8742a' : '#ffe9a6'; g.fill(); };
  whisk(-22, -1, 2, true);
  g.save(); g.translate(24, 14); g.rotate(open); put(headJaw(), 30, 30); g.restore();
  put(headTop(), HX, HY);
  whisk(-16, 1, 0, false);
  g.globalCompositeOperation = 'lighter'; halo(50, -24, 26 + 5 * Math.sin(t * 2.4), '255,120,30', 0.75); g.globalCompositeOperation = 'source-over';
  g.restore();
  return F;
}

/* ---------- Decor ---------- */
// bruit qui se raccorde a gauche et a droite, pour des nuages sans couture
function noise(px, py, seed) {
  const hash = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7 + seed) * 43758.5453; return n - Math.floor(n); };
  return (u, v) => {
    let s = 0, amp = 0.5, fx = px, fy = py;
    for (let o = 0; o < 5; o++) {
      const X = u * fx, Y = v * fy, i = Math.floor(X), j = Math.floor(Y), a = X - i, b = Y - j, e = a * a * (3 - 2 * a), f = b * b * (3 - 2 * b);
      s += amp * mix(mix(hash(i % fx, j), hash((i + 1) % fx, j), e), mix(hash(i % fx, j + 1), hash((i + 1) % fx, j + 1), e), f);
      amp *= 0.5; fx *= 2; fy *= 2;
    }
    return s;
  };
}
// nuages d'orage : volume eclaire par la lune, et une seconde version eclairee par la foudre
const skies = new Map();   // independants de la taille de l'ecran
function* makeClouds(key, seed, dark, light, thr) {
  const w = 256, h = 128, n = noise(4, 3, seed), D = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { const q = n(x / w, y / h); D[y * w + x] = n((x / w + q * 0.12) % 1, y / h + q * 0.2); } if (y % 4 === 3) yield; }
  const out = [];
  for (const [A, B, op] of [[dark, light, 225], [[70, 60, 130], [236, 232, 255], 235]]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const cx = c.getContext('2d'), im = cx.createImageData(w, h), p = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, d = D[i], up = D[Math.max(0, y - 5) * w + (x + 4) % w], li = clamp(0.28 + (d - up) * 5.5, 0, 1), fade = Math.sin(Math.PI * (y + 0.5) / h), o = i * 4;
      for (let m = 0; m < 3; m++) p[o + m] = mix(A[m], B[m], li);
      p[o + 3] = clamp((d - thr) * 5, 0, 1) * Math.min(1, fade * 1.7) * op;
    }
    cx.putImageData(im, 0, 0); out.push(c); yield;
  }
  skies.set(key, out);
}
// 6 ms par image au plus : l'app reste fluide pendant la fabrication
const work = (function* () { yield* makeBands(); yield* makeClouds('a', 3.1, [24, 10, 44], [255, 140, 84], 0.5); yield* makeClouds('b', 8.7, [38, 10, 42], [255, 120, 60], 0.53); })();
let ready = false;
function prepare() { const end = performance.now() + 6; while (!ready && performance.now() < end) ready = work.next().done; return ready; }
function bank(key, t, sp, y, h, flash) {
  if (!ready) return;
  const [c, l] = skies.get(key), w = Math.max(W * 1.7, 620), x = -((t * sp) % w);
  for (const X of [x, x + w]) if (X < W) { g.globalAlpha = 1; g.drawImage(c, X, y, w + 1, h); if (flash > 0.02) { g.globalAlpha = flash; g.drawImage(l, X, y, w + 1, h); } }
  g.globalAlpha = 1;
}
const moonAt = () => [W * 0.66, H * 0.27, Math.min(W * 0.3, H * 0.2)];
const sky = () => cached('rjSky' + W + 'x' + H, x => {
  x.fillStyle = lin(x, 0, 0, 0, H * 0.84, ['#02030f', '#070a28', '#130d38', '#2c0f46', '#6e1a44', '#d8502c', '#ffbe5c']); x.fillRect(0, 0, W, H);
  for (let i = 0; i < 190; i++) { const y = Math.random() ** 1.6 * H * 0.6, r = Math.random(); x.fillStyle = `rgba(255,${220 + r * 35 | 0},${190 + r * 60 | 0},${0.2 + r * 0.7})`; x.beginPath(); x.arc(Math.random() * W, y, 0.4 + r * r * 0.9, 0, TAU); x.fill(); }
  const [mx, my, R] = moonAt();
  for (const [r, c, a] of [[3.4, '190,50,90', 0.3], [1.9, '230,70,50', 0.4], [1.3, '255,150,90', 0.45]]) { const q = x.createRadialGradient(mx, my, R * 0.6, mx, my, R * r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); x.fillStyle = q; x.fillRect(0, 0, W, H); }
  // lune rousse
  const q = x.createRadialGradient(mx - R * 0.3, my - R * 0.35, R * 0.1, mx, my, R); q.addColorStop(0, '#f09a58'); q.addColorStop(0.45, '#cc4a2a'); q.addColorStop(1, '#7a1424');
  x.save(); x.fillStyle = q; x.beginPath(); x.arc(mx, my, R, 0, TAU); x.fill(); x.clip();
  for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, d = Math.random() * R, r = R * (0.05 + Math.random() * 0.2); const X = mx + Math.cos(a) * d, Y = my + Math.sin(a) * d, c = x.createRadialGradient(X, Y, 0, X, Y, r * 1.6); c.addColorStop(0, `rgba(70,6,20,${0.1 + Math.random() * 0.16})`); c.addColorStop(1, 'rgba(70,6,20,0)'); x.fillStyle = c; x.beginPath(); x.arc(X, Y, r * 1.6, 0, TAU); x.fill(); }
  x.restore();
  // cimes et pagode a contre-jour
  const hz = H * 0.8;
  for (const [b, amp, c] of [[0, 0.17, '#4a1236'], [1, 0.11, '#230a26']]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, hz + 40); for (let i = 0; i <= 60; i++) { const u = i / 60; x.lineTo(u * W, hz - H * amp * Math.abs(Math.sin(u * 5.2 + b * 1.9 + 0.6)) ** 1.5 * (0.6 + 0.4 * Math.sin(u * 13 + b)) - Math.random() * 5); } x.lineTo(W, hz + 40); x.fill(); }
  const cx = W * 0.17, s = Math.min(1.1, W / 390), by = hz - 12;
  for (let k = 0; k < 5; k++) {
    const y = by - k * 23 * s, w = (40 - k * 5.4) * s;
    x.fillStyle = '#120516'; x.fillRect(cx - w * 0.55, y - 20 * s, w * 1.1, 21 * s);
    x.beginPath(); x.moveTo(cx - w * 1.15, y - 19 * s); x.quadraticCurveTo(cx - w * 0.6, y - 20 * s, cx - w * 0.45, y - 28 * s); x.lineTo(cx + w * 0.45, y - 28 * s); x.quadraticCurveTo(cx + w * 0.6, y - 20 * s, cx + w * 1.15, y - 19 * s); x.lineTo(cx + w * 0.9, y - 15 * s); x.lineTo(cx - w * 0.9, y - 15 * s); x.fill();
    x.fillStyle = 'rgba(255,170,70,.85)'; for (const o of [-0.28, 0, 0.28]) x.fillRect(cx + w * o - 1.6 * s, y - 11 * s, 3.2 * s, 6 * s);
  }
  x.fillStyle = '#120516'; x.fillRect(cx - 1.4 * s, by - 158 * s, 2.8 * s, 40 * s);
});
// roue celeste autour de la lune : rayons, perles et les huit trigrammes
const wheel = () => sprite('rjW', 400, 400, x => {
  x.translate(200, 200); x.strokeStyle = '#ffd27a'; x.fillStyle = '#ffd27a';
  for (const [r, w, a] of [[128, 1.6, 0.9], [134, 0.7, 0.7], [176, 1, 0.8], [194, 2, 0.9]]) { x.globalAlpha = a; x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
  for (let i = 0; i < 72; i++) { x.save(); x.rotate(i * TAU / 72); x.globalAlpha = i % 3 ? 0.4 : 0.9; x.lineWidth = i % 3 ? 0.8 : 1.6; x.beginPath(); x.moveTo(0, -178); x.lineTo(0, i % 3 ? -184 : -191); x.stroke(); x.restore(); }
  x.globalAlpha = 0.95; x.lineWidth = 1;
  [7, 3, 5, 1, 0, 4, 2, 6].forEach((b, i) => {
    x.save(); x.rotate(i * TAU / 8);
    for (let j = 0; j < 3; j++) { const y = -146 - j * 9; if (b >> j & 1) x.fillRect(-19, y, 38, 4.4); else { x.fillRect(-19, y, 16, 4.4); x.fillRect(3, y, 16, 4.4); } }
    x.rotate(TAU / 16); x.beginPath(); x.arc(0, -155, 4, 0, TAU); x.fill(); x.beginPath(); x.arc(0, -155, 9, 0, TAU); x.stroke(); x.restore();
  });
});
// vagues a la Hokusai : crete qui s'enroule, ecume en griffes, motif seigaiha
const WP = 190;
const CREST = 'M0 74 C48 76 74 22 128 14 C156 10 170 28 158 42 C152 30 134 30 130 46 C127 62 150 72 190 74';
// une seule vague, repetee sur la largeur
const wave = (i, top, bot, edge) => sprite('rjV' + i, WP, 190, x => {
  const P = path(x, CREST + ' L191 190 L0 190 Z');
  P.fill(lin(x, 0, 10, 0, 190, [top, bot, '#04061a']));
  x.save(); P.clip(); x.strokeStyle = edge; x.lineWidth = 0.9; x.globalAlpha = 0.34;
  for (let r = 0, y = 92; y < 200; y += 11, r++) for (let a = r & 1 ? 19 : 0; a < WP + 38; a += 38) for (const q of [18, 12, 6]) { x.beginPath(); x.arc(a, y + 12, q, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); }
  x.globalAlpha = 0.6; for (let q = 1; q < 5; q++) path(x, `M${22 + q * 9} 80 C${60 + q * 7} ${74 + q * 3} ${82 + q * 5} ${30 + q * 7} ${122 + q} ${22 + q * 5}`).line(edge, 1.1);
  x.restore();
  path(x, CREST).line(edge, 2.4);
  x.fillStyle = '#fff4d8';   // ecume
  for (let q = 0; q < 22; q++) { const u = q / 21, a = -2.2 + u * 3.5, r = 17 + (q % 3) * 3; x.beginPath(); x.arc(142 + Math.cos(a) * r * 1.15, 28 + Math.sin(a) * r * 0.85, 1.3 + (q * 7 % 5) * 0.6, 0, TAU); x.fill(); }
  for (let q = 0; q < 6; q++) { taper(x, [148 + q * 2.4, 16 + q * 4, 160 + q * 2, 14 + q * 5, 166 + q, 22 + q * 5, 164 - q * 1.5, 30 + q * 4.4], 2.8, 0.3, 8); x.fill(); }
});
function sea(i, t, y, sp, z, cols) {
  const c = wave(i, ...cols); g.save(); g.translate(0, y + Math.sin(t * 0.8 + i * 2) * 5); g.scale(z, z);
  for (let x = -(((t * sp) % WP) + WP) % WP; x < W / z; x += WP) g.drawImage(c, x, 0, WP + 0.6, 190);
  g.restore();
}

// eclair ramifie
function bolt(x, y, a, len, w, out) {
  const pts = [[x, y]];
  for (let d = 0; d < len; d += 13) {
    a = mix(a + rand(-0.55, 0.55), Math.PI / 2, 0.14); x += Math.cos(a) * 13; y += Math.sin(a) * 13; pts.push([x, y]);
    if (w > 1 && Math.random() < 0.17) bolt(x, y, a + (Math.random() < 0.5 ? -1 : 1) * rand(0.5, 1), len * rand(0.2, 0.4), w * 0.5, out);
  }
  out.push({ pts, w }); return out;
}

/* ---------- Scene ---------- */
export const ryujin = {
  max: 26,
  // braises
  spawn: (p, first) => Object.assign(p, { x: rand(0, W), y: first ? rand(0, H) : H + 10, r: rand(1.2, 3), v: rand(16, 46), ph: rand(0, 6.3), a: rand(0.5, 1) }),
  update: (p, dt, t) => { p.y -= p.v * dt; p.x += (Math.sin(t * 1.3 + p.ph) * 16 + 8 + gust * 90) * dt; return p.y > -10 && p.x < W + 20; },
  draw: p => { g.globalCompositeOperation = 'lighter'; halo(p.x, p.y, p.r * 3, '255,150,50', p.a); g.globalCompositeOperation = 'source-over'; },
  st: null,
  // toucher le fond : le dragon fonce vers le doigt et crache le feu
  tap(x, y, t) { const s = this.st; if (!s) return; s.tgt = [x, y]; s.tgtT = t + 5; s.want = t; s.next = Math.min(s.next, Math.max(s.last + 4, t + 0.1)); },
  // la perle mene la danse, la tete la poursuit, le corps suit exactement le chemin de la tete
  step(s, dt, t, K) {
    const free = t >= s.tgtT, [tx, ty] = free ? [W * (0.5 + 0.42 * Math.sin(t * 0.43)), H * (0.47 + 0.27 * Math.sin(t * 0.31 + 1.2))] : s.tgt;
    const e = 1 - Math.exp(-dt * 2.2); s.px += (tx - s.px) * e; s.py += (ty - s.py) * e;
    // toujours hors de portee de la gueule
    const mx = s.x + Math.cos(s.a) * 70 * K, my = s.y + Math.sin(s.a) * 70 * K, m = Math.hypot(s.px - mx, s.py - my) || 1, far = 62 * K;
    if (m < far) { const q = (far - m) * Math.min(1, dt * 7) / m; s.px += (s.px - mx) * q + Math.cos(s.a) * (far - m) * dt * 3; s.py += (s.py - my) * q + Math.sin(s.a) * (far - m) * dt * 3; }
    let da = Math.atan2(s.py - s.y, s.px - s.x) - s.a; da = Math.atan2(Math.sin(da), Math.cos(da));
    if (s.want && (Math.abs(da) < 0.4 || t > s.want + 2.5)) { s.fire = t; s.want = 0; }
    const out = s.x < 30 || s.x > W - 30 || s.y < 60 || s.y > H * 0.82, lim = out ? 1.7 : free ? 0.95 : 1.25;
    s.w += (clamp(da * 1.4, -lim, lim) + Math.sin(t * 1.5) * 0.42 - s.w) * Math.min(1, dt * 3.5);
    s.a += s.w * dt;
    const v = (84 + (free ? 0 : 26) + gust * 70) * K;
    s.x += Math.cos(s.a) * v * dt; s.y += Math.sin(s.a) * v * dt;
    const l = s.hist[s.hist.length - 1];
    if (Math.hypot(s.x - l[0], s.y - l[1]) > 3) { s.hist.push([s.x, s.y]); if (s.hist.length > 420) s.hist.shift(); }
  },
  spine(s, K) {
    const pts = [[s.x, s.y]], gap = STEP * K; let [x, y] = pts[0], need = gap;
    for (let i = s.hist.length - 1; i >= 0 && pts.length < LEN; i--) {
      const [bx, by] = s.hist[i]; let d = Math.hypot(bx - x, by - y);
      while (d >= need && pts.length < LEN) { x += (bx - x) * need / d; y += (by - y) * need / d; pts.push([x, y]); d -= need; need = gap; }
      need -= d; x = bx; y = by;
    }
    return pts;
  },
  back(t) {
    const dt = Math.min(0.05, Math.max(0, t - (this.lt ?? t))), K = clamp(W / 390, 0.85, 1.5); this.lt = t;
    if (!this.st) {
      const x = W * 0.24, y = H + 40;   // il attend sous la mer, puis surgit des vagues
      this.st = { x, y, a: -1.25, w: 0, px: W * 0.6, py: H * 0.4, hist: [[x - 260 * K, y + 800 * K], [x, y]], tgt: null, tgtT: -1e9, fire: -9, want: 0, next: t + 0.9, last: -9, bolts: null, sparks: [], n: 0 };
    }
    const s = this.st, n = s.n++, on = n > 7 && prepare(); if (on) this.step(s, dt, t, K);
    // foudre : rare et douce, jamais en rafale ; aucune si les mouvements sont reduits
    if (t > s.next) { s.last = t; s.next = t + rand(8, 15); s.bolts = calm.matches ? null : bolt(rand(W * 0.1, W * 0.9), -10, Math.PI / 2, H * rand(0.5, 0.75), 2.6, []); }
    const age = t - s.last, flash = s.bolts && age < 1.1 ? Math.min(1, age * 14) * Math.exp(-age * 4) : 0;

    g.drawImage(sky(), 0, 0, W, H);
    const [mx, my, R] = moonAt();
    if (n > 1) { g.globalCompositeOperation = 'lighter'; g.save(); g.translate(mx, my); g.rotate(t * 0.035); g.globalAlpha = 0.5 + 0.12 * Math.sin(t * 0.7); g.drawImage(wheel(), -R * 1.72, -R * 1.72, R * 3.44, R * 3.44); g.restore(); g.globalCompositeOperation = 'source-over'; }
    bank('a', t, 5, H * 0.02, H * 0.5, flash * 0.8);
    if (flash > 0.02) {
      g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
      for (const [w, c, a] of [[9, '#6a4cff', 0.28], [3.4, '#c8b4ff', 0.7], [1.3, '#ffffff', 1]]) for (const b of s.bolts) { g.globalAlpha = a * Math.min(1, flash * 1.6); g.strokeStyle = c; g.lineWidth = w * b.w / 2.6; g.beginPath(); b.pts.forEach(p => g.lineTo(p[0], p[1])); g.stroke(); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    bank('b', t, 11, H * 0.4, H * 0.42, flash * 0.6);
    if (n > 6) sea(0, t, H * 0.755, -9, 0.72, ['#3c1a52', '#1a0c34', '#e08a4a']);

    // dragon
    const burn = t - s.fire, breath = burn > 0 && burn < 1.5, open = breath ? 0.42 : 0.12 + 0.07 * Math.sin(t * 0.9);
    const F = on && drawDragon(this.spine(s, K), t, open, K);
    // perle sacree
    const { px, py } = s; g.globalCompositeOperation = 'lighter';
    halo(px, py, 88 + 8 * Math.sin(t * 2), '255,130,60', 0.5); halo(px, py, 40, '255,220,170', 0.6);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(sprite('rjP', 32, 32, x => { const q = x.createRadialGradient(11, 10, 0, 16, 16, 14); q.addColorStop(0, '#fff'); q.addColorStop(0.5, '#fff2cc'); q.addColorStop(0.85, '#ffb464'); q.addColorStop(1, '#c85ab0'); x.fillStyle = q; x.beginPath(); x.arc(16, 16, 13, 0, TAU); x.fill(); }), px - 16, py - 16, 32, 32);
    // souffle de feu et poussiere d'or
    if (F && dt) {
      const h = F[1], sg = h.d < 0 ? -1 : 1, hz = 0.74 * K, c = Math.cos(h.a), q = Math.sin(h.a), ox = h.x + (c * 100 - q * 20 * sg) * hz, oy = h.y + (q * 100 + c * 20 * sg) * hz;
      if (breath) for (let k = dt * 130; k > Math.random(); k--) { const a = h.a + 0.2 * sg + rand(-0.2, 0.2), v = rand(210, 360); s.sparks.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: rand(0.5, 0.95), r: rand(10, 18) * K, f: 1 }); }
      if (Math.random() < dt * 26) { const a = rand(0, TAU); s.sparks.push({ x: px + Math.cos(a) * 12, y: py + Math.sin(a) * 9, vx: rand(-10, 10), vy: rand(-46, -20), l: 0, m: rand(0.4, 0.8), r: rand(6, 11), f: 1 }); }
      if (Math.random() < dt * 16) { const b = F[Math.random() * F.length | 0]; s.sparks.push({ x: b.x + rand(-12, 12), y: b.y + rand(-12, 12), vx: rand(-8, 8), vy: rand(8, 26), l: 0, m: rand(0.9, 1.8), r: rand(2, 4.5), f: 0 }); }
    }
    g.globalCompositeOperation = 'lighter';
    s.sparks = s.sparks.filter(p => {
      p.l += dt; const k = p.l / p.m; if (k >= 1) return false;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.f) { p.vy -= 60 * dt; halo(p.x, p.y, p.r * (0.7 + 2.4 * k), k < 0.3 ? '255,226,150' : k < 0.6 ? '255,130,36' : '210,40,26', (1 - k) * 0.42); } else halo(p.x, p.y, p.r, '255,210,110', Math.sin(k * Math.PI));
      return true;
    });
    g.globalCompositeOperation = 'source-over';
    // la mer passe devant
    if (n > 4) sea(1, t, H * 0.82, 16, 0.9, ['#5a1c4a', '#1c0c3a', '#ffb45a']);
    if (n > 2) sea(2, t, H * 0.885, -26, 1.15, ['#2c1450', '#0c0a2c', '#ffdc96']);
  },
};
