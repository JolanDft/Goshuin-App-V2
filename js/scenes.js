/* Treize scènes : les quatre saisons, Sumi-e, Hotaru, Ajisai, Tanabata, Yozakura, Matsuri, Neo Tokyo, Fuji-san et Okinawa.
   Règles communes : un seul vent (`wind`) pousse les branches ET ce qui en tombe ; ce qui tombe se pose (sol, eau) puis s'efface ;
   le décor fixe est peint une seule fois (`fond`, `sprite`), seul ce qui bouge est repeint. Le bas porte le sujet, le milieu reste calme pour le texte. */
import { g, W, H, gust, cached, sprite } from './seasons.js';
import { fond, lin, glow, ridge, halo, spark, twinkle, rnd, rr } from './regions.js';

const TAU = Math.PI * 2, { sin, cos, min, max, abs, PI, exp, round, floor } = Math;
const pick = a => a[Math.floor(Math.random() * a.length)];
const wind = t => sin(t * 0.5) * 0.5 + sin(t * 1.27 + 1) * 0.25 + gust * 2.4;
// décor fixe qu'on repose soi-même (il bouge un peu), quand `fond` le poserait tel quel
const calque = (key, fn) => cached(key + W + 'x' + H, fn);
// suite de nombres fixe : un sprite est toujours dessiné pareil
const dice = s => { let i = s * 97.3; const f = () => rnd(i++); f.r = (a, b) => a + f() * (b - a); f.of = a => a[Math.floor(f() * a.length)]; return f; };
// image posée par un point d'accroche, tournée autour
const hang = (s, x, y, ax, ay, a, k = 1) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.drawImage(s, -ax, -ay, s.w, s.h); g.restore(); };
const disc = (x, cx, cy, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
const oval = (x, cx, cy, a, b, c, r = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, a, b, r, 0, TAU); x.fill(); };
const poly = (x, pts, c) => { x.fillStyle = c; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); };
const line = (x, pts, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); };
const light = (x, y, r, col, a) => { g.globalAlpha = max(0, min(1, a)); g.drawImage(halo(col), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
// relief fractal : montagnes et cimes
function crag(x, y, amp, seed, fill, rough = 0.52, bottom = H) {
  const N = 128, h = new Float32Array(N + 1); let s = seed * 50; const r = () => rnd(s++) * 2 - 1;
  h[0] = r() * 0.4; h[N] = r() * 0.4;
  for (let st = N, a = 1; st > 1; st /= 2, a *= rough) for (let i = st / 2; i < N; i += st) h[i] = (h[i - st / 2] + h[i + st / 2]) / 2 + r() * a * 0.5;
  const pts = [...h].map((v, i) => [i / N * (W + 10) - 5, y - amp * v]);
  poly(x, [[-5, bottom], ...pts, [W + 5, bottom]], fill); return pts;
}
// masse de feuillage ou de fleurs : boules éclairées par le haut
function crown(x, cx, cy, w, h, n, cols, d) {
  const B = Array.from({ length: n }, () => { const a = d() * TAU, q = d() ** 0.5; const lo = max(0, sin(a)); return [cx + cos(a) * q * w, cy + sin(a) * q * h * (1 - lo * 0.4), d.r(0.16, 0.34) * min(w, h) * 1.25 * (1 - lo * 0.35)]; }).sort((a, b) => b[1] - a[1]);
  const L = cols.length, tone = v => cols[min(L - 1, max(0, Math.floor(v * L)))];
  oval(x, cx, cy, w * 0.8, h * 0.62, tone(0.7));
  B.forEach(([px, py, r]) => {
    const v = (py - cy + h) / (2 * h); disc(x, px, py, r, tone(v + 0.3));
    // petites touches : claires en haut à gauche de chaque boule, sombres dessous, et un bord irrégulier
    const T = cols.map(() => []);
    for (let i = 0, m = min(70, round(14 + r * 1.6)); i < m; i++) { const a = d() * TAU, q = d() ** 0.45 * r * 1.06, u = v + 0.12 + sin(a) * 0.32 + cos(a) * 0.1 + d.r(-0.2, 0.2), z = max(0.8, r * d.r(0.07, 0.15)); T[min(L - 1, max(0, Math.floor(u * L)))].push([px + cos(a) * q, py + sin(a) * q, z, a]); }
    T.forEach((l, k) => { if (!l.length) return; x.fillStyle = cols[k]; x.beginPath(); l.forEach(([a, b, z, o]) => { x.moveTo(a + cos(o) * z * 1.3, b + sin(o) * z * 1.3); x.ellipse(a, b, z * 1.3, z, o, 0, TAU); }); x.fill(); });
  });
}
const stars = (x, n, y1, a = 0.8) => { for (let i = 0; i < n; i++) disc(x, Math.random() * W, Math.random() ** 1.3 * y1, rr(0.35, 1.05), `rgba(255,255,255,${rr(0.15, a)})`); };
// reflet du décor déjà peint au-dessus de la ligne d'eau
function mirror(x, y, h, a, squash = 1) {
  const c = x.canvas, k = c.width / W, t = document.createElement('canvas'); t.width = c.width; t.height = h * k;
  const q = t.getContext('2d'); q.translate(0, h * k); q.scale(1, -1); q.drawImage(c, 0, (y - h / squash) * k, c.width, h / squash * k, 0, 0, c.width, h * k);
  x.save(); x.globalAlpha = a; for (let r = 0; r < h; r += 2) { x.globalAlpha = a * (1 - (r / h) ** 2.2); const o = sin(r * 0.9) * (0.4 + r * 0.018) + sin(r * 0.23) * (r * 0.012); x.drawImage(t, 0, r * k, c.width, 2 * k, o, y + r, W, 2.2); } x.restore();
}
// éclats qui glissent sur l'eau
function shimmer(t, y0, y1, n, col, a) {
  g.fillStyle = `rgb(${col})`;
  for (let i = 0; i < n; i++) { const u = rnd(i + 3), y = y0 + u * u * (y1 - y0), s = 0.35 + u, k = sin(t * (0.5 + rnd(i) * 0.7) + i * 2.1); if (k < 0.05) continue; g.globalAlpha = a * k; g.fillRect((rnd(i + 90) * (W + 80) + t * 5 * s) % (W + 80) - 40, y, (14 + rnd(i + 40) * 38) * s, 0.8 + s * 0.7); }
  g.globalAlpha = 1;
}

/* ---------- Ce qui tombe : pétales, feuilles, neige ---------- */
// `ground(z)` : hauteur où ça se pose, selon la distance ; `drift` : sur l'eau, ça continue de glisser
function falling({ n, img, size, vy, tumble = 1, ground, drift = 0, from = [-0.15, 1.05] }) {
  return {
    max: n,
    // un toucher en décroche une poignée
    tap(x, y) { this.more?.(Array.from({ length: 12 }, () => Object.assign(this.spawn({}, true), { x: x + rr(-22, 22), y: y + rr(-18, 12) }))); },
    spawn(p, first) {
      const z = pick([0.55, 0.55, 0.8, 0.8, 1.15, 1.5]);
      return Object.assign(p, { z, x: rr(W * from[0], W * from[1]), y: first ? rr(-20, H * 0.8) : rr(-70, -14), k: Math.floor(Math.random() * img.n), s: rr(...size) * z, vy: rr(...vy) * (0.55 + z * 0.45), rot: rr(0, TAU), vr: rr(-1.3, 1.3) * tumble, fl: rr(0, TAU), vf: rr(1.1, 2.4) * tumble, ph: rr(0, TAU), rest: 0, gy: ground ? ground(z) + rr(-12, 12) : H + 30 });
    },
    update(p, dt, t) {
      if (p.rest) { p.rest += dt; p.x += drift * p.z * dt; return p.rest < 3.5; }
      const w = wind(t - p.x * 0.0016);
      p.y += p.vy * (1 + 0.28 * sin(p.fl)) * dt; p.x += (w * 26 + sin(t * 1.1 + p.ph) * 15) * p.z * dt;
      p.rot += p.vr * dt; p.fl += p.vf * dt;
      if (p.y > p.gy) { if (!ground) return false; p.rest = dt; }
      return p.x > -60 && p.x < W + 60;
    },
    draw(p) {
      const a = p.rest ? max(0, 1 - max(0, p.rest - 2) / 1.5) : 1, sp = img(p.k), c = p.rest ? 0.42 : cos(p.fl);
      g.globalAlpha = a * (p.z < 0.7 ? 0.6 : 0.95);
      g.save(); g.translate(p.x, p.y); if (p.rest) g.scale(1, 0.42); g.rotate(p.rot); g.scale(p.rest ? 1 : abs(c) < 0.16 ? 0.16 : c, 1); g.drawImage(sp, -p.s, -p.s, p.s * 2, p.s * 2); g.restore(); g.globalAlpha = 1;
    },
  };
}
export { falling, imgs, TAU, dice, disc, oval, poly, line, light, crown, pick, greenLeaf, crag, mirror, wagasa, shimmer };   // repris par scenes2.js
const imgs = (n, f) => Object.assign(f, { n });
const PINK = [['#fff1f5', '#f9b9cd'], ['#ffe6ee', '#f29ab8'], ['#fff7f8', '#f7cbd8']];
const petalPath = (x, r) => { x.beginPath(); x.moveTo(0, r * 0.95); x.bezierCurveTo(-r * 0.85, r * 0.35, -r * 0.75, -r * 0.8, -r * 0.16, -r * 0.92); x.lineTo(0, -r * 0.7); x.lineTo(r * 0.16, -r * 0.92); x.bezierCurveTo(r * 0.75, -r * 0.8, r * 0.85, r * 0.35, 0, r * 0.95); };
const petal = imgs(3, k => sprite('scP' + k, 32, 32, x => { x.translate(16, 16); x.fillStyle = lin(x, 14, -14, [[0, PINK[k][1]], [0.55, PINK[k][0]], [1, PINK[k][1]]]); petalPath(x, 15); x.fill(); }));
const bloom = (x, cx, cy, r, rot, c) => { const z = r * 1.2; x.save(); x.translate(cx, cy); x.rotate(rot); x.drawImage(sprite('scBl' + c[0] + c[1], 48, 48, q => bloomPath(q, 24, 24, 20, 0, c)), -z, -z, z * 2, z * 2); x.restore(); };
function bloomPath(x, cx, cy, r, rot, [c0, c1]) {
  x.save(); x.translate(cx, cy); x.rotate(rot);
  for (let i = 0; i < 5; i++) { x.save(); x.rotate(i * TAU / 5); x.translate(0, -r * 0.52); x.fillStyle = lin(x, r * 0.5, -r * 0.5, [[0, c1], [0.7, c0]]); petalPath(x, r * 0.56); x.fill(); x.restore(); }
  disc(x, 0, 0, r * 0.17, '#e0668f');
  for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.3; line(x, [[0, 0], [cos(a) * r * 0.36, sin(a) * r * 0.36]], 'rgba(224,102,143,.7)', r * 0.04); disc(x, cos(a) * r * 0.38, sin(a) * r * 0.38, r * 0.055, '#f7cf6a'); }
  x.restore();
}
// rangée de cerisiers au loin
function cherryRow(x, y, n, s, cols, bark, d) { for (let i = 0; i < n; i++) { const cx = (i + d.r(0.2, 0.8)) * W / n, k = s * d.r(0.8, 1.25); poly(x, [[cx - k * 0.06, y], [cx - k * 0.03, y - k * 0.6], [cx + k * 0.03, y - k * 0.6], [cx + k * 0.07, y]], bark); crown(x, cx, y - k * 0.72, k * 0.72, k * 0.42, 30, cols, d); } }

/* ---------- La branche des quatre saisons : toujours la même, accrochée au bord droit ---------- */
// en fleurs, en feuilles, rougie, puis sous la neige ; dessinée dans un cadre de 320 x 260 où x = 300 est le bord de l'écran
const LIMBS = [
  [[[316, 34], [266, 56], [214, 62], [168, 78], [122, 76]], 11, 2.4],
  [[[212, 62], [184, 98], [176, 138], [148, 178]], 5, 1.2],
  [[[264, 56], [246, 94], [252, 130], [236, 164]], 4.4, 1.1],
  [[[170, 77], [140, 100], [112, 110], [84, 136]], 3.6, 1],
  [[[216, 62], [190, 44], [160, 38], [130, 42]], 3.4, 1],
  [[[124, 76], [98, 68], [70, 74]], 2.4, 0.9],
  [[[177, 136], [192, 162], [190, 190]], 2.2, 0.8],
  [[[150, 175], [130, 188], [118, 210]], 1.7, 0.7],
  [[[247, 92], [224, 106], [212, 128]], 2, 0.8],
  [[[112, 110], [94, 104], [70, 106]], 1.7, 0.7],
];
const GROUP = [[0, 3, 4, 5, 9], [1, 6, 7], [2, 8]], PIVOT = [[300, 40], [212, 62], [264, 56]];
// courbe souple passant par les points : [x, y, angle, avancée, épaisseur]
function spline(p, w0, w1) {
  const o = [], n = p.length - 1;
  for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) { const u = k / 12, a = p[max(0, i - 1)], b = p[i], c = p[i + 1], e = p[min(n, i + 2)], f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * u ** 3); o.push([f(0), f(1)]); }
  o.push(p[n]); return o.map(([a, b], i) => { const q = o[min(o.length - 1, i + 1)], r = o[max(0, i - 1)], u = i / (o.length - 1); return [a, b, Math.atan2(q[1] - r[1], q[0] - r[0]), u, w0 + (w1 - w0) * u ** 0.8]; });
}
function limb(x, S, [dark, lite]) {
  const side = (k, m) => S.map(([a, b, r, , w]) => [a - sin(r) * w * k * m, b + cos(r) * w * k * m]);
  poly(x, [...side(0.5, 1), ...side(0.5, -1).reverse()], dark); disc(x, S[S.length - 1][0], S[S.length - 1][1], S[S.length - 1][4] / 2, dark);
  // lumière sur le dessus : la branche va vers la gauche, son dessus est du côté +
  for (let i = 1; i < S.length; i++) { const [a, b, r, , w] = S[i], [c, e, q, , v] = S[i - 1]; if (w > 1.3) line(x, [[c - sin(q) * v * 0.24, e + cos(q) * v * 0.24], [a - sin(r) * w * 0.24, b + cos(r) * w * 0.24]], lite, w * 0.22); }
  for (let i = 3; i < S.length; i += 5) { const [a, b, r, , w] = S[i]; if (w > 4) line(x, [[a - sin(r) * w * 0.4, b + cos(r) * w * 0.4], [a + sin(r) * w * 0.1, b - cos(r) * w * 0.1]], 'rgba(20,8,8,.28)', 0.9); }
}
const BARK = { sakura: ['#5d3f3a', '#a27c70'], natsu: ['#4d3a26', '#98794e'], aki: ['#1c0d08', '#7a3a1e'], fuyu: ['#4a5566', '#8c9bb0'] };
const greenLeaf = (x, a, b, l, r, c) => { x.save(); x.translate(a, b); x.rotate(r); x.fillStyle = lin(x, -l * 0.3, l * 0.3, [[0, c[0]], [0.5, c[1]], [0.52, c[2]], [1, c[2]]]); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * 0.22, -l * 0.34, l * 0.68, -l * 0.3, l, 0); x.bezierCurveTo(l * 0.68, l * 0.3, l * 0.22, l * 0.34, 0, 0); x.fill(); line(x, [[l * 0.04, 0], [l * 0.9, 0]], 'rgba(236,255,200,.5)', 0.7); x.restore(); };
const tsubaki = (x, a, b, r, d) => { for (let k = 0; k < 6; k++) { const an = k * TAU / 6 + d(), q = x.createRadialGradient(a, b, 1, a + cos(an) * r * 0.5, b + sin(an) * r * 0.5, r * 0.8); q.addColorStop(0, '#8e1226'); q.addColorStop(0.55, '#cf2a40'); q.addColorStop(1, '#ec5a66'); oval(x, a + cos(an) * r * 0.5, b + sin(an) * r * 0.5, r * 0.62, r * 0.54, q, an); } disc(x, a, b, r * 0.3, '#f6c44a'); for (let k = 0; k < 9; k++) disc(x, a + cos(k * 0.7) * r * 0.22, b + sin(k * 0.7) * r * 0.22, r * 0.08, '#fff0b8'); };
// ce que porte la branche ; S = points des rameaux du groupe
const SPOTS = (S, gap, from) => S.flatMap(l => { const o = []; let last = null; l.forEach(p => { if (p[3] < (p[4] > 4 ? 0.5 : from)) return; if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > gap) { o.push(p); last = p; } }); o.push(l[l.length - 1]); return o; });
const DRESS = {
  sakura(x, S, d) {
    const P = SPOTS(S, 13, 0.3);
    P.forEach(([a, b]) => { for (let i = 0; i < 3; i++) disc(x, a + d.r(-9, 9), b + d.r(-6, 9), d.r(4, 7.5), 'rgba(236,146,178,.34)'); });
    P.forEach(([a, b], i) => { if (i % 4 === 1) { greenLeaf(x, a, b, d.r(10, 14), d.r(1.8, 3.6), ['#c98a6a', '#b06a52', '#9a5644']); } if (i % 3) return; const q = a + d.r(-9, 9), y = b + d.r(12, 19); line(x, [[a, b], [q, y]], '#9a8a52', 1); oval(x, q, y + 3, 2.7, 4.2, '#ec86a8'); oval(x, q - 0.7, y + 2, 1, 2, '#ffd0de'); });
    P.forEach(([a, b]) => { for (let i = 0; i < 2; i++) bloom(x, a + d.r(-10, 10), b + d.r(-8, 9), d.r(6.5, 11), d.r(0, 6), d.of(PINK)); });
  },
  natsu(x, S, d) {
    const C = [['#a9d860', '#7fbe45', '#5fa238'], ['#8ccb52', '#5fa83c', '#478c33'], ['#6db246', '#468f38', '#33762f'], ['#c6e67a', '#97cc52', '#74b040']];
    const L = SPOTS(S, 9, 0.18).flatMap(p => [0, 1, 2].map(i => [p[0] + d.r(-3, 3), p[1] + d.r(-3, 3), d.r(13, 21), p[2] + (i - 1) * 0.95 + d.r(-0.35, 0.35), d.of([2, 2, 1, 1, 0, 3])]));
    L.sort((a, b) => (b[4] === 2) - (a[4] === 2)).forEach(([a, b, l, r, k]) => greenLeaf(x, a, b, l, r, C[k]));
  },
  aki(x, S, d) {
    const P = SPOTS(S, 11, 0.22);
    P.forEach(([a, b]) => mapleAt(x, a + d.r(-11, 11), b + d.r(-5, 12), d.r(8, 11), PI + d.r(-0.8, 0.8), 5));
    P.forEach(([a, b]) => { for (let i = 0; i < 2; i++) { const px = a + d.r(-13, 13), py = b + d.r(2, 15); line(x, [[a, b], [px, py - 6]], 'rgba(150,50,20,.8)', 0.8); mapleAt(x, px, py, d.r(9, 14), PI + d.r(-0.75, 0.75), Math.floor(d() * 5)); } });
  },
  fuyu(x, S, d) {
    // fleurs sous la neige, puis la neige : épaisse sur les grosses branches, un filet sur les rameaux
    const P = SPOTS(S, 34, 0.45);
    P.forEach(([a, b], i) => { for (let k = 0; k < 3; k++) greenLeaf(x, a, b, d.r(13, 18), d.r(0.5, 2.8) + (k - 1) * 0.9, ['#5f9a7c', '#2f6a50', '#1f4c3c']); });
    S.forEach(l => { const top = (p, k) => [p[0] - sin(p[2]) * 0, p[1] - p[4] * 0.32 - k], sn = l.filter(p => p[3] > 0.02), h = p => (1.6 + p[4] * 0.55) * (0.72 + 0.4 * sin(p[0] * 0.21) + 0.2 * sin(p[0] * 0.53)); const flat = sn.filter(p => abs(cos(p[2])) > 0.42); for (let i = 1; i < flat.length; i++) { if (Math.hypot(flat[i][0] - flat[i - 1][0], flat[i][1] - flat[i - 1][1]) > 9) continue; const a = flat[i - 1], b = flat[i]; line(x, [top(a, 0), top(b, 0)], '#c3d2e4', h(a) + 1.4); } for (let i = 1; i < flat.length; i++) { if (Math.hypot(flat[i][0] - flat[i - 1][0], flat[i][1] - flat[i - 1][1]) > 9) continue; const a = flat[i - 1], b = flat[i]; line(x, [top(a, h(a) * 0.4), top(b, h(b) * 0.4)], '#ffffff', h(a)); } });
    P.filter((_, i) => i % 2 === 0).forEach(([a, b]) => { const r = d.r(9.5, 12.5), px = a + d.r(-3, 3), py = b + 5; tsubaki(x, px, py, r, d); oval(x, px - 1, py - r * 0.78, r * 0.72, r * 0.3, '#c9d7e8'); oval(x, px - 1, py - r * 0.88, r * 0.7, r * 0.28, '#fff'); });
  },
};
const rameau = (k, i) => sprite('scR' + k + i, 320, 260, x => { x.lineJoin = 'round'; const d = dice(31 + i * 7 + k.charCodeAt(0)), S = GROUP[i].map(n => spline(...LIMBS[n])); S.forEach(l => limb(x, l, BARK[k])); DRESS[k](x, S, d); });
const pivot = ([a, b], r) => { g.translate(a, b); g.rotate(r); g.translate(-a, -b); };
function branche(k, t, more) {
  const z = min(1.08, W / 385);
  g.save(); g.translate(W - 300 * z, 6); g.scale(z, z); pivot(PIVOT[0], wind(t) * 0.012);
  // les rameaux qui pendent suivent le vent avec un temps de retard
  [2, 1, 0].forEach(i => { g.save(); if (i) pivot(PIVOT[i], wind(t - 0.3 * i) * 0.035 + sin(t * 1.25 + i * 2.1) * 0.012); g.drawImage(rameau(k, i), 0, 0, 320, 260); if (more) more(i); g.restore(); });
  g.restore();
}

/* ---------- Printemps : rivière couverte de pétales ---------- */
export const sakura = {
  ...falling({ n: 30, img: petal, size: [5, 8], vy: [26, 44], ground: z => H * (0.72 + z * 0.17), drift: 9, from: [-0.1, 1.15] }),
  back(t) {
    fond('scSa', x => {
      const d = dice(1);
      x.fillStyle = lin(x, 0, H * 0.64, [[0, '#fcf0f3'], [0.4, '#fbe2eb'], [0.8, '#fdeee9'], [1, '#fff6ea']]); x.fillRect(0, 0, W, H);
      glow(x, W * 0.26, H * 0.5, 230, '255,250,232', 0.9);
      ridge(x, H * 0.565, 34, 4, 0.6, lin(x, H * 0.52, H * 0.62, [[0, '#e6d6e4'], [1, '#f8e8ec']]));
      ridge(x, H * 0.6, 22, 5, 2.4, lin(x, H * 0.57, H * 0.64, [[0, '#dccbdc'], [1, '#f6e2e8']]));
      cherryRow(x, H * 0.635, 9, 46, ['#fdeaf0', '#fadbe5', '#f3c6d6'], '#a88a92', d);
      x.fillStyle = lin(x, H * 0.6, H * 0.66, [[0, 'rgba(255,244,244,0)'], [1, 'rgba(255,244,240,.85)']]); x.fillRect(0, H * 0.6, W, H * 0.06);
      cherryRow(x, H * 0.7, 4, 104, ['#ffeef3', '#fbd3e0', '#f5b9cd', '#e99ab6'], '#7c5a5e', d);
      // berge en herbe, puis la rivière qui prend la couleur des arbres
      ridge(x, H * 0.705, 7, 5, 1, lin(x, H * 0.69, H * 0.76, [[0, '#d3e0b6'], [1, '#a9c48e']]));
      for (let i = 0; i < 260; i++) { const px = d() * W, py = H * d.r(0.705, 0.745); oval(x, px, py, d.r(1, 2.4), 0.9, d.of(['#f9c6d6', '#fde0e8', '#8fb074'])); }
      x.fillStyle = lin(x, H * 0.745, H, [[0, '#e9cbd8'], [0.3, '#e3d5e6'], [1, '#c9d8ea']]); x.fillRect(0, H * 0.745, W, H);
      mirror(x, H * 0.745, H * 0.2, 0.4, 1.4);
      x.fillStyle = lin(x, H * 0.735, H * 0.765, [[0, 'rgba(110,130,90,0)'], [0.4, 'rgba(110,130,90,.45)'], [1, 'rgba(110,130,90,0)']]); x.fillRect(0, H * 0.735, W, H * 0.03);
    });
    shimmer(t, H * 0.76, H, 22, '255,255,255', 0.6);
    // tapis de pétales portés par le courant (hanaikada)
    for (let i = 0; i < 8; i++) {
      const u = (i + 0.5) / 8, s = 0.4 + u * 0.95, y = H * (0.77 + u * 0.215), x = (rnd(i + 5) * (W + 340) + t * (5 + 9 * u)) % (W + 340) - 170;
      const raft = sprite('scR' + (i % 3), 170, 30, q => { const d = dice(20 + i % 3); for (let k = 0; k < 210; k++) { const a = d() * TAU, r = d() ** 0.6; oval(q, 85 + cos(a) * r * 82, 15 + sin(a) * r * 12, d.r(1.6, 3.2), d.r(0.9, 1.6), d.of(['#fbd0de', '#fff0f4', '#f5b2c8', '#fde1ea']), d.r(-0.5, 0.5)); } });
      g.drawImage(raft, x - 85 * s, y - 15 * s + sin(t * 0.9 + i) * 0.8, 170 * s, 30 * s);
    }
    branche('sakura', t);
  },
};

/* ---------- Été : nuages d'orage au loin, rizières où passe le vent ---------- */
const cumulus = (key, w, h, seed) => sprite('scC' + key, w, h, x => {
  const d = dice(seed), B = [], prof = u => 0.3 + 0.62 * exp(-(((u - 0.46) / 0.2) ** 2)) + 0.22 * exp(-(((u - 0.76) / 0.12) ** 2)) + 0.12 * exp(-(((u - 0.18) / 0.1) ** 2));
  for (let i = 0; i < 260; i++) { const u = d.r(0.1, 0.9), k = d() ** 0.8, r = h * d.r(0.06, 0.13) * (1.2 - k * 0.45); B.push([u * w, h * 0.93 - k * prof(u) * h * 0.76 - r * 0.2, r]); }
  for (let i = 0; i < 18; i++) B.push([w * (0.13 + i * 0.0435), h * d.r(0.8, 0.87), h * 0.125]);
  // silhouette dans l'ombre, puis la lumière posée boule par boule, du fond vers l'avant
  B.forEach(([a, b, r]) => disc(x, a, b, r, lin(x, h * 0.1, h * 0.95, [[0, '#eef6fc'], [0.6, '#d3e4f1'], [1, '#b4cde2']])));
  B.sort((a, b) => a[1] - b[1]).forEach(([a, b, r]) => { const q = x.createRadialGradient(a - r * 0.25, b - r * 0.4, 0, a - r * 0.1, b - r * 0.15, r * 0.96), f = 0.92 - max(0, b / h - 0.3) * 0.95; q.addColorStop(0, `rgba(255,255,255,${f})`); q.addColorStop(0.45, `rgba(255,255,255,${f * 0.8})`); q.addColorStop(1, 'rgba(255,255,255,0)'); disc(x, a, b, r, q); const s = x.createRadialGradient(a, b + r * 0.5, 0, a, b + r * 0.6, r * 0.7); s.addColorStop(0, 'rgba(126,168,206,.26)'); s.addColorStop(1, 'rgba(126,168,206,0)'); disc(x, a, b, r, s); });
  // base plate et bleutée
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = lin(x, h * 0.8, h * 0.95, [[0, 'rgba(0,0,0,0)'], [1, '#000']]); x.fillRect(0, h * 0.8, w, h);
});
const sunflower = i => sprite('scF' + i, 110, 250, x => {
  const d = dice(40 + i), top = 52;
  x.strokeStyle = lin(x, top, 250, [[0, '#7fae45'], [1, '#3f7a30']]); x.lineWidth = 5; x.beginPath(); x.moveTo(55, 252); x.quadraticCurveTo(60, 150, 55, top); x.stroke();
  [[205, -1], [168, 1], [134, -1], [104, 1]].forEach(([y, s]) => { x.save(); x.translate(56, y); x.scale(s, 1); x.rotate(-0.3 + d.r(-0.15, 0.15)); x.fillStyle = lin(x, -14, 16, [[0, '#86bd4c'], [1, '#4a8a36']]); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(12, -24, 38, -16, 50, 5); x.bezierCurveTo(30, 13, 12, 13, 0, 0); x.fill(); line(x, [[2, 0], [44, 3]], 'rgba(214,236,160,.55)', 1); x.restore(); });
  x.translate(55, top); x.scale(1, 0.94);
  [[43, '#e89a1c', 0], [38, '#ffcf3a', 0.17]].forEach(([r, c, o]) => { for (let k = 0; k < 18; k++) { x.save(); x.rotate(k * TAU / 18 + o + d.r(-0.05, 0.05)); x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(7.5, -r * 0.62, 0, -r); x.quadraticCurveTo(-7.5, -r * 0.62, 0, 0); x.fill(); x.restore(); } });
  disc(x, 0, 0, 17, '#5a3212'); for (let k = 0; k < 130; k++) { const a = k * 2.39996, r = 1.42 * k ** 0.5; disc(x, cos(a) * r, sin(a) * r, 0.85, k > 70 ? '#a8691f' : '#7a4a18'); }
});
const tuft = (key, h, cols, n = 26, w = 90) => sprite('scT' + key, w, h, x => { const d = dice(key.length * 7 + h); for (let i = 0; i < n; i++) { const a = w * 0.5 + d.r(-w * 0.2, w * 0.2), k = d.r(0.45, 1), b = d.r(-w * 0.34, w * 0.34); x.fillStyle = d.of(cols); x.beginPath(); x.moveTo(a - 1.8, h); x.quadraticCurveTo(a + b * 0.2, h - h * k * 0.6, a + b, h - h * k * 0.97); x.quadraticCurveTo(a + b * 0.3 + 2, h - h * k * 0.55, a + 1.8, h); x.fill(); } });
// carillon de verre (furin) : la cloche et sa bandelette se balancent, chacune à son rythme
function furin(x, y, t) {
  const a = wind(t - 0.5) * 0.1 + sin(t * 1.9) * 0.03;
  g.save(); g.translate(x, y); g.rotate(a);
  g.drawImage(sprite('scFu1', 40, 50, q => {
    line(q, [[20, 0], [20, 14]], '#c0392b', 1);
    const b = q.createRadialGradient(15, 22, 1, 20, 26, 17); b.addColorStop(0, 'rgba(255,255,255,.95)'); b.addColorStop(0.5, 'rgba(206,238,252,.62)'); b.addColorStop(1, 'rgba(120,190,226,.72)');
    q.fillStyle = b; q.beginPath(); q.arc(20, 27, 13.5, PI * 0.82, PI * 2.18); q.quadraticCurveTo(20, 38.5, 9, 35.2); q.fill(); q.strokeStyle = 'rgba(60,130,180,.75)'; q.lineWidth = 0.9; q.stroke();
    // poisson rouge peint sur le verre
    oval(q, 19, 28, 4.6, 2.5, '#e8452c', -0.2); poly(q, [[23, 27], [28.5, 23.5], [28, 30]], '#ff7a4a'); line(q, [[9, 33.5], [15, 32.2]], 'rgba(50,130,190,.6)', 1); line(q, [[25, 33], [31, 33.8]], 'rgba(50,130,190,.6)', 1);
    oval(q, 14, 20.5, 2.2, 3.6, 'rgba(255,255,255,.95)', 0.6);
  }), -20, 0, 40, 50);
  g.translate(0, 34); g.rotate(wind(t - 0.9) * 0.2 + sin(t * 2.3 + 1) * 0.07);
  g.strokeStyle = 'rgba(192,57,43,.9)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, 15); g.stroke(); g.scale(0.72 + 0.28 * cos(t * 1.1), 1);
  g.fillStyle = '#fffdf4'; g.beginPath(); g.roundRect(-5.5, 15, 11, 32, 1); g.fill(); g.fillStyle = '#4a9fd0'; g.fillRect(-5.5, 40, 11, 2.4); g.fillStyle = 'rgba(40,60,90,.55)'; for (let k = 0; k < 4; k++) g.fillRect(-1.6 + k % 2, 20 + k * 4.6, 3.4, 1.4);
  g.restore();
}
export const natsu = {
  max: 9,
  spawn: (p, first) => Object.assign(p, { x: first ? rr(0, W) : -10, y: rr(H * 0.42, H * 0.82), s: rr(3, 5.5), ph: rr(0, 6) }),
  update: (p, dt, t) => { p.x += (15 + wind(t) * 16) * dt; p.y += sin(t * 0.9 + p.ph) * 7 * dt; return p.x < W + 20 && p.x > -30; },
  draw: p => { const s = sprite('scW', 24, 24, x => { for (let i = 0; i < 13; i++) { const a = i * TAU / 13; line(x, [[12, 12], [12 + cos(a) * 9, 12 + sin(a) * 9]], 'rgba(255,255,255,.85)', 0.7); disc(x, 12 + cos(a) * 9, 12 + sin(a) * 9, 0.9, '#fff'); } }); g.globalAlpha = 0.9; g.drawImage(s, p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); g.globalAlpha = 1; },
  back(t) {
    const hz = H * 0.6;
    fond('scNa', x => { x.fillStyle = lin(x, 0, hz, [[0, '#e6f4fb'], [0.16, '#c0e4f6'], [0.45, '#8fcdf0'], [0.8, '#bfe6f5'], [1, '#ecf8f4']]); x.fillRect(0, 0, W, H); });
    // le grand nuage avance très lentement, le petit un peu plus vite
    const A = cumulus('a', 420, 300, 11), B = cumulus('b', 260, 130, 12), k = max(1, W / 420);
    g.drawImage(A, W * 0.36 - 210 * k + sin(t * 0.02) * 26, hz - 268 * k, 420 * k, 300 * k);
    g.globalAlpha = 0.85; g.drawImage(B, (W * 0.75 + t * 2.6) % (W + 300) - 280, H * 0.17, 210, 105); g.globalAlpha = 1;
    fond('scNb', x => {
      const d = dice(2), vx = W * 0.4;
      crag(x, hz - 10, 44, 4, lin(x, hz - 40, hz + 10, [[0, '#7fb2cf'], [1, '#b7d9dc']]), 0.5, hz + 12);
      crag(x, hz + 2, 26, 9, lin(x, hz - 20, hz + 14, [[0, '#5f9c86'], [1, '#86bd8c']]), 0.6, hz + 16);
      x.fillStyle = lin(x, hz, H, [[0, '#c9e58c'], [0.25, '#9fd066'], [0.7, '#6bb24c'], [1, '#3f8a38']]); x.fillRect(0, hz + 6, W, H);
      // rangs de riz en perspective
      for (let q = 0; q < 16; q++) [0, 1].forEach(k => { const m = (q + 0.5) / 16; x.strokeStyle = k ? `rgba(224,246,150,${0.18 + m * 0.3})` : `rgba(46,122,50,${0.16 + m * 0.3})`; x.lineWidth = 0.4 + m * 1.5; x.beginPath(); for (let i = 0; i < 260 * (1.7 - m * 1.2); i++) { const u = (q + d()) / 16, y = hz + 8 + u * (H - hz), s = 0.6 + u * 9, a = d() * W; x.moveTo(a, y); x.lineTo(a + d.r(-0.3, 0.3) * s, y - s); } x.stroke(); });
      // diguettes et chemin qui filent vers le bosquet du sanctuaire
      [0.34, 0.6].forEach(f => { const y = hz + 8 + (H - hz) * f * f; for (let a = -5; a < W; a += 4) { x.fillStyle = `rgba(60,116,54,${d.r(0.2, 0.55)})`; x.fillRect(a, y + d.r(-1, 1), 5, 1.5 + f * d.r(2, 6)); } });
      poly(x, [[vx - 2, hz + 8], [vx + 3, hz + 8], [W * 0.62, H], [W * 0.2, H]], lin(x, hz, H, [[0, '#ede3bb'], [1, '#cdb988']]));
      poly(x, [[vx, hz + 10], [vx + 1, hz + 10], [W * 0.45, H], [W * 0.36, H]], 'rgba(120,170,80,.75)');
      crown(x, vx, hz - 8, 46, 22, 60, ['#6aa860', '#4c8f52', '#357545', '#27603a'], d);
      const T = '#d8412a'; x.fillStyle = T; x.fillRect(vx - 11, hz - 14, 3, 24); x.fillRect(vx + 9, hz - 14, 3, 24); x.fillRect(vx - 13, hz - 9, 27, 2.4); poly(x, [[vx - 18, hz - 19], [vx + 19, hz - 19], [vx + 16, hz - 14], [vx - 15, hz - 14]], T); x.fillStyle = '#3a2620'; x.fillRect(vx - 18, hz - 20.5, 37, 2);
    });
    // le vent se voit : des vagues claires courent sur le riz
    const gu = sprite('scG', 200, 40, x => { x.scale(1, 0.2); glow(x, 100, 100, 100, '240,255,180', 0.75); });
    for (let i = 0; i < 6; i++) { const u = (i + 0.6) / 6, y = hz + 14 + u * u * (H - hz) * 0.9, s = 0.4 + u * 1.5, x = (rnd(i + 2) * W * 2 + t * (26 + 60 * u)) % (W + 420) - 210; g.globalAlpha = 0.35 + 0.2 * sin(t * 0.6 + i); g.drawImage(gu, x - 100 * s, y - 20 * s, 200 * s, 40 * s); }
    g.globalAlpha = 1;
    const w = wind(t);
    [[0.9, 1.02, 0.86, 0], [0.74, 1.06, 0.66, 1], [0.08, 1.05, 0.7, 2]].forEach(([x, y, k, i]) => hang(sunflower(i), W * x, H * y, 55, 250, w * 0.03 + sin(t * 1.4 + i * 2) * 0.012, k));
    for (let i = 0; i < 9; i++) hang(tuft('n' + i % 2, 90, ['#4f9a3c', '#6fb84c', '#3b8034', '#8fcc5c']), (i + 0.3) * W / 8.4, H + 12, 45, 90, w * 0.07 + sin(t * 1.7 + i) * 0.03, 0.75 + rnd(i) * 0.45);
    branche('natsu', t, i => i === 2 && furin(236, 162, t));
  },
};

/* ---------- Automne : érables à contre-jour, pagode au crépuscule ---------- */
const MAPLE = (() => { const h = [[-90, 1], [-80, .62], [-72, .74], [-62, .4], [-44, .8], [-34, .6], [-22, .92], [-8, .36], [8, .62], [18, .46], [30, .66], [55, .26], [84, .18]]; return [...h, ...h.slice().reverse().map(([a, r]) => [180 - a, r])].slice(0, -1).map(([a, r]) => [round(cos(a * PI / 180) * r * 1e3) / 1e3, round(sin(a * PI / 180) * r * 1e3) / 1e3]); })();
const EMBER = [['#ffd27a', '#e8621f'], ['#ff9a4a', '#c8321a'], ['#ffb04a', '#d84a1c'], ['#f4643a', '#9a2018'], ['#ffe08a', '#e8992a'], ['#a83a1c', '#6a1a10']];   // la dernière : feuilles à l'ombre
function maplePath(x, px, py, s, rot, [c0, c1]) {
  x.save(); x.translate(px, py); x.rotate(rot); x.fillStyle = lin(x, -s, s * 0.7, [[0, c1], [0.55, c0], [1, c1]]); x.beginPath(); MAPLE.forEach(([a, b], i) => i ? x.lineTo(a * s, b * s) : x.moveTo(a * s, b * s)); x.fill();
  { x.strokeStyle = 'rgba(110,26,12,.45)'; x.lineWidth = s * 0.05; x.beginPath(); [[0, -0.85], [0.62, -0.62], [-0.62, -0.62], [0.78, -0.3], [-0.78, -0.3]].forEach(([a, b]) => { x.moveTo(0, s * 0.12); x.lineTo(a * s, b * s); }); x.stroke(); }
  line(x, [[0, s * 0.1], [s * 0.06, s * 0.85]], c1, s * 0.07); x.restore();
}
const leaf = imgs(5, k => sprite('scL' + k, 40, 40, x => maplePath(x, 20, 20, 18, 0, EMBER[k])));
// des centaines de feuilles : on recopie l'image au lieu de retracer chaque contour
const mapleAt = (x, px, py, s, rot, k) => { const z = s / 18 * 20; x.save(); x.translate(px, py); x.rotate(rot); x.drawImage(leaf(k), -z, -z, z * 2, z * 2); x.restore(); };
function pagoda(x, cx, base, s, col, rim) {
  for (let i = 0; i < 5; i++) { const y = base - i * 25 * s, w = (31 - i * 3.6) * s; x.fillStyle = col; x.fillRect(cx - w * 0.52, y - 25 * s, w * 1.04, 25 * s);
    x.fillStyle = rim; x.globalAlpha = 0.85; for (let k = -1; k <= 1; k++) x.fillRect(cx + k * w * 0.32 - 1.6 * s, y - 14 * s, 3.2 * s, 8 * s); x.globalAlpha = 1;
    const e = y - 17 * s; x.fillStyle = col; x.beginPath(); x.moveTo(cx - w * 1.25, e - 1.5 * s); x.quadraticCurveTo(cx - w * 0.8, e - 4 * s, cx - w * 0.42, e - 13 * s); x.lineTo(cx + w * 0.42, e - 13 * s); x.quadraticCurveTo(cx + w * 0.8, e - 4 * s, cx + w * 1.25, e - 1.5 * s); x.quadraticCurveTo(cx, e + 4 * s, cx - w * 1.25, e - 1.5 * s); x.fill();
    x.strokeStyle = rim; x.globalAlpha = 0.6; x.lineWidth = 0.8 * s; x.beginPath(); x.moveTo(cx - w * 1.25, e - 1.5 * s); x.quadraticCurveTo(cx - w * 0.8, e - 4 * s, cx - w * 0.42, e - 13 * s); x.stroke(); x.globalAlpha = 1; }
  const y = base - 130 * s; x.fillStyle = col; x.fillRect(cx - 0.9 * s, y - 32 * s, 1.8 * s, 34 * s); for (let i = 0; i < 6; i++) x.fillRect(cx - (3.6 - i * 0.35) * s, y - (4 + i * 4) * s, (7.2 - i * 0.7) * s, 1.5 * s);
}
export const aki = {
  ...falling({ n: 17, img: leaf, size: [7, 11], vy: [30, 52], ground: z => H * (0.78 + z * 0.13), from: [-0.05, 1.15] }),
  back(t) {
    fond('scAk', x => {
      const d = dice(6), hz = H * 0.6, sx = W * 0.34;
      x.fillStyle = lin(x, 0, hz, [[0, '#2a170f'], [0.3, '#4a1f16'], [0.58, '#8a341c'], [0.8, '#dc6c2a'], [1, '#ffc26a']]); x.fillRect(0, 0, W, H);
      glow(x, sx, hz - 34, 300, '255,170,80', 0.6); disc(x, sx, hz - 36, 27, '#ffe9b4');
      for (let i = 0; i < 9; i++) oval(x, d() * W, H * d.r(0.3, 0.5), d.r(50, 130), d.r(1.2, 3.4), `rgba(255,150,80,${d.r(0.08, 0.24)})`);
      const haze = (y, a) => { x.fillStyle = lin(x, y - 40, y + 26, [[0, 'rgba(255,170,90,0)'], [1, `rgba(255,170,90,${a})`]]); x.fillRect(0, y - 40, W, 66); };
      crag(x, hz - 6, 60, 21, lin(x, hz - 50, hz + 30, [[0, '#9a4426'], [1, '#d8783c']])); haze(hz + 14, 0.5);
      crag(x, hz + 16, 48, 24, lin(x, hz - 20, hz + 60, [[0, '#6a2a1c'], [1, '#a64a26']]), 0.55); haze(hz + 40, 0.3);
      // forêt : cimes rondes, liseré de lumière côté soleil
      const wood = (y, n, w, h, cols) => { for (let i = 0; i < n; i++) { const a = (i + d.r(0.1, 0.9)) * W / n, k = d.r(0.75, 1.3); crown(x, a, y + d.r(-6, 6), w * k, h * k, 16, cols, d); } };
      wood(hz + 46, 9, 34, 17, ['#e07a34', '#b9502a', '#8e3820', '#6a2618']); pagoda(x, W * 0.72, hz + 58, min(1.12, W / 350), '#1d0c09', '#ff9a4a');
      wood(hz + 78, 7, 50, 30, ['#c9562a', '#8e321c', '#5c1e14', '#36100b']);
      x.fillStyle = lin(x, hz + 60, H * 0.76, [[0, 'rgba(40,14,8,0)'], [1, '#34130c']]); x.fillRect(0, hz + 60, W, H * 0.76 - hz - 60);
      ridge(x, H * 0.745, 10, 4, 2, lin(x, H * 0.73, H, [[0, '#4a1c12'], [0.4, '#2c120b'], [1, '#180a06']]));
      // tapis de feuilles : petites au loin, grandes devant
      for (let i = 0; i < 900; i++) { const u = d() ** 1.4, s = 1.6 + u * 11; x.save(); x.translate(d() * W, H * 0.75 + u * H * 0.27); x.scale(1, 0.42); x.globalAlpha = 0.65 + u * 0.35; mapleAt(x, 0, 0, s, d() * TAU, Math.floor(d() * 5)); x.restore(); } x.globalAlpha = 1;
      x.fillStyle = lin(x, H * 0.74, H, [[0, 'rgba(24,10,6,0)'], [1, 'rgba(24,10,6,.5)']]); x.fillRect(0, H * 0.74, W, H);
    });
    light(W * 0.34, H * 0.6 - 36, 120, '255,200,120', 0.24 + 0.05 * sin(t * 0.6));
    branche('aki', t);
  },
};

/* ---------- Hiver : lanterne de pierre sous la neige ---------- */
function lantern(x, cx, base, s) {
  const st = (y0, y1) => lin(x, 0, 0, [[0, '#8293a8'], [0.45, '#b6c3d2'], [1, '#66778e']], cx - 40 * s, cx + 40 * s), snowc = '#fbfdff';
  oval(x, cx + 22 * s, base + 2 * s, 66 * s, 8 * s, 'rgba(110,135,170,.28)');
  poly(x, [[cx - 27 * s, base], [cx - 18 * s, base - 34 * s], [cx + 18 * s, base - 34 * s], [cx + 27 * s, base]], st());
  oval(x, cx, base + 1 * s, 15 * s, 22 * s, '#dfe8f2'); poly(x, [[cx - 30 * s, base - 34 * s], [cx - 26 * s, base - 43 * s], [cx + 26 * s, base - 43 * s], [cx + 30 * s, base - 34 * s]], st());
  x.fillStyle = st(); x.fillRect(cx - 19 * s, base - 72 * s, 38 * s, 30 * s); x.fillStyle = '#ffd890'; x.fillRect(cx - 12 * s, base - 67 * s, 24 * s, 20 * s); glow(x, cx, base - 57 * s, 20 * s, '255,246,210', 0.9);
  x.fillStyle = '#7587a0'; x.fillRect(cx - 1.2 * s, base - 67 * s, 2.4 * s, 20 * s); x.fillRect(cx - 12 * s, base - 58 * s, 24 * s, 2 * s);
  x.fillStyle = st(); x.beginPath(); x.moveTo(cx - 48 * s, base - 72 * s); x.quadraticCurveTo(cx - 22 * s, base - 80 * s, cx - 9 * s, base - 99 * s); x.lineTo(cx + 9 * s, base - 99 * s); x.quadraticCurveTo(cx + 22 * s, base - 80 * s, cx + 48 * s, base - 72 * s); x.quadraticCurveTo(cx, base - 67 * s, cx - 48 * s, base - 72 * s); x.fill();
  // neige épaisse sur le toit et la boule
  x.fillStyle = lin(x, base - 122 * s, base - 72 * s, [[0, snowc], [0.7, '#f2f7fc'], [1, '#c9d8e8']]); x.beginPath(); x.moveTo(cx - 50 * s, base - 75 * s); x.quadraticCurveTo(cx - 53 * s, base - 86 * s, cx - 38 * s, base - 88 * s); x.quadraticCurveTo(cx - 20 * s, base - 96 * s, cx - 12 * s, base - 112 * s); x.quadraticCurveTo(cx, base - 119 * s, cx + 12 * s, base - 112 * s); x.quadraticCurveTo(cx + 20 * s, base - 96 * s, cx + 38 * s, base - 88 * s); x.quadraticCurveTo(cx + 53 * s, base - 86 * s, cx + 50 * s, base - 75 * s); x.quadraticCurveTo(cx + 24 * s, base - 80 * s, cx, base - 77 * s); x.quadraticCurveTo(cx - 24 * s, base - 80 * s, cx - 50 * s, base - 75 * s); x.fill();
  oval(x, cx, base - 121 * s, 8 * s, 9 * s, st()); oval(x, cx, base - 126 * s, 8.5 * s, 6 * s, snowc);
  oval(x, cx, base - 43 * s, 28 * s, 3.6 * s, snowc);
}
// lapin de neige (yukiusagi) : une boule, deux feuilles, deux baies
const yuki = () => sprite('scY', 96, 66, x => {
  oval(x, 50, 58, 40, 6, 'rgba(120,146,184,.32)');
  const q = x.createRadialGradient(38, 24, 3, 48, 38, 42); q.addColorStop(0, '#ffffff'); q.addColorStop(0.6, '#f0f5fb'); q.addColorStop(1, '#b4c6dc');
  x.fillStyle = q; x.beginPath(); x.moveTo(12, 56); x.bezierCurveTo(6, 38, 18, 20, 42, 18); x.bezierCurveTo(70, 15, 90, 34, 87, 56); x.quadraticCurveTo(50, 63, 12, 56); x.fill();
  [[31, 25, -2.45], [41, 21.5, -2.05]].forEach(([a, b, r]) => greenLeaf(x, a, b, 24, r, ['#6aa886', '#3a7a5c', '#25584a']));
  disc(x, 21, 39, 2.9, '#c8203a'); disc(x, 20.2, 38, 0.9, '#ffd0d8'); disc(x, 32, 40, 2.6, '#c8203a'); disc(x, 31.3, 39.2, 0.8, '#ffd0d8');
});
export const fuyu = {
  max: 80,
  spawn: (p, first) => { const z = pick([0.4, 0.4, 0.7, 0.7, 1, 1.7]); return Object.assign(p, { z, x: rr(-30, W + 30), y: first ? rr(0, H) : -10, s: z * rr(1.7, 2.8), vy: 17 + z * 25, ph: rr(0, 6), a: z > 1.5 ? 0.6 : 0.95 }); },
  update: (p, dt, t) => { p.y += p.vy * dt; p.x += (wind(t) * 15 + sin(t * 0.7 + p.ph) * 9) * p.z * dt; return p.y < H + 10 && p.x > -40 && p.x < W + 40; },
  draw: p => { const s = sprite('scN', 24, 24, x => { const q = x.createRadialGradient(12, 12, 0, 12, 12, 12); q.addColorStop(0, '#fff'); q.addColorStop(0.55, 'rgba(255,255,255,.92)'); q.addColorStop(0.78, 'rgba(176,198,224,.5)'); q.addColorStop(1, 'rgba(176,198,224,0)'); x.fillStyle = q; x.fillRect(0, 0, 24, 24); }); g.globalAlpha = p.a; g.drawImage(s, p.x - p.s * 1.5, p.y - p.s * 1.5, p.s * 3, p.s * 3); g.globalAlpha = 1; },
  back(t) {
    const s = min(1.25, W / 330), lx = W * 0.27, ly = H * 0.86;
    fond('scFu', x => {
      const d = dice(3);
      x.fillStyle = lin(x, 0, H * 0.7, [[0, '#edf3f9'], [0.4, '#dbe6f1'], [0.8, '#cfdeec'], [1, '#e3ecf5']]); x.fillRect(0, 0, W, H);
      crag(x, H * 0.55, 70, 31, lin(x, H * 0.48, H * 0.66, [[0, '#c3d4e5'], [1, '#dfe9f3']]), 0.5);
      // sapins puis arbres nus, de plus en plus nets
      const fir = (cx, y, h, c, sn) => { for (let k = 0; k < 7; k++) { const u = k / 7, w = h * (0.05 + u * 0.2), yy = y - h + u * h * 0.92; poly(x, [[cx, yy - h * 0.08], [cx + w, yy + h * 0.13], [cx - w, yy + h * 0.13]], c); poly(x, [[cx, yy - h * 0.08], [cx + w * 0.72, yy + h * 0.075], [cx + w * 0.1, yy + h * 0.045], [cx - w * 0.72, yy + h * 0.075]], sn); } };
      for (let i = 0; i < 22; i++) fir(d() * W, H * 0.655 + d.r(-6, 8), d.r(34, 62), '#a9bfd4', '#e4edf6');
      x.fillStyle = lin(x, H * 0.58, H * 0.68, [[0, 'rgba(232,240,248,0)'], [1, 'rgba(236,243,250,.9)']]); x.fillRect(0, H * 0.58, W, H * 0.1);
      ridge(x, H * 0.685, 12, 4, 1, lin(x, H * 0.67, H * 0.78, [[0, '#f6fafd'], [1, '#d3e0ed']]));
      for (let i = 0; i < 6; i++) fir(W * (i < 3 ? 0.02 + i * 0.09 : 0.62 + i * 0.075), H * 0.715 + d.r(-4, 10), d.r(88, 136), '#6f8ba6', '#f4f8fc');
      ridge(x, H * 0.755, 16, 3, 3.4, lin(x, H * 0.73, H * 0.88, [[0, '#fafcfe'], [1, '#cbdaea']]));
      ridge(x, H * 0.85, 14, 2.4, 0.4, lin(x, H * 0.83, H, [[0, '#ffffff'], [1, '#d5e2ef']]));
      lantern(x, lx, ly, s);
      x.fillStyle = lin(x, ly - 8, ly + 26, [[0, 'rgba(255,255,255,0)'], [0.4, '#fdfeff'], [1, '#eef4fa']]); x.beginPath(); x.ellipse(lx, ly + 10 * s, 64 * s, 14 * s, 0, 0, TAU); x.fill();
    });
    // la flamme respire et teinte la neige
    const f = 0.8 + 0.12 * sin(t * 2.1) + 0.08 * sin(t * 5.3);
    light(lx, ly - 57 * s, 74 * s, '255,206,120', 0.42 * f); g.save(); g.translate(lx, ly + 12 * s); g.scale(1, 0.22); light(0, 0, 110 * s, '255,214,150', 0.42 * f); g.restore();
    g.drawImage(yuki(), W * 0.68, H * 0.885, 86, 59);
    branche('fuyu', t);
  },
};

/* ---------- Sumi-e : montagnes à l'encre, brume, bambou ---------- */
const INK = '27,25,22';
const wash = (x, y, amp, seed, a, deep) => { const p = crag(x, y, amp, seed, lin(x, y - amp * 0.7, y + deep, [[0, `rgba(${INK},${a})`], [0.35, `rgba(${INK},${a * 0.42})`], [1, `rgba(${INK},0)`]]), 0.5, y + deep); p.forEach(([a0, b0], i) => { if (i) line(x, [p[i - 1], [a0, b0]], `rgba(${INK},${a * (0.35 + rnd(i + seed) * 0.6)})`, 0.6 + rnd(i * 3 + seed) * 2.4); if (i % 2 && b0 < y) line(x, [[a0, b0 + 3], [a0 + (rnd(i) - 0.35) * 16, b0 + 10 + rnd(i + 5) * 34]], `rgba(${INK},${a * 0.34 * rnd(i + 9)})`, 0.8 + rnd(i + 2) * 3); }); };
const bambooLeaf = (x, a, b, l, r, al) => { x.save(); x.translate(a, b); x.rotate(r); x.fillStyle = lin(x, 0, 0, [[0, `rgba(${INK},${al})`], [0.7, `rgba(${INK},${al * 0.82})`], [1, `rgba(${INK},${al * 0.3})`]], 0, l); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * 0.24, -l * 0.13, l * 0.6, -l * 0.09, l, 0); x.bezierCurveTo(l * 0.6, l * 0.06, l * 0.24, l * 0.09, 0, 0); x.fill(); x.restore(); };
const spray = (i, a) => sprite('scI' + i + a, 130, 120, x => { const d = dice(60 + i); line(x, [[128, 14], [92, 20], [56, 34]], `rgba(${INK},${a})`, 1.5); [[96, 19], [72, 27], [56, 34]].forEach(([px, py]) => { for (let k = 0; k < 4; k++) bambooLeaf(x, px, py, d.r(38, 62), PI * 0.5 + (k - 1.1) * 0.42 + d.r(-0.12, 0.2), a * d.r(0.7, 1)); }); });
export const sumie = {
  max: 5,
  spawn: (p, first) => Object.assign(p, { x: rr(W * 0.45, W * 1.05), y: first ? rr(0, H * 0.8) : -20, s: rr(15, 23), vy: rr(20, 32), r: rr(0, 6), f: rr(0, 6), a: rr(0.45, 0.75) }),
  update: (p, dt, t) => { p.y += p.vy * (1 + 0.3 * sin(p.f)) * dt; p.x += (wind(t) * 22 - 9) * dt; p.r += 0.7 * dt; p.f += 1.5 * dt; return p.y < H * 0.93 && p.x > -30; },
  draw: p => { g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, max(0.2, abs(cos(p.f)))); g.globalAlpha = min(1, (H * 0.93 - p.y) / 60); bambooLeaf(g, -p.s / 2, 0, p.s, 0, p.a); g.restore(); },
  back(t) {
    fond('scS1', x => {
      x.fillStyle = lin(x, 0, H, [[0, '#f6f1e6'], [1, '#efe8d9']]); x.fillRect(0, 0, W, H);
      for (let i = 0; i < 900; i++) { const a = rr(0, W), b = rr(0, H), r = rr(0, TAU), l = rr(3, 13); line(x, [[a, b], [a + cos(r) * l, b + sin(r) * l]], `rgba(140,116,80,${rr(0.02, 0.08)})`, rr(0.4, 1)); }
      const sx = W * 0.3, sy = H * 0.27, r = min(38, W * 0.095); glow(x, sx, sy, r * 2.1, '200,55,29', 0.13); disc(x, sx, sy, r, 'rgba(196,56,32,.88)'); for (let i = 0; i < 26; i++) oval(x, sx + rr(-r, r) * 0.7, sy + rr(-r, r) * 0.7, rr(2, 9), rr(0.6, 2), 'rgba(246,241,230,.1)', rr(-0.4, 0.4));
      wash(x, H * 0.5, 120, 3, 0.2, 170); wash(x, H * 0.575, 100, 8, 0.34, 150);
    });
    const mist = sprite('scMi', 340, 90, x => { x.scale(1, 0.26); glow(x, 170, 173, 170, '246,241,230', 1); });
    for (let i = 0; i < 4; i++) { const x = (rnd(i + 1) * W * 2 + t * (4 + i * 1.6)) % (W + 520) - 260; g.globalAlpha = 0.85; g.drawImage(mist, x - 220, H * (0.52 + i * 0.045) - 45, 440, 92); }
    g.globalAlpha = 1;
    fond('scS2', x => {
      wash(x, H * 0.7, 84, 13, 0.62, 120);
      // eau : quelques traits de pinceau, le reste est laissé au papier
      for (let i = 0; i < 16; i++) { const y = H * rr(0.82, 0.985), a = rr(-20, W * 0.8), l = rr(30, 120); line(x, [[a, y], [a + l * 0.5, y + rr(-1, 1)], [a + l, y]], `rgba(${INK},${rr(0.06, 0.2)})`, rr(0.7, 2.2)); }
      // sceau
      const s = 19, a = 20, b = H - 48; x.fillStyle = '#c4381f'; x.beginPath(); x.roundRect(a, b, s, s, 3); x.fill(); x.strokeStyle = '#f6f1e6'; x.lineWidth = 1.5; x.strokeRect(a + 3.6, b + 3.6, s - 7.2, s - 7.2); line(x, [[a + 9.5, b + 3], [a + 9.5, b + 16]], '#f6f1e6', 1.5); line(x, [[a + 4, b + 9.5], [a + 15, b + 9.5]], '#f6f1e6', 1.5);
      // tiges : pinceau sec, clair au centre, un vide à chaque nœud
      [[W * 0.985, 17, 0.86, 0.02], [W * 0.86, 11, 0.5, -0.028], [W * 0.925, 7, 0.28, 0.03]].forEach(([bx, bw, al, ln], k) => { let y = H + 20, i = 0; while (y > -40) { const l = max(24, 66 + (i % 3) * 10 - i * 1.5), o = v => bx + (H - v) * ln, m = o(y); x.fillStyle = lin(x, 0, 0, [[0, `rgba(${INK},${al})`], [0.32, `rgba(${INK},${al * 0.42})`], [0.68, `rgba(${INK},${al * 0.55})`], [1, `rgba(${INK},${al})`]], m - bw / 2, m + bw / 2); x.beginPath(); x.moveTo(o(y) - bw * 0.54, y); x.quadraticCurveTo(o(y - l / 2) - bw * 0.42, y - l / 2, o(y - l) - bw * 0.54, y - l + 4); x.lineTo(o(y - l) + bw * 0.54, y - l + 4); x.quadraticCurveTo(o(y - l / 2) + bw * 0.42, y - l / 2, o(y) + bw * 0.54, y); x.fill(); line(x, [[o(y) - bw * 0.62, y + 2], [o(y), y + 0.4], [o(y) + bw * 0.62, y + 2.4]], `rgba(${INK},${al})`, 1.7); y -= l; i++; } });
    });
    // pêcheur : la barque dérive à peine
    const bx = W * 0.3 + sin(t * 0.05) * W * 0.1, by = H * 0.875 + sin(t * 0.8) * 1.3, bt = sprite('scBo', 120, 80, x => { x.fillStyle = `rgba(${INK},.85)`; x.beginPath(); x.moveTo(8, 56); x.quadraticCurveTo(56, 70, 108, 50); x.quadraticCurveTo(84, 72, 48, 71); x.quadraticCurveTo(20, 69, 8, 56); x.fill(); x.beginPath(); x.moveTo(46, 60); x.quadraticCurveTo(46, 40, 56, 38); x.quadraticCurveTo(66, 42, 66, 61); x.fill(); poly(x, [[42, 39], [57, 27], [71, 39]], `rgba(${INK},.92)`); line(x, [[64, 48], [100, 14]], `rgba(${INK},.75)`, 1.2); line(x, [[100, 14], [103, 58]], `rgba(${INK},.3)`, 0.6); });
    hang(bt, bx, by, 60, 66, sin(t * 0.8 + 1) * 0.018, 0.95); g.globalAlpha = 0.16; g.save(); g.translate(bx, by + 6); g.scale(0.95, -0.5); g.drawImage(bt, -60, -72, 120, 80); g.restore(); g.globalAlpha = 1;
    const w = wind(t);
    [[0.99, 0.1, 0, 0.86, 1.15], [0.875, 0.2, 1, 0.5, 0.95], [0.99, 0.31, 2, 0.86, 1], [0.94, 0.05, 1, 0.3, 0.8], [0.88, 0.43, 0, 0.5, 0.8], [0.99, 0.54, 1, 0.86, 0.85]].forEach(([x, y, i, a, k], n) => hang(spray(i, a), W * x, H * y, 128, 14, w * 0.045 + sin(t * 1.3 + n * 1.7) * 0.025, k));
  },
};

/* ---------- Hotaru : lucioles au bord de la rivière ---------- */
const reed = i => sprite('scRe' + i, 120, 210, x => { const d = dice(70 + i); for (let k = 0; k < 15; k++) { const a = 60 + d.r(-24, 24), h = d.r(90, 200), b = a + d.r(-34, 34); x.fillStyle = d.of(['#03110f', '#051a17', '#02100f']); x.beginPath(); x.moveTo(a - 2, 210); x.quadraticCurveTo(a, 210 - h * 0.6, b, 210 - h); x.quadraticCurveTo(a + 3.6, 210 - h * 0.55, a + 2, 210); x.fill(); if (k % 5 === 0) { x.save(); x.translate(b, 210 - h + 8); x.rotate((b - a) * 0.008); oval(x, 0, 0, 3, 12, '#07201b'); x.restore(); } } });
const riverX = u => W * (0.56 + sin(u * 3.1 + 0.5) * 0.13), riverW = u => W * (0.012 + u ** 1.5 * 0.56);
export const hotaru = {
  max: 34,
  // trois groupes qui clignotent ensemble, comme les vraies lucioles Genji
  spawn: (p, first) => { const u = rr(0.12, 1); return Object.assign(p, { u, x: riverX(u) + rr(-1, 1) * W * 0.62, y: H * 0.61 + u * H * 0.3 - rr(4, 110) * (0.5 + u), z: 0.45 + u * 0.85, gr: Math.floor(rr(0, 3)), ph: rr(0, 100), t: first ? rr(1, 9) : 0, life: rr(12, 22), o: rr(-0.16, 0.16) }); },
  update: (p, dt, t) => { p.t += dt; p.x += (sin(t * 0.43 + p.ph) * 13 + wind(t) * 5) * p.z * dt; p.y += cos(t * 0.57 + p.ph * 1.3) * 9 * p.z * dt; return p.t < p.life; },
  draw(p) {
    const c = ((performance.now() / 1000 + p.gr * 1.15 + p.o) % 3.4) / 3.4, on = (c < 0.16 ? c / 0.16 : c < 0.6 ? 1 - ((c - 0.16) / 0.44) ** 1.4 : 0) * min(1, p.t / 2, (p.life - p.t) / 2); if (on < 0.02) return;
    light(p.x, p.y, 26 * p.z, '190,255,110', on * 0.75); disc(g, p.x, p.y, 1.7 * p.z, `rgba(246,255,214,${on})`);
    const wy = H * 0.63 + p.u * H * 0.37, my = 2 * wy - p.y; if (abs(p.x - riverX(p.u)) < riverW(p.u) && my < H) { g.save(); g.translate(p.x, my); g.scale(0.55, 1.5); light(0, 0, 15 * p.z, '170,240,120', on * 0.34); g.restore(); }
  },
  back(t) {
    fond('scHo', x => {
      const d = dice(4), hz = H * 0.6;
      x.fillStyle = lin(x, 0, hz, [[0, '#071a1c'], [0.5, '#0b2b30'], [0.85, '#174a4a'], [1, '#2a6a60']]); x.fillRect(0, 0, W, H); stars(x, 130, hz * 0.8);
      glow(x, W * 0.6, hz, 230, '120,200,170', 0.3);
      crag(x, hz - 12, 60, 41, lin(x, hz - 50, hz + 20, [[0, '#123a3c'], [1, '#1f5550']])); crag(x, hz + 6, 38, 44, '#0d2e2e', 0.6);
      x.fillStyle = lin(x, hz, H, [[0, '#0f3330'], [0.3, '#08211f'], [1, '#041312']]); x.fillRect(0, hz + 10, W, H);
      // la rivière serpente et garde la lumière du ciel
      const L = [], R = []; for (let i = 0; i <= 40; i++) { const u = i / 40, y = H * 0.63 + u * H * 0.38; L.push([riverX(u) - riverW(u), y]); R.unshift([riverX(u) + riverW(u), y]); }
      poly(x, [...L, ...R], lin(x, H * 0.63, H, [[0, '#4a9484'], [0.25, '#256058'], [0.7, '#113a38'], [1, '#0a2625']]));
      glow(x, riverX(0), H * 0.635, 70, '130,215,185', 0.4); for (let i = 0; i < 70; i++) { const u = d.r(0.02, 1), w = riverW(u); x.fillStyle = `rgba(150,225,200,${d.r(0.05, 0.2)})`; x.fillRect(riverX(u) + d.r(-0.8, 0.5) * w, H * 0.63 + u * H * 0.38, w * d.r(0.1, 0.35), 0.7 + u); }
      for (let i = 0; i < 9; i++) { const u = d.r(0.25, 0.9), s = 5 + u * 17, a = riverX(u) + (i % 2 ? 1 : -1) * riverW(u) * d.r(0.75, 1.05), b = H * 0.63 + u * H * 0.38; oval(x, a, b, s * 1.3, s * 0.62, '#06191a'); oval(x, a - s * 0.2, b - s * 0.24, s * 0.8, s * 0.2, 'rgba(120,190,170,.2)'); }
      // grands arbres de chaque côté : ils encadrent le ciel
      [[-0.06, 0.5, 100, 150], [1.05, 0.44, 92, 170], [0.03, 0.62, 74, 66], [0.97, 0.61, 80, 74]].forEach(([a, b, w, h]) => crown(x, W * a, H * b, w, h, 95, ['#0b2a29', '#082121', '#051818', '#041313'], d));
      for (let i = 0; i < 420; i++) { const s = i % 2 ? 1 : -1, y = H * d.r(0.66, 1), u = (y - H * 0.63) / (H * 0.38), a = riverX(u) + s * (riverW(u) + d() * W * 0.7); line(x, [[a, y], [a + d.r(-4, 4), y - 5 - u * 17]], `rgba(${d() < 0.4 ? '40,96,76' : '3,18,16'},.7)`, 0.8 + u); }
    });
    shimmer(t, H * 0.66, H, 12, '150,230,200', 0.2);
    const w = wind(t); [[-0.02, 1.02, 1.05], [0.13, 1.05, 0.8], [0.9, 1.05, 0.85], [1.03, 1.02, 1.1], [0.26, 1.09, 0.65], [0.77, 1.09, 0.66]].forEach(([x, y, k], i) => hang(reed(i % 3), W * x, H * y, 60, 210, w * 0.045 + sin(t * 1.1 + i) * 0.02, k));
  },
};

/* ---------- Ajisai : hortensias et ombrelle sous la pluie de juin ---------- */
const floret = (h, s, l) => sprite('scFl' + h + '.' + s + '.' + l, 26, 26, x => { const f = 11.8; x.translate(13, 13); for (let k = 0; k < 4; k++) { x.save(); x.rotate(k * PI / 2); x.fillStyle = `hsl(${h},${s}%,${l + (k % 2) * 2.5}%)`; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-f * 0.72, -f * 0.25, -f * 0.62, -f * 1.05, 0, -f); x.bezierCurveTo(f * 0.62, -f * 1.05, f * 0.72, -f * 0.25, 0, 0); x.fill(); x.restore(); } disc(x, 0, 0, f * 0.13, `hsl(${h},40%,90%)`); });
function mop(x, cx, cy, r, hue, d) {
  const [h, s] = hue; disc(x, cx, cy + r * 0.06, r * 0.94, `hsl(${h},${s}%,42%)`);
  const F = Array.from({ length: round(r * 2.1) }, (_, i) => { const k = (i + 0.5) / (r * 2.1), a = i * 2.39996, q = k ** 0.5; return [cos(a) * q, sin(a) * q]; }).sort((a, b) => b[0] ** 2 + b[1] ** 2 - a[0] ** 2 - a[1] ** 2);
  F.forEach(([a, b]) => { const e = 1 - (a * a + b * b), l = 60 + e * 16 - b * 13 - a * 5 + d.r(-3, 3), f = r * 0.2 * (0.62 + e * 0.42), rot = d() * 1.5; x.save(); x.translate(cx + a * r, cy + b * r); x.rotate(rot);
    x.drawImage(floret(h + round(d.r(-1.4, 1.4)) * 7, s, round(l / 4) * 4), -f * 1.1, -f * 1.1, f * 2.2, f * 2.2); x.restore(); });
}
function bigLeaf(x, a, b, s, r, d) {
  x.save(); x.translate(a, b); x.rotate(r); x.fillStyle = lin(x, -s * 0.5, s * 0.5, [[0, '#8cc08e'], [0.45, '#5b9a6c'], [1, '#37704f']]); x.beginPath(); x.moveTo(0, 0); for (let i = 1; i <= 14; i++) { const u = i / 14; x.lineTo(u * s, -sin(PI * u ** 0.8) * s * 0.36 - (i % 2) * s * 0.018); } for (let i = 13; i >= 0; i--) { const u = i / 14; x.lineTo(u * s, sin(PI * u ** 0.8) * s * 0.36 + (i % 2) * s * 0.018); } x.fill();
  x.strokeStyle = 'rgba(222,244,214,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(s * 0.96, 0); for (let i = 1; i < 6; i++) { const u = i * 0.15; [-1, 1].forEach(k => { x.moveTo(u * s, 0); x.lineTo((u + 0.17) * s, k * s * 0.25 * sin(PI * u + 0.5)); }); } x.stroke();
  for (let i = 0; i < 3; i++) { const u = d.r(0.25, 0.8), v = d.r(-0.17, 0.17); disc(x, u * s, v * s, d.r(1.4, 2.8), 'rgba(255,255,255,.6)'); } x.restore();
}
function wagasa(x, cx, cy, r) {
  x.save(); x.translate(cx, cy); x.rotate(-0.34); line(x, [[0, 0], [0, r * 1.28]], '#6a4a34', 4); x.scale(1, 0.62);
  const N = 22; for (let i = 0; i < N; i++) { const a = PI + i * PI / N, b = PI + (i + 1) * PI / N; x.fillStyle = lin(x, -r, 0, [[0, i % 2 ? '#d0516a' : '#c4445e'], [1, '#97304a']]); x.beginPath(); x.moveTo(0, -r * 1.02); x.quadraticCurveTo(cos(a) * r * 0.75, -r * 0.78, cos(a) * r, sin(a) * r * 0.14); x.quadraticCurveTo((cos(a) + cos(b)) / 2 * r, r * 0.05, cos(b) * r, sin(b) * r * 0.14); x.quadraticCurveTo(cos(b) * r * 0.75, -r * 0.78, 0, -r * 1.02); x.fill(); x.strokeStyle = 'rgba(80,20,36,.45)'; x.lineWidth = 0.9; x.stroke(); }
  x.strokeStyle = 'rgba(255,244,236,.85)'; x.lineWidth = r * 0.085; x.beginPath(); x.moveTo(-r * 0.86, -r * 0.42); x.quadraticCurveTo(0, -r * 0.2, r * 0.86, -r * 0.42); x.stroke(); x.fillStyle = '#4a2a2a'; x.fillRect(-4, -r * 1.16, 8, r * 0.17); x.restore();
}
export const ajisai = {
  max: 66,
  spawn: (p, first) => { const z = pick([0.5, 0.5, 0.8, 1.2]); return Object.assign(p, { z, x: rr(-20, W + 60), y: first ? rr(-40, H * 0.8) : rr(-90, -20), v: 330 + z * 260, l: 9 + z * 13, gy: H * (z < 0.7 ? rr(0.7, 0.8) : rr(0.76, 0.99)), hit: 0 }); },
  // chaque goutte s'écrase là où elle tombe
  update: (p, dt, t) => { if (p.hit) { p.hit += dt; return p.hit < 0.32; } p.y += p.v * dt; p.x -= (p.v * 0.09 - wind(t) * 14) * dt; if (p.y > p.gy) p.hit = 0.001; return true; },
  draw: p => {
    g.strokeStyle = p.z > 1 ? '#8492c6' : '#9aa7d2';
    if (p.hit) { const k = p.hit / 0.32; g.globalAlpha = 0.75 * (1 - k); g.lineWidth = 1; g.beginPath(); g.ellipse(p.x, p.gy, 1 + k * 6 * p.z, 0.4 + k * 2.2 * p.z, 0, 0, TAU); for (let i = -1; i < 2; i++) { const a = p.x + i * k * 6 * p.z, b = p.gy - sin(k * PI) * 7 * p.z; g.moveTo(a, b); g.lineTo(a + i, b - 1.4); } g.stroke(); }
    else { g.globalAlpha = 0.22 + p.z * 0.22; g.lineWidth = 0.6 + p.z * 0.6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.l * 0.09, p.y - p.l); g.stroke(); }
    g.globalAlpha = 1;
  },
  back(t) {
    fond('scAj', x => {
      const d = dice(9);
      x.fillStyle = lin(x, 0, H * 0.8, [[0, '#eef1fb'], [0.5, '#dfe5f4'], [1, '#c6d2e6']]); x.fillRect(0, 0, W, H);
      // jardin noyé dans la pluie
      [[0.55, '#d3dded', 7], [0.61, '#bccbdc', 6], [0.67, '#9db4c4', 6]].forEach(([y, c, n], k) => { for (let i = 0; i < n; i++) crown(x, (i + d()) * W / n, H * y, W * 0.15, H * (0.05 + d() * 0.04), 20, [c, c, k > 1 ? '#8aa5b6' : c], d); x.fillStyle = lin(x, H * (y - 0.03), H * (y + 0.09), [[0, 'rgba(214,223,238,0)'], [1, 'rgba(214,223,238,.72)']]); x.fillRect(0, H * (y - 0.03), W, H * 0.12); });
      x.fillStyle = lin(x, H * 0.7, H * 0.84, [[0, 'rgba(150,180,170,0)'], [0.6, '#8fb3a2'], [1, '#5f8f78']]); x.fillRect(0, H * 0.7, W, H);
      wagasa(x, W * 0.66, H * 0.735, min(96, W * 0.24));
      const HUE = [[228, 74], [252, 58], [280, 52], [214, 80], [328, 62], [240, 66]];
      const row = (y, n, r, off) => { const P = Array.from({ length: n }, (_, i) => [(i + off) * W / (n - 0.6), H * y + d.r(-16, 16), r * d.r(0.86, 1.16), HUE[(i * 2 + round(y * 100)) % 6]]); P.forEach(([a, b, q]) => { for (let k = 0; k < 7; k++) bigLeaf(x, a + d.r(-6, 6), b + q * 0.3, q * d.r(1.5, 2), k * TAU / 7 + d.r(-0.3, 0.3), d); }); P.forEach(([a, b, q, h]) => { oval(x, a + 3, b + q * 0.5, q, q * 0.72, 'rgba(26,62,52,.32)'); mop(x, a, b, q, h, d); }); };
      row(0.8, 5, 27, 0.1); row(0.875, 4, 40, 0.32); row(0.97, 4, 54, 0.02);
    });
    // gouttes qui se forment au bord des feuilles puis se détachent
    for (let i = 0; i < 7; i++) { const c = (t * 0.32 + rnd(i) * 7) % 1.6, x = rnd(i + 20) * W, y0 = H * (0.82 + rnd(i + 8) * 0.12), y = y0 + (c > 1 ? (c - 1) ** 2 * 420 : 0); if (y > H) continue; g.globalAlpha = 0.9; oval(g, x, y, 1.7 * min(1, c), 2.5 * min(1, c), '#f4f8ff'); g.globalAlpha = 1; }
  },
};

/* ---------- Tanabata : voie lactée, vœux accrochés au bambou ---------- */
const VOEUX = ['#ff8fc0', '#ffdc86', '#8fd8ff', '#b4f0a4', '#fff6ea', '#c9a8ff', '#ffa77a'];
const culm = u => { const a = 1 - u; return [a * a * (W * 1.03) + 2 * a * u * (W * 1.0) + u * u * W * 0.68, a * a * H * 0.95 + 2 * a * u * H * 0.36 + u * u * H * 0.17]; };
const sprig = i => sprite('scSp' + i, 120, 110, x => { const d = dice(80 + i); line(x, [[4, 10], [40, 22], [74, 44]], '#4f8a5a', 1.6); [[30, 18], [52, 28], [74, 44]].forEach(([a, b]) => { for (let k = 0; k < 4; k++) { const l = d.r(28, 46), r = PI * 0.42 + (k - 1.6) * 0.42 + d.r(-0.1, 0.1); x.save(); x.translate(a, b); x.rotate(r); x.fillStyle = lin(x, 0, 0, [[0, '#2f6b48'], [0.6, '#5aa06a'], [1, '#9ad09a']], 0, l); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.4, -l * 0.15, l, 0); x.quadraticCurveTo(l * 0.4, l * 0.11, 0, 0); x.fill(); x.restore(); } }); });
export const tanabata = {
  max: 0, spawn: p => p, update: () => true, draw() {},
  back(t) {
    fond('scTa', x => {
      const d = dice(12);
      x.fillStyle = lin(x, 0, H * 0.86, [[0, '#120e2e'], [0.45, '#1b1550'], [0.75, '#39297a'], [0.92, '#7a4a92'], [1, '#c07a9a']]); x.fillRect(0, 0, W, H); stars(x, 240, H * 0.8);
      // la Voie lactée : lueurs, bandes de poussière sombre, puis des milliers d'étoiles
      x.save(); x.translate(W * 0.42, H * 0.38); x.rotate(-1.02); const L = H * 0.95, gs = () => (d() + d() + d() - 1.5) / 1.5;
      for (let i = 0; i < 64; i++) { const a = d.r(-0.5, 0.5) * L; glow(x, a, gs() * 40, d.r(34, 88) * (1.25 - abs(a) / L), d.of(['150,130,255', '255,170,220', '120,170,255', '255,220,200']), d.r(0.05, 0.13)); }
      for (let i = 0; i < 30; i++) oval(x, d.r(-0.5, 0.5) * L, gs() * 20 + 5, d.r(18, 60), d.r(2.5, 8), `rgba(20,14,56,${d.r(0.1, 0.24)})`, d.r(-0.2, 0.2));
      for (let i = 0; i < 1500; i++) { const a = d.r(-0.5, 0.5) * L; disc(x, a, gs() * 78, d.r(0.25, 0.95), `rgba(${d.of(['255,255,255', '255,226,240', '210,224,255'])},${d.r(0.25, 0.95)})`); } x.restore();
      ridge(x, H * 0.82, 34, 4, 1.5, lin(x, H * 0.79, H * 0.9, [[0, '#3a2a6c'], [1, '#5c3c80']])); ridge(x, H * 0.87, 24, 5, 3.6, '#1f1746');
      for (let i = 0; i < 22; i++) { const a = d() * W * 0.8, b = H * d.r(0.885, 0.905); glow(x, a, b, 6, '255,206,130', 0.6); disc(x, a, b, 0.9, '#ffe6b0'); }
      ridge(x, H * 0.93, 14, 3, 0.8, lin(x, H * 0.91, H, [[0, '#120d30'], [1, '#080618']]));
      // tige du bambou, avec ses nœuds
      for (let i = 0; i < 90; i++) { const u = i / 90; line(x, [culm(u), culm(u + 0.0115)], lin(x, 0, 0, [[0, '#3f7f55'], [0.4, '#8cc68c'], [1, '#2b5f42']], culm(u)[0] - 5, culm(u)[0] + 5), 6.4 * (1 - u * 0.78)); } for (let i = 1; i < 12; i++) { const [a, b] = culm(i / 12); oval(x, a, b, 4.2 * (1 - i / 15), 1.3, '#c6e6b4'); }
    });
    twinkle(26, 30, 0, H * 0.75, '255,240,255', 5, t);
    // Orihime et Hikoboshi, de part et d'autre du fleuve d'étoiles
    [[0.17, 0.2, '255,176,220', 0], [0.52, 0.56, '170,200,255', 1.6]].forEach(([a, b, c, o]) => { const k = 0.85 + 0.15 * sin(t * 1.3 + o); light(W * a, H * b, 40 * k, c, 0.75); g.drawImage(spark('255,255,255'), W * a - 15 * k, H * b - 15 * k, 30 * k, 30 * k); });
    const w = wind(t);
    for (let i = 0; i < 11; i++) { const u = 0.3 + i * 0.066, [x, y] = culm(u), s = i % 2 ? 1 : -1; g.save(); g.translate(x, y); g.scale(s, 1); g.rotate((w * 0.05 + sin(t * 1.1 + i * 1.9) * 0.03) * s); g.drawImage(sprig(i % 3), -3, -7, 120 * 0.58, 110 * 0.58); g.restore(); }
    // les vœux pendent et tournent un peu au bout de leur fil
    for (let i = 0; i < 12; i++) {
      const u = 0.33 + i * 0.054, [bx, by] = culm(u), s = i % 2 ? 1 : -1, x = bx + s * (14 + rnd(i) * 26), y = by + 11 + rnd(i + 4) * 17; if (x > W - 6) continue;
      const a = w * 0.13 + sin(t * 1.5 + i * 1.3) * 0.09, tw = 0.62 + 0.38 * cos(t * 0.9 + i * 2.2), sp = sprite('scV' + i % 7, 16, 54, q => { q.fillStyle = lin(q, 0, 54, [[0, VOEUX[i % 7]], [1, VOEUX[i % 7] + 'd8']]); q.beginPath(); q.roundRect(1, 0, 14, 54, 1.5); q.fill(); for (let k = 0; k < 6; k++) line(q, [[6 + k % 2, 9 + k * 6.6], [10 - k % 2, 11.5 + k * 6.6]], 'rgba(40,24,70,.42)', 1.3); });
      g.save(); g.translate(x, y); g.rotate(-a); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -9); g.lineTo(0, 9); g.stroke(); g.scale(tw, 1); g.drawImage(sp, -6, 9, 12, 41); g.restore();
    }
  },
};

/* ---------- Yozakura : deux branches fleuries, la lune et les lanternes au-dessus de l'eau ---------- */
const chochin = c => sprite('scCh' + c, 40, 56, x => { const q = x.createRadialGradient(20, 27, 2, 20, 27, 20); q.addColorStop(0, '#fff6d8'); q.addColorStop(0.5, c ? '#ff8a5a' : '#ffc06a'); q.addColorStop(1, c ? '#c9302a' : '#e0702c'); oval(x, 20, 27, 13.5, 17.5, q); x.strokeStyle = 'rgba(110,30,20,.38)'; x.lineWidth = 0.8; for (let k = -3; k <= 3; k++) { x.beginPath(); x.ellipse(20, 27 + k * 4.6, 13.5 * (1 - (k * 4.6 / 17.5) ** 2) ** 0.5, 1.5, 0, 0, PI); x.stroke(); } x.fillStyle = '#2a1420'; x.fillRect(13, 7, 14, 3.6); x.fillRect(13, 43.4, 14, 3.6); x.fillRect(19.4, 0, 1.2, 8); line(x, [[20, 47], [20, 54]], '#d8483a', 1.6); });
// guirlande : le fil pend, chaque lanterne se balance avec un léger retard
function garland(t, x0, y0, x1, y1, sag, n, k, red) {
  const P = u => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + sag * 4 * u * (1 - u) + sin(t * 0.7) * 1.5 * sin(PI * u)];
  g.strokeStyle = 'rgba(30,14,34,.9)'; g.lineWidth = 1.3; g.beginPath(); for (let i = 0; i <= 24; i++) { const p = P(i / 24); i ? g.lineTo(...p) : g.moveTo(...p); } g.stroke();
  for (let i = 0; i < n; i++) { const [x, y] = P((i + 0.5) / n), a = wind(t - i * 0.12) * 0.07 + sin(t * 1.5 + i) * 0.025, f = 0.86 + 0.09 * sin(t * 2.3 + i * 1.7) + 0.05 * sin(t * 6.1 + i * 3); light(x - sin(a) * 27 * k, y + 27 * k, 50 * k, '255,176,92', 0.6 * f); hang(chochin(red ? i % 2 : 0), x, y, 20, 0, a, k); }
}
// pétale qui luit dans le noir
const lueur = imgs(3, k => sprite('yzP' + k, 64, 64, x => { glow(x, 32, 32, 32, '255,120,186', 0.62); glow(x, 32, 32, 17, '255,190,220', 0.5); x.translate(32, 32); x.fillStyle = lin(x, 13, -13, [[0, ['#ff9ec6', '#ff8cba', '#ffb6d4'][k]], [0.6, ['#ffe3ee', '#ffd0e2', '#fff6fa'][k]], [1, '#ffc4da']]); petalPath(x, 13); x.fill(); }));
const LUIT = [['#fff0f6', '#ff9cc6'], ['#ffdcea', '#f77fb2'], ['#fffafc', '#ffb9d6'], ['#ffc9de', '#e0609c']];
let bouts = [];
export const yozakura = {
  ...falling({ n: 30, img: lueur, size: [9, 14], vy: [18, 34], ground: z => H * (0.83 + z * 0.085), drift: 7, from: [-0.1, 1.1] }),
  back(t) {
    const wy = H * 0.815, mx = W * 0.8, my = H * 0.125;
    fond('yzS', x => {
      const d = dice(7);
      x.fillStyle = lin(x, 0, wy, [[0, '#05041a'], [0.5, '#0d0926'], [0.85, '#1a0f38'], [1, '#26143f']]); x.fillRect(0, 0, W, H); stars(x, 150, wy * 0.75);
      // lune pleine, ses mers et un voile de nuages
      glow(x, mx, my, 120, '255,214,236', 0.32); disc(x, mx, my, 22, '#fff4e8'); [[-7, -6, 12], [-1, -9, 8], [-9, 4, 8], [6, -3, 7], [4, 8, 6]].forEach(([a, b, r]) => glow(x, mx + a, my + b, r, '206,170,166', 0.5));
      for (let i = 0; i < 8; i++) { x.save(); x.translate(mx + d.r(-76, 60), my + d.r(-12, 28)); x.scale(1, 0.12); glow(x, 0, 0, d.r(40, 92), '170,130,200', 0.3); x.restore(); }
      // l'autre rive : cerisiers éclairés d'en bas par leurs lanternes
      ridge(x, wy - 30, 17, 4, 2.2, '#120a28');
      cherryRow(x, wy - 4, 6, 32, ['#a85f92', '#7c4076', '#512a58', '#331b40'], '#0e0716', d); cherryRow(x, wy + 1, 4, 54, ['#f3a3cb', '#cc6fa4', '#8c4279', '#4c2450'], '#12081a', d);
      for (let i = 0; i < 9; i++) { const a = (i + d.r(0.25, 0.75)) * W / 9; glow(x, a, wy - 14, 34, '255,120,180', 0.24); glow(x, a, wy - 3, 13, '255,196,120', 0.75); disc(x, a, wy - 3, 1.3, '#fff0c8'); }
      x.fillStyle = '#0a0618'; x.fillRect(0, wy - 1, W, 3);
      x.fillStyle = lin(x, wy, H, [[0, '#1a0e34'], [1, '#04030e']]); x.fillRect(0, wy + 2, W, H); mirror(x, wy + 2, H - wy - 2, 0.62, 1.25); x.fillStyle = lin(x, wy, H, [[0, 'rgba(8,5,26,.05)'], [1, 'rgba(4,3,16,.82)']]); x.fillRect(0, wy + 2, W, H);
      x.save(); x.translate(mx, wy + 30); x.scale(0.34, 1); glow(x, 0, 0, 74, '255,226,240', 0.3); x.restore();
    });
    light(mx, my, 92, '255,220,240', 0.2 + 0.08 * sin(t * 0.5));   // le halo respire
    // les deux branches : le tirage est fixe, elles gardent toujours la même forme
    const br = calque('yzB', x => {
      const S = [], R = Math.random, d = dice(9); bouts = [];
      const seg = (x0, y0, a, len, w, n) => {
        const x1 = x0 + cos(a) * len, y1 = y0 + sin(a) * len, m = [(x0 + x1) / 2 + (R() - 0.5) * 16, (y0 + y1) / 2 + (R() - 0.5) * 16]; S.push([x0, y0, m, x1, y1, w]); if (n < 3) bouts.push([x1, y1]);
        if (n > 0) { seg(x1, y1, a + 0.3 + R() * 0.35, len * 0.72, w * 0.62, n - 1); seg(x1, y1, a - 0.3 - R() * 0.35, len * 0.72, w * 0.62, n - 1); }
      };
      seg(-20, H * 0.16, 0.1, 74, 15, 4); seg(W + 20, H * 0.3, PI + 0.12, 64, 13, 4);
      // écorce sombre, un filet de lune rosé sur le dessus
      const Q = ([a, b, m, c, e], u) => [(1 - u) ** 2 * a + 2 * u * (1 - u) * m[0] + u * u * c, (1 - u) ** 2 * b + 2 * u * (1 - u) * m[1] + u * u * e];
      [['#10060f', 1, 0], ['#2c1626', 0.72, -0.08], ['#8a4c6c', 0.18, -0.32]].forEach(([c, k, o]) => S.forEach(s => { for (let i = 0; i < 8; i++) { const w = s[5] * (1 - i / 8 * 0.38), p = Q(s, i / 8), q = Q(s, (i + 1) / 8); line(x, [[p[0], p[1] + w * o], [q[0], q[1] + w * o]], c, max(0.6, w * k)); } }));
      S.filter(s => s[5] > 5).forEach(s => { for (let i = 0; i < 5; i++) { const [a, b] = Q(s, d()); line(x, [[a - 2, b - s[5] * 0.2], [a + 1, b + s[5] * 0.2]], 'rgba(150,90,120,.35)', 0.8); } });
      // fleurs du fond dans l'ombre, puis celles de devant, chacune dans sa lueur
      bouts.forEach(([a, b]) => { glow(x, a, b, 44, '255,90,170', 0.16); for (let i = 0; i < 4; i++) disc(x, a + d.r(-17, 17), b + d.r(-11, 15), d.r(4, 8), `rgba(${d.of(['150,44,104', '112,30,86', '178,66,126'])},.6)`); });
      const nimbe = sprite('yzN', 64, 64, q => glow(q, 32, 32, 32, '255,140,198', 0.42));
      [[4, 4.5, 6.5, 21], [4, 6, 9.5, 17]].forEach(([n, r0, r1, e], k) => bouts.forEach(([a, b]) => { for (let i = 0; i < n; i++) { const px = a + d.r(-e, e), py = b + d.r(-e * 0.72, e * 0.72), r = d.r(r0, r1); if (k) x.drawImage(nimbe, px - r * 3, py - r * 3, r * 6, r * 6); bloom(x, px, py, r, d.r(0, 6), k ? d.of(LUIT) : LUIT[d() < 0.5 ? 1 : 3]); } }));
      bouts.forEach(([a, b], i) => { if (i % 5) return; const q = a + d.r(-9, 9); line(x, [[a, b + 6], [q, b + 23]], '#8a4a68', 1); glow(x, q, b + 25, 11, '255,120,180', 0.5); oval(x, q, b + 25, 2.6, 4, '#ffa6ca'); });
    });
    // la lueur des fleurs enfle et retombe, une vague après l'autre
    const lu = [0, 1].map(m => calque('yzG' + m, x => { const n = sprite('yzM', 128, 128, q => glow(q, 64, 64, 64, '255,96,170', 0.3)); bouts.forEach(([a, b], i) => { if (i % 2 === m) x.drawImage(n, a - 50, b - 50, 100, 100); }); }));
    g.save(); g.translate(W / 2, -H); g.rotate(wind(t) * 0.0052); g.scale(1 + 28 / W, 1); g.translate(-W / 2, H); g.drawImage(br, 0, 0, W, H);   // un peu plus large que l'écran : le balancement ne découvre jamais le bord
    g.globalCompositeOperation = 'lighter'; lu.forEach((c, m) => { g.globalAlpha = 0.2 + 0.14 * sin(t * 0.9 + m * 2.4); g.drawImage(c, 0, 0, W, H); });
    // des étincelles s'allument au cœur des fleurs
    const eclat = spark('255,226,240'); for (let i = 0; i < 12; i++) { const b = bouts[floor(rnd(i + 5) * bouts.length)], k = sin(t * (0.7 + rnd(i) * 0.6) + i * 2.3); if (k < 0.35) continue; const s = 13 * k; g.globalAlpha = (k - 0.35) * 1.4; g.drawImage(eclat, b[0] + rnd(i + 30) * 26 - 13 - s, b[1] + rnd(i + 60) * 20 - 10 - s, s * 2, s * 2); }
    g.restore(); g.globalAlpha = 1;
    // l'arche de lanternes et ses reflets qui tremblent
    const cat = x => wy - 104 - 52 * cos((x - W / 2) / (W * 0.66) * PI / 1.4), n = max(5, round(W / 58));
    g.strokeStyle = 'rgba(40,20,34,.95)'; g.lineWidth = 1.2; g.beginPath(); for (let x = -10; x <= W + 10; x += 6) x === -10 ? g.moveTo(x, cat(x)) : g.lineTo(x, cat(x)); g.stroke();
    for (let i = 0; i < n; i++) {
      const lx = (i + 0.5) * W / n, ly = cat(lx), a = wind(t - i * 0.14) * 0.08 + sin(t * 1.3 + i * 0.9) * 0.05, f = 0.88 + 0.08 * sin(t * 2.3 + i * 1.7) + 0.05 * sin(t * 6.1 + i * 3), ry = wy + (wy - ly) * 0.52 - 4;
      g.fillStyle = '#ffae58'; for (let k = 0; k < 11; k++) { const y = ry - 16 + k * 4.6, q = 1 - abs(k - 5) / 6.5; if (y < wy + 4) continue; g.globalAlpha = 0.55 * q * f; g.fillRect(lx - 9 * q + sin(t * 2.2 + k * 1.1 + i) * (1.5 + k * 0.5), y, 18 * q, 1.9); } g.globalAlpha = 1;
      light(lx - sin(a) * 20, ly + 21, 50, '255,170,84', 0.6 * f); hang(chochin(0), lx, ly, 20, 0, a, 0.8);
    }
    shimmer(t, wy + 8, H, 24, '255,160,206', 0.42);
  },
};

/* ---------- Matsuri : feux d'artifice au-dessus de la fête ---------- */
const FEU = ['255,96,128', '255,206,92', '96,206,255', '255,140,72', '190,140,255', '140,255,190'];
export const matsuri = {
  max: 0, spawn: p => p, update: () => true, draw() {},
  launch(t, x = rr(W * 0.24, W * 0.76), y = rr(H * 0.15, H * 0.42)) {
    const B = this.st.B; if (B.length > 4) return;
    const k = pick(['kiku', 'kiku', 'botan', 'yanagi', 'wa', 'senrin']), c = pick(FEU), c2 = k === 'yanagi' ? '255,214,130' : pick(FEU), n = { kiku: 104, botan: 96, yanagi: 56, wa: 70, senrin: 20 }[k];
    // étoiles réparties sur une sphère : la gerbe a du volume
    const S = Array.from({ length: n }, (_, i) => { const a = i * 2.39996, z = 1 - 2 * (i + 0.5) / n, q = (1 - z * z) ** 0.5; if (k === 'wa' && i < 40) { const o = i * TAU / 40, u = cos(o), v = sin(o) * 0.4; return [u * 0.94 - v * 0.34, u * 0.34 + v * 0.94, c]; } if (k === 'wa') return [cos(a) * q * 0.5, sin(a) * q * 0.5, c2]; return [cos(a) * q, sin(a) * q, k === 'yanagi' || (k === 'botan' && q < 0.62) || (k === 'kiku' && i % 3 === 0) ? c2 : c]; });
    B.push({ k, x, y, c, S, R: min(W, H) * rr(0.32, 0.44), t0: t, up: 1.05, life: k === 'yanagi' ? 3.6 : 2.3, sx: x + rr(-16, 16) });
  },
  tap(x, y, t) { if (this.st) this.launch(t, x, min(y, H * 0.6)); },
  back(t) {
    const S = this.st ||= { B: [], next: t + 0.4, t }, dt = min(0.05, t - S.t); S.t = t;
    fond('scMa', x => {
      x.fillStyle = lin(x, 0, H * 0.86, [[0, '#1a0b2e'], [0.5, '#291046'], [0.8, '#4c1c52'], [1, '#8a3a4e']]); x.fillRect(0, 0, W, H); stars(x, 120, H * 0.55, 0.6);
      ridge(x, H * 0.79, 22, 4, 0.5, '#2a1140');
    });
    // plus on fait défiler, plus la fête s'emballe
    S.next -= gust * dt * 5; if (t > S.next) { this.launch(t); S.next = t + rr(0.9, 2.3); }
    S.B = S.B.filter(b => t - b.t0 < b.up + b.life);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; let lit = 0, lc = FEU[0];
    for (const b of S.B) {
      const e = t - b.t0;
      if (e < b.up) { const f = 1 - (1 - e / b.up) ** 2.2, p = v => [b.sx + (b.x - b.sx) * v + sin(v * 22) * 1.6, H * 0.84 - (H * 0.84 - b.y) * v]; for (let i = 0; i < 7; i++) { const [a, c] = p(max(0, f - i * 0.014)); disc(g, a, c, 1.9 - i * 0.22, `rgba(255,224,170,${(1 - i / 7) * (1 - f * 0.45)})`); } continue; }
      const u = (e - b.up) / b.life, s = e - b.up, wil = b.k === 'yanagi';
      if (s < 0.5) { const f = 1 - s / 0.5; light(b.x, b.y, b.R * 1.7, b.c, f * f * 0.75); light(b.x, b.y, b.R * 0.4, '255,255,240', f * f); if (f > lit) { lit = f; lc = b.c; } }
      const pos = (q, d) => { const z = max(0, q), k = (1 - exp(-3.1 * z)) * b.R; return [b.x + d[0] * k, b.y + d[1] * k + (wil ? 30 : 17) * z * z]; }, fade = min(1, (1 - u) * 1.7), tail = s * (b.k === 'botan' ? 0.62 : 0.87);
      b.S.forEach((d, i) => {
        const tw = u > 0.5 ? 0.55 + 0.45 * sin(t * 24 + i * 2.7) : 1, [a, c] = pos(s, d);
        if (b.k === 'senrin') { const w = s - 0.55 - (i % 5) * 0.07, o = pos(0.55, d); if (w < 0) { disc(g, a, c, 1.3, `rgba(${d[2]},.8)`); return; } const al = max(0, 1 - w / 1.4), col = FEU[i % 6], q = v => (1 - exp(-4 * max(0, v))) * b.R * 0.4; g.strokeStyle = `rgba(${col},${al * 0.9})`; g.lineWidth = 1.6; g.beginPath(); for (let j = 0; j < 14; j++) { const u = cos(j * TAU / 14 + i), v = sin(j * TAU / 14 + i), r0 = q(w * 0.3), r1 = q(w); g.moveTo(o[0] + u * r0, o[1] + v * r0 + 2 * w * w); g.lineTo(o[0] + u * r1, o[1] + v * r1 + 16 * w * w); } g.stroke(); if (w < 0.25) light(o[0], o[1], b.R * 0.4, col, 0.8 * (1 - w / 0.25)); return; }
        disc(g, a, c, b.k === 'botan' ? 3 : 2, `rgba(${d[2]},${fade * tw})`); disc(g, a, c, 1.1, `rgba(255,250,232,${fade * tw})`);
      });
      // traînées : un seul tracé par couleur et par segment, de plus en plus fin vers le cœur
      if (b.k !== 'senrin') for (const col of new Set(b.S.map(d => d[2]))) for (let j = 0; j < 4; j++) {
        g.strokeStyle = `rgba(${col},${fade * fade * [1, 0.85, 0.6, 0.32][j]})`; g.lineWidth = [2.6, 2.1, 1.5, 1][j]; g.beginPath();
        for (const d of b.S) if (d[2] === col) { g.moveTo(...pos(s - tail * j / 4, d)); g.lineTo(...pos(s - tail * (j + 1) / 4, d)); }
        g.stroke();
      }
    }
    g.restore();
    // la fête : étals, foule et toits, éclairés un instant par chaque gerbe
    fond('scMb', x => {
      const d = dice(15), y = H * 0.9; glow(x, W * 0.5, H * 0.93, W * 0.75, '255,150,80', 0.32);
      x.fillStyle = '#1a0a26'; x.beginPath(); x.moveTo(W * 0.5, y - 96); x.quadraticCurveTo(W * 0.62, y - 74, W * 0.8, y - 66); x.lineTo(W * 0.8, y - 60); x.lineTo(W * 0.2, y - 60); x.lineTo(W * 0.2, y - 66); x.quadraticCurveTo(W * 0.38, y - 74, W * 0.5, y - 96); x.fill(); x.fillRect(W * 0.27, y - 62, W * 0.46, 70);
      const n = 4; for (let i = 0; i < n; i++) { const w = W / n, a = i * w + 5, b = y - 6 + (i % 2) * 5, c = [['#e5484a', '#fff1e0'], ['#f0a03a', '#fff4e2'], ['#4a9ad0', '#f2f6ff'], ['#d8488a', '#fff0f6']][i]; x.fillStyle = '#2a1230'; x.fillRect(a, b - 34, w - 10, 78); x.fillStyle = lin(x, b - 14, b + 24, [[0, '#ffe2a2'], [1, '#ff9a4a']]); x.fillRect(a + 4, b - 12, w - 18, 30); glow(x, a + w / 2 - 5, b, w * 0.7, '255,190,110', 0.5);
        for (let k = 0; k < 8; k++) { const sw = (w - 6) / 8; x.fillStyle = c[k % 2]; x.beginPath(); x.moveTo(a + 2 + k * sw * 0.96, b - 36); x.lineTo(a + 2 + (k + 1) * sw * 0.96, b - 36); x.lineTo(a - 2 + (k + 1) * sw, b - 18); x.arc(a - 2 + (k + 0.5) * sw, b - 18, sw / 2, 0, PI); x.fill(); } x.fillStyle = '#4a2030'; x.fillRect(a, b + 16, w - 10, 34); }
      for (let i = 0; i < 74; i++) { const u = i / 74, a = d() * (W + 20) - 10, b = H * (0.95 + u * 0.055), s = 0.62 + u * 0.8, c = `rgb(${22 - u * 14 | 0},${9 - u * 5 | 0},${32 - u * 16 | 0})`; disc(x, a, b - 17 * s, 5.2 * s, c); x.fillStyle = c; x.beginPath(); x.roundRect(a - 9.5 * s, b - 12 * s, 19 * s, 70, 8 * s); x.fill(); if (i % 5 === 0) oval(x, a, b - 22 * s, 4 * s, 2.4 * s, c); line(x, [[a - 5 * s, b - 18 * s], [a - 2 * s, b - 22 * s], [a + 3 * s, b - 22 * s]], 'rgba(255,176,110,.34)', 1); }
    });
    if (lit) light(W / 2, H * 0.92, W * 0.8, lc, lit * 0.3);
    garland(t, -12, H * 0.74, W * 0.52, H * 0.765, 17, 4, 0.7, 1); garland(t, W * 0.52, H * 0.765, W + 12, H * 0.735, 17, 4, 0.7, 1);
  },
};

/* ---------- Neo Tokyo : rue sous la pluie, la tour au bout ---------- */
// tout est en mètres : X depuis l'axe de la rue, Y au-dessus du sol, z devant soi ; l'œil est à 1,6 m
const vpY = () => H * 0.62, nP = (X, Y, z) => { const f = W * 0.95 / z; return [W / 2 + X * f, vpY() + (1.6 - Y) * f]; };
const RUE = 4.2, FLUO = ['255,104,72', '64,226,255', '255,72,182', '176,112,255', '96,255,190', '255,214,92'];
const NEON = [[-1, 9.4, 3.7, '居酒屋', 0], [1, 11.2, 4.3, 'ラーメン', 1], [-1, 14.2, 4.6, 'カラオケ', 2], [1, 17.5, 3.6, 'ホテル', 3], [-1, 21, 4, '寿司', 4], [1, 26, 5, 'バー', 5]];
const signBox = ([s, z, y0, txt]) => { const k = W * 0.95 / z, [x, b] = nP(s * (RUE - 0.62), y0, z), l = ([...txt].length * 0.92 + 0.35) * k; return { x, y: b - l, b, w: k, l, k }; };
// rangée d'immeubles et commerces ; m = -1 : la même, à l'envers, pour le sol mouillé
function rue(x, m) {
  const d = dice(18), P = (X, Y, z) => nP(X, m * Y, z), brume = [86, 38, 104], C = (c, z, k = 1) => { const f = 1 - exp(-z / 46); return `rgb(${c.map((v, i) => round(v * k + (brume[i] - v * k) * f))})`; };
  const pan = (X0, X1, y0, y1, z0, z1, c) => poly(x, [P(X0, y0, z0), P(X1, y0, z1), P(X1, y1, z1), P(X0, y1, z0)], c);
  const Z = [90, 66, 50, 38, 29, 22.5, 17, 12.6, 8.6, 4];
  Z.slice(0, -1).forEach((z0, i) => { const z1 = Z[i + 1]; [-1, 1].forEach(s => {
    const X = s * RUE, h = [13, 16, 12, 18, 14, 22, 15, 20, 24][i] + d.r(-2, 3), mur = d.of([[34, 26, 58], [44, 30, 56], [28, 28, 60], [50, 34, 50]]), fen = () => { const q = d(); return q < 0.34 ? d.of(['255,206,132', '255,186,120', '255,226,170']) : q < 0.46 ? d.of(['150,214,255', '255,150,196', '170,150,255']) : 0; };
    // pignon tourné vers nous, visible au-dessus du voisin plus bas
    pan(X, X + s * 10, 0, h, z1, z1, C(mur, z1, 0.62)); for (let c = 0; c < 4; c++) for (let y = 3.8; y < h - 2; y += 3.1) { const f = fen(), a = X + s * (1 + c * 2.2); pan(a, a + s * 1.3, y, y + 1.5, z1, z1, f ? `rgba(${f},.6)` : 'rgba(8,6,22,.5)'); }
    const [a0, b0] = P(X, 0, z1), [, b1] = P(X, h, z1); pan(X, X, 0, h, z0, z1, lin(x, b0, b1, [[0, C(mur, z1, 1.25)], [0.4, C(mur, z1, 0.85)], [1, C(mur, z1, 0.6)]]));
    // étages : fenêtres, balcons, climatiseurs
    const pas = z1 > 28 ? 3.4 : 1.9, balcon = i % 2 === (s > 0 ? 1 : 0);
    for (let y = 3.9; y < h - 1.6; y += 3.1) { pan(X, X, y - 0.42, y - 0.3, z0, z1, 'rgba(255,200,240,.10)');
      for (let z = z1 + 0.35; z < z0 - 1; z += pas) { const f = fen(), e = min(z0 - 0.2, z + pas * 0.66); pan(X, X, y, y + 1.6, e, z, f ? `rgba(${f},${d.r(0.5, 0.95)})` : 'rgba(8,8,26,.62)'); if (z < 24) { const mi = z + (e - z) / 2; line(x, [P(X, y, mi), P(X, y + 1.6, mi)], 'rgba(10,6,24,.6)', max(0.5, 14 / z)); if (f && d() < 0.4) pan(X, X, y + 0.8, y + 1.6, e, z, 'rgba(40,16,40,.35)'); if (!balcon && d() < 0.3) { const A = s * (RUE - 0.4), v = min(e, z + 0.8); pan(A, A, y - 0.75, y - 0.1, v, z, C([92, 88, 116], z)); pan(A, X, y - 0.75, y - 0.1, z, z, C([62, 58, 86], z)); } } }
      if (balcon && z1 < 40) { const A = s * (RUE - 0.7); pan(A, A, y - 0.4, y + 0.55, z0, z1, C([52, 40, 74], z1)); pan(A, X, y - 0.4, y + 0.55, z1, z1, C([38, 28, 58], z1)); pan(A, A, y + 0.5, y + 0.6, z0, z1, 'rgba(255,190,230,.4)'); } }
    pan(X, X, h - 0.3, h, z0, z1, 'rgba(255,170,220,.22)');
    // toit : réservoir d'eau et antenne
    if (d() < 0.7 && z1 > 8) { const A = X + s * 0.9, B = A + s * 1.8; pan(A, B, h, h + 2.4, z1 + 1.5, z1 + 1.5, C([40, 30, 62], z1)); line(x, [P(B, h, z1 + 1), P(B, h + 4.6, z1 + 1)], C([60, 44, 84], z1), max(0.5, 16 / z1)); }
    // rez-de-chaussée : une boutique tous les quatre mètres
    for (let z = z1; z < z0 - 1.5; z += 4.2) { const e = min(z0, z + 4.1), c = d.of(FLUO), q = P(X, 0, z)[1], r = P(X, 2.8, z)[1]; pan(X, X, 0, 2.75, e, z, lin(x, q, r, [[0, `rgba(${c},.34)`], [0.55, `rgba(${c},.62)`], [1, 'rgba(255,244,214,.95)']]));
      pan(X, X, 2.8, 3.45, e, z, C([20, 12, 36], z)); pan(X, X, 2.9, 3.35, e - 0.3, z + 0.3, `rgba(${c},.95)`); if (z < 30) { for (let k = 0; k < 5; k++) { const v = z + 0.4 + k * 0.7; line(x, [P(X, 0, v), P(X, 2.75, v)], 'rgba(24,12,30,.55)', max(0.5, 20 / v)); } for (let k = 0; k < 4; k++) pan(X, X, 1.75 - (k % 2) * 0.05, 2.6, z + 1.32 + k * 0.52, z + 0.85 + k * 0.52, `rgba(${i % 2 ? '40,48,110' : '160,34,48'},.95)`); pan(X, X, 0, 0.55, e, z, 'rgba(16,8,26,.6)'); }
      const [ga, gb] = P(X, 1.6, (z + e) / 2); glow(x, ga, gb, 900 / z, c, 0.26);
      if (z < 34) for (let k = 0; k < 3; k++) { const v = z + 0.8 + k * 1.2, [u, w] = P(s * (RUE - 0.42), 2.45, v), R = 86 / v; glow(x, u, w, R * 2.6, '255,90,60', 0.5); oval(x, u, w, R * 0.8, R, '#ff5a3c'); oval(x, u, w, R * 0.42, R * 0.8, '#ffb070'); x.fillStyle = '#1a0a18'; x.fillRect(u - R * 0.4, w - R * 1.1, R * 0.8, R * 0.2); x.fillRect(u - R * 0.4, w + R * 0.9, R * 0.8, R * 0.2); } }
  }); });
  // enseignes verticales, fixées en drapeau
  NEON.slice().sort((a, b) => b[1] - a[1]).forEach(n => { const { x: a, y: b, w, l, k, b: bas } = signBox(n), c = FLUO[n[4]], sol = nP(0, 0, n[1])[1]; x.save(); if (m < 0) { x.translate(0, 2 * sol); x.scale(1, -1); }
    glow(x, a, b + l / 2, l * 0.85, c, 0.4); x.fillStyle = '#17102c'; [0.16, 0.84].forEach(v => x.fillRect(n[0] < 0 ? a - w : a, b + l * v - k * 0.05, w, k * 0.1)); x.beginPath(); x.roundRect(a - w / 2, b, w, l, k * 0.1); x.fillStyle = lin(x, b, bas, [[0, '#1c1236'], [1, '#0e0920']]); x.fill(); x.strokeStyle = `rgb(${c})`; x.lineWidth = max(1.1, k * 0.055); x.shadowColor = `rgb(${c})`; x.shadowBlur = k * 0.35; x.stroke();
    x.font = `700 ${k * 0.78}px "Zen Kaku Gothic New", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = `rgb(${c})`; [...n[3]].forEach((ch, i) => { const y = b + k * (0.66 + i * 0.92); for (let q = 0; q < 2; q++) { x.fillStyle = q ? 'rgba(255,255,255,.55)' : `rgb(${c})`; if (ch === 'ー') x.fillRect(a - k * 0.04, y - k * 0.3, k * 0.08, k * 0.6); else x.fillText(ch, a, y); } }); x.restore(); });
}
// tour de treillis rouge et blanche : quatre pieds en arche, deux observatoires, une longue antenne
function tour(x, cx, base, h) {
  const w = v => h * (0.128 * max(0, 1 - v / 0.82) ** 1.75 + 0.011 * (1 - v) + 0.002), Y = v => base - h * v, N = 34;
  glow(x, cx, Y(0.4), h * 0.62, '255,110,60', 0.5); glow(x, cx, Y(0.05), h * 0.4, '255,170,90', 0.45);
  const T = v => { const blanc = (v > 0.24 && v < 0.33) || (v > 0.52 && v < 0.6) || (v > 0.7 && v < 0.74); return blanc ? '#fff0de' : v < 0.2 ? '#ffb45e' : v < 0.45 ? '#ff8a42' : '#ff6a3a'; };
  for (let i = 0; i < N; i++) {
    const v = i / N * 0.8, n = (i + 1) / N * 0.8, a = w(v), b = w(n), c = T(v), k = max(0.7, h * 0.005 * (1.5 - v));
    // jambe interne : les pieds sont séparés jusqu'au tiers, puis se rejoignent
    const ia = a * max(0, 0.62 - v * 1.5), ib = b * max(0, 0.62 - n * 1.5);
    for (const s of [-1, 1]) { line(x, [[cx + s * a, Y(v)], [cx + s * b, Y(n)]], c, k * 1.7); if (ia > 0) { line(x, [[cx + s * ia, Y(v)], [cx + s * ib, Y(n)]], c, k * 1.2); line(x, [[cx + s * a, Y(v)], [cx + s * ib, Y(n)]], c, k * 0.6); line(x, [[cx + s * ia, Y(v)], [cx + s * b, Y(n)]], c, k * 0.6); line(x, [[cx + s * a, Y(v)], [cx + s * ia, Y(v)]], c, k * 0.6); } }
    if (!ia) { line(x, [[cx - a, Y(v)], [cx + b, Y(n)]], c, k * 0.65); line(x, [[cx + a, Y(v)], [cx - b, Y(n)]], c, k * 0.65); line(x, [[cx - a, Y(v)], [cx + a, Y(v)]], c, k * 0.7); }
  }
  x.strokeStyle = '#ffc27a'; x.lineWidth = max(1, h * 0.007); x.beginPath(); x.moveTo(cx - w(0.03) * 0.6, Y(0.02)); x.quadraticCurveTo(cx, Y(0.17), cx + w(0.03) * 0.6, Y(0.02)); x.stroke(); poly(x, [[cx - w(0.15), Y(0.15)], [cx + w(0.15), Y(0.15)], [cx + w(0.17), Y(0.172)], [cx - w(0.17), Y(0.172)]], '#ffd9a0');
  // observatoires vitrés
  const etage = (v, l, e) => { poly(x, [[cx - l * 0.86, Y(v)], [cx + l * 0.86, Y(v)], [cx + l, Y(v + e * 0.35)], [cx + l, Y(v + e)], [cx - l, Y(v + e)], [cx - l, Y(v + e * 0.35)]], lin(x, Y(v + e), Y(v), [[0, '#ffffff'], [0.5, '#ffe6c0'], [1, '#d88a60']])); x.fillStyle = '#4a2a50'; x.fillRect(cx - l * 0.96, Y(v + e * 0.82), l * 1.92, h * e * 0.26); x.fillStyle = '#fff6c8'; for (let k = 0; k < 9; k++) x.fillRect(cx - l * 0.9 + k * l * 0.205, Y(v + e * 0.78), l * 0.12, h * e * 0.17); glow(x, cx, Y(v + e / 2), l * 2.4, '255,236,190', 0.55); };
  etage(0.43, h * 0.05, 0.045); etage(0.72, h * 0.021, 0.028);
  line(x, [[cx, Y(0.79)], [cx, Y(0.9)]], '#ff7a48', max(1.4, h * 0.011)); line(x, [[cx, Y(0.86)], [cx, Y(0.94)]], '#fff0de', max(1.1, h * 0.008)); line(x, [[cx, Y(0.92)], [cx, Y(1)]], '#ff7a48', max(0.8, h * 0.005));
}
const passant = i => sprite('scNq' + i, 100, 150, x => {
  const c = FLUO[[1, 2, 5][i]], K = [['#2a2650', '#15122c'], ['#4a2438', '#241020'], ['#26363e', '#101a22']][i];
  x.fillStyle = lin(x, 60, 118, [[0, K[0]], [1, K[1]]]); x.beginPath(); x.moveTo(40, 66); x.quadraticCurveTo(50, 60, 60, 66); x.quadraticCurveTo(66, 88, 63, 118); x.quadraticCurveTo(50, 122, 37, 118); x.quadraticCurveTo(34, 88, 40, 66); x.fill(); line(x, [[61, 68], [65, 90], [63, 117]], `rgba(${c},.75)`, 1.4); line(x, [[39, 68], [36, 92], [37, 117]], 'rgba(255,150,120,.35)', 1);
  if (i === 1) { x.fillStyle = '#0e0a18'; x.beginPath(); x.roundRect(42, 72, 17, 26, 5); x.fill(); x.fillStyle = `rgba(${c},.5)`; x.fillRect(44, 88, 13, 1.4); } line(x, [[60, 72], [66, 82], [57, 78]], K[0], 6);
  oval(x, 50, 54, 6.6, 8, '#1c1424'); oval(x, 50, 60, 3, 4, '#c89a86'); oval(x, 50, 52, 7, 7.6, i === 1 ? '#3a2030' : '#17111f'); if (i === 2) { x.fillStyle = '#3a2030'; x.beginPath(); x.moveTo(43, 52); x.lineTo(57, 52); x.lineTo(59, 72); x.lineTo(41, 72); x.fill(); }
  line(x, [[57, 80], [54, 18]], '#c8d0e8', 1.3);
  // parapluie en plastique transparent, bords pris dans la lumière des néons
  x.beginPath(); x.moveTo(10, 46); x.quadraticCurveTo(16, 12, 54, 10); x.quadraticCurveTo(92, 12, 98, 46); for (let k = 0; k < 5; k++) x.quadraticCurveTo(98 - (k + 0.5) * 17.6, 38, 98 - (k + 1) * 17.6, 46); x.fillStyle = lin(x, 10, 46, [[0, `rgba(${c},.5)`], [1, 'rgba(210,226,255,.2)']]); x.fill(); x.strokeStyle = `rgba(${c},.95)`; x.lineWidth = 1.3; x.stroke(); [28, 45, 63, 80].forEach((a, k) => { x.strokeStyle = 'rgba(235,242,255,.5)'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(54, 10); x.quadraticCurveTo(54 + (a - 54) * 0.9, 20, a, 46 - (k % 2)); x.stroke(); }); line(x, [[22, 27], [32, 17]], 'rgba(255,255,255,.85)', 2);
});
export const neo = {
  max: 60,
  spawn: (p, first) => { const z = pick([0.5, 0.8, 1.2]); return Object.assign(p, { z, x: rr(-20, W + 40), y: first ? rr(-60, H) : rr(-80, -20), v: 460 + z * 300, l: 11 + z * 15, gy: H * (0.67 + z * 0.13 + rr(-0.03, 0.14)), hit: 0 }); },
  update: (p, dt, t) => { if (p.hit) { p.hit += dt; return p.hit < 0.42; } p.y += p.v * dt; p.x -= (p.v * 0.1 - wind(t) * 16) * dt; if (p.y > p.gy) p.hit = 0.001; return true; },
  draw: p => { if (p.hit) { const k = p.hit / 0.42; g.globalAlpha = 0.5 * (1 - k); g.strokeStyle = '#b8d4ff'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(p.x, p.gy, 1 + k * 11 * p.z, 0.3 + k * 3 * p.z, 0, 0, TAU); g.stroke(); } else { g.globalAlpha = 0.1 + p.z * 0.15; g.strokeStyle = '#c4d6ff'; g.lineWidth = 0.6 + p.z * 0.4; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.l * 0.1, p.y - p.l); g.stroke(); } g.globalAlpha = 1; },
  back(t) {
    const vy = vpY(), cx = W / 2, th = H * 0.375, sol = z => nP(0, 0, z)[1];
    fond('scNe', x => {
      const d = dice(41);
      x.fillStyle = lin(x, 0, vy, [[0, '#0a0a16'], [0.45, '#150f2e'], [0.8, '#3a1a56'], [1, '#7a2e6a']]); x.fillRect(0, 0, W, H);
      for (let i = 0; i < 16; i++) { x.save(); x.translate(d() * W, H * d.r(0.12, 0.44)); x.scale(1, 0.2); glow(x, 0, 0, d.r(80, 190), d.of(['190,70,150', '110,60,170', '255,110,120']), 0.13); x.restore(); }
      // gratte-ciel au loin, dans la brume rose
      for (let i = 0; i < 17; i++) { const a = W * (i + d()) / 17, w = d.r(14, 34), h = H * d.r(0.05, 0.19) * (abs(a - cx) < 46 ? 0.45 : 1); x.fillStyle = lin(x, vy - h, vy, [[0, '#33205c'], [1, '#6a2c68']]); x.fillRect(a - w / 2, vy - h, w, h); for (let k = 0; k < h * w / 34; k++) { x.fillStyle = `rgba(${d.of(['255,214,150', '170,210,255', '255,170,210'])},${d.r(0.3, 0.8)})`; x.fillRect(a - w / 2 + 2 + floor(d() * (w - 4) / 3) * 3, vy - h + 3 + floor(d() * h / 4) * 4, 1.4, 1.7); } }
      tour(x, cx, vy + 2, th); rue(x, 1);
      // poteaux, transformateurs et fils
      const pot = (s, z) => { const X = s * (RUE - 0.5), k = W * 0.95 / z, [a, b] = nP(X, 0, z), top = nP(X, 9.4, z)[1]; x.fillStyle = lin(x, 0, 0, [[0, '#0c0818'], [0.5, '#4a3a62'], [1, '#120c22']], a - k * 0.14, a + k * 0.14); x.fillRect(a - k * 0.13, top, k * 0.26, b - top); [8.9, 8.2].forEach(y => { x.fillStyle = '#1c142e'; x.fillRect(a - k * 0.95, nP(0, y, z)[1], k * 1.9, k * 0.13); for (const q of [-0.8, -0.4, 0.4, 0.8]) { x.fillStyle = '#8a80a8'; x.fillRect(a + q * k - k * 0.05, nP(0, y + 0.2, z)[1], k * 0.1, k * 0.2); } }); x.fillStyle = lin(x, 0, 0, [[0, '#120c22'], [0.4, '#5a4a74'], [1, '#17102a']], a + s * k * 0.2 - k * 0.3, a + s * k * 0.2 + k * 0.3); x.beginPath(); x.roundRect(a - s * k * 0.5 - k * 0.28, nP(0, 7.7, z)[1], k * 0.56, k * 0.95, k * 0.12); x.fill(); };
      const fil = (A, B, sag, w) => { x.strokeStyle = 'rgba(8,5,18,.95)'; x.lineWidth = w; x.beginPath(); x.moveTo(...A); x.quadraticCurveTo((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + sag, ...B); x.stroke(); };
      pot(1, 34); pot(-1, 19); [0.8, 0.4, -0.4, -0.8].forEach(q => { fil(nP(-3.7 + q, 9.1, 7.6), nP(-3.7 + q, 9.1, 19), 22, 1); fil(nP(-3.7 + q, 9.1, 19), nP(3.7 + q, 9.1, 34), 10, 0.8); fil(nP(-3.7 + q, 9.1, 7.6), nP(-3.8 + q, 9.1, 4), 20, 1.4); }); pot(-1, 7.6); for (let i = 0; i < 3; i++) fil(nP(-3.7, 8.9 - i * 0.6, 7.6), nP(4.2, 10.2 - i * 0.8, 10), 30 + i * 8, 1.2);
      // chaussée mouillée : la rue entière s'y renverse, étirée par l'eau
      x.fillStyle = lin(x, vy, H, [[0, '#4a2258'], [0.12, '#231436'], [0.5, '#110c20'], [1, '#08070f']]); poly(x, [nP(-RUE, 0, 90), nP(RUE, 0, 90), nP(RUE, 0, 2), nP(-RUE, 0, 2)], x.fillStyle);
      const k = x.canvas.width / W, inv = document.createElement('canvas'); inv.width = x.canvas.width; inv.height = x.canvas.height; const q = inv.getContext('2d'); q.setTransform(k, 0, 0, k, 0, 0); q.lineCap = q.lineJoin = 'round'; q.save(); q.translate(0, 2 * (vy + 2)); q.scale(1, -1); tour(q, cx, vy + 2, th); q.restore(); rue(q, -1);
      x.save(); x.beginPath(); [nP(-RUE, 0, 90), nP(RUE, 0, 90), nP(RUE, 0, 2), nP(-RUE, 0, 2)].forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.clip();
      for (let r = 1; r < H - vy; r += 2) { const u = r / (H - vy); [[-5, 0.34], [0, 0.4], [7, 0.3]].forEach(([o, a], j) => { x.globalAlpha = a * (1 - u * 0.35); const dx = sin(r * 0.7 + j) * (0.3 + u * 4) + sin(r * 0.21) * u * 5, sy = min(H - 3, max(vy, vy + r + o * (0.3 + u * 1.6))); x.drawImage(inv, 0, sy * k, inv.width, 2 * k, dx, vy + r, W, 2.3); }); } x.globalAlpha = 1;
      x.fillStyle = lin(x, vy, H, [[0, 'rgba(8,6,16,0)'], [1, 'rgba(8,6,16,.5)']]); x.fillRect(0, vy, W, H - vy);
      // marquage au sol : lignes de rive et passage piéton
      [-3.1, 3.1].forEach(X => poly(x, [nP(X - 0.07, 0, 60), nP(X + 0.07, 0, 60), nP(X + 0.07, 0, 2), nP(X - 0.07, 0, 2)], 'rgba(255,232,190,.4)')); for (let X = -4; X < 4; X += 0.92) poly(x, [nP(X, 0, 4.3), nP(X + 0.46, 0, 4.3), nP(X + 0.46, 0, 2.75), nP(X, 0, 2.75)], 'rgba(226,228,255,.24)');
      x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 130; i++) { const z = 2.1 + d() ** 2 * 22, [a, b] = nP(d.r(-4, 4), 0, z), l = 60 / z; x.fillStyle = `rgba(${d.of(FLUO)},${d.r(0.08, 0.26)})`; x.fillRect(a, b, l * d.r(0.4, 1.8), max(0.6, l * 0.05)); } x.restore();
    });
    // la tour respire, son feu rouge clignote
    light(cx, vy - th * 0.42, th * 0.42, '255,130,70', 0.16 + 0.07 * sin(t * 0.8)); light(cx, vy + 2 - th, 9, '255,60,60', max(0, sin(t * 2.6)) ** 3); [[0.13, 0.17], [0.86, 0.15]].forEach(([a, b], i) => light(W * a, vy - H * b, 5, '255,70,70', max(0, sin(t * 1.9 + i * 2)) ** 4));
    // l'enseigne du ramen hésite, les autres vibrent à peine
    NEON.forEach((n, i) => { const b = signBox(n), f = i === 1 && sin(t * 0.9) > 0.9 ? (sin(t * 40) > 0 ? 1 : 0) : 0.5 + 0.12 * sin(t * 3 + i * 2), s = sol(n[1]); light(b.x, b.y + b.l / 2, b.l * 0.75, FLUO[n[4]], 0.34 * f); light(b.x, 2 * s - b.y - b.l / 2, b.l * 0.6, FLUO[n[4]], 0.16 * f); });
    // vapeur des cuisines
    for (let i = 0; i < 9; i++) { const u = (t * 0.16 + i / 9) % 1, [a, b] = nP(i % 3 ? 3.5 : -3.5, 2.3 + u * 3.4, i % 3 ? 11.8 : 15.6); light(a + (i % 3 ? -1 : 1) * u * 24 + sin(t + i) * 5 * u + wind(t) * 9 * u, b, 11 + u * 30, '226,206,240', 0.26 * sin(u * PI)); }
    // reflets qui filent dans les flaques
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 30; i++) { const z = 2.3 + rnd(i) ** 2 * 16, [a, b] = nP((rnd(i + 7) - 0.5) * 7.4, 0, z), l = 74 / z, k = sin(t * (1 + rnd(i + 2)) + i * 2.3); if (k < 0.1) continue; g.globalAlpha = 0.34 * k; g.fillStyle = `rgb(${FLUO[i % 6]})`; g.fillRect(a - l / 2 + sin(t * 1.3 + i) * 3, b, l, max(0.7, l * 0.05)); } g.restore(); g.globalAlpha = 1;
    // passants sous leur parapluie : deux s'éloignent, une arrive
    [0, 1, 2].map(i => { const u = (t / [52, 60, 46][i] + i * 0.37) % 1; return [i, u, 5.4 + (i === 2 ? 1 - u : u) * 24]; }).sort((a, b) => b[2] - a[2]).forEach(([i, u, z]) => {
      const X = [-1.5, 1.35, 0.1][i] + 0.2 * sin(u * 8 + i), k = W * 0.95 / z * 1.7 / 100, [a, b] = nP(X, 0, z), p = t * 5.6 + i * 2, st = sin(p) * 7, hop = abs(cos(p)) * 1.2; g.globalAlpha = min(1, u * 12, (1 - u) * 12);
      const jambes = m => { g.strokeStyle = i === 1 ? '#1a1018' : '#0c0a18'; g.lineCap = 'round'; g.lineWidth = 7; g.beginPath(); g.moveTo(-4, -30); g.lineTo(-4 + st * 0.6, m); g.moveTo(4, -30); g.lineTo(4 - st * 0.6, m); g.stroke(); };
      // reflet, puis la personne
      g.save(); g.translate(a, b); g.scale(k, -k); const al = g.globalAlpha; g.globalAlpha = al * 0.3; jambes(-2); g.drawImage(passant(i), -50, -146, 100, 150); g.restore(); g.globalAlpha = al; g.save(); g.translate(a, b - hop * k); g.scale(k, k); jambes(-2); g.drawImage(passant(i), -50, -146, 100, 150); g.restore(); g.globalAlpha = 1;
    });
  },
};

/* ---------- Fuji-san : le matin, le mont et son reflet ---------- */
const susuki = i => sprite('scSu' + i, 130, 230, x => { const d = dice(90 + i); for (let k = 0; k < 13; k++) { const a = 65 + d.r(-16, 16), h = d.r(110, 215), b = a + d.r(-42, 42), c = i > 2 ? '#0c0a1c' : d.of(['#9a7f58', '#b3986a', '#7f6a4c']); x.strokeStyle = c; x.lineWidth = 1.3; x.beginPath(); x.moveTo(a, 230); x.quadraticCurveTo(a, 230 - h * 0.6, b, 230 - h); x.stroke(); if (k % 2) { x.beginPath(); x.moveTo(a, 230); x.quadraticCurveTo(a + (b - a) * 1.4, 230 - h * 0.5, a + (b - a) * 2, 230 - h * 0.3); x.stroke(); } else for (let j = 0; j < 46; j++) { const u = j / 46, px = b - (b - a) * u * 0.32, py = 230 - h + u * 44; line(x, [[px, py], [px + d.r(-3, 11) * (0.4 + u), py + d.r(3, 11)]], i > 5 ? 'rgba(255,170,110,.4)' : i > 2 ? 'rgba(126,146,220,.5)' : d.of(['rgba(255,244,222,.85)', 'rgba(236,212,178,.8)', 'rgba(255,252,240,.75)']), 0.9); } } });
export const fujisan = {
  max: 0, spawn: p => p, update: () => true, draw() {},
  back(t) {
    const lk = H * 0.655;
    fond('scFj', x => {
      const d = dice(22), cx = W * 0.54, base = lk - 6, ht = H * 0.285, hw = W * 0.86, tw = W * 0.055;
      x.fillStyle = lin(x, 0, lk, [[0, '#e9f1fa'], [0.35, '#d6e2f3'], [0.62, '#ead9e2'], [0.84, '#fbdcc8'], [1, '#ffeccc']]); x.fillRect(0, 0, W, H); glow(x, W * 0.96, H * 0.5, 260, '255,226,180', 0.75);
      for (let i = 0; i < 12; i++) oval(x, d() * W, H * d.r(0.13, 0.42), d.r(40, 130), d.r(1.5, 5), `rgba(255,255,255,${d.r(0.18, 0.5)})`);
      // la montagne : deux versants concaves, sommet légèrement creusé
      const side = s => Array.from({ length: 41 }, (_, i) => { const v = i / 40; return [cx + s * (tw + (hw - tw) * v), base - ht * (1 - v) ** 1.75]; });
      const L = side(-1).reverse(), R = side(1), shape = () => { x.beginPath(); L.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.quadraticCurveTo(cx, base - ht + 5, ...R[0]); R.forEach(p => x.lineTo(...p)); x.closePath(); };
      x.save(); shape(); x.fillStyle = lin(x, base - ht, base, [[0, '#6e83ad'], [0.5, '#8496bd'], [1, '#c3c6d8']]); x.fill(); x.clip();
      // neige : pleine au sommet, puis des langues qui se fondent dans la roche le long des ravines
      const FX = (u, v) => cx + u * (tw + (hw - tw) * v * 0.92), FY = v => base - ht * (1 - v) ** 1.75, bruit = u => 0.5 + 0.2 * sin(u * 6.3 + 1) + 0.17 * sin(u * 15.7 + 2.2) + 0.13 * sin(u * 37 + 0.6);
      for (let i = 0; i < 230; i++) { const u = (i + d()) / 115 - 1, fin = 0.17 + 0.27 * bruit(u) + d.r(-0.05, 0.05), lg = d.r(0.022, 0.04), P = [], Q = []; for (let k = 0; k <= 12; k++) { const v = fin * k / 12, e = lg * (1 - (k / 12) ** 1.6) + 0.002, o = sin(k * 0.9 + i) * 0.003; P.push([FX(u - e + o, v), FY(v)]); Q.unshift([FX(u + e + o, v), FY(v)]); } poly(x, [...P, ...Q], lin(x, FY(0), FY(fin), [[0, '#ffffff'], [0.5, 'rgba(250,252,255,.92)'], [0.82, 'rgba(236,242,252,.5)'], [1, 'rgba(226,234,248,0)']])); }
      for (let i = 0; i < 90; i++) { const u = d.r(-1, 1), v0 = d.r(0.02, 0.5), v1 = v0 + d.r(0.08, 0.32), X = v => cx + u * (tw + (hw - tw) * v * 0.92), Y = v => base - ht * (1 - v) ** 1.75; line(x, [[X(v0), Y(v0)], [X((v0 + v1) / 2) + d.r(-2, 2), Y((v0 + v1) / 2)], [X(v1), Y(v1)]], u < 0.1 ? `rgba(86,108,160,${d.r(0.1, 0.32)})` : `rgba(255,232,220,${d.r(0.12, 0.4)})`, d.r(0.8, 3)); }
      // versant est dans la lumière du matin, ouest à l'ombre
      x.fillStyle = lin(x, 0, 0, [[0, 'rgba(70,92,150,.4)'], [0.46, 'rgba(80,100,156,.26)'], [0.56, 'rgba(255,214,196,.1)'], [1, 'rgba(255,196,160,.45)']], cx - hw * 0.8, cx + hw * 0.8); x.fillRect(0, 0, W, H); x.restore();
      const fog = (y, h, a) => { x.fillStyle = lin(x, y - h, y + h, [[0, 'rgba(255,246,238,0)'], [0.5, `rgba(255,246,238,${a})`], [1, 'rgba(255,246,238,0)']]); x.fillRect(0, y - h, W, h * 2); };
      fog(base - 24, 34, 0.9); crag(x, base - 6, 26, 52, lin(x, base - 24, lk, [[0, '#8fa3b4'], [1, '#c9cfd6']]), 0.6, lk); fog(base - 1, 16, 0.75); crag(x, base + 3, 16, 57, '#5d7686', 0.7, lk);
      x.fillStyle = lin(x, lk, H, [[0, '#f3dfd6'], [0.35, '#bccde2'], [1, '#8fb0d2']]); x.fillRect(0, lk, W, H); mirror(x, lk, H - lk, 0.62, 0.92); x.fillStyle = lin(x, lk, H, [[0, 'rgba(200,216,236,0)'], [1, 'rgba(142,176,212,.72)']]); x.fillRect(0, lk, W, H); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(0, lk, W, 1.1);
    });
    // brume au ras du lac
    const m = sprite('scFm', 320, 60, x => { x.scale(1, 0.18); glow(x, 160, 166, 160, '255,250,246', 0.95); }); for (let i = 0; i < 4; i++) { const x = (rnd(i + 6) * W * 2 + t * (3.5 + i * 1.7)) % (W + 420) - 210; g.globalAlpha = 0.75; g.drawImage(m, x - 190, lk - 34 + i * 5, 380, 46 + i * 5); } g.globalAlpha = 1;
    shimmer(t, lk + 6, H, 30, '255,255,255', 0.55); twinkle(12, 60, lk + 12, H * 0.94, '255,248,232', 5, t);
    const w = wind(t); [[0.02, 1.02, 0.95], [0.15, 1.05, 0.7], [0.97, 1.03, 0.86], [0.86, 1.07, 0.6]].forEach(([x, y, k], i) => hang(susuki(i % 3), W * x, H * y, 65, 230, w * 0.05 + sin(t * 1.2 + i) * 0.02, k));
  },
};

/* ---------- Okinawa : lagon, vagues qui montent sur le sable ---------- */
const palm = () => sprite('scPa', 320, 250, x => {
  const d = dice(26); [[2.42, 235], [2.75, 260], [3.08, 245], [2.1, 190], [1.8, 150], [3.35, 190]].forEach(([a, l], f) => { const P = u => [322 + cos(a) * l * u, 8 + sin(a) * l * u + u * u * l * 0.34]; for (let i = 4; i < 44; i++) { const u = i / 44, [px, py] = P(u), [qx, qy] = P(u + 0.02), an = Math.atan2(qy - py, qx - px), L = l * 0.3 * sin(PI * min(1, u * 0.86 + 0.13)); [-1, 1].forEach(s => { const r = an + s * (0.72 - u * 0.25) + d.r(-0.06, 0.06); x.save(); x.translate(px, py); x.rotate(r + (s < 0 ? 0.12 : 0.1)); x.fillStyle = lin(x, 0, 0, [[0, '#1f7a58'], [0.6, s < 0 ? '#58b87a' : '#3a9a68'], [1, '#9ad890']], 0, L); x.beginPath(); x.moveTo(0, -1.4); x.quadraticCurveTo(L * 0.5, -2.8, L, 0); x.quadraticCurveTo(L * 0.5, 2.2, 0, 1.4); x.fill(); x.restore(); }); } x.strokeStyle = '#c4dc8e'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 20; i++) { const p = P(i / 20); i ? x.lineTo(...p) : x.moveTo(...p); } x.stroke(); });
  [[262, 36, 21], [296, 74, 18], [222, 22, 15]].forEach(([a, b, r]) => { for (let k = 0; k < 5; k++) { const an = k * TAU / 5 + 0.4, px = a + cos(an) * r * 0.55, py = b + sin(an) * r * 0.55, q = x.createRadialGradient(a, b, 1, px, py, r * 0.8); q.addColorStop(0, '#a80f38'); q.addColorStop(0.5, '#f03a5c'); q.addColorStop(1, '#ff8a98'); oval(x, px, py, r * 0.62, r * 0.48, q, an); } line(x, [[a, b], [a - r * 0.6, b + r * 0.72]], '#ffd66a', 2); for (let k = 0; k < 4; k++) disc(x, a - r * (0.42 + k * 0.06), b + r * (0.5 + k * 0.08), 1.5, '#fff0a8'); });
});
export const okinawa = {
  max: 0, spawn: p => p, update: () => true, draw() {},
  back(t) {
    const hz = H * 0.37, sh = H * 0.835;
    fond('scOk', x => {
      const d = dice(25);
      x.fillStyle = lin(x, 0, hz, [[0, '#e9fbf8'], [0.35, '#bfeaf4'], [0.75, '#a4e0f2'], [1, '#e2f8f6']]); x.fillRect(0, 0, W, H);
      x.fillStyle = lin(x, hz, sh, [[0, '#2590c2'], [0.14, '#25aecb'], [0.45, '#3cccca'], [0.78, '#8cebda'], [1, '#d4f8e8']]); x.fillRect(0, hz, W, sh - hz + 40);
      // îles et récif de corail vu à travers l'eau
      [[0.72, 80, 13, '#6fb2b8'], [0.2, 54, 8, '#8cc4c6']].forEach(([a, w, h, c]) => { x.fillStyle = c; x.beginPath(); x.moveTo(W * a - w, hz + 1); x.bezierCurveTo(W * a - w * 0.5, hz - h * 1.6, W * a + w * 0.2, hz - h * 1.2, W * a + w * 0.4, hz - h * 0.6); x.quadraticCurveTo(W * a + w * 0.8, hz - h * 0.2, W * a + w, hz + 1); x.fill(); x.fillStyle = 'rgba(255,248,226,.8)'; x.fillRect(W * a - w * 0.9, hz - 1, w * 1.8, 1.6); });
      for (let i = 0; i < 46; i++) { const u = d.r(0.1, 0.86), y = hz + u * (sh - hz), s = 0.3 + u * 1.5, a = d() * W; for (let k = 0; k < 7; k++) oval(x, a + d.r(-26, 26) * s, y + d.r(-4, 4) * s, d.r(6, 18) * s, d.r(1.6, 4.4) * s, `rgba(${d.of(['16,120,150', '20,140,150', '60,120,130'])},${d.r(0.06, 0.15)})`); }
      for (let i = 0; i < 150; i++) { const u = d() ** 1.4, y = hz + 3 + u * (sh - hz) * 0.94; x.strokeStyle = `rgba(255,255,255,${0.12 + d() * 0.22})`; x.lineWidth = 0.6 + u * 1.3; const a = d() * W, l = 6 + u * 50; x.beginPath(); x.moveTo(a, y); x.quadraticCurveTo(a + l / 2, y - 1 - u * 4, a + l, y); x.stroke(); }
      // plage : sable mouillé là où la vague monte, puis sable sec
      x.fillStyle = lin(x, sh - 10, H, [[0, 'rgba(226,206,168,0)'], [0.12, '#e3cda2'], [0.3, '#f0dcb4'], [1, '#fbeccd']]); x.fillRect(0, sh - 10, W, H);
      for (let i = 0; i < 1500; i++) { x.fillStyle = d() < 0.5 ? 'rgba(178,140,90,.2)' : 'rgba(255,255,255,.4)'; x.fillRect(d() * W, d.r(sh + 14, H), 1.2, 1.2); }
      const star = (a, b, r, c) => { x.save(); x.translate(a, b); x.scale(1, 0.72); x.rotate(0.4); oval(x, 3, 5, r, r * 0.7, 'rgba(150,112,70,.25)'); x.strokeStyle = c; x.lineCap = 'round'; for (let k = 0; k < 5; k++) { const n = k * TAU / 5; line(x, [[0, 0], [cos(n) * r, sin(n) * r]], c, r * 0.46); } for (let k = 0; k < 5; k++) for (let j = 1; j < 4; j++) disc(x, cos(k * TAU / 5) * r * j * 0.27, sin(k * TAU / 5) * r * j * 0.27, 0.8, '#ffe0c0'); x.restore(); };
      star(W * 0.76, H * 0.945, 13, '#ff8a5a');
      [[0.2, 0.955, 9, '#ffd9cf'], [0.45, 0.975, 7, '#fff2e2'], [0.9, 0.98, 6, '#ffd9cf']].forEach(([a, b, r, c]) => { oval(x, W * a + 2, H * b + 3, r, r * 0.5, 'rgba(150,112,70,.25)'); x.fillStyle = c; x.beginPath(); x.moveTo(W * a, H * b + r * 0.5); x.arc(W * a, H * b, r, PI * 1.02, -0.02); x.fill(); for (let k = 0; k < 6; k++) { const n = PI + (k + 0.5) * PI / 6; line(x, [[W * a, H * b + r * 0.5], [W * a + cos(n) * r * 0.94, H * b + sin(n) * r * 0.94]], 'rgba(214,140,120,.5)', 0.8); } });
    });
    const C = cumulus('b', 260, 130, 12), D = cumulus('a', 420, 300, 11); g.globalAlpha = 0.95; g.drawImage(D, (W * 0.05 + t * 1.3) % (W + 260) - 170, hz - 108, 168, 120); g.drawImage(C, (W * 0.8 + t * 1.9) % (W + 260) - 170, hz - 62, 134, 67); g.globalAlpha = 1;
    twinkle(34, 5, hz + 6, sh - 30, '255,255,255', 6, t);
    // houle : trois lignes d'écume roulent vers la plage et s'y brisent
    for (let i = 0; i < 3; i++) { const u = (t * 0.075 + i / 3) % 1, y = hz + (sh - hz) * (0.6 + u * 0.4), a = sin(PI * u) ** 0.8; g.strokeStyle = '#fff'; [[0.75, 2 + u * 3.2, 0], [0.3, 5 + u * 7, 4]].forEach(([k, lw, o]) => { g.globalAlpha = a * k; g.lineWidth = lw; g.beginPath(); for (let x = -10; x <= W + 10; x += 13) { const v = y + o + sin(x * 0.017 + i * 2.4 + t * 0.2) * 7 + sin(x * 0.055 + i) * 2.4; x < 0 ? g.moveTo(x, v) : g.lineTo(x, v); } g.stroke(); }); }
    // la dernière vague monte vite, s'arrête, puis se retire lentement en laissant sa mousse
    const c = (t * 0.15) % 1, up = c < 0.36 ? 1 - (1 - c / 0.36) ** 2.4 : 1 - ((c - 0.36) / 0.64) ** 1.6, edge = x => sh + 4 + up * 26 + sin(x * 0.021 + 1) * 8 + sin(x * 0.06 + 2) * 3;
    g.globalAlpha = 1; g.fillStyle = lin(g, sh - 14, sh + 40, [[0, 'rgba(200,246,232,0)'], [0.4, 'rgba(196,244,230,.72)'], [1, 'rgba(226,250,240,.5)']]); g.beginPath(); g.moveTo(-5, sh - 14); g.lineTo(W + 5, sh - 14); for (let x = W + 5; x >= -8; x -= 11) g.lineTo(x, edge(x)); g.fill();
    [[1, 3.4, 0], [0.55, 1.6, -6], [0.35, 1.2, -13]].forEach(([a, lw, o]) => { g.globalAlpha = a * (0.55 + 0.45 * up); g.strokeStyle = '#fff'; g.lineWidth = lw; g.beginPath(); for (let x = -8; x <= W + 8; x += 11) x < 0 ? g.moveTo(x, edge(x) + o) : g.lineTo(x, edge(x) + o + sin(x * 0.2) * (o ? 1.4 : 0.6)); g.stroke(); }); g.globalAlpha = 1;
    hang(palm(), W + 8, -8, 318, 6, wind(t) * 0.022, min(1.02, W / 390));
  },
};
export { susuki, hang, wind };   // hautes herbes reprises par Yuyake et Kitsune
