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
const SCENE_VISITORS = {
  sakura: [['butterfly', { col: '#fff7d6' }], ['bird', { col: '#6b5a4a' }], ['butterfly', { col: '#ffd6e4' }], ['swallow', {}], ['drop', {}], ['whirl', {}]],
  natsu: [['dragonfly', {}], ['butterfly', { col: '#ffe066' }], ['bird', { col: '#3b4a3a' }], ['swallow', {}], ['swallow', {}], ['whirl', {}]],
  aki: [['dragonfly', { body: '#d8401f', head: '#a8301a' }], ['dragonfly', { body: '#e85a24', head: '#b8301a' }], ['moon', {}], ['drop', {}], ['whirl', {}], ['drop', {}]],
  fuyu: [['crane', {}], ['bird', { col: '#4b5a6b' }], ['drop', {}], ['crane', {}], ['bird', { col: '#4b5a6b' }]],
};
function visit(dt, now) {
  if (!visitor) {
    if (!nextVisit) nextVisit = now + rand(3, 6) * 1000;
    if (now < nextVisit) return;
    const [kind, opts] = pick(SCENE_VISITORS[scene.name] || []);
    if (!kind) return;
    const dir = Math.random() < 0.5 ? 1 : -1;
    visitor = { kind, ...opts, dir, x: dir > 0 ? -60 : W + 60, y: rand(H * 0.12, H * (kind === 'geese' || kind === 'crane' ? 0.35 : 0.7)), t: 0, speed: 1,
      v: { butterfly: 38, dragonfly: 120, bird: 90, geese: 55, crane: 42, swallow: 210, drop: 0, whirl: 0, moon: 0 }[kind] };
  }
  const v = visitor;
  if (v.kind === 'moon') return;   // déjà dessinée derrière la branche
  v.t += dt;
  v.x += v.dir * v.v * v.speed * dt;
  g.save(); g.globalAlpha = 0.9;
  if (v.dir < 0 && !['dragonfly', 'drop', 'whirl', 'moon'].includes(v.kind)) { g.translate(W, 0); g.scale(-1, 1); const x = v.x; v.x = W - x; VISITORS[v.kind](v); v.x = x; }
  else VISITORS[v.kind](v);
  g.restore();
  if (v.x < -120 || v.x > W + 120) { visitor = null; nextVisit = now + rand(8, 16) * 1000; }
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
