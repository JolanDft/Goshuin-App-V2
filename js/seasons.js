/* Moteur des fonds animés : une toile, une scène à la fois.
   Les scènes sont ici (Yuyake, Koi, Pachinko, Fujidana), dans scenes.js, regions.js et paliers.js.
   Faire défiler la page donne un coup de vent ; de temps en temps, un visiteur traverse. */
import { kinpaku, toro, kitsune } from './paliers.js';
import { biei, juhyo, arashiyama, tottori, iya, sakurajima, kintsugi } from './regions.js';
import { sakura, natsu, aki, fuyu, sumie, hotaru, ajisai, tanabata, yozakura, matsuri, neo, fujisan, okinawa, susuki, hang, wind } from './scenes.js';
export { g, W, H, gust, cached, sprite };
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

let cv, g, W = 0, H = 0, dpr = 1, raf = 0, scene = null, parts = [], lastT = 0, gust = 0, gustT = 0, visitor = null, nextVisit = 0, clouds = [];

function resize() { if (innerWidth !== W || innerHeight !== H) setup(); }
function setup() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  caches.clear();
}

/* ---------- Visiteurs occasionnels ---------- */
// Oiseau vu de profil, tourné vers la droite (le sens de son vol) ; l'aile bat de haut en bas
function bird(x, y, s, flap, col, opt = {}) {
  const f = Math.sin(flap);                      // +1 aile en haut, -1 aile en bas
  const neck = opt.neck || 0;                    // long cou (oie, grue)
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  // aile du fond (plus claire), en léger décalage
  g.globalAlpha *= 0.55;
  g.beginPath(); g.moveTo(1, -1); g.quadraticCurveTo(-1, -7 * f - 2, -8, -13 * f); g.lineTo(-4, -1); g.closePath(); g.fill();
  g.globalAlpha /= 0.55;
  // queue
  g.beginPath(); g.moveTo(-5, -1); g.lineTo(-12, -2.5); g.lineTo(-12, 2); g.lineTo(-5, 1.5); g.closePath(); g.fill();
  // corps
  g.beginPath(); g.ellipse(0, 0, 7, 3.4, -0.05, 0, 7); g.fill();
  if (opt.outline) { g.strokeStyle = opt.outline; g.lineWidth = 0.5; g.stroke(); g.strokeStyle = col; }
  // cou + tête + bec
  if (neck) { g.strokeStyle = opt.neckCol || col; g.lineWidth = 2.2; g.beginPath(); g.moveTo(5, -1); g.lineTo(6 + neck, -2.5); g.stroke(); }
  const hx = 7 + neck;
  g.fillStyle = opt.neckCol || col;
  g.beginPath(); g.arc(hx, -2.4, 2.4, 0, 7); g.fill();
  g.fillStyle = opt.beak || '#e0a030';
  g.beginPath(); g.moveTo(hx + 2, -3); g.lineTo(hx + 5.5, -2.2); g.lineTo(hx + 2, -1.4); g.closePath(); g.fill();
  if (opt.crown) { g.fillStyle = opt.crown; g.beginPath(); g.arc(hx, -4, 1.3, 0, 7); g.fill(); }
  // aile de devant
  g.fillStyle = opt.wing || col;
  g.beginPath(); g.moveTo(2, -1); g.quadraticCurveTo(0, -8 * f - 1, -9, -14 * f); g.quadraticCurveTo(-5, -3 * f, -4, 0); g.closePath(); g.fill();
  if (opt.outline) { g.strokeStyle = opt.outline; g.lineWidth = 0.5; g.stroke(); }
  if (opt.legs) { g.strokeStyle = '#2a3340'; g.lineWidth = 1; g.beginPath(); g.moveTo(-4, 2); g.lineTo(-16, 3); g.moveTo(-3, 2.4); g.lineTo(-15, 4.4); g.stroke(); }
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
  // petit oiseau seul
  bird: v => bird(v.x, v.y + Math.sin(v.t * 2) * 6 - Math.sin(v.t * 9) * 1.5, 1.2, v.t * 9, v.col),
  // vol d'oies en V
  geese: v => {
    // le meneur devant, les autres en V derrière lui (vers l'arrière = vers la gauche)
    for (let i = 0; i < 7; i++) {
      const row = Math.ceil(i / 2), side = i % 2 ? -1 : 1;
      bird(v.x - row * 22, v.y + (i ? side * row * 12 : 0) + Math.sin(v.t * 2 + i) * 1.5, 1, v.t * 6 + i * 0.7, v.col, { neck: 4, beak: '#3a2a20', wing: '#c9b49a' });
    }
  },
  // grue qui plane lentement, ailes larges
  crane: v => {
    // grue du Japon de profil : long cou tendu, calotte rouge, pattes qui traînent, battements lents
    const y = v.y + Math.sin(v.t * 0.8) * 10 + Math.sin(v.t * 2.2) * 2;
    bird(v.x, y, 2.1, v.t * 2.2, '#ffffff', { neck: 9, neckCol: '#1e2630', beak: '#8a9a6a', crown: '#d0263e', wing: '#ffffff', legs: true, outline: '#7d8fa3' });
    // bout des ailes noir
    const f = Math.sin(v.t * 2.2);
    g.save(); g.translate(v.x, y); g.scale(2.1, 2.1); g.fillStyle = '#2a3340';
    g.beginPath(); g.moveTo(-6, -11 * f); g.lineTo(-9, -14 * f); g.lineTo(-4, -8 * f); g.closePath(); g.fill();
    g.restore();
  },
};
// hirondelle : rapide, queue fourchue, grands piqués
VISITORS.swallow = v => {
  const x = v.x, y = v.y + Math.sin(v.t * 2.2) * 40, fl = Math.sin(v.t * 16);
  g.save(); g.translate(x, y); g.rotate(Math.cos(v.t * 2.2) * 0.35);
  g.fillStyle = '#1f2a3a';
  g.beginPath(); g.ellipse(0, 0, 9, 3, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(-7, 0); g.lineTo(-17, -4); g.lineTo(-12, 0); g.lineTo(-17, 4); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(-4, -14 * fl, -12, -16 * fl); g.quadraticCurveTo(-2, -4, 2, 0); g.fill();
  g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(-4, 10 * fl, -10, 12 * fl); g.quadraticCurveTo(-2, 3, 2, 0); g.fill();
  g.fillStyle = '#c8402a'; g.beginPath(); g.arc(8, 0, 1.8, 0, 7); g.fill();
  g.restore();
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
const blit = c => g.drawImage(c, 0, 0, W, H);
const glowAt = (x, y, r, col, a = 1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[^,]+\)$/, '0)')); g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };
const inkLeaf = (x, px, py, l, a, col) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.45, -l * 0.17, l, 0); x.quadraticCurveTo(l * 0.45, l * 0.12, 0, 0); x.fill(); x.restore(); };

// carpe koi vue du dessus : le corps ondule, la queue bat
function drawKoi(f, bend) {
  const L = f.L, N = 10, pts = [];
  for (let i = 0; i <= N; i++) { const s = i / N, off = Math.sin(f.sw - s * 3) * L * 0.08 * s + bend * L * 0.25 * s * s; pts.push([L * (0.5 - s), off]); }
  const wid = s => L * 0.13 * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.08));
  g.save(); g.translate(f.x, f.y); g.rotate(f.d);
  // ombre sur le fond
  g.save(); g.translate(7, 9); g.fillStyle = 'rgba(20,50,40,.16)'; g.beginPath(); pts.forEach(([x, y], i) => { const w = wid(i / N); i ? g.lineTo(x, y - w) : g.moveTo(x, y - w); }); for (let i = N; i >= 0; i--) { const [x, y] = pts[i]; g.lineTo(x, y + wid(i / N)); } g.fill(); g.restore();
  // nageoires pectorales
  const [hx, hy] = pts[2], fin = Math.sin(f.sw * 1.3) * 0.3;
  g.fillStyle = f.a; g.globalAlpha = 0.75;
  [-1, 1].forEach(sd => { g.save(); g.translate(hx, hy + sd * L * 0.1); g.rotate(sd * (2.2 + fin)); g.beginPath(); g.ellipse(L * 0.07, 0, L * 0.09, L * 0.035, 0, 0, 7); g.fill(); g.restore(); });
  // queue
  const [tx, ty] = pts[N], [px2, py2] = pts[N - 1], ta = Math.atan2(ty - py2, tx - px2);
  g.save(); g.translate(tx, ty); g.rotate(ta); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.12, -L * 0.14, L * 0.2, -L * 0.1); g.quadraticCurveTo(L * 0.12, 0, L * 0.2, L * 0.1); g.quadraticCurveTo(L * 0.12, L * 0.14, 0, 0); g.fill(); g.restore();
  g.globalAlpha = 1;
  // corps
  g.fillStyle = f.a; g.beginPath(); pts.forEach(([x, y], i) => { const w = wid(i / N); i ? g.lineTo(x, y - w) : g.moveTo(x + L * 0.04, y); }); for (let i = N; i >= 1; i--) { const [x, y] = pts[i]; g.lineTo(x, y + wid(i / N)); } g.closePath(); g.fill();
  // taches
  g.fillStyle = f.b; f.spots.forEach((s, k) => { const i = Math.round(s * N), [x, y] = pts[i]; g.beginPath(); g.ellipse(x, y + (k ? -1 : 1) * wid(s) * 0.25, L * 0.09, wid(s) * 0.6, 0, 0, 7); g.fill(); });
  g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(pts[3][0], pts[3][1] - wid(0.3) * 0.3, L * 0.14, wid(0.3) * 0.25, 0, 0, 7); g.fill();
  g.restore();
}

const SCENES2 = {
  /* ---------- Yuyake : coucher de soleil, voie ferrée, passage à niveau ---------- */
  yuyake: {
    max: 16,
    // poussières dorées dans la lumière du soir
    spawn: (p, first) => Object.assign(p, { x: rand(0, W), y: rand(H * 0.35, H - 160), r: rand(0.8, 1.8), t: first ? rand(0, 5) : 0, life: rand(4, 8), vx: rand(4, 12) }),
    update: (p, dt) => { p.t += dt; p.x += (p.vx + gust * 40) * dt; p.y -= 3 * dt; return p.t < p.life; },
    draw: p => { const k = Math.sin(p.t / p.life * Math.PI); g.globalAlpha = 0.7 * k; g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.globalAlpha = 1; },
    st: null,
    back(t) {
      const y0 = H - 150;                         // niveau des rails
      const sky = cached('yuS' + W + 'x' + H, x => {
        const gr = x.createLinearGradient(0, 0, 0, y0); [[0, '#1e1844'], [0.28, '#4a3a8a'], [0.5, '#b45a92'], [0.68, '#ff8a5a'], [0.84, '#ffbe6e'], [1, '#ffe0a8']].forEach(([o, c]) => gr.addColorStop(o, c));
        x.fillStyle = gr; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.5})`; x.fillRect(Math.random() * W, Math.random() * H * 0.22, 1.2, 1.2); }
      });
      blit(sky);
      // le soleil descend très lentement puis remonte (cycle de 4 minutes)
      const ydt = Math.min(0.05, t - (this.lt ?? t)); this.lt = t;
      const k = (t % 240) / 240, sx = W * 0.4, sy = y0 - 40 + 30 * Math.sin(k * Math.PI * 2), R = Math.min(W * 0.11, 46);
      glowAt(sx, sy, R * 5, 'rgba(255,210,140,.9)', 0.7); glowAt(sx, sy, R * 2, 'rgba(255,240,200,1)', 0.8);
      g.fillStyle = '#fff1c8'; g.beginPath(); g.arc(sx, sy, R, 0, 7); g.fill();
      // gros nuages éclairés par en dessous, qui avancent
      if (!clouds.length) for (let i = 0; i < 4; i++) clouds.push({ x: rand(0, W), y: H * (0.12 + i * 0.12) + rand(-20, 20), s: rand(0.7, 1.3), v: rand(5, 11) });
      for (const c of clouds) {
        c.x += (c.v + gust * 30) * ydt; if (c.x - 110 * c.s > W) { c.x = -110 * c.s; c.y = rand(H * 0.08, H * 0.5); }
        g.save(); g.translate(c.x, c.y); g.scale(c.s, c.s);
        const cg = g.createLinearGradient(0, -48, 0, 44); [[0, '#5d4796'], [0.5, '#b0608f'], [0.85, '#f0956c'], [1, '#ffc58a']].forEach(([o, k]) => cg.addColorStop(o, k)); g.fillStyle = cg; g.beginPath(); [[-50, 8, 30], [-14, -10, 40], [28, 0, 34], [62, 10, 22], [-80, 16, 18], [6, 18, 26]].forEach(([a, b, r]) => { g.moveTo(a + r, b); g.arc(a, b, r, 0, 7); }); g.fill();
        g.restore();
      }
      // silhouette de la ville, poteaux et fils, talus et rails (dessinés une fois)
      blit(cached('yuL' + W + 'x' + H, x => {
        x.fillStyle = '#3a2648';
        let px = -10; while (px < W) { const w = 26 + Math.random() * 40, h = 14 + Math.random() * 34; x.fillRect(px, y0 - h - 12, w, h + 12); if (Math.random() < 0.5) { x.beginPath(); x.moveTo(px - 4, y0 - h - 12); x.lineTo(px + w / 2, y0 - h - 26); x.lineTo(px + w + 4, y0 - h - 12); x.fill(); } px += w + Math.random() * 6; }
        x.fillStyle = 'rgba(255,200,120,.55)'; for (let i = 0; i < 14; i++) x.fillRect(Math.random() * W, y0 - 14 - Math.random() * 30, 3, 3);
        // poteaux électriques et fils qui pendent
        const poles = [W * 0.3, W * 0.8]; x.strokeStyle = '#1a1226'; x.lineWidth = 4;
        poles.forEach(pxx => { x.beginPath(); x.moveTo(pxx, y0 + 10); x.lineTo(pxx, H * 0.3); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(pxx - 18, H * 0.32); x.lineTo(pxx + 18, H * 0.32); x.moveTo(pxx - 12, H * 0.35); x.lineTo(pxx + 12, H * 0.35); x.stroke(); x.lineWidth = 4; });
        x.lineWidth = 1.1;
        [[-W * 0.4, poles[0]], [poles[0], poles[1]], [poles[1], W * 1.3]].forEach(([a, b]) => { for (let k = 0; k < 3; k++) { const yy = H * 0.32 + (k === 2 ? H * 0.03 : 0); const dx = k === 1 ? 10 : -10; x.beginPath(); x.moveTo(a + dx, yy); x.quadraticCurveTo((a + b) / 2, yy + 30, b + dx, yy); x.stroke(); } });
        // talus, ballast et rails
        x.fillStyle = '#1c1428'; x.fillRect(0, y0 + 4, W, H - y0);
        x.fillStyle = '#2a1e36'; x.fillRect(0, y0 - 2, W, 10);
        x.fillStyle = '#120c1a'; for (let s = 0; s < W; s += 12) x.fillRect(s, y0 + 1, 7, 4);
        x.fillStyle = 'rgba(255,214,160,.7)'; x.fillRect(0, y0 - 2, W, 1.5); x.fillRect(0, y0 + 6, W, 1.5);
      }));
      // train local (toutes les 15 à 30 s) et passage à niveau
      const s = this.st && this.st.W === W ? this.st : (this.st = { W, next: t + 4, tr: null });
      if (!s.tr && t > s.next) s.tr = { t0: t, dir: Math.random() < 0.5 ? 1 : -1, v: 150 + Math.random() * 40 };
      const LEN = 320, cx = 44, warn = 3.5;
      let ringing = false, trX = null;
      if (s.tr) {
        const el = t - s.tr.t0, travel = el - warn;
        if (travel > 0) { trX = s.tr.dir > 0 ? -LEN + travel * s.tr.v : W + travel * -s.tr.v; }
        const gone = trX !== null && (s.tr.dir > 0 ? trX > W + 20 : trX + LEN < -20);
        ringing = !gone || el < 0;
        if (gone) { if (!s.tr.end) s.tr.end = t; if (t - s.tr.end > 1.6) { s.tr = null; s.next = t + rand(15, 30); } else ringing = true; }
      }
      // barrière : descend pendant l'alerte, remonte après le passage
      s.arm = s.arm ?? 0; s.arm += ((ringing ? 1 : 0) - s.arm) * Math.min(1, ydt * 2.2);
      if (trX !== null) {
        g.save(); g.translate(trX, y0 - 4);
        for (let car = 0; car < 2; car++) {
          const ox = car * 162;
          g.fillStyle = '#2a1f38'; g.beginPath(); g.roundRect(ox, -36, 156, 34, car === (s.tr.dir > 0 ? 1 : 0) ? [10, 10, 2, 2] : 3); g.fill();
          g.fillStyle = '#ffcf8a'; g.globalAlpha = 0.85; for (let w = 0; w < 7; w++) g.fillRect(ox + 12 + w * 20, -30, 12, 11); g.globalAlpha = 1;
          g.fillStyle = 'rgba(255,170,110,.6)'; g.fillRect(ox, -14, 156, 3);
          g.fillStyle = '#120c1a'; [[ox + 18], [ox + 134]].forEach(([wx]) => { g.beginPath(); g.arc(wx, -1, 5, 0, 7); g.arc(wx + 14, -1, 5, 0, 7); g.fill(); });
        }
        g.strokeStyle = '#2a1f38'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(60, -36); g.lineTo(78, -50); g.lineTo(96, -36); g.stroke();
        const head = s.tr.dir > 0 ? 318 : 0; glowAt(head, -12, 26, 'rgba(255,240,200,1)', 0.8);
        g.restore();
      }
      // passage à niveau : poteau rayé, croix, deux feux qui clignotent l'un après l'autre
      const by = y0 + 34, top = y0 - 96;
      g.fillStyle = '#16101e'; g.fillRect(cx - 3, top, 6, by - top);
      for (let yy = by - 40; yy < by; yy += 10) { g.fillStyle = '#f2c230'; g.fillRect(cx - 3, yy, 6, 5); }
      g.save(); g.translate(cx, top + 6); g.fillStyle = '#16101e';
      [0.6, -0.6].forEach(r => { g.save(); g.rotate(r); g.fillRect(-22, -3.5, 44, 7); g.fillStyle = '#f2c230'; for (let i = -18; i < 18; i += 9) g.fillRect(i, -3.5, 4.5, 7); g.restore(); });
      g.restore();
      g.fillStyle = '#16101e'; g.fillRect(cx - 24, top + 26, 48, 6);
      const blink = Math.floor(t * 2.4) % 2;
      [-16, 16].forEach((dx, i) => {
        const on = ringing && blink === i;
        g.fillStyle = '#16101e'; g.beginPath(); g.arc(cx + dx, top + 40, 8, 0, 7); g.fill();
        g.fillStyle = on ? '#ff3a24' : '#5a1a18'; g.beginPath(); g.arc(cx + dx, top + 40, 5.5, 0, 7); g.fill();
        if (on) glowAt(cx + dx, top + 40, 34, 'rgba(255,60,30,1)', 0.85);
      });
      // barrière jaune et noire
      g.save(); g.fillStyle = '#16101e'; g.translate(cx + 40, y0 + 12); g.fillRect(-5, -8, 10, 32); g.rotate(-Math.PI / 2 * (1 - s.arm));
      g.fillStyle = '#16101e'; g.fillRect(0, -3, W * 0.42, 6); g.fillStyle = '#f2c230'; for (let i = 0; i < W * 0.42; i += 16) g.fillRect(i, -3, 8, 6);
      g.restore();
      for (let i = 0; i < 8; i++) hang(susuki(6 + i % 3), W * (0.02 + i * 0.14), H + 14, 65, 230, wind(t) * 0.05 + Math.sin(t * 1.2 + i) * 0.02, 0.5 + ((i * 37) % 10) / 28);
    },
  },
  /* ---------- Koi no Ike : bassin de carpes vu du dessus ---------- */
  koi: {
    max: 3,
    // ronds dans l'eau
    spawn: (p, first) => Object.assign(p, { x: rand(0, W), y: rand(H * 0.1, H - 120), t: first ? rand(0, 3) : -rand(0, 4), life: 3 }),
    update: (p, dt) => { p.t += dt; return p.t < p.life; },
    draw: p => { if (p.t < 0) return; const k = p.t / p.life; g.strokeStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; g.lineWidth = 1.2; for (let i = 0; i < 3; i++) { const r = Math.max(0, k * 46 - i * 10); if (r > 0) { g.beginPath(); g.ellipse(p.x, p.y, r, r * 0.8, 0, 0, 7); g.stroke(); } } },
    st: null,
    tap(x, y, t) { if (!this.st) return; this.st.target = { x, y, t }; parts.push({ x, y, t: 0, life: 3 }); },
    back(t) {
      blit(cached('koiW' + W + 'x' + H, x => {
        const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#d9ece2'); gr.addColorStop(1, '#b2d4c6'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(${90 + Math.random() * 40},${120 + Math.random() * 30},${100 + Math.random() * 30},${0.08 + Math.random() * 0.1})`; x.beginPath(); x.ellipse(Math.random() * W, Math.random() * H, 6 + Math.random() * 14, 4 + Math.random() * 9, Math.random() * 3, 0, 7); x.fill(); }
        for (let i = 0; i < 7; i++) inkLeaf(x, W - Math.random() * 70, Math.random() * 80, 36, 1.6 + Math.random() * 1.4, 'rgba(70,130,80,.75)');
      }));
      // reflets de lumière qui ondulent
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.4;
      for (let i = 0; i < 12; i++) { const y = (i * 97.3) % H, x0 = (i * 61) % W; g.beginPath(); for (let k = 0; k < 6; k++) { const xx = x0 + k * 14, yy = y + Math.sin(t * 1.2 + k * 0.9 + i) * 4; k ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); }
      const s = this.st && this.st.W === W ? this.st : (this.st = {
        W, koi: [['#ff6a2a', '#ffffff'], ['#ffffff', '#ff4a2a'], ['#ffd36b', '#ff6a2a'], ['#ff7a3a', '#1e1e1e'], ['#f4f0e8', '#1e1e1e'], ['#ffffff', '#ff5a2a']].map(([a, b], i) => ({ a, b, x: rand(40, W - 40), y: rand(80, H - 160), d: rand(0, 6.3), v: rand(22, 34), L: Math.min(84, W * 0.2) * rand(0.75, 1.05), ph: rand(0, 6.3), turn: 0, spots: [rand(0.15, 0.35), rand(0.45, 0.65)] })),
        pads: Array.from({ length: 5 }, (_, i) => ({ x: rand(20, W - 20), y: rand(90, H - 150), r: rand(18, 30), a: rand(0, 6.3), fl: i % 2 === 0, vx: rand(-3, 3) })),
      });
      const dt = Math.min(0.05, t - (s.lt ?? t)); s.lt = t; const tg = s.target && t - s.target.t < 5 ? s.target : null;
      for (const f of s.koi) {
        // nage : virages lents et doux, retour vers le centre près des bords, et vers le doigt après un tap
        f.turn += (Math.sin(t * 0.3 + f.ph * 3) * 0.5 - f.turn) * dt;
        let want = f.d + f.turn * dt * 2;
        const m = 50, cxw = W / 2 - f.x, cyw = (H - 100) / 2 - f.y;
        if (f.x < m || f.x > W - m || f.y < m || f.y > H - 150) want = Math.atan2(cyw, cxw);
        let sp = f.v;
        if (tg) { const dx = tg.x - f.x, dy = tg.y - f.y, dd = Math.hypot(dx, dy); if (dd > 34) { want = Math.atan2(dy, dx); sp *= 1.8; } else sp *= 0.4; }
        let da = ((want - f.d + Math.PI * 3) % (Math.PI * 2)) - Math.PI; f.d += Math.max(-1.6 * dt, Math.min(1.6 * dt, da));
        f.x += Math.cos(f.d) * sp * dt; f.y += Math.sin(f.d) * sp * dt;
        f.sw = (f.sw || 0) + dt * (3 + sp * 0.08);
        drawKoi(f, da);
      }
      // nénuphars qui dérivent
      for (const p of s.pads) {
        p.x += (p.vx + gust * 20) * dt; p.a += 0.02 * dt; if (p.x < -40) p.x = W + 40; if (p.x > W + 40) p.x = -40;
        g.fillStyle = 'rgba(20,60,40,.18)'; g.beginPath(); g.arc(p.x + 4, p.y + 5, p.r, 0, 7); g.fill();
        g.fillStyle = '#3f8a5a'; g.beginPath(); g.moveTo(p.x, p.y); g.arc(p.x, p.y, p.r, p.a + 0.3, p.a + Math.PI * 2 - 0.1); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.beginPath(); for (let k = 0; k < 6; k++) { const a = p.a + 0.6 + k; g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(a) * p.r * 0.9, p.y + Math.sin(a) * p.r * 0.9); } g.stroke();
        if (p.fl) { const fx = p.x + Math.cos(p.a + 2) * p.r * 0.3, fy = p.y + Math.sin(p.a + 2) * p.r * 0.3; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + p.a; g.fillStyle = k % 2 ? '#ffc8dc' : '#ffb0cc'; g.beginPath(); g.ellipse(fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 5.5, 3, a, 0, 7); g.fill(); } g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(fx, fy, 2.6, 0, 7); g.fill(); }
      }
    },
  },
  /* ---------- Pachinko : billes d'argent, clous dorés, écran à rouleaux, néons ---------- */
  pachinko: {
    max: 34,
    // billes : tombent, rebondissent sur les clous, certaines entrent dans la tulipe
    spawn: (p, first) => Object.assign(p, { x: rand(W * 0.08, W * 0.92), y: first ? rand(0, H * 0.9) : rand(-60, -8), vx: rand(-40, 40), vy: rand(0, 60), gold: false }),
    update(p, dt) {
      const P = SCENES.pachinko, s = P.st; if (!s) return true;
      const sub = 2, h = dt / sub;
      for (let k = 0; k < sub; k++) {
        p.vy += 620 * h; p.x += p.vx * h; p.y += p.vy * h;
        if (p.x < 6) { p.x = 6; p.vx = Math.abs(p.vx) * 0.6; } else if (p.x > W - 6) { p.x = W - 6; p.vx = -Math.abs(p.vx) * 0.6; }
        // clous (grille : on ne teste que les voisins)
        const cy = Math.round((p.y - s.py0) / s.dy);
        for (let r = cy - 1; r <= cy + 1; r++) {
          const row = s.rows[r]; if (!row) continue;
          for (const [nx, ny] of row) {
            const dx = p.x - nx, dy2 = p.y - ny, d2 = dx * dx + dy2 * dy2;
            if (d2 < 49 && d2 > 0.01) { const d = Math.sqrt(d2), ux = dx / d, uy = dy2 / d; p.x = nx + ux * 7; p.y = ny + uy * 7; const vn = p.vx * ux + p.vy * uy; if (vn < 0) { p.vx -= 1.55 * vn * ux; p.vy -= 1.55 * vn * uy; p.vx += rand(-25, 25); } }
          }
        }
        // l'écran central : on rebondit dessus
        const sc = s.screen;
        if (p.x > sc.x - 5 && p.x < sc.x + sc.w + 5 && p.y > sc.y - 5 && p.y < sc.y + sc.h) {
          if (p.y - p.vy * h <= sc.y - 5) { p.y = sc.y - 5; p.vy = -Math.abs(p.vy) * 0.4; p.vx += (p.x < sc.x + sc.w / 2 ? -1 : 1) * 60; }
          else { p.x = p.x < sc.x + sc.w / 2 ? sc.x - 5 : sc.x + sc.w + 5; p.vx = -p.vx * 0.5; }
        }
        // tulipe : la bille entre et lance les rouleaux
        if (Math.abs(p.x - s.tulip.x) < 9 && Math.abs(p.y - s.tulip.y) < 7 && p.vy > 0) { s.hit = 1; if (!s.spin) P.roll(); return false; }
      }
      p.vx *= 0.995;
      return p.y < H + 20;
    },
    draw(p) { const sp = this.sprite || (this.sprite = (() => { const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'); const gr = x.createRadialGradient(9, 8, 1, 12, 12, 11); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#d8dce4'); gr.addColorStop(0.8, '#7a8090'); gr.addColorStop(1, '#3a3e48'); x.fillStyle = gr; x.beginPath(); x.arc(12, 12, 11, 0, 7); x.fill(); return c; })()); g.drawImage(sp, p.x - 5, p.y - 5, 10, 10); },
    st: null,
    roll() {
      const s = this.st, t = performance.now() / 1000;
      const win = Math.random() < 0.22, reach = win || Math.random() < 0.45;
      const a = 1 + Math.floor(Math.random() * 9);
      const b = reach ? a : (a % 9) + 1, c = win ? a : (reach ? ((a + 1 + Math.floor(Math.random() * 7)) % 9) + 1 : 1 + Math.floor(Math.random() * 9));
      s.spin = { t0: t, res: [win && Math.random() < 0.5 ? 7 : a, win && Math.random() < 0.5 ? 7 : b, c], stops: [t + 1.2, t + 1.9, t + (reach ? 4.2 : 2.6)], win };
      if (win) s.spin.res = [s.spin.res[0], s.spin.res[0], s.spin.res[0]];
    },
    back(t) {
      const sc = { x: W * 0.16, y: H * 0.3, w: W * 0.68, h: Math.min(H * 0.2, W * 0.45) };
      if (!this.st || this.st.W !== W || this.st.H !== H) {
        const rows = {}, dy = 24, py0 = H * 0.12;
        for (let r = 0; py0 + r * dy < H - 120; r++) {
          const y = py0 + r * dy, arr = [];
          for (let x = (r % 2 ? 11 : 0) + 14; x < W - 8; x += 22) { if (x > sc.x - 14 && x < sc.x + sc.w + 14 && y > sc.y - 16 && y < sc.y + sc.h + 14) continue; if (Math.abs(x - W / 2) < 16 && Math.abs(y - (H - 150)) < 20) continue; arr.push([x, y]); }
          rows[r] = arr;
        }
        this.st = { W, H, rows, dy, py0, screen: sc, tulip: { x: W / 2, y: H - 150 }, spin: null, res: [7, 3, 5], fever: 0, next: t + 4, hit: 0 };
      }
      const s = this.st;
      if (!s.spin && t > s.next) this.roll();
      // plateau : fond, rail en arc, clous (dessinés une fois)
      blit(cached('pachi' + W + 'x' + H, x => {
        const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1a0e36'); gr.addColorStop(0.5, '#2a1250'); gr.addColorStop(1, '#14082a'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 9; i++) { const rg = x.createRadialGradient(Math.random() * W, Math.random() * H, 0, Math.random() * W, Math.random() * H, 160); rg.addColorStop(0, ['rgba(255,60,160,.22)', 'rgba(60,180,255,.2)', 'rgba(255,200,60,.16)'][i % 3]); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H); }
        x.strokeStyle = '#c8ccd6'; x.lineWidth = 3; x.beginPath(); x.arc(W / 2, H * 0.5, Math.max(W, H * 0.5) * 0.62, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
        x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1; x.stroke();
        Object.values(s.rows).forEach(arr => arr.forEach(([nx, ny]) => { x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(nx + 1, ny + 1.5, 2.4, 0, 7); x.fill(); x.fillStyle = '#e8c25a'; x.beginPath(); x.arc(nx, ny, 2.2, 0, 7); x.fill(); x.fillStyle = '#fff6c8'; x.fillRect(nx - 1, ny - 1.4, 1, 1); }));
        // tulipes rouges sur les côtés
        [[W * 0.18, H - 210], [W * 0.82, H - 210]].forEach(([tx, ty]) => { x.fillStyle = '#e8322a'; x.beginPath(); x.moveTo(tx - 10, ty - 6); x.lineTo(tx - 4, ty + 6); x.lineTo(tx + 4, ty + 6); x.lineTo(tx + 10, ty - 6); x.lineTo(tx + 4, ty); x.lineTo(tx, ty - 8); x.lineTo(tx - 4, ty); x.fill(); });
      }));
      // tulipe centrale (« start ») qui s'ouvre quand une bille entre
      s.hit = Math.max(0, s.hit - 1 / 30);
      const tu = s.tulip, op = s.hit * 0.5;
      g.save(); g.translate(tu.x, tu.y); g.fillStyle = '#ff3a6a';
      [-1, 1].forEach(sd => { g.save(); g.rotate(sd * op); g.beginPath(); g.moveTo(0, 8); g.lineTo(sd * 14, -8); g.lineTo(sd * 5, -2); g.closePath(); g.fill(); g.restore(); });
      g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(0, 6, 4, 0, 7); g.fill(); g.restore();
      if (s.hit > 0) glowAt(tu.x, tu.y, 30, 'rgba(255,90,140,1)', s.hit);
      // écran à rouleaux
      const fever = t < s.fever;
      g.save(); g.beginPath(); g.roundRect(sc.x - 8, sc.y - 8, sc.w + 16, sc.h + 16, 18); g.fillStyle = '#c8ccd6'; g.fill();
      const fg = g.createLinearGradient(sc.x, sc.y, sc.x + sc.w, sc.y + sc.h); fg.addColorStop(0, '#ffd84a'); fg.addColorStop(0.5, '#ff3a8a'); fg.addColorStop(1, '#3ab8ff'); g.strokeStyle = fg; g.lineWidth = 4; g.stroke();
      g.beginPath(); g.roundRect(sc.x, sc.y, sc.w, sc.h, 12); g.clip();
      const bg = g.createLinearGradient(0, sc.y, 0, sc.y + sc.h); bg.addColorStop(0, fever ? `hsl(${(t * 300) % 360},80%,35%)` : '#0c1a3a'); bg.addColorStop(1, fever ? `hsl(${(t * 300 + 120) % 360},80%,20%)` : '#1a0a30'); g.fillStyle = bg; g.fillRect(sc.x, sc.y, sc.w, sc.h);
      g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(sc.x + sc.w / 2, sc.y + sc.h / 2); g.lineTo(sc.x + sc.w / 2 + Math.cos(k / 2 + t * 0.3) * sc.w, sc.y + sc.h / 2 + Math.sin(k / 2 + t * 0.3) * sc.w); g.stroke(); }
      const cw = sc.w / 3, fs = Math.min(cw * 0.8, sc.h * 0.62);
      g.font = `900 ${fs}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let k = 0; k < 3; k++) {
        const cx = sc.x + cw * (k + 0.5), cy = sc.y + sc.h / 2;
        const spinning = s.spin && t < s.spin.stops[k];
        const dg = (txt, y, a = 1) => { const gg = g.createLinearGradient(0, y - fs / 2, 0, y + fs / 2); gg.addColorStop(0, '#fff6b0'); gg.addColorStop(0.5, txt === 7 ? '#ff3a3a' : '#ffc030'); gg.addColorStop(1, '#ff7a1a'); g.globalAlpha = a; g.fillStyle = gg; g.fillText(txt, cx, y); g.strokeStyle = 'rgba(80,0,40,.6)'; g.lineWidth = 2; g.strokeText(txt, cx, y); g.globalAlpha = 1; };
        if (spinning) { const off = (t * 900 + k * 40) % fs; for (let j = -1; j <= 1; j++) dg(1 + ((Math.floor(t * 18) + j + k * 3) % 9 + 9) % 9, cy + j * fs + off - fs / 2, 0.55); }
        else { const v = s.spin ? s.spin.res[k] : s.res[k]; if (s.spin && t - s.spin.stops[k] < 0.25) { g.save(); g.translate(0, Math.sin((t - s.spin.stops[k]) * 40) * 4); dg(v, cy); g.restore(); } else dg(v, cy); }
      }
      // « reach » : les deux premiers sont pareils et le dernier tourne encore
      if (s.spin && t > s.spin.stops[1] && t < s.spin.stops[2] && s.spin.res[0] === s.spin.res[1]) { g.font = `900 ${fs * 0.3}px "Arial Black", sans-serif`; g.fillStyle = `rgba(255,255,255,${0.6 + 0.4 * Math.sin(t * 12)})`; g.fillText('リーチ!', sc.x + sc.w / 2, sc.y + fs * 0.22); }
      if (fever) { g.font = `900 ${fs * 0.32}px "Arial Black", sans-serif`; g.fillStyle = '#fff'; g.fillText('大当たり', sc.x + sc.w / 2, sc.y + sc.h - fs * 0.2); }
      g.restore(); g.textAlign = 'start'; g.textBaseline = 'alphabetic';
      if (s.spin && t > s.spin.stops[2] + 0.3) {
        s.res = s.spin.res;
        if (s.spin.win) { s.fever = t + 7; this.max = 80; for (let k = 0; k < 30; k++) parts.push(this.spawn({}, false)); }
        s.spin = null; s.next = t + rand(5, 9);
      }
      if (!fever && this.max !== 34) this.max = 34;
      // néons du cadre qui défilent (plus vite pendant la fièvre)
      const sp = fever ? 900 : 260, n = Math.ceil(H / 22);
      for (let k = 0; k < n; k++) {
        const y = k * 22 + 10, hue = (k * 28 + t * sp) % 360, on = Math.floor(k - t * (fever ? 20 : 6)) % 3 === 0;
        [5, W - 5].forEach(x => { g.fillStyle = `hsla(${hue},100%,${on ? 70 : 45}%,${on ? 1 : 0.5})`; g.beginPath(); g.arc(x, y, on ? 3.4 : 2.6, 0, 7); g.fill(); if (on) { g.fillStyle = `hsla(${hue},100%,60%,.25)`; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } });
      }
      if (fever) { g.globalAlpha = 0.08 + 0.06 * Math.sin(t * 20); g.fillStyle = `hsl(${(t * 400) % 360},100%,60%)`; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    },
  },
};
const SCENES = SCENES2;

/* ================= Yozakura et Fujidana (Kinpaku, Toro et Kitsune : paliers.js) ================= */
function sprite(key, w, h, fn) {
  if (caches.has(key)) return caches.get(key);
  const c = document.createElement('canvas'); c.width = w * dpr; c.height = h * dpr;
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.lineCap = 'round';
  fn(x); c.w = w; c.h = h; caches.set(key, c); return c;
}

// grappe de glycine : cascade de petites fleurs, violet à la base, presque blanche à la pointe
function fjRaceme(x, L, s, a) {
  for (let k = 0; k < L; k += 3.2 * s) {
    const f = k / L, w = (1 - f * 0.8) * 11 * s, cx = 20 * s + Math.sin(f * 2.2) * (Math.random() - 0.5) * 10 * f, cy = k + 4;
    for (let j = 0; j < 3; j++) {
      const px = cx + (Math.random() - 0.5) * w * 2, py = cy + (Math.random() - 0.5) * 4;
      const col = f < 0.45 ? [128 + Math.random() * 30, 96 + Math.random() * 30, 214] : f < 0.8 ? [178 + Math.random() * 25, 152 + Math.random() * 25, 236] : [232, 222, 252];
      x.fillStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${a})`;
      x.beginPath(); x.ellipse(px, py, 3.4 * s * (1 - f * 0.4), 2.4 * s * (1 - f * 0.4), Math.random() * 3, 0, 7); x.fill();
      if (Math.random() < 0.3) { x.fillStyle = `rgba(255,255,255,${a * 0.7})`; x.beginPath(); x.arc(px - 1, py - 1, s, 0, 7); x.fill(); }
    }
  }
}

const SCENES3 = {
  /* ---------- Fujidana : tunnel de glycines en pleine lumière ---------- */
  fujidana: {
    max: 30,
    spawn: (p, first) => Object.assign(p, {
      x: rand(-20, W + 20), y: first ? rand(40, H) : rand(30, 90), s: rand(2.4, 4), vy: rand(16, 32), vx: rand(-6, 12),
      rot: rand(0, 6.3), vr: rand(-2, 2), flip: rand(0, 6.3), vf: rand(2, 4), sw: rand(0.6, 1.4), ph: rand(0, 6.3),
      c: pick(['#9a7ae0', '#b89ae8', '#c9b4f5', '#8a6ad6', '#e2d6fb']), a: rand(0.6, 0.95),
    }),
    update: (p, dt, t) => {
      p.y += p.vy * dt; p.x += (p.vx + Math.sin(t * p.sw + p.ph) * 14 + gust * 110) * dt;
      p.rot += p.vr * dt; p.flip += p.vf * dt;
      return p.y < H + 20 && p.x < W + 40 && p.x > -60;
    },
    draw: p => { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(Math.cos(p.flip), 1); g.globalAlpha = p.a; g.fillStyle = p.c; g.beginPath(); g.ellipse(0, 0, p.s, p.s * 0.62, 0, 0, 7); g.fill(); g.restore(); },
    tap(x, y) { for (let i = 0; i < 14; i++) parts.push(Object.assign(this.spawn({}, true), { x: x + rand(-20, 20), y: y + rand(-20, 10), vx: rand(-40, 40), vy: rand(10, 40) })); },
    back(t) {
      blit(cached('fjS' + W + 'x' + H, x => {
        const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#fffaf2'); gr.addColorStop(0.5, '#f6effc'); gr.addColorStop(1, '#ece2f8');
        x.fillStyle = gr; x.fillRect(0, 0, W, H);
        // sol couvert de pétales, avec quelques touffes de fleurs tombées
        const gd = x.createLinearGradient(0, H * 0.78, 0, H); gd.addColorStop(0, 'rgba(214,198,240,0)'); gd.addColorStop(1, 'rgba(206,188,236,.85)');
        x.fillStyle = gd; x.fillRect(0, H * 0.78, W, H);
        for (let i = 0; i < 420; i++) { const y = H * 0.8 + Math.random() * H * 0.2, xx = Math.random() * W; x.fillStyle = `rgba(${150 + Math.random() * 70 | 0},${120 + Math.random() * 60 | 0},${220 + Math.random() * 30 | 0},${0.3 + Math.random() * 0.5})`; x.beginPath(); x.ellipse(xx, y, 2 + Math.random() * 2.4, 1 + Math.random() * 1.2, Math.random() * 3, 0, 7); x.fill(); }
      }));
      // soleil et rayons qui scintillent
      const sg = g.createRadialGradient(W * 0.78, 40, 0, W * 0.78, 40, H * 0.5); sg.addColorStop(0, 'rgba(255,244,210,.8)'); sg.addColorStop(1, 'rgba(255,244,210,0)');
      g.fillStyle = sg; g.fillRect(0, 0, W, H);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 7; k++) { g.globalAlpha = 0.025 + 0.02 * Math.sin(t * 0.5 + k * 1.3); g.fillStyle = '#fff3d6'; const x0 = W * 0.4 + k * W * 0.12; g.beginPath(); g.moveTo(x0, -10); g.lineTo(x0 + 26, -10); g.lineTo(x0 - W * 0.33, H); g.lineTo(x0 - W * 0.45, H); g.fill(); }
      g.restore(); g.globalAlpha = 1;
      // grappes du fond (pâles, fixes), treille, puis grappes proches qui se balancent
      blit(cached('fjF' + W + 'x' + H, x => {
        for (let i = 0; i < 30; i++) { const cx = Math.random() * W, side = Math.abs(cx - W / 2) / (W / 2); x.save(); x.translate(cx - 12, 40 + Math.random() * 20); fjRaceme(x, 60 + side * H * 0.32 + Math.random() * 60, 0.6, 0.35); x.restore(); }
      }));
      blit(cached('fjT' + W + 'x' + H, x => {
        x.strokeStyle = 'rgba(92,68,60,.85)'; x.lineWidth = 6; x.beginPath(); x.moveTo(-10, 36); x.lineTo(W + 10, 26); x.stroke();
        x.lineWidth = 3; for (let xx = -20; xx < W + 20; xx += 48) { x.beginPath(); x.moveTo(xx, 14); x.lineTo(xx + 24, 60); x.stroke(); }
        x.fillStyle = 'rgba(110,150,90,.55)'; for (let i = 0; i < 80; i++) { x.beginPath(); x.ellipse(Math.random() * W, 22 + Math.random() * 34, 8, 3, Math.random() * 3, 0, 7); x.fill(); }
      }));
      const n = Math.round(W / 18);
      for (let i = 0; i < n; i++) {
        const cx = i * W / (n - 1), side = Math.abs(cx - W / 2) / (W / 2), L = 50 + side * side * H * 0.62 + ((i * 37) % 50);
        const sp = sprite('fjR' + i + 'x' + Math.round(L) + 'x' + dpr, 40, L + 12, x => fjRaceme(x, L, 1, 0.88));
        const a = Math.sin(t * 0.8 + i * 0.7) * 0.035 + Math.sin(t * 1.9 + i) * 0.01 + gust * 0.12;
        g.save(); g.translate(cx, 30 + ((i * 13) % 20)); g.rotate(a); g.drawImage(sp, -20, 0, 40, L + 12); g.restore();
      }
      // taches de soleil qui passent
      for (let k = 0; k < 6; k++) { const x = ((k * 97 + t * (6 + k)) % (W + 80)) - 40, y = H * (0.25 + 0.1 * k) + Math.sin(t * 0.4 + k) * 20, r = 30 + k * 4, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,252,232,${0.45 + 0.25 * Math.sin(t + k)})`); gr.addColorStop(1, 'rgba(255,252,232,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    },
  },

  kinpaku, toro, kitsune,
  sakura, natsu, aki, fuyu, sumie, hotaru, ajisai, tanabata, yozakura, matsuri, neo, fujisan, okinawa,
  kintsugi, biei, juhyo, arashiyama, tottori, iya, sakurajima,
};
Object.assign(SCENES, SCENES3);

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
  inkcrane: v => bird(v.x, v.y + Math.sin(v.t * 0.9) * 10, 2.4, v.t * 2, 'rgba(27,25,22,.82)', { neck: 9, beak: '#1b1916', crown: '#c3301e', wing: 'rgba(27,25,22,.7)', legs: true }),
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
  magpies: v => { for (let i = 0; i < 8; i++) { const f = i / 7, x = v.x - i * 20, y = v.y - Math.sin(f * Math.PI) * 30; bird(x, y, 0.9, v.t * 8 + i * 0.5, '#0b0a1e', { wing: '#dfe6ff', beak: '#0b0a1e' }); } },
};
Object.assign(VISITORS, V2);
const SPEED2 = { crows: 70, plane: 60, petal: 0, turtle: 26, fishes: 55, crab: 30, shinkansen: 300, boat: 16, inkcrane: 40, frog: 30, swarm: 0, shooting: 0, magpies: 60 };
const Y2 = { crows: [0.15, 0.4], plane: [0.06, 0.18], fishes: [0.4, 0.75], turtle: [0.4, 0.75], inkcrane: [0.15, 0.4], magpies: [0.3, 0.45] };
const NOFLIP = new Set(['petal', 'drop', 'whirl', 'swarm', 'shooting', 'dragonfly']);

const SCENE_VISITORS = {
  sakura: [['butterfly', { col: '#fff7d6' }], ['bird', { col: '#6b5a4a' }], ['butterfly', { col: '#ffd6e4' }], ['swallow', {}], ['drop', {}], ['whirl', {}]],
  natsu: [['dragonfly', {}], ['butterfly', { col: '#ffe066' }], ['bird', { col: '#3b4a3a' }], ['swallow', {}], ['swallow', {}], ['whirl', {}]],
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
      v: { butterfly: 38, dragonfly: 120, bird: 90, geese: 55, crane: 42, swallow: 210, drop: 0, whirl: 0, ...SPEED2 }[kind] };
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
  if (SCENES.pachinko) SCENES.pachinko.max = 34;
  parts = []; clouds = []; gust = 0; gustT = 0; visitor = null; nextVisit = 0;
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
