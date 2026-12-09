/* 2.1 : les quatre saisons, dessinées en fond (même toile que les feux du Matsuri).
   sakura : pétales qui tombent en tournoyant + branche de cerisier fleurie
   natsu  : soleil qui rayonne, bulles de ramune qui montent, poissons rouges
   aki    : feuilles d'érable qui tombent en virevoltant + branche d'érable
   fuyu   : neige sur trois profondeurs + branche enneigée et tsubaki rouges
   Faire défiler la page donne un coup de vent. */
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

let cv, g, W = 0, H = 0, dpr = 1, raf = 0, scene = null, parts = [], lastT = 0, gust = 0, decor = null, fish = [];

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
    max: 26,
    spawn: (p, first) => Object.assign(p, { x: rand(0, W), y: first ? rand(H * 0.2, H) : H + rand(5, 30), r: rand(3, 9), vy: rand(16, 34), sw: rand(0.6, 1.4), ph: rand(0, 6.3), a: rand(0.35, 0.7) }),
    update: (p, dt, t) => {
      p.y -= (p.vy + gust * 60) * dt; p.x += Math.sin(t * p.sw + p.ph) * 10 * dt;
      return p.y > -20;
    },
    draw: p => {
      g.globalAlpha = p.a;
      g.strokeStyle = 'rgba(30,150,200,.7)'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.25, 0, 7); g.fill();
    },
    back: t => {
      // Soleil en haut à droite, rayons qui tournent lentement
      const cx = W - 34, cy = 40, R = 26;
      g.save(); g.translate(cx, cy); g.rotate(t * 0.15);
      g.globalAlpha = 0.55; g.strokeStyle = '#ffc21a'; g.lineWidth = 3; g.lineCap = 'round';
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, l = i % 2 ? 14 : 22; g.beginPath(); g.moveTo(Math.cos(a) * (R + 6), Math.sin(a) * (R + 6)); g.lineTo(Math.cos(a) * (R + 6 + l), Math.sin(a) * (R + 6 + l)); g.stroke(); }
      g.restore();
      const gr = g.createRadialGradient(cx, cy, 2, cx, cy, R * 3);
      gr.addColorStop(0, 'rgba(255,214,70,.55)'); gr.addColorStop(1, 'rgba(255,214,70,0)');
      g.globalAlpha = 1; g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R * 3, 0, 7); g.fill();
      g.fillStyle = '#ffd33a'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      // poissons rouges qui traversent doucement
      if (fish.length < 2 && Math.random() < 0.004) fish.push({ x: -40, y: rand(H * 0.35, H * 0.8), v: rand(18, 30), ph: rand(0, 6), s: rand(0.8, 1.2), dir: 1 });
      fish = fish.filter(f => f.x < W + 60);
      fish.forEach(f => {
        f.x += f.v * (1 / 60) * f.dir;
        const yy = f.y + Math.sin(t * 1.5 + f.ph) * 8, tail = Math.sin(t * 8 + f.ph) * 0.4;
        g.save(); g.translate(f.x, yy); g.scale(f.s, f.s); g.globalAlpha = 0.85;
        g.fillStyle = '#f0503a';
        g.beginPath(); g.ellipse(0, 0, 14, 7, 0, 0, 7); g.fill();
        g.save(); g.translate(-12, 0); g.rotate(tail);
        g.fillStyle = 'rgba(240,80,58,.75)'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-14, -12, -16, -4); g.quadraticCurveTo(-10, 0, -16, 6); g.quadraticCurveTo(-12, 10, 0, 0); g.fill();
        g.restore();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(7, -2, 2, 0, 7); g.fill();
        g.fillStyle = '#111'; g.beginPath(); g.arc(7.6, -2, 1, 0, 7); g.fill();
        g.restore();
      });
    },
  },
};

function frame(now) {
  raf = 0;
  if (!scene) return;
  const dt = Math.min(0.05, (now - (lastT || now)) / 1000); lastT = now;
  const t = now / 1000;
  gust *= Math.pow(0.15, dt);
  g.clearRect(0, 0, W, H);
  g.globalAlpha = 1;
  scene.back?.(t);
  if (decor) {
    // la branche oscille légèrement dans le vent
    g.save();
    g.translate(W, 0); g.rotate(Math.sin(t * 0.8) * 0.018 + gust * 0.04);
    g.globalAlpha = 0.92;
    g.drawImage(decor.c, -decor.w, 0, decor.w, decor.h);
    g.restore();
  }
  const want = scene.max + Math.round(gust * scene.max * 0.6);
  while (parts.length < want) parts.push(scene.spawn({}, false));
  parts = parts.filter(p => scene.update(p, dt, t) || (parts.length > scene.max ? false : (scene.spawn(p, false), true)));
  for (const p of parts) scene.draw(p);
  g.globalAlpha = 1;
  if (!document.hidden) raf = requestAnimationFrame(frame);
}

let lastScroll = 0;
function onScroll() {
  const n = performance.now();
  if (n - lastScroll < 120) return;
  lastScroll = n;
  gust = Math.min(1, gust + 0.25);
}
function wake() { if (scene && !document.hidden && !raf) { lastT = 0; raf = requestAnimationFrame(frame); } }

export function setSeason(name) {
  cv = cv || document.getElementById('fx');
  if (!cv) return;
  const next = SCENES[name] || null;
  if (next === scene) return;
  scene = next;
  parts = []; fish = []; gust = 0;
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
export const SEASONS = Object.keys(SCENES);
