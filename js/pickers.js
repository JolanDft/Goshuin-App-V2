/* Deux façons de choisir le style (à comparer) :
   - le train : chaque style est une gare, le vrai fond animé défile derrière la fenêtre
   - la molette : une roue en bas de l'écran qu'on tourne du pouce */

export const STATIONS = {
  sakura: ['桜', 'SAKURA'], natsu: ['夏野', 'NATSU'], aki: ['紅葉', 'AKI'], fuyu: ['雪国', 'FUYU'],
  okinawa: ['沖縄', 'OKINAWA'], fujisan: ['富士山', 'FUJISAN'], sumie: ['墨絵', 'SUMI-E'], ajisai: ['紫陽花', 'AJISAI'],
  hotaru: ['蛍', 'HOTARU'], neo: ['新宿', 'NEO TOKYO'], tsukimi: ['月見', 'TSUKIMI'], tanabata: ['七夕', 'TANABATA'],
  yuyake: ['夕焼け', 'YUYAKE'], koi: ['鯉の池', 'KOI NO IKE'], pachinko: ['パチンコ', 'PACHINKO'], matsuri: ['祭', 'MATSURI'], yozakura: ['夜桜', 'YOZAKURA'], fujidana: ['藤棚', 'FUJIDANA'], unkai: ['雲海', 'UNKAI'], ryujin: ['龍神', 'RYUJIN'],
};
const KANJI = { sakura: '桜', natsu: '夏', aki: '秋', fuyu: '冬', okinawa: '沖', fujisan: '富', sumie: '墨', ajisai: '紫', hotaru: '蛍', neo: '新', tsukimi: '月', tanabata: '七', yuyake: '夕', koi: '鯉', pachinko: '玉', matsuri: '祭', yozakura: '夜', fujidana: '藤', unkai: '雲', ryujin: '龍' };
const LINE = ['#ff7a45', '#e2557f', '#2f9a6a', '#3a7ad6'];

// petit « clic » de vibration (iPhone : astuce de l'interrupteur, Android : vibrate)
let hapt = null;
function tick() {
  try {
    if (navigator.vibrate) { navigator.vibrate(6); return; }
    if (!hapt) { hapt = document.createElement('label'); hapt.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0'; hapt.innerHTML = '<input type="checkbox" switch>'; document.body.appendChild(hapt); }
    hapt.click();
  } catch {}
}

function overlay(cls, html, ctx) {
  const el = document.createElement('div');
  el.className = 'pk-ov ' + cls;
  el.innerHTML = html;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('open'));
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    window.removeEventListener('popstate', close);
    el.classList.remove('open');
    document.documentElement.classList.remove('picking', 'picking-dial');
    ctx.onClose?.();
    setTimeout(() => el.remove(), 300);
  };
  history.pushState({ picker: 1 }, '');
  window.addEventListener('popstate', close);
  return { el, done: () => history.back() };
}

/* ================= Le train ================= */
export function openTrain(ctx) {
  const keys = Object.keys(ctx.themes), start = ctx.get();
  let i = Math.max(0, keys.indexOf(start)), busy = false;
  document.documentElement.classList.add('picking');
  const { el, done } = overlay('pk-train', `
    <div class="tr-top"><button class="tr-x" aria-label="Fermer">✕</button><div class="tr-led"><span></span></div></div>
    <div class="tr-straps">${'<i></i>'.repeat(4)}</div>
    <div class="tr-win"><div class="tr-blur"></div></div>
    <div class="tr-seat"></div>
    <div class="tr-sign">
      <div class="tr-main"><b class="tr-num"><small>GD</small><span></span></b><div><h3></h3><p></p></div></div>
      <div class="tr-line"><i></i></div>
      <div class="tr-nb"><button class="tr-prev"></button><button class="tr-next"></button></div>
    </div>
    <button class="tr-go">Descendre ici</button>`, ctx);
  const fx = document.getElementById('fx'), win = el.querySelector('.tr-win');
  // le fond animé est réduit pour tenir dans la fenêtre (le bas du décor reste visible)
  const base = (dx = 0) => { const r = win.getBoundingClientRect(), s = r.width / innerWidth; return `translate(${r.left + dx * r.width}px, ${r.bottom - innerHeight * s}px) scale(${s})`; };
  const fit = () => { if (fx) { fx.style.transformOrigin = '0 0'; fx.style.transition = 'none'; fx.style.transform = base(); } };
  requestAnimationFrame(fit); addEventListener('resize', fit);
  const show = () => {
    const k = keys[i], p = keys[(i - 1 + keys.length) % keys.length], n = keys[(i + 1) % keys.length], col = LINE[i % LINE.length];
    el.style.setProperty('--line', col);
    el.querySelector('.tr-num span').textContent = String(i + 1).padStart(2, '0');
    el.querySelector('.tr-sign h3').textContent = STATIONS[k][0];
    el.querySelector('.tr-sign p').textContent = STATIONS[k][1];
    el.querySelector('.tr-prev').textContent = `‹ ${STATIONS[p][0]}`;
    el.querySelector('.tr-next').textContent = `${STATIONS[n][0]} ›`;
    el.querySelector('.tr-led span').textContent = `次は ${STATIONS[n][0]}　Prochain arrêt : ${ctx.themes[n].name}　　`;
    ctx.statusBar('#d8cfbc');
  };
  const go = d => {
    if (busy) return; busy = true;
    i = (i + d + keys.length) % keys.length;
    const blur = el.querySelector('.tr-blur');
    el.classList.add('moving');
    if (fx) { fx.style.transition = 'transform .45s cubic-bezier(.5,0,.9,.5)'; fx.style.transform = base(-d * 1.15); }
    blur.classList.add('on');
    setTimeout(() => {
      ctx.apply(keys[i]); show();
      if (fx) { fx.style.transition = 'none'; fx.style.transform = base(d * 1.15); fx.getBoundingClientRect(); fx.style.transition = 'transform .6s cubic-bezier(.1,.5,.3,1)'; fx.style.transform = base(); }
      blur.classList.remove('on');
      setTimeout(() => { el.classList.remove('moving'); tick(); busy = false; }, 600);
    }, 450);
  };
  ctx.onClose = ((prev) => () => { removeEventListener('resize', fit); if (fx) { fx.style.transition = ''; fx.style.transform = ''; fx.style.transformOrigin = ''; } prev?.(); })(ctx.onClose);
  show();
  // glisser à gauche / à droite
  let x0 = null, y0 = 0;
  el.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', e => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  }, { passive: true });
  el.addEventListener('click', e => {
    if (e.target.closest('.tr-next')) go(1);
    else if (e.target.closest('.tr-prev')) go(-1);
    else if (e.target.closest('.tr-go')) done();
    else if (e.target.closest('.tr-x')) { if (ctx.get() !== start) ctx.apply(start); done(); }
  });
}

/* ================= La molette ================= */
export function openDial(ctx) {
  const keys = Object.keys(ctx.themes), STEP = 24;
  let i = Math.max(0, keys.indexOf(ctx.get())), a = -i * STEP, timer = 0;
  document.documentElement.classList.add('picking-dial');
  const { el, done } = overlay('pk-dial', `
    <div class="dl-name"><h3></h3><p></p></div>
    <div class="dl-ptr"></div>
    <div class="dl-wheel"><div class="dl-ring"></div>
      ${keys.map((k, n) => `<button class="dl-it theme-swatch t-${k}" data-n="${n}" style="--k:${n}"><i></i><b>${KANJI[k] || ''}</b></button>`).join('')}
    </div>`, ctx);
  const wheel = el.querySelector('.dl-wheel');
  const items = [...wheel.querySelectorAll('.dl-it')];
  const set = (ang, anim) => { a = ang; wheel.style.transition = anim ? 'transform .35s cubic-bezier(.2,.8,.3,1)' : 'none'; wheel.style.setProperty('--a', a + 'deg'); items.forEach((b, n) => { b.style.visibility = Math.abs(n * STEP + a) > 110 ? 'hidden' : ''; }); };
  const label = () => {
    const k = keys[i];
    el.querySelector('.dl-name h3').textContent = ctx.themes[k].name;
    el.querySelector('.dl-name p').textContent = STATIONS[k]?.[0] || '';
    el.querySelectorAll('.dl-it').forEach((b, n) => b.classList.toggle('on', n === i));
  };
  const pick = n => {
    n = Math.max(0, Math.min(keys.length - 1, n));
    if (n === i) return;
    i = n; label(); tick();
    clearTimeout(timer); timer = setTimeout(() => ctx.apply(keys[i]), 140);
  };
  set(a, false); label();
  let x0 = null, a0 = 0, moved = false;
  wheel.addEventListener('pointerdown', e => { x0 = e.clientX; a0 = a; moved = false; wheel.setPointerCapture(e.pointerId); });
  wheel.addEventListener('pointermove', e => {
    if (x0 == null) return;
    const dx = e.clientX - x0; if (Math.abs(dx) > 4) moved = true;
    const na = Math.max(-(keys.length - 1) * STEP - 10, Math.min(10, a0 + dx * 0.32));
    set(na, false); pick(Math.round(-na / STEP));
  });
  const up = e => {
    if (x0 == null) return; x0 = null;
    if (!moved) { const b = e.target.closest?.('.dl-it') || document.elementFromPoint(e.clientX, e.clientY)?.closest('.dl-it'); if (b) pick(+b.dataset.n); }
    set(-i * STEP, true);
  };
  wheel.addEventListener('pointerup', up); wheel.addEventListener('pointercancel', up);
  // toucher au-dessus de la molette : on garde le style et on ferme
  el.addEventListener('click', e => { if (!e.target.closest('.dl-wheel')) { clearTimeout(timer); if (ctx.get() !== keys[i]) ctx.apply(keys[i]); done(); } });
}
