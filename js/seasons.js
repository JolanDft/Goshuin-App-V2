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

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  caches.clear();
  decor = scene?.decor ? makeDecor(scene.decor) : null;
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
        g.fillStyle = '#ffffff';
        g.shadowColor = 'rgba(70,110,170,.8)'; g.shadowBlur = 4;
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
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

const SCENES2 = {
  /* ---------- Fushimi Inari : allée de torii, lumière filtrée, feuilles ---------- */
  inari: {
    max: 14,
    spawn: (p, first) => Object.assign(p, { x: rand(0, W), y: first ? rand(-20, H) : rand(-40, -10), s: rand(8, 13), vy: rand(26, 50), vx: rand(-8, 10), rot: rand(0, 6.3), vr: rand(-2, 2), flip: rand(0, 6.3), vf: rand(1, 2.4), ph: rand(0, 6.3), c: pick(['#7fae55', '#9cc265', '#c9b84a', '#e0a73a', '#6f9f4a']) }),
    update: (p, dt, t) => { p.y += p.vy * dt; p.x += (p.vx + Math.sin(t + p.ph) * 22 + gust * 120) * dt; p.rot += p.vr * dt; p.flip += p.vf * dt; return p.y < H + 20; },
    draw: p => { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(Math.cos(p.flip), 1); g.globalAlpha = 0.85; inkLeaf(g, -p.s / 2, 0, p.s, 0, p.c); g.restore(); },
    back: t => {
      // rayons de soleil qui passent entre les feuilles
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {
        const x0 = W * (0.15 + i * 0.25) + Math.sin(t * 0.2 + i) * 30, a = 0.07 + 0.04 * Math.sin(t * 0.7 + i * 2);
        const gr = g.createLinearGradient(x0, 0, x0 - 120, H * 0.8); gr.addColorStop(0, `rgba(255,230,170,${a})`); gr.addColorStop(1, 'rgba(255,230,170,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - 18, 0); g.lineTo(x0 + 18, 0); g.lineTo(x0 - 90, H * 0.85); g.lineTo(x0 - 170, H * 0.85); g.fill();
      }
      g.restore();
      // allée de torii (fixe) + taches de lumière qui bougent sur le chemin
      blit(cached('inari' + W + 'x' + H, x => {
        const base0 = H - 40;
        x.fillStyle = 'rgba(214,190,160,.55)'; x.beginPath(); x.moveTo(W / 2 - W * 0.32, H); x.lineTo(W / 2 - 10, H * 0.5); x.lineTo(W / 2 + 10, H * 0.5); x.lineTo(W / 2 + W * 0.32, H); x.fill();
        for (let i = 9; i >= 0; i--) { const s = Math.pow(0.8, i), base = base0 - (1 - s) * H * 0.42, sh = 229 - i * 13; toriiShape(x, W / 2, base, W * 0.62 * s, H * 0.42 * s, `rgb(${sh},${72 - i * 5},${31 - i * 2})`); }
        // feuillage en haut
        for (let i = 0; i < 90; i++) inkLeaf(x, Math.random() * W, Math.random() * H * 0.16, 14 + Math.random() * 14, Math.random() * 6.3, `rgba(${80 + Math.random() * 40},${140 + Math.random() * 40},${70 + Math.random() * 20},.55)`);
        // renards de pierre
        const fox = (fx, fy, f) => { x.save(); x.translate(fx, fy); x.scale(f, 1); x.fillStyle = '#d9d2c6'; x.fillRect(-14, 6, 28, 26); x.beginPath(); x.ellipse(0, -2, 10, 13, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(-8, -12); x.lineTo(-5, -26); x.lineTo(-1, -13); x.fill(); x.beginPath(); x.moveTo(8, -12); x.lineTo(5, -26); x.lineTo(1, -13); x.fill(); x.fillStyle = '#e5481f'; x.beginPath(); x.moveTo(-10, 6); x.lineTo(10, 6); x.lineTo(0, 16); x.fill(); x.restore(); };
        fox(W * 0.12, H - 96, 1); fox(W * 0.88, H - 96, -1);
      }));
      g.globalAlpha = 0.18; g.fillStyle = '#fff6d6';
      for (let i = 0; i < 7; i++) { const x0 = W / 2 + Math.sin(t * 0.3 + i * 1.7) * W * 0.22, y0 = H * 0.62 + i * H * 0.045; g.beginPath(); g.ellipse(x0, y0, 16 + i * 3, 4 + i, 0, 0, 7); g.fill(); }
      g.globalAlpha = 1;
    },
  },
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
      // ensō : le cercle se trace au pinceau puis s'efface, en boucle
      const cyc = (t % 14) / 14, cx = W * 0.2, cy = H * 0.78, r = Math.min(70, W * 0.18);
      const draw = Math.min(1, cyc / 0.35), fade = cyc > 0.75 ? 1 - (cyc - 0.75) / 0.25 : 1;
      g.globalAlpha = 0.7 * fade; g.strokeStyle = '#1b1916'; g.lineCap = 'round';
      for (let k = 0; k < 3; k++) { g.lineWidth = 9 - k * 2.5; g.beginPath(); g.arc(cx + k, cy - k, r - k * 2, -1.2, -1.2 + draw * 5.6); g.stroke(); }
      g.globalAlpha = 1;
      // tampon rouge
      g.fillStyle = '#c3301e'; g.fillRect(cx + r + 10, cy + r - 20, 20, 20); g.fillStyle = '#f6f1e6'; g.font = '700 13px serif'; g.fillText('印', cx + r + 13.5, cy + r - 5);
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
        this.signs = [['カラオケ', '#ff3da8', 22, H * 0.16], ['ラーメン', '#25e0ff', W - 26, H * 0.24], ['バー', '#ffe84a', 30, H * 0.58], ['ホテル', '#a55bff', W - 30, H * 0.62], ['居酒屋', '#ff7a3d', W * 0.5, H * 0.07]].map(s => [...s, rand(0, 6.3)]);
      }
      // reflets colorés sur le sol mouillé
      for (let i = 0; i < 26; i++) { const col = ['#ff3da8', '#25e0ff', '#a55bff', '#ffe84a'][i % 4]; g.globalAlpha = 0.12 + 0.1 * Math.sin(t * 2 + i); g.fillStyle = col; const x = (i * 47) % W; g.fillRect(x, H - 140 + Math.sin(t * 3 + i) * 3, 3 + (i % 3) * 2, 60 + (i * 13) % 70); }
      g.globalAlpha = 1;
      g.font = 'bold 18px "Hiragino Sans", "Noto Sans JP", sans-serif'; g.textAlign = 'center';
      for (const [txt, col, x, y, ph] of this.signs) {
        // grésillement : parfois la lumière vacille
        const fl = Math.sin(t * 13 + ph) > 0.93 ? 0.25 : 1;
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
      // le lapin qui pile le mochi (le maillet monte et descend)
      const pound = Math.abs(Math.sin(t * 2.2));
      g.fillStyle = 'rgba(120,100,70,.55)';
      g.beginPath(); g.ellipse(mx - R * 0.08, my + R * 0.32, R * 0.2, R * 0.16, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(mx + R * 0.02, my + R * 0.08, R * 0.07, R * 0.17, -0.3, 0, 7); g.fill();
      g.beginPath(); g.ellipse(mx + R * 0.1, my + R * 0.06, R * 0.06, R * 0.16, 0.2, 0, 7); g.fill();
      g.beginPath(); g.ellipse(mx + R * 0.38, my + R * 0.5, R * 0.14, R * 0.08, 0, 0, 7); g.fill();
      g.save(); g.translate(mx + R * 0.12, my + R * 0.3); g.rotate(-0.4 - pound * 0.9); g.fillRect(0, -2, R * 0.32, 3); g.fillRect(R * 0.28, -7, R * 0.1, 13); g.restore();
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
};
Object.assign(SCENES, SCENES2);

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
  magpies: v => { for (let i = 0; i < 8; i++) { const f = i / 7, x = v.x - i * 20, y = v.y - Math.sin(f * Math.PI) * 30; bird(x, y, 0.9, v.t * 8 + i * 0.5, '#0b0a1e', { wing: '#dfe6ff', beak: '#0b0a1e' }); } },
};
Object.assign(VISITORS, V2);
const SPEED2 = { fox: 70, omikuji: 50, turtle: 26, fishes: 55, crab: 30, shinkansen: 300, boat: 16, inkcrane: 40, inkdrop: 0, snail: 9, frog: 30, swarm: 0, train: 420, cat: 34, flash: 0, bats: 90, veil: 22, shooting: 0, magpies: 60 };
const Y2 = { fishes: [0.4, 0.75], turtle: [0.4, 0.75], inkcrane: [0.15, 0.4], bats: [0.12, 0.35], magpies: [0.3, 0.45] };
const NOFLIP = new Set(['drop', 'whirl', 'moon', 'inkdrop', 'swarm', 'flash', 'shooting', 'veil', 'dragonfly']);

const SCENE_VISITORS = {
  sakura: [['butterfly', { col: '#fff7d6' }], ['bird', { col: '#6b5a4a' }], ['butterfly', { col: '#ffd6e4' }], ['swallow', {}], ['drop', {}], ['whirl', {}]],
  natsu: [['dragonfly', {}], ['butterfly', { col: '#ffe066' }], ['bird', { col: '#3b4a3a' }], ['swallow', {}], ['swallow', {}], ['whirl', {}]],
  aki: [['dragonfly', { body: '#d8401f', head: '#a8301a' }], ['dragonfly', { body: '#e85a24', head: '#b8301a' }], ['moon', {}], ['drop', {}], ['whirl', {}], ['drop', {}]],
  fuyu: [['crane', {}], ['bird', { col: '#4b5a6b' }], ['drop', {}], ['crane', {}], ['bird', { col: '#4b5a6b' }]],
  inari: [['fox', {}], ['omikuji', {}], ['fox', {}], ['whirl', {}], ['bird', { col: '#6b4a3a' }], ['butterfly', { col: '#fff3c4' }]],
  okinawa: [['turtle', {}], ['fishes', {}], ['crab', {}], ['turtle', {}], ['fishes', {}]],
  fujisan: [['shinkansen', {}], ['crane', {}], ['boat', {}], ['bird', { col: '#3b4a5a' }], ['shinkansen', {}]],
  sumie: [['inkcrane', {}], ['inkdrop', {}], ['inkcrane', {}], ['whirl', {}], ['inkdrop', {}]],
  ajisai: [['snail', {}], ['frog', { gk: 120 }], ['frog', { gk: 150 }], ['snail', {}]],
  hotaru: [['swarm', {}], ['frog', { col: '#0a1a14', eye: '#c8ff9a', gk: 40 }], ['swarm', {}], ['shooting', {}]],
  neo: [['train', {}], ['cat', {}], ['flash', {}], ['train', {}], ['cat', {}]],
  tsukimi: [['bats', {}], ['veil', {}], ['shooting', {}], ['bats', {}]],
  tanabata: [['shooting', {}], ['magpies', {}], ['shooting', {}], ['shooting', {}]],
};
function visit(dt, now) {
  if (!visitor) {
    if (!nextVisit) nextVisit = now + rand(3, 6) * 1000;
    if (now < nextVisit) return;
    const [kind, opts] = pick(SCENE_VISITORS[scene.name] || []);
    if (!kind) return;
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

function frame(now) {
  raf = 0;
  if (!scene) return;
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
  if (!document.hidden) raf = requestAnimationFrame(frame);
}

let lastScroll = 0;
function onScroll() {
  const n = performance.now();
  if (n - lastScroll < 120) return;
  lastScroll = n;
  gustT = Math.min(0.8, gustT + 0.12);
}
function wake() { if (scene && !document.hidden && !raf) { lastT = 0; raf = requestAnimationFrame(frame); } }

export function setSeason(name) {
  cv = cv || document.getElementById('fx');
  if (!cv) return;
  const next = SCENES[name] || null;
  if (next === scene) return;
  scene = next;
  parts = []; clouds = []; gust = 0; gustT = 0; visitor = null; nextVisit = 0;
  if (scene) {
    g = cv.getContext('2d');
    resize();
    for (let i = 0; i < scene.max; i++) parts.push(scene.spawn({}, true));
    addEventListener('resize', resize);
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    document.addEventListener('visibilitychange', wake);
    lastT = 0;
    if (!raf) raf = requestAnimationFrame(frame);
  } else {
    removeEventListener('resize', resize);
    document.removeEventListener('scroll', onScroll, { capture: true });
    document.removeEventListener('visibilitychange', wake);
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
