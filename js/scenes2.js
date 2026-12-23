/* Yuyake, Koi, Arashiyama, Iya, Sakurajima et Pachinko. Mêmes règles que scenes.js : décor fixe peint une fois, seul ce qui bouge est repeint. */
import { g, W, H, gust, cached, sprite } from './seasons.js';
import { fond, lin, glow, ridge, halo, spark, rnd, rr } from './regions.js';
import { TAU, dice, disc, oval, poly, line, light, crown, hang, wind, susuki, pick, greenLeaf, crag, mirror, wagasa, shimmer } from './scenes.js';

const { sin, cos, min, max, abs, PI, exp, round, floor, atan2, hypot } = Math;
const mix = (a, b, k) => `rgb(${a.map((v, i) => round(v + (b[i] - v) * k))})`;
const calque = (key, fn) => cached(key + W + 'x' + H, fn);
const smooth = k => k * k * (3 - 2 * k);

/* ---------- Yuyake : le passage à niveau, au bout d'une rue de village ---------- */
// vue un peu en hauteur : la rue file vers le soleil, le sol est à hz + G / z, un mètre y mesure G / z / 4
const YU = () => ({ hz: H * 0.7, G: H * 0.182, vx: W * 0.44, rail: H * 0.815 });
const cumul = i => sprite('yuC' + i, 230, 130, x => {   // nuages éclairés par en dessous
  x.translate(112, 66); x.fillStyle = lin(x, -48, 44, [[0, '#5d4796'], [0.5, '#b0608f'], [0.85, '#f0956c'], [1, '#ffc58a']]);
  x.beginPath(); [[[-50, 8, 30], [-14, -10, 40], [28, 0, 34], [62, 10, 22], [-80, 16, 18], [6, 18, 26]], [[-58, 12, 22], [-26, -2, 32], [16, -14, 38], [54, 6, 28], [82, 18, 15], [0, 20, 24]], [[-70, 18, 16], [-40, 4, 28], [0, 0, 34], [38, -6, 30], [70, 14, 20], [20, 20, 22]]][i].forEach(([a, b, r]) => { x.moveTo(a + r, b); x.arc(a, b, r, 0, TAU); }); x.fill();
});
// voiture de train : caisse crème et rouge, fenêtres allumées, voyageurs
const TW = 392;
const wagon = cab => sprite('yuW' + cab, TW, 96, x => {
  const top = 14, bas = 82, d = dice(3 + cab), body = () => { x.beginPath(); x.roundRect(2, top, TW - 4, bas - top - 8, cab ? [6, 20, 4, 4] : 5); };
  x.strokeStyle = '#1d1230'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(70, top); x.lineTo(92, 2); x.lineTo(114, top); x.moveTo(80, 2); x.lineTo(106, 2); x.stroke(); x.fillStyle = '#2a1a3c'; x.fillRect(150, top - 5, 70, 6); x.fillRect(262, top - 5, 54, 6);
  x.fillStyle = '#140c20'; x.fillRect(16, bas - 9, TW - 32, 9); [40, 74, TW - 74, TW - 40].forEach(a => { disc(x, a, bas, 8, '#0e0818'); disc(x, a, bas, 3, '#5a3a50'); });
  body(); x.fillStyle = lin(x, top, bas - 8, [[0, '#6a4468'], [0.12, '#a8667a'], [0.3, '#8a5270'], [0.62, '#7a4466'], [0.63, '#8e2f3e'], [0.8, '#7a2536'], [1, '#43182e']]); x.fill();
  x.save(); body(); x.clip(); x.fillStyle = 'rgba(255,196,130,.8)'; x.fillRect(0, top, TW, 1.6);
  const win = (a, w) => { x.fillStyle = lin(x, top + 11, top + 33, [[0, '#fff0c0'], [1, '#ffc470']]); x.beginPath(); x.roundRect(a, top + 11, w, 22, 2.5); x.fill(); };
  for (let k = 0; k < 3; k++) { const a = 26 + k * 122; x.fillStyle = 'rgba(40,16,36,.55)'; x.fillRect(a - 2, top + 7, 34, 54); x.fillStyle = '#9a5a72'; x.fillRect(a, top + 8, 14.4, 52); x.fillRect(a + 15.6, top + 8, 14.4, 52); win(a + 2.4, 9.6); win(a + 18, 9.6);
    if (k < 2 || !cab) for (let j = 0; j < 2; j++) win(a + 42 + j * 38, 32); }
  if (cab) { win(TW - 66, 24); x.fillStyle = lin(x, top + 8, top + 34, [[0, '#d8ecff'], [1, '#8a9ac0']]); x.beginPath(); x.moveTo(TW - 24, top + 9); x.lineTo(TW - 8, top + 14); x.lineTo(TW - 3, top + 34); x.lineTo(TW - 24, top + 34); x.fill(); }
  // têtes des voyageurs, assis dos à la vitre
  for (let i = 0; i < 9; i++) { const a = 72 + floor(d() * 3) * 122 + d.r(0, 58), y = top + 27; if (a > TW - 40 || (cab && a > 300)) continue; disc(x, a, y - 2, 4.3, '#4a2038'); x.fillStyle = '#4a2038'; x.beginPath(); x.ellipse(a, y + 8, 8, 6.5, 0, PI, 0); x.fill(); }
  x.restore();
});
// écolier vu de dos : chapeau jaune, cartable
const ecolier = i => sprite('yuE' + i, 44, 66, x => {
  const D = '#1a1020'; [[17, 1], [24.5, 0]].forEach(([a, k]) => { x.fillStyle = '#c98a78'; x.fillRect(a, 44, 4.4, 13); x.fillStyle = '#f0dcd0'; x.fillRect(a, 53, 4.4, 5); oval(x, a + 2.2, 60, 3.6, 2.4, D); });
  if (i) poly(x, [[14, 34], [32, 34], [35, 47], [11, 47]], '#2a2348'); else { x.fillStyle = '#2a2348'; x.fillRect(14.5, 36, 17, 11); }
  x.fillStyle = '#4a3a62'; x.beginPath(); x.roundRect(12.5, 22, 21, 17, 5); x.fill(); if (!i) { x.beginPath(); x.roundRect(9.5, 24, 5, 15, 2.5); x.roundRect(31.5, 24, 5, 15, 2.5); x.fill(); }
  const c = i ? ['#c03a3e', '#8a2230'] : ['#3a3250', '#241c38']; x.fillStyle = lin(x, 22, 41, [[0, c[0]], [1, c[1]]]); x.beginPath(); x.roundRect(14, 22.5, 18, 18.5, 3.5); x.fill(); x.fillStyle = c[1]; x.fillRect(14.6, 33, 16.8, 1.2); disc(x, 23, 36, 1.4, '#f0c870');
  disc(x, 23, 15, 7.2, '#22142a'); if (i) { oval(x, 15, 20, 2.6, 4.6, '#22142a', 0.3); oval(x, 31, 20, 2.6, 4.6, '#22142a', -0.3); }
  x.fillStyle = lin(x, 4, 15, [[0, '#ffd45a'], [1, '#d8942e']]); x.beginPath(); x.ellipse(23, 12.5, 7.8, 8, 0, PI, 0); x.fill(); oval(x, 23, 12.6, 11.5, 2.5, '#c8862a'); x.strokeStyle = 'rgba(255,226,170,.8)'; x.lineWidth = 1; x.beginPath(); x.arc(23, 12.5, 7.8, PI * 1.05, PI * 1.6); x.stroke();
});
const barre = L => sprite('yuB' + round(L), L + 26, 16, x => { x.fillStyle = '#1a1020'; x.beginPath(); x.roundRect(0, 1, 24, 14, 3); x.fill(); x.save(); x.beginPath(); x.roundRect(20, 4.6, L, 6.8, 3); x.clip(); x.fillStyle = lin(x, 4, 12, [[0, '#ffdf6a'], [1, '#d89a2a']]); x.fillRect(18, 4, L + 6, 8); x.fillStyle = '#20142a'; for (let a = 34; a < L + 24; a += 26) poly(x, [[a, 4], [a + 13, 4], [a + 10, 12], [a - 3, 12]], '#20142a'); x.restore(); });
function signal(x, a, base, s) {   // mât du passage à niveau, croix et deux feux
  const y = v => base - v * s;
  x.fillStyle = '#1a1020'; x.fillRect(a - 3 * s, y(128), 6 * s, 128 * s); for (let k = 0; k < 5; k++) { x.fillStyle = '#e8b83a'; x.fillRect(a - 3 * s, y(12 + k * 17), 6 * s, 8.5 * s); }
  x.fillStyle = 'rgba(255,190,120,.55)'; x.fillRect(a + 2 * s, y(128), 1 * s, 128 * s); x.fillStyle = '#1a1020'; x.fillRect(a - 9 * s, y(4), 18 * s, 5 * s);
  [0.62, -0.62].forEach(r => { x.save(); x.translate(a, y(114)); x.rotate(r); x.fillStyle = '#1a1020'; x.fillRect(-26 * s, -4.4 * s, 52 * s, 8.8 * s); for (let k = -25; k < 24; k += 12.5) poly(x, [[k * s, -3.3 * s], [(k + 6.2) * s, -3.3 * s], [(k + 6.2) * s, 3.3 * s], [k * s, 3.3 * s]], '#ffd24a'); x.restore(); });
  x.fillStyle = '#1a1020'; x.fillRect(a - 26 * s, y(80), 52 * s, 5 * s); [-19, 19].forEach(o => { disc(x, a + o * s, y(78), 11 * s, '#140c1a'); disc(x, a + o * s, y(78), 7 * s, '#4a1618'); x.strokeStyle = 'rgba(255,190,120,.4)'; x.lineWidth = s; x.beginPath(); x.arc(a + o * s, y(78), 10.4 * s, -1.2, 0.6); x.stroke(); });
}
export const yuyake = {
  max: 14,
  // poussières dorées dans la lumière du soir
  spawn: (p, first) => Object.assign(p, { x: rr(0, W), y: rr(H * 0.4, H * 0.9), r: rr(0.8, 1.9), t: first ? rr(0, 5) : 0, life: rr(4, 8), vx: rr(4, 12) }),
  update: (p, dt) => { p.t += dt; p.x += (p.vx + gust * 40) * dt; p.y -= 3 * dt; return p.t < p.life; },
  draw: p => { g.globalAlpha = 0.75 * sin(p.t / p.life * PI); g.drawImage(halo('255,226,160'), p.x - p.r * 3, p.y - p.r * 3, p.r * 6, p.r * 6); g.globalAlpha = 1; },
  back(t) {
    const { hz, G, vx, rail } = YU(), gy = z => hz + G / z, px = (m, z) => m * G / z / 4, X = (m, z) => vx + px(m, z);
    const s = this.st && this.st.W === W && this.st.H === H ? this.st : (this.st = { W, H, next: t + 3, tr: null, arm: 0, clouds: [0, 1, 2, 3].map(i => ({ x: W * (0.12 + i * 0.3), y: H * [0.13, 0.27, 0.4, 0.2][i], s: [1.05, 0.72, 0.5, 0.85][i], v: [9, 6, 4, 7][i], k: i % 3 })) });
    const dt = min(0.05, t - (s.lt ?? t)); s.lt = t;
    const R = min(W * 0.115, 48), sy = hz - R * 0.55;
    fond('yuS', x => {
      x.fillStyle = lin(x, 0, hz, [[0, '#1e1844'], [0.26, '#4a3a8a'], [0.5, '#a85694'], [0.7, '#f07e62'], [0.86, '#ffb468'], [1, '#ffe2a6']]); x.fillRect(0, 0, W, H);
      for (let i = 0; i < 46; i++) disc(x, rr(0, W), rr(0, H * 0.22), rr(0.4, 1), `rgba(255,255,255,${rr(0.2, 0.7)})`);
      glow(x, vx, sy, R * 6, '255,214,140', 0.75); glow(x, vx, sy, R * 2.4, '255,244,206', 0.9);
      disc(x, vx, sy, R, lin(x, sy - R, sy + R, [[0, '#fffbe6'], [1, '#ffd98a']]));
      for (let i = 0; i < 9; i++) { const y = hz - rr(6, 130); oval(x, vx + rr(-W * 0.5, W * 0.5), y, rr(40, 120), rr(1, 2.6), `rgba(255,${190 + i * 5},${140 + i * 6},${rr(0.25, 0.6)})`); }
    });
    // les nuages passent, éclairés par en dessous
    for (const c of s.clouds) { c.x += (c.v + gust * 30) * dt; if (c.x > W + 125 * c.s) c.x = -125 * c.s; g.globalAlpha = 0.72 + c.s * 0.26; g.drawImage(cumul(c.k), c.x - 112 * c.s, c.y - 66 * c.s, 230 * c.s, 130 * c.s); } g.globalAlpha = 1;
    const poteaux = (x, de, a) => {
      // poteaux électriques qui suivent la rue
      const tint = z => mix([40, 22, 56], [214, 116, 116], 1 - exp(-(z - 1.6) / 7)), Z = [13, 8.4, 5.6, 3.8, 2.6, 1.86, 1.28, 0.8], P = Z.map(z => [X(4.5, z), gy(z), px(11.6, z), z]);
      const poteau = ([a, y, h, z], i) => {
        const c = tint(max(1.6, z)), w = px(0.34, z); if (i) { const [pa, py, ph, pz] = P[i - 1]; x.strokeStyle = tint(max(1.6, z)); x.lineWidth = max(0.5, 1.5 / z); [[-1.2, 0.95], [1.2, 0.95], [-0.8, 0.87], [0.9, 0.78]].forEach(([o, k]) => { const x0 = pa + px(o, pz), y0 = py - ph * k, x1 = a + px(o, z), y1 = y - h * k; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + px(0.9, z), x1, y1); x.stroke(); }); }
        poly(x, [[a - w * 0.6, y], [a - w * 0.38, y - h], [a + w * 0.38, y - h], [a + w * 0.6, y]], c); x.fillStyle = c; [[0.95, 1.6], [0.87, 1.15]].forEach(([k, m]) => x.fillRect(a - px(m, z), y - h * k, px(m * 2, z), w * 0.55)); if (z < 6 && i % 2) { x.beginPath(); x.roundRect(a + w * 0.3, y - h * 0.8, px(0.75, z), px(1.2, z), w * 0.3); x.fill(); }
        x.fillStyle = 'rgba(255,196,130,.7)'; x.fillRect(a - w * 0.5, y - h, max(0.5, w * 0.16), h);
      };
      P.forEach((p, i) => i >= de && i < a && poteau(p, i));
    };
    fond('yuT', x => {
      const d = dice(11), tint = z => mix([40, 22, 56], [214, 116, 116], 1 - exp(-(z - 1.6) / 7));
      ridge(x, hz - 12, 30, 4, 2.4, lin(x, hz - 44, hz, [[0, '#b8607e'], [1, '#f0a07a']])); ridge(x, hz - 2, 16, 6, 0.6, lin(x, hz - 18, hz + 6, [[0, '#8e4a74'], [1, '#d07c74']]));
      glow(x, vx, hz, R * 2.2, '255,226,150', 0.55);
      // sol : champs de chaque côté, rue au milieu où coule la lumière du soleil
      x.fillStyle = lin(x, hz, H, [[0, '#b0606c'], [0.18, '#6e3a5c'], [0.6, '#38203f'], [1, '#1b1026']]); x.fillRect(0, hz, W, H - hz);
      for (let i = 0; i < 26; i++) { const z = 1.7 + i * 0.5; x.fillStyle = `rgba(255,176,120,${0.26 / (1 + i * 0.1)})`; x.fillRect(0, gy(z), W, 0.8); }
      poly(x, [[vx - 1, hz], [vx + 1, hz], [X(3.1, 0.55), gy(0.55)], [X(-3.1, 0.55), gy(0.55)]], lin(x, hz, H, [[0, '#ffc88a'], [0.14, '#c47c74'], [0.45, '#6e4460'], [1, '#33203e']]));
      poly(x, [[vx - 0.5, hz], [vx + 0.5, hz], [X(0.9, 0.55), gy(0.55)], [X(-0.9, 0.55), gy(0.55)]], lin(x, hz, H, [[0, 'rgba(255,240,190,.95)'], [0.35, 'rgba(255,190,130,.4)'], [1, 'rgba(255,170,120,0)']]));
      [-2.75, 2.75].forEach(m => poly(x, [[X(m - 0.06, 40), gy(40)], [X(m + 0.06, 40), gy(40)], [X(m + 0.08, 0.55), gy(0.55)], [X(m - 0.08, 0.55), gy(0.55)]], 'rgba(255,226,196,.6)'));
      // maisons, de la plus lointaine à la plus proche : toit de tuiles, liseré de soleil du côté de la rue
      const maison = (m, z, w, h, lit) => {
        const s0 = m < 0 ? 1 : -1, a = X(m - w / 2, z), b = X(m + w / 2, z), y = gy(z), e = y - px(h, z), o = px(0.8, z), r = px(h * 0.42 + 0.7, z), c = tint(z);
        x.fillStyle = c; x.fillRect(a, e, b - a, y - e + 2);
        x.fillStyle = mix([26, 14, 40], [196, 100, 110], 1 - exp(-(z - 1.6) / 7)); x.beginPath(); x.moveTo(a - o, e + px(0.25, z)); x.quadraticCurveTo(a + (b - a) * 0.12, e - r * 0.3, a + (b - a) * 0.24, e - r); x.lineTo(b - (b - a) * 0.24, e - r); x.quadraticCurveTo(b - (b - a) * 0.12, e - r * 0.3, b + o, e + px(0.25, z)); x.fill();
        const k = s0 > 0 ? b : a, n = k - s0 * (b - a) * 0.24; x.strokeStyle = `rgba(255,190,120,${0.85 - min(0.6, z * 0.05)})`; x.lineWidth = max(0.6, 2.4 / z); x.beginPath(); x.moveTo(a + (b - a) * 0.24, e - r); x.lineTo(b - (b - a) * 0.24, e - r); x.moveTo(n, e - r); x.quadraticCurveTo(k - s0 * (b - a) * 0.12, e - r * 0.3, k + s0 * o, e + px(0.25, z)); x.moveTo(k, e + 2); x.lineTo(k, y); x.stroke();
        if (lit) for (let i = 0; i < lit; i++) { const q = a + (b - a) * (0.18 + i * 0.34), u = px(1.3, z), v = px(1.2, z), f = y - px(h * 0.62, z); x.fillStyle = '#ffce7e'; x.fillRect(q, f, u, v); glow(x, q + u / 2, f + v / 2, u * 1.5, '255,196,110', 0.4); x.fillStyle = 'rgba(70,30,50,.7)'; x.fillRect(q + u / 2 - 0.5, f, 1, v); x.fillRect(q, f + v / 2 - 0.5, u, 1); }
      };
      const arbre = (m, z, h) => crown(x, X(m, z), gy(z) - px(h * 0.6, z), px(h * 0.5, z), px(h * 0.46, z), 22, [mix([214, 112, 96], [240, 160, 120], min(1, z / 14)), mix([112, 52, 78], [210, 118, 112], min(1, z / 14)), mix([58, 30, 62], [190, 100, 108], min(1, z / 14)), mix([36, 18, 48], [180, 94, 106], min(1, z / 14))], d);
      for (let i = 0; i < 26; i++) { const sd = i % 2 ? 1 : -1; maison(sd * d.r(7, 60), 24 - i * 0.45, d.r(7, 11), d.r(3.4, 6), 0); }
      [[-8.5, 11, 8, 4.4, 0], [9, 10, 8, 5.2, 1], [-17, 9, 9, 5, 1], [-8.8, 7, 8, 5.4, 2], [18, 8, 9, 4.6, 0], [9.6, 6.2, 8, 4.4, 2]].forEach(a => maison(...a)); arbre(15, 5.6, 9); arbre(-15.5, 5.4, 8);
      [[-9.4, 4.3, 9, 5.6, 2], [10.6, 3.9, 9, 5.8, 2], [-20, 3.8, 9, 4.6, 1]].forEach(a => maison(...a)); arbre(-15.6, 3.1, 8.5); arbre(18, 3, 8); maison(-10.4, 2.75, 9, 4.8, 2); arbre(11.6, 2.5, 6.4);
      poteaux(x, 0, 6);
      // voie ferrée : ballast, traverses, deux rails qui accrochent la lumière, planches au milieu de la rue
      x.fillStyle = lin(x, rail - 13, rail + 17, [[0, '#4a2c48'], [1, '#24142e']]); x.fillRect(0, rail - 13, W, 30); for (let i = 0; i < 420; i++) disc(x, d() * W, rail + d.r(-12, 16), d.r(0.5, 1.3), d.of(['rgba(255,180,130,.3)', 'rgba(20,10,28,.6)', 'rgba(150,90,110,.4)']));
      x.fillStyle = '#1c1024'; for (let a = -6; a < W; a += 17) poly(x, [[a, rail + 11], [a + 9, rail + 11], [a + 8, rail - 8], [a + 1.5, rail - 8]], '#1c1024');
      const l = X(-3.4, G / (rail - hz)), r = X(3.4, G / (rail - hz)); poly(x, [[l + 5, rail - 13], [r - 5, rail - 13], [r + 4, rail + 16], [l - 4, rail + 16]], lin(x, rail - 13, rail + 16, [[0, '#8a5668'], [1, '#573450']])); for (let k = 1; k < 6; k++) { x.fillStyle = 'rgba(40,20,44,.45)'; x.fillRect(l - 3, rail - 13 + k * 4.9, r - l + 6, 1); }
      [[rail - 6, 2], [rail + 7, 2.6]].forEach(([y, h]) => { x.fillStyle = '#160c1c'; x.fillRect(0, y + h, W, 1.6); x.fillStyle = lin(x, 0, 0, [[0, '#c0808a'], [0.44, '#fff0c8'], [1, '#c0808a']], 0, W); x.fillRect(0, y, W, h); });
      signal(x, X(4.3, 1.86), gy(1.86), 0.72);
    });
    // un train local passe de temps en temps ; la sonnerie clignote et les barrières descendent avant lui
    if (!s.tr && t > s.next) s.tr = { t0: t, dir: rnd(floor(t)) < 0.5 ? 1 : -1 };
    let ring = false, tx = null; const N = 3, LEN = TW * N;
    if (s.tr) { const u = t - s.tr.t0 - 4.2; ring = true; if (u > 0) { tx = u * 270; if (tx > LEN + W + 40) { tx = null; if (u > (LEN + W + 40) / 270 + 1) { s.tr = null; s.next = t + rr(14, 26); ring = false; } } } }
    s.arm = max(0, min(1, s.arm + (ring ? dt / 2 : -dt / 2.4)));
    const far = barre(118), near = barre(W * 0.5), up = 1 - smooth(s.arm), rest = sin(t * 9) * 0.006 * (s.arm > 0.98 ? max(0, 1 - (s.down = (s.down || 0) + dt)) : (s.down = 0));
    // barrière d'en face
    hang(far, X(4.3, 1.86) - 6, gy(1.86) - 17, 10, 8, PI + up * 1.36 + rest, 0.78);
    if (tx !== null) {
      g.save(); if (s.tr.dir < 0) { g.translate(W, 0); g.scale(-1, 1); }
      for (let i = 0; i < N; i++) { const a = tx - (i + 1) * TW; if (a > W || a < -TW) continue; if (i === N - 1) { g.save(); g.translate(a + TW, 0); g.scale(-1, 1); g.drawImage(wagon(1), 0, rail - 86, TW, 96); g.restore(); } else g.drawImage(wagon(i ? 0 : 1), a, rail - 86, TW, 96); }
      if (tx < W + 60) { light(tx - 2, rail - 26, 46, '255,240,200', 0.95); light(tx + 40, rail - 14, 70, '255,226,170', 0.35); }
      // les fenêtres éclairent la rue par vagues
      g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,180,100,${0.07 + 0.05 * sin(tx * 0.08)})`; g.fillRect(0, rail + 8, W, 34); g.globalCompositeOperation = 'source-over'; g.restore();
    }
    // passage à niveau côté spectateur
    const mx = X(-4.5, 1.16), my = gy(1.16); fond('yuM', x => { oval(x, mx, my + 3, 26, 4, 'rgba(14,8,20,.55)'); poteaux(x, 6, 8); signal(x, mx, my, 1.06); });
    if (ring) [-1, 1].forEach(o => { const k = max(0, sin(t * 7.4) * o), a = mx + o * 20.1, b = my - 82.7; if (k < 0.05) return; disc(g, a, b, 7.4, `rgba(255,70,44,${k})`); light(a, b, 46, '255,70,40', 0.85 * k); const fa = X(4.3, 1.86) + o * 13.7, fb = gy(1.86) - 56; light(fa, fb, 22, '255,70,40', 0.9 * k); });
    hang(near, mx + 12, my - 22, 10, 8, -up * 1.36 - rest, 1);
    // deux écoliers attendent, la petite fait signe au train
    const ey = H * 0.945, ex = X(1.7, 0.78);
    [[0, 0, 1.05], [36, 3, 0.94]].forEach(([o, q, k], i) => { oval(g, ex + o, ey + q, 13 * k, 3 * k, 'rgba(16,8,22,.5)'); if (i && tx !== null && tx > W * 0.3 && tx < LEN + W * 0.6) { g.save(); g.translate(ex + o + 10, ey + q - 36); g.rotate(0.5 + sin(t * 9) * 0.32); g.strokeStyle = '#4a3a62'; g.lineWidth = 4.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -15); g.stroke(); disc(g, 0, -18, 2.7, '#c98a78'); g.restore(); } hang(ecolier(i), ex + o, ey + q, 23, 62, sin(t * 1.1 + i * 2) * 0.012, k); });
    const w = wind(t); [[0.0, 1.0, 0.74], [0.09, 1.04, 0.6], [0.17, 1.08, 0.46], [0.95, 1.02, 0.66], [0.88, 1.07, 0.48], [1.02, 1.0, 0.8]].forEach(([a, b, k], i) => hang(susuki(6 + i % 3), W * a, H * b, 65, 230, w * 0.05 + sin(t * 1.2 + i) * 0.02, k));
  },
};

/* ---------- Koi no Ike : bassin vu du dessus ---------- */
// chaque carpe est peinte une fois, droite, écailles comprises, puis ondule : l'image est posée par tranches le long de sa colonne
const KL = 240, KH = 104;   // cadre d'une carpe, tête à droite
const KOI = [   // robe, taches, taille
  { base: ['#ffffff', '#e4e0dc'], spots: [['#e8391f', 9]], L: 1.12 },                    // kohaku
  { base: ['#ffffff', '#e2dfdc'], spots: [['#e23c1e', 6], ['#1c1a20', 6, 0.5]], L: 1 },   // sanke
  { base: ['#ffc23a', '#d8861a'], spots: [], L: 1.05, or: 1 },                            // ogon
  { base: ['#26232a', '#121016'], spots: [['#e6401f', 6], ['#f8f4ee', 6, 0.8]], L: 1.08 },// showa
  { base: ['#ffffff', '#e2e0de'], spots: [], tancho: 1, L: 0.92 },                        // tancho
  { base: ['#ff7a2c', '#d04a12'], spots: [['#fff4e6', 4, 0.7]], L: 0.86 },                // orenji
  { base: ['#8fa9bd', '#56718c'], spots: [], asagi: 1, L: 0.96 },                         // asagi
];
const kw = s => KH * 0.235 * (s < 0.26 ? sin(PI * 0.5 * min(1, (s + 0.004) / 0.26)) ** 0.62 : 1 - 0.84 * smooth(min(1, (s - 0.26) / 0.56)));   // demi-largeur, s = 0 au museau
const koiBody = x => { const X = s => KL - 8 - s * 214; x.beginPath(); for (let i = 0; i <= 40; i++) { const s = i / 40 * 0.84; x.lineTo(X(s), KH / 2 - kw(s)); } for (let i = 40; i >= 0; i--) { const s = i / 40 * 0.84; x.lineTo(X(s), KH / 2 + kw(s)); } x.closePath(); };
const fin = (x, w, h, c) => { x.fillStyle = lin(x, 0, 0, [[0, c], [1, c.replace(/[\d.]+\)$/, '.3)')]], 0, -w); x.beginPath(); x.moveTo(0, -h * 0.14); x.bezierCurveTo(-w * 0.3, -h * 0.62, -w * 0.72, -h * 0.62, -w, -h * 0.42); x.quadraticCurveTo(-w * 0.8, 0, -w * 0.94, h * 0.3); x.bezierCurveTo(-w * 0.6, h * 0.42, -w * 0.25, h * 0.3, 0, h * 0.14); x.fill(); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 0.7; for (let k = -3; k <= 3; k++) { x.beginPath(); x.moveTo(0, k * h * 0.03); x.quadraticCurveTo(-w * 0.5, k * h * 0.12 - h * 0.05, -w * 0.88, k * h * 0.13 - h * 0.07); x.stroke(); } };
const finCol = f => f.or ? 'rgba(255,196,80,.92)' : f.asagi ? 'rgba(236,130,80,.9)' : f.base[0] === '#26232a' ? 'rgba(224,220,226,.9)' : f.base[0] === '#ff7a2c' ? 'rgba(255,150,90,.9)' : 'rgba(255,250,246,.92)';
const koiImg = i => sprite('koI' + i, KL, KH, x => {
  const f = KOI[i], d = dice(200 + i), X = s => KL - 8 - s * 214, cy = KH / 2;
  // queue à deux voiles
  for (const m of [-1, 1]) { x.save(); x.translate(X(0.8), cy); x.scale(1, m); const c = finCol(f); x.fillStyle = lin(x, 0, 0, [[0, c], [1, c.replace(/[\d.]+\)$/, '.35)')]], 0, -56); x.beginPath(); x.moveTo(4, 0); x.bezierCurveTo(-12, 6, -26, 24, -52, 27); x.bezierCurveTo(-46, 16, -40, 8, -34, 0); x.fill(); x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = 0.7; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-20, 3 + k * 2.6, -46 + k * 1.5, 4 + k * 5.2); x.stroke(); } x.restore(); }
  koiBody(x); x.fillStyle = lin(x, cy - 25, cy + 25, [[0, f.base[1]], [0.3, f.base[0]], [0.7, f.base[0]], [1, f.base[1]]]); x.fill();
  x.save(); koiBody(x); x.clip();
  // taches aux bords irréguliers, posées le long du dos
  f.spots.forEach(([c, n, k = 1], j) => { x.fillStyle = c; for (let q = 0; q < n; q++) { const u = 0.1 + (q + d.r(0.1, 0.7)) / n * 0.68, w = kw(u), a = X(u), b = cy + d.r(-0.6, 0.6) * w; for (let e = 0; e < 9; e++) oval(x, a + d.r(-9, 9) * k, b + d.r(-0.5, 0.5) * w * k, d.r(5, 11) * k, d.r(3.5, 8) * k, c, d.r(-0.6, 0.6)); } });
  if (f.tancho) oval(x, X(0.13), cy, 11, 9.5, '#e2301c');
  if (f.asagi) { for (const m of [-1, 1]) { x.fillStyle = 'rgba(232,104,52,.85)'; x.beginPath(); x.ellipse(X(0.34), cy + m * 25, 66, 8, 0, 0, TAU); x.fill(); } oval(x, X(0.1), cy, 20, 13, '#c4d4e0'); }
  // écailles en quinconce sur le corps, tête lisse
  x.lineWidth = 0.8; for (let r = 0, a = X(0.24); a > X(0.8); a -= 6.4, r++) for (let q = -5; q <= 5; q++) { const b = cy + (q + (r % 2) * 0.5) * 7; x.strokeStyle = f.asagi ? 'rgba(28,52,84,.5)' : f.or ? 'rgba(150,84,10,.4)' : 'rgba(70,40,40,.2)'; x.beginPath(); x.arc(a, b, 4.2, PI * 0.62, PI * 1.38); x.stroke(); x.strokeStyle = `rgba(255,255,255,${f.or ? 0.55 : 0.28})`; x.beginPath(); x.arc(a + 1, b, 4.2, PI * 0.7, PI * 1.1); x.stroke(); }
  // volume : flancs dans l'ombre, dos brillant
  x.fillStyle = lin(x, cy - 26, cy + 26, [[0, 'rgba(20,40,50,.4)'], [0.24, 'rgba(20,40,50,0)'], [0.72, 'rgba(20,40,50,0)'], [1, 'rgba(20,40,50,.5)']]); x.fillRect(0, 0, KL, KH);
  oval(x, X(0.34), cy - 7, 62, 3.2, 'rgba(255,255,255,.42)'); oval(x, X(0.09), cy - 5, 13, 3, 'rgba(255,255,255,.5)');
  x.strokeStyle = 'rgba(60,30,30,.28)'; x.lineWidth = 1.2; for (const m of [-1, 1]) { x.beginPath(); x.arc(X(0.12), cy, 17, m > 0 ? PI * 0.62 : PI * 1.12, m > 0 ? PI * 0.88 : PI * 1.38); x.stroke(); }
  x.restore();
  // nageoire du dos, yeux, barbillons
  x.fillStyle = finCol(f).replace(/[\d.]+\)$/, '.8)'); x.beginPath(); x.moveTo(X(0.3), cy); x.quadraticCurveTo(X(0.42), cy - 7.5, X(0.62), cy - 5); x.quadraticCurveTo(X(0.54), cy, X(0.3), cy); x.fill(); x.strokeStyle = 'rgba(80,50,50,.35)'; x.lineWidth = 0.7; for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(X(0.34 + k * 0.028), cy); x.lineTo(X(0.38 + k * 0.032), cy - 5.4); x.stroke(); }
  for (const m of [-1, 1]) { const b = cy + m * 13.2; disc(x, X(0.085), b, 2.7, f.or ? '#fff0c0' : '#d8d2c4'); disc(x, X(0.083), b, 1.9, '#15131a'); disc(x, X(0.08), b - 0.7, 0.6, '#fff'); x.strokeStyle = finCol(f); x.lineWidth = 1.1; x.beginPath(); x.moveTo(X(0.012), cy + m * 6); x.quadraticCurveTo(X(-0.02), cy + m * 11, X(0.004), cy + m * 14); x.stroke(); }
});
const koiFin = (i, k) => sprite('koF' + i + k, 60, 44, x => { x.translate(58, 22); fin(x, k ? 34 : 54, k ? 24 : 38, finCol(KOI[i])); });
function nageur(f, k) {
  const L = f.L, z = L / KL, N = 20, V = [];
  // la vague part de la tête et grandit vers la queue ; dans un virage, tout le corps se courbe
  const off = s => L * ((0.012 + 0.105 * s * s) * sin(f.sw - s * 4.2) - f.bend * 0.34 * s * s);
  for (let i = 0; i <= N; i++) { const s = i / N; V.push([L * (0.42 - s), off(s)]); }
  const strips = img => { const sw = img.width / N; for (let i = 0; i < N; i++) { const [x0, y0] = V[i], [x1, y1] = V[i + 1]; g.save(); g.translate((x0 + x1) / 2, (y0 + y1) / 2); g.rotate(atan2(y0 - y1, x0 - x1)); g.drawImage(img, img.width - (i + 1) * sw, 0, sw, img.height, -L / N / 2 - 0.35, -KH * z / 2, L / N + 0.7, KH * z); g.restore(); } };
  g.save(); g.translate(f.x + 9, f.y + 13); g.rotate(f.d); g.fillStyle = 'rgba(14,52,48,.17)'; g.beginPath(); { const e = V.map(([, b], i) => i < 17 ? kw(max(0, (i / N * KL - 8) / 214)) * z : (4 + (i - 16) * 5) * z); V.forEach(([a, b], i) => g.lineTo(a, b - e[i])); g.lineTo(V[18][0], V[18][1]); for (let i = N; i >= 0; i--) g.lineTo(V[i][0], V[i][1] + e[i]); } g.fill(); g.restore();
  g.save(); g.translate(f.x, f.y); g.rotate(f.d);
  // pectorales : elles rament, plus ouvertes dans les virages ; pelviennes plus petites
  [[4, 0.2, 0, 0.62], [10, 0.05, 1, 0.42]].forEach(([p, o, small, a]) => { const [x0, y0] = V[p], [x1, y1] = V[p + 1], r = atan2(y0 - y1, x0 - x1); for (const m of [-1, 1]) { g.save(); g.translate(x0, y0); g.rotate(r); g.translate(0, m * L * (small ? 0.062 : 0.088)); g.scale(1, m); g.rotate(-(a + 0.24 * sin(f.sw * 0.55 + (m > 0 ? 0.6 : 0) + p)) - max(0, m * f.bend) * 0.5); g.drawImage(koiFin(k, small), -58 * z, -22 * z, 60 * z, 44 * z); g.restore(); } });
  strips(koiImg(k)); g.restore();
}
// caustiques : mailles de lumière au fond, tuile qui se raccorde
const mailles = () => sprite('koM', 200, 200, x => {
  const c = x.canvas, n = c.width, im = x.createImageData(n, n), d = dice(77), P = Array.from({ length: 34 }, () => [d() * n, d() * n]);
  for (let b = 0; b < n; b += 2) for (let a = 0; a < n; a += 2) { let f1 = 1e9, f2 = 1e9; for (const [px, py] of P) { let u = abs(a - px), v = abs(b - py); if (u > n / 2) u = n - u; if (v > n / 2) v = n - v; const q = u * u + v * v; if (q < f1) { f2 = f1; f1 = q; } else if (q < f2) f2 = q; } const k = 255 * exp(-(f2 ** 0.5 - f1 ** 0.5) / n * 34); for (const o of [0, 1, n, n + 1]) { const e = (b * n + a + o) * 4; im.data[e] = im.data[e + 1] = im.data[e + 2] = 255; im.data[e + 3] = k; } }
  x.putImageData(im, 0, 0);
});
const feuille = i => sprite('koN' + i, 120, 120, x => {   // feuille de nénuphar
  const d = dice(90 + i); x.translate(60, 60); const r = 54, sh = () => { x.beginPath(); x.moveTo(0, 0); for (let k = 0; k <= 60; k++) { const a = 0.17 + k / 60 * (TAU - 0.34), q = r * (1 + 0.018 * sin(k * 0.9 + i)); x.lineTo(cos(a) * q, sin(a) * q); } x.closePath(); };
  const q = x.createRadialGradient(-10, -12, 4, 0, 0, r); q.addColorStop(0, '#8cc47a'); q.addColorStop(0.55, '#4f9a5e'); q.addColorStop(0.9, '#2f7a50'); q.addColorStop(1, '#8a9a5a'); sh(); x.fillStyle = q; x.fill(); x.save(); x.clip();
  for (let k = 0; k < 15; k++) { const a = 0.3 + k * (TAU - 0.6) / 14; x.strokeStyle = 'rgba(214,240,180,.5)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(cos(a) * r * 0.5 + d.r(-2, 2), sin(a) * r * 0.5 + d.r(-2, 2), cos(a) * r * 0.76, sin(a) * r * 0.76); x.stroke(); [-0.13, 0.13].forEach(o => line(x, [[cos(a) * r * 0.76, sin(a) * r * 0.76], [cos(a + o) * r * 0.98, sin(a + o) * r * 0.98]], 'rgba(214,240,180,.4)', 0.8)); }
  oval(x, -16, -20, 24, 11, 'rgba(255,255,255,.16)', -0.7); x.restore(); sh(); x.strokeStyle = 'rgba(226,240,190,.55)'; x.lineWidth = 1.4; x.stroke();
  [[-22, 14, 3.4], [12, -26, 2.4], [18, 20, 2.8]].forEach(([a, b, c]) => { disc(x, a + 0.8, b + 1.2, c, 'rgba(20,70,46,.4)'); disc(x, a, b, c, 'rgba(226,250,240,.8)'); disc(x, a - c * 0.3, b - c * 0.3, c * 0.34, '#fff'); });
});
const lotus = i => sprite('koL' + i, 76, 76, x => { x.translate(38, 38); oval(x, 4, 6, 30, 28, 'rgba(14,52,40,.24)'); const C = i ? ['#ffffff', '#ffe9f0', '#ffd0df'] : ['#ffeaf2', '#ffb4cf', '#ec7fa8'];
  [[32, 11, 0, 2], [25, 10, 0.22, 1], [17, 8.5, 0.4, 0]].forEach(([l, n, o, c]) => { for (let k = 0; k < n; k++) { x.save(); x.rotate(k * TAU / n + o); x.fillStyle = lin(x, 0, 0, [[0, C[min(2, c + 1)]], [1, C[max(0, c - 1)]]], 0, l); x.beginPath(); x.moveTo(3, 0); x.bezierCurveTo(l * 0.35, -l * 0.3, l * 0.8, -l * 0.2, l, 0); x.bezierCurveTo(l * 0.8, l * 0.2, l * 0.35, l * 0.3, 3, 0); x.fill(); x.strokeStyle = 'rgba(190,70,120,.22)'; x.lineWidth = 0.7; x.stroke(); x.restore(); } }); disc(x, 0, 0, 7, '#f6b83a'); for (let k = 0; k < 16; k++) disc(x, cos(k * 2.4) * k * 0.4, sin(k * 2.4) * k * 0.4, 1, '#fff0a8'); });
// touffes de nénuphars : [x, y, rayon, angle, fleur]
const PADS = [[0.02, 0.16, 34, 0.4], [0.16, 0.115, 21, 2], [0.09, 0.225, 17, 4], [0.98, 0.43, 38, 2.6, 1], [0.86, 0.375, 20, 5], [0.88, 0.5, 23, 0.8], [0.06, 0.83, 42, 5.4, 2], [0.24, 0.9, 28, 1.2], [0.05, 0.96, 24, 3], [0.27, 0.81, 16, 3.8], [0.93, 0.93, 30, 4.4], [0.8, 0.98, 20, 0.3]];
export const koi = {
  max: 3,
  // ronds dans l'eau
  spawn: (p, first) => Object.assign(p, { x: rr(0, W), y: rr(H * 0.08, H * 0.95), t: first ? rr(0, 3) : -rr(0, 4), life: 3 }),
  update: (p, dt) => { p.t += dt; return p.t < p.life; },
  draw: p => { if (p.t < 0) return; const k = p.t / p.life; g.lineWidth = 1.2; for (let i = 0; i < 3; i++) { const r = k * 50 - i * 11; if (r > 0) { g.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.stroke(); g.strokeStyle = `rgba(30,90,84,${0.16 * (1 - k)})`; g.beginPath(); g.arc(p.x, p.y, r + 1.6, 0, TAU); g.stroke(); } } },
  st: null,
  tap(x, y, t) { if (!this.st) return; this.st.target = { x, y, t }; this.more([{ x, y, t: 0, life: 3 }]); },
  back(t) {
    fond('koW', x => {
      const d = dice(41);
      x.fillStyle = lin(x, 0, H, [[0, '#d9ece2'], [0.4, '#bcdfd2'], [1, '#93c9bb']]); x.fillRect(0, 0, W, H);
      // galets au fond, noyés dans l'eau
      for (let i = 0; i < 190; i++) { const a = d() * W, b = d() * H, r = d.r(5, 19), q = r * d.r(0.6, 0.9), o = d() * PI, c = d.of(['92,128,118', '122,150,136', '74,112,108', '150,160,142']); oval(x, a + 2, b + 3, r, q, 'rgba(40,86,80,.09)', o); oval(x, a, b, r, q, `rgba(${c},${d.r(0.08, 0.2)})`, o); oval(x, a - r * 0.2, b - q * 0.3, r * 0.5, q * 0.36, 'rgba(255,255,255,.08)', o); }
      glow(x, W * 0.3, H * 0.3, W * 0.8, '236,255,246', 0.5);
      x.fillStyle = lin(x, H * 0.6, H, [[0, 'rgba(60,130,122,0)'], [1, 'rgba(60,130,122,.3)']]); x.fillRect(0, H * 0.6, W, H);
    });
    const M = mailles(), T = 220;
    [[7, 4, 0.3, 1], [-5, 6, 0.24, 1.36]].forEach(([vx, vy, a, z]) => { const q = T * z, ox = ((t * vx + sin(t * 0.4) * 8) % q + q) % q - q, oy = ((t * vy + cos(t * 0.33) * 8) % q + q) % q - q; g.globalAlpha = a; for (let b = oy; b < H; b += q) for (let c = ox; c < W; c += q) g.drawImage(M, c, b, q, q); }); g.globalAlpha = 1;
    const s = this.st && this.st.W === W && this.st.H === H ? this.st : (this.st = { W, H, koi: KOI.map((k, i) => ({ x: W * (0.2 + 0.6 * rnd(i + 3)), y: H * (0.14 + i * 0.115), d: rnd(i + 20) * TAU, v: 20 + rnd(i + 9) * 13, L: min(128, W * 0.315) * k.L, ph: rnd(i + 31) * TAU, sw: i, bend: 0 })) });
    const dt = min(0.05, t - (s.lt ?? t)); s.lt = t; const tg = s.target && t - s.target.t < 5 ? s.target : null, wrap = a => ((a + PI) % TAU + TAU) % TAU - PI;
    s.koi.forEach((f, i) => {
      // nage : grandes courbes lentes, retour vers le centre près des bords, écart entre voisines, vers le doigt après un toucher
      let turn = sin(t * 0.23 + f.ph * 3) * 0.42, sp = f.v * (1 + 0.35 * sin(t * 0.37 + f.ph)); const m = 34, out = f.x < m || f.x > W - m || f.y < H * 0.1 || f.y > H * 0.93;
      if (out) turn = max(-1, min(1, wrap(atan2(H * 0.5 - f.y, W * 0.5 - f.x) - f.d) * 1.4));
      for (const o of s.koi) if (o !== f) { const a = f.x - o.x, b = f.y - o.y, q = hypot(a, b); if (q < f.L * 0.62 && q > 1) turn += wrap(atan2(b, a) - f.d) * 0.42 * (1 - q / (f.L * 0.62)); }
      if (tg) { const a = tg.x - f.x, b = tg.y - f.y, q = hypot(a, b); if (q > f.L * 0.42) { turn = max(-1.7, min(1.7, wrap(atan2(b, a) - f.d) * 1.8)); sp *= 2.1; } else sp *= 0.35; }
      f.bend += (max(-1.2, min(1.2, turn)) - f.bend) * min(1, dt * 1.8); f.d += f.bend * dt * 0.95;
      f.sp = (f.sp ?? sp) + (sp - (f.sp ?? sp)) * min(1, dt * 1.5); f.x += cos(f.d) * f.sp * dt; f.y += sin(f.d) * f.sp * dt; f.sw += dt * (2 + f.sp * 0.085);
      nageur(f, i);
    });
    // nénuphars en touffes au bord, qui flottent sur place
    PADS.forEach(([a, b, r, o, fl], i) => { const x = W * a + sin(t * 0.31 + i) * 3 + gust * 9, y = H * b + cos(t * 0.27 + i * 1.7) * 3, c = o + sin(t * 0.2 + i) * 0.05, k = r / 54; oval(g, x + 6, y + 9, r, r, 'rgba(14,58,52,.16)'); g.save(); g.translate(x, y); g.rotate(c); g.drawImage(feuille(i % 3), -60 * k, -60 * k, 120 * k, 120 * k); g.restore(); if (fl) { const z = r * 0.034; g.save(); g.translate(x - r * 0.1, y - r * 0.06); g.rotate(sin(t * 0.4 + i) * 0.06); g.drawImage(lotus(fl - 1), -38 * z, -38 * z, 76 * z, 76 * z); g.restore(); } });
  },
};

/* ---------- Arashiyama : la bambouseraie, un sentier qui tourne dans la lumière ---------- */
// caméra à hauteur d'homme : (écart au sentier, hauteur, profondeur) en mètres ; le sentier tourne vers la droite
const AC = () => ({ F: min(W * 0.95, H * 0.54), vx: W * 0.42, vy: H * 0.565 });
const virage = z => 0.021 * max(0, z - 1.5) ** 2;
const aP = (X, Y, z) => { const { F, vx, vy } = AC(); return [vx + (X + virage(z)) * F / z, vy + (1.55 - Y) * F / z]; };
const BRUME = [236, 244, 218], fogged = (c, z, k = 15) => { const f = 1 - exp(-z / k); return c.map((v, i) => round(v + (BRUME[i] - v) * f)); };
const VERTS = [[66, 128, 56], [84, 146, 62], [58, 116, 66], [128, 160, 74], [98, 150, 58], [172, 176, 92]];
// rameau de bambou : tige fine, feuilles longues qui retombent
const spray2 = (i, tone) => sprite('arS' + i + tone, 150, 120, x => {
  const d = dice(300 + i * 5), C = [['#d9e8b4', '#c4da98'], ['#a9cc72', '#86b356'], ['#6ba046', '#4b8238'], ['#3c7034', '#25522a']][tone];
  line(x, [[4, 16], [46, 22], [92, 40], [126, 66]], C[1], 1.4);
  for (let k = 0; k < 22; k++) { const u = 0.12 + k / 22 * 0.88, px = 4 + u * 122, py = 16 + u * u * 50, l = d.r(26, 46), a = 0.5 + d.r(-0.7, 0.9) + u * 0.4; x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = lin(x, 0, 0, [[0, C[1]], [0.5, C[0]], [1, C[1]]], 0, l); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * 0.2, -l * 0.11, l * 0.6, -l * 0.08, l, 0); x.bezierCurveTo(l * 0.6, l * 0.05, l * 0.2, l * 0.08, 0, 0); x.fill(); x.restore(); }
});
const dame = () => sprite('arD', 130, 200, x => {   // promeneuse en kimono, de dos, sous une ombrelle rouge
  const K = lin(x, 0, 0, [[0, '#d9c3d2'], [0.4, '#fbf1f4'], [1, '#c8aec4']], 40, 92);
  wagasa(x, 66, 52, 56);   // le manche passe derrière elle
  oval(x, 66, 192, 30, 5, 'rgba(50,70,30,.35)'); [[58, 0], [71, 0]].forEach(([a]) => { oval(x, a, 189, 5.4, 3, '#a8323a'); oval(x, a, 186.5, 4.4, 3, '#fff'); });
  x.fillStyle = K; x.beginPath(); x.moveTo(50, 92); x.bezierCurveTo(44, 120, 45, 160, 49, 186); x.lineTo(81, 186); x.bezierCurveTo(86, 160, 87, 120, 81, 92); x.fill();
  // manches qui tombent
  for (const m of [-1, 1]) { x.fillStyle = m < 0 ? '#e6d2de' : '#d8c0d0'; x.beginPath(); x.moveTo(65 + m * 12, 90); x.quadraticCurveTo(65 + m * 25, 96, 65 + m * 25, 116); x.lineTo(65 + m * 28, 146); x.quadraticCurveTo(65 + m * 21, 152, 65 + m * 15, 146); x.lineTo(65 + m * 13, 112); x.fill(); }
  x.fillStyle = K; x.beginPath(); x.moveTo(51, 96); x.quadraticCurveTo(54, 86, 62, 85); x.lineTo(69, 85); x.quadraticCurveTo(77, 86, 80, 96); x.lineTo(80, 112); x.lineTo(51, 112); x.fill();
  const d = dice(8); for (let i = 0; i < 26; i++) { const a = d.r(47, 85), b = i % 3 ? d.r(150, 184) : d.r(122, 184); for (let k = 0; k < 5; k++) disc(x, a + cos(k * 1.257) * 1.9, b + sin(k * 1.257) * 1.9, 1.4, d.of(['#e2688c', '#f09ab4', '#7a8ed0'])); disc(x, a, b, 0.9, '#ffe49a'); }
  // obi bleu nuit, noeud en tambour
  x.fillStyle = '#2f3f7c'; x.beginPath(); x.roundRect(50.5, 101, 30, 17, 2); x.fill(); x.fillStyle = lin(x, 98, 122, [[0, '#4a5ea8'], [1, '#26346a']]); x.beginPath(); x.roundRect(55, 97, 21, 25, 4); x.fill(); x.fillStyle = '#e8b84a'; x.fillRect(50.5, 108, 30, 2.2);
  // nuque, chignon, épingle
  x.fillStyle = '#f0d2c0'; x.fillRect(62, 76, 7, 11); disc(x, 65.5, 69, 9.4, '#241a22'); disc(x, 65.5, 62, 6.6, '#2e2230'); line(x, [[56, 63], [75, 60]], '#e0a93a', 1.4); disc(x, 75.5, 60, 2.4, '#e2506a');
  x.beginPath(); x.rect(0, 0, 130, 66); x.clip(); wagasa(x, 66, 52, 56);
});
export const arashiyama = {
  max: 13,
  spawn: (p, first) => Object.assign(p, { x: rr(-20, W), y: first ? rr(0, H) : -12, l: rr(12, 20), vy: rr(18, 34), rot: rr(0, 6.3), vr: rr(-1.3, 1.3), fl: rr(0, 6.3), vf: rr(1.4, 2.8), c: pick(['#b9c95a', '#d8cf70', '#8fb04a', '#cfae52']) }),
  update: (p, dt, t) => { p.y += p.vy * (1 + 0.3 * sin(p.fl)) * dt; p.x += (wind(t) * 26 + sin(t * 0.9 + p.rot) * 8) * dt; p.rot += p.vr * dt; p.fl += p.vf * dt; return p.y < H + 20 && p.x < W + 40; },
  draw: p => { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, max(0.16, abs(cos(p.fl)))); g.fillStyle = p.c; const l = p.l; g.beginPath(); g.moveTo(-l / 2, 0); g.bezierCurveTo(-l * 0.2, -l * 0.15, l * 0.2, -l * 0.1, l / 2, 0); g.bezierCurveTo(l * 0.2, l * 0.09, -l * 0.2, l * 0.12, -l / 2, 0); g.fill(); g.restore(); },
  back(t) {
    const { F, vx, vy } = AC(), lx = vx + 40, ly = H * 0.36;
    fond('arB', x => {
      const d = dice(19);
      x.fillStyle = lin(x, 0, vy, [[0, '#eef5e2'], [0.45, '#f4f9e4'], [1, '#fdfef2']]); x.fillRect(0, 0, W, H); glow(x, lx, ly, W * 0.75, '255,255,236', 1);
      // sous-bois, puis sentier de terre claire
      x.fillStyle = lin(x, vy, H, [[0, '#eef3d6'], [0.16, '#b9cc8a'], [0.5, '#7d9c54'], [1, '#4f7038']]); x.fillRect(0, vy, W, H);
      const Z = Array.from({ length: 46 }, (_, i) => 0.95 * 1.092 ** i), bord = m => Z.map(z => aP(m, 0, z));
      const ruban = (a, b, c) => poly(x, [...bord(a), ...bord(b).reverse()], c);
      for (let i = 0; i < 700; i++) { const z = 1.1 + d() ** 2 * 16, m = d.of([-1, 1]) * d.r(1.2, 6), [a, b] = aP(m, 0, z), s = 9 / z; oval(x, a, b, s * d.r(0.6, 1.6), s * 0.4, `rgba(${d.of(['196,178,104', '150,176,86', '92,116,54', '176,146,84'])},.5)`, d.r(-0.4, 0.4)); }
      ruban(-1.2, 1.2, lin(x, vy, H, [[0, '#fbfaea'], [0.2, '#ece2c0'], [0.6, '#d3c092'], [1, '#b89f70']])); for (let i = 0; i < 9; i++) ruban(-0.95 + i * 0.09, 0.8 - i * 0.08, lin(x, vy, H, [[0, 'rgba(255,255,244,0)'], [0.3, 'rgba(255,252,226,.12)'], [1, 'rgba(255,248,214,.05)']]));
      // ombres de feuillage et taches de soleil sur le sentier
      for (let i = 0; i < 150; i++) { const z = 1.15 + d() ** 1.6 * 11, [a, b] = aP(d.r(-1.15, 1.15), 0, z), s = 46 / z; oval(x, a, b, s * d.r(0.4, 1.3), s * d.r(0.07, 0.18), i % 3 ? `rgba(96,92,52,${0.2 / (1 + z * 0.12)})` : 'rgba(255,253,228,.42)', d.r(-0.1, 0.1)); }
      for (let i = 0; i < 90; i++) { const z = 1.15 + d() * 7, [a, b] = aP(d.of([-1, 1]) * d.r(0.5, 1.18), 0, z), l = 15 / z; x.save(); x.translate(a, b); x.rotate(d() * 6); x.scale(1, 0.6); oval(x, 0, 0, l, l * 0.2, d.of(['#a8894a', '#c9b06a', '#8a9a4a'])); x.restore(); }
      // tout ce qui est debout, du fond vers l'avant : tiges et palissades de branchages
      const O = [];
      for (let i = 0; i < 620; i++) { const sd = d.of([-1, 1]), m = 1.75 + d() ** 1.5 * 11, z = 3 + d() ** 1.35 * 58; O.push([z, 0, sd * m, d.r(0.045, 0.085)]); }
      [[-1.95, 2.35, 0.1], [-2.35, 3.1, 0.095], [-1.8, 3.7, 0.08], [1.72, 2.5, 0.105], [2.25, 3.2, 0.09], [1.75, 4.1, 0.08], [-1.62, 1.72, 0.115], [1.98, 1.78, 0.11]].forEach(([m, z, r]) => O.push([z, 0, m, r]));
      for (let i = 0; i < 74; i++) { const z = 1.25 * 1.045 ** i; O.push([z, 1, -1, z * 1.045], [z, 1, 1, z * 1.045]); }
      O.sort((a, b) => b[0] - a[0]); let voile = 0;
      for (const [z, k, m, r] of O) {
        // deux voiles de brume séparent les plans
        while (voile < 2 && z < [22, 10][voile]) { x.fillStyle = lin(x, vy - 260, vy + 40, [[0, 'rgba(250,253,238,0)'], [0.6, `rgba(250,253,238,${[0.6, 0.42][voile]})`], [1, 'rgba(250,253,238,0)']]); x.fillRect(0, vy - 260, W, 300); glow(x, lx, ly + 60, W * 0.5, '255,255,238', 0.5); voile++; }
        if (k) {
          const h = 0.86, [a, b] = aP(m * 1.3, 0, z), [c, e] = aP(m * 1.3, 0, r), top = b - h * F / z, tp = e - h * F / r, B = fogged([124, 92, 56], z), S = fogged([72, 50, 30], z), T = fogged([190, 156, 104], z);
          poly(x, [[a, b], [c, e], [c, tp], [a, top]], `rgb(${B})`); const n = z < 4 ? 9 : z < 9 ? 5 : 2; for (let i = 0; i < n; i++) { const u = (i + d()) / n, q = a + (c - a) * u, y0 = b + (e - b) * u, y1 = top + (tp - top) * u; line(x, [[q, y0], [q + d.r(-1.5, 1.5) * 3 / z, y1 - d.r(-1, 5) * 2 / z]], `rgba(${d() < 0.5 ? S : T},.75)`, max(0.4, 3.4 / z)); }
          [0.68, 0.24].forEach(v => { line(x, [[a, b - v * F / z], [c, e - v * F / r]], `rgb(${fogged([196, 178, 112], z)})`, max(0.7, 15 / z)); line(x, [[a, b - v * F / z + 5 / z], [c, e - v * F / r + 5 / r]], `rgba(${S},.6)`, max(0.4, 4 / z)); }); continue;
        }
        const [px, yb] = aP(m, 0, z), w = 2 * r * F / z; if (px < -60 || px > W + 60) continue;
        const C = d.of(VERTS), base = fogged(C, z), dark = fogged(C.map(v => v * 0.42), z), lite = fogged(C.map((v, i) => min(255, v * 1.3 + [58, 52, 20][i])), z), toR = px < lx, lean = d.r(-0.028, 0.028) * yb + (px - lx) * 0.05, xt = px + lean, mid = (px + xt) / 2 + d.r(-3, 3) / z;
        const q = x.createLinearGradient(px - w / 2, 0, px + w / 2, 0); (toR ? [[0, dark], [0.35, base], [0.8, lite], [1, base]] : [[0, base], [0.2, lite], [0.65, base], [1, dark]]).forEach(([o, c]) => q.addColorStop(o, `rgb(${c})`));
        x.fillStyle = q; x.beginPath(); x.moveTo(px - w / 2, yb); x.quadraticCurveTo(mid - w / 2, yb / 2, xt - w * 0.44, -10); x.lineTo(xt + w * 0.44, -10); x.quadraticCurveTo(mid + w / 2, yb / 2, px + w / 2, yb); x.fill();
        const gap = 0.36 * F / z; if (gap > 6) for (let y = yb - gap * d.r(0.2, 0.9); y > -6; y -= gap * d.r(0.94, 1.1)) { const u = 1 - y / yb, xx = px * (1 - u) ** 2 + 2 * mid * u * (1 - u) + xt * u * u, e = max(0.7, w * 0.07); x.fillStyle = `rgba(${dark},.55)`; x.fillRect(xx - w * 0.52, y + e, w * 1.04, e * 1.3); x.fillStyle = `rgba(${fogged([240, 246, 214], z)},.9)`; x.fillRect(xx - w * 0.54, y, w * 1.08, e); }
        if (z < 12 && z > 2.6 && d() < 0.5) { const y = d.r(0.1, 0.5) * H, s = 1.5 / z ** 0.5; x.save(); x.translate(px, y); x.scale(d.of([-1, 1]) * s, s); x.globalAlpha = 0.9; x.drawImage(spray2(floor(d() * 3), z > 6 ? 1 : 2), 0, -14, 150, 120); x.restore(); }
      }
    });
    // la promeneuse s'éloigne sur le sentier et se perd dans la brume, puis une autre arrive
    { const u = (t / 44) % 1, z = 3.9 + u * 10.5, [a, b] = aP(0.1 + 0.12 * sin(u * 9), 0, z), k = F / z * 1.6 / 134, st = sin(t * 4.4); g.globalAlpha = min(1, u * 14, (1 - u) * 5); hang(dame(), a, b - abs(st) * 5 * k, 65, 190, st * 0.012, k); g.globalAlpha = 1; }
    // rayons de soleil qui respirent
    g.save(); g.globalCompositeOperation = 'lighter';
    const ray = sprite('arR', 120, 400, x => { x.fillStyle = lin(x, 0, 400, [[0, 'rgba(255,250,206,.5)'], [0.55, 'rgba(255,250,206,.2)'], [1, 'rgba(255,250,206,0)']]); x.beginPath(); x.moveTo(52, 0); x.lineTo(68, 0); x.lineTo(118, 400); x.lineTo(2, 400); x.fill(); });
    for (let k = 0; k < 6; k++) { g.save(); g.translate(lx + (k - 2.4) * 26, -20); g.rotate((2.6 - k) * 0.13 + sin(t * 0.13 + k) * 0.015); g.globalAlpha = 0.24 + 0.16 * sin(t * 0.45 + k * 1.9); g.drawImage(ray, -60, 0, 120, H * 1.05); g.restore(); }
    const po = halo('255,250,214'); for (let i = 0; i < 26; i++) { const y = ((rnd(i) * H - t * (3 + rnd(i + 4) * 5)) % (H * 0.74) + H * 0.74) % (H * 0.74) + H * 0.16; g.globalAlpha = 0.45 + 0.4 * sin(t + i); g.drawImage(po, lx + (rnd(i + 2) - 0.5) * W * 0.66 + sin(t * 0.3 + i) * 10 - 4, y - 4, 8, 8); }
    g.restore(); g.globalAlpha = 1;
    // voûte de feuilles, sur deux plans qui bougent chacun à leur rythme
    const w = wind(t);
    [[0, 34, 0.62, 0.3], [1, 27, 0.86, 0.25], [2, 15, 1.08, 0.2]].forEach(([tone, n, s, ht], q) => { const c = calque('arV' + q, x => { const d = dice(60 + q); for (let i = 0; i < n * 1.9; i++) { const u = d.r(-1.1, 1.1), k = abs(u) ** 1.5, y = d.r(-0.05, 0.05) * H + k * H * ht * d.r(0.3, 1.5), z = s * d.r(0.75, 1.2); if (abs(u) < 0.3 + q * 0.18) continue; x.globalAlpha = 0.92; x.save(); x.translate(W / 2 + u * W * 0.55, y); x.scale(u > 0 ? -z : z, z); x.rotate(d.r(-0.5, 0.35)); x.drawImage(spray2(floor(d() * 3), tone), -20, -14, 150, 120); x.restore(); } }); g.drawImage(c, w * (3 + q * 3), sin(t * 0.6 + q) * 1.4 - 4, W, H); });
  },
};

/* ---------- Iya : sur le pont de lianes, au-dessus de la rivière émeraude ---------- */
// caméra au bord du pont ; le tablier creuse puis remonte vers l'autre rive, à 34 m
const IY = 34, creux = z => -2.7 * 4 * (z / IY) * (1 - z / IY);
const iP = (X, Y, z) => { const F = W * 1.02; return [W * 0.5 + X * F / z, H * 0.5 + (1.65 - Y) * F / z]; };
const ERABLES = [['#ffd27a', '#f0a03c', '#d2742a', '#96481c'], ['#ffa25a', '#ea6430', '#c03c22', '#7e241a'], ['#ff8662', '#dc4028', '#a82620', '#681618'], ['#e6dc86', '#bcbc52', '#879a3e', '#4e6a30'], ['#a8cc8a', '#6fa566', '#3f7d50', '#22523c']];
const boule = (i, k) => sprite('iyT' + i + k, 120, 104, x => crown(x, 60, 54, 46, 38, 26, ERABLES[i], dice(500 + i * 9 + k)));
const cedre = i => sprite('iyC' + i, 60, 150, x => { const d = dice(520 + i); x.fillStyle = '#3a2c22'; x.fillRect(28, 120, 4, 30); for (let k = 0; k < 15; k++) { const u = k / 15, y = 6 + u * 120, w = 4 + u * 21; for (let q = 0; q < 9; q++) { const a = 30 + (q / 8 * 2 - 1) * w, h = d.r(9, 17); x.fillStyle = d.of(q < 4 ? ['#5f9a76', '#478262'] : ['#33694f', '#24523e']); x.beginPath(); x.moveTo(30 + (a - 30) * 0.3, y - 6); x.quadraticCurveTo(a, y - 2, a + d.r(-2, 2), y + h); x.quadraticCurveTo(30 + (a - 30) * 0.4, y + 9, 30 + (a - 30) * 0.3, y - 6); x.fill(); } } });
const erable = c => sprite('iyM' + c, 24, 24, x => { x.translate(12, 12); x.fillStyle = c; x.beginPath(); for (let k = 0; k < 7; k++) { const a = -PI / 2 + (k - 3) * 0.5, l = 10 * (1 - abs(k - 3) * 0.14); x.lineTo(cos(a - 0.14) * l * 0.35, sin(a - 0.14) * l * 0.35); x.lineTo(cos(a) * l, sin(a) * l); x.lineTo(cos(a + 0.14) * l * 0.35, sin(a + 0.14) * l * 0.35); } x.lineTo(0, 3); x.fill(); line(x, [[0, 0], [0, 7]], c, 0.8); });
// corde de liane torsadée le long d'une suite de points [x, y, épaisseur]
function liane(x, P, c = ['#4a3520', '#8a6a42', '#b8965e']) {
  const side = m => P.map(([a, b, w], i) => { const [q, r] = P[min(P.length - 1, i + 1)], [u, v] = P[max(0, i - 1)], n = hypot(q - u, r - v) || 1; return [a - (r - v) / n * w * m, b + (q - u) / n * w * m]; });
  poly(x, [...side(0.5), ...side(-0.5).reverse()], c[1]); poly(x, [...side(0.5), ...side(0.12).reverse()], c[0]);
  for (let i = 1; i < P.length; i++) { const [a, b, w] = P[i], [q, r] = P[i - 1]; if (w > 1.4) { const L = side(-0.42)[i], R = side(0.4)[i - 1]; line(x, [L, R], i % 2 ? c[2] : c[0], max(0.5, w * 0.13)); } }
}
const pelerin = () => sprite('iyP', 60, 110, x => { const B = lin(x, 0, 0, [[0, '#d8dcd4'], [0.5, '#ffffff'], [1, '#c4cac4']], 16, 44); oval(x, 30, 105, 14, 3, 'rgba(40,30,20,.4)'); x.fillStyle = '#e6e6de'; x.fillRect(22, 78, 6.5, 24); x.fillRect(31.5, 78, 6.5, 24); oval(x, 25, 103, 4, 2.4, '#8a6a4a'); oval(x, 35, 103, 4, 2.4, '#8a6a4a'); x.fillStyle = B; x.beginPath(); x.moveTo(20, 38); x.quadraticCurveTo(30, 32, 40, 38); x.lineTo(44, 84); x.quadraticCurveTo(30, 88, 16, 84); x.fill(); x.fillStyle = '#eceee8'; x.beginPath(); x.moveTo(20, 40); x.lineTo(13, 64); x.lineTo(19, 66); x.lineTo(24, 46); x.moveTo(40, 40); x.lineTo(48, 60); x.lineTo(43, 63); x.lineTo(36, 46); x.fill(); x.fillStyle = '#7c4a8a'; x.fillRect(24, 40, 2, 22); x.fillStyle = '#efe6d0'; x.beginPath(); x.roundRect(23, 54, 14, 13, 2); x.fill(); x.fillStyle = '#3a4a6a'; for (let k = 0; k < 4; k++) x.fillRect(29.2, 70 + k * 3.2, 1.8, 2); line(x, [[49, 30], [47, 104]], '#7a5632', 2); x.fillStyle = '#c8352c'; x.fillRect(46.6, 28, 4.6, 7); poly(x, [[8, 34], [30, 14], [52, 34], [30, 39]], lin(x, 0, 0, [[0, '#a8905a'], [0.5, '#ecd9a0'], [1, '#b89c62']], 8, 52)); for (let k = -3; k <= 3; k++) line(x, [[30, 14], [30 + k * 6.6, 36 - abs(k) * 0.6]], 'rgba(120,90,40,.35)', 0.7); });
export const iya = {
  max: 11,
  spawn: (p, first) => Object.assign(p, { x: rr(-20, W + 30), y: first ? rr(0, H) : rr(-30, -8), s: rr(0.45, 0.95), vy: rr(20, 36), rot: rr(0, 6.3), vr: rr(-1.5, 1.5), fl: rr(0, 6.3), vf: rr(1.4, 2.8), c: pick(['#d8432c', '#e8603a', '#f0a03c', '#c8302a']) }),
  update: (p, dt, t) => { p.y += p.vy * (1 + 0.3 * sin(p.fl)) * dt; p.x += (wind(t) * 28 + sin(t * 0.8 + p.rot) * 12) * p.s * dt; p.rot += p.vr * dt; p.fl += p.vf * dt; return p.y < H + 20 && p.x > -40 && p.x < W + 50; },
  draw: p => { const c = cos(p.fl); g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale((abs(c) < 0.16 ? 0.16 : c) * p.s, p.s); g.drawImage(erable(p.c), -12, -12, 24, 24); g.restore(); },
  back(t) {
    const cx = W * 0.5, ry = iP(0, -13, IY)[1], qy = iP(0, 0, IY)[1];
    fond('iyF', x => {
      const d = dice(23);
      x.fillStyle = lin(x, 0, H * 0.5, [[0, '#e8f1ee'], [0.5, '#f4f7ec'], [1, '#fdf3dc']]); x.fillRect(0, 0, W, H); glow(x, W * 0.62, H * 0.17, W * 0.7, '255,248,222', 0.9);
      const voile = (y, h, a) => { x.fillStyle = lin(x, y - h, y + h, [[0, 'rgba(246,248,240,0)'], [0.55, `rgba(246,248,240,${a})`], [1, 'rgba(246,248,240,0)']]); x.fillRect(0, y - h, W, h * 2); };
      crag(x, H * 0.25, 90, 61, lin(x, H * 0.15, H * 0.34, [[0, '#bcd2d6'], [1, '#e4ece4']]), 0.5, H * 0.5); voile(H * 0.29, 40, 0.8); crag(x, H * 0.31, 74, 67, lin(x, H * 0.23, H * 0.4, [[0, '#93b8b2'], [1, '#d2dfcc']]), 0.52, H * 0.5); voile(H * 0.36, 34, 0.75);
      // versant d'en face, boisé, du plus lointain au plus proche ; il s'ouvre un peu au bout du pont
      const T = []; for (let r = 0; r < 9; r++) { const y0 = H * (0.335 + r * 0.0245), n = 15; for (let i = 0; i < n; i++) { const u = (i + d()) / n, v = abs(u - 0.5) * 2; T.push([u * (W + 60) - 30, y0 - v * 44 * (1 - r / 9) + d.r(-7, 7), 0.42 + r * 0.045, r]); } }
      T.forEach(([a, b, s, r], i) => { const c = d(); x.globalAlpha = 1; if (c < 0.3) { const h = 150 * s * d.r(0.8, 1.1); x.drawImage(cedre(i % 3), a - 30 * s, b - h * 0.8, 60 * s, h); } else x.drawImage(boule(c < 0.44 ? 0 : c < 0.6 ? 1 : c < 0.72 ? 2 : c < 0.84 ? 3 : 4, i % 2), a - 60 * s, b - 52 * s, 120 * s, 104 * s); if (i % 15 === 14 && r < 8) voile(H * (0.335 + r * 0.0245) + 4, 34, 0.5 - r * 0.05); });
      // falaise : dalles de roche, buissons accrochés
      const fal = Array.from({ length: 19 }, (_, i) => [i / 18 * (W + 20) - 10, qy + 14 + sin(i * 1.7) * 9 + d.r(-7, 7)]);
      poly(x, [...fal, [W + 10, ry + 8], [-10, ry + 8]], lin(x, qy, ry, [[0, '#8d9186'], [0.5, '#6c7470'], [1, '#48584f']]));
      for (let i = 0; i < 150; i++) { const a = d() * W, b = d.r(qy + 22, ry), w = d.r(8, 28), h = d.r(7, 26); poly(x, [[a, b], [a + w * 0.7, b - d.r(1, 6)], [a + w, b + h * 0.7], [a + w * 0.3, b + h]], d.of(['rgba(196,200,184,.3)', 'rgba(40,54,50,.3)', 'rgba(120,134,124,.4)', 'rgba(222,220,200,.18)'])); }
      for (let i = 0; i < 34; i++) line(x, [[d() * W, d.r(qy + 18, ry - 30)], [d() * W, 0]].map((p, k, l) => k ? [l[0][0] + d.r(-10, 10), l[0][1] + d.r(16, 46)] : p), 'rgba(28,38,36,.4)', d.r(0.6, 1.6));
      for (let i = 0; i < 46; i++) { const a = d() * W, s = d.r(0.15, 0.36), b = i < 26 ? qy + d.r(4, 24) : d.r(qy + 30, ry - 6); x.drawImage(boule(d.of([0, 1, 2, 3, 4, 4, 4]), i % 2), a - 60 * s, b - 52 * s, 120 * s, 104 * s); }
      // rivière émeraude tout en bas, galets et rochers
      x.fillStyle = lin(x, ry, H, [[0, '#2b8d80'], [0.25, '#3fb39e'], [0.7, '#2a9a8a'], [1, '#166a62']]); x.fillRect(0, ry, W, H - ry); glow(x, W * 0.2, H * 0.86, 120, '160,240,214', 0.4); glow(x, W * 0.85, H * 0.82, 110, '160,240,214', 0.35);
      for (let i = 0; i < 40; i++) { const u = d(), y = ry + 3 + u * 9; oval(x, d() * W, y, d.r(4, 13), d.r(2, 5), d.of(['#c9c8b8', '#a8ab9e', '#e0ddcc', '#7f8a80'])); }
      [[0.08, 0.84, 24], [0.17, 0.93, 34], [0.9, 0.86, 28], [0.82, 0.95, 30], [0.98, 0.94, 26], [0.02, 0.98, 30]].forEach(([a, b, r]) => { const px = W * a, py = H * b; oval(x, px, py + r * 0.24, r * 1.25, r * 0.42, 'rgba(236,255,248,.75)'); oval(x, px + 2, py + r * 0.16, r * 1.04, r * 0.36, 'rgba(12,74,68,.6)'); poly(x, [[px - r, py + r * 0.16], [px - r * 0.8, py - r * 0.3], [px - r * 0.2, py - r * 0.62], [px + r * 0.5, py - r * 0.5], [px + r, py - r * 0.02], [px + r * 0.86, py + r * 0.24], [px, py + r * 0.36]], lin(x, py - r * 0.6, py + r * 0.3, [[0, '#d2d2c2'], [0.5, '#949c90'], [1, '#4f6058']])); poly(x, [[px - r * 0.8, py - r * 0.3], [px - r * 0.2, py - r * 0.62], [px + r * 0.5, py - r * 0.5], [px - r * 0.1, py - r * 0.24]], 'rgba(250,248,232,.5)'); });
    });
    // cascade sur la falaise de gauche
    { const a = W * 0.15, y0 = qy + 8, h = ry - y0 + 4; g.drawImage(sprite('iyW', 40, 200, x => { x.fillStyle = lin(x, 0, 200, [[0, 'rgba(240,252,250,.55)'], [0.4, 'rgba(240,252,250,.85)'], [1, 'rgba(255,255,255,.95)']]); x.beginPath(); x.moveTo(15, 0); x.lineTo(24, 0); x.quadraticCurveTo(27, 90, 32, 200); x.lineTo(8, 200); x.quadraticCurveTo(14, 90, 15, 0); x.fill(); }), a - 20, y0, 40, h); g.fillStyle = '#fff'; for (let i = 0; i < 16; i++) { const u = (t * 0.9 + rnd(i)) % 1; g.globalAlpha = 0.85 * sin(u * PI); g.fillRect(a - 4 + (rnd(i + 5) - 0.5) * (5 + u * 16), y0 + u * u * h, 1.2, 9 + u * 9); } light(a, ry + 2, 34, '255,255,255', 0.75 + 0.15 * sin(t * 3)); }
    // courant : traînées d'écume qui filent de gauche à droite
    g.fillStyle = '#eafff8'; for (let i = 0; i < 30; i++) { const u = rnd(i + 2), y = ry + 6 + u * (H - ry - 8), v = 16 + u * 46, l = 10 + u * 34, a = (rnd(i + 60) * (W + 120) + t * v) % (W + 120) - 60; g.globalAlpha = 0.42 * (0.5 + 0.5 * sin(t * 1.3 + i * 2)); g.fillRect(a, y + sin(a * 0.04 + i) * 2, l, 0.9 + u * 1.3); } g.globalAlpha = 1;
    // brume qui passe dans la gorge
    const br = sprite('iyB', 360, 90, x => { x.scale(1, 0.24); glow(x, 180, 188, 180, '248,250,244', 1); glow(x, 130, 200, 130, '248,250,244', 0.8); glow(x, 236, 180, 124, '248,250,244', 0.8); });
    for (let i = 0; i < 5; i++) { const y = H * [0.37, 0.45, 0.53, 0.62, 0.7][i], a = (rnd(i + 3) * (W + 400) + t * (5 + rnd(i) * 6)) % (W + 400) - 200; g.globalAlpha = [0.9, 0.85, 0.7, 0.6, 0.4][i]; g.drawImage(br, a - 200, y - 46, 400, 92); } g.globalAlpha = 1;
    // le pont se balance à peine, d'un bloc
    g.save(); g.translate(cx, qy); g.rotate(sin(t * 0.7) * 0.006 + wind(t) * 0.004); g.scale(1.02, 1.02); g.translate(-cx, -qy);
    fond('iyK', x => {
      const d = dice(29), F = W * 1.02, w = (m, z) => m * F / z, pt = (X, Y, z) => iP(X, creux(z) + Y, z), ZZ = Array.from({ length: 64 }, (_, i) => 1.45 * (IY / 1.45) ** (1 - i / 63));   // du fond vers l'avant
      // arrivée : talus, marches et deux grands poteaux
      poly(x, [[cx - 34, qy + 16], [cx - 18, qy - 10], [cx + 18, qy - 10], [cx + 34, qy + 16]], '#8a7a58'); for (let k = 0; k < 5; k++) { x.fillStyle = k % 2 ? '#c9b78c' : '#a8946a'; x.fillRect(cx - 9 + k * 0.8, qy - 2 - k * 3.2, 18 - k * 1.6, 2.4); }
      [-1, 1].forEach(m => { const [a, b] = iP(m * 1.7, 0, IY); x.fillStyle = lin(x, 0, 0, [[0, '#4a3420'], [0.5, '#8a6844'], [1, '#3a2818']], a - 3, a + 3); x.fillRect(a - 2.8, b - 62, 5.6, 66); }); x.fillStyle = '#5a4028'; x.fillRect(cx - 28, qy - 58, 56, 4.4); x.fillRect(cx - 25, qy - 48, 50, 3);
      // câbles de lianes qui descendent des arbres et tiennent la rambarde
      [-1, 1].forEach(m => { [[34, 5, 21], [34, 4.4, 26]].forEach(([z0, y0, z1]) => { const A = iP(m * 1.7, y0, z0), B = pt(m * 1.14, 1.2, z1); liane(x, Array.from({ length: 12 }, (_, i) => { const u = i / 11; return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u + sin(u * PI) * 3, 1.6]; })); });
        [[-0.04, 13], [0.12, 9], [0.27, 6.4]].forEach(([y0, z1], k) => { const A = [m < 0 ? -14 : W + 14, H * y0], B = pt(m * 1.14, 1.2, z1); liane(x, Array.from({ length: 34 }, (_, i) => { const u = i / 33; return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u + sin(u * PI) * (26 - k * 6), 9 - k * 1.2 - u * (5.5 - k)]; })); for (let i = 1; i < 9; i++) { const u = i / 9, a = A[0] + (B[0] - A[0]) * u, b = A[1] + (B[1] - A[1]) * u + sin(u * PI) * (26 - k * 6), l = d.r(8, 34) * (1.2 - u); x.strokeStyle = '#6d6a34'; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + d.r(-5, 5), b + l * 0.6, a + d.r(-4, 4), b + l); x.stroke(); for (let q = 0; q < 4; q++) greenLeaf(x, a + d.r(-3, 3), b + l * d(), d.r(5, 10) * (1.2 - u * 0.5), d.r(0.4, 2.8), d.of([['#a8c060', '#7f9e44', '#5f7e34'], ['#e8b04a', '#d08a34', '#a8642a']])); } }); });
      // tablier : trois cordes, puis des rondins espacés, plus gros à mesure qu'on approche
      [-0.7, 0, 0.7].forEach(X => liane(x, ZZ.map(z => [...pt(X, -0.12, z), w(0.07, z)])));
      for (let z = 33.6; z > 1.5; z -= 0.33) { const e = 0.19, dx = d.r(-0.05, 0.05), [a, b] = pt(-0.98 + dx, 0, z), [c, f] = pt(0.98 + dx, d.r(-0.02, 0.02), z), [p, q] = pt(-0.98 + dx, 0, z + e), [r, s] = pt(0.98 + dx, 0, z + e), th = w(0.085, z), k = d.r(0.82, 1.12), K = c => `rgb(${c.map(v => round(min(255, v * k)))})`, fz = min(0.55, z / 60), C = c => c.map((v, i) => v + ([206, 210, 190][i] - v) * fz);
        poly(x, [[a, b], [c, f], [c, f + th], [a, b + th]], K(C([72, 50, 30]))); poly(x, [[a, b], [c, f], [r, s], [p, q]], lin(x, min(q, s), max(b, f) + 0.1, [[0, K(C([150, 116, 74]))], [0.6, K(C([192, 156, 106]))], [1, K(C([122, 90, 54]))]]));
        if (z < 12) for (let i = 0; i < 5; i++) { const u = d(), v = d.r(0.02, 0.3), y = b + (q - b) * d(); line(x, [[a + (c - a) * u, y], [a + (c - a) * min(1, u + v), y + d.r(-0.6, 0.6)]], 'rgba(70,44,22,.4)', max(0.5, 2.2 / z)); disc(x, a, (b + q) / 2 + th * 0.3, max(0.5, w(0.05, z)), '#d8b880'); disc(x, c, (f + s) / 2 + th * 0.3, max(0.5, w(0.05, z)), '#8a643c'); }
        [-0.78, 0.8].forEach(X => { const [u, v] = pt(X, 0.02, z + e * 0.5); line(x, [[u - w(0.04, z), v - w(0.02, z)], [u + w(0.04, z), v + w(0.05, z)]], '#4a3822', max(0.6, w(0.05, z))); }); }
      // rambardes : lianes tressées, montants irréguliers, tiges folles et feuilles
      [-1, 1].forEach(m => {
        for (let z = 33; z > 1.4; z -= 0.42 + z * 0.012) { const [a, b] = pt(m * 1, 0, z), k = d.r(-0.35, 0.35), [c, e] = pt(m * 1.14, 1.2, max(1.3, z + k)), lw = max(0.6, w(d.r(0.028, 0.05), z)); x.lineWidth = lw; x.strokeStyle = d.of(['#5d4428', '#7a5c36', '#8f7046']); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c) / 2 + m * w(d.r(0, 0.12), z), (b + e) / 2, c, e); x.stroke(); if (d() < 0.6) { const [q, r] = pt(m * 1.12, 1.15, max(1.3, z - d.r(0.4, 0.9))); x.lineWidth = lw * 0.7; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + q) / 2, (b + r) / 2 + w(0.1, z), q, r); x.stroke(); } if (z < 14 && d() < 0.5) for (let i = 0; i < 3; i++) greenLeaf(x, c + d.r(-5, 5), e + w(d.r(0, 0.5), z), w(d.r(0.07, 0.13), z), d.r(0.3, 2.8), d.of([['#b4cc66', '#86a648', '#648636'], ['#c8d47a', '#9ab450', '#769240'], ['#f0b850', '#d88e36', '#b0682a']])); }
        liane(x, ZZ.map((z, i) => [...pt(m * (1.08 + 0.02 * sin(i)), 0.62 + 0.03 * sin(i * 1.7), z), w(0.06, z)])); liane(x, ZZ.map((z, i) => [...pt(m * 1.14, 1.2 + 0.02 * sin(i * 1.3), z), w(0.125, z)]));
        liane(x, ZZ.map((z, i) => [...pt(m * (1.14 + 0.05 * sin(i * 0.9)), 1.2 + 0.06 * cos(i * 0.9), z), w(0.035, z)]), ['#5a4a26', '#9a8448', '#c8b06a']); liane(x, ZZ.map(z => [...pt(m * 0.99, 0.02, z), w(0.09, z)]));
      });
    });
    // pèlerin de Shikoku qui traverse
    { const u = (t / 60) % 1, z = 8 + u * 25, [a, b] = iP(0.12 * sin(u * 14), creux(z), z), k = W * 1.02 / z * 1.72 / 100; g.globalAlpha = min(1, u * 20, (1 - u) * 14); hang(pelerin(), a, b - abs(sin(t * 3.6)) * 1.6 * k, 30, 104, sin(t * 3.6) * 0.02, k); g.globalAlpha = 1; }
    g.restore();
  },
};

/* ---------- Sakurajima : le volcan gronde au-dessus de la baie, au crépuscule ---------- */
const SJ = () => ({ bay: H * 0.655, cx: W * 0.56, cy: H * 0.392 });
// bouffée de cendre en chou-fleur ; hot : dessous rougi par le cratère
const volute = (i, hot) => sprite('skV' + i + hot, 170, 170, x => {
  const d = dice(700 + i), B = []; for (let k = 0; k < 46; k++) { const a = d() * TAU, q = d() ** 0.6 * 48; B.push([85 + cos(a) * q, 85 + sin(a) * q * 0.88, d.r(15, 31)]); }
  const C = hot ? ['255,150,66', '176,58,30', '70,24,26'] : ['178,140,150', '104,78,98', '46,34,50'];
  B.sort((a, b) => a[1] - b[1]).forEach(([a, b, r]) => { const v = (b - 40) / 90, q = hot ? x.createRadialGradient(a + r * 0.1, b + r * 0.5, 0, a, b, r) : x.createRadialGradient(a - r * 0.35, b - r * 0.45, 0, a, b, r); q.addColorStop(0, `rgba(${C[hot ? (v > 0.45 ? 0 : 1) : (v < 0.62 ? 0 : 1)]},.95)`); q.addColorStop(0.55, `rgba(${C[1]},.85)`); q.addColorStop(0.88, `rgba(${C[2]},.34)`); q.addColorStop(1, `rgba(${C[2]},0)`); disc(x, a, b, r, q); });
});
const ferry = () => sprite('skF', 120, 50, x => { x.fillStyle = '#120a16'; x.beginPath(); x.moveTo(2, 28); x.lineTo(118, 28); x.lineTo(108, 40); x.lineTo(12, 40); x.fill(); x.fillStyle = '#d8d0dc'; x.fillRect(8, 30, 104, 1.4); x.fillStyle = '#1c1220'; x.fillRect(16, 18, 86, 10); x.fillRect(30, 10, 58, 9); x.fillRect(50, 3, 16, 8); x.fillStyle = '#7e2a30'; x.fillRect(72, 3, 8, 8); line(x, [[58, 3], [58, -2]], '#1c1220', 1.2); x.fillStyle = '#ffd890'; for (let k = 0; k < 13; k++) x.fillRect(20 + k * 6.2, 21, 3.6, 3.4); for (let k = 0; k < 9; k++) x.fillRect(34 + k * 6, 13, 3.4, 3); x.fillStyle = '#fff2c8'; x.fillRect(52, 5.4, 12, 2.6); });
let foudre = null, prochaine = 0;
export const sakurajima = {
  // bombes de lave : partent du cratère, retombent sur les flancs en traînant leur lueur
  max: 30,
  spawn: (p, first) => { const { cx, cy } = SJ(), a = -PI / 2 + rr(-0.62, 0.62), v = rr(80, 205); return Object.assign(p, { x: cx + rr(-9, 9), y: cy + 6, vx: cos(a) * v * 0.62, vy: sin(a) * v, t: first ? rr(0, 2) : 0, life: rr(1.3, 2.5), w: rr(1, 2.4), c: Math.random() < 0.5 ? '255,214,120' : '255,126,52' }); },
  update: (p, dt) => { p.t += dt; p.vy += 150 * dt; p.x += (p.vx + gust * 30) * dt; p.y += p.vy * dt; const { cx, cy } = SJ(); return p.t < p.life && p.y < cy + 18 + abs(p.x - cx) * 0.66; },
  draw: p => { const a = 1 - p.t / p.life; g.strokeStyle = `rgba(${p.c},${a})`; g.lineCap = 'round'; g.lineWidth = p.w; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); g.stroke(); light(p.x, p.y, p.w * 5, p.c, a * 0.5); },
  back(t) {
    const { bay, cx, cy } = SJ();
    // profil du massif : longues pentes creuses, trois sommets, cratère ébréché à droite
    const cime = u => { const a = abs(u), s = u < 0 ? 1.02 : 0.96, h = max(0, 1 - a / s) ** 1.55 * 1.34, top = 0.93 + 0.055 * sin(u * 21 + 1.2) + 0.03 * sin(u * 47) - (abs(u - 0.035) < 0.05 ? 0.075 * (1 - abs(u - 0.035) / 0.05) : 0); return min(h, top) + 0.012 * sin(u * 60) * (1 - a); };
    const HT = bay - cy - 2, X = u => cx - W * 0.035 + u * W * 0.98, Y = u => bay - HT * cime(u) / 0.86;
    fond('skS', x => {
      x.fillStyle = lin(x, 0, bay, [[0, '#120810'], [0.3, '#2a1430'], [0.58, '#5e2448'], [0.8, '#b04848'], [0.94, '#f08a50'], [1, '#ffbe72']]); x.fillRect(0, 0, W, H);
      for (let i = 0; i < 80; i++) { const y = rr(0, H * 0.3); disc(x, rr(0, W), y, rr(0.3, 1.1), `rgba(255,236,230,${rr(0.2, 0.85) * (1 - y / (H * 0.32))})`); }
      glow(x, W * 0.08, bay - 14, W * 0.62, '255,190,110', 0.6); for (let i = 0; i < 13; i++) oval(x, rr(-20, W), bay - rr(14, 170), rr(40, 130), rr(1.2, 4), `rgba(${i % 2 ? '255,150,110' : '120,50,84'},${rr(0.2, 0.5)})`);
      ridge(x, bay - 6, 13, 7, 1.2, '#7a3a50');
    });
    // panache vivant : les bouffées naissent rouges au cratère, gonflent, montent et dérivent
    const N = 36; const vol = []; for (let i = 0; i < N; i++) { const u = (t / 19 + i / N) % 1, n = floor(t / 19 + i / N) + i * 7; vol.push([u, n]); }
    vol.sort((a, b) => b[0] - a[0]).forEach(([u, n]) => { const e = u ** 0.8, y = cy + 6 - e * H * 0.36, x = cx + (rnd(n) - 0.5) * (10 + e * 92) + u * u * W * 0.3 + sin(t * 0.3 + n) * 5 * u + gust * 40 * u, r = 15 + e * 74 * (0.75 + rnd(n + 3) * 0.5), a = min(1, u * 16) * min(1, (1 - u) * 2.6), k = max(0, 1 - u * 3.4); g.save(); g.translate(x, y); g.rotate((rnd(n + 9) - 0.5) * 0.9 + u * (rnd(n + 1) - 0.5)); g.globalAlpha = a * 0.92; if (k < 1) g.drawImage(volute(n % 4, 0), -r, -r, 2 * r, 2 * r); if (k > 0.02) { g.globalAlpha = a * min(1, k * 1.25); g.drawImage(volute(n % 4, 1), -r, -r, 2 * r, 2 * r); } g.restore(); }); g.globalAlpha = 1;
    // éclairs dans la cendre, de temps en temps
    if (!prochaine || prochaine > t + 20) prochaine = t + rr(2, 5);
    if (t > prochaine && !foudre) { const P = []; let a = cx + rr(-10, 30), b = cy - rr(20, 50); for (let i = 0; i < 13; i++) { P.push([a, b]); a += rr(-13, 16); b -= rr(5, 16); } foudre = { P, t, B: [P[5], [P[5][0] + 20, P[5][1] - 8], [P[5][0] + 32, P[5][1] - 24]] }; prochaine = t + rr(5, 10); }
    if (foudre) { const e = t - foudre.t; if (e < 0.07 || (e > 0.13 && e < 0.2) || (e > 0.26 && e < 0.32)) { light(foudre.P[6][0], foudre.P[6][1], 150, '214,190,255', 0.6); line(g, foudre.P, 'rgba(190,160,255,.6)', 4); line(g, foudre.P, '#fbf6ff', 1.6); line(g, foudre.B, '#fbf6ff', 1); } if (e > 0.4) foudre = null; }
    const k = 0.78 + 0.14 * sin(t * 2.3) + 0.08 * sin(t * 5.1 + 1); light(cx, cy - 8, 120, '255,110,44', 0.62 * k); light(cx, cy, 44, '255,226,150', 0.85 * k);
    // le massif : ravines, forêt au pied, coulées ; tout le bas du tableau est peint avec lui
    fond('skM', x => {
      const d = dice(37), U = Array.from({ length: 161 }, (_, i) => -1.1 + i / 160 * 2.2), S = U.map(u => [X(u), Y(u)]), shape = () => { x.beginPath(); x.moveTo(-10, bay + 1); S.forEach(p => x.lineTo(...p)); x.lineTo(W + 10, bay + 1); x.closePath(); };
      shape(); x.fillStyle = lin(x, cy, bay, [[0, '#4a2a3a'], [0.35, '#38213a'], [0.72, '#231a30'], [1, '#141420']]); x.fill(); x.save(); shape(); x.clip();
      for (let i = 0; i < 170; i++) { const u0 = d.r(-0.34, 0.36), dir = u0 < 0 ? -1 : 1, l = d.r(0.12, 0.5), P = []; let u = u0; for (let q = 0; q <= 9; q++) { const v = q / 9; P.push([X(u0 + dir * v * l) + d.r(-1.6, 1.6), Y(u0) + 4 + (bay - Y(u0)) * v * d.r(0.86, 0.94) * min(1, l * 2.4)]); } line(x, P, dir < 0 ? (i % 3 ? `rgba(226,130,110,${d.r(0.06, 0.2)})` : 'rgba(18,10,22,.3)') : (i % 3 ? `rgba(12,8,20,${d.r(0.14, 0.36)})` : 'rgba(150,84,104,.13)'), d.r(0.8, 3.4)); }
      x.fillStyle = lin(x, 0, 0, [[0, 'rgba(255,150,100,.3)'], [0.4, 'rgba(255,150,100,.05)'], [0.6, 'rgba(10,6,20,.1)'], [1, 'rgba(10,6,20,.42)']], 0, W); x.fillRect(0, cy - 20, W, bay - cy + 20); glow(x, cx, cy + 6, HT * 0.75, '255,96,40', 0.62);
      for (let i = 0; i < 1500; i++) { const a = d() * W, v = d() ** 1.9, b = bay - v * HT * 0.34, r = d.r(1.2, 3.6) * (1.1 - v * 0.6); oval(x, a, b, r, r * 0.62, d.of(['rgba(20,26,30,.75)', 'rgba(32,38,40,.6)', 'rgba(70,46,58,.4)'])); }
      x.restore(); line(x, S.filter(p => p[0] < cx - 20), 'rgba(255,186,130,.5)', 1.1);
      // lumières des villages au pied du volcan
      for (let i = 0; i < 42; i++) { const a = d() ** 0.8 * W, b = bay - d.r(2, 11); glow(x, a, b, 5, '255,206,130', 0.55); disc(x, a, b, 0.8, '#ffe8b8'); }
      // la baie renvoie le ciel, la montagne et la lueur
      x.fillStyle = lin(x, bay, H, [[0, '#b0584e'], [0.12, '#6e3048'], [0.45, '#2c1630'], [1, '#0e0814']]); x.fillRect(0, bay, W, H - bay); mirror(x, bay, H - bay, 0.5, 0.75); x.fillStyle = lin(x, bay, H, [[0, 'rgba(255,170,110,.14)'], [1, 'rgba(14,8,20,.7)']]); x.fillRect(0, bay, W, H - bay); glow(x, W * 0.08, bay + 6, W * 0.4, '255,176,100', 0.32); x.fillStyle = 'rgba(255,206,150,.5)'; x.fillRect(0, bay - 0.5, W, 1);
    });
    // coulées de lave : le lit est fixe, l'éclat bat et des gouttes plus claires descendent
    const COUL = [[0.035, 0.24, 0.62], [0.02, -0.13, 0.4], [0.05, 0.1, 0.78]].map(([a, b, l], j) => Array.from({ length: 22 }, (_, i) => { const v = i / 21, u = a + (b - a) * v ** 1.25; return [X(u) + sin(i * 1.3 + j * 2) * (1 + v * 3.4), cy + 7 + HT * l * v]; }));
    const lave = sprite('skL', W, H, x => { x.lineCap = x.lineJoin = 'round'; COUL.forEach((P, j) => { [[13, 'rgba(255,60,16,.12)'], [7, 'rgba(255,84,24,.3)'], [3.2, '#ff7a2a'], [1.3, '#ffe49a']].forEach(([w, c]) => { for (let i = 1; i < P.length; i++) { const v = 1 - i / P.length; line(x, [P[i - 1], P[i]], c, max(0.4, w * (0.25 + v * 0.85) * [1, 0.7, 0.85][j])); } }); }); });
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.82 + 0.18 * sin(t * 1.7); g.drawImage(lave, 0, 0, W, H); COUL.forEach((P, j) => { for (let q = 0; q < 3; q++) { const f = ((t * 0.045 + q / 3 + j * 0.2) % 1) * 21, i = min(20, floor(f)), e = f - i; light(P[i][0] + (P[i + 1][0] - P[i][0]) * e, P[i][1] + (P[i + 1][1] - P[i][1]) * e, 9, '255,206,120', 0.75 * (1 - f / 22)); } });
    // reflet de la lave, brisé par les vagues
    for (let i = 0; i < 54; i++) { const u = rnd(i), y = bay + 3 + u * (H - bay) * 0.72, w = 6 + rnd(i + 3) * 30 * (0.5 + u); g.globalAlpha = (0.14 + 0.4 * (0.5 + 0.5 * sin(t * 1.9 + i * 1.7))) * (1 - u * 0.8) * k; g.fillStyle = i % 3 ? '#ff8038' : '#ffc070'; g.fillRect(cx + (rnd(i + 6) - 0.5) * (40 + u * 70) + sin(t * 0.8 + i) * 5 - w / 2, y, w, 1 + u); }
    g.restore(); g.globalAlpha = 1; shimmer(t, bay + 6, H * 0.9, 24, '255,196,160', 0.28);
    // le ferry de Kagoshima traverse
    { const a = ((t * 5.5) % (W + 260)) - 130, b = bay + (H - bay) * 0.23 + sin(t * 1.1) * 0.8; g.globalAlpha = 0.5; g.fillStyle = '#ffd08a'; for (let i = 0; i < 12; i++) g.fillRect(a - 34 + i * 6 + sin(t * 2.4 + i) * 1.4, b + 13 + (i % 3) * 4, 2.4, 5 + rnd(i) * 9); g.globalAlpha = 0.35; g.fillStyle = '#ffd8c0'; g.fillRect(a - 118, b + 11, 66, 1); g.fillRect(a - 100, b + 14, 48, 0.8); g.globalAlpha = 1; light(a, b - 4, 54, '255,200,130', 0.3); g.drawImage(ferry(), a - 60, b - 28, 120, 50); }
    // rivage de cendre et torii de Kurokami, enseveli jusqu'au linteau en 1914
    fond('skR', x => {
      const d = dice(51), tx = W * 0.25, ty = H * 0.935, R = '#5a4650', D = '#1a1018';
      ridge(x, H * 0.925, 9, 5, 0.7, lin(x, H * 0.9, H, [[0, '#4a333c'], [0.3, '#2a1b26'], [1, '#120b14']])); for (let i = 0; i < 520; i++) { const b = H * d.r(0.925, 1); disc(x, d() * W, b, d.r(0.4, 1.3), d.of(['rgba(230,150,120,.35)', 'rgba(10,6,12,.6)', 'rgba(120,84,90,.5)'])); }
      [[-41, 1], [41, 1]].forEach(([o]) => { x.fillStyle = lin(x, 0, 0, [[0, '#a87866'], [0.35, R], [1, D]], tx + o - 8, tx + o + 8); x.fillRect(tx + o - 7.5, ty - 38, 15, 44); });
      x.fillStyle = lin(x, ty - 34, ty - 24, [[0, '#8a6460'], [1, '#33222c']]); x.fillRect(tx - 60, ty - 32, 120, 9); x.fillStyle = '#4a3640'; x.fillRect(tx - 6, ty - 45, 12, 15);
      x.fillStyle = lin(x, ty - 62, ty - 42, [[0, '#c08a72'], [0.25, '#77585c'], [1, '#2c1e28']]); x.beginPath(); x.moveTo(tx - 82, ty - 63); x.quadraticCurveTo(tx, ty - 53, tx + 82, ty - 63); x.lineTo(tx + 76, ty - 48); x.quadraticCurveTo(tx, ty - 40, tx - 76, ty - 48); x.fill(); line(x, [[tx - 81, ty - 62.5], [tx - 40, ty - 58.6], [tx, ty - 57.6], [tx + 40, ty - 58.6], [tx + 81, ty - 62.5]], 'rgba(255,190,140,.75)', 1.4);
      for (let i = 0; i < 80; i++) { const a = tx + d.r(-80, 80), b = ty - d.r(24, 60); disc(x, a, b, d.r(0.4, 1.2), 'rgba(20,12,18,.35)'); }
      x.fillStyle = lin(x, ty - 6, ty + 14, [[0, '#4a343c'], [1, '#23161f']]); [-41, 41].forEach(o => { x.beginPath(); x.ellipse(tx + o, ty + 7, 27, 9, 0, 0, TAU); x.fill(); });
      // rochers de lave
      [[0.78, 0.955, 40], [0.93, 0.935, 48], [0.62, 0.985, 26], [1, 0.985, 44], [0.02, 0.99, 30]].forEach(([a, b, r]) => { const px = W * a, py = H * b, P = Array.from({ length: 11 }, (_, i) => { const q = PI + i / 10 * PI, e = r * d.r(0.78, 1.1); return [px + cos(q) * e, py + sin(q) * e * 0.72]; }); poly(x, [[px - r, py + 30], ...P, [px + r, py + 30]], lin(x, py - r * 0.7, py + 16, [[0, '#4e3440'], [0.5, '#291a25'], [1, '#120b14']])); for (let i = 0; i < 9; i++) { const [q, e] = P[2 + floor(d() * 7)]; poly(x, [[q, e], [q + d.r(4, 13), e + d.r(2, 9)], [q + d.r(-6, 6), e + d.r(9, 20)]], d.of(['rgba(236,140,104,.26)', 'rgba(8,4,10,.4)'])); } line(x, P.slice(1, 8), 'rgba(255,160,110,.55)', 1); });
    });
    { const tx = W * 0.25, ty = H * 0.935; g.strokeStyle = '#c8a878'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx - 34, ty - 21); g.quadraticCurveTo(tx, ty - 8, tx + 34, ty - 21); g.stroke(); [-18, 0, 18].forEach((o, i) => { g.save(); g.translate(tx + o, ty - 15 + (i === 1 ? 1 : -1.4)); g.rotate(wind(t - i * 0.2) * 0.18 + sin(t * 2 + i) * 0.05); g.fillStyle = '#f6ece4'; g.beginPath(); g.moveTo(-3, 0); g.lineTo(3, 0); g.lineTo(1, 6); g.lineTo(5, 6); g.lineTo(-1, 14); g.lineTo(0.4, 8); g.lineTo(-4, 8); g.fill(); g.restore(); }); }
    const w = wind(t); [[0.5, 1.05, 0.44], [0.56, 1.09, 0.34], [0.86, 1.06, 0.4]].forEach(([a, b, z], i) => hang(susuki(6 + i % 3), W * a, H * b, 65, 230, w * 0.05 + sin(t * 1.2 + i) * 0.02, z));
    // cendre fine qui tombe
    g.fillStyle = 'rgba(226,190,184,.4)'; for (let i = 0; i < 44; i++) { const s = 0.7 + rnd(i + 4) * 1.2; g.fillRect((rnd(i) * W + sin(t * 0.3 + i) * 10 + t * 5 + gust * 40) % W, (rnd(i + 1) * H + t * (9 + rnd(i + 2) * 12)) % H, s, s); }
  },
};

/* ---------- Pachinko : la machine au complet, du lancer de bille au jackpot ---------- */
// billes : montent par le rail, tombent dans les clous, les moulins et les poches ; la poche du centre lance les rouleaux
const FONTE = '"Arial Black", "Avenir Next", system-ui, sans-serif';
const TEINTES = ['255,70,90', '255,170,50', '255,236,90', '90,255,150', '80,200,255', '200,110,255'];
const OR = [[0, '#fffbe0'], [0.28, '#ffe27a'], [0.5, '#e09a20'], [0.62, '#fff0a8'], [1, '#a8600e']];
const PL = () => { const w = W * 0.72, h = min(H * 0.215, w * 0.56), y = H * 0.262; return { cx: W / 2, sc: { x: (W - w) / 2, y, w, h }, neko: [W / 2, y - 47], rx: W / 2 - 17, ry: H * 0.165, ay: H * 0.215, start: [W / 2, y + h + H * 0.098], mou: [[W * 0.2, y + h + H * 0.085], [W * 0.8, y + h + H * 0.085]], tul: [[W * 0.19, H * 0.735], [W * 0.81, H * 0.735]], gate: [W / 2, H * 0.795], tray: H * 0.915 }; };
const chiffre = n => sprite('pcN' + n, 120, 130, x => {
  const C = n === 7 ? [[0, '#fff4c8'], [0.3, '#ff6a4a'], [0.52, '#d8001c'], [0.64, '#ff9a6a'], [1, '#8a0014']] : n % 2 ? OR : [[0, '#f2fcff'], [0.3, '#7ad8ff'], [0.52, '#1c78e0'], [0.64, '#a8e8ff'], [1, '#0c3c9a']];
  x.translate(60, 68); x.transform(1, 0, -0.1, 1, 0, 0); x.font = '900 104px ' + FONTE; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  for (let k = 9; k > 0; k--) { x.strokeStyle = k > 7 ? 'rgba(0,0,0,.35)' : n === 7 ? '#5a0a1c' : n % 2 ? '#6a3208' : '#0c2466'; x.lineWidth = 9; x.strokeText(n, k * 0.7, k); }
  x.strokeStyle = '#fff'; x.lineWidth = 9; x.strokeText(n, 0, 0); x.strokeStyle = n === 7 ? '#ffd24a' : '#3a1450'; x.lineWidth = 5; x.strokeText(n, 0, 0); x.fillStyle = lin(x, -40, 40, C); x.fillText(n, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.ellipse(-8, -34, 46, 26, -0.3, 0, TAU); x.fill();
});
const bille = () => sprite('pcB', 14, 14, x => { const q = x.createRadialGradient(5, 4.4, 0.4, 7, 7, 6.6); q.addColorStop(0, '#fff'); q.addColorStop(0.3, '#e4e9f2'); q.addColorStop(0.68, '#8a92a6'); q.addColorStop(0.9, '#3c4254'); q.addColorStop(1, '#9aa4bc'); disc(x, 7, 7, 6.2, q); });
const ampoule = c => sprite('pcL' + c, 26, 26, x => { glow(x, 13, 13, 13, c, 0.9); disc(x, 13, 13, 3.6, `rgb(${c})`); disc(x, 12, 12, 1.7, '#fff'); });
const koban = () => sprite('pcK', 30, 40, x => { oval(x, 15, 20, 12, 18, lin(x, 2, 38, OR)); x.strokeStyle = '#8a5210'; x.lineWidth = 1.2; x.beginPath(); x.ellipse(15, 20, 10, 15.6, 0, 0, TAU); x.stroke(); for (let k = 0; k < 7; k++) line(x, [[9, 9 + k * 3.6], [21, 9 + k * 3.6]], 'rgba(138,82,16,.45)', 0.8); disc(x, 15, 13, 2.8, '#c87a1a'); disc(x, 15, 27, 2.8, '#c87a1a'); });
const lame = r => sprite('pcE' + r, 170, 44, x => { x.translate(4, 22); x.fillStyle = lin(x, 0, 0, [[0, '#7a0c1c'], [0.45, r ? '#e8203a' : '#fff0d0'], [0.8, r ? '#ff5a4a' : '#ffd24a'], [1, '#fff4c0']], 0, 160); x.beginPath(); x.moveTo(0, -2); x.lineTo(154, -18); x.quadraticCurveTo(163, 0, 154, 18); x.lineTo(0, 2); x.fill(); x.strokeStyle = '#ffe9a0'; x.lineWidth = 1.4; x.stroke(); line(x, [[4, 0], [158, 0]], 'rgba(120,40,10,.5)', 1); disc(x, 122, 0, 9, r ? '#ffd24a' : '#e8203a'); });
const neko = () => sprite('pcC', 150, 150, x => {
  const B = (a, b, r) => { const q = x.createRadialGradient(a - r * 0.35, b - r * 0.45, 2, a, b, r * 1.15); q.addColorStop(0, '#fff'); q.addColorStop(0.6, '#fdf6ea'); q.addColorStop(1, '#d8b88a'); return q; };
  oval(x, 75, 122, 43, 40, B(75, 122, 43));
  for (const m of [-1, 1]) { poly(x, [[75 + m * 41, 50], [75 + m * 38, 10], [75 + m * 11, 30]], '#f2dfc4'); poly(x, [[75 + m * 35, 42], [75 + m * 34, 19], [75 + m * 18, 31]], '#f08a94'); }
  oval(x, 75, 58, 45, 37, B(75, 58, 45)); poly(x, [[80, 22], [104, 27], [112, 46], [92, 40]], '#e89a3a'); oval(x, 102, 36, 13, 9, '#e89a3a', 0.6); oval(x, 44, 33, 11, 7, '#4a3a38', -0.5);
  x.strokeStyle = '#2a1a20'; x.lineWidth = 3.4; x.lineCap = 'round'; for (const m of [-1, 1]) { x.beginPath(); x.arc(75 + m * 19, 59, 8, PI * 1.12, PI * 1.88); x.stroke(); oval(x, 75 + m * 30, 71, 7, 4.4, 'rgba(255,120,130,.6)'); [-3, 3].forEach(o => line(x, [[75 + m * 28, 66 + o], [75 + m * 50, 63 + o * 2.2]], 'rgba(60,40,40,.55)', 1.2)); }
  poly(x, [[70, 65], [80, 65], [75, 70]], '#e0455a'); x.lineWidth = 2; x.strokeStyle = '#2a1a20'; x.beginPath(); x.moveTo(75, 70); x.quadraticCurveTo(74, 77, 67, 76); x.moveTo(75, 70); x.quadraticCurveTo(76, 77, 83, 76); x.stroke();
  x.strokeStyle = '#d8182e'; x.lineWidth = 8; x.beginPath(); x.moveTo(41, 86); x.quadraticCurveTo(75, 104, 109, 86); x.stroke(); disc(x, 75, 100, 9, lin(x, 91, 109, OR)); x.fillStyle = '#6a3a08'; x.fillRect(67, 99, 16, 1.6); disc(x, 75, 104, 1.8, '#6a3a08');
  x.save(); x.translate(50, 124); x.rotate(-0.22); x.drawImage(koban(), -18, -24, 36, 48); x.restore(); oval(x, 42, 126, 11, 9, B(42, 126, 11));
});
const patte = () => sprite('pcP', 40, 72, x => { x.fillStyle = lin(x, 0, 0, [[0, '#fff'], [0.6, '#fdf6ea'], [1, '#d8b88a']], 6, 34); x.beginPath(); x.roundRect(9, 10, 22, 60, 11); x.fill(); oval(x, 20, 15, 15, 13, '#fdf6ea'); for (const a of [-7, 0, 7]) oval(x, 20 + a, 9, 2.6, 3.2, '#f08a94'); oval(x, 20, 18, 5.4, 4, '#f08a94'); });
const moulin = () => sprite('pcM', 44, 44, x => { x.translate(22, 22); for (let k = 0; k < 6; k++) { x.save(); x.rotate(k * TAU / 6); x.fillStyle = k % 2 ? '#ff4a7a' : '#4ad8ff'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(4, -10, 1, -18); x.quadraticCurveTo(12, -14, 10, -4); x.fill(); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 0.9; x.stroke(); x.restore(); } disc(x, 0, 0, 5.4, lin(x, -6, 6, OR)); disc(x, -1.4, -1.6, 1.5, '#fff'); });
export const pachinko = {
  max: 30, st: null, fx: [],
  spawn: (p, first) => Object.assign(p, first ? { rail: 0, x: rr(W * 0.1, W * 0.9), y: rr(H * 0.5, H * 0.75), vx: rr(-40, 40), vy: 0 } : { rail: -rr(0, 2.4), lim: rr(0.34, 0.86), x: -20, y: H }),
  update(p, dt) {
    const s = this.st; if (!s) return true; const L = s.L;
    if (p.rail < 0) { p.rail = min(0, p.rail + dt); if (p.rail === 0) p.rail = 0.0001; else return true; }
    // montée le long du rail : mur de gauche, puis l'arche ; la bille se décroche plus ou moins loin
    if (p.rail > 0) {
      const y0 = H * 0.86, up = y0 - L.ay; p.rail += dt * (1250 - 420 * min(1, p.rail / (up + L.rx * p.lim * PI)));
      if (p.rail < up) { p.x = 17; p.y = y0 - p.rail; return true; }
      const a = PI + (p.rail - up) / L.rx; if (a < PI * (1 + p.lim)) { p.x = L.cx + cos(a) * L.rx; p.y = L.ay + sin(a) * L.ry; return true; }
      p.rail = 0; p.vx = 170 * (1 - p.lim) + 40; p.vy = 30;
    }
    const h = dt / 2, fever = s.fever > s.t;
    for (let k = 0; k < 2; k++) {
      p.vy += 640 * h; p.x += p.vx * h; p.y += p.vy * h;
      if (p.x < 27) { p.x = 27; p.vx = abs(p.vx) * 0.6; } else if (p.x > W - 21) { p.x = W - 21; p.vx = -abs(p.vx) * 0.6; }
      const gx = floor(p.x / 24), gy = floor(p.y / 24);
      for (let b = gy - 1; b <= gy + 1; b++) for (let a = gx - 1; a <= gx + 1; a++) { const c = s.grid[a + ',' + b]; if (c) for (const [nx, ny] of c) { const dx = p.x - nx, dy = p.y - ny, d2 = dx * dx + dy * dy; if (d2 < 54 && d2 > 0.01) { const d = d2 ** 0.5, ux = dx / d, uy = dy / d, vn = p.vx * ux + p.vy * uy; p.x = nx + ux * 7.35; p.y = ny + uy * 7.35; if (vn < 0) { p.vx -= 1.56 * vn * ux; p.vy -= 1.56 * vn * uy; p.vx += rr(-24, 24); } } } }
      // moulins : la bille les fait tourner
      L.mou.forEach(([mx, my], i) => { const dx = p.x - mx, dy = p.y - my, d = hypot(dx, dy); if (d < 24 && d > 0.1) { const ux = dx / d, uy = dy / d, vn = p.vx * ux + p.vy * uy; p.x = mx + ux * 24; p.y = my + uy * 24; if (vn < 0) { p.vx -= 1.4 * vn * ux; p.vy -= 1.4 * vn * uy; s.spinM[i] += (dx < 0 ? -1 : 1) * 7; p.vx += (dx < 0 ? -1 : 1) * 26; } } });
      // écran et chat : on glisse dessus
      const sc = L.sc, m = 17, [nx, ny] = L.neko, dn = hypot(p.x - nx, (p.y - ny) * 1.05);
      if (dn < 58) { const ux = (p.x - nx) / dn, uy = (p.y - ny) / dn, vn = p.vx * ux + p.vy * uy; p.x = nx + ux * 58; p.y = ny + uy * 58; if (vn < 0) { p.vx -= 1.5 * vn * ux; p.vy -= 1.5 * vn * uy; } }
      if (p.x > sc.x - m && p.x < sc.x + sc.w + m && p.y > sc.y - m && p.y < sc.y + sc.h + m) { const g0 = p.x < W / 2; if (p.y < sc.y + 6 && p.x > sc.x - 6 && p.x < sc.x + sc.w + 6) { p.y = sc.y - m; p.vy = -abs(p.vy) * 0.35; p.vx += g0 ? -46 : 46; } else { p.x = g0 ? sc.x - m : sc.x + sc.w + m; p.vx = (g0 ? -1 : 1) * abs(p.vx) * 0.5; } p.bord = 1; }
      if (p.bord && p.y > sc.y + sc.h + m) { p.bord = 0; p.vx = (p.x < W / 2 ? 1 : -1) * rr(50, 230); }   // sous l'écran, la glissière la renvoie vers le centre
      const [sx, sy] = L.start; if (abs(p.x - sx) < 11 && abs(p.y - sy) < 8 && p.vy > 0) { s.hit = 1; s.n = min(4, s.n + 1); this.burst(sx, sy, 9, '255,220,120'); return false; }
      for (let i = 0; i < 2; i++) { const [tx, ty] = L.tul[i]; if (abs(p.x - tx) < 11 && abs(p.y - ty) < 8 && p.vy > 0) { s.tu[i] = 1; this.burst(tx, ty, 7, '255,120,170'); return false; } }
      const [qx, qy] = L.gate; if (fever && abs(p.x - qx) < 48 && abs(p.y - qy) < 9) { s.gate = 1; this.burst(p.x, qy, 6, TEINTES[floor(Math.random() * 6)]); this.fx.push({ k: 1, x: p.x, y: qy, vx: rr(-70, 70), vy: rr(-330, -190), r: rr(0, 6), w: rr(4, 9), t: 0, life: 1.7, s: rr(0.45, 0.8) }); return false; }
    }
    // une bille posée entre deux clous repart d'une pichenette
    p.lent = hypot(p.vx, p.vy) < 60 ? (p.lent || 0) + dt : 0; if (p.lent > 0.25) { p.lent = 0; p.vx = rr(-120, 120); p.vy = -rr(60, 130); }
    p.vx *= 0.995; return p.y < L.tray;
  },
  draw(p) { if (p.rail >= 0) g.drawImage(bille(), p.x - 6, p.y - 6, 12, 12); },
  tap(x, y) { if (!this.st) return; this.burst(x, y, 10, '255,240,170'); this.more(Array.from({ length: 5 }, () => ({ rail: 0, x: x + rr(-14, 14), y: y + rr(-14, 4), vx: rr(-90, 90), vy: rr(-120, 0) }))); },
  burst(x, y, n, c) { if (this.fx.length < 150) for (let i = 0; i < n; i++) { const a = rr(0, TAU), v = rr(40, 190); this.fx.push({ k: 0, x, y, vx: cos(a) * v, vy: sin(a) * v - 50, t: 0, life: rr(0.35, 0.8), c }); } },
  roll(t) {
    const s = this.st, win = Math.random() < 0.24, reach = win || Math.random() < 0.42, a = win && Math.random() < 0.5 ? 7 : 1 + floor(Math.random() * 9), b = reach ? a : a % 9 + 1, c = win ? a : (a + floor(Math.random() * 7)) % 9 + 1;
    s.spin = { t0: t, res: [a, b, c === a && !win ? c % 9 + 1 : c], stops: [t + 1.3, t + 2, t + (reach ? 5 : 2.7)], win, reach };
  },
  back(t) {
    const L = PL(), { sc, cx } = L; let s = this.st;
    if (!s || s.W !== W || s.H !== H) {
      // clous : allées de chaque côté de l'écran, entonnoir vers la poche du centre, champ en quinconce plus bas
      const N = [], add = (a, b) => { if (a > 32 && a < W - 26 && !L.mou.some(m => hypot(a - m[0], b - m[1]) < 34) && !L.tul.some(m => abs(a - m[0]) < 19 && abs(b - m[1]) < 20) && !(abs(a - L.start[0]) < 19 && abs(b - L.start[1]) < 20) && !(abs(a - L.gate[0]) < 62 && abs(b - L.gate[1]) < 21) && hypot(a - L.neko[0], b - L.neko[1]) > 72) N.push([a, b]); };
      for (let r = 0, y = L.ay - L.ry * 0.5; y < sc.y - 32; y += 23, r++) for (let a = 40 + (r % 2) * 12; a < W - 30; a += 24) if (((a - cx) / (L.rx - 24)) ** 2 + ((y - L.ay) / (L.ry - 24)) ** 2 < 1 || y > L.ay) add(a, y);
      for (let i = 0; i < 9; i++) [-1, 1].forEach(m => { add(cx + m * (24 + i * 12.5), L.start[1] - 11 - i * 7); if (i > 1 && i < 8) add(cx + m * (20 + i * 12.5), L.start[1] + 24 + i * 6); });
      for (let r = 0, y = L.start[1] + 58; y < H * 0.86; y += 25, r++) for (let a = 39 + (r % 2) * 13; a < W - 26; a += 26) add(a, y);
      const grid = {}; N.forEach(n => { const k = floor(n[0] / 24) + ',' + floor(n[1] / 24); (grid[k] = grid[k] || []).push(n); });
      s = this.st = { W, H, L, N, grid, spinM: [0, 0], angM: [0, 0], tu: [0, 0], hit: 0, gate: 0, n: 1, spin: null, res: [7, 3, 7], fever: 0, next: t + 2.5, fan: 0, tas: 0 }; this.fx = [];
    }
    const dt = min(0.05, t - (s.lt ?? t)); s.lt = t; s.t = t; const fever = t < s.fever, sp = s.spin, reach = sp && sp.reach && t > sp.stops[1] && t < sp.stops[2], hot = fever ? 1 : reach ? 0.6 : 0;
    if (!sp && !fever && t > s.next && s.n > 0) { s.n--; this.roll(t); } else if (!sp && !fever && t > s.next + 5) s.n = 1;
    fond('pcF', x => {
      const d = dice(71), q = x.createRadialGradient(cx, H * 0.4, 10, cx, H * 0.4, H * 0.62); q.addColorStop(0, '#7a1c86'); q.addColorStop(0.4, '#431268'); q.addColorStop(1, '#170a34'); x.fillStyle = q; x.fillRect(0, 0, W, H); x.fillStyle = lin(x, 0, H * 0.16, [[0, '#1a0e36'], [1, 'rgba(26,14,54,0)']]); x.fillRect(0, 0, W, H * 0.16);
      // écailles seigaiha et grandes vagues au néon
      x.lineWidth = 1; for (let y = H * 0.5, r = 0; y < H + 30; y += 13, r++) for (let a = (r % 2) * 15 - 15; a < W + 30; a += 30) for (let k = 15; k > 3; k -= 5) { x.strokeStyle = `rgba(255,120,220,${0.05 + (y / H - 0.5) * 0.16})`; x.beginPath(); x.arc(a, y, k, PI, 0); x.stroke(); }
      const vague = (m, y, z, c) => { x.save(); x.translate(m > 0 ? W + 6 : -6, y); x.scale(-m * z, z); x.shadowColor = c; x.shadowBlur = 14; x.strokeStyle = c; x.lineWidth = 2.6; [0, 9, 18].forEach((o, i) => { x.globalAlpha = 1 - i * 0.28; x.beginPath(); x.moveTo(0, 70 + o); x.bezierCurveTo(40, 40 + o, 54, -34 + o, 112, -44 + o * 0.9); x.bezierCurveTo(146, -48 + o * 0.7, 158, -20, 142, -6 - o * 0.3); x.bezierCurveTo(132, 2 - o * 0.4, 118, -6, 124, -17); x.stroke(); }); x.fillStyle = c; for (let i = 0; i < 9; i++) { x.globalAlpha = d.r(0.4, 1); x.beginPath(); x.arc(116 + d.r(0, 58), -44 + d.r(-26, 30), d.r(1.2, 3.4), 0, TAU); x.fill(); } x.restore(); };
      vague(-1, H * 0.86, 1, '#3ad8ff'); vague(1, H * 0.84, 1.06, '#ff4ab0'); vague(-1, H * 0.62, 0.62, '#b06aff'); vague(1, H * 0.61, 0.58, '#ffb03a');
    });
    // rayons qui tournent derrière l'écran, plus vifs quand la chance approche
    const ray = sprite('pcR', 400, 400, x => { x.translate(200, 200); for (let k = 0; k < 12; k++) { x.rotate(TAU / 12); const q = x.createRadialGradient(0, 0, 20, 0, 0, 200); q.addColorStop(0, 'rgba(255,220,130,.75)'); q.addColorStop(0.5, 'rgba(255,120,200,.28)'); q.addColorStop(1, 'rgba(255,120,200,0)'); x.fillStyle = q; x.beginPath(); x.moveTo(0, 0); x.lineTo(-25, -200); x.lineTo(25, -200); x.fill(); } });
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(cx, sc.y + sc.h / 2); for (const m of [1, -1]) { g.save(); g.rotate(t * (0.1 + hot * 0.5) * m); g.globalAlpha = (m > 0 ? 0.42 : 0.26) + hot * 0.4; const r = H * 0.46; g.drawImage(ray, -r, -r, 2 * r, 2 * r); g.restore(); } g.restore(); g.globalAlpha = 1;
    // éventails d'or : à demi ouverts, ils se déploient quand ça chauffe
    s.fan += ((fever ? 1 : reach ? 0.82 : 0.5 + 0.05 * sin(t * 0.8)) - s.fan) * min(1, dt * 5); const [nx, ny] = L.neko;
    for (const m of [-1, 1]) for (let i = 7; i >= 0; i--) { g.save(); g.translate(nx + m * 10, ny + 46); g.scale(m, 1); g.rotate(-0.06 - i * 0.2 * s.fan); const k = 0.92 + (fever ? 0.05 * sin(t * 12 + i) : 0); g.drawImage(lame(i % 2), 0, -22 * k, 170 * k, 44 * k); g.restore(); }
    // le chat salue : une fois de temps en temps, à toute allure pendant la fièvre
    { const b = fever ? abs(sin(t * 9)) * 7 : 0; g.save(); g.translate(nx + 42, ny + 34 - b); g.rotate(0.24 + (fever ? sin(t * 16) * 0.42 : reach ? sin(t * 9) * 0.3 : max(0, sin(t * 1.4)) * sin(t * 7) * 0.26)); g.drawImage(patte(), -18, -66, 38, 68); g.restore(); g.drawImage(neko(), nx - 70, ny - 74 - b, 140, 140); if (hot) for (const m of [-1, 1]) light(nx + m * 18, ny - 18 - b, 24, '255,230,120', hot * (0.6 + 0.4 * sin(t * 14))); }
    // plateau : rail chromé, clous dorés, poches
    fond('pcP', x => {
      const rail = (o, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(17 + o, H * 0.9); x.lineTo(17 + o, L.ay); x.ellipse(cx, L.ay, L.rx - o, L.ry - o, 0, PI, TAU); x.lineTo(W - 17 - o, H * 0.9); x.stroke(); };
      rail(-9, 4.4, '#4a5068'); rail(-9.6, 1.6, '#f4f8ff'); rail(9, 3, '#5a6078'); rail(8.6, 1, '#eef4ff');
      s.N.forEach(([a, b]) => { oval(x, a + 2, b + 3, 2.6, 2.2, 'rgba(0,0,0,.45)'); const q = x.createRadialGradient(a - 0.8, b - 1, 0.2, a, b, 2.9); q.addColorStop(0, '#fffbe0'); q.addColorStop(0.4, '#ffd86a'); q.addColorStop(1, '#9a5c10'); disc(x, a, b, 2.7, q); });
      L.tul.forEach(([a, b]) => { glow(x, a, b, 30, '255,90,150', 0.5); }); { const [a, b] = L.start; glow(x, a, b, 40, '255,200,90', 0.55); }
      { const [a, b] = L.gate; x.fillStyle = lin(x, b - 13, b + 17, OR); x.beginPath(); x.roundRect(a - 58, b - 13, 116, 30, 8); x.fill(); x.fillStyle = '#2a0a3a'; x.beginPath(); x.roundRect(a - 51, b - 7, 102, 18, 4); x.fill(); }
    });
    L.mou.forEach(([a, b], i) => { s.spinM[i] *= 0.985; s.angM[i] += (s.spinM[i] + (fever ? 9 : 0.5) * (i ? 1 : -1)) * dt; hang(moulin(), a, b, 22, 22, s.angM[i], 1); });
    // poches en tulipe : elles s'ouvrent quand une bille entre
    const tulipe = (a, b, k, c1, c2) => { for (const m of [-1, 1]) { g.save(); g.translate(a + m * 5, b + 9); g.rotate(m * (0.16 + k * 0.7)); g.fillStyle = c1; g.beginPath(); g.moveTo(-m * 3, 0); g.quadraticCurveTo(m * 8, -8, m * 5, -21); g.quadraticCurveTo(-m * 3, -13, -m * 3, 0); g.fill(); g.strokeStyle = '#fff3c0'; g.lineWidth = 1; g.stroke(); g.restore(); } g.fillStyle = c2; g.beginPath(); g.moveTo(a - 10, b + 5); g.lineTo(a + 10, b + 5); g.quadraticCurveTo(a + 9, b + 19, a, b + 20); g.quadraticCurveTo(a - 9, b + 19, a - 10, b + 5); g.fill(); g.stroke(); disc(g, a, b + 11, 3, '#fffbe0'); };
    L.tul.forEach(([a, b], i) => { s.tu[i] = max(0, s.tu[i] - dt * 0.8); tulipe(a, b, min(1, s.tu[i] * 2), '#ff4a7a', '#c81a4a'); if (s.tu[i]) light(a, b, 44, '255,110,170', s.tu[i]); });
    s.hit = max(0, s.hit - dt * 1.4); tulipe(L.start[0], L.start[1], min(1, s.hit * 2), '#ffd24a', '#e8203a'); if (s.hit) light(L.start[0], L.start[1], 70, '255,220,120', s.hit);
    { const [a, b] = L.gate; s.gate += ((fever ? 1 : 0) - s.gate) * min(1, dt * 5); g.fillStyle = `rgba(255,${120 + 80 * sin(t * 14) | 0},60,${0.85 * s.gate})`; g.fillRect(a - 48, b - 5, 96, 14); const k = 1 - s.gate; if (k > 0.02) { g.fillStyle = lin(g, b - 6, b + 10, [[0, '#ff8aa0'], [0.5, '#d8183a'], [1, '#7a0620']]); g.fillRect(a - 49, b - 6 + 16 * s.gate, 98, 16 * k); } if (s.gate > 0.1) light(a, b, 90, '255,180,80', 0.6 * s.gate); }
    // écran : cadre d'or, ampoules qui courent autour
    fond('pcS', x => {
      const R = (o, r) => { x.beginPath(); x.roundRect(sc.x - o, sc.y - o, sc.w + 2 * o, sc.h + 2 * o, r); }; x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 16; x.shadowOffsetY = 6; R(15, 22); x.fillStyle = lin(x, sc.y - 15, sc.y + sc.h + 15, OR); x.fill(); x.restore(); R(12, 19); x.fillStyle = lin(x, sc.y - 12, sc.y + sc.h + 12, [[0, '#e8203a'], [0.5, '#9a0a24'], [1, '#5a0418']]); x.fill(); R(3, 12); x.fillStyle = lin(x, sc.y, sc.y + sc.h, OR); x.fill(); R(0, 10); x.fillStyle = '#0a0620'; x.fill();
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const u = cx + a * (sc.w / 2 + 7), v = sc.y + sc.h / 2 + b * (sc.h / 2 + 7); disc(x, u, v, 12.5, lin(x, v - 12, v + 12, OR)); const q = x.createRadialGradient(u - 3, v - 3, 1, u, v, 9); q.addColorStop(0, '#ffe0f0'); q.addColorStop(0.4, '#ff3a8a'); q.addColorStop(1, '#6a0038'); disc(x, u, v, 8.6, q); });
    });
    { const P = 2 * (sc.w + sc.h + 32), n = 46; for (let i = 0; i < n; i++) { let q = i / n * P; const w = sc.w + 15, h = sc.h + 15, x0 = sc.x - 7.5, y0 = sc.y - 7.5; let a, b; if (q < w) [a, b] = [x0 + q, y0]; else if ((q -= w) < h) [a, b] = [x0 + w, y0 + q]; else if ((q -= h) < w) [a, b] = [x0 + w - q, y0 + h]; else [a, b] = [x0, y0 + h - min(h, q - w)]; const on = fever ? (i + floor(t * 16)) % 2 : reach ? floor(t * 7) % 2 : (i - floor(t * 11) + 460) % 5 < 2, c = fever ? TEINTES[(i + floor(t * 12)) % 6] : reach ? '255,80,70' : '255,214,110'; g.globalAlpha = on ? 1 : 0.28; g.drawImage(ampoule(c), a - 9, b - 9, 18, 18); } g.globalAlpha = 1; }
    g.save(); g.beginPath(); g.roundRect(sc.x, sc.y, sc.w, sc.h, 10); g.clip();
    // image de l'écran : mer calme, traits de vitesse quand deux chiffres sont pareils, soleil levant au jackpot
    const my = sc.y + sc.h / 2;
    g.fillStyle = fever ? lin(g, sc.y, sc.y + sc.h, [[0, '#ff2a4a'], [1, '#ff9a1a']]) : reach ? lin(g, sc.y, sc.y + sc.h, [[0, '#3a0010'], [0.5, '#a00a1c'], [1, '#3a0010']]) : lin(g, sc.y, sc.y + sc.h, [[0, '#0a1c5a'], [0.6, '#1450a8'], [1, '#062a6a']]); g.fillRect(sc.x, sc.y, sc.w, sc.h);
    if (fever) { g.save(); g.translate(cx, my); g.rotate(t * 0.5); g.fillStyle = 'rgba(255,240,170,.55)'; for (let k = 0; k < 14; k++) { g.rotate(TAU / 14); g.beginPath(); g.moveTo(0, 0); g.lineTo(-22, -sc.w); g.lineTo(22, -sc.w); g.fill(); } g.restore(); }
    else if (reach) { g.strokeStyle = 'rgba(255,220,180,.6)'; for (let k = 0; k < 34; k++) { const a = rnd(k) * TAU, u = (t * 2.4 + rnd(k + 9)) % 1, r0 = 26 + u * sc.w * 0.6; g.lineWidth = 0.8 + u * 2.4; g.beginPath(); g.moveTo(cx + cos(a) * r0, my + sin(a) * r0 * 0.7); g.lineTo(cx + cos(a) * r0 * 1.35, my + sin(a) * r0 * 0.95); g.stroke(); } }
    else { for (let r = 0; r < 4; r++) { g.fillStyle = ['rgba(80,190,255,.3)', 'rgba(40,140,230,.4)', 'rgba(20,100,200,.5)', 'rgba(10,60,150,.6)'][r]; g.beginPath(); g.moveTo(sc.x, sc.y + sc.h); for (let a = 0; a <= sc.w; a += 8) g.lineTo(sc.x + a, sc.y + sc.h * (0.56 + r * 0.12) + sin(a * 0.045 + t * (1.1 + r * 0.3) + r * 2) * 7); g.lineTo(sc.x + sc.w, sc.y + sc.h); g.fill(); } g.fillStyle = 'rgba(200,240,255,.6)'; for (let k = 0; k < 14; k++) { const u = (t * 0.16 + rnd(k)) % 1; g.beginPath(); g.arc(sc.x + rnd(k + 5) * sc.w + sin(t + k) * 5, sc.y + sc.h * (1 - u), 1.2 + rnd(k + 2) * 2.6, 0, TAU); g.fill(); } }
    // rouleaux
    const cw = sc.w / 3, k0 = min(cw / 108, sc.h / 138);
    for (let k = 0; k < 3; k++) {
      const a = cx + (k - 1) * cw * 0.97, spin = sp && t < sp.stops[k], v = sp ? sp.res[k] : s.res[k], im = (n, y, z, al) => { g.globalAlpha = al; g.drawImage(chiffre(n), a - 60 * z, y - 65 * z, 120 * z, 130 * z); g.globalAlpha = 1; };
      if (spin) { const lent = k === 2 && sp.reach && t > sp.stops[1], vit = lent ? 1.6 + 4 * max(0, sp.stops[2] - t) / 3 : 15, f = (sp.stops[k] - t) * vit, i = floor(f), o = f - i, step = sc.h * 0.86; for (const j of [0, 1]) im(((v - 1 + i + j) % 9 + 9) % 9 + 1, my - (o - j) * step, k0, lent ? 1 : 0.62); if (!lent) { g.fillStyle = 'rgba(255,255,255,.09)'; for (let q = 0; q < 5; q++) g.fillRect(a - cw * 0.36 + rnd(q + floor(t * 30)) * cw * 0.7, sc.y, 2, sc.h); } }
      else { const e = sp ? t - sp.stops[k] : 9, z = k0 * (1 + (e < 0.35 ? 0.24 * sin(e / 0.35 * PI) : 0) + (fever ? 0.09 * sin(t * 10 - k) : reach ? 0.05 * sin(t * 12) : 0)); if (e < 0.3) light(a, my, 74, '255,250,210', 1 - e / 0.3); im(v, my, z, 1); }
    }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const cri = (txt, y, z, c) => { g.font = `900 ${z}px ${FONTE}`; g.strokeStyle = '#4a0018'; g.lineWidth = z * 0.24; g.strokeText(txt, cx, y); g.fillStyle = c; g.fillText(txt, cx, y); };
    if (reach) cri('リーチ!', sc.y + sc.h * 0.13, sc.h * 0.17 * (1 + 0.08 * sin(t * 14)), floor(t * 8) % 2 ? '#fff' : '#ffe23a'); if (fever) cri('大当たり', sc.y + sc.h * 0.86, sc.h * 0.21 * (1 + 0.06 * sin(t * 11)), lin(g, sc.y + sc.h * 0.75, sc.y + sc.h, [[0, '#fff'], [0.6, '#ffe23a'], [1, '#ff9a1a']]));
    g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(sc.x, sc.y); g.lineTo(sc.x + sc.w * 0.5, sc.y); g.lineTo(sc.x + sc.w * 0.28, sc.y + sc.h); g.lineTo(sc.x, sc.y + sc.h); g.fill(); g.restore(); g.textAlign = 'start'; g.textBaseline = 'alphabetic';
    // quatre voyants : les tirages en réserve
    for (let i = 0; i < 4; i++) { const a = cx + (i - 1.5) * 20, b = sc.y + sc.h + 28; disc(g, a, b, 6.6, '#1a0826'); g.globalAlpha = i < s.n ? 1 : 0.22; g.drawImage(ampoule(i < s.n ? '90,255,150' : '160,120,200'), a - 12, b - 12, 24, 24); g.globalAlpha = 1; }
    if (sp && t > sp.stops[2] + 0.5) { s.res = sp.res; if (sp.win) { s.fever = t + 9; s.flash = t; for (let i = 0; i < 34; i++) this.fx.push({ k: 1, x: cx + rr(-60, 60), y: my, vx: rr(-230, 230), vy: rr(-560, -160), r: rr(0, 6), w: rr(4, 10), t: 0, life: rr(1.8, 2.8), s: rr(0.5, 1) }); for (let i = 0; i < 5; i++) this.burst(rr(W * 0.1, W * 0.9), rr(H * 0.1, H * 0.6), 14, TEINTES[i]); } s.spin = null; s.next = t + (sp.win ? 11 : rr(2.5, 5)); }
    this.max = fever ? 62 : 30; if (fever && Math.random() < dt * 9) this.fx.push({ k: 1, x: rr(0, W), y: -20, vx: rr(-30, 30), vy: rr(40, 120), r: rr(0, 6), w: rr(4, 9), t: 0, life: 3, s: rr(0.4, 0.85) });
    // néons des bords : la lumière court le long du rail
    for (let i = 0, n = 27; i < n; i++) { const y = H * 0.21 + i * (H * 0.69 / n), on = (i - floor(t * (fever ? 22 : 9)) + 900) % 6, c = TEINTES[fever ? (i + floor(t * 10)) % 6 : floor(i / 4.5) % 6]; g.globalAlpha = on < 2 ? 1 : 0.32; for (const a of [5, W - 5]) g.drawImage(ampoule(c), a - 9, y - 9, 18, 18); } g.globalAlpha = 1;
    // bac chromé plein de billes ; il déborde pendant la fièvre
    s.tas += ((fever ? 1 : 0.35) - s.tas) * dt * 0.5; const ty = L.tray, tas = sprite('pcT', W, 74, x => { const d = dice(9); for (let r = 0; r < 6; r++) for (let a = -6 + (r % 2) * 6; a < W + 8; a += 12) x.drawImage(bille(), a + d.r(-1.6, 1.6) - 7, 62 - r * 10.2 + d.r(-1.6, 1.6) - 7, 14, 14); });
    g.save(); g.beginPath(); g.rect(0, ty - 20, W, H - ty + 20); g.clip(); g.drawImage(tas, 0, H - 32 - 26 * s.tas + (fever ? sin(t * 30) * 0.7 : 0), W, 74); g.restore();
    g.drawImage(sprite('pcU', W, 40, x => { x.fillStyle = lin(x, 0, 34, [[0, '#fbfdff'], [0.16, '#aab4cc'], [0.45, '#4e566e'], [0.6, '#c8d2e6'], [1, '#2c3246']]); x.beginPath(); x.moveTo(0, 8); x.quadraticCurveTo(W / 2, 26, W, 8); x.lineTo(W, 40); x.lineTo(0, 40); x.fill(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 8); x.quadraticCurveTo(W / 2, 26, W, 8); x.stroke(); }), 0, H - 27, W, 40);
    // étincelles et koban
    this.fx = this.fx.filter(p => { p.t += dt; if (p.t > p.life) return false; p.vy += (p.k ? 620 : 260) * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = 1 - p.t / p.life; if (p.k) { p.r += p.w * dt; const c = cos(p.r); g.save(); g.translate(p.x, p.y); g.rotate(p.r * 0.3); g.scale((abs(c) < 0.14 ? 0.14 : c) * p.s, p.s); g.globalAlpha = min(1, a * 4); g.drawImage(koban(), -15, -20, 30, 40); g.restore(); } else { g.globalAlpha = a; g.drawImage(spark(p.c), p.x - 8, p.y - 8, 16, 16); } return p.y < H + 40; }); g.globalAlpha = 1;
    if (fever) { const f = max(0, 1 - (t - s.flash) * 2.4); if (f) { g.fillStyle = `rgba(255,250,220,${f * 0.8})`; g.fillRect(0, 0, W, H); } g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.09; g.fillStyle = `hsl(${(t * 260) % 360},100%,55%)`; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  },
};
