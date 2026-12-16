/* 2.1 : les quatre saisons, dessinées en fond (même toile que les feux du Matsuri).
   sakura : pétales qui tombent en tournoyant + branche de cerisier fleurie
   natsu  : plaine verdoyante à la Ghibli (collines, nuages qui passent, graines de pissenlit) + branche verte
   aki    : feuilles d'érable qui tombent en virevoltant + branche d'érable
   fuyu   : neige sur trois profondeurs + branche enneigée et tsubaki rouges
   Faire défiler la page donne un coup de vent.
   De temps en temps, un visiteur traverse : oiseau, papillon, libellule, vol d'oies, grue… */
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

let cv, g, W = 0, H = 0, dpr = 1, raf = 0, scene = null, parts = [], lastT = 0, gust = 0, gustT = 0, decor = null, visitor = null, nextVisit = 0, clouds = [];

function resize() { if (innerWidth !== W || innerHeight !== H) setup(); }
function setup() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  caches.clear();
  decor = scene?.decor ? makeDecor(scene.decor) : null;
}

const flakes = new Map();
function flake(r) {
  r = Math.round(r * 2) / 2;
  const key = r + '@' + dpr;
  if (!flakes.has(key)) {
    const s = r + 5, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = c.height = Math.ceil(s * 2 * dpr); x.scale(dpr, dpr);
    x.fillStyle = '#ffffff'; x.shadowColor = 'rgba(70,110,170,.8)'; x.shadowBlur = 4;
    x.beginPath(); x.arc(s, s, r, 0, 7); x.fill();
    flakes.set(key, c);
  }
  return flakes.get(key);
}

/* ---------- Décor dessiné une fois (branche en haut à droite) ---------- */
function makeDecor(fn) {
  const w = Math.min(260, W * 0.62), h = Math.min(220, H * 0.3);
  const c = document.createElement('canvas');
  c.width = w * dpr; c.height = h * dpr;
  const x = c.getContext('2d');
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.lineCap = 'round'; x.lineJoin = 'round';
  fn(x, w, h);
  return { c, w, h };
}
// Branche : un trait principal depuis le bord droit + rameaux ; renvoie les bouts pour y poser fleurs ou feuilles
function branch(x, w, h, color, width) {
  const tips = [];
  const seg = (x0, y0, ang, len, wd, depth) => {
    const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
    x.strokeStyle = color; x.lineWidth = wd;
    x.beginPath(); x.moveTo(x0, y0);
    x.quadraticCurveTo((x0 + x1) / 2 + Math.sin(ang) * len * 0.12, (y0 + y1) / 2 - Math.cos(ang) * len * 0.12, x1, y1);
    x.stroke();
    tips.push([x1, y1, depth]);
    if (depth > 0) {
      seg(x1, y1, ang + rand(0.35, 0.7), len * rand(0.5, 0.7), wd * 0.62, depth - 1);
      seg(x1, y1, ang - rand(0.25, 0.6), len * rand(0.55, 0.75), wd * 0.66, depth - 1);
    }
  };
  seg(w + 6, h * 0.08, Math.PI * 0.86, w * 0.42, width, 3);
  return tips;
}
function blossom(x, cx, cy, r, col) {
  x.fillStyle = col;
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 - Math.PI / 2;
    x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.55, r * 0.38, a, 0, 7); x.fill();
  }
  x.fillStyle = '#fff3b0'; x.beginPath(); x.arc(cx, cy, r * 0.2, 0, 7); x.fill();
}
// Feuille d'érable (momiji) : 5 lobes pointus et dentelés + une petite tige, centrée sur 0,0
const MAPLE = (() => {
  // [angle en degrés, rayon] pour la moitié droite, de la pointe du haut jusqu'à la tige
  const half = [[-90, 1], [-80, .62], [-72, .74], [-62, .4], [-44, .8], [-34, .6], [-22, .92], [-8, .36], [8, .62], [18, .46], [30, .66], [55, .26], [84, .18]];
  const pts = [...half, ...half.slice().reverse().map(([a, r]) => [180 - a, r])];
  return pts.map(([a, r]) => [Math.cos(a * Math.PI / 180) * r, Math.sin(a * Math.PI / 180) * r]);
})();
function mapleShape(x, s) {
  x.beginPath();
  MAPLE.forEach(([px, py], i) => i ? x.lineTo(px * s, py * s) : x.moveTo(px * s, py * s));
  x.closePath();
}
function mapleStem(x, s) {
  x.beginPath(); x.moveTo(0, s * 0.15); x.lineTo(0, s * 0.75); x.stroke();
}

const DECOR = {
  sakura(x, w, h) {
    const tips = branch(x, w, h, '#5a3a2e', 7);
    tips.forEach(([tx, ty, d]) => {
      const n = d === 0 ? 3 : 1;
      for (let i = 0; i < n; i++) blossom(x, tx + rand(-10, 10), ty + rand(-8, 8), rand(6, 10), pick(['#f7a8c0', '#f9bfd1', '#f28fb0', '#ffd3e0']));
    });
  },
  aki(x, w, h) {
    const tips = branch(x, w, h, '#3b2217', 6);
    tips.forEach(([tx, ty, d]) => {
      const n = d === 0 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        x.save(); x.translate(tx + rand(-10, 10), ty + rand(-6, 10)); x.rotate(rand(-0.6, 0.6));
        x.fillStyle = pick(['#d8401f', '#ea5f2a', '#f08a2c', '#eab33e', '#b8301a']);
        mapleShape(x, rand(9, 14)); x.fill(); x.restore();
      }
    });
  },
  natsu(x, w, h) {
    const tips = branch(x, w, h, '#4a3b26', 6);
    tips.forEach(([tx, ty, d]) => {
      const n = d === 0 ? 4 : 2;
      for (let i = 0; i < n; i++) {
        x.save(); x.translate(tx + rand(-8, 8), ty + rand(-6, 8)); x.rotate(rand(0, 6.3));
        x.fillStyle = pick(['#4f9e3a', '#62b146', '#3d8a34', '#7cc35a', '#58a83f']);
        x.beginPath(); x.ellipse(0, -7, 4.6, 9, 0, 0, 7); x.fill();
        x.strokeStyle = 'rgba(30,70,25,.45)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(0, 1); x.lineTo(0, -14); x.stroke();
        x.restore();
      }
    });
  },
  fuyu(x, w, h) {
    const tips = branch(x, w, h, '#4b5a6b', 6);
    // neige posée sur le dessus des branches
    x.strokeStyle = '#ffffff'; x.lineWidth = 3.2;
    tips.forEach(([tx, ty]) => { x.beginPath(); x.ellipse(tx, ty - 3, rand(6, 11), 2.6, rand(-0.3, 0.3), Math.PI, 0); x.stroke(); });
    // quelques tsubaki rouges
    tips.filter((_, i) => i % 4 === 1).forEach(([tx, ty]) => {
      x.fillStyle = '#c8304a';
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; x.beginPath(); x.arc(tx + Math.cos(a) * 4.5, ty + Math.sin(a) * 4.5, 4.6, 0, 7); x.fill(); }
      x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(tx, ty, 2.6, 0, 7); x.fill();
    });
  },
};

/* ---------- Les scènes ---------- */
const SCENES = {
  sakura: {
    max: 34, decor: DECOR.sakura,
    spawn: (p, first) => Object.assign(p, {
      x: rand(-20, W + 20), y: first ? rand(-20, H) : rand(-60, -10), s: rand(5, 10), vy: rand(22, 48), vx: rand(8, 26),
      rot: rand(0, 6.3), vr: rand(-1.5, 1.5), flip: rand(0, 6.3), vf: rand(1.5, 3.5), sw: rand(0.6, 1.6), ph: rand(0, 6.3),
      c: pick(['#f7a8c0', '#f9bfd1', '#f28fb0', '#ffd3e0', '#fbe0ea']), a: rand(0.65, 0.95),
    }),
    update: (p, dt, t) => {
      p.y += p.vy * dt; p.x += (p.vx + Math.sin(t * p.sw + p.ph) * 18 + gust * 120) * dt;
      p.rot += p.vr * dt; p.flip += p.vf * dt;
      return p.y < H + 20 && p.x < W + 40;
    },
    draw: p => {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(Math.cos(p.flip), 1);
      g.globalAlpha = p.a; g.fillStyle = p.c;
      const s = p.s;
      g.beginPath(); g.moveTo(0, -s);
      g.bezierCurveTo(s * 0.9, -s * 0.6, s * 0.7, s * 0.7, 0, s);
      g.bezierCurveTo(-s * 0.7, s * 0.7, -s * 0.9, -s * 0.6, 0, -s);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-s * 0.15, -s * 0.2, s * 0.18, s * 0.45, 0.3, 0, 7); g.fill();
      g.restore();
    },
  },
  aki: {
    max: 22, decor: DECOR.aki,
    spawn: (p, first) => Object.assign(p, {
      x: rand(0, W), y: first ? rand(-20, H) : rand(-60, -10), s: rand(9, 16), vy: rand(30, 60), vx: rand(-10, 12),
      rot: rand(0, 6.3), vr: rand(-2.2, 2.2), flip: rand(0, 6.3), vf: rand(1, 2.6), sw: rand(0.8, 1.8), ph: rand(0, 6.3),
      c: pick(['#d8401f', '#ea5f2a', '#f08a2c', '#eab33e', '#b8301a', '#c9541c']), a: rand(0.75, 1),
    }),
    update: (p, dt, t) => {
      // chute en zigzag, comme une vraie feuille
      p.y += (p.vy + Math.cos(t * p.sw * 2 + p.ph) * 14) * dt;
      p.x += (p.vx + Math.sin(t * p.sw + p.ph) * 34 + gust * 140) * dt;
      p.rot += p.vr * dt; p.flip += p.vf * dt;
      return p.y < H + 30 && p.x > -40 && p.x < W + 40;
    },
    draw: p => {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(Math.cos(p.flip), 1);
      g.globalAlpha = p.a; g.fillStyle = p.c;
      mapleShape(g, p.s); g.fill();
      g.strokeStyle = 'rgba(70,25,10,.55)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -p.s * 0.85); g.moveTo(0, 0); g.lineTo(p.s * 0.75, -p.s * 0.3); g.moveTo(0, 0); g.lineTo(-p.s * 0.75, -p.s * 0.3); g.moveTo(0, 0); g.lineTo(p.s * 0.5, p.s * 0.35); g.moveTo(0, 0); g.lineTo(-p.s * 0.5, p.s * 0.35); g.stroke();
      g.strokeStyle = p.c; g.lineWidth = 1.4; mapleStem(g, p.s);
      g.restore();
    },
  },
  fuyu: {
    max: 90, decor: DECOR.fuyu,
    spawn: (p, first) => {
      const z = pick([0.6, 0.6, 0.9, 0.9, 1.3]);   // profondeur : loin, milieu, près
      return Object.assign(p, { x: rand(0, W), y: first ? rand(0, H) : rand(-30, -5), z, r: rand(1, 2.2) * z * 1.6, vy: rand(18, 34) * z, sw: rand(0.4, 1.2), ph: rand(0, 6.3), a: rand(0.55, 0.95) });
    },
    update: (p, dt, t) => {
      p.y += p.vy * dt; p.x += (Math.sin(t * p.sw + p.ph) * 14 * p.z + gust * 90 * p.z) * dt;
      return p.y < H + 10;
    },
    draw: p => {
      g.globalAlpha = p.a;
      if (p.z > 1 && p.r > 3) {
        // gros flocon à six branches, qui tourne doucement
        g.save(); g.translate(p.x, p.y); g.rotate(p.ph + p.y * 0.01);
        g.strokeStyle = '#ffffff'; g.lineWidth = 1.6; g.shadowColor = 'rgba(70,110,170,.75)'; g.shadowBlur = 4;
        for (let i = 0; i < 6; i++) {
          g.rotate(Math.PI / 3);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -p.r * 2);
          g.moveTo(0, -p.r * 1.2); g.lineTo(p.r * 0.5, -p.r * 1.6); g.moveTo(0, -p.r * 1.2); g.lineTo(-p.r * 0.5, -p.r * 1.6); g.stroke();
        }
        g.restore();
      } else {
        // flocon dessiné une fois (l'ombre floutée coûte cher à chaque image)
        const s = p.r + 5;
        g.drawImage(flake(p.r), p.x - s, p.y - s, s * 2, s * 2);
      }
      g.shadowBlur = 0;
    },
  },
  natsu: {
    max: 16, decor: DECOR.natsu,
    // graines de pissenlit qui flottent dans la brise
    spawn: (p, first) => Object.assign(p, { x: first ? rand(0, W) : rand(-30, -5), y: rand(H * 0.15, H * 0.85), r: rand(4, 7), vx: rand(14, 30), vy: rand(-6, 4), sw: rand(0.6, 1.4), ph: rand(0, 6.3), a: rand(0.55, 0.9), rot: rand(0, 6.3) }),
    update: (p, dt, t) => {
      p.x += (p.vx + gust * 110) * dt; p.y += (p.vy + Math.sin(t * p.sw + p.ph) * 12) * dt; p.rot += 0.4 * dt;
      return p.x < W + 20 && p.y > -20 && p.y < H + 20;
    },
    draw: p => {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.globalAlpha = p.a;
      g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 0.9;
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * p.r, Math.sin(a) * p.r); g.stroke(); }
      g.strokeStyle = 'rgba(120,100,60,.6)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, p.r * 1.4); g.stroke();
      g.restore();
    },
    back: t => {
      // gros nuages d'été qui passent lentement
      if (!clouds.length) for (let i = 0; i < 3; i++) clouds.push({ x: rand(-50, W), y: rand(H * 0.12, H * 0.42), s: rand(0.7, 1.25), v: rand(4, 9) });
      for (const c of clouds) {
        c.x += c.v * (1 / 60) * (1 + gust * 3);
        if (c.x - 120 * c.s > W) { c.x = -140 * c.s; c.y = rand(H * 0.12, H * 0.42); c.s = rand(0.7, 1.25); }
        g.save(); g.translate(c.x, c.y); g.scale(c.s, c.s); g.globalAlpha = 0.9;
        g.fillStyle = 'rgba(160,190,210,.35)';
        g.beginPath(); g.ellipse(4, 26, 92, 14, 0, 0, 7); g.fill();
        g.fillStyle = '#ffffff';
        [[-50, 10, 34], [-14, -6, 44], [30, 4, 36], [62, 14, 26], [-80, 18, 22]].forEach(([x0, y0, r]) => { g.beginPath(); g.arc(x0, y0, r, 0, 7); g.fill(); });
        g.fillRect(-90, 14, 168, 24);
        g.restore();
      }
      // collines vertes en trois plans, l'herbe ondule
      const base = H - 70;
      const hill = (y, amp, freq, phase, col, sway) => {
        g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W + 10; x += 10) g.lineTo(x, y - amp * Math.sin(x * freq + phase) - Math.sin(x * 0.05 + t * 1.2) * sway);
        g.lineTo(W, H); g.closePath(); g.fill();
      };
      g.globalAlpha = 1;
      hill(base - 150, 26, 0.009, 1.2, 'rgba(150,205,130,.55)', 0.6);
      hill(base - 90, 34, 0.012, 3.1, 'rgba(110,184,92,.7)', 1);
      hill(base - 30, 22, 0.016, 0.4, 'rgba(78,158,64,.85)', 1.5);
      // touffes d'herbe au premier plan
      g.strokeStyle = 'rgba(60,130,50,.9)'; g.lineWidth = 1.5;
      for (let i = 0; i < 18; i++) {
        const x0 = (i * 97.3) % W, y0 = base - 30 - 22 * Math.sin(x0 * 0.016 + 0.4) + 6;
        const bend = Math.sin(t * 1.6 + i) * 4 + gust * 10;
        for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x0 + k * 3, y0); g.quadraticCurveTo(x0 + k * 3 + bend * 0.4, y0 - 8, x0 + k * 4 + bend, y0 - 14 - Math.abs(k) * -2); g.stroke(); }
      }
    },
  },
};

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
// pleine lune d'automne (tsukimi) : apparaît doucement en haut à gauche, puis s'efface
VISITORS.moon = v => {
  const life = 16, k = v.t / life;
  const a = Math.min(1, k * 4, (1 - k) * 4);
  if (k >= 1) { v.x = 1e6; return; }
  const cx = W * 0.6 + k * 24, cy = 52 - k * 10, R = 24;   // derrière la branche d'érable, comme sur une estampe
  g.save(); g.globalAlpha = a;
  const gl = g.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 3);
  gl.addColorStop(0, 'rgba(255,226,160,.35)'); gl.addColorStop(1, 'rgba(255,226,160,0)');
  g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, R * 3, 0, 7); g.fill();
  g.fillStyle = '#fbe3a8'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.fillStyle = 'rgba(220,180,110,.35)';
  [[-9, -6, 6], [8, 4, 8], [-4, 12, 4], [10, -11, 3.5]].forEach(([dx, dy, r]) => { g.beginPath(); g.arc(cx + dx, cy + dy, r, 0, 7); g.fill(); });
  // nuage fin qui passe devant
  g.fillStyle = 'rgba(42,23,15,.55)';
  g.beginPath(); g.ellipse(cx - 40 + k * 90, cy + 10, 34, 5, 0, 0, 7); g.fill();
  g.restore();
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
    if (scene.name === 'fuyu') { p.vy *= 1.8; p.r *= 1.2; }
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
const glowAt = (x, y, r, col, a = 1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; };
function toriiShape(x, cx, base, w, h, col) {
  x.fillStyle = col;
  x.fillRect(cx - w * 0.36, base - h, w * 0.07, h); x.fillRect(cx + w * 0.29, base - h, w * 0.07, h);
  x.fillRect(cx - w * 0.42, base - h * 0.74, w * 0.84, h * 0.055);
  x.fillRect(cx - w * 0.5, base - h, w, h * 0.08);
  x.fillStyle = '#1e1714'; x.beginPath(); x.moveTo(cx - w * 0.58, base - h - h * 0.02); x.quadraticCurveTo(cx, base - h - h * 0.07, cx + w * 0.58, base - h - h * 0.02); x.lineTo(cx + w * 0.54, base - h + h * 0.03); x.lineTo(cx - w * 0.54, base - h + h * 0.03); x.fill();
}
function fujiShape(x, cx, base, wd, ht, col, snow) {
  x.fillStyle = col; x.beginPath(); x.moveTo(cx - wd, base); x.quadraticCurveTo(cx - wd * 0.45, base - ht * 0.55, cx - wd * 0.15, base - ht); x.lineTo(cx + wd * 0.15, base - ht); x.quadraticCurveTo(cx + wd * 0.45, base - ht * 0.55, cx + wd, base); x.fill();
  x.fillStyle = snow; x.beginPath(); x.moveTo(cx - wd * 0.15, base - ht); x.lineTo(cx + wd * 0.15, base - ht); x.lineTo(cx + wd * 0.34, base - ht * 0.62);
  for (let i = 0; i <= 7; i++) x.lineTo(cx + wd * 0.34 - i * wd * 0.097, base - ht * (0.62 + (i % 2 ? 0.07 : 0)));
  x.closePath(); x.fill();
}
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
  /* ---------- Okinawa : mer turquoise, reflets, vagues sur le sable ---------- */
  okinawa: {
    max: 26,
    // reflets du soleil qui scintillent à la surface
    spawn: (p, first) => Object.assign(p, { x: rand(0, W), y: rand(H * 0.3, H * 0.82), r: rand(2, 5), ph: rand(0, 6.3), sp: rand(2, 5), life: rand(1.5, 3.5), t: first ? rand(0, 3) : 0 }),
    update: (p, dt) => { p.t += dt; p.x += (6 + gust * 40) * dt; return p.t < p.life; },
    draw: p => { const k = Math.sin(p.t / p.life * Math.PI); g.globalAlpha = 0.85 * k; g.strokeStyle = '#ffffff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(p.x - p.r * 2, p.y); g.lineTo(p.x + p.r * 2, p.y); g.moveTo(p.x, p.y - p.r); g.lineTo(p.x, p.y + p.r); g.stroke(); g.globalAlpha = 1; },
    back: t => {
      // caustiques : lignes claires qui ondulent dans l'eau
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.5;
      for (let i = 0; i < 16; i++) {
        const y = H * 0.3 + i * H * 0.033, off = Math.sin(t * 0.8 + i) * 20;
        g.beginPath(); for (let x = -20; x <= W + 20; x += 14) { const yy = y + Math.sin(x * 0.05 + t * 1.3 + i) * 4; x === -20 ? g.moveTo(x + off, yy) : g.lineTo(x + off, yy); } g.stroke();
      }
      // sable + écume qui va et vient
      const shore = H - 110 + Math.sin(t * 0.9) * 10;
      g.fillStyle = '#f6ead2'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, shore + 20); g.quadraticCurveTo(W / 2, shore - 20, W, shore + 26); g.lineTo(W, H); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, shore + 18); g.quadraticCurveTo(W / 2, shore - 22, W, shore + 24); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, shore + 30); g.quadraticCurveTo(W / 2, shore - 8, W, shore + 36); g.stroke();
      blit(cached('oki' + W + 'x' + H, x => {
        // coquillages et étoile de mer sur le sable
        for (let i = 0; i < 5; i++) { const sx = 20 + Math.random() * (W - 40), sy = H - 40 - Math.random() * 40; x.fillStyle = ['#ffd9c4', '#f7c6a8', '#fff1e0'][i % 3]; x.beginPath(); x.moveTo(sx, sy); x.arc(sx, sy, 7, Math.PI, 0); x.fill(); x.strokeStyle = 'rgba(180,120,90,.5)'; x.lineWidth = 1; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + k * 3, sy - 6); x.stroke(); } }
        x.fillStyle = '#ff8a5a'; x.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 4 : 10; k ? x.lineTo(W - 60 + Math.cos(a) * r, H - 52 + Math.sin(a) * r) : x.moveTo(W - 60 + Math.cos(a) * r, H - 52 + Math.sin(a) * r); } x.fill();
      }));
    },
    decor: (x, w, h) => {
      // palmes et hibiscus dans le coin
      x.strokeStyle = '#2f8a50'; x.lineWidth = 3;
      for (let i = 0; i < 6; i++) { const a = Math.PI * (0.55 + i * 0.09), L = w * (0.55 + Math.random() * 0.2); x.beginPath(); x.moveTo(w + 4, 0); x.quadraticCurveTo(w + Math.cos(a) * L * 0.5, Math.sin(a) * L * 0.3, w + Math.cos(a) * L, Math.sin(a) * L * 0.6); x.stroke(); for (let k = 3; k < 14; k++) { const f = k / 14, px = w + Math.cos(a) * L * f, py = Math.sin(a) * L * 0.6 * f; x.save(); x.translate(px, py); x.rotate(a + 1.2); x.fillStyle = 'rgba(47,138,80,.9)'; x.beginPath(); x.ellipse(0, 6, 2.4, 9, 0, 0, 7); x.fill(); x.restore(); } }
      [[w - 40, 40], [w - 90, 20], [w - 20, 90]].forEach(([fx, fy]) => { x.fillStyle = '#ff4a5e'; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; x.beginPath(); x.ellipse(fx + Math.cos(a) * 8, fy + Math.sin(a) * 8, 9, 6.5, a, 0, 7); x.fill(); } x.fillStyle = '#c8203a'; x.beginPath(); x.arc(fx, fy, 4, 0, 7); x.fill(); x.strokeStyle = '#ffd36b'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx - 10, fy + 12); x.stroke(); });
    },
  },
  /* ---------- Fujisan : le Fuji au matin, reflet qui ondule, nuages ---------- */
  fujisan: {
    max: 10,
    spawn: (p, first) => Object.assign(p, { x: rand(0, W), y: rand(H * 0.68, H * 0.9), r: rand(10, 26), t: first ? rand(0, 3) : 0, life: rand(2, 4) }),
    update: (p, dt) => { p.t += dt; return p.t < p.life; },
    draw: p => { g.globalAlpha = 0.5 * Math.sin(p.t / p.life * Math.PI); g.fillStyle = '#fff'; g.fillRect(p.x, p.y, p.r, 1.5); g.globalAlpha = 1; },
    back: t => {
      const lake = H * 0.66;
      const mtn = cached('fuji' + W + 'x' + H, x => { fujiShape(x, W * 0.5, lake, W * 0.62, H * 0.3, '#5f7ea8', '#ffffff'); x.fillStyle = 'rgba(70,100,140,.7)'; x.beginPath(); x.moveTo(0, lake); x.quadraticCurveTo(W * 0.15, lake - 34, W * 0.3, lake); x.fill(); x.beginPath(); x.moveTo(W * 0.75, lake); x.quadraticCurveTo(W * 0.9, lake - 40, W, lake - 10); x.lineTo(W, lake); x.fill(); });
      g.drawImage(mtn, 0, 0, W, H);
      // nuages qui glissent devant le volcan
      if (!clouds.length) for (let i = 0; i < 3; i++) clouds.push({ x: rand(-50, W), y: rand(H * 0.15, H * 0.45), s: rand(0.6, 1.1), v: rand(3, 7) });
      for (const c of clouds) { c.x += c.v / 60 * (1 + gust * 3); if (c.x - 120 * c.s > W) { c.x = -140 * c.s; c.y = rand(H * 0.15, H * 0.45); } g.save(); g.translate(c.x, c.y); g.scale(c.s, c.s); g.globalAlpha = 0.85; g.fillStyle = '#fff'; [[-50, 10, 30], [-14, -4, 38], [30, 4, 32], [62, 12, 22]].forEach(([a, b, r]) => { g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); }); g.fillRect(-80, 12, 150, 20); g.restore(); }
      // lac et reflet découpé en bandes qui ondulent
      g.globalAlpha = 1; g.fillStyle = 'rgba(150,196,222,.85)'; g.fillRect(0, lake, W, H - lake);
      for (let y = 0; y < H - lake; y += 3) {
        const sy = lake - y - 3, off = Math.sin(y * 0.15 + t * 2) * (1 + y * 0.03);
        if (sy < 0) break;
        g.globalAlpha = 0.35 * (1 - y / (H - lake));
        g.drawImage(mtn, 0, sy * dpr, W * dpr, 3 * dpr, off, lake + y, W, 3);
      }
      g.globalAlpha = 1;
    },
  },
  /* ---------- Sumi-e : encre sur washi, bambous, ensō ---------- */
  sumie: {
    max: 8,
    spawn: (p, first) => Object.assign(p, { x: rand(W * 0.4, W), y: first ? rand(0, H) : rand(-30, -5), l: rand(18, 30), vy: rand(20, 36), vx: rand(-14, -4), rot: rand(0, 6.3), vr: rand(-1.2, 1.2), flip: rand(0, 6.3), vf: rand(1, 2), a: rand(0.35, 0.75) }),
    update: (p, dt) => { p.y += p.vy * dt; p.x += (p.vx + gust * 90) * dt; p.rot += p.vr * dt; p.flip += p.vf * dt; return p.y < H + 30; },
    draw: p => { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(Math.cos(p.flip), 1); inkLeaf(g, -p.l / 2, 0, p.l, 0, `rgba(27,25,22,${p.a})`); g.restore(); },
    back: t => {
      // grain du papier
      blit(cached('sumi' + W + 'x' + H, x => { for (let i = 0; i < W * H / 220; i++) { x.fillStyle = `rgba(120,100,70,${0.02 + Math.random() * 0.05})`; x.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 1 + Math.random() * 2); } }));
      // bambous à droite : tiges fixes, feuilles qui bougent
      [[W - 26, 10, 0.85], [W - 64, 7, 0.55], [W - 6, 6, 0.35]].forEach(([bx, bw, a], i) => {
        const sway = Math.sin(t * 0.6 + i) * 4;
        g.fillStyle = `rgba(27,25,22,${a})`;
        g.beginPath(); g.moveTo(bx - bw / 2, H); g.lineTo(bx - bw / 2 + sway, 20 + i * 50); g.lineTo(bx + bw / 2 + sway, 20 + i * 50); g.lineTo(bx + bw / 2, H); g.fill();
        g.fillStyle = `rgba(246,241,230,${a * 0.6})`; for (let y = H - 50; y > 30 + i * 50; y -= 58) g.fillRect(bx - bw / 2 + sway * (1 - y / H), y, bw, 2.5);
        for (let k = 0; k < 6; k++) { const ly = 60 + i * 50 + k * 70, lx = bx + sway * (1 - ly / H); inkLeaf(g, lx, ly, 34 + (k % 3) * 6, Math.PI * (0.85 + (k % 2) * 0.25) + Math.sin(t * 1.1 + k + i) * 0.12, `rgba(27,25,22,${a * 0.9})`); }
      });
      // deux ensō : chaque cercle se trace au pinceau puis s'efface, en décalé
      const enso = (cx, cy, r, period, off, start) => {
        const cyc = ((t + off) % period) / period;
        const draw = Math.min(1, cyc / 0.35), fade = cyc > 0.75 ? 1 - (cyc - 0.75) / 0.25 : 1;
        g.globalAlpha = 0.7 * fade; g.strokeStyle = '#1b1916'; g.lineCap = 'round';
        for (let k = 0; k < 3; k++) { g.lineWidth = (9 - k * 2.5) * r / 70; g.beginPath(); g.arc(cx + k, cy - k, r - k * 2, start, start + draw * 5.6); g.stroke(); }
        g.globalAlpha = 1;
      };
      enso(W * 0.2, H * 0.78, Math.min(70, W * 0.18), 14, 0, -1.2);
      enso(W * 0.16, H * 0.36, Math.min(46, W * 0.12), 17, 8, 2.2);
    },
  },
  /* ---------- Ajisai : pluie de juin, hortensias ---------- */
  ajisai: {
    max: 70,
    spawn: (p, first) => Object.assign(p, { x: rand(-20, W + 20), y: first ? rand(0, H) : rand(-40, -5), l: rand(10, 18), v: rand(280, 420), a: rand(0.25, 0.5) }),
    update: (p, dt) => { p.y += p.v * dt; p.x -= (p.v * 0.15 + gust * 60) * dt; return p.y < H + 20; },
    draw: p => { g.globalAlpha = p.a; g.strokeStyle = '#7f8fd0'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.l * 0.15, p.y + p.l); g.stroke(); g.globalAlpha = 1; },
    back: t => {
      // hortensias en bas (fixes) qui oscillent un peu sous la pluie
      const cl = cached('aji' + W + 'x' + H, x => {
        const cluster = (cx, cy, r, cols) => { for (let i = 0; i < 90; i++) { const a = Math.random() * 6.3, d = Math.sqrt(Math.random()) * r, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.85; x.fillStyle = cols[i % cols.length]; for (let k = 0; k < 4; k++) { const b = k * Math.PI / 2 + 0.4; x.beginPath(); x.ellipse(px + Math.cos(b) * 3.4, py + Math.sin(b) * 3.4, 3.6, 2.5, b, 0, 7); x.fill(); } x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(px, py, 0.9, 0, 7); x.fill(); } };
        for (let i = 0; i < 9; i++) inkLeaf(x, Math.random() * W, H - 60 - Math.random() * 140, 50 + Math.random() * 20, -Math.PI / 2 + (Math.random() - 0.5) * 2.4, `rgba(${80 + Math.random() * 20},${140 + Math.random() * 20},${80},.95)`);
        cluster(W * 0.15, H - 190, 54, ['#7d8df0', '#9aa6ff', '#6b6fd6', '#b4bbff']);
        cluster(W * 0.45, H - 140, 44, ['#c08ae8', '#a35ad1', '#d8b4f4']);
        cluster(W * 0.85, H - 210, 50, ['#f2a6c8', '#e58ab4', '#ffc8df']);
        cluster(W * 0.68, H - 110, 36, ['#8fb2ff', '#a9c4ff', '#7d8df0']);
      });
      g.save(); g.translate(0, Math.sin(t * 1.4) * 1.2); g.drawImage(cl, 0, 0, W, H); g.restore();
      // gouttes posées sur la vitre, qui glissent de temps en temps
      if (!clouds.length) for (let i = 0; i < 16; i++) clouds.push({ x: rand(0, W), y: rand(0, H * 0.8), r: rand(3, 7), v: 0 });
      for (const d of clouds) {
        if (!d.v && Math.random() < 0.002) d.v = rand(30, 80);
        if (d.v) { d.y += d.v / 60; if (d.y > H) { d.y = rand(0, H * 0.4); d.x = rand(0, W); d.v = 0; } }
        g.fillStyle = 'rgba(170,185,235,.3)'; g.beginPath(); g.ellipse(d.x, d.y, d.r, d.r * 1.15, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(110,125,200,.35)'; g.lineWidth = 1; g.stroke();
        g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(d.x - d.r * 0.35, d.y - d.r * 0.4, d.r * 0.25, 0, 7); g.fill();
        if (d.v) { g.strokeStyle = 'rgba(170,185,235,.25)'; g.lineWidth = d.r * 0.6; g.beginPath(); g.moveTo(d.x, d.y - d.r); g.lineTo(d.x, d.y - d.r - 30); g.stroke(); }
      }
    },
  },
  /* ---------- Hotaru : lucioles au bord de la rivière ---------- */
  hotaru: {
    max: 44,
    spawn: (p, first) => Object.assign(p, { x: rand(0, W), y: rand(H * 0.2, H - 60), vx: rand(-10, 10), vy: rand(-8, 8), ph: rand(0, 6.3), per: rand(2.5, 5), r: rand(1.6, 3), t: first ? rand(0, 8) : 0, life: rand(8, 16) }),
    update: (p, dt, t) => { p.t += dt; p.x += (p.vx + Math.sin(t * 0.7 + p.ph) * 8 + gust * 40) * dt; p.y += (p.vy + Math.cos(t * 0.5 + p.ph) * 6) * dt; return p.t < p.life && p.x > -20 && p.x < W + 20; },
    draw: p => {
      const on = Math.max(0, Math.sin(p.t / p.per * Math.PI * 2 + p.ph)) ** 2 * Math.min(1, p.t, p.life - p.t);
      if (on < 0.02) return;
      glowAt(p.x, p.y, p.r * 9, 'rgba(190,255,110,.85)', on * 0.8);
      g.globalAlpha = on; g.fillStyle = '#f2ffd2'; g.beginPath(); g.arc(p.x, p.y, p.r * 0.7, 0, 7); g.fill(); g.globalAlpha = 1;
    },
    back: t => {
      // rivière : reflets qui scintillent
      g.fillStyle = 'rgba(120,200,190,.07)';
      for (let i = 0; i < 14; i++) { const y = H - 170 + i * 9, x = (i * 73 + t * 12 * (i % 2 ? 1 : -1)) % (W + 120) - 60; g.fillRect(x, y, 60 + (i % 4) * 25, 1.5); }
      // roseaux qui ondulent
      g.strokeStyle = '#031412'; g.lineWidth = 2.6;
      for (let i = 0; i < 30; i++) { const x0 = (i * 37.7) % W, h0 = 90 + (i * 53) % 90, sw = Math.sin(t * 0.8 + i) * 8 + gust * 20; g.beginPath(); g.moveTo(x0, H); g.quadraticCurveTo(x0 + sw * 0.4, H - h0 * 0.5, x0 + sw, H - h0); g.stroke(); if (i % 3 === 0) { g.fillStyle = '#031412'; g.beginPath(); g.ellipse(x0 + sw, H - h0 - 8, 2.5, 9, sw * 0.02, 0, 7); g.fill(); } }
    },
  },
  /* ---------- Neo Tokyo : néons, pluie, reflets ---------- */
  neo: {
    max: 90,
    spawn: (p, first) => Object.assign(p, { x: rand(-30, W + 30), y: first ? rand(0, H) : rand(-40, -5), l: rand(14, 26), v: rand(500, 750), a: rand(0.2, 0.45) }),
    update: (p, dt) => { p.y += p.v * dt; p.x += (p.v * 0.25 + gust * 80) * dt; return p.y < H + 30; },
    draw: p => { g.globalAlpha = p.a; g.strokeStyle = '#b8dcff'; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.l * 0.25, p.y + p.l); g.stroke(); g.globalAlpha = 1; },
    signs: null,
    back(t) {
      if (!this.signs || this.sw !== W) {
        this.sw = W;
        this.signs = [['カラオケ', '#ff3da8', 22, H * 0.16], ['ラーメン', '#25e0ff', W - 26, H * 0.24], ['バー', '#ffe84a', 30, H * 0.58], ['ホテル', '#a55bff', W - 30, H * 0.62], ['居酒屋', '#ff7a3d', W * 0.5, H * 0.07]].map(s => [...s, t + rand(3, 12)]);
      }
      // lampadaires : halo et cône de lumière sur la chaussée
      [[W * 0.2, H - 60], [W * 0.78, H - 60]].forEach(([lx, ly], i) => {
        const top = ly - H * 0.3;
        g.save(); g.globalCompositeOperation = 'lighter';
        const cone = g.createLinearGradient(lx, top, lx, ly); cone.addColorStop(0, 'rgba(255,225,160,.28)'); cone.addColorStop(1, 'rgba(255,225,160,0)');
        g.fillStyle = cone; g.beginPath(); g.moveTo(lx + (i ? -16 : 16) - 6, top + 6); g.lineTo(lx + (i ? -16 : 16) + 6, top + 6); g.lineTo(lx + (i ? -16 : 16) + 60, ly); g.lineTo(lx + (i ? -16 : 16) - 60, ly); g.fill();
        g.restore();
        g.strokeStyle = '#1a1830'; g.lineWidth = 4; g.beginPath(); g.moveTo(lx, ly + 60); g.lineTo(lx, top); g.quadraticCurveTo(lx, top - 10, lx + (i ? -16 : 16), top - 6); g.stroke();
        glowAt(lx + (i ? -16 : 16), top + 2, 34, 'rgba(255,225,160,.9)', 0.75 + 0.05 * Math.sin(t * 3 + i));
        g.fillStyle = '#fff3d0'; g.beginPath(); g.ellipse(lx + (i ? -16 : 16), top + 2, 7, 3, 0, 0, 7); g.fill();
      });
      // guirlande de lanternes rouges qui se balancent
      const ly0 = H * 0.42;
      g.strokeStyle = 'rgba(40,30,50,.9)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(W * 0.12, ly0 - 14); g.quadraticCurveTo(W * 0.5, ly0 + 16, W * 0.88, ly0 - 14); g.stroke();
      for (let i = 0; i < 5; i++) {
        const f = (i + 1) / 6, lx = W * (0.12 + 0.76 * f), ly = ly0 - 14 + 4 * f * (1 - f) * 30, sw = Math.sin(t * 1.3 + i) * 0.08;
        g.save(); g.translate(lx, ly); g.rotate(sw);
        glowAt(0, 14, 26, 'rgba(255,90,60,.7)', 0.55);
        g.fillStyle = '#e8322a'; g.beginPath(); g.ellipse(0, 14, 8, 11, 0, 0, 7); g.fill();
        g.fillStyle = '#1a1018'; g.fillRect(-5, 2, 10, 2.5); g.fillRect(-5, 25, 10, 2.5);
        g.strokeStyle = 'rgba(255,200,150,.45)'; g.lineWidth = 0.8; for (let k = -1; k <= 1; k++) { g.beginPath(); g.ellipse(0, 14 + k * 4.5, 8 - Math.abs(k) * 1.5, 1, 0, 0, 7); g.stroke(); }
        g.restore();
      }
      // reflets colorés sur le sol mouillé
      for (let i = 0; i < 26; i++) { const col = ['#ff3da8', '#25e0ff', '#a55bff', '#ffe84a'][i % 4]; g.globalAlpha = 0.12 + 0.1 * Math.sin(t * 2 + i); g.fillStyle = col; const x = (i * 47) % W; g.fillRect(x, H - 140 + Math.sin(t * 3 + i) * 3, 3 + (i % 3) * 2, 60 + (i * 13) % 70); }
      g.globalAlpha = 1;
      g.font = 'bold 18px "Hiragino Sans", "Noto Sans JP", sans-serif'; g.textAlign = 'center';
      for (const sg of this.signs) {
        const [txt, col, x, y] = sg;
        // grésillement rare : une enseigne vacille un court instant de temps en temps
        if (t > sg[4] + 0.35) sg[4] = t + rand(5, 14);
        const fl = t > sg[4] && Math.sin((t - sg[4]) * 40) > 0 ? 0.3 : 1;
        glowAt(x, y + txt.length * 11, 80, col, 0.3 * fl);
        g.save(); g.globalAlpha = fl; g.shadowColor = col; g.shadowBlur = 14; g.strokeStyle = col; g.lineWidth = 2;
        g.strokeRect(x - 15, y, 30, txt.length * 22 + 12);
        g.fillStyle = col; [...txt].forEach((ch, i) => g.fillText(ch, x, y + 26 + i * 22));
        g.restore();
      }
      g.textAlign = 'start';
    },
  },
  /* ---------- Tsukimi : grande lune et lapin, susuki ---------- */
  tsukimi: {
    max: 14,
    spawn: (p, first) => Object.assign(p, { x: first ? rand(0, W) : rand(-20, -5), y: rand(H * 0.4, H * 0.9), vx: rand(10, 22), r: rand(2, 3.5), ph: rand(0, 6.3), a: rand(0.4, 0.8) }),
    update: (p, dt, t) => { p.x += (p.vx + gust * 80) * dt; p.y += Math.sin(t + p.ph) * 6 * dt; return p.x < W + 20; },
    draw: p => { g.globalAlpha = p.a; g.strokeStyle = 'rgba(230,230,240,.9)'; g.lineWidth = 0.8; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + Math.cos(a) * p.r * 2, p.y + Math.sin(a) * p.r * 2); g.stroke(); } g.globalAlpha = 1; },
    back: t => {
      blit(cached('stars' + W + 'x' + H, x => { for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.6})`; x.fillRect(Math.random() * W, Math.random() * H * 0.6, 1.4, 1.4); } }));
      // la lune monte très lentement (un tour toutes les 3 minutes)
      const k = (t % 180) / 180, mx = W * 0.64, my = H * (0.5 - 0.12 * Math.sin(k * Math.PI)), R = Math.min(W * 0.3, 120);
      glowAt(mx, my, R * 2.6, 'rgba(255,236,180,.55)', 0.75);
      g.fillStyle = '#f7e7b8'; g.beginPath(); g.arc(mx, my, R, 0, 7); g.fill();
      g.fillStyle = 'rgba(200,170,110,.3)'; [[-0.33, -0.22, 0.22], [0.26, 0.2, 0.28], [-0.1, 0.45, 0.13]].forEach(([a, b, r]) => { g.beginPath(); g.arc(mx + a * R, my + b * R, r * R, 0, 7); g.fill(); });
      // herbes susuki argentées qui ondulent
      for (let i = 0; i < 26; i++) {
        const x0 = (i * 41.3) % (W + 30) - 10, h0 = H * 0.2 + (i * 37) % (H * 0.15), sw = Math.sin(t * 0.9 + i * 0.7) * 10 + gust * 24;
        g.strokeStyle = '#0a1024'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, H); g.quadraticCurveTo(x0 + sw * 0.3, H - h0 * 0.6, x0 + sw, H - h0); g.stroke();
        g.strokeStyle = 'rgba(225,225,235,.55)'; g.lineWidth = 1; g.beginPath(); for (let k = 0; k < 6; k++) { const yy = H - h0 + k * 5; g.moveTo(x0 + sw, yy); g.lineTo(x0 + sw + 11, yy - 7 + Math.sin(t * 2 + i) * 2); } g.stroke();
      }
    },
  },
  /* ---------- Tanabata : Voie lactée, bambou et vœux ---------- */
  tanabata: {
    max: 20,
    spawn: (p, first) => Object.assign(p, { x: rand(0, W), y: rand(0, H), r: rand(0.8, 1.8), t: first ? rand(0, 4) : 0, life: rand(2, 5), c: pick(['#ffffff', '#ffe9f6', '#dfe6ff', '#fff3c4']) }),
    update: (p, dt) => { p.t += dt; p.y -= 4 * dt; return p.t < p.life; },
    draw: p => { const k = Math.sin(p.t / p.life * Math.PI); g.globalAlpha = k; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.globalAlpha = 1; },
    back: t => {
      const mw = cached('milky' + W + 'x' + H, x => { x.save(); x.translate(W / 2, H * 0.45); x.rotate(-0.6); const gr = x.createLinearGradient(0, -90, 0, 90); gr.addColorStop(0, 'rgba(170,150,255,0)'); gr.addColorStop(0.5, 'rgba(190,170,255,.22)'); gr.addColorStop(1, 'rgba(170,150,255,0)'); x.fillStyle = gr; x.fillRect(-H, -90, H * 2, 180); for (let i = 0; i < 700; i++) { const px = (Math.random() - 0.5) * H * 1.6, py = (Math.random() + Math.random() + Math.random() - 1.5) * 50; x.fillStyle = ['#fff', '#ffe9f6', '#dfe6ff'][i % 3]; x.globalAlpha = 0.25 + Math.random() * 0.75; x.fillRect(px, py, 1 + Math.random(), 1 + Math.random()); } x.restore(); });
      g.globalAlpha = 0.85 + 0.15 * Math.sin(t * 0.8); blit(mw); g.globalAlpha = 1;
      // Orihime (Véga) et Hikoboshi (Altaïr) qui pulsent l'un vers l'autre
      const pulse = 0.7 + 0.3 * Math.sin(t * 1.6);
      [[W * 0.22, H * 0.2, 'rgba(255,170,220,1)'], [W * 0.8, H * 0.62, 'rgba(160,190,255,1)']].forEach(([x, y, c], i) => { glowAt(x, y, 34 * (i ? 2 - pulse : pulse), c, 0.9); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); });
      // étoiles filantes fréquentes (en plus des visiteurs)
      if (!clouds.length || clouds[0].next === undefined) clouds = [{ next: t + rand(1, 3), stars: [] }];
      const sky = clouds[0];
      if (t > sky.next) { sky.stars.push({ x: rand(W * 0.2, W * 1.1), y: rand(-10, H * 0.45), t0: t, d: rand(0.7, 1.3), len: rand(60, 120) }); sky.next = t + rand(1.2, 3.5); }
      sky.stars = sky.stars.filter(st => t - st.t0 < st.d);
      for (const st of sky.stars) {
        const k = (t - st.t0) / st.d, x = st.x - k * W * 0.5, y = st.y + k * H * 0.22, a = Math.sin(k * Math.PI);
        const gr = g.createLinearGradient(x, y, x + st.len, y - st.len * 0.42); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.strokeStyle = gr; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + st.len, y - st.len * 0.42); g.stroke();
        glowAt(x, y, 6, 'rgba(255,255,255,1)', a);
      }
      // bambou avec ses tanzaku qui flottent
      const sway = Math.sin(t * 0.7) * 0.05 + gust * 0.08;
      g.save(); g.translate(0, H - 40); g.rotate(sway);
      g.strokeStyle = '#2f6b3a'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(W * 0.22, -H * 0.3, W * 0.12, -H * 0.55); g.stroke();
      const cols = ['#ff8ac0', '#ffe08a', '#8ad8ff', '#b0ff9a', '#ffffff', '#c7a0ff', '#ff9a6a'];
      for (let i = 0; i < 9; i++) {
        const f = 0.2 + i * 0.085, bx = W * 0.22 * 2 * f * (1 - f) + W * 0.12 * f * f, by = -H * 0.3 * 2 * f * (1 - f) - H * 0.55 * f * f;
        g.fillStyle = 'rgba(63,138,74,.95)'; g.save(); g.translate(bx, by); g.rotate(-0.4 + (i % 2) * 0.9 + Math.sin(t + i) * 0.08); g.beginPath(); g.ellipse(18, 0, 18, 4, 0, 0, 7); g.fill(); g.restore();
        const swing = Math.sin(t * 1.8 + i * 1.3) * 0.25;
        g.save(); g.translate(bx + 4, by + 4); g.rotate(swing); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 8); g.stroke(); g.fillStyle = cols[i % cols.length]; g.fillRect(-5, 8, 10, 32); g.restore();
      }
      g.restore();
    },
  },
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
        [[-50, 8, 30], [-14, -10, 40], [28, 0, 34], [62, 10, 22], [-80, 16, 18]].forEach(([a, b, r]) => { const gr = g.createLinearGradient(0, b - r, 0, b + r); gr.addColorStop(0, 'rgba(90,70,150,.95)'); gr.addColorStop(0.6, 'rgba(200,110,150,.95)'); gr.addColorStop(1, 'rgba(255,180,130,.95)'); g.fillStyle = gr; g.beginPath(); g.arc(a, b, r, 0, 7); g.fill(); });
        g.restore();
      }
      // silhouette de la ville, poteaux et fils, talus et rails (dessinés une fois)
      blit(cached('yuL' + W + 'x' + H, x => {
        x.fillStyle = '#3a2648';
        let px = -10; while (px < W) { const w = 26 + Math.random() * 40, h = 14 + Math.random() * 34; x.fillRect(px, y0 - h - 12, w, h + 12); if (Math.random() < 0.5) { x.beginPath(); x.moveTo(px - 4, y0 - h - 12); x.lineTo(px + w / 2, y0 - h - 26); x.lineTo(px + w + 4, y0 - h - 12); x.fill(); } px += w + Math.random() * 6; }
        x.fillStyle = 'rgba(255,200,120,.55)'; for (let i = 0; i < 14; i++) x.fillRect(Math.random() * W, y0 - 14 - Math.random() * 30, 3, 3);
        // poteaux électriques et fils qui pendent
        const poles = [W * 0.1, W * 0.62]; x.strokeStyle = '#1a1226'; x.lineWidth = 4;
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
      g.save(); g.translate(cx + 6, y0 + 10); g.rotate(-Math.PI / 2 * (1 - s.arm));
      g.fillStyle = '#16101e'; g.fillRect(0, -3, W * 0.55, 6); g.fillStyle = '#f2c230'; for (let i = 0; i < W * 0.55; i += 16) g.fillRect(i, -3, 8, 6);
      g.restore();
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
Object.assign(SCENES, SCENES2);

/* ================= Paliers 110 à 150 goshuins : Yozakura, Unkai, Ryujin ================= */
const lerp = (a, b, k) => a + (b - a) * k;
function petalShape(s) {
  g.beginPath(); g.moveTo(0, -s);
  g.bezierCurveTo(s * 0.9, -s * 0.6, s * 0.7, s * 0.7, 0, s);
  g.bezierCurveTo(-s * 0.7, s * 0.7, -s * 0.9, -s * 0.6, 0, -s);
  g.fill();
}
// zuiun : nuage porte-bonheur cerclé d'or (sprite dessiné une fois)
function zuiun(x, s, gold) {
  const bumps = [[-60, 0, 26], [-30, -14, 30], [6, -20, 34], [42, -8, 28], [68, 4, 20]];
  x.save(); x.translate(100 * s, 60 * s); x.scale(s, s);
  x.beginPath(); bumps.forEach(([bx, by, r]) => { x.moveTo(bx + r, by); x.arc(bx, by, r, 0, Math.PI * 2); }); x.rect(-80, 0, 168, 22);
  const gr = x.createLinearGradient(0, -50, 0, 22); gr.addColorStop(0, '#2b3f6b'); gr.addColorStop(1, '#152443');
  x.fillStyle = gr; x.fill();
  x.strokeStyle = gold; x.lineWidth = 2;
  bumps.forEach(([bx, by, r]) => {
    x.beginPath(); x.arc(bx, by, r, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
    x.beginPath(); for (let t = 0; t < 9; t += 0.25) { const rr = r * 0.55 * (1 - t / 10); x.lineTo(bx + Math.cos(t + 3.4) * rr, by + Math.sin(t + 3.4) * rr * 0.9 - 2); } x.stroke();
  });
  x.beginPath(); x.moveTo(-82, 22); x.lineTo(90, 22); x.stroke();
  x.restore();
}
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

// Dragon d'or : corps en ruban continu couvert d'écailles, ventre annelé, crinière de flammes, tête sculptée.
// pts[0] = tête, puis le corps jusqu'à la queue (un point tous les 6 px)
function drawDragon(pts, t) {
  const N = pts.length;
  if (N < 8) return;
  // repère local : a = direction vers la tête, (nx, ny) = côté du dos
  const F = pts.map((p, i) => {
    const [x0, y0] = pts[Math.max(0, i - 1)], [x1, y1] = pts[Math.min(N - 1, i + 1)];
    const a = Math.atan2(y0 - y1, x0 - x1), k = i / (N - 1);
    const w = (5 + 16 * Math.pow(1 - k, 0.7)) * (i < 7 ? 0.7 + 0.3 * i / 7 : 1);
    return { x: p[0], y: p[1] + Math.sin(t * 2.4 - i * 0.28) * 1.6, a, nx: Math.sin(a), ny: -Math.cos(a), w };
  });
  const side = (f, s, out = 0) => [f.x + f.nx * (f.w + out) * s, f.y + f.ny * (f.w + out) * s];
  const flame = (bx, by, tx, ty, wd, c0, c1, a = 1) => {
    const mx = (bx + tx) / 2, my = (by + ty) / 2, dx = tx - bx, dy = ty - by, l = Math.hypot(dx, dy) || 1, px = -dy / l, py = dx / l;
    const gr = g.createLinearGradient(bx, by, tx, ty); gr.addColorStop(0, c0); gr.addColorStop(1, c1);
    g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.moveTo(bx - px * wd, by - py * wd);
    g.quadraticCurveTo(mx + px * wd * 1.6, my + py * wd * 1.6, tx, ty);
    g.quadraticCurveTo(mx + px * wd * 0.2, my + py * wd * 0.2, bx + px * wd, by + py * wd); g.fill(); g.globalAlpha = 1;
  };

  // aura dorée
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < N; i += 6) glowAt(F[i].x, F[i].y, F[i].w * 3.2, 'rgba(255,190,80,.16)', 0.8);
  g.restore();
  // ombre portée
  g.save(); g.fillStyle = 'rgba(0,0,0,.28)'; g.filter = 'blur(6px)'; g.beginPath();
  F.forEach((f, i) => { const [x, y] = side(f, 1); i ? g.lineTo(x + 6, y + 12) : g.moveTo(x + 6, y + 12); });
  for (let i = N - 1; i >= 0; i--) { const [x, y] = side(F[i], -1); g.lineTo(x + 6, y + 12); }
  g.fill(); g.restore();

  // crinière dorsale : flammes rouges qui ondulent, derrière le corps
  for (let i = 5; i < N - 8; i += 2) {
    const f = F[i], wv = Math.sin(t * 3.2 - i * 0.4), len = (11 + 7 * (1 - i / N)) * (1 + 0.2 * wv);
    const [bx, by] = side(f, 1, -2), tx = bx + f.nx * len - Math.cos(f.a) * (12 + 4 * wv), ty = by + f.ny * len - Math.sin(f.a) * (12 + 4 * wv);
    flame(bx, by, tx, ty, 4.5, '#c0281c', 'rgba(255,140,50,.85)');
  }
  // pattes (côté opposé, plus sombres) puis corps
  const leg = (i, s, dark) => {
    const f = F[i]; if (!f) return;
    const st = Math.sin(t * 2.2 + i * 0.5 + (s > 0 ? 0 : 2)), ca = Math.cos(f.a), sa = Math.sin(f.a);
    const [hx, hy] = side(f, -s * 0.2);
    const kx = hx - f.nx * s * (f.w + 14) - ca * (8 - st * 5), ky = hy - f.ny * s * (f.w + 14) - sa * (8 - st * 5);
    const wx = kx + ca * (14 + st * 4) - f.nx * s * 6, wy = ky + sa * (14 + st * 4) - f.ny * s * 6;
    g.lineCap = 'round'; g.lineJoin = 'round';
    // cuisse épaisse et bombée, avant-bras plus fin
    const bx = (hx + kx) / 2 - ca * 5, by = (hy + ky) / 2 - sa * 5;
    for (const [col, w1, w2] of [['#4a2a04', 13, 8], [dark ? '#a8721c' : '#dca236', 10, 6], [dark ? '#c99838' : '#f3cc6a', 4, 2.4]]) {
      g.strokeStyle = col; g.lineWidth = w1; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(bx, by, kx, ky); g.stroke();
      g.lineWidth = w2; g.beginPath(); g.moveTo(kx, ky); g.quadraticCurveTo((kx + wx) / 2 + f.nx * s * 3, (ky + wy) / 2 + f.ny * s * 3, wx, wy); g.stroke();
    }
    flame(kx, ky, kx - ca * 14 - f.nx * s * 4, ky - sa * 14 - f.ny * s * 4, 3, '#c0281c', 'rgba(255,140,50,.8)');
    for (const c of [-0.7, -0.2, 0.3, 0.8]) {   // griffes recourbées
      const a = f.a + c + st * 0.2, ex = wx + Math.cos(a) * 9, ey = wy + Math.sin(a) * 9;
      g.strokeStyle = '#3a2204'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + Math.cos(a) * 7, wy + Math.sin(a) * 7, ex - f.nx * s * 3, ey - f.ny * s * 3); g.stroke();
      g.strokeStyle = '#f6eed6'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(wx, wy); g.quadraticCurveTo(wx + Math.cos(a) * 7, wy + Math.sin(a) * 7, ex - f.nx * s * 3, ey - f.ny * s * 3); g.stroke();
    }
  };
  leg(14, -1, true); leg(40, -1, true);
  // silhouette du corps
  g.beginPath();
  F.forEach((f, i) => { const [x, y] = side(f, 1); i ? g.lineTo(x, y) : g.moveTo(x, y); });
  for (let i = N - 1; i >= 0; i--) { const [x, y] = side(F[i], -1); g.lineTo(x, y); }
  g.closePath(); g.fillStyle = '#8a560e'; g.fill(); g.strokeStyle = '#4a2a04'; g.lineWidth = 2; g.stroke();
  // ventre annelé (côté opposé au dos)
  g.beginPath();
  F.forEach((f, i) => { const [x, y] = side(f, -1, -1); i ? g.lineTo(x, y) : g.moveTo(x, y); });
  for (let i = N - 1; i >= 0; i--) { const f = F[i]; g.lineTo(f.x - f.nx * f.w * 0.5, f.y - f.ny * f.w * 0.5); }
  g.closePath(); g.fillStyle = '#f2dc9e'; g.fill();
  g.strokeStyle = 'rgba(150,100,30,.7)'; g.lineWidth = 1;
  for (let i = 2; i < N - 1; i += 2) { const f = F[i], [x0, y0] = side(f, -1, -1); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(f.x - f.nx * f.w * 0.75 - Math.cos(f.a) * 3, f.y - f.ny * f.w * 0.75 - Math.sin(f.a) * 3, f.x - f.nx * f.w * 0.5, f.y - f.ny * f.w * 0.5); g.stroke(); }
  // écailles en quinconce, de la queue vers la tête pour qu'elles se recouvrent
  for (let i = N - 2; i >= 2; i--) {
    const f = F[i], ca = Math.cos(f.a), sa = Math.sin(f.a), r = f.w * 0.36;
    for (let j = 0; j < 4; j++) {
      const o = -0.42 + j * 0.34 + (i % 2) * 0.17;
      if (o > 0.95) continue;
      const cx = f.x + f.nx * f.w * o, cy = f.y + f.ny * f.w * o;
      const lit = Math.max(0, 0.45 + 0.55 * o);
      g.fillStyle = `rgb(${190 + 65 * lit | 0},${118 + 110 * lit | 0},${24 + 90 * lit | 0})`;
      g.beginPath(); g.moveTo(cx + f.nx * r, cy + f.ny * r);
      g.quadraticCurveTo(cx - ca * r * 2.1, cy - sa * r * 2.1, cx - f.nx * r, cy - f.ny * r); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(90,50,6,.8)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(cx + f.nx * r, cy + f.ny * r);
      g.quadraticCurveTo(cx - ca * r * 2.1, cy - sa * r * 2.1, cx - f.nx * r, cy - f.ny * r); g.stroke();
    }
  }
  // reflet qui court le long du dos
  g.save(); g.globalCompositeOperation = 'lighter';
  const gi = Math.floor((t * 22) % (N + 30));
  for (let i = Math.max(0, gi - 8); i < Math.min(N, gi); i++) { const f = F[i], [x, y] = side(f, 1, -f.w * 0.35); glowAt(x, y, f.w * 1.1, 'rgba(255,250,220,.5)', 1 - (gi - i) / 8); }
  g.strokeStyle = 'rgba(255,244,200,.55)'; g.lineWidth = 1.6; g.beginPath();
  F.forEach((f, i) => { const [x, y] = side(f, 1, -f.w * 0.3); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
  g.restore();
  // pattes du côté visible
  leg(12, 1, false); leg(38, 1, false);
  // queue : grande nageoire de flammes
  { const f = F[N - 1], ca = Math.cos(f.a), sa = Math.sin(f.a);
    for (const [o, l] of [[-0.9, 26], [-0.35, 36], [0.2, 32], [0.75, 22]]) { const wv = Math.sin(t * 3.5 + o * 3) * 0.25, a = f.a + Math.PI + o + wv; flame(f.x, f.y, f.x + Math.cos(a) * l, f.y + Math.sin(a) * l, 5, '#c0281c', 'rgba(255,170,60,.75)'); }
    g.fillStyle = '#e4ad3c'; g.beginPath(); g.arc(f.x, f.y, f.w * 0.9, 0, 7); g.fill(); void ca; void sa; }

  // ---------- tête ----------
  const h = F[0], ha = Math.atan2(pts[0][1] - pts[3][1], pts[0][0] - pts[3][0]);
  g.save(); g.translate(h.x, h.y); g.rotate(ha); g.scale(1.25, 1.25);
  const jaw = 0.12 + 0.1 * Math.sin(t * 0.9);
  // crinière derrière la tête
  for (let k = 0; k < 9; k++) { const wv = Math.sin(t * 3 + k), a = Math.PI + (k - 4) * 0.22; flame(-6, -2 + (k - 4) * 2, -6 + Math.cos(a) * (30 + k % 3 * 8) + wv * 3, -2 + Math.sin(a) * (30 + k % 3 * 8) - 10 + wv * 4, 4.5, '#a81e14', 'rgba(255,120,40,.85)'); }
  // bois (cornes de cerf)
  g.lineCap = 'round';
  for (const [dy, s] of [[-1, 1], [-0.6, 0.8]]) {
    g.strokeStyle = s === 1 ? '#efe0b6' : '#c9b48a'; g.lineWidth = 4 * s;
    g.beginPath(); g.moveTo(0, -12 * dy * -1 * -1); g.moveTo(2, -12); g.bezierCurveTo(-8, -26 * s, -22, -30 * s, -40 * s, -26 * s + dy * 4); g.stroke();
    g.lineWidth = 2.6 * s; g.beginPath(); g.moveTo(-14 * s, -24 * s); g.quadraticCurveTo(-14 * s, -34 * s, -8 * s, -40 * s); g.moveTo(-28 * s, -28 * s); g.quadraticCurveTo(-30 * s, -38 * s, -24 * s, -44 * s); g.stroke();
  }
  // mâchoire inférieure (s'ouvre doucement), langue, crocs
  g.save(); g.rotate(jaw);
  g.fillStyle = '#7a1410'; g.beginPath(); g.moveTo(4, 2); g.lineTo(40, 4); g.lineTo(36, 9); g.lineTo(6, 10); g.fill();
  const jg = g.createLinearGradient(0, 4, 0, 16); jg.addColorStop(0, '#f0c35a'); jg.addColorStop(1, '#9a6514');
  g.fillStyle = jg; g.beginPath(); g.moveTo(-4, 6); g.quadraticCurveTo(14, 18, 40, 8); g.lineTo(42, 11); g.quadraticCurveTo(20, 22, -6, 14); g.closePath(); g.fill();
  g.strokeStyle = '#4a2a04'; g.lineWidth = 1; g.stroke();
  g.fillStyle = '#fffaf0'; for (const x of [12, 20, 28, 35]) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 2, 3); g.lineTo(x + 4, 8); g.fill(); }
  for (let k = 0; k < 5; k++) flame(4 + k * 6, 16, -2 + k * 5, 30 + (k % 2) * 6 + Math.sin(t * 3 + k) * 2, 2.5, '#efe0b6', 'rgba(239,224,182,.2)');   // barbiche
  g.restore();
  // crâne et museau
  const hg = g.createLinearGradient(0, -18, 0, 8); hg.addColorStop(0, '#fff2c0'); hg.addColorStop(0.45, '#eab84a'); hg.addColorStop(1, '#94600f');
  g.fillStyle = hg; g.beginPath();
  g.moveTo(-14, 8); g.quadraticCurveTo(-18, -8, -6, -14); g.quadraticCurveTo(4, -20, 14, -14);
  g.quadraticCurveTo(26, -12, 36, -9); g.quadraticCurveTo(46, -10, 49, -3); g.quadraticCurveTo(50, 3, 44, 4);
  g.lineTo(6, 4); g.quadraticCurveTo(-4, 10, -14, 8); g.closePath(); g.fill();
  g.strokeStyle = '#4a2a04'; g.lineWidth = 1.2; g.stroke();
  // crocs du haut
  g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(40, 3); g.lineTo(42, 11); g.lineTo(44, 3); g.fill(); g.beginPath(); g.moveTo(14, 4); g.lineTo(16, 10); g.lineTo(18, 4); g.fill();
  // arête et écailles du museau
  g.strokeStyle = 'rgba(120,70,8,.6)'; g.lineWidth = 0.9;
  for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(22 + k * 6, -8, 3, 0.3, Math.PI - 0.3); g.stroke(); }
  g.strokeStyle = 'rgba(255,250,220,.8)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-4, -14); g.quadraticCurveTo(20, -15, 44, -7); g.stroke();
  // naseau
  g.fillStyle = '#3a1e04'; g.beginPath(); g.ellipse(44, -5, 2.6, 1.6, -0.4, 0, 7); g.fill();
  // sourcil en flammes et œil
  flame(2, -12, -16, -24 + Math.sin(t * 4) * 2, 4, '#c0281c', 'rgba(255,140,50,.9)');
  flame(8, -13, -6, -28 + Math.sin(t * 4 + 1) * 2, 3.5, '#d8361e', 'rgba(255,170,60,.8)');
  glowAt(10, -6, 14, 'rgba(255,80,40,.6)', 0.6 + 0.4 * Math.sin(t * 2));
  g.fillStyle = '#fff6d8'; g.beginPath(); g.moveTo(3, -6); g.quadraticCurveTo(10, -12, 17, -6); g.quadraticCurveTo(10, -2, 3, -6); g.fill();
  g.fillStyle = '#d0201a'; g.beginPath(); g.arc(10.5, -6.5, 3, 0, 7); g.fill();
  g.fillStyle = '#1a0804'; g.beginPath(); g.ellipse(10.5, -6.5, 0.9, 2.6, 0, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(11.6, -7.8, 0.8, 0, 7); g.fill();
  // longues moustaches
  g.lineCap = 'round';
  for (const [y0, s] of [[-4, -1], [1, 1]]) {
    const wv = Math.sin(t * 2 + s) * 14, gr = g.createLinearGradient(46, y0, 120, y0 + s * 40); gr.addColorStop(0, 'rgba(255,236,170,1)'); gr.addColorStop(1, 'rgba(255,236,170,0)');
    g.strokeStyle = gr; g.lineWidth = 1.8; g.beginPath(); g.moveTo(45, y0);
    g.bezierCurveTo(70, y0 + s * 6 + wv, 80, y0 + s * 40 - wv, 120, y0 + s * 36 + wv * 0.6); g.stroke();
  }
  g.restore();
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
  /* ---------- Yozakura : cerisiers la nuit, lanternes qui se balancent, reflets dans l'eau ---------- */
  yozakura: {
    max: 26,
    spawn: (p, first) => Object.assign(p, {
      x: rand(-20, W + 20), y: first ? rand(-20, H) : rand(-40, -10), s: rand(3.5, 6.5), vy: rand(18, 36), vx: rand(-6, 14),
      rot: rand(0, 6.3), vr: rand(-1.5, 1.5), flip: rand(0, 6.3), vf: rand(1.5, 3.5), sw: rand(0.6, 1.4), ph: rand(0, 6.3),
      c: pick(['#ffb3d1', '#ffc8dc', '#ff9ec4', '#ffe0ec']), a: rand(0.55, 0.95),
    }),
    update: (p, dt, t) => {
      p.y += p.vy * dt; p.x += (p.vx + Math.sin(t * p.sw + p.ph) * 16 + gust * 110) * dt;
      p.rot += p.vr * dt; p.flip += p.vf * dt;
      return p.y < H + 20 && p.x < W + 40 && p.x > -60;
    },
    draw: p => { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(Math.cos(p.flip), 1); g.globalAlpha = p.a; g.fillStyle = p.c; petalShape(p.s); g.restore(); },
    // un toucher fait tomber une poignée de pétales
    tap(x, y) { for (let i = 0; i < 14; i++) parts.push(Object.assign(this.spawn({}, true), { x: x + rand(-20, 20), y: y + rand(-20, 10), vx: rand(-40, 40), vy: rand(10, 40) })); },
    back(t) {
      const wy = H - 150;
      blit(cached('yzS' + W + 'x' + H, x => {
        const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#07061c'); gr.addColorStop(0.6, '#1a0f38'); gr.addColorStop(1, '#0b0a20');
        x.fillStyle = gr; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 110; i++) { x.fillStyle = `rgba(255,240,250,${0.2 + Math.random() * 0.6})`; x.fillRect(Math.random() * W, Math.random() * wy * 0.7, 1.2, 1.2); }
        const w2 = x.createLinearGradient(0, wy, 0, H); w2.addColorStop(0, '#140b30'); w2.addColorStop(1, '#05040f');
        x.fillStyle = w2; x.fillRect(0, wy, W, H - wy);
      }));
      // lune voilée qui respire doucement
      const mx = W * 0.8, my = H * 0.12;
      glowAt(mx, my, 90, 'rgba(255,225,240,.35)', 0.8 + 0.2 * Math.sin(t * 0.5));
      g.fillStyle = '#fff3e8'; g.beginPath(); g.arc(mx, my, 20, 0, 7); g.fill();
      // deux branches fleuries qui ondulent dans le vent
      const br = cached('yzB' + W + 'x' + H, x => {
        const tips = [];
        const seg = (x0, y0, a, len, w, d) => {
          const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
          x.strokeStyle = '#1c0e1c'; x.lineWidth = w;
          x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2 + (Math.random() - 0.5) * 16, (y0 + y1) / 2 + (Math.random() - 0.5) * 16, x1, y1); x.stroke();
          if (d < 3) tips.push([x1, y1]);
          if (d > 0) { seg(x1, y1, a + 0.3 + Math.random() * 0.35, len * 0.72, w * 0.62, d - 1); seg(x1, y1, a - 0.3 - Math.random() * 0.35, len * 0.72, w * 0.62, d - 1); }
        };
        seg(-20, H * 0.16, 0.1, 74, 15, 4); seg(W + 20, H * 0.3, Math.PI + 0.12, 64, 13, 4);
        tips.forEach(([bx, by]) => { for (let k = 0; k < 5; k++) {
          const px = bx + (Math.random() - 0.5) * 40, py = by + (Math.random() - 0.5) * 28, r = 4 + Math.random() * 4;
          const gl = x.createRadialGradient(px, py, 0, px, py, r * 3); gl.addColorStop(0, 'rgba(255,150,200,.28)'); gl.addColorStop(1, 'rgba(255,150,200,0)');
          x.fillStyle = gl; x.fillRect(px - r * 3, py - r * 3, r * 6, r * 6);
          blossom(x, px, py, r, pick(['#ffc8dc', '#ffb3d1', '#ffe0ec', '#ff9ec4']));
        } });
      });
      const sway = Math.sin(t * 0.6) * 0.012 + gust * 0.03;
      g.save(); g.translate(W / 2, -H); g.rotate(sway * 0.3); g.translate(-W / 2, H); blit(br); g.restore();
      // guirlande de lanternes
      const cat = x => wy - 85 - 55 * Math.cos((x - W / 2) / (W * 0.66) * Math.PI / 1.4);
      g.strokeStyle = 'rgba(40,20,30,.9)'; g.lineWidth = 1.2; g.beginPath();
      for (let x = -10; x <= W + 10; x += 6) x === -10 ? g.moveTo(x, cat(x)) : g.lineTo(x, cat(x));
      g.stroke();
      const n = Math.max(5, Math.round(W / 58));
      for (let i = 0; i < n; i++) {
        const lx = (i + 0.5) * W / n, ly = cat(lx), sw = Math.sin(t * 1.3 + i * 0.9) * 0.09 + gust * 0.35;
        const fl = 0.85 + 0.15 * Math.sin(t * 7 + i * 3) * Math.sin(t * 3.1 + i);
        const cx = lx + Math.sin(sw) * 18, cy = ly + Math.cos(sw) * 18;
        // reflet tremblant dans l'eau
        const ry = 2 * wy - cy;
        for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(255,170,80,${(0.3 - k * 0.04) * fl})`; g.fillRect(cx - 10 + Math.sin(t * 2.2 + k + i) * 4, ry - 18 + k * 7, 20 - k * 2, 2); }
        glowAt(cx, cy, 44, 'rgba(255,170,80,.5)', fl);
        g.save(); g.translate(lx, ly); g.rotate(-sw);
        g.strokeStyle = '#1a0a0a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 4); g.stroke();
        const gr = g.createRadialGradient(-4, 14, 0, 0, 18, 18); gr.addColorStop(0, '#fff2c8'); gr.addColorStop(0.5, '#ffb24a'); gr.addColorStop(1, '#d8451f');
        g.globalAlpha = fl; g.fillStyle = gr; g.beginPath(); g.ellipse(0, 18, 11, 14, 0, 0, 7); g.fill(); g.globalAlpha = 1;
        g.strokeStyle = 'rgba(140,40,10,.45)'; g.lineWidth = 0.8; for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(0, 18, 11 * Math.cos(k * 0.35), 14, 0, 0, 7); g.stroke(); }
        g.fillStyle = '#1a0a0a'; g.fillRect(-6, 3, 12, 3); g.fillRect(-6, 30, 12, 3);
        g.restore();
      }
      // ondes sur l'eau
      g.strokeStyle = 'rgba(255,170,210,.12)'; g.lineWidth = 1;
      for (let i = 0; i < 14; i++) { const y = wy + 8 + i * 10, o = Math.sin(t * 0.8 + i) * 30; g.beginPath(); g.moveTo((i * 67 + o) % W, y); g.lineTo((i * 67 + o) % W + 40 + (i % 3) * 20, y); g.stroke(); }
    },
  },

  /* ---------- Unkai : mer de nuages à l'aube, le soleil se lève derrière un sommet ---------- */
  unkai: {
    max: 7,
    // nappes de brume qui glissent au-dessus des nuages
    spawn: (p, first) => Object.assign(p, { x: first ? rand(-W * 0.5, W) : -W * 0.6, y: rand(H * 0.62, H - 60), w: rand(W * 0.4, W * 0.8), h: rand(10, 22), v: rand(6, 14), a: rand(0.15, 0.3) }),
    update: (p, dt) => { p.x += (p.v + gust * 60) * dt; return p.x < W + 20; },
    draw: p => { const gr = g.createRadialGradient(p.x + p.w / 2, p.y, 0, p.x + p.w / 2, p.y, p.w / 2); gr.addColorStop(0, `rgba(255,236,230,${p.a})`); gr.addColorStop(1, 'rgba(255,236,230,0)'); g.fillStyle = gr; g.save(); g.translate(p.x + p.w / 2, p.y); g.scale(1, p.h / (p.w / 2)); g.beginPath(); g.arc(0, 0, p.w / 2, 0, 7); g.restore(); g.fill(); },
    back(t) {
      const hz = H * 0.6;
      blit(cached('ukS' + W + 'x' + H, x => {
        const gr = x.createLinearGradient(0, 0, 0, hz + 60); [[0, '#120d34'], [0.35, '#4b2a6e'], [0.62, '#c9577a'], [0.82, '#ff9b6e'], [1, '#ffd79a']].forEach(([o, c]) => gr.addColorStop(o, c));
        x.fillStyle = gr; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.7 * (1 - i / 90)})`; x.fillRect(Math.random() * W, Math.random() * hz * 0.4, 1.2, 1.2); }
      }));
      // le soleil se lève lentement puis redescend (cycle de 5 minutes), ses rayons tournent doucement
      const k = (t % 300) / 300, sx = W * 0.64, sy = hz - 14 - 40 * Math.sin(k * Math.PI);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 20; i++) { const a = Math.PI + (i + 0.5) / 20 * Math.PI + Math.sin(t * 0.05) * 0.06; g.globalAlpha = 0.045 + 0.02 * Math.sin(t * 0.7 + i * 1.7); g.fillStyle = '#ffd296'; g.beginPath(); g.moveTo(sx, sy); g.arc(sx, sy, H, a - 0.035, a + 0.035); g.fill(); }
      g.restore(); g.globalAlpha = 1;
      glowAt(sx, sy, W * 0.6, 'rgba(255,200,130,.6)', 0.9);
      g.fillStyle = '#fff4d6'; g.beginPath(); g.arc(sx, sy, Math.min(36, W * 0.09), 0, 7); g.fill();
      // sommets et torii (fixes)
      blit(cached('ukM' + W + 'x' + H, x => {
        const m = (pts, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); pts.forEach(([a, b]) => x.lineTo(a * W, hz + b)); x.lineTo(W, H); x.fill(); };
        m([[0, 20], [0.15, -50], [0.26, -30], [0.46, -90], [0.64, -20], [0.85, -50], [1, -10]], 'rgba(90,50,110,.55)');
        m([[0, 0], [0.1, -50], [0.24, -128], [0.3, -118], [0.41, -50], [0.6, 0], [1, 30]], '#2a1c4a');
        const sea = x.createLinearGradient(0, hz + 20, 0, H); sea.addColorStop(0, 'rgba(200,150,190,0)'); sea.addColorStop(0.15, '#c99ac0'); sea.addColorStop(1, '#f1d6e2');
        x.fillStyle = sea; x.fillRect(0, hz + 20, W, H);
        const px = W * 0.24, py = hz - 128;
        x.fillStyle = 'rgba(255,230,235,.85)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 14, py + 22); x.lineTo(px - 4, py + 17); x.lineTo(px + 4, py + 26); x.lineTo(px + 14, py + 16); x.lineTo(W * 0.3, hz - 118); x.fill();
        x.fillStyle = '#e2412d'; x.save(); x.translate(px + 2, py - 12);
        x.fillRect(-9, -2, 2.4, 14); x.fillRect(6.6, -2, 2.4, 14); x.fillRect(-12, -3, 24, 2.6); x.fillRect(-9, 2, 18, 1.8);
        x.restore();
      }));
      glowAt(W * 0.24 + 2, hz - 136, 26, 'rgba(255,120,80,.45)', 0.7 + 0.3 * Math.sin(t * 1.3));
      // mer de nuages : six rangées qui défilent à des vitesses différentes (parallaxe) et se soulèvent doucement
      for (let r = 0; r < 6; r++) {
        const row = cached('ukR' + r + 'x' + W + 'x' + H, x => {
          const y = hz + 10 + r * 26 + r * r * 4, s = 0.7 + r * 0.34, a = 0.5 + r * 0.08;
          for (let px = 0; px < W; px += (34 + Math.random() * 40) * s) {
            const cx = px, rr = 26 * s * (0.6 + Math.random() * 0.7);
            const cy = y + (Math.random() - 0.5) * 10 * s;
            for (const ox of [-W, 0, W]) {
              const gr = x.createRadialGradient(cx + ox - rr * 0.2, cy - rr * 0.7, 0, cx + ox, cy, rr * 1.6);
              gr.addColorStop(0, `rgba(255,238,228,${a})`); gr.addColorStop(0.5, `rgba(250,192,202,${a * 0.9})`); gr.addColorStop(1, `rgba(150,110,170,${a * 0.6})`);
              x.fillStyle = gr; x.beginPath(); x.ellipse(cx + ox, cy, rr * 1.5, rr * 0.75, 0, 0, 7); x.fill();
            }
          }
        });
        const off = ((t * (3 + r * 3.5) + gust * 40) % W + W) % W, bob = Math.sin(t * 0.4 + r) * 2;
        g.drawImage(row, off - W, bob, W, H); g.drawImage(row, off, bob, W, H);
      }
    },
  },

  /* ---------- Ryujin : dragon d'or qui nage dans les nuages et suit le doigt ---------- */
  ryujin: {
    max: 22,
    // paillettes d'or qui montent
    spawn: (p, first) => Object.assign(p, { x: rand(0, W), y: first ? rand(0, H) : H + 10, r: rand(0.6, 1.8), v: rand(8, 22), ph: rand(0, 6.3), a: rand(0.4, 0.9) }),
    update: (p, dt, t) => { p.y -= p.v * dt; p.x += (Math.sin(t + p.ph) * 8 + gust * 60) * dt; return p.y > -10; },
    draw: p => { glowAt(p.x, p.y, p.r * 5, 'rgba(255,210,110,.45)', p.a); g.fillStyle = '#ffe9a8'; g.globalAlpha = p.a; g.fillRect(p.x, p.y, p.r, p.r); g.globalAlpha = 1; },
    st: null,
    tap(x, y, t) { if (this.st) { this.st.tgt = [x, y]; this.st.tgtT = t + 5; } },
    // la tête avance et tourne vers son but ; le corps suit exactement le chemin de la tête
    step(s, dt, t) {
      const [tx, ty] = t < s.tgtT ? s.tgt : [W * (0.5 + 0.36 * Math.sin(t * 0.21)), H * (0.6 + 0.2 * Math.sin(t * 0.33 + 1))];
      let da = Math.atan2(ty - s.y, tx - s.x) - s.a;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      s.a += Math.max(-0.85 * dt, Math.min(0.85 * dt, da)) + Math.sin(t * 1.7) * 0.25 * dt;
      const v = 52 + (t < s.tgtT ? 30 : 0) + gust * 60;
      s.x += Math.cos(s.a) * v * dt; s.y += Math.sin(s.a) * v * dt;
      const last = s.hist[s.hist.length - 1];
      if (Math.hypot(s.x - last[0], s.y - last[1]) > 2) { s.hist.push([s.x, s.y]); if (s.hist.length > 600) s.hist.shift(); }
    },
    back(t) {
      const dt = Math.min(0.05, t - (this.lt ?? t)); this.lt = t;
      if (!this.st) {
        this.st = { x: W * 0.2, y: H * 0.8, a: -0.5, hist: [[W * 0.2, H * 0.8]], tgt: null, tgtT: -1e9 };
        for (let i = 0; i < 300; i++) this.step(this.st, 1 / 30, t - 10 + i / 30);
      }
      const s = this.st; this.step(s, dt, t);
      blit(cached('rjS' + W + 'x' + H, x => {
        const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#04061a'); gr.addColorStop(0.45, '#0c1838'); gr.addColorStop(1, '#132a46');
        x.fillStyle = gr; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 140; i++) { x.fillStyle = `rgba(255,240,200,${Math.random() * 0.6})`; x.fillRect(Math.random() * W, Math.random() * H, 1, 1); }
      }));
      glowAt(W * 0.7, H * 0.55, W * 0.8, 'rgba(255,200,90,.16)', 0.8 + 0.2 * Math.sin(t * 0.4));
      const cl = sprite('rjC' + dpr, 200, 90, x => zuiun(x, 1, 'rgba(240,198,100,.85)'));
      const cloudAt = (i, sp, y, sc) => { const span = W + 260, xx = ((i * 157 + t * sp) % span + span) % span - 220; g.drawImage(cl, xx, y, 200 * sc, 90 * sc); };
      cloudAt(0, 6, H * 0.14, 0.8); cloudAt(1, 4, H * 0.3, 0.6); cloudAt(2, 9, H * 0.48, 0.9);
      // corps : points pris tous les 6 px en remontant le chemin de la tête
      const pts = [[s.x, s.y]]; let acc = 0;
      for (let i = s.hist.length - 1; i > 0 && pts.length < 80; i--) {
        const [ax, ay] = s.hist[i], [bx, by] = s.hist[i - 1]; acc += Math.hypot(ax - bx, ay - by);
        if (acc >= 7) { acc = 0; pts.push([bx, by]); }
      }
      drawDragon(pts, t);
      const [px, py] = pts[Math.min(3, pts.length - 1)];
      // perle sacrée qui flotte devant lui
      const pa = Math.atan2(s.y - py, s.x - px), qx = s.x + Math.cos(pa) * 70 + Math.sin(t * 1.3) * 8, qy = s.y + Math.sin(pa) * 70 + Math.cos(t * 1.1) * 8;
      glowAt(qx, qy, 70 + 10 * Math.sin(t * 2), 'rgba(255,240,190,.75)', 0.9);
      for (let k = 0; k < 6; k++) { const a = t * 1.5 + k * 1.047, l = 22 + 4 * Math.sin(t * 5 + k); g.save(); g.translate(qx, qy); g.rotate(a); const fg = g.createLinearGradient(12, 0, l, 0); fg.addColorStop(0, 'rgba(255,200,120,.8)'); fg.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = fg; g.beginPath(); g.moveTo(12, -4); g.quadraticCurveTo(l * 0.8, -6, l, 0); g.quadraticCurveTo(l * 0.8, 4, 12, 4); g.fill(); g.restore(); }
      const pg = g.createRadialGradient(qx - 5, qy - 5, 0, qx, qy, 15); pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.6, '#fff1c4'); pg.addColorStop(1, '#e8b84a');
      g.fillStyle = pg; g.beginPath(); g.arc(qx, qy, 13, 0, 7); g.fill();
      // nuages devant
      cloudAt(3, 12, H * 0.7, 1.1); cloudAt(4, 7, H * 0.86, 1.2);
    },
  },
};
Object.assign(SCENES, SCENES3);

/* ---------- Visiteurs des nouvelles ambiances ---------- */
const V2 = {
  // renard messager d'Inari qui trotte en bas
  fox: v => {
    const y = H - 70 + Math.abs(Math.sin(v.t * 9)) * -4, leg = Math.sin(v.t * 9) * 5;
    g.save(); g.translate(v.x, y);
    g.fillStyle = '#f4efe6'; g.strokeStyle = '#c9bfae'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-18, -4); g.quadraticCurveTo(-38, -20, -42, -6); g.quadraticCurveTo(-30, -2, -18, 2); g.fill(); g.stroke();
    g.beginPath(); g.ellipse(0, 0, 18, 8, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(14, -4); g.lineTo(26, -14); g.lineTo(34, -8); g.lineTo(24, -2); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(24, -13); g.lineTo(25, -22); g.lineTo(29, -12); g.fill();
    g.fillStyle = '#e5481f'; g.beginPath(); g.moveTo(14, 0); g.lineTo(22, -2); g.lineTo(18, 6); g.fill();
    g.strokeStyle = '#d9d0c0'; g.lineWidth = 3; g.beginPath(); g.moveTo(-10, 6); g.lineTo(-10 + leg, 18); g.moveTo(10, 6); g.lineTo(10 - leg, 18); g.stroke();
    g.restore();
  },
  // papier omikuji qui s'envole en tournoyant
  omikuji: v => { g.save(); g.translate(v.x, v.y + Math.sin(v.t * 2) * 30); g.rotate(v.t * 2.5); g.scale(Math.cos(v.t * 4), 1); g.fillStyle = '#fffdf6'; g.fillRect(-6, -16, 12, 32); g.fillStyle = '#c3301e'; g.fillRect(-4, -12, 8, 3); g.fillStyle = 'rgba(30,20,10,.5)'; for (let i = 0; i < 4; i++) g.fillRect(-3, -6 + i * 5, 6, 1.4); g.restore(); },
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
  // goutte d'encre qui tombe et s'étale
  inkdrop: v => {
    if (!v.px) { v.px = rand(W * 0.2, W * 0.8); v.py = rand(H * 0.3, H * 0.75); }
    const k = v.t;
    g.fillStyle = 'rgba(27,25,22,.75)';
    if (k < 0.6) { g.beginPath(); g.ellipse(v.px, v.py * k / 0.6, 3, 5, 0, 0, 7); g.fill(); }
    else { const r = Math.min(26, (k - 0.6) * 60), a = Math.max(0, 1 - (k - 2.5) / 2); g.globalAlpha = 0.5 * a; g.beginPath(); g.arc(v.px, v.py, r, 0, 7); g.fill(); for (let i = 0; i < 6; i++) { const an = i * 1.05 + v.px; g.beginPath(); g.arc(v.px + Math.cos(an) * r * 1.3, v.py + Math.sin(an) * r * 1.3, r * 0.12, 0, 7); g.fill(); } g.globalAlpha = 1; }
    if (k > 4.6) v.x = 1e6;
  },
  // escargot qui avance (lentement) en bas
  snail: v => { const y = H - 64, s = Math.sin(v.t * 2) * 1.5; g.save(); g.translate(v.x, y); g.fillStyle = '#c9b49a'; g.beginPath(); g.moveTo(-16, 6); g.lineTo(18 + s, 6); g.quadraticCurveTo(24 + s, 4, 22 + s, -2); g.lineTo(-10, 2); g.fill(); g.strokeStyle = '#c9b49a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(18 + s, -1); g.lineTo(22 + s, -12); g.moveTo(16 + s, -1); g.lineTo(16 + s, -11); g.stroke(); g.fillStyle = '#9b7a5a'; g.beginPath(); g.arc(-2, -4, 11, 0, 7); g.fill(); g.strokeStyle = '#6b4a2a'; g.lineWidth = 1.5; g.beginPath(); g.arc(-2, -4, 7, 0, 5); g.stroke(); g.beginPath(); g.arc(-2, -4, 3.5, 0, 5); g.stroke(); g.restore(); },
  // grenouille qui saute de feuille en feuille
  frog: v => { const hop = Math.max(0, Math.sin(v.t * 3)), y = H - (v.gk || 120) - hop * 40; g.save(); g.translate(v.x, y); g.fillStyle = v.col || '#5aa84a'; g.beginPath(); g.ellipse(0, 0, 11, 8, 0, 0, 7); g.fill(); g.beginPath(); g.arc(-5, -7, 3.6, 0, 7); g.arc(5, -7, 3.6, 0, 7); g.fill(); g.fillStyle = v.eye || '#fff'; g.beginPath(); g.arc(-5, -7, 1.8, 0, 7); g.arc(5, -7, 1.8, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(-5, -7, 0.9, 0, 7); g.arc(5, -7, 0.9, 0, 7); g.fill(); g.strokeStyle = v.col || '#5aa84a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-8, 4); g.lineTo(-14 - hop * 6, 8 + hop * 6); g.moveTo(8, 4); g.lineTo(14 + hop * 6, 8 + hop * 6); g.stroke(); g.restore(); v.speed = hop > 0.05 ? 1.6 : 0.05; },
  // nuée : toutes les lucioles s'allument ensemble
  swarm: v => { if (v.done) return; v.done = true; for (let i = 0; i < 26; i++) { const p = scene.spawn({}, false); p.x = rand(W * 0.2, W * 0.8); p.y = rand(H * 0.35, H * 0.75); p.t = 0; p.ph = 0; p.per = 3.2; parts.push(p); } v.x = 1e6; },
  // train de nuit qui file en traînée lumineuse
  train: v => { const y = H * 0.44; g.save(); g.translate(v.x, y); const gr = g.createLinearGradient(-260, 0, 20, 0); gr.addColorStop(0, 'rgba(37,224,255,0)'); gr.addColorStop(1, 'rgba(37,224,255,.55)'); g.fillStyle = gr; g.fillRect(-260, -6, 280, 12); g.fillStyle = 'rgba(255,240,200,.9)'; for (let i = 0; i < 12; i++) g.fillRect(-200 + i * 17, -3, 9, 4); glowAt(20, 0, 20, 'rgba(255,255,220,1)', 0.9); g.restore(); },
  // chat qui marche sur un mur
  cat: v => { const y = H * 0.5, st = Math.sin(v.t * 6) * 3; g.save(); g.translate(v.x, y); g.fillStyle = '#05050c'; g.fillRect(-W, 14, W * 3, 3); g.beginPath(); g.ellipse(0, 0, 16, 7, 0, 0, 7); g.fill(); g.beginPath(); g.arc(16, -6, 6, 0, 7); g.fill(); g.beginPath(); g.moveTo(12, -10); g.lineTo(13, -17); g.lineTo(17, -11); g.moveTo(17, -11); g.lineTo(21, -16); g.lineTo(21, -8); g.fill(); g.strokeStyle = '#05050c'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-14, -2); g.quadraticCurveTo(-26, -20, -18, -26); g.stroke(); g.lineWidth = 2.6; g.beginPath(); g.moveTo(-9, 4); g.lineTo(-9 + st, 14); g.moveTo(9, 4); g.lineTo(9 - st, 14); g.stroke(); g.fillStyle = '#ffe84a'; g.beginPath(); g.arc(18, -7, 1.2, 0, 7); g.fill(); g.restore(); },
  // éclair de néon : tout flashe un instant
  flash: v => { if (v.t > 0.5) { v.x = 1e6; return; } g.globalAlpha = 0.18 * (1 - v.t / 0.5); g.fillStyle = '#ff3da8'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; },
  // chauves-souris
  bats: v => { for (let i = 0; i < 4; i++) { const x = v.x - i * 26, y = v.y + Math.sin(v.t * 4 + i * 2) * 14 + (i % 2) * 18, f = Math.sin(v.t * 18 + i); g.save(); g.translate(x, y); g.fillStyle = '#05081a'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-7, -8 * f, -15, -3 * f); g.quadraticCurveTo(-8, 0, 0, 3); g.quadraticCurveTo(8, 0, 15, -3 * f); g.quadraticCurveTo(7, -8 * f, 0, 0); g.fill(); g.restore(); } },
  // un nuage passe devant la lune
  veil: v => { const R = Math.min(W * 0.3, 120); g.save(); g.globalAlpha = 0.75; g.fillStyle = '#1a2650'; const x = v.x, y = H * 0.44; [[-50, 6, 26], [-14, -6, 34], [26, 2, 28], [56, 8, 18]].forEach(([a, b, r]) => { g.beginPath(); g.arc(x + a, y + b, r, 0, 7); g.fill(); }); g.fillRect(x - 70, y + 8, 140, 22); g.restore(); },
  // étoile filante
  shooting: v => { const k = v.t / 1.1; if (k > 1) { v.x = 1e6; return; } if (!v.sx) { v.sx = rand(W * 0.3, W); v.sy = rand(20, H * 0.3); } const x = v.sx - k * W * 0.6, y = v.sy + k * H * 0.25; const gr = g.createLinearGradient(x, y, x + 90, y - 38); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 90, y - 38); g.stroke(); glowAt(x, y, 8, 'rgba(255,255,255,1)'); },
  // pies qui forment un pont entre les deux étoiles
  // corbeaux qui rentrent au nid
  crows: v => { for (let i = 0; i < 3; i++) bird(v.x - i * 34, v.y + (i % 2) * 16 + Math.sin(v.t * 2 + i) * 4, 1.5, v.t * 7 + i, '#1a1226', { beak: '#1a1226' }); },
  // avion très haut qui trace une ligne dorée
  plane: v => { const y = v.y; const gr = g.createLinearGradient(v.x - 260, y, v.x, y); gr.addColorStop(0, 'rgba(255,220,160,0)'); gr.addColorStop(1, 'rgba(255,230,180,.8)'); g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(v.x - 260, y + 8); g.lineTo(v.x, y); g.stroke(); g.fillStyle = '#fff4d8'; g.beginPath(); g.ellipse(v.x, y, 4, 1.4, -0.03, 0, 7); g.fill(); glowAt(v.x, y, 6, 'rgba(255,240,210,1)', 0.8); },
  // pétale qui tombe sur l'eau et fait des ronds
  petal: v => { if (!v.px) { v.px = rand(W * 0.15, W * 0.85); v.py = rand(H * 0.2, H * 0.7); } const k = v.t; if (k < 2) { const y = v.py - (2 - k) * 60, x = v.px + Math.sin(k * 3) * 14; g.save(); g.translate(x, y); g.rotate(k * 2); g.fillStyle = '#ffc0d4'; g.beginPath(); g.ellipse(0, 0, 5, 3, 0, 0, 7); g.fill(); g.restore(); } else { const kk = (k - 2) / 3; g.save(); g.translate(v.px, v.py); g.rotate(4); g.fillStyle = '#ffc0d4'; g.beginPath(); g.ellipse(0, 0, 5, 3, 0, 0, 7); g.fill(); g.restore(); g.strokeStyle = `rgba(255,255,255,${0.6 * (1 - kk)})`; g.lineWidth = 1.2; for (let i = 0; i < 3; i++) { const r = Math.max(0, kk * 50 - i * 12); if (r) { g.beginPath(); g.ellipse(v.px, v.py, r, r * 0.8, 0, 0, 7); g.stroke(); } } if (kk > 1) v.x = 1e6; } },
  magpies: v => { for (let i = 0; i < 8; i++) { const f = i / 7, x = v.x - i * 20, y = v.y - Math.sin(f * Math.PI) * 30; bird(x, y, 0.9, v.t * 8 + i * 0.5, '#0b0a1e', { wing: '#dfe6ff', beak: '#0b0a1e' }); } },
};
Object.assign(VISITORS, V2);
const SPEED2 = { crows: 70, plane: 60, petal: 0, fox: 70, omikuji: 50, turtle: 26, fishes: 55, crab: 30, shinkansen: 300, boat: 16, inkcrane: 40, inkdrop: 0, snail: 9, frog: 30, swarm: 0, train: 420, cat: 34, flash: 0, bats: 90, veil: 22, shooting: 0, magpies: 60 };
const Y2 = { crows: [0.15, 0.4], plane: [0.06, 0.18], fishes: [0.4, 0.75], turtle: [0.4, 0.75], inkcrane: [0.15, 0.4], bats: [0.12, 0.35], magpies: [0.3, 0.45] };
const NOFLIP = new Set(['petal', 'drop', 'whirl', 'moon', 'inkdrop', 'swarm', 'flash', 'shooting', 'veil', 'dragonfly']);

const SCENE_VISITORS = {
  sakura: [['butterfly', { col: '#fff7d6' }], ['bird', { col: '#6b5a4a' }], ['butterfly', { col: '#ffd6e4' }], ['swallow', {}], ['drop', {}], ['whirl', {}]],
  natsu: [['dragonfly', {}], ['butterfly', { col: '#ffe066' }], ['bird', { col: '#3b4a3a' }], ['swallow', {}], ['swallow', {}], ['whirl', {}]],
  aki: [['dragonfly', { body: '#d8401f', head: '#a8301a' }], ['dragonfly', { body: '#e85a24', head: '#b8301a' }], ['moon', {}], ['drop', {}], ['whirl', {}], ['drop', {}]],
  fuyu: [['crane', {}], ['bird', { col: '#4b5a6b' }], ['drop', {}], ['crane', {}], ['bird', { col: '#4b5a6b' }]],
  okinawa: [['turtle', {}], ['fishes', {}], ['crab', {}], ['turtle', {}], ['fishes', {}]],
  fujisan: [['shinkansen', {}], ['crane', {}], ['boat', {}], ['bird', { col: '#3b4a5a' }], ['shinkansen', {}]],
  sumie: [['inkcrane', {}], ['inkdrop', {}], ['inkcrane', {}], ['whirl', {}], ['inkdrop', {}]],
  ajisai: [['snail', {}], ['butterfly', { col: '#c8d0ff' }], ['snail', {}]],
  hotaru: [['swarm', {}], ['frog', { col: '#0a1a14', eye: '#c8ff9a', gk: 40 }], ['swarm', {}], ['shooting', {}]],
  neo: [['train', {}], ['cat', {}], ['flash', {}], ['train', {}], ['cat', {}]],
  tsukimi: [['bats', {}], ['shooting', {}], ['bats', {}]],
  tanabata: [['shooting', {}], ['magpies', {}], ['shooting', {}], ['shooting', {}]],
  yuyake: [['crows', {}], ['plane', {}], ['crows', {}]],
  yozakura: [['shooting', {}], ['petal', {}]],
  unkai: [['shooting', {}]],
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
    const far = kind === 'shinkansen' || kind === 'train' ? 40 : 0;
    visitor = { kind, ...opts, dir, x: dir > 0 ? -60 - far : W + 60 + (kind === 'shinkansen' || kind === 'train' ? 260 : 0), y: rand(H * yr[0], H * yr[1]), t: 0, speed: 1,
      v: { butterfly: 38, dragonfly: 120, bird: 90, geese: 55, crane: 42, swallow: 210, drop: 0, whirl: 0, moon: 0, ...SPEED2 }[kind] };
  }
  const v = visitor;
  if (v.kind === 'moon') return;   // déjà dessinée derrière la branche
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
  if (visitor?.kind === 'moon') { visitor.t += dt; VISITORS.moon(visitor); if (visitor.x > 1e5) { visitor = null; nextVisit = now + rand(8, 16) * 1000; } }
  if (decor) {
    // la branche oscille légèrement dans le vent
    g.save();
    g.translate(W, 0); g.rotate(Math.sin(t * 0.55) * 0.016 + Math.sin(t * 1.37 + 1) * 0.006);
    g.globalAlpha = 0.92;
    g.drawImage(decor.c, -decor.w, 0, decor.w, decor.h);
    g.restore();
  }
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
