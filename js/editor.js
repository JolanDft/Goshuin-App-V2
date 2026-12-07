// Éditeur de photo façon « scanner » : 4 coins à placer, redressement de la perspective,
// rotation et effet scan (papier plus blanc, encre plus nette).

const MAX_WORK = 2400;   // taille maximale de l'image pendant l'édition
const MAX_OUT = 2000;    // taille maximale du résultat

async function toCanvas(blob) {
  let src;
  try { src = await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
  catch {
    src = await new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = URL.createObjectURL(blob);
    });
  }
  const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight;
  const k = Math.min(1, MAX_WORK / Math.max(w0, h0));
  const c = document.createElement('canvas');
  c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c;
}

function rotate90(c) {
  const r = document.createElement('canvas');
  r.width = c.height; r.height = c.width;
  const g = r.getContext('2d');
  g.translate(r.width, 0); g.rotate(Math.PI / 2);
  g.drawImage(c, 0, 0);
  return r;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Transformation projective : carré unité -> quadrilatère (p0 haut-gauche, p1 haut-droite, p2 bas-droite, p3 bas-gauche)
function squareToQuad([p0, p1, p2, p3]) {
  const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dx3 = p0.x - p1.x + p2.x - p3.x;
  const dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, dy3 = p0.y - p1.y + p2.y - p3.y;
  let g = 0, h = 0;
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) {
    const den = dx1 * dy2 - dx2 * dy1;
    g = (dx3 * dy2 - dx2 * dy3) / den;
    h = (dx1 * dy3 - dx3 * dy1) / den;
  }
  return {
    a: p1.x - p0.x + g * p1.x, b: p3.x - p0.x + h * p3.x, c: p0.x,
    d: p1.y - p0.y + g * p1.y, e: p3.y - p0.y + h * p3.y, f: p0.y, g, h,
  };
}

function warp(src, q) {
  let W = Math.max(dist(q[0], q[1]), dist(q[3], q[2]));
  let H = Math.max(dist(q[0], q[3]), dist(q[1], q[2]));
  const k = Math.min(1, MAX_OUT / Math.max(W, H));
  W = Math.max(1, Math.round(W * k)); H = Math.max(1, Math.round(H * k));
  const sw = src.width, sh = src.height;
  const sd = src.getContext('2d').getImageData(0, 0, sw, sh).data;
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  const og = out.getContext('2d');
  const od = og.createImageData(W, H);
  const o = od.data;
  const m = squareToQuad(q);
  for (let y = 0; y < H; y++) {
    const t = (y + 0.5) / H;
    for (let x = 0; x < W; x++) {
      const s = (x + 0.5) / W;
      const z = m.g * s + m.h * t + 1;
      let sx = (m.a * s + m.b * t + m.c) / z - 0.5;
      let sy = (m.d * s + m.e * t + m.f) / z - 0.5;
      if (sx < 0) sx = 0; else if (sx > sw - 1.001) sx = sw - 1.001;
      if (sy < 0) sy = 0; else if (sy > sh - 1.001) sy = sh - 1.001;
      const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0;
      const i00 = (y0 * sw + x0) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      const oi = (y * W + x) * 4;
      o[oi] = sd[i00] * w00 + sd[i10] * w10 + sd[i01] * w01 + sd[i11] * w11;
      o[oi + 1] = sd[i00 + 1] * w00 + sd[i10 + 1] * w10 + sd[i01 + 1] * w01 + sd[i11 + 1] * w11;
      o[oi + 2] = sd[i00 + 2] * w00 + sd[i10 + 2] * w10 + sd[i01 + 2] * w01 + sd[i11 + 2] * w11;
      o[oi + 3] = 255;
    }
  }
  og.putImageData(od, 0, 0);
  return out;
}

function copyCanvas(c) {
  const r = document.createElement('canvas');
  r.width = c.width; r.height = c.height;
  r.getContext('2d').drawImage(c, 0, 0);
  return r;
}

// Effet scan : étire les niveaux (même réglage pour les 3 couleurs, pour ne pas fausser les teintes)
function scanEffect(c) {
  const r = copyCanvas(c);
  const g = r.getContext('2d');
  const img = g.getImageData(0, 0, r.width, r.height);
  const d = img.data;
  const hist = new Uint32Array(256);
  const step = Math.max(1, Math.floor(d.length / 4 / 200000)) * 4;
  let n = 0;
  for (let i = 0; i < d.length; i += step) { hist[(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0]++; n++; }
  const pct = p => { let acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * p) return v; } return 255; };
  const lo = pct(0.01), hi = pct(0.97);
  if (hi - lo < 40) return r;
  const lut = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    const x = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
    lut[v] = 255 * Math.pow(x, 1.08);
  }
  for (let i = 0; i < d.length; i += 4) { d[i] = lut[d[i]]; d[i + 1] = lut[d[i + 1]]; d[i + 2] = lut[d[i + 2]]; }
  g.putImageData(img, 0, 0);
  return r;
}

/* ---------- Recadrage automatique ----------
   Cherche le rectangle (goshuin, carnet…) qui se détache du fond :
   couleur du fond prise sur les bords, seuil automatique, plus grande zone,
   enveloppe convexe réduite à 4 coins. Renvoie null si le résultat n'est pas sûr. */
export function detectQuad(src) {
  const S = 256, k = Math.min(1, S / Math.max(src.width, src.height));
  const w = Math.max(8, Math.round(src.width * k)), h = Math.max(8, Math.round(src.height * k));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.filter = 'blur(1px)';
  g.drawImage(src, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, N = w * h;
  // Couleur du fond : médiane de la bordure (3 % de chaque côté)
  const b = Math.max(2, Math.round(Math.min(w, h) * 0.03));
  const ring = [[], [], []];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (x >= b && x < w - b && y >= b && y < h - b) continue;
    const i = (y * w + x) * 4; ring[0].push(d[i]); ring[1].push(d[i + 1]); ring[2].push(d[i + 2]);
  }
  const med = a => { a.sort((p, q) => p - q); return a[a.length >> 1]; };
  const bg = ring.map(med);
  // Distance au fond + seuil d'Otsu
  const dist = new Float32Array(N), hist = new Uint32Array(256);
  for (let j = 0; j < N; j++) {
    const i = j * 4, dr = d[i] - bg[0], dg = d[i + 1] - bg[1], db = d[i + 2] - bg[2];
    const v = Math.min(255, Math.sqrt(dr * dr * .3 + dg * dg * .59 + db * db * .11) * 1.6);
    dist[j] = v; hist[v | 0]++;
  }
  let sum = 0; for (let v = 0; v < 256; v++) sum += v * hist[v];
  let sB = 0, wB = 0, best = 0, th = 40;
  for (let v = 0; v < 256; v++) {
    wB += hist[v]; if (!wB) continue;
    const wF = N - wB; if (!wF) break;
    sB += v * hist[v];
    const mB = sB / wB, mF = (sum - sB) / wF, bt = wB * wF * (mB - mF) ** 2;
    if (bt > best) { best = bt; th = v; }
  }
  th = Math.max(th, 18);
  let m = new Uint8Array(N);
  for (let j = 0; j < N; j++) m[j] = dist[j] > th ? 1 : 0;
  // Ouverture (érosion puis dilatation) : coupe les fils fins qui relient au fond
  const morph = (a, er) => {
    const o = new Uint8Array(N);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const j = y * w + x;
      let all = 1, any = 0;
      for (let dy = -w; dy <= w; dy += w) for (let dx = -1; dx <= 1; dx++) { const v = a[j + dy + dx]; all &= v; any |= v; }
      o[j] = er ? all : any;
    }
    return o;
  };
  m = morph(morph(m, true), false);
  // Plus grande zone connexe
  const lab = new Int32Array(N); let bestL = 0, bestN = 0, L = 0;
  const st = new Int32Array(N);
  for (let j0 = 0; j0 < N; j0++) {
    if (!m[j0] || lab[j0]) continue;
    L++; let sp = 0, n = 0; st[sp++] = j0; lab[j0] = L;
    while (sp) {
      const j = st[--sp]; n++;
      const x = j % w;
      if (x > 0 && m[j - 1] && !lab[j - 1]) { lab[j - 1] = L; st[sp++] = j - 1; }
      if (x < w - 1 && m[j + 1] && !lab[j + 1]) { lab[j + 1] = L; st[sp++] = j + 1; }
      if (j >= w && m[j - w] && !lab[j - w]) { lab[j - w] = L; st[sp++] = j - w; }
      if (j < N - w && m[j + w] && !lab[j + w]) { lab[j + w] = L; st[sp++] = j + w; }
    }
    if (n > bestN) { bestN = n; bestL = L; }
  }
  if (bestN < N * 0.08) return null;
  // Enveloppe convexe (points de bord de chaque ligne)
  const pts = [];
  for (let y = 0; y < h; y++) {
    let a = -1, z = -1;
    for (let x = 0; x < w; x++) if (lab[y * w + x] === bestL) { if (a < 0) a = x; z = x; }
    if (a >= 0) { pts.push({ x: a, y }); if (z !== a) pts.push({ x: z + 1, y }); }
  }
  for (let x = 0; x < w; x++) {
    let a = -1, z = -1;
    for (let y = 0; y < h; y++) if (lab[y * w + x] === bestL) { if (a < 0) a = y; z = y; }
    if (a >= 0) { pts.push({ x, y: a }); if (z !== a) pts.push({ x, y: z + 1 }); }
  }
  const edgePts = pts.slice();
  pts.sort((p, q) => p.x - q.x || p.y - q.y);
  const cr = (o, p, q) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x);
  const lo = [], hi = [];
  for (const p of pts) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p); }
  let hull = lo.slice(0, -1).concat(hi.slice(0, -1));
  if (hull.length < 4) return null;
  // Réduit l'enveloppe à 4 coins en retirant à chaque fois le sommet qui coûte le moins de surface
  while (hull.length > 4) {
    let bi = 0, bc = Infinity;
    for (let i = 0; i < hull.length; i++) {
      const a = hull[(i + hull.length - 1) % hull.length], p = hull[i], q = hull[(i + 1) % hull.length];
      const cost = Math.abs(cr(a, p, q));
      if (cost < bc) { bc = cost; bi = i; }
    }
    hull.splice(bi, 1);
  }
  const area = q => Math.abs(q.reduce((s, p, i) => { const n = q[(i + 1) % 4]; return s + p.x * n.y - n.x * p.y; }, 0)) / 2;
  const A = area(hull);
  // Contrôles : taille raisonnable, zone bien remplie (vrai rectangle), angles pas trop tordus
  if (A < N * 0.1 || A > N * 0.97 || bestN / A < 0.88) return null;
  for (let i = 0; i < 4; i++) {
    const a = hull[(i + 3) % 4], p = hull[i], q = hull[(i + 1) % 4];
    const v1 = { x: a.x - p.x, y: a.y - p.y }, v2 = { x: q.x - p.x, y: q.y - p.y };
    const cos = (v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y));
    if (Math.abs(cos) > 0.5) return null;
  }
  // Affinage : droite ajustée sur les points du bord le long de chaque côté, puis intersections
  {
    const lines = [];
    for (let i = 0; i < 4; i++) {
      const A = hull[i], B = hull[(i + 1) % 4], L = Math.hypot(B.x - A.x, B.y - A.y);
      const ux = (B.x - A.x) / L, uy = (B.y - A.y) / L;
      let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, n = 0;
      for (const p of edgePts) {
        const t = (p.x - A.x) * ux + (p.y - A.y) * uy, dn = Math.abs((p.x - A.x) * uy - (p.y - A.y) * ux);
        if (t < L * 0.12 || t > L * 0.88 || dn > 4) continue;
        sx += p.x; sy += p.y; sxx += p.x * p.x; syy += p.y * p.y; sxy += p.x * p.y; n++;
      }
      if (n < 8) { lines.push(null); continue; }
      const mx = sx / n, my = sy / n, cxx = sxx / n - mx * mx, cyy = syy / n - my * my, cxy = sxy / n - mx * my;
      const ang = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
      lines.push({ mx, my, dx: Math.cos(ang), dy: Math.sin(ang) });
    }
    if (lines.every(Boolean)) {
      const inter = (l1, l2) => {
        const den = l1.dx * l2.dy - l1.dy * l2.dx;
        if (Math.abs(den) < 1e-6) return null;
        const t = ((l2.mx - l1.mx) * l2.dy - (l2.my - l1.my) * l2.dx) / den;
        return { x: l1.mx + t * l1.dx, y: l1.my + t * l1.dy };
      };
      const ref = [0, 1, 2, 3].map(i => inter(lines[(i + 3) % 4], lines[i]));
      if (ref.every(p => p && Math.hypot(p.x - hull[ref.indexOf(p)].x, p.y - hull[ref.indexOf(p)].y) < Math.max(w, h) * 0.08)) hull = ref;
    }
  }
  // Ordre : haut-gauche, haut-droite, bas-droite, bas-gauche
  const cx = hull.reduce((s, p) => s + p.x, 0) / 4, cy = hull.reduce((s, p) => s + p.y, 0) / 4;
  hull.sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
  let s0 = 0;
  for (let i = 1; i < 4; i++) if (hull[i].x + hull[i].y < hull[s0].x + hull[s0].y) s0 = i;
  const ord = [0, 1, 2, 3].map(i => hull[(s0 + i) % 4]);
  return ord.map(p => ({ x: Math.min(src.width, Math.max(0, p.x / k)), y: Math.min(src.height, Math.max(0, p.y / k)) }));
}

export function editPhoto(blob, { full = false } = {}) {
  return new Promise(async resolve => {
    let src;
    try { src = await toCanvas(blob); } catch { resolve(blob); return; }
    let quad, step = 'crop', warped = null, scan = false, done = false;
    const fullQuad = () => [{ x: 0, y: 0 }, { x: src.width, y: 0 }, { x: src.width, y: src.height }, { x: 0, y: src.height }];
    // Cadre de départ légèrement rentré, pour que les poignées soient visibles
    const startQuad = () => {
      const mx = src.width * 0.06, my = src.height * 0.06;
      return [{ x: mx, y: my }, { x: src.width - mx, y: my }, { x: src.width - mx, y: src.height - my }, { x: mx, y: src.height - my }];
    };
    const autoQuad = () => { try { return detectQuad(src); } catch { return null; } };
    quad = full ? fullQuad() : (autoQuad() || startQuad());

    const el = document.createElement('div');
    el.className = 'editor';
    el.innerHTML = `
      <div class="ed-top">
        <button type="button" class="btn ghost" data-ed="cancel">Annuler</button>
        <b class="ed-title">Recadrer</b>
        <button type="button" class="btn primary small" data-ed="next">Suivant</button>
      </div>
      <div class="ed-stage">
        <canvas class="ed-canvas"></canvas>
        ${[0, 1, 2, 3].map(i => `<div class="ed-h" data-i="${i}"></div>`).join('')}
        <canvas class="ed-loupe" width="240" height="240" hidden></canvas>
      </div>
      <div class="ed-bar ed-bar-crop">
        <button type="button" data-ed="rotate">↻ Pivoter</button>
        <button type="button" data-ed="full">Photo entière</button>
      </div>
      <div class="ed-bar ed-bar-result" hidden>
        <button type="button" data-ed="back">‹ Recadrer</button>
      </div>`;
    document.body.appendChild(el);
    const stage = el.querySelector('.ed-stage');
    const cv = el.querySelector('.ed-canvas');
    const loupe = el.querySelector('.ed-loupe');
    const handles = [...el.querySelectorAll('.ed-h')];
    let view = { k: 1, ox: 0, oy: 0 };

    const finish = res => {
      if (done) return;
      done = true;
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('resize', draw);
      ro.disconnect();
      el.remove();
      resolve(res);
    };
    let result = null;
    const onPop = () => finish(result);
    history.pushState({ editor: 1 }, '');
    window.addEventListener('popstate', onPop);

    function draw() {
      const r = stage.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      cv.width = r.width * dpr; cv.height = r.height * dpr;
      cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
      const g = cv.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, r.width, r.height);
      const img = step === 'crop' ? src : (scan ? warped.scan : warped.raw);
      const pad = step === 'crop' ? 28 : 12;
      const k = Math.min((r.width - pad * 2) / img.width, (r.height - pad * 2) / img.height);
      view = { k, ox: (r.width - img.width * k) / 2, oy: (r.height - img.height * k) / 2 };
      g.drawImage(img, view.ox, view.oy, img.width * k, img.height * k);
      handles.forEach(h => { h.hidden = step !== 'crop'; });
      if (step !== 'crop') return;
      const P = quad.map(p => ({ x: view.ox + p.x * k, y: view.oy + p.y * k }));
      g.beginPath();
      g.rect(0, 0, r.width, r.height);
      g.moveTo(P[0].x, P[0].y); P.slice(1).forEach(p => g.lineTo(p.x, p.y)); g.closePath();
      g.fillStyle = 'rgba(10,8,6,.55)';
      g.fill('evenodd');
      g.beginPath();
      g.moveTo(P[0].x, P[0].y); P.slice(1).forEach(p => g.lineTo(p.x, p.y)); g.closePath();
      g.lineWidth = 2; g.strokeStyle = '#f2c14e'; g.stroke();
      P.forEach((p, i) => { handles[i].style.left = p.x + 'px'; handles[i].style.top = p.y + 'px'; });
    }

    // Loupe (x2,5) pour placer les coins précisément
    function drawLoupe(p, clientX) {
      const g = loupe.getContext('2d');
      const size = 240;
      g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
      // Zone source limitée à l'image (Safari n'affiche rien si elle dépasse les bords)
      const sw = 120 / 2.5 / view.k, sc = size / sw;
      const sx = p.x - sw / 2, sy = p.y - sw / 2;
      const x0 = Math.max(0, sx), y0 = Math.max(0, sy), x1 = Math.min(src.width, sx + sw), y1 = Math.min(src.height, sy + sw);
      if (x1 > x0 && y1 > y0) g.drawImage(src, x0, y0, x1 - x0, y1 - y0, (x0 - sx) * sc, (y0 - sy) * sc, (x1 - x0) * sc, (y1 - y0) * sc);
      g.strokeStyle = '#f2c14e'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(size / 2, size / 2 - 22); g.lineTo(size / 2, size / 2 + 22); g.moveTo(size / 2 - 22, size / 2); g.lineTo(size / 2 + 22, size / 2); g.stroke();
      const r = stage.getBoundingClientRect();
      const left = clientX - r.left < r.width / 2 ? r.width - 132 : 12;
      loupe.style.left = left + 'px';
      loupe.hidden = false;
    }

    handles.forEach(h => {
      h.addEventListener('pointerdown', e => {
        e.preventDefault();
        h.setPointerCapture(e.pointerId);
        const i = +h.dataset.i;
        const start = { x: e.clientX, y: e.clientY, p: { ...quad[i] } };
        const move = ev => {
          const nx = start.p.x + (ev.clientX - start.x) / view.k;
          const ny = start.p.y + (ev.clientY - start.y) / view.k;
          quad[i] = { x: Math.min(src.width, Math.max(0, nx)), y: Math.min(src.height, Math.max(0, ny)) };
          draw();
          drawLoupe(quad[i], ev.clientX);
        };
        const up = () => {
          h.removeEventListener('pointermove', move);
          h.removeEventListener('pointerup', up);
          h.removeEventListener('pointercancel', up);
          loupe.hidden = true;
        };
        h.addEventListener('pointermove', move);
        h.addEventListener('pointerup', up);
        h.addEventListener('pointercancel', up);
        drawLoupe(quad[i], e.clientX);
      });
    });

    const setStep = s => {
      step = s;
      el.querySelector('.ed-title').textContent = s === 'crop' ? 'Recadrer' : 'Aperçu';
      el.querySelector('[data-ed="next"]').textContent = s === 'crop' ? 'Suivant' : 'Utiliser';
      el.querySelector('.ed-bar-crop').hidden = s !== 'crop';
      el.querySelector('.ed-bar-result').hidden = s === 'crop';
      draw();
    };

    el.addEventListener('click', async e => {
      const b = e.target.closest('[data-ed]');
      if (!b) return;
      const a = b.dataset.ed;
      if (a === 'cancel') history.back();
      else if (a === 'rotate') { src = rotate90(src); quad = autoQuad() || startQuad(); draw(); }
      else if (a === 'full') { quad = fullQuad(); draw(); }
      else if (a === 'back') setStep('crop');
      else if (a === 'scan') { scan = !scan; b.classList.toggle('on', scan); draw(); }
      else if (a === 'next') {
        if (step === 'crop') {
          b.disabled = true; b.textContent = '…';
          await new Promise(r => setTimeout(r, 30));
          const raw = warp(src, quad);
          warped = { raw, scan: raw };
          b.disabled = false;
          setStep('result');
        } else {
          const out = scan ? warped.scan : warped.raw;
          out.toBlob(res => { result = res || blob; history.back(); }, 'image/jpeg', 0.9);
        }
      }
    });
    window.addEventListener('resize', draw);
    // Redessine dès que la zone a sa vraie taille (évite un cadre mal placé au premier affichage)
    const ro = new ResizeObserver(() => draw());
    ro.observe(stage);
    requestAnimationFrame(draw);
  });
}
