/* Moteur des fonds animés : une toile, une scène à la fois.
   Les scènes sont dans scenes.js, scenes2.js, regions.js et paliers.js.
   Faire défiler la page donne un coup de vent ; de temps en temps, un visiteur traverse. */
import { kinpaku, fujidana, toro, kitsune, grue } from './paliers.js';
import { biei, juhyo, tottori, kintsugi } from './regions.js';
import { yuyake, koi, arashiyama, iya, sakurajima, pachinko } from './scenes2.js';
import { sakura, natsu, aki, fuyu, sumie, hotaru, ajisai, tanabata, yozakura, matsuri, neo, fujisan, okinawa, susuki, hang, wind } from './scenes.js';
export { g, W, H, gust, cached, sprite };
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

const TOP = 30;
let cv, g, W = 0, H = 0, dpr = 1, raf = 0, scene = null, parts = [], lastT = 0, gust = 0, gustT = 0, visitor = null, nextVisit = 0;

// La toile s'arrête à la barre d'onglets (style.css) : H = ce qu'on voit vraiment, le bas d'une scène n'est jamais caché
function resize() { if (cv.clientWidth !== W || cv.clientHeight !== H) setup(); }
function setup() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  caches.clear();
}

/* ---------- Visiteurs occasionnels ---------- */
// Oiseau de profil, tourné vers la droite. L'aile a deux segments : le bras mène, la main suit avec un temps de retard
function wingAt(f, f2, col, sx) {
  const ex = sx - 3, ey = -2.4 - f * 7.5, tx = sx - 11 - Math.abs(f2) * 2, ty = ey - f2 * 12;
  g.fillStyle = col; g.beginPath(); g.moveTo(sx + 2.5, -1.8);
  g.quadraticCurveTo(ex + 4.5, ey - 1.4 * Math.sign(f || 1), ex, ey); g.quadraticCurveTo(ex - 4, (ey + ty) / 2 - f2, tx, ty);
  g.quadraticCurveTo(ex - 7, (ey + ty) / 2 + 2 * f2, ex - 6.5, ey + 1.6); g.quadraticCurveTo(sx - 9, -1, sx - 7.5, 0.4); g.closePath(); g.fill();
}
function bird(x, y, s, flap, col, opt = {}) {
  const f = Math.sin(flap), f2 = Math.sin(flap - 0.75), n = opt.neck || 0, a = g.globalAlpha;
  g.save(); g.translate(x, y - f * 0.8 * s); g.scale(s, s);
  g.globalAlpha = a * 0.6; wingAt(f * 0.9, f2 * 0.9, opt.wing || col, 4); g.globalAlpha = a;
  // corps d'un seul trait : bec, tête, dos, queue, ventre
  g.fillStyle = col; g.beginPath(); g.moveTo(10 + n, -3.2); g.bezierCurveTo(9 + n, -5.4, 6 + n, -5, 4.6 + n * 0.8, -3.6); g.quadraticCurveTo(1, -3.4, -5, -2); g.lineTo(-15, -1.6); g.lineTo(-14.2, 0.4); g.lineTo(-15.4, 1.8); g.lineTo(-5, 1.7); g.bezierCurveTo(0, 3.6, 6, 2.6, 7.4, -0.2); g.quadraticCurveTo(7.6 + n, -1.6, 10 + n, -3.2); g.fill();
  if (opt.belly) { g.fillStyle = opt.belly; g.beginPath(); g.moveTo(8, -1.4); g.quadraticCurveTo(5, 2.6, -4, 1.6); g.quadraticCurveTo(3, 0.6, 8, -1.4); g.fill(); }
  g.fillStyle = opt.beak || '#d09a3a'; g.beginPath(); g.moveTo(9.4 + n, -4); g.lineTo(13 + n, -2.9); g.lineTo(9.5 + n, -2.4); g.fill();
  wingAt(f, f2, opt.wing || col, 2);
  g.restore();
}
// Hirondelle vue du dessous : ailes en faucille, queue en fourche ; elle bat des ailes par à-coups, puis plane
function hirondelle(x, y, s, a, t) {
  const b = Math.sin(t * 1.3) > -0.2 ? 0.68 + 0.32 * Math.cos(t * 17) : 0.94;
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  g.fillStyle = '#22355a';
  for (const m of [-1, 1]) {
    g.beginPath(); g.moveTo(6.5, 0.6 * m); g.bezierCurveTo(9, 9 * m * b, 2, 19 * m * b, -13, 28 * m * b); g.bezierCurveTo(-4, 17 * m * b, -4.5, 9 * m * b, -6, 0.8 * m); g.fill();
    g.beginPath(); g.moveTo(-6, 1.8 * m); g.quadraticCurveTo(-14, 2.4 * m, -25, 7.4 * m); g.quadraticCurveTo(-15, 0.6 * m, -9, 0); g.fill();
  }
  g.beginPath(); g.moveTo(13, 0); g.bezierCurveTo(10.5, -3.6, 3, -3.8, -9, -0.6); g.lineTo(-9, 0.6); g.bezierCurveTo(3, 3.8, 10.5, 3.6, 13, 0); g.fill();
  g.fillStyle = '#f6f1e8'; g.beginPath(); g.ellipse(-0.5, 0, 6.4, 1.9, 0, 0, 7); g.fill(); g.fillStyle = '#b8452c'; g.beginPath(); g.ellipse(8.4, 0, 2.5, 1.9, 0, 0, 7); g.fill();
  g.restore();
}
const VISITORS = {
  // papillon blanc et jaune qui volète en zigzag
  butterfly: v => {
    const fl = Math.abs(Math.sin(v.t * 14)) * 0.9 + 0.1;
    const x = v.x, y = v.y + Math.sin(v.t * 3) * 18;
    g.save(); g.translate(x, y); g.rotate(Math.sin(v.t * 2) * 0.25);
    g.fillStyle = v.col;
    g.beginPath(); g.ellipse(-5 * fl, -4, 6 * fl, 5, -0.5, 0, 7); g.ellipse(5 * fl, -4, 6 * fl, 5, 0.5, 0, 7); g.fill();
    g.beginPath(); g.ellipse(-4 * fl, 4, 4 * fl, 3.4, 0.4, 0, 7); g.ellipse(4 * fl, 4, 4 * fl, 3.4, -0.4, 0, 7); g.fill();
    g.strokeStyle = '#3b2a20'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -6); g.lineTo(0, 7); g.stroke();
    g.restore();
  },
  // libellule rapide qui s'arrête un instant puis repart
  dragonfly: v => {
    const stop = Math.sin(v.t * 1.3) > 0.6;
    const x = v.x, y = v.y + Math.sin(v.t * 5) * 4;
    g.save(); g.translate(x, y); g.rotate(v.dir > 0 ? 0 : Math.PI);
    g.fillStyle = 'rgba(200,235,255,.55)'; g.strokeStyle = 'rgba(80,130,160,.5)'; g.lineWidth = 0.6;
    const wv = Math.sin(v.t * 60) * 0.15;
    [[-2, -1], [-2, 1], [3, -1], [3, 1]].forEach(([wx, sd]) => { g.beginPath(); g.ellipse(wx, sd * 6, 3, 9, sd * (0.25 + wv), 0, 7); g.fill(); g.stroke(); });
    g.strokeStyle = v.body || '#1f7a8c'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-14, 0); g.lineTo(8, 0); g.stroke();
    g.fillStyle = v.head || '#145a68'; g.beginPath(); g.arc(9, 0, 2.6, 0, 7); g.fill();
    g.restore();
    v.speed = stop ? 0.1 : 1;
  },
  // trois petits oiseaux qui se suivent
  bird: v => { for (let i = 0; i < 3; i++) bird(v.x - i * 30, v.y + (i % 2 ? 17 : i * 4) + Math.sin(v.t * 1.6 + i * 1.4) * 9, 0.92 - i * 0.1, v.t * 10 + i * 1.9, v.col, { belly: 'rgba(255,255,255,.35)' }); },
  // vol d'oies en V
  geese: v => {
    // le meneur devant, les autres en V derrière lui (vers l'arrière = vers la gauche)
    for (let i = 0; i < 7; i++) {
      const row = Math.ceil(i / 2), side = i % 2 ? -1 : 1;
      bird(v.x - row * 22, v.y + (i ? side * row * 12 : 0) + Math.sin(v.t * 2 + i) * 1.5, 1, v.t * 6 + i * 0.7, v.col, { neck: 5, beak: '#3a2a20' });
    }
  },
  // deux grues, celles de Kinpaku
  crane: v => { for (let i = 0; i < 2; i++) grue(v.x - i * 74, v.y + i * 30 + Math.sin(v.t * 0.8 + i) * 9, 0.92 - i * 0.2, 0.72 + 0.4 * Math.sin(v.t * 2 + i * 1.7)); },
};
// hirondelles : trois qui se poursuivent en grandes courbes, chacune orientée dans le sens de son vol
VISITORS.swallow = v => {
  for (let i = 0; i < 3; i++) {
    const p = v.t - i * 0.34, P = q => [v.v * (q - v.t) + 46 * Math.sin(q * 1.15 + i * 0.5), 54 * Math.sin(q * 1.6 + i * 0.25)], [a, b] = P(p), [c, d] = P(p + 0.03);
    hirondelle(v.x + a, v.y + b, 0.8 - i * 0.12, Math.atan2(d - b, c - a), p * 1.05 + i);
  }
};
// la branche lâche quelques pétales / feuilles / un paquet de neige
VISITORS.drop = v => {
  if (v.done) return;
  v.done = true;
  for (let i = 0; i < (scene.name === 'fuyu' ? 18 : 9); i++) {
    const p = scene.spawn({}, false);
    p.x = W - rand(30, Math.min(220, W * 0.55)); p.y = rand(15, 110);
    if (scene.name === 'fuyu') { p.vy *= 1.8; p.s *= 1.2; }
    parts.push(p);
  }
  v.x = 1e6;   // fini tout de suite
};
// tourbillon : une bouffée de vent fait danser tout ce qui tombe
VISITORS.whirl = v => {
  if (v.done) return;
  v.done = true;
  gustT = 0.9;
  for (let i = 0; i < 10; i++) { const p = scene.spawn({}, false); p.x = rand(-40, -5); p.y = rand(H * 0.1, H * 0.7); parts.push(p); }
  v.x = 1e6;
};

/* ================= 2.2 : neuf ambiances de plus ================= */
// Couches lourdes dessinées une fois par taille d'écran
const caches = new Map();
function cached(key, fn) {
  if (caches.has(key)) return caches.get(key);
  const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr;
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineCap = 'round'; x.lineJoin = 'round';
  const seed = Math.random; let s = key.length * 9301 + 49297; Math.random = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  try { fn(x); } finally { Math.random = seed; }
  caches.set(key, c); return c;
}
const glowAt = (x, y, r, col, a = 1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[^,]+\)$/, '0)')); g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };

// image dessinée une fois, recopiée ensuite
function sprite(key, w, h, fn) {
  if (caches.has(key)) return caches.get(key);
  const c = document.createElement('canvas'); c.width = w * dpr; c.height = h * dpr;
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineCap = 'round';
  fn(x); c.w = w; c.h = h; caches.set(key, c); return c;
}

const SCENES = {
  yuyake, koi, pachinko, kinpaku, fujidana, toro, kitsune,
  sakura, natsu, aki, fuyu, sumie, hotaru, ajisai, tanabata, yozakura, matsuri, neo, fujisan, okinawa,
  kintsugi, biei, juhyo, arashiyama, tottori, iya, sakurajima,
};

/* ---------- Visiteurs des nouvelles ambiances ---------- */
const V2 = {
  // tortue de mer
  turtle: v => {
    const y = v.y + Math.sin(v.t) * 8, fl = Math.sin(v.t * 3) * 0.5;
    g.save(); g.translate(v.x, y); g.globalAlpha = 0.8; g.fillStyle = '#1e6e5a';
    [[-12, -14, -1], [12, -15, 1], [-14, 12, 1], [12, 13, -1]].forEach(([a, b, s]) => { g.save(); g.translate(a, b); g.rotate(s * (0.5 + fl)); g.beginPath(); g.ellipse(0, 0, 11, 4, 0, 0, 7); g.fill(); g.restore(); });
    g.beginPath(); g.ellipse(26, 0, 8, 6, 0, 0, 7); g.fill();
    g.fillStyle = '#2f8a6a'; g.beginPath(); g.ellipse(0, 0, 22, 16, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.moveTo(0, -12); g.lineTo(0, 12); g.stroke();
    g.restore();
  },
  // banc de petits poissons tropicaux
  fishes: v => { for (let i = 0; i < 6; i++) { const x = v.x - (i % 3) * 16 - (i > 2 ? 8 : 0), y = v.y + (i > 2 ? 12 : 0) + Math.sin(v.t * 3 + i) * 3; g.save(); g.translate(x, y); g.fillStyle = i % 2 ? '#ffc45a' : '#3ab0e0'; g.beginPath(); g.ellipse(0, 0, 7, 3.6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-6, 0); g.lineTo(-11, -4 + Math.sin(v.t * 12 + i) * 1.5); g.lineTo(-11, 4); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(3.5, -1, 1, 0, 7); g.fill(); g.restore(); } },
  // crabe qui traverse sur le sable
  crab: v => { const y = H - 58, k = Math.sin(v.t * 14) * 2; g.save(); g.translate(v.x, y); g.fillStyle = '#e8553a'; g.beginPath(); g.ellipse(0, 0, 10, 6.5, 0, 0, 7); g.fill(); g.strokeStyle = '#e8553a'; g.lineWidth = 1.6; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(-8, i * 3); g.lineTo(-14, i * 4 + 4 + k); g.moveTo(8, i * 3); g.lineTo(14, i * 4 + 4 - k); g.stroke(); } g.beginPath(); g.arc(-12, -8, 3.5, 0, 7); g.arc(12, -8, 3.5, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(-3, -8, 1.5, 3); g.fillRect(2, -8, 1.5, 3); g.restore(); },
  // shinkansen qui longe le lac
  shinkansen: v => { const y = H * 0.66 - 8; g.save(); g.translate(v.x, y); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-180, -6); g.lineTo(0, -6); g.quadraticCurveTo(26, -4, 30, 4); g.lineTo(-180, 4); g.fill(); g.fillStyle = '#2a5db0'; g.fillRect(-180, 0, 200, 2); g.fillStyle = '#1c2a3c'; for (let i = 0; i < 14; i++) g.fillRect(-172 + i * 12, -4, 7, 2.5); g.restore(); },
  // petite barque sur le lac
  boat: v => { const y = H * 0.66 + 26 + Math.sin(v.t * 1.5) * 2; g.save(); g.translate(v.x, y); g.fillStyle = '#5a4a3a'; g.beginPath(); g.moveTo(-18, 0); g.lineTo(18, 0); g.lineTo(12, 6); g.lineTo(-12, 6); g.fill(); g.strokeStyle = '#3a2a1a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(4, 0); g.lineTo(-6, 14); g.stroke(); g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(0, -6, 3, 0, 7); g.fill(); g.fillRect(-2, -4, 4, 5); g.restore(); },
  // grue tracée à l'encre
  inkcrane: v => { g.globalAlpha = 0.8; grue(v.x, v.y + Math.sin(v.t * 0.9) * 10, 1, 0.72 + 0.4 * Math.sin(v.t * 1.9)); },
  frog: v => { const hop = Math.max(0, Math.sin(v.t * 3)), y = H - (v.gk || 120) - hop * 40; g.save(); g.translate(v.x, y); g.fillStyle = v.col || '#5aa84a'; g.beginPath(); g.ellipse(0, 0, 11, 8, 0, 0, 7); g.fill(); g.beginPath(); g.arc(-5, -7, 3.6, 0, 7); g.arc(5, -7, 3.6, 0, 7); g.fill(); g.fillStyle = v.eye || '#fff'; g.beginPath(); g.arc(-5, -7, 1.8, 0, 7); g.arc(5, -7, 1.8, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(-5, -7, 0.9, 0, 7); g.arc(5, -7, 0.9, 0, 7); g.fill(); g.strokeStyle = v.col || '#5aa84a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-8, 4); g.lineTo(-14 - hop * 6, 8 + hop * 6); g.moveTo(8, 4); g.lineTo(14 + hop * 6, 8 + hop * 6); g.stroke(); g.restore(); v.speed = hop > 0.05 ? 1.6 : 0.05; },
  // nuée : toutes les lucioles s'allument ensemble
  swarm: v => { if (v.done) return; v.done = true; for (let i = 0; i < 26; i++) { const p = scene.spawn({}, false); p.x = rand(W * 0.2, W * 0.8); p.y = rand(H * 0.35, H * 0.75); p.t = 0; p.ph = 0; p.per = 3.2; parts.push(p); } v.x = 1e6; },
  // étoile filante
  shooting: v => { const k = v.t / 1.1; if (k > 1) { v.x = 1e6; return; } if (!v.sx) { v.sx = rand(W * 0.3, W); v.sy = rand(20, H * 0.3); } const x = v.sx - k * W * 0.6, y = v.sy + k * H * 0.25; const gr = g.createLinearGradient(x, y, x + 90, y - 38); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90, y - 38); g.stroke(); glowAt(x, y, 8, 'rgba(255,255,255,1)'); },
  // corbeaux qui rentrent au nid
  crows: v => { for (let i = 0; i < 3; i++) bird(v.x - i * 34, v.y + (i % 2) * 16 + Math.sin(v.t * 2 + i) * 4, 1.5, v.t * 7 + i, '#1a1226', { beak: '#1a1226' }); },
  // avion très haut qui trace une ligne dorée
  plane: v => { const y = v.y; const gr = g.createLinearGradient(v.x - 260, y, v.x, y); gr.addColorStop(0, 'rgba(255,220,160,0)'); gr.addColorStop(1, 'rgba(255,230,180,.8)'); g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(v.x - 260, y + 8); g.lineTo(v.x, y); g.stroke(); g.fillStyle = '#fff4d8'; g.beginPath(); g.ellipse(v.x, y, 4, 1.4, -0.03, 0, 7); g.fill(); glowAt(v.x, y, 6, 'rgba(255,240,210,1)', 0.8); },
  // pétale qui tombe sur l'eau et fait des ronds
  petal: v => { if (!v.px) { v.px = rand(W * 0.15, W * 0.85); v.py = rand(H * 0.2, H * 0.7); } const k = v.t; if (k < 2) { const y = v.py - (2 - k) * 60, x = v.px + Math.sin(k * 3) * 14; g.save(); g.translate(x, y); g.rotate(k * 2); g.fillStyle = '#ffc0d4'; g.beginPath(); g.ellipse(0, 0, 5, 3, 0, 0, 7); g.fill(); g.restore(); } else { const kk = (k - 2) / 3; g.save(); g.translate(v.px, v.py); g.rotate(4); g.fillStyle = '#ffc0d4'; g.beginPath(); g.ellipse(0, 0, 5, 3, 0, 0, 7); g.fill(); g.restore(); g.strokeStyle = `rgba(255,255,255,${0.6 * (1 - kk)})`; g.lineWidth = 1.2; for (let i = 0; i < 3; i++) { const r = Math.max(0, kk * 50 - i * 12); if (r) { g.beginPath(); g.ellipse(v.px, v.py, r, r * 0.8, 0, 0, 7); g.stroke(); } } if (kk > 1) v.x = 1e6; } },
  magpies: v => { for (let i = 0; i < 8; i++) { const f = i / 7, x = v.x - i * 20, y = v.y - Math.sin(f * Math.PI) * 30; bird(x, y, 0.9, v.t * 8 + i * 0.5, '#0b0a1e', { belly: '#dfe6ff', beak: '#0b0a1e' }); } },
};
Object.assign(VISITORS, V2);
const SPEED2 = { crows: 70, plane: 60, petal: 0, turtle: 26, fishes: 55, crab: 30, shinkansen: 300, boat: 16, inkcrane: 40, frog: 30, swarm: 0, shooting: 0, magpies: 60 };
const Y2 = { crows: [0.15, 0.4], plane: [0.06, 0.18], fishes: [0.4, 0.75], turtle: [0.4, 0.75], inkcrane: [0.15, 0.4], magpies: [0.3, 0.45] };
const NOFLIP = new Set(['petal', 'drop', 'whirl', 'swarm', 'shooting', 'dragonfly']);

const SCENE_VISITORS = {
  sakura: [['butterfly', { col: '#fff7d6' }], ['bird', { col: '#6b5a4a' }], ['butterfly', { col: '#ffd6e4' }], ['swallow', {}], ['drop', {}], ['whirl', {}]],
  natsu: [['dragonfly', {}], ['butterfly', { col: '#ffe066' }], ['swallow', {}], ['whirl', {}]],
  aki: [['dragonfly', { body: '#d8401f', head: '#a8301a' }], ['crows', {}], ['drop', {}], ['whirl', {}], ['geese', { col: '#3a1a10' }]],
  fuyu: [['crane', {}], ['bird', { col: '#4b5a6b' }], ['drop', {}], ['crane', {}], ['bird', { col: '#4b5a6b' }]],
  okinawa: [['turtle', {}], ['fishes', {}], ['crab', {}], ['turtle', {}], ['fishes', {}]],
  fujisan: [['shinkansen', {}], ['crane', {}], ['boat', {}], ['bird', { col: '#3b4a5a' }], ['shinkansen', {}]],
  sumie: [['inkcrane', {}], ['whirl', {}]],
  ajisai: [],
  hotaru: [['swarm', {}], ['frog', { col: '#0a1a14', eye: '#c8ff9a', gk: 40 }], ['swarm', {}], ['shooting', {}]],
  neo: [],
  tanabata: [['shooting', {}], ['magpies', {}], ['shooting', {}], ['shooting', {}]],
  yuyake: [['crows', {}], ['plane', {}], ['crows', {}]],
  yozakura: [['shooting', {}], ['drop', {}], ['whirl', {}]],
  fujidana: [['butterfly', { col: '#fffdf0' }], ['butterfly', { col: '#ffe9a8' }], ['swallow', {}]],
  toro: [['shooting', {}]],
  kitsune: [['shooting', {}]],
  biei: [['crane', {}], ['crane', {}], ['bird', { col: '#4b5a6b' }]],
  juhyo: [['shooting', {}]],
  arashiyama: [['butterfly', { col: '#fff7d6' }], ['bird', { col: '#3b4a3a' }]],
  tottori: [['shooting', {}], ['shooting', {}]],
  iya: [['crane', {}], ['bird', { col: '#2f4a3e' }]],
  sakurajima: [['shooting', {}]],
  kintsugi: [['shooting', {}]],
  koi: [['dragonfly', {}], ['petal', {}], ['dragonfly', { body: '#3a7ad6', head: '#2a5ab0' }], ['petal', {}]],
};
function visit(dt, now) {
  if (!visitor) {
    if (!nextVisit) nextVisit = now + rand(3, 6) * 1000;
    if (now < nextVisit) return;
    const vv = pick(SCENE_VISITORS[scene.name] || []);
    if (!vv) { nextVisit = now + 1e9; return; }
    const [kind, opts] = vv;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const yr = Y2[kind] || [0.12, kind === 'geese' || kind === 'crane' ? 0.35 : 0.7];
    const far = kind === 'shinkansen' ? 40 : 0;
    visitor = { kind, ...opts, dir, x: dir > 0 ? -60 - far : W + 60 + (kind === 'shinkansen' ? 260 : 0), y: rand(H * yr[0], H * yr[1]), t: 0, speed: 1,
      v: { butterfly: 38, dragonfly: 120, bird: 90, geese: 55, crane: 42, swallow: 135, drop: 0, whirl: 0, ...SPEED2 }[kind] };
  }
  const v = visitor;
  v.t += dt;
  v.x += v.dir * v.v * v.speed * dt;
  g.save(); g.globalAlpha = 0.9;
  if (v.dir < 0 && !NOFLIP.has(v.kind)) { g.translate(W, 0); g.scale(-1, 1); const x = v.x; v.x = W - x; VISITORS[v.kind](v); v.x = x; }
  else VISITORS[v.kind](v);
  g.restore();
  if (v.x < -320 || v.x > W + 320) { visitor = null; nextVisit = now + rand(8, 16) * 1000; }
}

let paused = false;   // fond entièrement caché (carte, carnet ouvert, photo plein écran)
export function pauseSeason(p) { paused = p; wake(); }
function frame(now) {
  raf = 0;
  if (!scene) return;
  // écrans 120 Hz : une image sur deux suffit pour un fond
  if (lastT && now - lastT < 10) { raf = requestAnimationFrame(frame); return; }
  const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
  const t = now / 1000;
  // le vent monte et retombe en douceur (jamais d'à-coup)
  gustT *= Math.pow(0.25, dt);
  gust += (gustT - gust) * Math.min(1, dt * 2.5);
  g.clearRect(0, 0, W, H);
  g.globalAlpha = 1;
  scene.back?.(t);
  const want = scene.max + Math.round(gust * scene.max * 0.6);
  while (parts.length < want) parts.push(scene.spawn({}, false));
  parts = parts.filter(p => scene.update(p, dt, t) || (parts.length > scene.max ? false : (scene.spawn(p, false), true)));
  for (const p of parts) scene.draw(p);
  g.globalAlpha = 1;
  visit(dt, now);
  // iOS peint la barre d'état d'une couleur unie : le haut de la scène s'y fond, rien n'est coupé net
  g.drawImage(sprite('haut', 1, TOP, x => { const c = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), q = x.createLinearGradient(0, 0, 0, TOP); q.addColorStop(0, c); q.addColorStop(1, c + '00'); x.fillStyle = q; x.fillRect(0, 0, 1, TOP); }), 0, 0, W, TOP);
  if (!document.hidden && !paused) raf = requestAnimationFrame(frame);
}

let lastScroll = 0;
function onScroll() {
  const n = performance.now();
  if (n - lastScroll < 120) return;
  lastScroll = n;
  gustT = Math.min(0.8, gustT + 0.12);
}
function onTap(e) { if (scene?.tap && !e.target.closest?.('button, a, input, textarea, select, .card, .sheet, nav, header')) scene.tap(e.clientX, e.clientY, performance.now() / 1000); }
function wake() { if (scene && !paused && !document.hidden && !raf) { lastT = 0; raf = requestAnimationFrame(frame); } }

export function setSeason(name) {
  cv = cv || document.getElementById('fx');
  if (!cv) return;
  const next = SCENES[name] || null;
  if (next === scene) return;
  scene = next;
  if (scene) scene.st = null;
  if (next === pachinko) pachinko.max = 30;
  parts = []; gust = 0; gustT = 0; visitor = null; nextVisit = 0;
  if (scene) {
    g = cv.getContext('2d');
    setup();
    scene.more = l => { if (parts.length < 120) parts.push(...l); };
    for (let i = 0; i < scene.max; i++) parts.push(scene.spawn({}, true));
    addEventListener('resize', resize);
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    document.addEventListener('visibilitychange', wake);
    document.addEventListener('pointerdown', onTap, { passive: true });
    lastT = 0;
    if (!raf) raf = requestAnimationFrame(frame);
  } else {
    removeEventListener('resize', resize);
    document.removeEventListener('scroll', onScroll, { capture: true });
    document.removeEventListener('visibilitychange', wake);
    document.removeEventListener('pointerdown', onTap);
    cancelAnimationFrame(raf); raf = 0;
    g?.clearRect(0, 0, W, H);
  }
}
Object.entries(SCENES).forEach(([k, v]) => { v.name = k; });
export const SEASONS = Object.keys(SCENES);
// pour les tests : faire passer un visiteur tout de suite
export function debugVisitor(kind, opts = {}) {
  visitor = { kind, ...opts, dir: opts.dir || 1, x: opts.x ?? 80, y: opts.y ?? 200, t: 0, speed: 1, v: 40 };
}
