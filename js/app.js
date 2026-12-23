import * as db from './db.js';
import { PREFECTURES, matchPrefecture, ITEMS, KINDS, TOAT_MAX, cleanName, cleanCity, romajiOf, isForeign, isCJK, kmBetween, mergePlaces, samePlace, readName } from './data.js';
import { JAPAN_VIEWBOX, INSET, PREF_PATHS, PREF_BOUNDS } from './japan-map.js';
import { setSeason, pauseSeason } from './seasons.js';
import * as cloud from './cloud.js';
import { startI18n, setLang, LOC, LANG, tr } from './i18n.js';
startI18n();

/* ---------- État ---------- */
const S = {
  temples: [],
  purchases: [],
  view: 'explore',
  detailId: null,
  sort: localStorage.getItem('sort') || 'recent',
  f: { q: '', pref: '', city: '', kind: '', year: '', rating: '' },
  type: 'all',                                   // Tout · ecrit · imprime · goshuincho
  mode: localStorage.getItem('exMode') || 'map', // carte ou liste
  focus: null,
  focusPref: null,
  bookFocus: null,
};

/* ---------- Thèmes ---------- */
const THEMES = {
  sakura: { name: 'Printemps', sub: 'Pétales au vent' },
  natsu: { name: 'Été', sub: 'Rizières au soleil' },
  aki: { name: 'Automne', sub: 'Pagode et érables' },
  fuyu: { name: 'Hiver', sub: 'Silence de neige' },
  okinawa: { name: 'Okinawa', sub: 'Lagon de corail' },
  fujisan: { name: 'Fuji-san', sub: 'Reflet du matin' },
  sumie: { name: 'Sumi-e', sub: 'Encre et brume' },
  ajisai: { name: 'Ajisai', sub: 'Pluie de juin' },
  kinpaku: { name: 'Kinpaku', sub: 'Paravent aux grues' },
  hotaru: { name: 'Hotaru', sub: 'Nuit des lucioles', dark: 1 },
  neo: { name: 'Neo Tokyo', sub: 'Néons sous la pluie', dark: 1 },
  tanabata: { name: 'Tanabata', sub: 'Vœux aux étoiles', dark: 1 },
  yuyake: { name: 'Yuyake', sub: 'Dernier train', dark: 1 },
  koi: { name: 'Koi', sub: 'Bassin aux carpes' },
  pachinko: { name: 'Pachinko', sub: 'Billes et néons', dark: 1 },
  kintsugi: { name: 'Kintsugi', sub: 'Japon réparé à l\'or', dark: 1 },
  matsuri: { name: 'Matsuri', sub: 'Feux d\'artifice', dark: 1 },
  yozakura: { name: 'Yozakura', sub: 'Cerisiers de nuit', dark: 1 },
  fujidana: { name: 'Fujidana', sub: 'Tunnel de glycines' },
  toro: { name: 'Toro', sub: 'Lanternes sur l\'eau', dark: 1 },
  kitsune: { name: 'Kitsune', sub: 'Renard à 9 queues', dark: 1 },
  biei: { name: 'Biei', sub: 'Collines de neige' },
  juhyo: { name: 'Juhyo', sub: 'Géants de givre', dark: 1 },
  arashiyama: { name: 'Arashiyama', sub: 'Forêt de bambous' },
  tottori: { name: 'Tottori', sub: 'Dunes au couchant', dark: 1 },
  iya: { name: 'Iya', sub: 'Pont de lianes' },
  sakurajima: { name: 'Sakurajima', sub: 'Volcan en éruption', dark: 1 },
};
// anciens styles remplacés : un ami pas encore à jour peut encore envoyer leur nom
const OLD_THEMES = { tsukimi: 'ajisai', unkai: 'toro', ryujin: 'kitsune' };
const THEME_BG = { kintsugi: '#060a24', sakura: '#fcf0f3', natsu: '#e6f4fb', aki: '#2a170f', fuyu: '#edf3f9', okinawa: '#e9fbf8', fujisan: '#e9f1fa', sumie: '#f6f1e6', ajisai: '#eef1fb', kinpaku: '#f3d48a', hotaru: '#071a1c', neo: '#0a0a16', tanabata: '#120e2e', yuyake: '#1e1844', koi: '#d9ece2', pachinko: '#1a0e36', matsuri: '#1a0b2e', yozakura: '#0d0a24', fujidana: '#f8f2fc', toro: '#0b1030', kitsune: '#0a1032', biei: '#f3eef6', juhyo: '#0b1430', arashiyama: '#eef5e2', tottori: '#16123a', iya: '#e8f1ee', sakurajima: '#120810' };
const FX_THEMES = Object.keys(THEMES);
// Styles à débloquer. Sumi-e (0 goshuin) est le style de base.
const UNLOCK = {
  sakura: { months: [3, 4, 5], txt: 'mars – mai' }, natsu: { months: [6, 7, 8], txt: 'juin – aout' },
  aki: { months: [9, 10, 11], txt: 'sept. – nov.' }, fuyu: { months: [12, 1, 2], txt: 'déc. – févr.' },
  // régions : bornes dans PREFECTURES (ordre officiel, du nord au sud)
  biei: { reg: [0, 0], txt: 'Hokkaido' }, juhyo: { reg: [1, 6], txt: 'Tohoku' }, neo: { reg: [7, 13], txt: 'Kanto' }, fujisan: { reg: [14, 22], txt: 'Chubu' },
  arashiyama: { reg: [23, 29], txt: 'Kansai' }, tottori: { reg: [30, 34], txt: 'Chugoku' }, iya: { reg: [35, 38], txt: 'Shikoku' }, sakurajima: { reg: [39, 45], txt: 'Kyushu' }, okinawa: { reg: [46, 46], txt: 'Okinawa' },
  sumie: { gos: 0 }, hotaru: { gos: 5 }, ajisai: { gos: 10 }, yuyake: { gos: 20 }, koi: { gos: 35 }, matsuri: { gos: 50 }, kinpaku: { gos: 75 }, tanabata: { gos: 100 }, fujidana: { gos: 110 }, toro: { gos: 120 }, yozakura: { gos: 135 }, kitsune: { gos: 150 },
  pachinko: { yen: 100000 }, kintsugi: { all: 1 },
};
const STYLE_CATS = [['Collection', ['sumie', 'hotaru', 'ajisai', 'yuyake', 'koi', 'matsuri', 'kinpaku', 'tanabata', 'fujidana', 'toro', 'yozakura', 'kitsune']], ['Saisons', ['sakura', 'natsu', 'aki', 'fuyu']], ['Régions', ['biei', 'juhyo', 'neo', 'fujisan', 'arashiyama', 'tottori', 'iya', 'sakurajima', 'okinawa']], ['Spéciaux', ['pachinko', 'kintsugi']]];
function progress() {
  const gos = S.purchases.filter(p => p.item === 'ecrit' || p.item === 'imprime');
  const prefOf = new Map(S.temples.map(t => [t.id, t.prefecture]));
  return {
    gos: gos.length,
    months: new Set(gos.filter(p => p.date).map(p => +p.date.slice(5, 7))),
    prefs: new Set(S.purchases.filter(p => ['ecrit', 'imprime', 'goshuincho'].includes(p.item)).map(p => prefOf.get(p.templeId)).filter(Boolean)),
    yen: S.purchases.reduce((s, p) => s + (Number(p.price) || 0), 0),
  };
}
const isOpen = (k, g) => { const u = UNLOCK[k]; return !u || (u.months ? u.months.some(m => g.months.has(m)) : u.all ? PREFECTURES.every(p => g.prefs.has(p.fr)) : u.reg ? PREFECTURES.slice(u.reg[0], u.reg[1] + 1).some(p => g.prefs.has(p.fr)) : u.gos != null ? g.gos >= u.gos : g.yen >= u.yen); };
// Mode développeur (compte @decoullanges seulement) : tous les styles ouverts pour les tester
const isDev = () => cloud.state.profile?.username === 'decoullanges';
const devOn = () => !!localStorage.getItem('devMode');
cloud.state.onPush = (ev, res) => { if (devOn()) toast(`push ${ev} : ${res}`); };
function unlockedThemes() { if (devOn()) return new Set(Object.keys(THEMES)); const g = progress(); return new Set(Object.keys(THEMES).filter(k => isOpen(k, g))); }
// texte sous un style fermé : ce qu'il faut pour l'ouvrir
const lockTxt = (k, g = progress()) => { const u = UNLOCK[k]; return u.txt || (u.all ? `${PREFECTURES.filter(p => g.prefs.has(p.fr)).length} / 47 préfectures` : u.gos != null ? `${g.gos} / ${u.gos} goshuins` : yen(u.yen)); };
const LOCK_SVG = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
// Un style vient d'être débloqué (après un nouveau goshuin) : bannière, une seule fois. `quiet` (synchro, mode développeur) : on note sans rien dire.
function checkUnlocks(quiet = false) {
  // un style qui n'est plus débloqué (règles changées, goshuin supprimé…) : retour au style de base
  const open = unlockedThemes();
  if (!open.has(localStorage.getItem('theme') || theme)) { applyTheme('sumie'); if (S.view === 'bilan') renderBilan(); }
  if (devOn()) return;
  const now = [...open].filter(k => UNLOCK[k]);
  const seen = JSON.parse(localStorage.getItem('stylesSeen') || 'null');
  localStorage.setItem('stylesSeen', JSON.stringify([...new Set([...(seen || []), ...now])]));
  const n = seen && !quiet ? now.filter(k => !seen.includes(k)) : [];
  if (n.length) styleBanner(n);
}
function styleBanner(ks) {
  $('.st-notif')?.remove();
  const n = document.createElement('button');
  n.type = 'button';
  n.className = `fr-notif st-notif theme-swatch t-${ks[0]}`;
  n.innerHTML = `<i></i><span role="status"><small>Nouveau style</small><b>${ks.map(k => `<span>${THEMES[k].name}</span>`).join(' · ')}</b></span>`;
  const hide = () => { n.classList.remove('show'); setTimeout(() => n.remove(), 300); };
  n.addEventListener('click', () => { hide(); if (!sheets.length) stylesSheet(); });
  document.body.appendChild(n);
  reveal(n, 'show');
  setTimeout(hide, 5000);
}
const APP_VERSION = '2.97';
// Fond animé du thème (feux, pétales, feuilles, neige…)
function updateFx() {
  document.documentElement.dataset.fx = FX_THEMES.includes(theme) ? '1' : '';
  const on = animOn() && !lessMotion();
  setSeason(on ? theme : null);
}
const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Fond animé en pause dès qu'il est entièrement caché : tout le téléphone est pour la carte, le carnet ou la photo
function syncFx() {
  const hidden = (S.view === 'explore' && S.mode === 'map') || S.view === 'book' || !!document.querySelector('.viewer, .editor');
  pauseSeason(hidden);
}
async function editPhoto(...a) {
  const p = (await import('./editor.js')).editPhoto(...a);
  syncFx();
  try { return await p; } finally { syncFx(); }
}
let theme = THEMES[localStorage.getItem('theme')] ? localStorage.getItem('theme') : 'sumie';
// Animations (feux d'artifice, effets du thème) : on peut les couper si le téléphone rame
const animOn = () => localStorage.getItem('anim') !== 'off';
function setAnim(on) {
  localStorage.setItem('anim', on ? 'on' : 'off');
  document.documentElement.dataset.anim = on ? 'on' : 'off';
  updateFx();
}
document.documentElement.dataset.anim = animOn() ? 'on' : 'off';

function applyTheme(t, save = true) {
  theme = t;
  if (save) localStorage.setItem('theme', t);
  document.documentElement.dataset.theme = t;
  statusColor();
  restyleMaps();
  updateFx();
}
document.documentElement.dataset.theme = theme;
document.documentElement.dataset.fx = FX_THEMES.includes(theme) ? '1' : '';
// Barre d'état assombrie comme la page quand une fenêtre est ouverte
function statusColor() {
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || THEME_BG[theme] || '#fcf0f3';
  if (!sheets.length) return setThemeColor(bg);
  const n = parseInt(bg.slice(1), 16), mix = (c, d) => Math.round(c * 0.5 + d * 0.5);
  const r = mix(n >> 16 & 255, 10), g = mix(n >> 8 & 255, 8), b = mix(n & 255, 6);
  setThemeColor('#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1));
}
// iOS laisse parfois tout ce qui est « fixed » décalé de la hauteur du clavier après sa fermeture : un micro-défilement le recale
function settleViewport() {
  const v = window.visualViewport;
  if (!v || v.offsetTop < 2 || v.scale > 1.01) { settleViewport.n = 0; return; }
  if (document.activeElement?.matches('input, textarea, select') || (settleViewport.n = (settleViewport.n || 0) + 1) > 3) return;
  const y = scrollY;
  window.scrollTo(0, y > 0 ? y - 1 : 1);
  requestAnimationFrame(() => window.scrollTo(0, y));
}
const settleSoon = () => { clearTimeout(settleSoon.t); settleSoon.t = setTimeout(settleViewport, 400); };
document.addEventListener('focusout', settleSoon);
window.addEventListener('scroll', settleSoon, { passive: true });
window.visualViewport?.addEventListener('resize', settleSoon);
// Recherche de l'Explorer : à chaque frappe iOS fait glisser toute la page sous le clavier. Cette page ne défile jamais
// (seule la liste défile) : tant que le champ est actif, elle reste en haut.
// Si iOS a quand même fait glisser la zone visible (en effaçant), l'Explorer la suit pour que la barre reste sous les yeux.
const pinTop = () => {
  const on = document.activeElement?.id === 'q';
  if (on && scrollY) window.scrollTo(0, 0);
  const off = on ? Math.max(0, Math.round(window.visualViewport?.offsetTop || 0)) : 0;
  const v = document.querySelector('.view-explore');
  if (v && !v.classList.contains('tab-drag')) v.style.transform = off ? `translateY(${off}px)` : '';
};
document.addEventListener('focusout', () => setTimeout(pinTop, 50));
window.addEventListener('scroll', pinTop, { passive: true });
window.visualViewport?.addEventListener('scroll', pinTop);
window.visualViewport?.addEventListener('resize', pinTop);
// iOS ne relit pas toujours une balise modifiée : on la remplace par une nouvelle
function setThemeColor(c) {
  document.querySelectorAll('meta[name=theme-color]').forEach(m => m.remove());
  const m = document.createElement('meta');
  m.name = 'theme-color'; m.content = c;
  document.head.appendChild(m);
}
setThemeColor(THEME_BG[theme]);
setTimeout(updateFx, 600);
/* ---------- Icônes ---------- */
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS = {
  map: svg('<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>'),
  list: svg('<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  cloud: svg('<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.2 4.5 4.5 0 0 0 7 18z"/>'),
  camera: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>'),
  addUser: svg('<circle cx="10" cy="8" r="3.8"/><path d="M3.2 20c.5-3.9 3.2-6 6.8-6 1.5 0 2.8.35 3.9 1M18 14.5v6M15 17.5h6"/>'),
  tick: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  userSent: svg('<circle cx="10" cy="8" r="3.8"/><path d="M3.2 20c.5-3.9 3.2-6 6.8-6 1.5 0 2.8.35 3.9 1M15 17.5l2 2 4-4"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/>'),
  pin: svg('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>'),
  down: svg('<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>'),
  up: svg('<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>'),
};

/* ---------- Petits outils ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
// Ajoute une classe après avoir fixé l'état de départ : la transition joue à coup sûr
const reveal = (el, cls) => { void el.offsetWidth; el.classList.add(cls); };
const EASE_OUT = 'cubic-bezier(.23, 1, .32, 1)';
// Lettres à macron (ō, ū…) affichées sans accent : les polices japonaises ne les ont pas
const MACR = /[\u0100-\u017F\u01CD-\u01DC\u0302\u0304\u0306ÂâÎîÔôÛû]/;
const deMacron = s => { s = String(s ?? ''); return MACR.test(s) ? s.normalize('NFD').replace(/([AaEeIiOoUu])[\u0304\u0306]/g, '$1').replace(/([AaIiOoUu])\u0302/g, '$1').normalize('NFC') : s; };
const esc = s => deMacron(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const yen = n => (n === '' || n == null || isNaN(n)) ? '' : '¥' + Number(n).toLocaleString('ja-JP');
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const fmtDate = d => d ? new Date(d + 'T12:00:00').toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
const fmtShort = d => d ? new Date(d + 'T12:00:00').toLocaleDateString(LOC, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const prefIndex = fr => { const i = PREFECTURES.findIndex(p => p.fr === fr); return i < 0 ? 99 : i; };
const prefJa = fr => PREFECTURES.find(p => p.fr === fr)?.ja || '';
const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const hasLL = t => t.lat != null && t.lng != null && !isNaN(t.lat);
const plainCity = s => norm(s).replace(/[^a-z\u3040-\u9fff]/g, '').replace(/(shi|city|ville|市)$/, '');
const sameCity = t => t.city && t.prefecture && (plainCity(t.city) === plainCity(t.prefecture) || t.city.includes(prefJa(t.prefecture).replace(/[都府県]$/, '') + '市'));
const place = t => [sameCity(t) ? '' : t.city, t.prefecture].filter(Boolean).join(', ');
const kindMark = k => (KINDS[k] || KINDS.tera).mark;

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), 2600);
}

function stars(n, action) {
  return `<span class="stars${action ? ' stars-edit' : ''}" aria-label="${n || 0} sur 4">` +
    [1, 2, 3, 4].map(i => action
      ? `<button type="button" class="star${i <= n ? ' on' : ''}" data-action="${action}" data-value="${i}" aria-label="${i} étoile${i > 1 ? 's' : ''}">★</button>`
      : `<i class="star${i <= n ? ' on' : ''}">★</i>`).join('') + '</span>';
}
const toatList = () => S.temples.filter(t => t.toat).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'fr'));
// Pastilles compactes : 帳1 印2 筆3
const itemChips = ps => ['goshuincho', 'imprime', 'ecrit', 'autre'].map(k => {
  const n = ps.filter(p => p.item === k).length;
  return n ? `<span class="chip-mini" title="${ITEMS[k].label}"><i>${ITEMS[k].icon}</i>${n}</span>` : '';
}).join('');
const toatBadge = () => `<span class="toat" title="Temple of all time">✦ TOAT</span>`;

/* ---------- Yens / euros ---------- */
let eurRate = +localStorage.getItem('eurRate') || 0.00575;   // 1 ¥ en € (taux de secours)
async function refreshRate() {
  const last = +localStorage.getItem('eurRateAt') || 0;
  if (Date.now() - last < 12 * 3600e3 || !navigator.onLine) return;
  try {
    const j = await (await fetch('https://api.frankfurter.dev/v1/latest?from=JPY&to=EUR')).json();
    if (j?.rates?.EUR) {
      eurRate = j.rates.EUR;
      localStorage.setItem('eurRate', eurRate);
      localStorage.setItem('eurRateAt', Date.now());
      if (S.view === 'bilan') renderBilan();
    }
  } catch {}
}
const money = n => localStorage.getItem('currency') === 'eur'
  ? (n * eurRate).toLocaleString(LOC, { style: 'currency', currency: 'EUR' })
  : (n ? yen(n) : '¥0');

/* ---------- Données ---------- */
async function load(quiet = false) {
  [S.temples, S.purchases] = await Promise.all([db.getAll('temples'), db.getAll('purchases')]);
  // Noms enregistrés avec des lettres à macron (ō, ū…) : on les remplace une fois pour toutes
  for (const t of S.temples) {
    let ch = false;
    for (const k of ['name', 'city', 'address', 'prefecture', 'comment']) if (typeof t[k] === 'string' && MACR.test(t[k])) { const v = deMacron(t[k]); if (v !== t[k]) { t[k] = v; ch = true; } }
    // nom en romaji simple (« Kofuku-ji » et non « Kofuku-ji Temple ») ; l'ancien est gardé dans nameBefore
    const c = cleanCity(t.city);
    if (t.city && c !== t.city) { t.city = c; ch = true; }
    const n = cleanName(t.name, t.nameJp);
    if (n && n !== t.name) { t.nameBefore ??= t.name; t.name = n; ch = true; }
    if (ch) await db.put('temples', t);
  }
  if (await autoAssignBooks()) S.purchases = await db.getAll('purchases');
  checkUnlocks(quiet);
}

// Achats rangés par lieu, une seule fois par chargement (sinon chaque lieu relit tous les achats)
let byTemple = null, byTempleOf = null;
function purchasesOf(id) {
  if (byTempleOf !== S.purchases) { byTemple = Map.groupBy ? Map.groupBy(S.purchases, p => p.templeId) : S.purchases.reduce((m, p) => m.set(p.templeId, [...(m.get(p.templeId) || []), p]), new Map()); byTempleOf = S.purchases; }
  return byTemple.get(id) || [];
}
function info(t) {
  const ps = [...purchasesOf(t.id)]
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
  return {
    ...t,
    ps,
    total: ps.reduce((s, p) => s + (Number(p.price) || 0), 0),
    lastDate: ps[0]?.date || '',
    firstDate: ps.length ? ps[ps.length - 1].date : '',
    // même jour : l'ordre d'ajout départage
    lastAt: ps[0]?.createdAt || t.createdAt || 0,
    firstAt: ps.length ? ps[ps.length - 1].createdAt || 0 : t.createdAt || 0,
    items: [...new Set(ps.map(p => p.item))],
    photoIds: ps.flatMap(p => p.photoIds || []),
    cover: t.photoId || ps.flatMap(p => p.photoIds || [])[0] || '',
  };
}

/* ---------- Carnets (goshuinchō) ---------- */
const BOOKABLE = ['ecrit', 'imprime'];
const booksList = (ps = S.purchases) => ps.filter(p => p.item === 'goshuincho')
  .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0));
const bookTemple = (b, ts = S.temples) => ts.find(t => t.id === b.templeId);
const shelfList = ps => booksList(ps).sort((a, b) => (a.shelf ?? 1e9) - (b.shelf ?? 1e9));
const bookName = b => `Carnet ${bookTemple(b)?.name || ''}`.trim();
const bookPages = (id, ps = S.purchases) => ps.filter(p => p.bookId === id && BOOKABLE.includes(p.item))
  .sort((a, b) => (a.bookPage ?? 1e9) - (b.bookPage ?? 1e9) || (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0));
// Carnet le plus récent acheté au plus tard à cette date
const bookForDate = date => { const bs = booksList().filter(b => !date || !b.date || b.date <= date); return bs.at(-1)?.id || ''; };

// Les goshuins jamais rangés (ex. après un import) vont dans le dernier carnet acheté avant eux
async function autoAssignBooks() {
  if (!booksList().length) return false;
  const todo = S.purchases.filter(p => BOOKABLE.includes(p.item) && p.bookId === undefined);
  if (!todo.length) return false;
  for (const p of todo) p.bookId = bookForDate(p.date);
  for (const b of booksList()) {
    const pages = S.purchases.filter(p => p.bookId === b.id && BOOKABLE.includes(p.item));
    const fixed = pages.filter(p => p.bookPage != null).length;
    pages.filter(p => p.bookPage == null)
      .sort((x, y) => (x.date || '').localeCompare(y.date || '') || (x.createdAt || 0) - (y.createdAt || 0))
      .forEach((p, n) => { p.bookPage = fixed + n + 1; });
  }
  for (const p of todo) await db.put('purchases', p);
  return true;
}

/* ---------- Photos ---------- */
const urlCache = new Map();
async function photoURL(id) {
  if (urlCache.has(id)) return urlCache.get(id);
  const p = await db.get('photos', id);
  if (!p) return '';
  const u = URL.createObjectURL(p.blob);
  urlCache.set(id, u);
  return u;
}
// Taille utile selon l'endroit : petite pour les listes, grande pour la fiche d'un temple
const THUMB_SMALL = 640, THUMB_BIG = 1280;
// Miniatures : fabriquées une seule fois puis gardées sur le téléphone (affichage instantané)
const thumbCache = new Map();
function thumbURL(id, max) {
  max = max <= THUMB_SMALL ? THUMB_SMALL : THUMB_BIG;
  const key = id + '@' + max;
  if (!thumbCache.has(key)) thumbCache.set(key, (async () => {
    const saved = await db.get('thumbs', key).catch(() => null);
    if (saved?.blob) return URL.createObjectURL(saved.blob);
    const p = await db.get('photos', id);
    if (!p) { thumbCache.delete(key); return ''; }
    try {
      const bmp = await createImageBitmap(p.blob);
      const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
      db.put('thumbs', { key, blob: b }).catch(() => {});
      return URL.createObjectURL(b);
    } catch { return photoURL(id); }
  })());
  return thumbCache.get(key);
}
// Photo d'un ami : téléchargée quand on la regarde, en mémoire seulement. Rien n'est écrit sur le téléphone.
function friendPhoto(uid, id) {
  const key = `ami/${uid}/${id}`;
  if (!thumbCache.has(key)) thumbCache.set(key, cloud.friendPhoto(uid, id).then(b => URL.createObjectURL(b)).catch(() => { thumbCache.delete(key); return ''; }));
  return thumbCache.get(key);
}
function dropFriendPhotos(uid = '') {
  for (const [k, p] of thumbCache) if (k.startsWith(`ami/${uid}`)) { thumbCache.delete(k); p.then(u => u && setTimeout(() => URL.revokeObjectURL(u), 5000)); }
}
// les versions 2.94 et 2.95 enregistraient les photos d'amis : on les efface du téléphone
async function purgeFriendPhotos() {
  for (const k of await db.allKeys('thumbs').catch(() => [])) if (k.startsWith('ami/')) await db.del('thumbs', k).catch(() => {});
}
function forgetPhoto(id) {
  // l'adresse n'est libérée qu'après coup : la photo est peut-être encore à l'écran
  [urlCache.get(id), ...[THUMB_SMALL, THUMB_BIG].map(m => thumbCache.get(`${id}@${m}`))].forEach(p => Promise.resolve(p).then(u => u && setTimeout(() => URL.revokeObjectURL(u), 5000)));
  urlCache.delete(id); dimCache.delete(id); markerSig = '';
  [THUMB_SMALL, THUMB_BIG].forEach(m => thumbCache.delete(`${id}@${m}`));
}
// Fabrique seulement les miniatures qui manquent
async function warmThumbs() {
  const [ids, done] = await Promise.all([db.allKeys('photos'), db.allKeys('thumbs')]).catch(() => [[], []]);
  const have = new Set(done);
  for (const id of ids) {
    if (have.has(`${id}@${THUMB_SMALL}`)) continue;
    await thumbURL(id, THUMB_SMALL);
    await new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 300 }));
  }
}

const dimCache = new Map();
function photoDims(id) {
  if (!dimCache.has(id)) dimCache.set(id, thumbURL(id, 400).then(u => new Promise(res => {
    if (!u) return res(null);
    const im = new Image();
    im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight });
    im.onerror = () => res(null);
    im.src = u;
  })));
  return dimCache.get(id);
}
const isWide = d => d && d.w > d.h * 1.15;
// Valeur d'un carnet rempli : son prix + celui des goshuins rangés dedans
const bookValue = b => (Number(b.price) || 0) + bookPages(b.id).reduce((n, g) => n + (Number(g.price) || 0), 0);
// Une double page (photo en largeur) compte pour 2 pages ; une triple page (très large) est une page
// qui se replie : elle compte pour 1. Simple ≈ 0,7 de large pour 1 de haut, double ≈ 1,4, triple ≈ 2,1.
const isTriple = (d, g) => !!g?.fold3 || (d && d.w > d.h * 1.8);
const pageCount = (dims, gs = []) => dims.reduce((n, d, i) => n + (isWide(d) && !isTriple(d, gs[i]) ? 2 : 1), 0);
const pagesTxt = n => `${n} page${n > 1 ? 's' : ''}`;

async function hydratePhoto(img) {
  if (img.src) return;
  const big = img.closest('.view-detail, .viewer, .sheet');
  const u = await thumbURL(img.dataset.photo, big ? THUMB_BIG : THUMB_SMALL);
  if (u) img.src = u; else img.closest('.thumb, .cover')?.classList.add('missing');
}
// Les photos se chargent un peu avant d'arriver à l'écran, pas toutes d'un coup
const photoWatch = new WeakMap();
function hydratePhotos(root) {
  photoWatch.get(root)?.disconnect();
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    $$('img[data-photo]', e.target).forEach(hydratePhoto);
  }), { root: root.closest('.ex-list, .sheet-body'), rootMargin: '900px 0px' });
  photoWatch.set(root, io);
  $$('img[data-photo]', root).forEach(img => io.observe(img.closest('.card, .shot') || img.parentElement));
}

async function compress(file, max = 1600, quality = 0.82) {
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch {
    src = await new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = URL.createObjectURL(file);
    });
  }
  const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight;
  const k = Math.min(1, max / Math.max(w0, h0));
  const c = document.createElement('canvas');
  c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(b => res(b || file), 'image/jpeg', quality));
}

// Fait pivoter une photo de 90° dans le sens des aiguilles d'une montre
async function rotateBlob(blob) {
  const src = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = src.height; c.height = src.width;
  const g = c.getContext('2d');
  g.translate(c.width, 0); g.rotate(Math.PI / 2);
  g.drawImage(src, 0, 0);
  return new Promise(res => c.toBlob(b => res(b || blob), 'image/jpeg', 0.88));
}
async function blobOf(id) { return (await db.get('photos', id))?.blob; }

function viewer(ids, start = 0, load = photoURL) {
  let i = start;
  const el = document.createElement('div');
  el.className = 'viewer';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Photo');
  el.innerHTML = `<img alt="" draggable="false"><button class="icon-btn v-close" aria-label="Fermer">✕</button>
    ${ids.length > 1 ? '<button class="icon-btn v-prev" aria-label="Précédente">‹</button><button class="icon-btn v-next" aria-label="Suivante">›</button>' : ''}
    <div class="v-count"></div>`;
  document.body.appendChild(el);
  syncFx();
  const img = $('img', el);
  // Zoom : z = échelle, x/y = décalage
  let z = 1, x = 0, y = 0;
  const apply = (anim = false) => {
    img.style.transition = anim ? `transform .25s ${EASE_OUT}` : 'none';
    img.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
  };
  const clamp = () => {
    if (z <= 1) { z = 1; x = 0; y = 0; return; }
    const mx = (img.offsetWidth * z - el.clientWidth) / 2, my = (img.offsetHeight * z - el.clientHeight) / 2;
    x = Math.max(-Math.max(0, mx), Math.min(Math.max(0, mx), x));
    y = Math.max(-Math.max(0, my), Math.min(Math.max(0, my), y));
  };
  // Zoom autour d'un point de l'écran (px, py)
  const zoomAt = (nz, px, py) => {
    nz = Math.min(6, Math.max(1, nz));
    const r = el.getBoundingClientRect();
    const cx = px - r.left - r.width / 2, cy = py - r.top - r.height / 2;
    x = cx - (cx - x) * nz / z; y = cy - (cy - y) * nz / z; z = nz;
    clamp();
  };
  const show = async () => {
    z = 1; x = 0; y = 0; apply();
    img.src = /^(https?:|blob:)/.test(ids[i]) ? ids[i] : await load(ids[i]);
    $('.v-count', el).textContent = ids.length > 1 ? `${i + 1} / ${ids.length}` : '';
  };
  // la photo suivante arrive du côté vers lequel on glisse
  const go = async d => {
    i = (i + d + ids.length) % ids.length;
    await show();
    if (animOn()) img.animate([{ opacity: 0, transform: lessMotion() ? 'none' : `translateX(${d * 48}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: EASE_OUT });
  };
  const key = e => {
    if (e.key === 'Escape') history.back();
    else if (ids.length > 1 && e.key === 'ArrowRight') go(1);
    else if (ids.length > 1 && e.key === 'ArrowLeft') go(-1);
  };
  const close = () => {
    window.removeEventListener('popstate', close); window.removeEventListener('keydown', key);
    el.classList.remove('viewer'); el.classList.add('viewer-out');   // n'est plus la visionneuse active, finit juste de s'effacer
    setTimeout(() => el.remove(), 180);
    syncFx();
  };
  window.addEventListener('keydown', key);
  history.pushState({ viewer: 1 }, '');
  window.addEventListener('popstate', close);
  el.addEventListener('click', e => {
    if (e.target.closest('.v-prev')) go(-1);
    else if (e.target.closest('.v-next')) go(1);
    else if (e.target.closest('.v-close') || (e.target === el && z === 1)) history.back();
  });
  // Molette (ordinateur)
  el.addEventListener('wheel', e => { e.preventDefault(); zoomAt(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); apply(); }, { passive: false });
  // Doigts : pincer pour zoomer, glisser pour déplacer ou changer de photo, double-tap
  const pts = new Map();
  let pinch = null, pan = null, lastTap = 0, swipeX = null;
  img.addEventListener('pointerdown', e => {
    img.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      pan = null; swipeX = null;
    } else if (pts.size === 1) {
      pan = { x: e.clientX, y: e.clientY, ox: x, oy: y };
      swipeX = z === 1 ? e.clientX : null;
      const now = Date.now();
      if (now - lastTap < 300) { zoomAt(z > 1 ? 1 : 2.5, e.clientX, e.clientY); apply(true); lastTap = 0; pan = null; swipeX = null; }
      else lastTap = now;
    }
  });
  img.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      zoomAt(pinch.z * d / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2);
      apply();
    } else if (pan && z > 1) {
      x = pan.ox + e.clientX - pan.x; y = pan.oy + e.clientY - pan.y;
      clamp(); apply();
    } else if (pan && swipeX != null) {
      // à taille normale, la photo suit le doigt : de côté pour changer, vers le bas pour fermer
      const dx = e.clientX - pan.x, dy = e.clientY - pan.y, down = dy > Math.abs(dx);
      img.style.transition = 'none';
      img.style.transform = down ? `translateY(${dy}px) scale(${1 - Math.min(.2, dy / 1500)})` : `translateX(${ids.length > 1 ? dx : dx * .25}px)`;
      el.style.backgroundColor = down ? `rgba(8, 6, 4, ${.96 - Math.min(.5, dy / 500)})` : '';
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (swipeX != null && pts.size === 0 && z === 1) {
      const dx = e.clientX - swipeX, dy = e.clientY - (pan?.y ?? e.clientY);
      const v = Math.hypot(dx, dy) / Math.max(1, Date.now() - lastTap);   // un geste vif suffit
      if (dy > Math.abs(dx) && (dy > 90 || (dy > 30 && v > .5))) { history.back(); return; }
      el.style.backgroundColor = '';
      if (ids.length > 1 && Math.abs(dx) > Math.abs(dy) && (Math.abs(dx) > 50 || (Math.abs(dx) > 25 && v > .5))) go(dx < 0 ? 1 : -1);
      else apply(true);
    }
    if (pts.size === 0) { pan = null; swipeX = null; }
  };
  img.addEventListener('pointerup', up);
  img.addEventListener('pointercancel', up);
  show();
}

/* ---------- Feuilles (fenêtres du bas) ---------- */
const sheets = [];
let closingResolve = null;

function openSheet(html, cls = '') {
  const bd = document.createElement('div');
  bd.className = 'sheet-backdrop';
  // .edge : iOS prend la couleur du haut de l'écran sur l'élément « fixed » posé tout en haut. Il garde l'ancienne couleur
  // si cet élément fait la taille de l'écran (la fenêtre) ; une bande mince, elle, est relue à chaque fois.
  bd.innerHTML = `<div class="sheet ${cls}" role="dialog" aria-modal="true">${html}</div><i class="edge" aria-hidden="true"></i>`;
  document.body.appendChild(bd);
  const sh = bd.firstElementChild;
  $$('input[placeholder]:not([aria-label])', sh).forEach(i => { if (!i.closest('.field')) i.setAttribute('aria-label', i.placeholder); });
  const h = $('h2', sh);
  if (h) sh.setAttribute('aria-label', h.textContent);
  bd._focus = document.activeElement;
  sh.tabIndex = -1; sh.focus({ preventScroll: true });
  reveal(bd, 'open');
  sheets.push(bd);
  statusColor();
  history.pushState({ sheet: sheets.length }, '');
  bd.addEventListener('click', e => {
    if (e.target === bd || e.target.closest('[data-close]')) closeSheet();
  });
  swipeToClose(sh);
  // rien ne défile derrière la fenêtre : seul un doigt posé sur une zone qui défile vraiment fait bouger quelque chose
  bd.addEventListener('touchmove', e => {
    if (!e.cancelable || e.target.closest('input, textarea, select')) return;
    for (let el = e.target; el && el !== bd; el = el.parentElement) {
      const s = getComputedStyle(el);
      if ((/auto|scroll/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) || (/auto|scroll/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 1)) return;
    }
    e.preventDefault();
  }, { passive: false });
  return sh;
}

// Glisser une fenêtre vers le bas pour la fermer
function swipeToClose(sh) {
  let y0 = null, x0 = 0, t0 = 0, dy = 0, base = 0, dragging = false, scroller = null;
  sh.addEventListener('touchstart', e => {
    y0 = null;
    if (e.touches.length > 1) return;
    if (e.target.closest('input, textarea, select, .picker-map, .photo-grid, .book-pick, .org-list, .pref-map')) return;
    scroller = e.target.closest('.sheet-body');
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = Date.now(); dy = 0; dragging = false;
  }, { passive: true });
  sh.addEventListener('touchmove', e => {
    if (y0 == null) return;
    const d = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0;
    if (!dragging) {
      if (d > 8 && d > Math.abs(dx) && (!scroller || scroller.scrollTop <= 0)) {
        dragging = true; t0 = Date.now();
        // attrapée en plein mouvement : on part d'où elle est, sans saut
        base = new DOMMatrixReadOnly(getComputedStyle(sh).transform).m42 - d;
      }
      else if (Math.abs(d) > 8 || Math.abs(dx) > 8) { y0 = null; return; }
      else return;
    }
    e.preventDefault();
    dy = Math.max(0, base + d);
    sh.style.transition = 'none';
    sh.style.transform = `translateY(${dy}px)`;
  }, { passive: false });
  sh.addEventListener('touchend', () => {
    if (!dragging) { y0 = null; return; }
    sh.style.transition = '';
    if (dy > 110 || (dy > 24 && dy / Math.max(1, Date.now() - t0) > 0.4)) { sh.style.transform = 'translateY(100%)'; closeSheet(); }
    else sh.style.transform = '';
    y0 = null; dragging = false;
  });
}

// Fiche d'un lieu : glisser vers la droite pour revenir
// Retour en glissant vers la droite. Si l'iPhone a déjà fait son propre retour (bord de l'écran),
// on ne recule pas une 2e fois — sinon on sautait une page (ex. fiche → carte au lieu de Profil).
function goBackOnce(from) {
  if (location.hash !== from) return;
  if (sessionStorage.getItem('nav')) history.back(); else location.hash = '#/explore';
}
function swipeBack(view) {
  let x0 = null, y0 = 0, dx = 0, t0 = 0, dragging = false, from = '', top = false;
  view.addEventListener('touchstart', e => {
    x0 = null; top = scrollY <= 0 && e.touches.length === 1; y0 = e.touches[0].clientY;
    if (e.touches.length > 1 || sheets.length || $('.viewer')) return;
    if (e.target.closest('input, textarea, select, .p-more, .pf-shelf')) return;
    // depuis le bord gauche, c'est l'iPhone qui fait son propre retour animé : on ne s'en mêle pas
    if (e.touches[0].clientX < 30) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; dragging = false; from = location.hash;
  }, { passive: true });
  view.addEventListener('touchmove', e => {
    const dy = e.touches[0].clientY - y0;
    // déjà tout en haut : tirer vers le bas ne décolle pas la page
    if (top && !dragging) { if (dy < 0) top = false; else if (e.cancelable && dy > Math.abs(e.touches[0].clientX - (x0 ?? e.touches[0].clientX))) { e.preventDefault(); if (dy > 10) x0 = null; return; } }
    if (x0 == null) return;
    const d = e.touches[0].clientX - x0;
    if (!dragging) {
      if (Math.abs(dy) > 10 || d < -10 || !e.cancelable) { x0 = null; return; }   // la page défile déjà : pas de retour
      if (d > Math.abs(dy)) e.preventDefault();   // dès le premier mouvement, sinon l'iPhone lance aussi le défilement vertical
      if (d > 12 && d > Math.abs(dy) * 1.5) { dragging = true; t0 = Date.now(); }
      else return;
    }
    if (e.cancelable) e.preventDefault();
    dx = Math.max(0, d);
    view.style.transition = 'none';
    view.style.transform = `translateX(${dx}px)`;
    view.style.opacity = String(1 - Math.min(0.4, dx / 800));
  }, { passive: false });
  const end = e => {
    if (!dragging) { x0 = null; return; }
    view.style.transition = `transform .2s ${EASE_OUT}, opacity .2s ${EASE_OUT}`;
    if (e.type === 'touchend' && (dx > 90 || (dx > 35 && dx / Math.max(1, Date.now() - t0) > 0.4))) {
      view.style.transform = 'translateX(100%)';
      setTimeout(() => {
        view.style.transition = 'none'; view.style.transform = ''; view.style.opacity = '';
        goBackOnce(from);
      }, 180);
    } else { view.style.transform = ''; view.style.opacity = ''; }
    x0 = null; dragging = false;
  };
  view.addEventListener('touchend', end);
  view.addEventListener('touchcancel', end);
}

async function closeAll() { while (sheets.length) await closeSheet(); }

function closeSheet() {
  return new Promise(res => {
    if (!sheets.length) return res();
    closingResolve = res;
    history.back();
  });
}

window.addEventListener('popstate', () => {
  if (!sheets.length || $('.viewer') || $('.editor')) return;
  const bd = sheets.pop();
  statusColor();
  bd._onClose?.();
  bd.classList.remove('open');
  if (bd.contains(document.activeElement) && !bd._focus?.matches?.('input, textarea')) bd._focus?.focus?.({ preventScroll: true });   // pas un champ : le clavier se rouvrirait
  setTimeout(() => bd.remove(), 280);
  if (closingResolve) { const r = closingResolve; closingResolve = null; r(); }
});

function ask(title, msg, buttons) {
  return new Promise(res => {
    let val = null;
    const sh = openSheet(`<div class="dialog-body"><h2>${esc(title)}</h2>${msg ? `<p>${msg}</p>` : ''}
      <div class="btn-col">${buttons.map((b, i) => `<button class="btn ${b.cls || 'primary'}" data-i="${i}">${esc(b.label)}</button>`).join('')}
      <button class="btn ghost" data-close>Annuler</button></div></div>`, 'dialog');
    sh.parentElement._onClose = () => res(val);
    sh.addEventListener('click', e => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      val = buttons[+b.dataset.i].value;
      closeSheet();
    });
  });
}

/* ---------- Recherche de lieu (OpenStreetMap / Nominatim) ---------- */
const NOMI = 'https://nominatim.openstreetmap.org';

function guessKind(r) {
  const n = [r.name, r.display_name, ...Object.values(r.namedetails || {})].join(' ');
  if (/神社|大社|神宮|稲荷|八幡宮|天満宮|shrine|jinja|jingu|jingū|taisha|sanctuaire/i.test(n)) return 'jinja';
  if (/寺|院|temple|-ji\b|dera\b|tera\b/i.test(n)) return 'tera';
  return '';
}

const romanCity = s => isCJK(s) ? '' : cleanCity(s);
const BUILDING = /^(本殿|本堂|拝殿|社務所|寺務所|本宮)$/;   // un bâtiment du temple, pas le temple
const whereTxt = r => [r.name ? r.nameJp : '', place(r) || (r.fromWd ? '' : r.address)].filter(Boolean).map(esc).join(' · ');
function parsePlace(r) {
  const a = r.address || {}, nd = r.namedetails || {};
  const iso = a['ISO3166-2-lvl4'] || a['ISO3166-2-lvl3'] || '';
  let prefecture = '';
  const m = iso.match(/^JP-(\d\d)$/);
  if (m) prefecture = PREFECTURES[+m[1] - 1]?.fr || '';
  if (!prefecture) prefecture = matchPrefecture([a.province, a.state, r.display_name].join(' '));
  const cjk = s => /[぀-ヿ一-鿿]/.test(s || '');
  const nameJp = nd['name:ja'] || (cjk(nd.name) ? nd.name : '') || (cjk(r.name) ? r.name : '');
  const name = romajiOf([nd['name:ja-Latn'], nd['name:ja_rm'], nd['name:en'], nd['name:fr'], nd.name, r.name], nameJp, nd['name:ja-Hira'] || nd['name:ja_kana'] || nd['name:ja-Kana']);
  return {
    lat: +r.lat, lng: +r.lon,
    name, nameJp, prefecture,
    city: romanCity(a.city || a.town || a.village || a.municipality || a.county),
    kind: guessKind(r),
    label: name || nameJp || r.name || r.display_name.split(',')[0],
    address: r.display_name,
    // Lien vers la fiche Wikidata / Commons de CE lieu précis (sert à trouver sa photo)
    wikidata: /^Q\d+$/.test(r.extratags?.wikidata || '') ? r.extratags.wikidata : '',
    commons: /^File:/i.test(r.extratags?.wikimedia_commons || '') ? r.extratags.wikimedia_commons : '',
    religion: r.extratags?.religion || '',
    isWorship: ['place_of_worship', 'religious', 'shrine', 'temple'].includes(r.type) || !!r.extratags?.religion,
  };
}

const NOT_TEMPLE = /^(highway|railway|leisure|shop|office|healthcare|public_transport|aeroway|waterway|natural|landuse|boundary|place|craft|emergency|power|man_made)$/;
const isTempleHit = r => {
  if (['place_of_worship', 'shrine', 'temple', 'religious'].includes(r.type) || r.extratags?.religion) return true;
  if (r.category === 'amenity' || NOT_TEMPLE.test(r.category || '')) return false;
  return !!guessKind(r);
};

async function searchPlace(q, { worship = false, near = null } = {}) {
  const url = `${NOMI}/search?format=jsonv2&addressdetails=1&namedetails=1&extratags=1&limit=${worship ? 40 : 8}&countrycodes=jp&accept-language=fr&q=${encodeURIComponent(q)}${near ? `&bounded=1&viewbox=${near.lng - 0.01},${near.lat + 0.01},${near.lng + 0.01},${near.lat - 0.01}` : ''}`;
  const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('search');
  let list = await r.json();
  if (worship) list = list.filter(isTempleHit).slice(0, 10);
  return list.map(parsePlace).filter(p => !worship || !BUILDING.test(p.nameJp));
}

// Photon (même carte OpenStreetMap) : accepte un début de nom, une faute de frappe, avec ou sans tiret.
// Les noms complets (japonais, romaji) sont ensuite lus chez Nominatim.
async function searchFuzzy(q) {
  const r = await fetch(`https://photon.komoot.io/api/?limit=20&lang=en&bbox=122,24,146,46&osm_tag=amenity:place_of_worship&q=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('photon');
  return lookupOSM(((await r.json()).features || []).map(f => f.properties.osm_type + f.properties.osm_id));
}
// Fiches complètes (noms japonais, romaji, préfecture) chez Nominatim, dans l'ordre donné
async function lookupOSM(ids) {
  if (!ids.length) return [];
  const l = await fetch(`${NOMI}/lookup?format=jsonv2&addressdetails=1&namedetails=1&extratags=1&accept-language=fr&osm_ids=${ids.join(',')}`, { signal: AbortSignal.timeout(8000) });
  if (!l.ok) throw new Error('lookup');
  const at = x => ids.indexOf(x.osm_type[0].toUpperCase() + x.osm_id);
  return (await l.json()).filter(x => x.address?.country_code === 'jp').sort((x, y) => at(x) - at(y)).map(parsePlace).filter(p => !BUILDING.test(p.nameJp));
}

// Wikidata : connaît les temples et sanctuaires par leur nom (toutes écritures) et par leur ville
const WD = 'https://www.wikidata.org/w/api.php';
const WD_SHRINE = ['Q845945'], WD_TEMPLE = ['Q5393308', 'Q44539', 'Q160742'];
async function searchWikidata(q) {
  const one = async extra => {
    const r = await fetch(`${WD}?action=query&list=search&srlimit=25&format=json&origin=*&srsearch=${encodeURIComponent(`${q} haswbstatement:P17=Q17 ${extra}`)}`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('wd');
    return ((await r.json()).query?.search || []).map(x => x.title);
  };
  // par début de nom (« kiyomi »), en plus des mots entiers
  const start = async () => {
    const r = await fetch(`${WD}?action=wbsearchentities&format=json&origin=*&language=en&limit=12&search=${encodeURIComponent(q)}`, { signal: AbortSignal.timeout(8000) });
    return r.ok ? ((await r.json()).search || []).map(x => x.id) : [];
  };
  const types = [...WD_SHRINE, ...WD_TEMPLE].map(x => `P31=${x}`).join('|');
  const [a, b, c] = await Promise.all([one(`haswbstatement:${types}`), one('').catch(() => []), start().catch(() => [])]);
  return wdPlaces([...new Set([...a.slice(0, 20), ...c, ...b])].filter(x => /^Q\d+$/.test(x)).slice(0, 45));
}
// Lieux connus seulement en kanji : leur lecture vient de Wikidata (nom anglais ou lecture en kana), quand le lieu y est.
// Rien n'est inventé : sans fiche au même endroit, le nom reste en kanji.
// Lieux sans lien Wikidata (souvent ceux d'OpenStreetMap) : la même fiche donne aussi le lien vers la photo du lieu
async function romajiFor(list) {
  const ids = (await Promise.all(list.map(p => fetch(`${WD}?action=wbsearchentities&format=json&origin=*&language=ja&uselang=ja&type=item&limit=5&search=${encodeURIComponent(p.nameJp)}`, { signal: AbortSignal.timeout(8000) })
    .then(r => r.ok ? r.json() : {}).then(j => (j.search || []).map(x => x.id)).catch(() => [])))).flat();
  const uniq = [...new Set(ids)], parts = [];
  for (let i = 0; i < uniq.length; i += 50) parts.push(uniq.slice(i, i + 50));   // Wikidata : 50 fiches par demande
  const found = (await Promise.all(parts.map(c => wdPlaces(c).catch(() => [])))).flat();
  let n = 0;
  for (const p of list) {
    // même nom, ou nom court de la fiche (知恩寺 pour 百万遍知恩寺) au même endroit
    const a = (p.nameJp || '').replace(/\s/g, ''), near = w => kmBetween(w, p);
    const w = found.find(w => { const b = (w.nameJp || '').replace(/\s/g, ''); return b && (b === a ? near(w) < 1 : b.length >= 2 && (a.includes(b) || b.includes(a)) && near(w) < 0.5); });
    if (!w) continue;
    if (!p.wikidata && !p.commons) { p.wikidata = w.wikidata; p.commons = w.commons; }
    if (w.name && !isCJK(w.name) && (!p.name || p.guessed)) { p.name = w.name; p.guessed = false; n++; }
  }
  return n;
}
// Petits lieux absents de Wikidata : lus kanji par kanji avec une table de lectures (100 Ko, chargée une fois, sur le téléphone)
let yomiP = null;
const yomi = () => yomiP ||= import('./onyomi.js').then(m => [m.ON, m.KUN].map(t => new Map([...t.matchAll(/(.)([a-z]+)/gu)].map(x => [x[1], x[2]]))));
async function readingsFor(list) {
  const [on, kun] = await yomi();
  let n = 0;
  for (const p of list) {
    const name = readName(p.nameJp, on, kun);
    if (name && (!p.name || p.guessed)) { p.name = name; p.guessed = true; n++; }
  }
  return n;
}
async function wdPlaces(ids) {
  if (!ids.length) return [];
  const r = await fetch(`${WD}?action=wbgetentities&props=labels|descriptions|claims|sitelinks&languages=fr|en|ja&format=json&origin=*&ids=${ids.join('|')}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('wd');
  const ents = (await r.json()).entities || {};
  const out = [];
  for (const id of ids) {
    const e = ents[id]; if (!e) continue;
    const c = e.claims || {}, co = c.P625?.[0]?.mainsnak?.datavalue?.value;
    if (!co || co.latitude < 24 || co.latitude > 46 || co.longitude < 122 || co.longitude > 146) continue;
    const p31 = (c.P31 || []).map(x => x.mainsnak?.datavalue?.value?.id);
    const L = k => e.labels?.[k]?.value || '', D = e.descriptions?.fr?.value || e.descriptions?.en?.value || '';
    const nameJp = L('ja'), name = romajiOf([L('en'), L('fr')], nameJp, c.P1814?.[0]?.mainsnak?.datavalue?.value);
    // gares, stades, musées… qui portent le nom d'un temple
    if (!p31.some(x => WD_SHRINE.includes(x) || WD_TEMPLE.includes(x)) && (!/(寺|院|堂|社|宮|稲荷|不動尊?|大師|観音|明神|大仏|塔)$/.test(nameJp) || /[病学]院$/.test(nameJp))) continue;
    let kind = p31.some(x => WD_SHRINE.includes(x)) ? 'jinja' : p31.some(x => WD_TEMPLE.includes(x)) ? 'tera' : guessKind({ name: [name, nameJp, D].join(' ') });
    if (!kind) continue;
    const img = c.P18?.[0]?.mainsnak?.datavalue?.value;
    out.push({ lat: co.latitude, lng: co.longitude, name: name || nameJp, nameJp, prefecture: matchPrefecture(D), city: '', zone: c.P131?.[0]?.mainsnak?.datavalue?.value?.id, kind, label: name || nameJp,
      address: deMacron(D), wikidata: id, commons: img ? 'File:' + img : '', isWorship: true, fromWd: true, fame: Object.keys(e.sitelinks || {}).length });
  }
  // ville ou préfecture de chaque lieu, pour distinguer ceux qui ont le même nom
  const zones = [...new Set(out.map(p => p.zone).filter(Boolean))].slice(0, 50);
  if (zones.length) try {
    const z = (await (await fetch(`${WD}?action=wbgetentities&props=labels&languages=en&format=json&origin=*&ids=${zones.join('|')}`, { signal: AbortSignal.timeout(6000) })).json()).entities || {};
    for (const p of out) {
      const l = z[p.zone]?.labels?.en?.value || '', pref = /prefecture$|^Tokyo$|^Hokkaido$/i.test(deMacron(l)) ? matchPrefecture(l) : '';
      if (pref) p.prefecture ||= pref; else p.city = deMacron(l).replace(/(-(ku|shi|cho|machi|mura|son)| Ward| City)$/, '');
    }
  } catch {}
  return out;
}
const kmTxt = d => d < 1 ? `${Math.max(10, Math.round(d * 100) * 10)} m` : `${d.toLocaleString(LOC, { maximumFractionDigits: 1 })} km`;

// Nom copié depuis Google : souvent romaji et kanji ensemble (« Kiyomizu-dera 清水寺 »).
// Chaque morceau est cherché à part : il suffit qu'un des deux soit reconnu.
const CJK_RUN = /[぀-ヿ一-鿿々〆ヶ]+/g;
function queryParts(q) {
  const jp = (q.match(CJK_RUN) || []).join('');
  const la = q.replace(CJK_RUN, ' ').replace(/[()（）「」『』【】\[\],、・|·]/g, ' ').replace(/\b(temple|shrine|sanctuaire)\b/gi, ' ').replace(/\s+/g, ' ').trim();
  const parts = [...new Set([la, jp].filter(s => normName(s).length >= 2))];
  return parts.length ? parts : [q.trim()];
}
async function searchOne(q) {
  const rs = await Promise.allSettled([searchPlace(q, { worship: true }), searchFuzzy(q), searchWikidata(q)]);
  if (rs.every(x => x.status === 'rejected')) throw new Error('search');
  return rs.flatMap(x => x.value || []);
}
// near : position de l'utilisateur, les temples de ce nom sont alors classés du plus proche au plus loin
async function searchTemples(q, near = null) {
  const parts = queryParts(q);
  const rs = await Promise.allSettled(parts.map(searchOne));
  if (rs.every(x => x.status === 'rejected')) throw new Error('search');
  const list = mergePlaces(rs.flatMap((x, part) => (x.value || []).map(p => ({ ...p, part }))));
  // d'abord ce qui correspond aux deux morceaux, puis les noms qui commencent par ce qui est tapé, puis ceux qui le contiennent ;
  // à égalité, le plus connu (pages Wikipédia) ou le plus proche
  const ks = parts.map(normName);
  const rank = p => { const ns = [normName(p.name), normName(p.nameJp)]; return ks.some(k => ns.some(n => n.startsWith(k))) ? 0 : ks.some(k => ns.some(n => n.includes(k))) ? 1 : 2; };
  if (near) list.forEach(p => { p.km = kmBetween(near, p); });
  const key = p => [-p.parts.size, near ? Math.min(rank(p), 1) : rank(p), near ? p.km : -(p.fame || 0)];
  return list.map((p, i) => [...key(p), i, p]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]).map(x => x[4]).slice(0, 25);
}

// Temples et sanctuaires autour d'une position (OpenStreetMap : Photon puis Nominatim), du plus proche au plus loin.
// La position est arrondie (~100 m) avant d'être envoyée, et n'est jamais gardée.
async function templesAround(at) {
  const lat = at.lat.toFixed(3), lng = at.lng.toFixed(3);
  const r = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}&radius=3&limit=50&osm_tag=amenity:place_of_worship`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('photon');
  const list = (await lookupOSM(((await r.json()).features || []).map(f => f.properties.osm_type + f.properties.osm_id)))
    .filter(p => (p.name || p.nameJp) && (/buddhist|shinto/.test(p.religion) || (!p.religion && p.kind)))   // pas les églises
    .map(p => ({ ...p, kind: p.religion === 'shinto' ? 'jinja' : p.religion === 'buddhist' ? 'tera' : p.kind, km: kmBetween(at, p) }));
  return mergePlaces(list.sort((a, b) => a.km - b.km)).slice(0, 30);
}
// Position demandée seulement quand on appuie sur « Autour de moi » : une seule lecture, rien n'est suivi ni enregistré
const myPosition = () => new Promise((res, rej) => {
  if (!navigator.geolocation) return rej(new Error('geo'));
  navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lng: p.coords.longitude }), rej, { enableHighAccuracy: false, timeout: 12000, maximumAge: 120000 });
});

// Lieux déjà enregistrés sous un nom traduit (« Pavillon de… ») ou sans nom japonais : on va chercher une fois la vraie
// lecture, au même endroit sur la carte. L'ancien nom reste dans nameBefore.
let naming = false;
async function fixNames() {
  if (naming || !navigator.onLine) return;
  naming = true;
  let changed = false;
  try {
    for (const t of S.temples.filter(x => !x.romajiTried && hasLL(x) && (isForeign(x.name) || !x.nameJp))) {
      const near = p => p && Math.abs(p.lat - t.lat) < 0.004 && Math.abs(p.lng - t.lng) < 0.004 && p.nameJp && !BUILDING.test(p.nameJp) && (p.isWorship || p.nameJp === t.nameJp);
      let found;
      try {
        const list = t.nameJp ? await searchPlace(t.nameJp, { near: t }) : [await reversePlace(t.lat, t.lng)];
        found = list.filter(near).find(p => p.name);
        if (!found && t.wikidata) found = (await wdPlaces([t.wikidata])).find(p => near(p) && p.name);
      } catch { continue; }                          // pas de réponse : on réessaiera au prochain lancement
      await new Promise(r => setTimeout(r, 1200));   // Nominatim : une demande par seconde
      const cur = await db.get('temples', t.id);
      if (!cur || cur.name !== t.name) continue;
      cur.romajiTried = true;
      if (found && isForeign(cur.name)) { cur.nameBefore ??= cur.name; cur.name = found.name; cur.nameJp = found.nameJp; }
      else if (found && !cur.nameJp) cur.nameJp = found.nameJp;
      await db.put('temples', cur);
      changed = true;
    }
  } finally { naming = false; }
  if (changed) { await load(true); if (!sheets.length) render(); }
}

async function reversePlace(lat, lng) {
  const url = `${NOMI}/reverse?format=jsonv2&addressdetails=1&namedetails=1&extratags=1&zoom=18&accept-language=fr&lat=${lat}&lon=${lng}`;
  const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('reverse');
  const j = await r.json();
  return j && !j.error ? parsePlace(j) : null;
}

/* ---------- Photo du temple (Wikimedia Commons) ----------
   On n'utilise que la photo officiellement liée au lieu choisi dans OpenStreetMap
   (son identifiant Wikidata ou Commons), jamais une recherche par nom :
   la photo correspond donc forcément au bon temple. */
const stripHtml = h => { const d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent.trim(); };

async function findTemplePhoto({ wikidata, commons }) {
  let file = commons ? commons.replace(/^File:/i, '') : '';
  if (!file && wikidata) {
    const r = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetclaims&entity=${wikidata}&property=P18&format=json&origin=*`);
    const j = await r.json();
    file = j.claims?.P18?.[0]?.mainsnak?.datavalue?.value || '';
  }
  if (!file) return null;
  const r = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent('File:' + file)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1400&format=json&origin=*`);
  const j = await r.json();
  const info = Object.values(j.query?.pages || {})[0]?.imageinfo?.[0];
  if (!info?.thumburl) return null;
  const img = await fetch(info.thumburl);
  if (!img.ok) return null;
  const blob = await compress(await img.blob());
  const md = info.extmetadata || {};
  return {
    blob,
    credit: {
      author: stripHtml(md.Artist?.value).slice(0, 80),
      license: stripHtml(md.LicenseShortName?.value),
      url: info.descriptionurl,
    },
  };
}

// Pour les temples importés avec un identifiant Wikidata mais sans photo
let filling = false;
async function autoFillPhotos() {
  if (filling || !navigator.onLine) return;
  filling = true;
  try {
    for (const t of S.temples.filter(x => !x.photoId && x.wikidata && !x.photoTried)) {
      let found = null;
      try { found = await findTemplePhoto({ wikidata: t.wikidata }); } catch { continue; }
      const cur = await db.get('temples', t.id);
      if (!cur || cur.photoId) continue;
      cur.photoTried = true;
      if (found) {
        cur.photoId = db.uid();
        cur.photoCredit = found.credit;
        await db.put('photos', { id: cur.photoId, blob: found.blob, createdAt: Date.now() }); forgetPhoto(cur.photoId);
      }
      await db.put('temples', cur);
      await load();
      if (!sheets.length) render();
    }
  } finally { filling = false; }
}

/* ---------- Carte ---------- */
let map = null, fitted = false;
// Fond de carte : OpenFreeMap (vectoriel), allégé, noms en français, avec relief
const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const DEM_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const FALLBACK_TILES = 'https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png';
const JAPAN = [[30.8, 129.4], [45.6, 145.9]];
const JAPAN_LIMITS = [[23.5, 121.5], [46.5, 150.5]];

// Couleurs du fond de carte pour chaque thème
const MAP_PAL = {
  okinawa: { bg: '#f4f1e4', water: '#7fd9d2', wood: '#bfe6b0', grass: '#d4efc6', res: '#eef3ea', mw: '#ffb08a', mwc: '#ff5a6e', road: '#ffffff', roadc: '#d6ece6',
    label: '#123a3a', halo: 'rgba(255,255,255,.92)', shadow: '#4f7f7c', light: '#ffffff', accent: '#a8d4cc', relief: [0.4, 0.34, 0.12] },
  fujisan: { bg: '#eef2f6', water: '#a9cce4', wood: '#cfdcc4', grass: '#dfe7d6', res: '#eceff2', mw: '#f2c4a0', mwc: '#e2703a', road: '#ffffff', roadc: '#d3dde8',
    label: '#1c2a3c', halo: 'rgba(255,255,255,.92)', shadow: '#5f7186', light: '#ffffff', accent: '#b0bfcf', relief: [0.4, 0.34, 0.12] },
  sumie: { bg: '#f3eee3', water: '#d9dcd8', wood: '#e1e0d4', grass: '#e9e7dc', res: '#efeadf', mw: '#d8d0c0', mwc: '#a8a090', road: '#fbf8f1', roadc: '#dcd4c4',
    label: '#1b1916', halo: 'rgba(250,247,240,.95)', shadow: '#6d665c', light: '#ffffff', accent: '#bdb4a4', relief: [0.3, 0.26, 0.1] },
  ajisai: { bg: '#eef0f8', water: '#b8c6ee', wood: '#d2e2cc', grass: '#e0ebd8', res: '#eceef8', mw: '#c9b6f0', mwc: '#8f7bff', road: '#ffffff', roadc: '#d9ddf2',
    label: '#24283f', halo: 'rgba(255,255,255,.92)', shadow: '#6a6f92', light: '#ffffff', accent: '#b4b9d8', relief: [0.4, 0.34, 0.12] },
  hotaru: { bg: '#0a1f1f', water: '#061414', wood: '#102a20', grass: '#123022', res: '#0f2424', mw: '#6f9a3a', mwc: '#3a5a20', road: '#1d3a36', roadc: '#0f2826',
    label: '#d8f2c8', halo: 'rgba(7,26,28,.9)', shadow: '#000000', light: '#2a4a40', accent: '#142a28', relief: [0.5, 0.42, 0.15] },
  neo: { bg: '#0e0c1c', water: '#090818', wood: '#14122a', grass: '#15132c', res: '#141228', mw: '#ff3da8', mwc: '#8a1f5c', road: '#2c2752', roadc: '#1a1834',
    label: '#f3eaff', halo: 'rgba(10,10,22,.9)', shadow: '#000000', light: '#3a3070', accent: '#1a1830', relief: [0.5, 0.42, 0.15] },
  kitsune: { bg: '#0f1a38', water: '#0a1230', wood: '#152448', grass: '#17284c', res: '#142040', mw: '#8fd0ff', mwc: '#3a6aa8', road: '#26355e', roadc: '#18264a',
    label: '#f2f0e4', halo: 'rgba(11,20,48,.9)', shadow: '#000000', light: '#33447a', accent: '#1a2850', relief: [0.5, 0.42, 0.15] },
  yuyake: { bg: '#241c48', water: '#1a1440', wood: '#2c2050', grass: '#2e2252', res: '#2a1e4a', mw: '#ff8a5a', mwc: '#a04a3a', road: '#4a3a6a', roadc: '#2e2450',
    label: '#fff0e0', halo: 'rgba(30,24,68,.9)', shadow: '#000000', light: '#5a4a8a', accent: '#2e2452', relief: [0.5, 0.42, 0.15] },
  koi: { bg: '#e4f0e8', water: '#a8d4c4', wood: '#bcdcb8', grass: '#cfe6c8', res: '#e8f0ea', mw: '#ffb88a', mwc: '#ff6a2a', road: '#ffffff', roadc: '#cfe2d6',
    label: '#163024', halo: 'rgba(255,255,255,.92)', shadow: '#5a7a68', light: '#ffffff', accent: '#a8c8b4', relief: [0.4, 0.34, 0.12] },
  pachinko: { bg: '#1e1240', water: '#140a30', wood: '#24164a', grass: '#26184c', res: '#22144a', mw: '#ff3a8a', mwc: '#8a1f5c', road: '#3e2a70', roadc: '#2a1a52',
    label: '#fff3e0', halo: 'rgba(26,14,54,.9)', shadow: '#000000', light: '#5a3a9a', accent: '#2a1a50', relief: [0.5, 0.42, 0.15] },
  tanabata: { bg: '#16123a', water: '#0e0b2c', wood: '#1c1846', grass: '#1e1a4a', res: '#1a1642', mw: '#ff8ac0', mwc: '#8a3a6a', road: '#33296a', roadc: '#211c50',
    label: '#f6f0ff', halo: 'rgba(18,14,46,.9)', shadow: '#000000', light: '#40368a', accent: '#211c50', relief: [0.5, 0.42, 0.15] },

  washi: { bg: '#f1ebdf', water: '#bcd5e3', wood: '#d6e2c6', grass: '#dfe8d1', res: '#e9e2d4', mw: '#f1d49a', mwc: '#dfc086', road: '#fffdf8', roadc: '#e0d6c4',
    label: '#4a3f35', halo: 'rgba(255,253,248,.92)', shadow: '#6f655a', light: '#ffffff', accent: '#8c8174', relief: [0.42, 0.36, 0.12] },
  matsuri: { bg: '#1d0d33', water: '#120a3a', wood: '#24183e', grass: '#261a40', res: '#2a1546', mw: '#ff6a2b', mwc: '#9a3a1a', road: '#3e2160', roadc: '#2a1548',
    label: '#ffe6c2', halo: 'rgba(26,11,46,.9)', shadow: '#000000', light: '#5a2f80', accent: '#2c1648', relief: [0.5, 0.42, 0.15] },
  sakura: { bg: '#fbf0f2', water: '#c9e1ef', wood: '#e4ecd8', grass: '#ecf1e2', res: '#f6e8ec', mw: '#f4b8ca', mwc: '#e597ae', road: '#fffafb', roadc: '#efd8df',
    label: '#5a3546', halo: 'rgba(255,250,252,.92)', shadow: '#8a6a78', light: '#ffffff', accent: '#c9a6b4', relief: [0.32, 0.28, 0.1] },
  natsu: { bg: '#e8f3df', water: '#9ed3ea', wood: '#a9d891', grass: '#c3e6ad', res: '#eaf2e4', mw: '#f6dc7a', mwc: '#e2bd3c', road: '#ffffff', roadc: '#cde0c4',
    label: '#1d3a26', halo: 'rgba(255,255,255,.92)', shadow: '#4f6d5a', light: '#ffffff', accent: '#a9c79a', relief: [0.42, 0.34, 0.12] },
  aki: { bg: '#2e1b12', water: '#1d1a22', wood: '#4a2414', grass: '#4d2e16', res: '#362117', mw: '#ea5f2a', mwc: '#8a3417', road: '#5a3826', roadc: '#3a2318',
    label: '#fbe2c6', halo: 'rgba(42,23,15,.9)', shadow: '#000000', light: '#6b4430', accent: '#3d2519', relief: [0.5, 0.42, 0.15] },
  fuyu: { bg: '#f1f5fa', water: '#b9cfe4', wood: '#e8eef4', grass: '#f0f4f8', res: '#eaeff5', mw: '#d6dfea', mwc: '#b8c6d6', road: '#ffffff', roadc: '#d6e0ea',
    label: '#2c3e52', halo: 'rgba(255,255,255,.95)', shadow: '#6b7f94', light: '#ffffff', accent: '#b4c2d2', relief: [0.4, 0.34, 0.12] },
  biei: { bg: '#f4f0f6', water: '#b9c6e6', wood: '#e4e2ee', grass: '#eeecf4', res: '#f0ecf2', mw: '#f2b8c6', mwc: '#c8506a', road: '#ffffff', roadc: '#dcd6e6',
    label: '#3c3f6e', halo: 'rgba(255,255,255,.92)', shadow: '#7a7a9e', light: '#ffffff', accent: '#c4bcd6', relief: [0.4, 0.34, 0.12] },
  juhyo: { bg: '#101c3c', water: '#0a1430', wood: '#16244a', grass: '#18284e', res: '#142044', mw: '#9fc4ff', mwc: '#4a6aa8', road: '#28386a', roadc: '#1a284c',
    label: '#f2f5ff', halo: 'rgba(11,20,48,.9)', shadow: '#000000', light: '#34467e', accent: '#1a2850', relief: [0.5, 0.42, 0.15] },
  arashiyama: { bg: '#eef4e2', water: '#a9d3c4', wood: '#a8cc8a', grass: '#c6e0ac', res: '#eef2e4', mw: '#e8b08a', mwc: '#b8442e', road: '#ffffff', roadc: '#d4e2c2',
    label: '#1f3a1a', halo: 'rgba(255,255,255,.92)', shadow: '#5a7a4e', light: '#ffffff', accent: '#a8c494', relief: [0.4, 0.34, 0.12] },
  kintsugi: { bg: '#0a1030', water: '#060a22', wood: '#141a44', grass: '#161c48', res: '#121840', mw: '#f0c870', mwc: '#a07a30', road: '#2a2a5a', roadc: '#1a1c46',
    label: '#fff0d0', halo: 'rgba(6,10,36,.9)', shadow: '#000000', light: '#3a3e7a', accent: '#1a1e4e', relief: [0.5, 0.42, 0.15] },
  tottori: { bg: '#1c163e', water: '#120e30', wood: '#2a1e46', grass: '#2c2048', res: '#241a42', mw: '#ffa070', mwc: '#a0503a', road: '#45306a', roadc: '#2a1e4e',
    label: '#fff0e0', halo: 'rgba(22,18,58,.9)', shadow: '#000000', light: '#5a3e7e', accent: '#2a1e4e', relief: [0.5, 0.42, 0.15] },
  iya: { bg: '#e8f1ee', water: '#7cc8b8', wood: '#a8c8b4', grass: '#c4dccc', res: '#eaf0ec', mw: '#e8a07a', mwc: '#c0472e', road: '#ffffff', roadc: '#cfe0d6',
    label: '#1f4436', halo: 'rgba(255,255,255,.92)', shadow: '#5a7a6c', light: '#ffffff', accent: '#a4c2b4', relief: [0.4, 0.34, 0.12] },
  sakurajima: { bg: '#160c14', water: '#0c0610', wood: '#20121a', grass: '#22141c', res: '#1c1018', mw: '#ff7a3a', mwc: '#8a3a1a', road: '#3a2028', roadc: '#24141c',
    label: '#ffe6d2', halo: 'rgba(18,8,16,.9)', shadow: '#000000', light: '#4a2a30', accent: '#24141c', relief: [0.5, 0.42, 0.15] },
};
// cartes reprises des thèmes voisins
MAP_PAL.yozakura = { ...MAP_PAL.tanabata, mw: '#ff9ec4', mwc: '#a04a70' };
MAP_PAL.kinpaku = { ...MAP_PAL.washi, water: '#9cc6c8', mw: '#e8806a', mwc: '#c9242f' };
MAP_PAL.toro = { ...MAP_PAL.yuyake, mw: '#ffb765' };
MAP_PAL.fujidana = { ...MAP_PAL.ajisai, mw: '#b89ae8', mwc: '#7a5cc8' };

function softenStyle(st, P) {
  // ponts et tunnels sont dessinés par les calques « road_ » : moitié moins de calques à calculer à chaque image
  const drop = /^bridge_|^tunnel_|building-3d|highway-shield|road_shield|one_way|hatching|highway-name-path|poi_r20|poi_r7/;
  const noBrunnel = f => Array.isArray(f) && f[0] === 'all' ? f.filter(c => !JSON.stringify(c).includes('"brunnel"')) : f;
  const roadPlain = /trunk_primary|secondary_tertiary|minor|street|service|link/;
  st.layers = st.layers.filter(l => !drop.test(l.id)).map(l => {
    const id = l.id;
    if (/^road_/.test(id)) l.filter = noBrunnel(l.filter);
    let mz = l.minzoom || 0;
    if (/service_track|path_pedestrian|street|_link|minor/.test(id)) mz = Math.max(mz, 13);
    else if (/secondary_tertiary/.test(id)) mz = Math.max(mz, 11);
    else if (/trunk_primary/.test(id)) mz = Math.max(mz, 7);
    else if (/rail/.test(id)) mz = Math.max(mz, 11);
    if (/^landuse_(?!residential)/.test(id) || /aeroway/.test(id)) mz = Math.max(mz, 12);
    if (id === 'landuse_residential') mz = Math.max(mz, 10);
    if (id === 'label_village') mz = 11;
    if (id === 'label_other') mz = 15;
    if (id === 'label_town') mz = 8;
    if (id === 'poi_transit') mz = 15;
    if (mz) l.minzoom = mz;
    const p = l.paint = l.paint || {};
    if (id === 'background') p['background-color'] = P.bg;
    if (id === 'natural_earth') p['raster-opacity'] = THEMES[theme].dark ? 0.15 : 0.6;
    if (id === 'water') p['fill-color'] = P.water;
    if (/^waterway/.test(id) && l.type === 'line') p['line-color'] = P.water;
    if (id === 'landcover_wood') { p['fill-color'] = P.wood; p['fill-opacity'] = 0.7; }
    if (id === 'landcover_grass' || id === 'park') { p['fill-color'] = P.grass; p['fill-opacity'] = 0.7; }
    if (/^landcover_(ice|sand|wetland)/.test(id)) { p['fill-color'] = P.grass; p['fill-opacity'] = 0.4; }
    if (/^landuse_/.test(id)) { p['fill-color'] = P.res; p['fill-opacity'] = 0.6; }
    if (id === 'park_outline') l.layout = { ...(l.layout || {}), visibility: 'none' };
    if (id === 'building') { p['fill-color'] = P.res; p['fill-outline-color'] = P.roadc; }
    if (l.type === 'line' && /motorway/.test(id)) p['line-color'] = /casing/.test(id) ? P.mwc : P.mw;
    else if (l.type === 'line' && roadPlain.test(id)) p['line-color'] = /casing/.test(id) ? P.roadc : P.road;
    if (/^boundary/.test(id)) p['line-color'] = P.label;
    if (l.layout && l.layout['text-field']) {
      l.layout['text-field'] = ['coalesce', ['get', 'name:fr'], ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']];
      p['text-color'] = P.label;
      p['text-halo-color'] = P.halo; p['text-halo-width'] = 1.4;
    }
    return l;
  });
  st.sources.dem = { type: 'raster-dem', tiles: [DEM_URL], encoding: 'terrarium', tileSize: 512, maxzoom: 11 };
  const i = st.layers.findIndex(l => l.id === 'water');
  const [r0, r1, r2] = P.relief;
  st.layers.splice(i, 0, {
    id: 'relief', type: 'hillshade', source: 'dem',
    paint: {
      'hillshade-exaggeration': ['interpolate', ['linear'], ['zoom'], 5, r0, 11, r1, 15, r2],
      'hillshade-shadow-color': P.shadow, 'hillshade-highlight-color': P.light,
      'hillshade-accent-color': P.accent, 'hillshade-illumination-direction': 315,
    },
  });
  return st;
}

let rawStyle = null, rawReady = null;
const themed = st => st && softenStyle(structuredClone(st), MAP_PAL[theme]);
function getStyle() {
  if (!rawStyle) rawStyle = fetch(STYLE_URL).then(r => { if (!r.ok) throw 0; return r.json(); }).then(st => rawReady = st).catch(() => { rawStyle = null; return null; });
  return rawStyle.then(themed);
}
if (S.mode === 'map') getStyle();   // demandé tout de suite, pendant que la bibliothèque de la carte arrive

const llb = b => [[b[0][1], b[0][0]], [b[1][1], b[1][0]]];   // [[lat,lng],[lat,lng]] -> [[lng,lat],[lng,lat]]
const blankStyle = () => ({ version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': MAP_PAL[theme].bg } }] });
const FALLBACK_STYLE = {
  version: 8,
  sources: { osm: { type: 'raster', tiles: ['a', 'b', 'c'].map(x => FALLBACK_TILES.replace('{s}', x)), tileSize: 256, maxzoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · OSM France' } },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};

const liveMaps = new Set();
function createMap(el, opts = {}) {
  const now = themed(rawReady);
  const m = new maplibregl.Map({
    container: el, style: now || blankStyle(), bounds: llb(JAPAN), maxBounds: llb(JAPAN_LIMITS),
    minZoom: 3, maxZoom: 18, dragRotate: false, pitchWithRotate: false, touchPitch: false,
    // fadeDuration à 0 forcerait le replacement de tous les noms à chaque image
    attributionControl: false, fadeDuration: 200, renderWorldCopies: false, refreshExpiredTiles: false, pixelRatio: Math.min(window.devicePixelRatio || 1, 2), ...opts,
  });
  m.touchZoomRotate.disableRotation();
  m.keyboard.disableRotation?.();
  m.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
  // Crédit fermé au départ : MapLibre ne l'ouvre tout seul que si « maplibregl-compact » manque
  const credit = $('.maplibregl-ctrl-attrib', m.getContainer());
  credit.classList.add('maplibregl-compact'); credit.classList.remove('maplibregl-compact-show'); credit.removeAttribute('open');
  liveMaps.add(m);
  m.on('remove', () => liveMaps.delete(m));
  m._theme = theme;
  if (!now) getStyle().then(style => m.setStyle(style || FALLBACK_STYLE, { diff: false }));
  return m;
}
// Changement de style : la carte cachée n'est recolorée qu'au moment où on y revient
function restyleMaps() {
  if (S.mode === 'map' && !$('.view-explore').hidden) liveMaps.forEach(m => {
    if (m._theme === theme) return;
    m._theme = theme;
    getStyle().then(style => { if (style) m.setStyle(style, { diff: false }); });
  });
}

// Zoom à partir duquel l'épingle complète s'affiche (sinon un simple point)
const PIN_Z = { 4: 6, 3: 7.5, 2: 9 }, PIN_FAR = 11;
const pinZoom = t => t.toat ? 0 : PIN_Z[t.rating || 0] ?? PIN_FAR;
const DOT_LAYERS = [...Object.values(PIN_Z), PIN_FAR].map(z => ({ id: `lieux-${z}`, z }));

// Les points sont dessinés par la carte elle-même (carte graphique), pas un élément HTML chacun
const dotData = () => ({ type: 'FeatureCollection', features: pins.map(p => ({ type: 'Feature', properties: { id: p.t.id, z: p.z }, geometry: { type: 'Point', coordinates: [p.t.lng, p.t.lat] } })) });
function addDots() {
  const css = getComputedStyle(document.documentElement), v = k => css.getPropertyValue(k).trim();
  map.addSource('lieux', { type: 'geojson', data: dotData() });
  for (const { id, z } of DOT_LAYERS) map.addLayer({ id, type: 'circle', source: 'lieux', maxzoom: z, filter: ['==', ['get', 'z'], z],
    paint: { 'circle-radius': 5, 'circle-color': v('--ink'), 'circle-stroke-width': 2, 'circle-stroke-color': v('--card') } });
}
function dotAt({ x, y }) {
  const layers = DOT_LAYERS.map(l => l.id).filter(id => map.getLayer(id));
  const hits = layers.length ? map.queryRenderedFeatures([[x - 14, y - 14], [x + 14, y + 14]], { layers }) : [];
  const far = f => { const p = map.project(f.geometry.coordinates); return Math.hypot(p.x - x, p.y - y); };
  return hits.sort((a, b) => far(a) - far(b))[0]?.properties.id;
}

function pinEl(t) {
  const d = document.createElement('div');
  d.className = `pin-wrap${t.toat ? ' is-toat' : ''}`;
  d.innerHTML = `<div class="pin"><span>${kindMark(t.kind)}</span></div>`;
  if (t.photoId) thumbURL(t.photoId, 160).then(u => {
    if (u) $('.pin', d).innerHTML = `<img src="${u}" alt="">`;
  });
  return d;
}

// Seules les épingles visibles (écran et un peu autour) existent dans la page
let pins = [], pinsAt = 0;
function updatePins(e) {
  if (!map || (e?.type === 'move' && performance.now() - pinsAt < 80)) return;
  pinsAt = performance.now();
  const z = map.getZoom(), b = map.getBounds(), w = b.getWest(), s = b.getSouth(), mx = (b.getEast() - w) * 0.3, my = (b.getNorth() - s) * 0.3;
  for (const p of pins) {
    const { lat, lng } = p.t, on = z >= p.z && lng > w - mx && lng < b.getEast() + mx && lat > s - my && lat < b.getNorth() + my;
    if (on === !!p.on) continue;
    p.on = on;
    if (on) (p.mk ||= pinMarker(p.t)).addTo(map); else p.mk.remove();
  }
}
function pinMarker(t) {
  const el = pinEl(t);
  el.title = t.name;
  el.addEventListener('click', e => { e.stopPropagation(); lastPinTap = Date.now(); pickTemple(t.id); });
  return new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([t.lng, t.lat]);
}

// Mêmes filtres que la liste (recherche, filtres, type d'achat)
// Un lieu touché : la carte s'en approche (jamais de recul si on est déjà plus près), au-dessus de sa carte de visite
function pickTemple(id) {
  const t = S.temples.find(x => x.id === id);
  if (t) map.flyTo({ center: [t.lng, t.lat], zoom: Math.max(map.getZoom(), 14), offset: [0, -40], duration: 900 });
  showPeek(id);
}
function mapTemples() {
  return filteredTemples().filter(t => hasLL(t) && (S.type === 'all' || t.items.includes(S.type)));
}

function boundsOf(ts) {
  const lats = ts.map(t => t.lat), lngs = ts.map(t => t.lng);
  return [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]];
}

function fitAll(animate = true) {
  if (!map) return;
  const ts = mapTemples();
  map.fitBounds(ts.length ? boundsOf(ts) : llb(JAPAN), { padding: { top: 150, bottom: 120, left: 40, right: 40 }, maxZoom: 13, duration: animate ? 600 : 0 });
}

// La bibliothèque de la carte arrive à côté : l'app s'ouvre sans l'attendre
let mapLibDone = !!window.maplibregl;
const mapLib = new Promise(res => {
  const s = document.getElementById('maplib'), end = () => { mapLibDone = true; res(); };
  if (mapLibDone || !s || document.readyState === 'complete') return end();
  s.addEventListener('load', end); s.addEventListener('error', end);
  window.addEventListener('load', end);
});
let lastPinTap = 0, markerSig = '', mapBox = '';
function fitMapBox() {
  const el = $('#map'), k = `${el.clientWidth}x${el.clientHeight}`;
  if (el.clientWidth && k !== mapBox) { mapBox = k; map.resize(); }
}
function renderMap() {
  const empty = $('#map-empty');
  if (!window.maplibregl && !mapLibDone) { mapLib.then(() => { if (S.view === 'explore' && S.mode === 'map') renderMap(); }); return; }
  if (!window.maplibregl) {
    empty.hidden = false;
    empty.innerHTML = `<p>La carte a besoin d'internet pour se charger la première fois.</p><button class="btn" data-action="reload">Réessayer</button>`;
    return;
  }
  if (!map) {
    map = createMap('map', { trackResize: false });   // sinon la carte est redessinée à chaque fois qu'on la cache
    map.on('click', e => { if (Date.now() - lastPinTap < 400) return; const id = dotAt(e.point); if (id) pickTemple(id); else hidePeek(); });
    map.on('style.load', addDots);
    map.on('move', updatePins); map.on('moveend', updatePins);
    addEventListener('resize', () => requestAnimationFrame(fitMapBox));
  }
  restyleMaps();
  requestAnimationFrame(fitMapBox);
  const ts = mapTemples();
  // épingles refaites seulement si quelque chose a changé (retour sur la carte immédiat)
  const sig = JSON.stringify(ts.map(t => [t.id, t.lat, t.lng, t.kind, t.photoId, t.toat, t.rating, t.name]));
  if (sig !== markerSig) {
    pins.forEach(p => p.mk?.remove());
    pins = ts.sort((a, b) => (a.toat ? 1 : 0) - (b.toat ? 1 : 0)).map(t => ({ t, z: pinZoom(t) }));
    map.getSource('lieux')?.setData(dotData());
    updatePins();
  }
  markerSig = sig;
  empty.hidden = !!S.temples.length;
  if (!S.temples.length) empty.innerHTML = `<p><span class="seal-lg">御朱印</span>Ta carte est vide.</p>`;

  if (S.focusPref) {
    const bnd = PREF_BOUNDS[prefIndex(S.focusPref) + 1];
    S.focusPref = null; fitted = true;
    if (bnd) requestAnimationFrame(() => map.fitBounds(llb(bnd), { padding: { top: 150, bottom: 100, left: 20, right: 20 }, duration: 0 }));
  } else if (S.focus) {
    const t = S.temples.find(x => x.id === S.focus);
    S.focus = null; fitted = true;
    if (t && hasLL(t)) { requestAnimationFrame(() => map.jumpTo({ center: [t.lng, t.lat], zoom: 14 })); showPeek(t.id); }
  } else if (!fitted && ts.length) { requestAnimationFrame(() => fitAll(false)); fitted = true; }
}

function showPeek(id) {
  const t = S.temples.find(x => x.id === id);
  if (!t) return;
  const i = info(t);
  const el = $('#peek');
  el.hidden = false;
  el.innerHTML = `
    <div class="peek-card${t.toat ? ' is-toat' : ''}" role="link" tabindex="0" data-go="#/t/${t.id}">
      ${i.cover ? `<div class="cover"><img data-photo="${i.cover}" alt=""></div>` : `<div class="cover cover-empty">${kindMark(t.kind)}</div>`}
      <div class="peek-main">
        <b class="peek-title">${esc(t.name)}</b>
        <span class="muted small">${esc(place(t))}</span>
        <div class="row">${stars(t.rating)}${t.toat ? toatBadge() : ''}</div>
        <div class="row tags"><span class="mini-tags">${itemChips(i.ps)}</span>${i.total ? `<span class="price">${yen(i.total)}</span>` : ''}</div>
      </div>
    </div>`;
  hydratePhotos(el);
}
function hidePeek() { const p = $('#peek'); if (p) p.hidden = true; }

function pickOnMap(start, kind) {
  return new Promise(res => {
    let result = null;
    const sh = openSheet(`
      <header class="sheet-head"><button class="icon-btn" data-close aria-label="Fermer">✕</button>
        <h2>Placer le lieu</h2><button class="btn small primary" data-ok>Valider</button></header>
      <div class="picker"><div class="picker-map"></div></div>`, 'full');
    if (!window.maplibregl) {
      $('.picker-map', sh).innerHTML = '<p class="pad">La carte n\'est pas disponible hors connexion.</p>';
      sh.parentElement._onClose = () => res(null);
      return;
    }
    const m = createMap($('.picker-map', sh));
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    const others = S.temples.filter(hasLL);
    if (start) m.jumpTo({ center: [start[1], start[0]], zoom: 15 });
    else if (map && S.temples.length) m.jumpTo({ center: map.getCenter(), zoom: Math.max(map.getZoom(), 5) });
    else if (others.length) m.jumpTo({ center: [others.at(-1).lng, others.at(-1).lat], zoom: 11 });
    let mk = null;
    const put = ll => {
      if (mk) mk.setLngLat(ll);
      else mk = new maplibregl.Marker({ element: pinEl({ kind }), anchor: 'bottom', draggable: true }).setLngLat(ll).addTo(m);
      $('[data-ok]', sh).disabled = false;
    };
    if (start) put([start[1], start[0]]);
    else $('[data-ok]', sh).disabled = true;
    m.on('click', e => put(e.lngLat));
    setTimeout(() => m.resize(), 300);
    $('[data-ok]', sh).addEventListener('click', () => {
      if (mk) { const p = mk.getLngLat(); result = { lat: p.lat, lng: p.lng }; }
      closeSheet();
    });
    sh.parentElement._onClose = () => { m.remove(); res(result); };
  });
}

/* ---------- Explorer : carte et liste, mêmes filtres ---------- */
function yearsPresent() {
  return [...new Set(S.purchases.map(p => (p.date || '').slice(0, 4)).filter(Boolean))].sort().reverse();
}

const SORTS = {
  recent: 'Date décroissante', old: 'Date croissante', rating: 'Note décroissante', rating_asc: 'Note croissante',
  spent: 'Prix décroissant', cheap: 'Prix croissant', name: 'Nom (A → Z)', pref: 'Préfecture (nord → sud)',
};

function filteredTemples() {
  const f = S.f, q = norm(f.q).trim();
  const list = S.temples.map(info).filter(t => {
    if (f.pref && t.prefecture !== f.pref) return false;
    if (f.city && t.city !== f.city) return false;
    if (f.kind && t.kind !== f.kind) return false;
    if (f.year && !t.ps.some(p => (p.date || '').startsWith(f.year))) return false;
    if (f.rating === 'toat' ? !t.toat : f.rating && (t.rating || 0) < +f.rating) return false;
    if (q) {
      const hay = norm([t.name, t.nameJp, t.city, t.prefecture, prefJa(t.prefecture), t.comment,
        ...t.ps.map(p => p.note), ...t.ps.map(p => ITEMS[p.item]?.label)].join(' '));
      if (!q.split(/\s+/).every(w => hay.includes(w))) return false;
    }
    return true;
  });
  const dateOf = t => t.lastDate || new Date(t.createdAt || 0).toISOString().slice(0, 10);
  const cmp = {
    recent: (a, b) => dateOf(b).localeCompare(dateOf(a)) || b.lastAt - a.lastAt,
    old: (a, b) => (a.firstDate || dateOf(a)).localeCompare(b.firstDate || dateOf(b)) || a.firstAt - b.firstAt,
    rating: (a, b) => (b.toat - a.toat) || ((b.rating || 0) - (a.rating || 0)) || dateOf(b).localeCompare(dateOf(a)),
    rating_asc: (a, b) => (a.toat - b.toat) || ((a.rating || 0) - (b.rating || 0)) || dateOf(b).localeCompare(dateOf(a)),
    spent: (a, b) => b.total - a.total,
    cheap: (a, b) => a.total - b.total,
    name: (a, b) => a.name.localeCompare(b.name, 'fr'),
    pref: (a, b) => prefIndex(a.prefecture) - prefIndex(b.prefecture) || a.name.localeCompare(b.name, 'fr'),
  }[S.sort] || (() => 0);
  return list.sort(cmp);
}

function activeFilterCount() {
  return ['pref', 'city', 'kind', 'year', 'rating'].filter(k => S.f[k]).length;
}

// Une seule fenêtre de filtres, utilisée par la carte et la liste
function filterSheet() {
  const draw = () => {
    const f = S.f, n = filteredTemples().length;
    const prefs = [...new Set(S.temples.map(t => t.prefecture).filter(Boolean))].sort((a, b) => prefIndex(a) - prefIndex(b));
    const cities = [...new Set(S.temples.filter(t => !f.pref || t.prefecture === f.pref).map(t => t.city).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
    const chip = (k, v, label) => `<button type="button" class="fchip${String(f[k]) === String(v) ? ' on' : ''}" data-k="${k}" data-v="${esc(v)}">${label}</button>`;
    const opt = (v, label, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(label)}</option>`;
    return `
      <header class="sheet-head"><button class="icon-btn" data-close aria-label="Fermer">✕</button><h2>Filtres</h2>
        <button class="btn small ghost" data-reset>Effacer</button></header>
      <div class="sheet-body filters-body">
        <div class="fgroup"><span class="flabel">Note</span><div class="fchips">
          ${chip('rating', '', 'Toutes')}${[1, 2, 3, 4].map(n => chip('rating', n, `${'★'.repeat(n)}<small>+</small>`)).join('')}${chip('rating', 'toat', '✦ TOAT')}</div></div>
        <div class="fgroup"><span class="flabel">Lieu</span><div class="fchips">
          ${chip('kind', '', 'Tous')}${chip('kind', 'tera', '<i>寺</i> Temples')}${chip('kind', 'jinja', '<i>社</i> Sanctuaires')}</div></div>
        <div class="fgroup grid2">
          <label class="field"><span class="flabel">Préfecture</span><select data-sel="pref">${opt('', 'Toutes', f.pref)}${prefs.map(p => opt(p, p, f.pref)).join('')}</select></label>
          <label class="field"><span class="flabel">Ville</span><select data-sel="city">${opt('', 'Toutes', f.city)}${cities.map(c => opt(c, c, f.city)).join('')}</select></label>
        </div>
        <div class="fgroup"><span class="flabel">Année</span><div class="fchips">${chip('year', '', 'Toutes')}${yearsPresent().map(y => chip('year', y, y)).join('')}</div></div>
      </div>
      <footer class="sheet-foot"><button class="btn primary wide" data-close>Voir ${n} lieu${n > 1 ? 'x' : ''}</button></footer>`;
  };
  const sh = openSheet(draw(), 'tall');
  const redraw = () => { sh.innerHTML = draw(); renderExplore(); };
  sh.addEventListener('click', e => {
    const c = e.target.closest('[data-k]');
    if (c) { S.f[c.dataset.k] = c.dataset.v; if (c.dataset.k === 'pref') S.f.city = ''; redraw(); }
    else if (e.target.closest('[data-reset]')) { S.f = { q: S.f.q, pref: '', city: '', kind: '', year: '', rating: '' }; redraw(); }
  });
  sh.addEventListener('change', e => {
    const k = e.target.dataset.sel;
    if (!k) return;
    S.f[k] = e.target.value;
    if (k === 'pref') S.f.city = '';
    redraw();
  });
}

function renderExplore() {
  if (S.sel && (S.mode !== 'list' || !['ecrit', 'imprime'].includes(S.type) || S.view !== 'explore')) { S.sel = null; paintSelBar(); }
  const n = activeFilterCount();
  const fc = $('#filter-count'); fc.hidden = !n; fc.textContent = n;
  $$('#type-chips button').forEach(b => b.classList.toggle('on', b.dataset.type === S.type));
  document.body.dataset.mode = S.mode;
  syncFx();
  $('#ex-list').hidden = S.mode !== 'list';
  $('#mode-btn').innerHTML = S.mode === 'map' ? ICONS.list : ICONS.map;
  $('#mode-btn').setAttribute('aria-label', S.mode === 'map' ? 'Afficher la liste' : 'Afficher la carte');
  if (S.mode === 'map') renderMap(); else { hidePeek(); renderList(); }
}

function renderList() {
  const temples = filteredTemples();
  const el = $('#results');
  const sum = (label, n, total) => {
    $('#list-summary').innerHTML = `<b>${n}</b> ${label}${total ? ` · ${yen(total)}` : ''}`;
  };
  $('#sort').value = S.sort;
  if (!S.temples.length) {
    $('#list-summary').innerHTML = '';
    el.className = 'cards';
    el.innerHTML = `<div class="empty"><span class="seal-lg">御朱印</span><p>Aucun goshuin pour l'instant.</p><button class="btn primary" data-action="add">Ajouter</button></div>`;
    return;
  }
  // Tout : un lieu par ligne
  if (S.type === 'all') {
    const total = temples.reduce((s, t) => s + t.total, 0);
    sum(temples.length > 1 ? 'lieux' : 'lieu', temples.length, total);
    el.className = 'cards';
    el.innerHTML = temples.length ? temples.map(t => `
      <div class="card${t.toat ? ' is-toat' : ''}" role="link" tabindex="0" data-go="#/t/${t.id}">
        ${t.cover ? `<div class="cover"><img data-photo="${t.cover}" alt="" loading="lazy"></div>` : `<div class="cover cover-empty">${kindMark(t.kind)}</div>`}
        <div class="card-main">
          <b class="card-title">${esc(t.name)}</b>
          <span class="jp">${t.nameJp ? esc(t.nameJp) : '&nbsp;'}</span>
          <span class="muted small">${esc(place(t) || '—')}</span>
          <div class="row">${stars(t.rating)}${t.toat ? toatBadge() : ''}</div>
          <div class="row tags"><span class="mini-tags">${itemChips(t.ps)}</span>${t.total ? `<span class="price">${yen(t.total)}</span>` : ''}</div>
        </div>
      </div>`).join('') : emptyFiltered();
    hydratePhotos(el);
    return;
  }
  // Écrits / imprimés / carnets : une grille de photos
  const byId = Object.fromEntries(temples.map(t => [t.id, t]));
  const ps = S.purchases.filter(p => p.item === S.type && byId[p.templeId] && (!S.f.year || (p.date || '').startsWith(S.f.year)));
  const key = p => p.date || '';
  const cmp = {
    recent: (a, b) => key(b).localeCompare(key(a)) || (b.createdAt || 0) - (a.createdAt || 0),
    old: (a, b) => (key(a) || '9999').localeCompare(key(b) || '9999') || (a.createdAt || 0) - (b.createdAt || 0),
    rating: (a, b) => (byId[b.templeId].toat - byId[a.templeId].toat) || ((byId[b.templeId].rating || 0) - (byId[a.templeId].rating || 0)),
    rating_asc: (a, b) => (byId[a.templeId].toat - byId[b.templeId].toat) || ((byId[a.templeId].rating || 0) - (byId[b.templeId].rating || 0)),
    spent: (a, b) => (Number(b.price) || 0) - (Number(a.price) || 0),
    cheap: (a, b) => (Number(a.price) || 0) - (Number(b.price) || 0),
    name: (a, b) => byId[a.templeId].name.localeCompare(byId[b.templeId].name, 'fr'),
    pref: (a, b) => prefIndex(byId[a.templeId].prefecture) - prefIndex(byId[b.templeId].prefecture),
  }[S.sort];
  if (cmp) ps.sort((a, b) => cmp(a, b) || key(b).localeCompare(key(a)));
  const total = ps.reduce((s, p) => s + (Number(p.price) || 0), 0);
  sum({ ecrit: 'goshuins écrits', imprime: 'goshuins imprimés', goshuincho: 'carnets' }[S.type], ps.length, total);
  el.className = 'shots';
  el.innerHTML = ps.length ? ps.map(p => {
    const t = byId[p.templeId];
    const ph = (p.photoIds || [])[0];
    const href = `#/t/${t.id}`;
    const sel = S.sel ? S.sel.indexOf(p.id) : -1;
    return `<div class="shot${t.toat ? ' is-toat' : ''}${sel >= 0 ? ' is-sel' : ''}" role="link" tabindex="0" data-go="${href}" data-pid="${p.id}">${sel >= 0 ? `<span class="sel-n">${sel + 1}</span>` : ''}
      ${ph ? `<div class="shot-img"><img data-photo="${ph}" alt="" loading="lazy"></div>` : `<div class="shot-img shot-empty">${ITEMS[p.item]?.icon || ''}</div>`}
      <div class="shot-info"><b>${esc(t.name)}</b><span class="muted small">${p.date ? fmtShort(p.date) : '—'}${p.price !== '' && p.price != null ? ` · ${yen(p.price)}` : ''}</span></div>
    </div>`;
  }).join('') : emptyFiltered();
  if (!ps.length) el.className = 'cards';
  hydratePhotos(el);
  paintSelBar();
}

/* ---------- Sélection de goshuins → ranger dans un carnet ---------- */
S.sel = null;   // null = pas de sélection ; sinon ids dans l'ordre choisi
function paintSelBar() {
  let bar = $('#sel-bar');
  document.body.classList.toggle('selecting', !!S.sel);
  if (!S.sel) { bar?.remove(); return; }
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'sel-bar';
    bar.className = 'sel-bar';
    document.body.appendChild(bar);
    bar.addEventListener('click', e => {
      if (e.target.closest('[data-sel-cancel]')) { S.sel = null; updateSelUI(); }
      else if (e.target.closest('[data-sel-move]') && S.sel.length) moveToBook();
      else if (e.target.closest('[data-sel-del]') && S.sel.length) deleteSelected();
    });
  }
  bar.innerHTML = `<button class="btn ghost sel-x" data-sel-cancel aria-label="Annuler">✕</button>
    <b>${S.sel.length} sélectionné${S.sel.length > 1 ? 's' : ''}</b>
    <button class="btn sel-del" data-sel-del aria-label="Supprimer" ${S.sel.length ? '' : 'disabled'}>${ICONS.trash}</button>
    ${S.type === 'goshuincho' ? '' : `<button class="btn primary" data-sel-move ${S.sel.length ? '' : 'disabled'}>帳 Ranger</button>`}`;
}

async function deleteSelected() {
  const n = S.sel.length, pl = n > 1 ? 's' : '';
  const what = S.type === 'goshuincho' ? 'carnet' : 'goshuin';
  const ok = await ask(`Supprimer ${n} ${what}${pl} ?`, '', [{ label: 'Supprimer', value: true, cls: 'danger' }]);
  if (!ok || !S.sel) return;
  for (const pid of S.sel) {
    const p = await db.get('purchases', pid);
    if (!p) continue;
    await db.deletePurchase(p); (p.photoIds || []).forEach(id => urlCache.delete(id));
  }
  S.sel = null;
  await load();
  render();
  toast(`${n} ${what}${pl} supprimé${pl}`);
}

function moveToBook() {
  const bs = shelfList();
  const sh = openSheet(`
    <header class="sheet-head"><button class="icon-btn" data-close aria-label="Fermer">✕</button><h2>Ranger dans</h2><span class="head-space"></span></header>
    <div class="sheet-body"><div class="move-books">
      ${bs.map(b => `<button type="button" class="move-bk" data-book="${b.id}"><span class="mb-cover" ${b.photoIds?.[0] ? `data-bg="${b.photoIds[0]}"` : ''}></span><small>${esc(bookTemple(b)?.name || '')}</small></button>`).join('')}
      <button type="button" class="move-bk" data-book=""><span class="mb-cover none">✕</span><small>Aucun carnet</small></button>
    </div></div>`, 'tall');
  $$('[data-bg]', sh).forEach(d => thumbURL(d.dataset.bg, 300).then(u => { if (u) d.style.backgroundImage = `url("${u}")`; }));
  sh.addEventListener('click', async e => {
    const b = e.target.closest('[data-book]');
    if (!b) return;
    const id = b.dataset.book;
    let next = id ? Math.max(0, ...S.purchases.filter(x => x.bookId === id && !S.sel.includes(x.id)).map(x => x.bookPage || 0)) : 0;
    for (const pid of S.sel) {
      const p = await db.get('purchases', pid);
      if (!p) continue;
      p.bookId = id;
      if (id) p.bookPage = ++next; else delete p.bookPage;
      await db.put('purchases', p);
    }
    const n = S.sel.length;
    S.sel = null;
    await load();
    await closeSheet();
    renderList();
    toast(id ? `${n} goshuin${n > 1 ? 's' : ''} rangé${n > 1 ? 's' : ''}` : 'Retiré du carnet');
  });
}

// Met à jour les numéros sans redessiner la grille (pas de clignotement des photos)
function updateSelUI() {
  $$('#results .shot').forEach(sh => {
    const i = S.sel ? S.sel.indexOf(sh.dataset.pid) : -1;
    sh.classList.toggle('is-sel', i >= 0);
    let n = sh.querySelector('.sel-n');
    if (i >= 0) {
      if (!n) { n = document.createElement('span'); n.className = 'sel-n'; sh.prepend(n); }
      n.textContent = i + 1;
    } else n?.remove();
  });
  paintSelBar();
}

// Appui long sur un goshuin : démarre la sélection ; ensuite, toucher = sélectionner
function setupSelection(box) {
  let timer = 0, start = null, longDone = false;
  box.addEventListener('contextmenu', e => { if (e.target.closest('.shot')) e.preventDefault(); });
  box.addEventListener('pointerdown', e => {
    const shot = e.target.closest('.shot');
    if (!shot || S.type === 'all') return;
    start = { x: e.clientX, y: e.clientY }; longDone = false;
    clearTimeout(timer);
    timer = setTimeout(() => {
      longDone = true;
      navigator.vibrate?.(15);
      if (!S.sel) S.sel = [];
      if (!S.sel.includes(shot.dataset.pid)) S.sel.push(shot.dataset.pid);
      updateSelUI();
    }, 450);
  });
  box.addEventListener('pointermove', e => { if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) clearTimeout(timer); });
  ['pointerup', 'pointercancel'].forEach(n => box.addEventListener(n, () => { clearTimeout(timer); start = null; }));
  box.addEventListener('click', e => {
    const shot = e.target.closest('.shot');
    if (!shot) return;
    if (longDone) { e.stopPropagation(); e.preventDefault(); longDone = false; return; }
    if (!S.sel) return;
    e.stopPropagation(); e.preventDefault();
    const i = S.sel.indexOf(shot.dataset.pid);
    if (i >= 0) S.sel.splice(i, 1); else S.sel.push(shot.dataset.pid);
    updateSelUI();
  }, true);
}

const emptyFiltered = () => `<div class="empty"><p>Rien ne correspond.</p><button class="btn" data-action="reset">Tout afficher</button></div>`;

/* ---------- Fiche d'un lieu ---------- */
const ITEM_ORDER = { goshuincho: 0, imprime: 1, ecrit: 2, autre: 3 };
const sortForDetail = ps => [...ps].sort((a, b) =>
  ((ITEM_ORDER[a.item] ?? 9) - (ITEM_ORDER[b.item] ?? 9))
  || (a.date || '9999').localeCompare(b.date || '9999')
  || (a.createdAt || 0) - (b.createdAt || 0));

function renderDetail() {
  const t = S.temples.find(x => x.id === S.detailId);
  const el = $('.view-detail');
  if (!t) { el.innerHTML = `<div class="empty"><p>Ce lieu n'existe plus.</p><button class="btn" data-go="#/explore">Explorer</button></div>`; return; }
  const i = info(t);
  const k = KINDS[t.kind] || KINDS.tera;
  const where = [sameCity(t) ? '' : t.city, t.prefecture].filter(Boolean).join(', ');
  el.innerHTML = `
    <div class="d-hero${t.photoId ? '' : ' is-empty'}">
      ${t.photoId
        ? `<div class="d-hero-img"><img data-photo="${t.photoId}" alt="${esc(t.name)}"></div>`
        : `<label class="d-hero-add"><span class="seal-xl">${k.mark}</span><small>＋ Photo</small><input type="file" accept="image/*" hidden data-hero-file></label>`}
      <div class="d-hero-bar">
        <button class="round-btn" data-action="back" aria-label="Retour">${ICONS.back}</button>
        <button class="round-btn" data-action="edit-temple" aria-label="Modifier">${ICONS.edit}</button>
      </div>
    </div>
    <div class="d-body">
      <div class="d-info">
      <div class="d-kicker"><span class="seal">${k.mark}</span>${k.label} ${k.sub}${t.toat ? toatBadge() : ''}</div>
      <h1 class="d-title">${esc(t.name)}</h1>
      ${t.nameJp ? `<div class="jp d-jp">${esc(t.nameJp)}</div>` : ''}
      <div class="d-rate">${stars(t.rating, 'rate')}</div>
      <div class="d-meta">
        ${where ? `<button class="d-place" data-action="show-map" ${hasLL(t) ? '' : 'disabled'}>${ICONS.pin}${esc(where)}</button>` : ''}
        ${i.ps.length ? `<span>${i.ps.length} achat${i.ps.length > 1 ? 's' : ''}${i.total ? ` · ${yen(i.total)}` : ''}${i.firstDate ? ` · ${fmtShort(i.firstDate)}` : ''}</span>` : ''}
      </div>
      </div>
      ${t.comment ? `<p class="d-comment">${esc(t.comment).replace(/\n/g, '<br>')}</p>` : ''}
      <div class="purchases">
        ${sortForDetail(i.ps).map(p => `
          <div class="purchase${(p.photoIds || []).length ? ' has-photo' : ''}">
            ${(p.photoIds || []).length ? `<button class="p-cover" data-action="view" data-ids="${p.photoIds.join(',')}" data-n="0"><img data-photo="${p.photoIds[0]}" alt=""></button>` : ''}
            <div class="p-body">
              <div class="p-top">
                <span class="p-type"><i>${ITEMS[p.item]?.icon || '他'}</i>${ITEMS[p.item]?.short || 'Autre'}</span>
                <button class="icon-btn small" data-action="edit-purchase" data-id="${p.id}" aria-label="Modifier">${ICONS.edit}</button>
              </div>
              ${p.note ? `<div class="p-note">${esc(p.note)}</div>` : ''}
              <div class="p-date">${p.date ? fmtDate(p.date) : 'Date inconnue'}</div>
              ${p.bookId && S.purchases.some(b => b.id === p.bookId) ? `<button class="p-book" data-go="#/book/${p.bookId}/${p.id}"><i>帳</i>${esc(bookTemple(S.purchases.find(b => b.id === p.bookId))?.name || 'Carnet')}</button>` : ''}
              ${p.item === 'goshuincho' ? `<button class="p-book" data-go="#/book/${p.id}"><i>帳</i>Ouvrir le carnet</button>` : ''}
              ${p.price !== '' && p.price != null ? `<div class="p-price">${yen(p.price)}</div>` : ''}
              ${(p.photoIds || []).length > 1 ? `<div class="p-more">${p.photoIds.slice(1).map((id, n) => `<button class="thumb" data-action="view" data-ids="${p.photoIds.join(',')}" data-n="${n + 1}"><img data-photo="${id}" alt=""></button>`).join('')}</div>` : ''}
            </div>
          </div>`).join('')}
      </div>
      <button class="btn primary wide add-goshuin" data-action="add-purchase" aria-label="Ajouter un achat"><span class="plus-big">＋</span></button>
      ${t.photoCredit ? `<a class="credit" href="${/^https:/.test(t.photoCredit.url) ? esc(t.photoCredit.url) : '#'}" target="_blank" rel="noopener">Photo : ${esc(t.photoCredit.author || 'auteur inconnu')}${t.photoCredit.license ? ` · ${esc(t.photoCredit.license)}` : ''} · Wikimedia Commons</a>` : ''}
    </div>`;
  hydratePhotos(el);
  // Écouteur posé sur le champ lui-même : au retour de l'appareil photo la page a pu être redessinée
  // (synchronisation), le champ n'est alors plus dans la page et un écouteur global ne verrait rien.
  const tid = t.id;
  $('[data-hero-file]', el)?.addEventListener('change', async e => {
    const f = e.target.files[0];
    if (!f) return;
    const blob = await compress(f);
    const cur = await db.get('temples', tid);
    if (!cur) return;
    cur.photoId = db.uid(); delete cur.photoCredit;
    await db.put('photos', { id: cur.photoId, blob, createdAt: Date.now() }); forgetPhoto(cur.photoId);
    cur.updatedAt = Date.now();
    await db.put('temples', cur);
    await load();
    if (S.view === 't' && S.detailId === tid) renderDetail();
  });
  $$('.purchase.has-photo', el).forEach(card => {
    const id = card.querySelector('.p-cover img')?.dataset.photo;
    if (id) photoDims(id).then(d => { if (isWide(d)) card.classList.add('is-wide'); });
  });
}

/* ---------- Collection d'un ami, sur son profil : ses carnets sur une étagère, à ouvrir et à feuilleter ---------- */
const shelfX = {};   // l'étagère reste où on l'a laissée quand on referme un carnet
function pfShelfHTML(d, owner) {
  const bs = shelfList(d.purchases);
  return bs.length ? `<h2 class="fr-h">Collection</h2><div class="pf-shelf">${bs.map(b => {
    const n = bookPages(b.id, d.purchases).length;
    return `<div class="bk" role="link" tabindex="0" data-go="#/ami/${owner}/${b.id}">${bookCover(b)}
      <div class="bk-txt"><b>${esc(bookTemple(b, d.temples)?.name || 'Carnet')}</b><span class="muted small">${n} goshuin${n > 1 ? 's' : ''}</span></div></div>`;
  }).join('')}</div>` : '';
}
const bookCover = b => `<div class="bk-3d"><div class="bk-cover" ${b.photoIds?.[0] ? `data-bg="${b.photoIds[0]}"` : ''}><span>御朱印帳</span></div><div class="bk-pages"></div></div>`;
function setupPfShelf(el, owner) {
  const sh = $('.pf-shelf', el);
  if (!sh) return;
  sh.scrollLeft = shelfX[owner] || 0;
  sh.addEventListener('scroll', () => { if (sh.offsetParent) shelfX[owner] = sh.scrollLeft; }, { passive: true });
  const io = new IntersectionObserver(es => es.forEach(async e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const u = await friendPhoto(owner, e.target.dataset.bg);
    if (u) { e.target.innerHTML = ''; e.target.classList.add('has-img'); e.target.style.backgroundImage = `url("${u}")`; }
  }), { root: sh, rootMargin: '0px 200px' });
  $$('[data-bg]', sh).forEach(c => io.observe(c));
}

/* ---------- Bilan ---------- */
async function renderBilan() {
  const el = $('.view-bilan');
  const all = S.temples.map(info);
  const total = all.reduce((s, t) => s + t.total, 0);
  const goshuins = S.purchases.filter(p => p.item === 'ecrit' || p.item === 'imprime').length;
  const carnets = S.purchases.filter(p => p.item === 'goshuincho').length;
  const prefs = new Set(S.temples.map(t => t.prefecture).filter(Boolean));
  el.innerHTML = `
    <h1 class="page-title with-action"><span class="seal">私</span>Profil<button type="button" class="icon-btn head-gear" data-action="settings" aria-label="Paramètres">${ICONS.gear}</button></h1>
    <div class="acc-group"><div class="acc-slot">${accountCard()}</div>
    <button type="button" class="b-style theme-swatch t-${theme}" data-action="styles"><i style="background-image:url(img/styles/${theme}-c.jpg)"></i><span><b>Style</b><small>${THEMES[theme].name}</small></span><em>${unlockedThemes().size} / ${FX_THEMES.length}</em><span class="acc-go">›</span></button></div>
    <button type="button" class="b-money" data-action="toggle-currency"><span>dépensés</span><b>${money(total)}</b></button>
    <div class="b-stats">
      <div><b>${S.temples.length}</b><span>lieux</span></div>
      <div><b>${goshuins}</b><span>goshuins</span></div>
      <div><b>${carnets}</b><span>carnets</span></div>
    </div>

    <section class="b-card pref-map">
      <div class="pref-score"><b>${prefs.size}<small> / 47</small></b><span>${Math.round(prefs.size / 47 * 100)} %</span></div>
      <svg viewBox="${JAPAN_VIEWBOX}" role="img" aria-label="Préfectures visitées">
        <path class="inset" d="${INSET}"/>
        ${PREFECTURES.map((p, n) => `<path class="pref${prefs.has(p.fr) ? ' on' : ''}" data-pref="${esc(p.fr)}" d="${PREF_PATHS[n + 1]}"><title>${esc(p.fr)} ${p.ja}</title></path>`).join('')}
      </svg>
      <div class="pref-tip" hidden></div>
    </section>
    ${(() => { const ts = S.temples.filter(t => t.toat); return ts.length ? `<h2 class="fr-h">✦ TOAT</h2><div class="fr-toats">${ts.map(t => `<button type="button" class="fr-toat" data-go="#/t/${t.id}"><b>${esc(t.name)}</b><span>${esc(t.city || t.prefecture || '')}</span></button>`).join('')}</div>` : ''; })()}

    <div class="spacer"></div>`;
  setupPrefMap($('.pref-map', el));
}

/* ---------- 2.0 : compte, amis ---------- */
const AV_COLORS = ['#c0392b', '#d35400', '#b8860b', '#2e7d32', '#00796b', '#1565c0', '#6a1b9a', '#ad1457'];
const avColor = id => AV_COLORS[[...String(id || '')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % AV_COLORS.length];
const avatarHTML = (p, cls = '') => /^(https?:|blob:)/.test(p?.avatar || '')
  ? `<span class="avatar ${cls}" style="--av:${avColor(p?.id)}"><img src="${esc(p.avatar)}" alt=""></span>`
  : `<span class="avatar ${cls}" style="--av:${avColor(p?.id)}">${esc((p?.username || '?').slice(0, 1).toUpperCase())}</span>`;
const SYNC_LABEL = { ok: 'Synchronisé', syncing: 'Synchronisation…', offline: 'Hors ligne', error: 'Erreur de synchronisation', off: '' };

// Profil privé : dans le classement « Tous », les autres le voient « Anonyme » (sans photo, sans lien)
const isPrivate = () => !!localStorage.getItem('profilePrivate');

function computeStats(temples = S.temples, purchases = S.purchases) {
  return {
    places: temples.length,
    goshuins: purchases.filter(p => p.item === 'ecrit' || p.item === 'imprime').length,
    books: purchases.filter(p => p.item === 'goshuincho').length,
    prefs: [...new Set(temples.map(t => t.prefecture).filter(Boolean))],
    toat: temples.filter(t => t.toat).map(t => t.name).slice(0, TOAT_MAX),
  };
}

const ago = t => {
  if (!t) return '';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'à l\'instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  return `il y a ${d} j`;
};
const dispName = p => p?.display_name || p?.username || '?';
function syncLine() {
  const st = cloud.state;
  if (st.status !== 'error') return '';   // on ne montre que les problèmes
  const txt = 'Erreur de sauvegarde';
  return `<button type="button" class="acc-sync s-${st.status}" data-action="sync-now">${ICONS.cloud}<span>${txt}</span></button>`;
}
// Squelettes : la place exacte du contenu pendant qu'il arrive
const skRow = cls => `<div class="${cls} sk-row" aria-hidden="true"><i class="sk sk-av"></i><span class="sk-txt"><i class="sk"></i><i class="sk"></i></span></div>`;
function accountCard(status = cloud.state.status) {
  const st = cloud.state;
  if (st.booting && !st.profile) return skRow('acc-card');
  if (!st.user) return `<button type="button" class="acc-card acc-login" data-action="login"><span class="avatar">?</span><b>Se connecter</b><span class="acc-go">›</span></button>`;
  const p = st.profile;
  return `<div class="acc-card" data-action="account" role="button">
    ${avatarHTML(p || { id: st.user.id, username: st.user.email }, 'lg')}
    <div class="acc-txt"><b>${esc(p ? dispName(p) : 'Profil')}</b>${p?.username ? `<span class="acc-at">@${esc(p.username)}</span>` : ''}</div>
    <button type="button" class="sync-dot s-${status}" data-action="sync-now" aria-label="${SYNC_LABEL[status] || 'Synchroniser'}"></button>
  </div>`;
}
function refreshAccount() {
  const slot = $('.view-bilan .acc-slot');
  if (!slot || S.view !== 'bilan') return;
  // la carte n'est refaite que si elle change, sinon la photo clignote à chaque étape de la connexion
  const h = accountCard(''), dot = $('.sync-dot', slot), s = cloud.state.status;
  if (slot._h !== h) { slot.innerHTML = accountCard(); slot._h = h; }
  else if (dot) { dot.className = `sync-dot s-${s}`; dot.setAttribute('aria-label', SYNC_LABEL[s] || 'Synchroniser'); }
}

/* ---------- Social : amis et classements ---------- */
// Affiché tout de suite avec les dernières données connues, puis mis à jour en arrière-plan
const METRICS = { goshuins: ['Goshuins', s => s.goshuins || 0], books: ['Carnets', s => s.books || 0], prefs: ['Préfectures', s => (s.prefs || []).length] };
let lbScope = localStorage.getItem('lbScope') || 'friends', lbMetric = localStorage.getItem('lbMetric') || 'goshuins';
const soc = (() => { try {
  const c = JSON.parse(localStorage.getItem('socialCache')) || {};   // cache d'une version d'avant : nettoyé comme ce qui vient du réseau
  return { ...c, friends: c.friends?.map(f => ({ ...f, profile: cloud.cleanProfile(f.profile) })), all: c.all?.map(cloud.cleanProfile) };
} catch { return {}; } })();
const saveSoc = () => { try { localStorage.setItem('socialCache', JSON.stringify(soc)); } catch {} };

function friendsHTML(list) {
  if (!list) return skRow('fr-card').repeat(3);
  const incoming = list.filter(f => f.status === 'pending' && f.incoming);
  const outgoing = list.filter(f => f.status === 'pending' && !f.incoming);
  const ok = list.filter(f => f.status === 'accepted').sort((a, b) => (b.profile.stats?.goshuins || 0) - (a.profile.stats?.goshuins || 0));
  const line = p => { const s = p.stats || {}; return `${s.places || 0} lieux · ${s.goshuins || 0} goshuins · ${(s.prefs || []).length}/47`; };
  return [
    ...incoming.map(f => `<div class="fr-card is-req">${avatarHTML(f.profile)}<div class="fr-txt"><b>${esc(dispName(f.profile))}</b><span>@${esc(f.profile.username || '?')} veut être ton ami</span></div>
      <button type="button" class="icon-btn fr-yes" data-fr-accept="${f.id}" aria-label="Accepter">✓</button><button type="button" class="icon-btn" data-fr-remove="${f.id}" aria-label="Refuser">✕</button></div>`),
    ...ok.map(f => `<button type="button" class="fr-card" data-go="#/ami/${f.id}">${avatarHTML(f.profile)}<div class="fr-txt"><b>${esc(dispName(f.profile))}</b><span>${line(f.profile)}</span></div></button>`),
    ...outgoing.map(f => `<div class="fr-card is-wait">${avatarHTML(f.profile)}<div class="fr-txt"><b>${esc(dispName(f.profile))}</b><span>@${esc(f.profile.username || '?')} · en attente</span></div><button type="button" class="icon-btn" data-fr-remove="${f.id}" aria-label="Annuler">✕</button></div>`),
  ].join('') || `<button type="button" class="fr-card fr-add" data-action="add-friend"><span class="avatar">＋</span><b>Ajouter un ami</b></button>`;
}
// Bouton d'ajout (profil et classement) : rien pour moi, pour un ami ou tant que la liste d'amis n'est pas connue
function frBtnHTML(p, label = false) {
  if (!cloud.state.user || !soc.friends || !p.username || p.id === cloud.state.user.id) return '';
  const f = soc.friends.find(x => x.id === p.id), cls = label ? 'fr-pill' : 'icon-btn small fr-plus';
  if (f?.status === 'accepted') return '';
  if (f && !f.incoming) return `<button type="button" class="${cls} is-sent" data-fr-remove="${p.id}" aria-label="Annuler la demande">${ICONS.userSent}${label ? ' <span>En attente</span>' : ''}</button>`;
  if (f && !label) return '';   // demande reçue : on accepte depuis le profil ou la liste d'amis, pas dans le classement
  return f ? `<button type="button" class="${cls} fr-yes" data-fr-accept="${p.id}" aria-label="Accepter">${ICONS.tick}${label ? ' <span>Accepter</span>' : ''}</button>`
    : `<button type="button" class="${cls}${label ? ' fr-yes' : ''}" data-fr-add="${esc(p.username)}" aria-label="Ajouter en ami">${ICONS.addUser}${label ? ' <span>Ajouter</span>' : ''}</button>`;
}
function boardHTML() {
  const wait = `<li>${skRow('lb-row')}</li>`.repeat(4);
  if (!cloud.state.user) return wait;
  const me = { id: cloud.state.user.id, ...(cloud.state.profile || {}), stats: computeStats() };
  const src = lbScope === 'friends' ? soc.friends?.filter(f => f.status === 'accepted').map(f => f.profile) : soc.all;
  if (!src) return wait;
  const friendIds = new Set((soc.friends || []).filter(f => f.status === 'accepted').map(f => f.id));
  const anon = p => p.stats?.private && !friendIds.has(p.id) ? { id: p.id, stats: p.stats, display_name: 'Anonyme', anon: true } : p;
  const rows = [me, ...src.filter(p => p.id !== me.id).map(anon)];
  const val = METRICS[lbMetric][1];
  rows.sort((a, b) => val(b.stats || {}) - val(a.stats || {}) || dispName(a).localeCompare(dispName(b)));
  const myRank = rows.findIndex(r => r.id === me.id);
  const row = (p, i) => `<li class="lb-row${p.id === me.id ? ' me' : ''}${p.anon ? ' anon' : ''}${i < 3 ? ' top' + (i + 1) : ''}" ${p.anon ? '' : `data-go="${p.id === me.id ? '#/bilan' : `#/ami/${p.id}`}"`}>
      <span class="lb-rank">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>${avatarHTML(p)}<b>${esc(dispName(p))}</b>${p.anon ? '' : frBtnHTML(p)}<span class="lb-val">${val(p.stats || {})}</span></li>`;
  const top = rows.slice(0, 50).map(row);
  if (myRank >= 50) top.push(`<li class="lb-gap">⋯</li>`, row(me, myRank));
  return top.join('');
}
// Redessine seulement ce qui a changé (pas de clignotement)
function paintSocial() {
  const el = $('.view-social');
  if ((S.view !== 'social' && !el?.classList.contains('tab-peek')) || !el) return;
  if (!cloud.state.user && !cloud.state.booting) {
    el.innerHTML = `<h1 class="page-title"><span class="seal">友</span>Social</h1>
      <button type="button" class="acc-card acc-login" data-action="login"><span class="avatar">?</span><b>Se connecter</b><span class="acc-go">›</span></button><div class="spacer"></div>`;
    return;
  }
  if (!$('.lb', el)) el.innerHTML = `<h1 class="page-title"><span class="seal">友</span>Social</h1>
    <section class="b-card lb">
      <div class="lb-tabs">${[['friends', 'Amis'], ['all', 'Tous']].map(([k, v]) => `<button type="button" data-lb-scope="${k}">${v}</button>`).join('')}</div>
      <div class="lb-metrics">${Object.entries(METRICS).map(([k, [v]]) => `<button type="button" class="fchip" data-lb-metric="${k}">${v}</button>`).join('')}</div>
      <ol class="lb-list"></ol>
    </section>
    <section class="friends-slot"><div class="fr-head"><h2>Amis</h2><button type="button" class="icon-btn" data-action="add-friend" aria-label="Ajouter un ami">${ICONS.addUser}</button></div><div class="fr-list"></div></section>
    <div class="spacer"></div>`;
  $$('[data-lb-scope]', el).forEach(b => b.classList.toggle('on', b.dataset.lbScope === lbScope));
  $$('[data-lb-metric]', el).forEach(b => b.classList.toggle('on', b.dataset.lbMetric === lbMetric));
  const set = (sel, html) => { const n = $(sel, el); if (n && n.dataset.h !== html) { n.innerHTML = html; n.dataset.h = html; } };
  set('.lb-list', boardHTML());
  set('.fr-list', friendsHTML(cloud.state.user ? soc.friends : null));
}
async function renderSocial() {
  paintSocial();
  if (!cloud.state.user) return;
  const [fr, all] = await Promise.allSettled([cloud.friends(), lbScope === 'all' || !soc.all ? cloud.leaderboard() : Promise.resolve(soc.all)]);
  if (fr.status === 'fulfilled') { soc.friends = fr.value; $('.tab[data-tab=social]')?.classList.toggle('has-req', fr.value.some(f => f.status === 'pending' && f.incoming)); }
  if (all.status === 'fulfilled') soc.all = all.value;
  saveSoc();
  paintSocial();
}

async function friendAction(e) {
  const a = e.target.closest('[data-fr-accept], [data-fr-remove], [data-fr-add]');
  if (!a || a.disabled) return false;
  a.disabled = true;
  try {
    if (a.dataset.frAccept) { await cloud.acceptFriend(a.dataset.frAccept); toast('Ami ajouté'); }
    else if (a.dataset.frAdd) { await cloud.addFriend(a.dataset.frAdd); }
    else await cloud.removeFriend(a.dataset.frRemove);
  } catch (err) { toast(err.message || 'Erreur'); a.disabled = false; }
  $('.fr-notif')?.remove();
  if (S.view === 'social') renderSocial(); else checkFriends();
  return true;
}

// Vraies notifications (iPhone : seulement une fois l'app ajoutée à l'écran d'accueil)
const pushOK = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const standalone = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const pushIsOn = () => !!localStorage.getItem('pushOn') && window.Notification?.permission === 'granted';
const pushToggleHTML = () => cloud.state.user && (pushOK() || isIOS)
  ? `<button type="button" class="set-toggle" data-set="push" role="switch" aria-checked="${pushIsOn()}"><span>Notifications</span><i class="sw${pushIsOn() ? ' on' : ''}"></i></button>` : '';
async function disablePush() {
  localStorage.removeItem('pushOn');
  pushChecked = false;
  try { await (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription())?.unsubscribe(); } catch {}   // pas « ready » : il attend sans fin s'il n'y a pas de service worker
}
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
async function subscribePush() {
  const reg = await navigator.serviceWorker.ready;
  const fresh = async () => reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(await cloud.pushKey()) });
  let sub = (await reg.pushManager.getSubscription()) || await fresh();
  try { await cloud.savePush(sub.toJSON(), LANG); }
  catch {   // adresse déjà enregistrée par un autre compte sur ce téléphone : la base refuse, on en prend une neuve
    await sub.unsubscribe(); sub = await fresh();
    await cloud.savePush(sub.toJSON(), LANG);
  }
  localStorage.setItem('pushOn', '1');
}
async function enablePush() {
  if (isIOS && !standalone()) { toast('Ajoute d\'abord l\'app à l\'écran d\'accueil'); return; }
  if (!pushOK()) return;
  try {
    if (await Notification.requestPermission() !== 'granted') { toast('Notifications refusées'); return; }
    await subscribePush();
  } catch (e) { toast(devOn() ? `push : ${e.message || e}` : 'Notifications indisponibles pour l\'instant'); console.warn(e); }
}
// déjà autorisé : on garde l'abonnement à jour (nouvelle langue, nouveau compte…)
let pushChecked = false;
function refreshPush() {
  if (pushChecked || !cloud.state.user || !pushOK() || Notification.permission !== 'granted' || !localStorage.getItem('pushOn')) return;
  pushChecked = true;
  subscribePush().catch(e => { pushChecked = false; if (devOn()) toast(`push save : ${e.message || e}`); });
}

// Une seule fois après l'arrivée des notifications : on propose de les activer (bouton « Activer » = accord de l'utilisateur,
// iOS n'accepte la demande d'autorisation qu'après un toucher)
function askPushOnce() {
  if (localStorage.getItem('pushAsked') || pushIsOn() || !pushOK() || (isIOS && !standalone()) || Notification.permission !== 'default') return;
  if (sheets.length) { setTimeout(askPushOnce, 4000); return; }   // une autre fenêtre est ouverte : on attend
  localStorage.setItem('pushAsked', '1');
  const sh = openSheet(`<div class="dialog-body push-ask"><span class="push-bell">${BELL_SVG}</span><h2>Notifications</h2><p>Demandes d'ami</p>
    <div class="btn-col"><button class="btn primary" data-push-yes>Activer</button><button class="btn ghost" data-close>Plus tard</button></div></div>`, 'dialog');
  $('[data-push-yes]', sh).addEventListener('click', async () => { await enablePush(); closeSheet(); });
}
const BELL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>';

// Notification du téléphone (si autorisée) ; même tag que celle du serveur, donc jamais deux fois
function osNotif(f, txt) {
  if (!pushOK() || Notification.permission !== 'granted') return false;
  navigator.serviceWorker.ready.then(r => r.showNotification(dispName(f.profile), { body: tr(txt), tag: `friend-${f.id}`, icon: 'icons/icon-192.png', data: { url: `./#/ami/${f.id}` } })).catch(() => {});
  return true;
}
// Demandes d'ami : vérifiées toutes les 30 s et au retour dans l'app, sans relancer
let frKnown = null;
const isFriend = id => !!soc.friends?.some(f => f.id === id && f.status === 'accepted');
async function checkFriends() {
  if (!cloud.state.user || document.hidden) return;
  refreshPush();
  let list;
  try { list = await cloud.friends(); } catch { return; }
  const was = isFriend(S.detailId);
  soc.friends = list; saveSoc(); paintSocial();
  if (S.view === 'ami') { if (isFriend(S.detailId) !== was) renderFriend(S.detailId); else paintFrBtn(); }
  $('.tab[data-tab=social]')?.classList.toggle('has-req', list.some(f => f.status === 'pending' && f.incoming));
  const prev = frKnown;
  frKnown = new Map(list.map(f => [f.id, f.status]));
  if (prev) list.filter(f => !f.incoming && f.status === 'accepted' && prev.get(f.id) === 'pending').forEach(f => { if (!osNotif(f, 'a accepté ta demande d\'ami')) toast(`${dispName(f.profile)} a accepté ta demande`); });
  const seen = new Set(JSON.parse(localStorage.getItem('frSeen') || '[]'));
  const fresh = list.filter(f => f.status === 'pending' && f.incoming && !seen.has(f.id));
  if (!fresh.length) return;
  fresh.forEach(f => seen.add(f.id));
  localStorage.setItem('frSeen', JSON.stringify([...seen]));
  const f = fresh[0];
  if (osNotif(f, 'veut être ton ami')) { if (S.view === 'social') renderSocial(); return; }
  $('.fr-notif')?.remove();
  const n = document.createElement('div');
  n.className = 'fr-notif';
  const hide = () => { n.classList.remove('show'); setTimeout(() => n.remove(), 300); };
  n.innerHTML = `${avatarHTML(f.profile)}<div class="fr-txt"><b>${esc(dispName(f.profile))}</b><span>@${esc(f.profile.username || '?')} veut être ton ami</span></div>
    <button type="button" class="icon-btn fr-yes" data-fr-accept="${f.id}" aria-label="Accepter">✓</button><button type="button" class="icon-btn" data-notif-close aria-label="Fermer">✕</button>`;
  n.addEventListener('click', e => { if (e.target.closest('[data-notif-close]')) hide(); });
  document.body.appendChild(n);
  reveal(n, 'show');
  setTimeout(hide, 15000);
  if (S.view === 'social') renderSocial();
}
setInterval(checkFriends, 30000);
document.addEventListener('visibilitychange', checkFriends);
setTimeout(checkFriends, 3000);

// Connexion : Google ou code reçu par e-mail
async function sha256hex(s) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
let gisP = null;
const loadGIS = () => gisP || (gisP = new Promise((res, rej) => {
  if (window.google?.accounts?.id) return res();
  const sc = document.createElement('script');
  sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true;
  sc.onload = () => res(); sc.onerror = () => { gisP = null; rej(new Error('gis')); };
  document.head.appendChild(sc);
  setTimeout(() => { if (!window.google?.accounts?.id) { gisP = null; rej(new Error('gis')); } }, 8000);
}));

function loginSheet() {
  const sh = openSheet(`
    <header class="sheet-head"><h2>Connexion</h2></header>
    <div class="sheet-body login">
      <div class="g-slot"><button type="button" class="btn wide g-btn" data-g-redirect><span class="g-logo">G</span>Continuer avec Google</button></div>
      <div class="or"><span>ou</span></div>
      <form class="em-form">
        <input type="email" name="email" required placeholder="E-mail" autocomplete="email" inputmode="email">
        <button class="btn primary wide">Recevoir un code</button>
      </form>
      <form class="code-form" hidden>
        <p class="muted code-to"></p>
        <input name="code" required inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Code" class="code-in">
        <button class="btn primary wide">Valider</button>
        <button type="button" class="btn ghost wide" data-code-back>Changer d'e-mail</button>
      </form>
    </div>`, 'login');
  const done = async () => { if (sheets.length) await closeSheet(); };
  // Bouton Google officiel (fenêtre Google, sans quitter l'app)
  (async () => {
    try {
      await loadGIS();
      const raw = crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now();
      const nonce = await sha256hex(raw);
      google.accounts.id.initialize({
        client_id: cloud.GOOGLE_CLIENT_ID, nonce, ux_mode: 'popup', itp_support: true, auto_select: false,
        callback: async r => {
          try { await cloud.signInGoogleToken(r.credential, raw); await done(); }
          catch (e) { toast(e.message || 'Connexion Google impossible'); }
        },
      });
      const slot = $('.g-slot', sh);
      if (!slot) return;
      // posé par-dessus notre bouton, invisible tant que Google le dessine : rien ne bouge à l'écran
      const box = document.createElement('div');
      box.className = 'g-official';
      slot.append(box);
      const show = () => setTimeout(() => { box.classList.add('ready'); $('[data-g-redirect]', slot)?.remove(); }, 350);
      new MutationObserver((_, o) => { const f = $('iframe', box); if (f) { o.disconnect(); f.addEventListener('load', show, { once: true }); } }).observe(box, { childList: true, subtree: true });
      google.accounts.id.renderButton(box, { type: 'standard', theme: theme === 'washi' ? 'outline' : 'filled_black', size: 'large', text: 'continue_with', shape: 'pill', locale: 'fr', width: Math.min(400, slot.clientWidth || 320) });
    } catch {}
  })();
  let email = '';
  sh.addEventListener('click', async e => {
    if (e.target.closest('[data-g-redirect]')) {
      try { await cloud.signInGoogleRedirect(); } catch (err) { toast(err.message || 'Connexion Google impossible'); }
    } else if (e.target.closest('[data-code-back]')) {
      $('.code-form', sh).hidden = true; $('.em-form', sh).hidden = false;
    }
  });
  $('.em-form', sh).addEventListener('submit', async e => {
    e.preventDefault();
    email = e.target.email.value.trim();
    const b = $('button', e.target); b.disabled = true;
    try {
      await cloud.signInEmail(email);
      $('.em-form', sh).hidden = true;
      $('.code-form', sh).hidden = false;
      $('.code-to', sh).textContent = email;
      $('.code-in', sh).focus();
    } catch (err) { toast(/rate|limit/i.test(err.message) ? 'Trop d\'essais, réessaie dans un moment' : err.message || 'Envoi impossible'); }
    b.disabled = false;
  });
  $('.code-form', sh).addEventListener('submit', async e => {
    e.preventDefault();
    const b = $('button', e.target); b.disabled = true;
    try { await cloud.verifyEmail(email, e.target.code.value.replace(/\D/g, '')); await done(); }
    catch (err) { toast('Code incorrect ou expiré'); }
    b.disabled = false;
  });
}

// Recadrage de la photo de profil : déplacer au doigt, pincer ou curseur pour zoomer, dans un cercle
function cropAvatar(src) {
  return new Promise(resolve => {
    const url = typeof src === 'string' ? src : URL.createObjectURL(src);
    const el = document.createElement('div');
    el.className = 'avcrop';
    el.innerHTML = `<div class="avc-stage"><img alt="" draggable="false"><i class="avc-ring"></i></div>
      <input type="range" class="avc-zoom" min="1" max="4" step="0.01" value="1" aria-label="Zoom">
      <div class="avc-btns"><button type="button" class="btn" data-avc="no">Annuler</button><button type="button" class="btn primary" data-avc="ok">Valider</button></div>`;
    document.body.appendChild(el);
    const stage = $('.avc-stage', el), img = $('img', el), range = $('.avc-zoom', el);
    img.style.pointerEvents = 'auto';
    if (typeof src === 'string') img.crossOrigin = 'anonymous';
    let S0 = 0, z = 1, x = 0, y = 0, iw = 1, ih = 1;
    const size = () => stage.clientWidth;
    const clamp = () => {
      const D = size(), w = iw * S0 * z, h = ih * S0 * z;
      x = Math.min(0, Math.max(D - w, x)); y = Math.min(0, Math.max(D - h, y));
    };
    const apply = () => { clamp(); img.style.width = iw * S0 * z + 'px'; img.style.height = ih * S0 * z + 'px'; img.style.transform = `translate(${x}px, ${y}px)`; range.value = z; };
    const zoomAt = (nz, cx, cy) => {
      nz = Math.min(4, Math.max(1, nz));
      x = cx - (cx - x) * nz / z; y = cy - (cy - y) * nz / z; z = nz; apply();
    };
    img.onload = () => {
      iw = img.naturalWidth; ih = img.naturalHeight;
      S0 = size() / Math.min(iw, ih);
      x = (size() - iw * S0) / 2; y = (size() - ih * S0) / 2; apply();
    };
    img.src = url;
    const pts = new Map(); let last = null, pinch = 0;
    stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; pinch = 0; });
    stage.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      const r = stage.getBoundingClientRect();
      if (pts.size >= 2) {
        const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) zoomAt(z * d / pinch, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
        pinch = d;
      } else if (last) { x += e.clientX - last[0]; y += e.clientY - last[1]; last = [e.clientX, e.clientY]; apply(); }
    });
    const up = e => { pts.delete(e.pointerId); pinch = 0; const v = [...pts.values()][0]; last = v ? [...v] : null; };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', e => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(z * (e.deltaY < 0 ? 1.1 : 0.9), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    range.addEventListener('input', () => zoomAt(+range.value, size() / 2, size() / 2));
    const done = blob => { el.remove(); if (typeof src !== 'string') URL.revokeObjectURL(url); resolve(blob); };
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-avc]');
      if (!b) return;
      if (b.dataset.avc === 'no') return done(null);
      const D = size(), k = 1 / (S0 * z), out = document.createElement('canvas');
      out.width = out.height = 640;
      try {
        out.getContext('2d').drawImage(img, -x * k, -y * k, D * k, D * k, 0, 0, 640, 640);
        out.toBlob(bl => done(bl), 'image/jpeg', 0.9);
      } catch { toast('Recadrage impossible pour cette photo'); done(null); }
    });
  });
}

function profileSheet(first = false) {
  if (!first && !cloud.state.profile) { toast('Pas de connexion'); return; }   // profil pas encore lu : l'enregistrer effacerait la photo
  const p = cloud.state.profile || {};
  const meta = cloud.state.user?.user_metadata || {};
  let file = null, removed = false;
  let preview = /^https?:/.test(p.avatar || '') ? p.avatar : (first ? (meta.avatar_url || meta.picture || '') : '');
  const suggest = cloud.cleanPseudo(p.username || meta.full_name || meta.name || (cloud.state.user?.email || '').split('@')[0] || '');
  const name0 = p.display_name || (first ? (meta.given_name || (meta.full_name || meta.name || '').split(' ')[0] || '') : '');
  const pic = () => avatarHTML({ id: cloud.state.user?.id, avatar: removed ? '' : preview, username: name0 || suggest }, 'xl');
  const sh = openSheet(`
    <header class="sheet-head"><h2>${first ? 'Bienvenue' : 'Modifier mon profil'}</h2></header>
    <div class="sheet-body prof-form">
      <div class="prof-av"><span class="prof-pic">${pic()}</span></div>
      <div class="prof-pic-btns">
        <label class="btn small">${ICONS.camera} Changer<input type="file" accept="image/*" hidden></label>
        <button type="button" class="btn small" data-pic-crop ${preview ? '' : 'hidden'}>Recadrer</button>
        <button type="button" class="btn ghost small" data-pic-remove ${preview ? '' : 'hidden'}>Retirer</button>
      </div>
      <form class="pf">
        <label class="pf-lab">Prénom affiché</label>
        <input name="n" maxlength="30" placeholder="Prénom" value="${esc(name0)}" autocomplete="given-name">
        <label class="pf-lab">Pseudo</label>
        <label class="at-in"><span>@</span><input name="u" required minlength="3" maxlength="20" placeholder="pseudo" value="${esc(suggest)}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"><em class="u-state"></em></label>
        <button type="button" class="set-toggle pf-private" data-private role="switch" aria-checked="${isPrivate()}"><span>Profil privé</span><i class="sw${isPrivate() ? ' on' : ''}"></i></button>
        <button class="btn primary wide">Enregistrer</button>
      </form>
      ${first ? '' : `<div class="pf-more">
        <button type="button" class="btn ghost small" data-pf="logout">Se déconnecter</button>
        <button type="button" class="btn ghost small pf-del" data-pf="delete">Supprimer mon compte</button>
      </div>`}
    </div>`, 'profile-sheet');
  const repaint = () => { $('.prof-pic', sh).innerHTML = pic(); $('[data-pic-remove]', sh).hidden = $('[data-pic-crop]', sh).hidden = removed || !preview; };
  let original = null;   // photo d'origine, pour pouvoir recadrer plusieurs fois
  const crop = async src => {
    const blob = await cropAvatar(src);
    if (!blob) return;
    file = blob;
    if (preview.startsWith('blob:')) URL.revokeObjectURL(preview);
    preview = URL.createObjectURL(blob); removed = false;
    repaint();
  };
  $('input[type=file]', sh).addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    original = f;
    crop(f);
  });
  sh.addEventListener('click', e => { if (e.target.closest('[data-pic-crop]')) crop(original || preview); });
  let priv = isPrivate();
  sh.addEventListener('click', e => { const b = e.target.closest('[data-private]'); if (!b) return; priv = !priv; b.setAttribute('aria-checked', priv); $('.sw', b).classList.toggle('on', priv); });
  // Pseudo libre ou pris, vérifié pendant la saisie
  const uIn = $('input[name=u]', sh), uSt = $('.u-state', sh);
  let ut = 0, okName = true;
  const check = () => {
    clearTimeout(ut);
    const v = uIn.value;
    if (v === p.username) { uSt.className = 'u-state'; uSt.textContent = ''; okName = true; return; }
    if (!cloud.PSEUDO_RE.test(v)) { uSt.className = 'u-state bad'; uSt.textContent = v ? '3 car. min.' : ''; okName = false; return; }
    uSt.className = 'u-state'; uSt.textContent = '…';
    ut = setTimeout(async () => {
      const free = await cloud.pseudoFree(v).catch(() => null);
      if (uIn.value !== v) return;
      okName = free !== false;
      uSt.className = `u-state ${free === false ? 'bad' : free ? 'ok' : ''}`;
      uSt.textContent = free === false ? '✕ pris' : free ? '✓ libre' : '';
    }, 400);
  };
  uIn.addEventListener('input', () => { const v = cloud.cleanPseudo(uIn.value); if (v !== uIn.value) uIn.value = v; check(); });
  if (first) check();
  sh.addEventListener('click', async e => {
    if (e.target.closest('[data-pic-remove]')) { removed = true; file = null; repaint(); return; }
    const b = e.target.closest('[data-pf]');
    if (!b) return;
    if (b.dataset.pf === 'switch') { await closeSheet(); if (await logout()) loginSheet(); }
    else if (b.dataset.pf === 'logout') { await closeSheet(); logout(); }
    else if (b.dataset.pf === 'delete') deleteAccount(b);
  });
  $('.pf', sh).addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('button.primary', e.target); btn.disabled = true;
    try {
      const username = cloud.cleanPseudo(e.target.u.value);
      if (!cloud.PSEUDO_RE.test(username)) throw new Error('3 à 20 caractères : lettres, chiffres, _ ou .');
      if (!okName) throw new Error('Ce pseudo est déjà pris');
      let avatar = removed ? null : (/^https?:/.test(p.avatar || '') ? p.avatar : null);
      if (file) avatar = await cloud.uploadAvatar(file);
      else if (!removed && !avatar && /^https?:/.test(preview)) avatar = preview;   // photo du compte Google
      await cloud.saveProfile({ username, avatar, display_name: e.target.n.value.trim() || null, stats: { ...cloud.state.profile?.stats, private: priv || undefined } });
      await closeSheet();
      if (cloud.state.noDisplayName && e.target.n.value.trim()) toast('Prénom non enregistré : il manque la ligne SQL dans Supabase');
      cloud.sync();
      if (S.view === 'bilan') renderBilan();
    } catch (err) { toast(err.message || 'Erreur'); }
    btn.disabled = false;
  });
}

// Suppression définitive du compte en ligne (deux confirmations). La collection du téléphone n'est pas touchée.
async function deleteAccount(btn) {
  if (!await ask('Supprimer mon compte ?', 'Ton profil, tes amis et ta sauvegarde en ligne seront supprimés. Ta collection reste sur ce téléphone.', [{ label: 'Supprimer mon compte', value: true, cls: 'danger' }])) return;
  if (!await ask('Supprimer pour toujours ?', 'Impossible de revenir en arrière.', [{ label: 'Supprimer pour toujours', value: true, cls: 'danger' }])) return;
  btn.disabled = true; btn.textContent = 'Suppression en cours';
  try {
    await cloud.deleteAccount();
    await closeSheet(); toast('Compte supprimé'); render();
  } catch (err) { toast(err.message || 'Erreur'); btn.disabled = false; btn.textContent = 'Supprimer mon compte'; }
}

// Se déconnecter ne retire JAMAIS rien de ce téléphone : la collection, les photos et les carnets y restent
async function logout() {
  if (!await ask('Se déconnecter ?', 'Ta collection reste sur ce téléphone.', [{ label: 'Se déconnecter', value: true }])) return false;
  try {
    await disablePush().catch(() => {});   // l'ancien compte ne reçoit plus les notifications de ce téléphone
    await cloud.signOut();
  } catch (e) { toast(e?.message || 'Erreur'); return false; }
  forgetFriends();
  render();
  return true;
}
function forgetFriends() {
  friendCache.clear(); dropFriendPhotos();
  ['friends', 'all'].forEach(k => delete soc[k]);
  $('.tab[data-tab=social]')?.classList.remove('has-req');
}
// Après « Tout effacer » : plus aucune photo, aucun ami ni aucune page de l'ancienne collection en mémoire
async function forgetAll() {
  [urlCache, dimCache, thumbCache].forEach(m => m.clear());
  forgetFriends();
  hidePeek(); markerSig = ''; fitted = false;
  S.f = { q: '', pref: '', city: '', kind: '', year: '', rating: '' }; S.type = 'all'; $('#q').value = '';
  await load(true);
  if (!S.temples.length) { localStorage.removeItem('stylesSeen'); localStorage.removeItem('lastExport'); }
  ['.view-books', '.view-social', '.view-bilan', '.view-ami', '.view-detail'].forEach(v => { $(v).innerHTML = ''; });
  render();
}

async function addFriendSheet(prefill = '') {
  const sh = openSheet(`
    <header class="sheet-head"><h2>Ajouter un ami</h2></header>
    <div class="sheet-body">
      <form class="af">
        <label class="at-in"><span>@</span><input name="c" required maxlength="21" placeholder="pseudo" value="${esc(cloud.cleanPseudo(prefill))}" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="off"></label>
        <button class="btn primary wide">Ajouter</button>
      </form>
    </div>`, 'add-friend');
  sh.addEventListener('click', e => { if (e.target.closest('[data-action-share]')) shareCode(); });
  const cIn = $('input[name=c]', sh);
  cIn.addEventListener('input', () => { const v = cloud.cleanPseudo(cIn.value); if (v !== cIn.value) cIn.value = v; });
  $('.af', sh).addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('button', e.target); btn.disabled = true;
    try {
      await cloud.addFriend(e.target.c.value);
      await closeSheet();
      if (S.view === 'social') renderSocial();
    } catch (err) { toast(err.message || 'Erreur'); }
    btn.disabled = false;
  });
}
async function addFriendFlow(code) {
  if (!cloud.state.user) { localStorage.setItem('pendingFriend', code); loginSheet(); return; }
  addFriendSheet(code);
}

async function shareCode() {
  const code = cloud.state.profile?.username;
  if (!code) return;
  const url = `${location.origin}${location.pathname}#/add/${code}`;
  const text = `Ajoute-moi sur GoshuinDex : @${code}`;
  try {
    if (navigator.share) await navigator.share({ title: 'GoshuinDex', text, url });
    else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Lien copié'); }
  } catch (e) {
    if (e.name !== 'AbortError') { try { await navigator.clipboard.writeText('@' + code); toast('Pseudo copié'); } catch {} }
  }
}

// Page d'un ami
const normName = s => deMacron(String(s || '')).toLowerCase().replace(/[^a-z0-9぀-ヿ一-鿿]/g, '');
// Page d'un ami : affichée tout de suite avec ce qu'on connaît déjà (profil et chiffres), puis complétée
const friendCache = new Map();
let friendTouched = false;
addEventListener('touchstart', () => { friendTouched = true; }, { passive: true, capture: true });
// iPhone remet parfois l'ancienne position de défilement juste après : on remonte encore à l'image suivante
// friendY : au retour d'un de ses carnets, la page reprend où elle était
let friendY = 0;
const toTop = () => { const go = () => window.scrollTo(0, friendY); go(); requestAnimationFrame(go); setTimeout(go, 120); setTimeout(() => { if (!friendTouched) go(); }, 400); };
async function renderFriend(id) {
  const el = $('.view-ami');
  if (!el) return;
  const back = `<header class="fr-top"><button type="button" class="icon-btn" data-action="friend-back" aria-label="Retour">${ICONS.back}</button></header>`;
  const wait = `${back}<div class="fr-loading"><div class="fr-hero"><i class="sk sk-xl"></i><i class="sk sk-name"></i></div><div class="b-stats">${'<div><i class="sk"></i></div>'.repeat(3)}</div><i class="sk sk-map"></i></div>`;
  if (!cloud.state.user) { el.innerHTML = cloud.state.booting ? wait : back; return; }
  const known = friendCache.get(id) || (() => {
    const p = soc.friends?.find(f => f.id === id)?.profile || soc.all?.find(x => x.id === id);
    return p && { profile: p, temples: null, purchases: null };
  })();
  friendTouched = false;
  if (known) paintFriend(el, id, known);
  else { el.innerHTML = wait; toTop(); }
  let d;
  try { d = await cloud.friendData(id); } catch { const w = $('.fr-loading', el); if (!known && w) { w.className = 'fr-loading off muted'; w.textContent = 'Hors ligne'; } return; }
  friendCache.set(id, d);
  if (S.view === 'ami' && S.detailId === id) paintFriend(el, id, d);
}
// le bouton du profil suit l'état de la demande sans redessiner la page
function paintFrBtn() {
  const n = $('.view-ami .fr-act'), id = S.detailId;
  const p = friendCache.get(id)?.profile || soc.all?.find(x => x.id === id) || soc.friends?.find(f => f.id === id)?.profile;
  if (n && p) n.innerHTML = frBtnHTML(p, true);
}
function paintFriend(el, id, d) {
  const p = d.profile || { id };
  // la page de l'ami s'affiche dans le thème qu'il a choisi (sans changer le mien)
  const ft = OLD_THEMES[p.stats?.theme] || p.stats?.theme;
  if (THEMES[ft] && ft !== theme) applyTheme(ft, false);
  const full = !!d.temples;
  const ps = p.stats || {};
  const st = full ? computeStats(d.temples, d.purchases) : { places: ps.places || 0, goshuins: ps.goshuins || 0, books: ps.books || 0, prefs: ps.prefs || [] };
  const mine = new Set(S.temples.map(t => t.prefecture).filter(Boolean));
  const commonPrefs = st.prefs.filter(x => mine.has(x)).length;
  const myNames = new Set(S.temples.map(t => normName(t.name)).filter(Boolean));
  const commonPlaces = full ? d.temples.filter(t => myNames.has(normName(t.name))).length : '<i class="sk sk-n"></i>';
  const prefs = new Set(st.prefs);
  const toats = full ? d.temples.filter(t => t.toat) : (ps.toat || []).map(name => ({ name }));
  const scroll = window.scrollY;
  el.innerHTML = `
    <header class="fr-top"><button type="button" class="icon-btn" data-action="friend-back" aria-label="Retour">${ICONS.back}</button><span class="fr-act">${frBtnHTML(p, true)}</span></header>
    <div class="fr-hero">${avatarHTML(p, 'xl')}<h1>${esc(dispName(p))}</h1><span class="acc-at">@${esc(p.username || '?')}</span></div>
    <div class="b-stats">
      <div><b>${st.places}</b><span>lieux</span></div>
      <div><b>${st.goshuins}</b><span>goshuins</span></div>
      <div><b>${st.books}</b><span>carnets</span></div>
    </div>
    <div class="fr-common"><span><b>${commonPrefs}</b> préf. en commun</span><span><b>${commonPlaces}</b> lieux en commun</span></div>
    ${full ? pfShelfHTML(d, id) : ''}
    <section class="b-card pref-map">
      <div class="pref-score"><b>${prefs.size}<small> / 47</small></b><span>${Math.round(prefs.size / 47 * 100)} %</span></div>
      <svg viewBox="${JAPAN_VIEWBOX}" role="img" aria-label="Préfectures visitées">
        <path class="inset" d="${INSET}"/>
        ${PREFECTURES.map((x, n) => `<path class="pref${prefs.has(x.fr) ? ' on' : ''}${mine.has(x.fr) && prefs.has(x.fr) ? ' both' : ''}" data-pref="${esc(x.fr)}" d="${PREF_PATHS[n + 1]}"><title>${esc(x.fr)} ${x.ja}</title></path>`).join('')}
      </svg>
      <div class="pref-tip" hidden></div>
    </section>
    ${toats.length ? `<h2 class="fr-h">✦ TOAT</h2><div class="fr-toats">${toats.map(t => `<div class="fr-toat"><b>${esc(t.name)}</b><span>${esc(cleanCity(t.city) || t.prefecture || '')}</span></div>`).join('')}</div>` : ''}
    ${isFriend(id) ? `<button type="button" class="btn ghost wide fr-remove" data-fr-unfriend="${id}">Retirer des amis</button>` : ''}
    <div class="spacer"></div>`;
  if (!friendTouched) toTop(); else window.scrollTo(0, scroll);   // pas encore touchée : en haut ; sinon on ne bouge pas
  setupPrefMap($('.pref-map', el), full ? d : { temples: [], purchases: [] });
  if (full) setupPfShelf(el, id);
}

/* ---------- Style (depuis le Profil) ---------- */
function stylesSheet() {
  const sh = openSheet(`
    <header class="sheet-head"><h2>Style</h2></header>
    <div class="sheet-body">${(u => STYLE_CATS.map(([cat, ks]) => `
      <h3 class="st-h">${cat}<span>${ks.filter(k => u.has(k)).length} / ${ks.length}</span></h3>
      <div class="st-grid">${[...ks.filter(k => u.has(k)), ...ks.filter(k => !u.has(k))].map(k => `
        <button type="button" class="st-card theme-swatch t-${k}${theme === k && u.has(k) ? ' on' : ''}${u.has(k) ? '' : ' locked'}" data-theme-pick="${k}"${u.has(k) ? '' : ' aria-disabled="true"'}>
          <i></i>${theme === k && u.has(k) ? '<em class="st-mark">✓</em>' : u.has(k) ? '' : `<em class="st-mark">${LOCK_SVG}</em>`}
          <b>${THEMES[k].name}</b><span>${theme === k && u.has(k) ? 'actif' : u.has(k) ? THEMES[k].sub : lockTxt(k)}</span>
        </button>`).join('')}</div>`).join(''))(unlockedThemes())}
    </div>`, 'settings');
  sh.addEventListener('click', e => {
    const tp = e.target.closest('[data-theme-pick]');
    if (!tp) return;
    if (tp.classList.contains('locked')) return shake(tp);
    applyTheme(tp.dataset.themePick);
    $$('[data-theme-pick]', sh).forEach(b => {
      const on = b === tp, k = b.dataset.themePick;
      b.classList.toggle('on', on);
      if (b.classList.contains('locked')) return;
      $('span', b).textContent = on ? 'actif' : THEMES[k].sub;
      $('.st-mark', b)?.remove();
      if (on) $('i', b).insertAdjacentHTML('afterend', '<em class="st-mark">✓</em>');
    });
    if (S.view === 'bilan') renderBilan();
    if (cloud.state.user) cloud.sync();
  });
}

/* ---------- Paramètres : style, sauvegarde, tout effacer ---------- */
// Réglages liés au compte : mis à jour dès que le compte est chargé, même fenêtre ouverte
const acctToggles = () => cloud.state.booting && !cloud.state.profile
  ? (pushOK() || isIOS ? '<div class="set-toggle" aria-hidden="true"><i class="sk sk-name"></i><i class="sk sk-sw"></i></div>' : '')
  : `${pushToggleHTML()}${isDev() ? `<button type="button" class="set-toggle" data-set="dev" role="switch" aria-checked="${devOn()}"><span>Mode développeur</span><i class="sw${devOn() ? ' on' : ''}"></i></button>` : ''}`;
function refreshAcctToggles() {
  const n = $('.set-acct'), h = acctToggles();
  if (n && n._h !== h) { n.innerHTML = h; n._h = h; }
}
function settingsSheet() {
  const last = +localStorage.getItem('lastExport') || 0;
  const days = last ? Math.floor((Date.now() - last) / 864e5) : null;
  const sh = openSheet(`
    <header class="sheet-head"><h2>Paramètres</h2></header>
    <div class="sheet-body">
      <section class="set-sec">
        <button type="button" class="set-toggle" data-set="anim" role="switch" aria-checked="${animOn()}"><span>Animations</span><i class="sw${animOn() ? ' on' : ''}"></i></button>
        <button type="button" class="set-toggle" data-set="rtl" role="switch" aria-checked="${bookRtl()}"><span>Carnets en sens japonais</span><i class="sw${bookRtl() ? ' on' : ''}"></i></button>
        <div class="set-acct"></div>
        <div class="set-lang"><span>Langue</span><div class="lang-seg">${[['fr', '🇫🇷', 'Français'], ['en', '🇬🇧', 'English'], ['sl', '🇸🇮', 'Slovenščina']].map(([k, f, v]) => `<button type="button" data-set="lang" data-lang="${k}" class="${LANG === k ? 'on' : ''}" aria-label="${v}" data-notr>${f}</button>`).join('')}</div></div>
      </section>
      <section class="set-sec b-backup">
        <h3>Sauvegarde</h3>
        <p class="${days === null || days > 14 ? 'warn' : 'muted'}">${days === null ? 'Jamais sauvegardé' : days === 0 ? 'Sauvegardé aujourd\'hui' : `Sauvegardé il y a ${days} jour${days > 1 ? 's' : ''}`}<span class="muted" data-usage></span></p>
        <div class="b-row">
          <button class="btn primary" data-set="export">${ICONS.up} Exporter</button>
          <label class="btn">${ICONS.down} Importer<input type="file" accept=".json,application/json" id="import-file" hidden></label>
        </div>
      </section>
      <section class="set-sec">
        <h3>Données</h3>
        <button class="btn-wipe" data-set="wipe">${ICONS.trash} Tout effacer</button>
      </section>
      <p class="app-version">GoshuinDex ${APP_VERSION}</p>
    </div>`, 'settings');
  refreshAcctToggles();
  setTimeout(() => db.getAll('photos').then(photos => {
    const bytes = photos.reduce((s, p) => s + (p.blob?.size || 0), 0) + JSON.stringify([S.temples, S.purchases]).length;
    $('[data-usage]', sh).textContent = ` · ${(bytes / 1048576).toFixed(1)} Mo · ${photos.length} photo${photos.length > 1 ? 's' : ''}`;
  }).catch(() => {}), 400);
  sh.addEventListener('click', async e => {
    const b = e.target.closest('[data-set]');
    if (!b) return;
    if (b.dataset.set === 'push') {
      if (b.disabled) return;
      const on = !pushIsOn(), show = v => { b.setAttribute('aria-checked', v); $('.sw', b).classList.toggle('on', v); };
      show(on); b.disabled = true;   // l'interrupteur bouge tout de suite, il revient si ça échoue
      if (on) await enablePush(); else await disablePush();
      show(pushIsOn()); b.disabled = false;
      return;
    }
    if (b.dataset.set === 'anim') {
      const on = !animOn();
      b.setAttribute('aria-checked', on);
      $('.sw', b).classList.toggle('on', on);
      requestAnimationFrame(() => setTimeout(() => setAnim(on)));   // l'interrupteur bouge avant le travail
      return;
    }
    if (b.dataset.set === 'rtl') {
      const on = !bookRtl();
      if (on) localStorage.removeItem('bookDir'); else localStorage.setItem('bookDir', 'ltr');
      b.setAttribute('aria-checked', on);
      $('.sw', b).classList.toggle('on', on);
      if (S.view === 'book') renderBook();
      return;
    }
    if (b.dataset.lang) {
      if (b.dataset.lang === LANG) return;
      setLang(b.dataset.lang);
      $$('[data-lang]', sh).forEach(x => x.classList.toggle('on', x === b));
      requestAnimationFrame(() => setTimeout(render));   // les dates et les montants de la page derrière
      return;
    }
    if (b.dataset.set === 'dev') {
      if (devOn()) localStorage.removeItem('devMode'); else localStorage.setItem('devMode', '1');
      b.setAttribute('aria-checked', devOn());
      $('.sw', b).classList.toggle('on', devOn());
      requestAnimationFrame(() => setTimeout(() => { if (!devOn()) checkUnlocks(true); if (S.view === 'bilan') renderBilan(); }));
      return;
    }
    if (b.dataset.set === 'login') { await closeSheet(); loginSheet(); return; }
    if (b.dataset.set === 'profile') { await closeSheet(); profileSheet(); return; }
    if (b.dataset.set === 'sync') { b.textContent = SYNC_LABEL.syncing; await cloud.sync(); b.textContent = cloud.state.status === 'error' ? 'Erreur' : SYNC_LABEL[cloud.state.status]; if (cloud.state.status === 'error') toast(cloud.state.error); return; }
    if (b.dataset.set === 'logout') {
      await closeSheet(); logout(); return;
    }
    if (b.dataset.set === 'export') exportData();
    else if (b.dataset.set === 'wipe') {
      const ok = await ask('Tout effacer ?', 'Tous les lieux, goshuins et photos seront supprimés de ce téléphone.',
        [{ label: 'Tout effacer', value: true, cls: 'danger' }]);
      if (!ok) return;
      if (cloud.state.user) { await disablePush().catch(() => {}); await cloud.signOut(); }   // la sauvegarde en ligne n'est pas touchée
      cloud.forgetSync(); await db.clearAll(); await closeSheet(); await forgetAll();
      toast('Collection effacée');
    }
  });
}

/* ---------- Glisser-déposer pour réordonner une liste ---------- */
function setupSortable(box, itemSel, onDone) {
  if (!box) return;
  box.addEventListener('pointerdown', e => {
    const grip = e.target.closest('.grip');
    if (!grip) return;
    e.preventDefault();
    const item = grip.closest(itemSel);
    if (!item) return;
    const items = () => $$(itemSel, box);
    let y0 = e.clientY, lastY = e.clientY, raf = 0;
    item.classList.add('dragging');
    // Zone qui défile (la feuille) : défilement auto quand le doigt approche du bord
    let sc = box.parentElement;
    while (sc && sc !== document.body && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
    const place = () => {
      item.style.transform = `translateY(${lastY - y0}px)`;
      const list = items(), i = list.indexOf(item);
      const r = item.getBoundingClientRect(), mid = r.top + r.height / 2;
      const prev = list[i - 1], next = list[i + 1];
      if (prev && mid < prev.getBoundingClientRect().top + prev.offsetHeight / 2) {
        const h = item.getBoundingClientRect().top;
        box.insertBefore(prev, item.nextSibling);
        y0 += item.getBoundingClientRect().top - h;
      } else if (next && mid > next.getBoundingClientRect().top + next.offsetHeight / 2) {
        const h = item.getBoundingClientRect().top;
        box.insertBefore(next, item);
        y0 += item.getBoundingClientRect().top - h;
      } else return false;
      item.style.transform = `translateY(${lastY - y0}px)`;
      items().forEach((x, n) => { const r = $('.rank', x); if (r) r.textContent = n + 1; });
      return true;
    };
    const auto = () => {
      raf = 0;
      if (!sc || sc === document.body) return;
      const r = sc.getBoundingClientRect(), edge = 80;
      const v = lastY < r.top + edge ? -Math.ceil((r.top + edge - lastY) / 3) : lastY > r.bottom - edge ? Math.ceil((lastY - r.bottom + edge) / 3) : 0;
      if (!v) return;
      const before = sc.scrollTop;
      sc.scrollTop += v;
      const d = sc.scrollTop - before;
      if (d) { y0 -= d; while (place()); }
      raf = requestAnimationFrame(auto);
    };
    const move = ev => {
      ev.preventDefault();
      lastY = ev.clientY;
      while (place());
      if (!raf) raf = requestAnimationFrame(auto);
    };
    const up = async () => {
      cancelAnimationFrame(raf); raf = 0;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      item.classList.remove('dragging');
      item.style.transform = '';
      await onDone(items().map(x => x.dataset.id));
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
}

/* ---------- Onglet Carnets ---------- */
function renderBooks() {
  const el = $('.view-books');
  const bs = shelfList();
  el.innerHTML = `<h1 class="page-title"><span class="seal">帳</span>Carnets</h1>
    ${bs.length ? `<div class="shelf">${bs.map(b => {
      const n = bookPages(b.id).length;
      return `<div class="bk" role="link" tabindex="0" data-id="${b.id}">
        <div class="bk-3d"><div class="bk-cover${b.photoIds?.[0] ? ' has-img' : ''}" ${b.photoIds?.[0] ? `data-bg="${b.photoIds[0]}"` : ''}>${b.photoIds?.[0] ? '' : '<span>御朱印帳</span>'}</div><div class="bk-pages"></div></div>
        <div class="bk-txt"><b>${esc(bookTemple(b)?.name || 'Carnet')}</b>
        <span class="muted small" data-pc="${b.id}">${pagesTxt(n)}</span>
        ${bookValue(b) ? `<span class="bk-value">${money(bookValue(b))}</span>` : ''}</div>
      </div>`;
    }).join('')}</div>`
    : `<div class="empty"><div class="empty-seal">御朱印帳</div><p>Aucun carnet.</p></div>`}
    <div class="spacer"></div>`;
  $$('[data-pc]', el).forEach(async s => {
    const gs = bookPages(s.dataset.pc);
    const n = pageCount(await Promise.all(gs.map(g => g.photoIds?.[0] ? photoDims(g.photoIds[0]) : null)), gs);
    s.textContent = pagesTxt(n);
  });
  $$('[data-bg]', el).forEach(d => thumbURL(d.dataset.bg, 500).then(u => { if (u) d.style.backgroundImage = `url("${u}")`; }));
  setupShelf($('.shelf', el));
}

// Toucher = ouvrir ; appui long = déplacer le carnet sur l'étagère
function setupShelf(shelf) {
  if (!shelf) return;
  let hold = null;
  shelf.addEventListener('contextmenu', e => e.preventDefault());
  shelf.addEventListener('touchmove', e => { if (hold?.drag) e.preventDefault(); }, { passive: false });
  shelf.addEventListener('pointerdown', e => {
    const bk = e.target.closest('.bk');
    if (!bk) return;
    const st = { bk, x: e.clientX, y: e.clientY, drag: false, moved: false, id: e.pointerId };
    st.timer = setTimeout(() => {
      st.drag = true; bk.classList.add('lifted'); navigator.vibrate?.(15);
      try { shelf.setPointerCapture(st.id); } catch {}
    }, 380);
    hold = st;
  });
  shelf.addEventListener('pointermove', e => {
    if (!hold || e.pointerId !== hold.id) return;
    const dx = e.clientX - hold.x, dy = e.clientY - hold.y;
    if (!hold.drag) {
      if (Math.hypot(dx, dy) > 8) { clearTimeout(hold.timer); hold.moved = true; }
      return;
    }
    e.preventDefault();
    hold.bk.style.transform = `translate(${dx}px, ${dy}px) scale(1.06)`;
    const others = $$('.bk', shelf).filter(x => x !== hold.bk);
    const over = others.find(x => { const r = x.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
    if (over) {
      const before = hold.bk.getBoundingClientRect();
      const list = $$('.bk', shelf);
      shelf.insertBefore(hold.bk, list.indexOf(over) > list.indexOf(hold.bk) ? over.nextSibling : over);
      const after = hold.bk.getBoundingClientRect();
      hold.x += after.left - before.left; hold.y += after.top - before.top;
      hold.bk.style.transform = `translate(${e.clientX - hold.x}px, ${e.clientY - hold.y}px) scale(1.06)`;
    }
  }, { passive: false });
  const end = async e => {
    if (!hold || e.pointerId !== hold.id) return;
    const st = hold; hold = null;
    clearTimeout(st.timer);
    if (st.drag) {
      st.bk.classList.remove('lifted'); st.bk.style.transform = '';
      for (const [n, el] of $$('.bk', shelf).entries()) {
        const p = await db.get('purchases', el.dataset.id);
        if (p && p.shelf !== n) { p.shelf = n; await db.put('purchases', p); }
      }
      await load();
    } else if (!st.moved && e.type === 'pointerup') location.hash = `#/book/${st.bk.dataset.id}`;
  };
  shelf.addEventListener('pointerup', end);
  shelf.addEventListener('pointercancel', end);
}

let bookView = null;
// Sens japonais (droite → gauche) par défaut ; l'autre sens se choisit dans les Paramètres
const bookRtl = () => localStorage.getItem('bookDir') !== 'ltr';
const book3d = () => import('./book3d.js');   // chargés seulement quand on en a besoin
async function renderBook() {
  const el = $('.view-book');
  // carnet d'un ami (#/ami/lui/carnet) : ses données viennent de sa page, on regarde sans rien modifier
  const own = S.bookOwner, d = own ? friendCache.get(own) : S;
  if (!d?.temples) { location.replace(`#/ami/${own}`); return; }
  const load = own ? id => friendPhoto(own, id) : id => thumbURL(id, 900);
  const b = d.purchases.find(p => p.id === S.detailId && p.item === 'goshuincho');
  if (bookView) { bookView.destroy(); bookView = null; }
  if (!b) { el.innerHTML = `<div class="empty"><p>Ce carnet n'existe plus.</p><button class="btn" data-go="#/${own ? `ami/${own}` : 'books'}">${own ? 'Retour' : 'Carnets'}</button></div>`; return; }
  const top = `<div class="book-top">
      <button class="round-btn" data-action="books-back" aria-label="Retour">${ICONS.back}</button>
      <div class="book-title"><b>${esc(bookTemple(b, d.temples)?.name || (own ? 'Carnet' : bookName(b)))}</b><span class="muted small book-count"></span></div>
      ${own ? avatarHTML(d.profile) : `<button class="round-btn" data-action="book-organize" aria-label="Réorganiser">${ICONS.edit}</button>`}
    </div>`;
  if (el.dataset.id !== b.id) { el.innerHTML = own ? `${top}<div class="book-stage"><i class="sk book-wait"></i></div>` : ''; el.dataset.id = b.id; }
  const gs = bookPages(b.id, d.purchases);
  const dims = own ? await friendDims(own, gs.map(g => g.photoIds?.[0])) : await Promise.all(gs.map(g => g.photoIds?.[0] ? photoDims(g.photoIds[0]) : null));
  const { mountAccordion } = await book3d();
  if (S.view !== 'book' || S.detailId !== b.id) return;
  const pages = [{ photoId: b.photoIds?.[0], cls: 'is-cover' }];
  let no = 0;   // numéro de page réel : triple page = 1, double page = 2
  gs.forEach((g, n) => {
    const ph = g.photoIds?.[0];
    if (ph && isWide(dims[n])) {
      const lab = isTriple(dims[n], g) ? `${++no}` : `${no + 1}-${no += 2}`;
      pages.push({ photoId: ph, half: 'L', g, lab }, { photoId: ph, half: 'R', g, lab });
    } else pages.push({ photoId: ph, cls: ph ? '' : 'is-blank', g, lab: `${++no}` });
  });
  pages.push({ photoId: b.photoIds?.[1], cls: 'is-cover is-back' });
  const total = no;
  el.innerHTML = `${top}<div class="book-stage"></div>`;
  const count = $('.book-count', el);
  let fi = S.bookFocus ? pages.findIndex(pg => pg.g?.id === S.bookFocus) : -1;
  if (fi > 0 && pages[fi].half === 'L') fi += 0.5;
  bookView = mountAccordion($('.book-stage', el), pages, {
    start: fi > 0 ? fi : null,
    rtl: bookRtl(),
    photoURL: load,
    near: own ? 4 : Infinity,   // chez un ami, seulement les pages proches : pas tout le carnet à télécharger
    onChange: i => {
      const g = pages[i]?.g;
      const no = pages[i]?.lab;
      S.bookFocus = g?.id || null;   // la synchro redessine le carnet ouvert : il reste à la page lue
      // ligne 1 : le temple du goshuin affiché ; ligne 2 : la page
      const tn = g ? deMacron(bookTemple(g, d.temples)?.name || '') : '';
      count.innerHTML = g ? `<span class="bc-temple">${esc(tn)}</span><span class="bc-page">${no} / ${total}</span>` : `<span class="bc-page">${i === 0 ? pagesTxt(total) : 'Dos'}</span>`;
    },
    onTap: i => {
      const ids = [...new Set(pages.filter(p => p.photoId).map(p => p.photoId))];
      const k = ids.indexOf(pages[i]?.photoId);
      if (k >= 0) viewer(ids, k, own ? load : undefined);
    },
  });
}

// Pages simples ou doubles chez un ami : on lit la taille des photos sans les télécharger
async function friendDims(uid, ids) {
  const key = id => `ami/${uid}/${id}`, todo = [...new Set(ids)].filter(id => id && !dimCache.has(key(id)));
  if (todo.length) (await cloud.photoSizes(uid, todo).catch(() => [])).forEach((s, i) => { if (s) dimCache.set(key(todo[i]), s); });
  return ids.map(id => dimCache.get(key(id)) || null);
}

function organizeBook(b) {
  const gs = bookPages(b.id);
  const sh = openSheet(`
    <header class="sheet-head"><button class="icon-btn" data-close aria-label="Fermer">✕</button>
      <h2>Réorganiser</h2><button class="btn small primary" data-org-save>OK</button></header>
    <div class="sheet-body">
      <div class="org-list">${gs.map((g, n) => `<div class="org-item" data-id="${g.id}">
        <span class="rank">${n + 1}</span>
        <div class="org-img">${g.photoIds?.[0] ? `<img data-photo="${g.photoIds[0]}" alt="">` : ''}</div>
        <div class="org-txt"><b>${esc(bookTemple(g)?.name || '')}</b><span class="muted small">${g.date ? fmtShort(g.date) : ''}</span></div>
        <button type="button" class="icon-btn small" data-out="${g.id}" aria-label="Retirer du carnet">✕</button>
        <span class="grip" aria-label="Déplacer">☰</span>
      </div>`).join('') || '<p class="muted">Aucun goshuin.</p>'}</div>
    </div>`, 'full');
  hydratePhotos(sh);
  // Rien n'est enregistré avant « OK »
  const removed = new Set();
  setupSortable($('.org-list', sh), '.org-item', () => {});
  sh.addEventListener('click', async e => {
    const out = e.target.closest('[data-out]');
    if (out) {
      removed.add(out.dataset.out);
      out.closest('.org-item').remove();
      $$('.org-item', sh).forEach((x, n) => { $('.rank', x).textContent = n + 1; });
      return;
    }
    if (!e.target.closest('[data-org-save]')) return;
    for (const id of removed) {
      const p = await db.get('purchases', id);
      if (p) { p.bookId = ''; delete p.bookPage; await db.put('purchases', p); }
    }
    for (const [n, id] of $$('.org-item', sh).map(x => x.dataset.id).entries()) {
      const p = await db.get('purchases', id);
      if (p && p.bookPage !== n + 1) { p.bookPage = n + 1; await db.put('purchases', p); }
    }
    await load();
    await closeSheet();
    toast('Ordre enregistré');
  });
  sh.parentElement._onClose = () => { if (S.view === 'book') renderBook(); };
}

/* ---------- Carte des préfectures (Collection) ---------- */
function setupPrefMap(box, data = null) {
  if (!box) return;
  const TS = data?.temples || S.temples, PS = data?.purchases || S.purchases;
  const svg = $('svg', box), tip = $('.pref-tip', box);
  const [, , BW, BH] = JAPAN_VIEWBOX.split(' ').map(Number);
  let vb = { x: 0, y: 0, w: BW, h: BH }, sel = null;
  let raf = 0, R = null;
  // un seul dessin par image, et la place de la carte n'est mesurée qu'au début du geste
  const setVB = () => {
    vb.w = Math.min(BW, Math.max(BW / 8, vb.w)); vb.h = vb.w * BH / BW;
    vb.x = Math.min(Math.max(vb.x, 0), BW - vb.w); vb.y = Math.min(Math.max(vb.y, 0), BH - vb.h);
    raf ||= requestAnimationFrame(paintVB);
  };
  const paintVB = () => {
    raf = 0;
    svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    // Carte entière : un doigt fait défiler la page ; zoomée : un doigt déplace la carte
    box.classList.toggle('zoomed', vb.w < BW - 1);
    if (sel) placeTip(sel);
  };
  const rect = () => R || svg.getBoundingClientRect();
  const zoomAt = (f, cx, cy) => {
    const r = rect();
    const px = vb.x + (cx - r.left) / r.width * vb.w, py = vb.y + (cy - r.top) / r.height * vb.h;
    vb.w = Math.min(BW, Math.max(BW / 8, vb.w / f)); vb.h = vb.w * BH / BW;
    vb.x = px - (cx - r.left) / r.width * vb.w; vb.y = py - (cy - r.top) / r.height * vb.h;
    setVB();
  };
  const tipText = (name, selected) => {
    const ts = TS.filter(t => t.prefecture === name);
    const n = PS.filter(p => ts.some(t => t.id === p.templeId)).length;
    return `<b>${esc(name)}</b> ${prefJa(name)}${ts.length ? `<br><small>${ts.length} lieu${ts.length > 1 ? 'x' : ''} · ${n} achat${n > 1 ? 's' : ''}</small>` : ''}`;
  };
  const placeTip = path => {
    const r = path.getBoundingClientRect(), b = box.getBoundingClientRect();
    tip.style.left = `${Math.min(Math.max(r.left + r.width / 2 - b.left, 90), b.width - 90)}px`;
    tip.style.top = `${Math.max(r.top - b.top, 40)}px`;
  };
  const select = path => {
    $$('path.sel', svg).forEach(x => x.classList.remove('sel'));
    sel = path;
    if (!path) { tip.hidden = true; return; }
    path.classList.add('sel');
    path.parentNode.appendChild(path);   // au premier plan, pour voir son contour
    tip.innerHTML = tipText(path.dataset.pref, true);
    tip.hidden = false;
    placeTip(path);
  };
  const tap = path => {
    if (!path) return select(null);
    if (path === sel && data) return select(null);
    if (path === sel) {
      S.focusPref = path.dataset.pref;
      S.mode = 'map'; localStorage.setItem('exMode', 'map');
      location.hash = '#/explore';
    } else select(path);
  };
  // Souris : le nom s'affiche au survol tant que rien n'est sélectionné
  svg.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons || sel) return;
    const path = e.target.closest('path.pref');
    $$('path.hover', svg).forEach(x => x.classList.remove('hover'));
    if (!path) { tip.hidden = true; return; }
    path.classList.add('hover');
    tip.innerHTML = tipText(path.dataset.pref, false);
    tip.hidden = false;
    placeTip(path);
  });
  svg.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse' && !sel) { tip.hidden = true; $$('path.hover', svg).forEach(x => x.classList.remove('hover')); }
  });
  svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.25 : 0.8, e.clientX, e.clientY); }, { passive: false });
  // Doigts / souris : toucher, glisser, pincer
  const pts = new Map();
  let down = null, pinchD = 0;
  svg.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    R ||= svg.getBoundingClientRect();
    if (pts.size === 1) down = { x: e.clientX, y: e.clientY, path: e.target.closest('path.pref'), moved: false, vx: vb.x, vy: vb.y };
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); if (down) down.moved = true; }
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size >= 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchD) zoomAt(d / pinchD, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinchD = d;
    } else if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (Math.hypot(dx, dy) > 6) down.moved = true;
      if (down.moved && vb.w < BW) {
        const r = rect();
        vb.x = down.vx - dx / r.width * vb.w; vb.y = down.vy - dy / r.height * vb.h;
        setVB();
      }
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    if (pts.size < 2) pinchD = 0;
    if (pts.size === 0) {
      if (down && !down.moved && e.type !== 'pointercancel') tap(down.path);   // annulé = la page défile
      down = R = null;
    } else if (pts.size === 1) {
      const [p] = [...pts.values()];
      down = { x: p.x, y: p.y, path: null, moved: true, vx: vb.x, vy: vb.y };
    }
  };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
}

/* ---------- Ajouter : une seule recherche pour un lieu connu ou nouveau ---------- */
function addFlow() {
  const sh = openSheet(`
    <header class="sheet-head"><button class="icon-btn" data-close aria-label="Fermer">✕</button><h2>Ajouter</h2><span class="head-space"></span></header>
    <div class="sheet-body add-body">
      <form class="add-search"><input type="search" placeholder="Temple ou sanctuaire" enterkeyhint="search" autocomplete="off"><button type="button" class="add-near" aria-label="Autour de moi">${ICONS.pin}</button><button type="submit" class="add-search-go" aria-label="Rechercher">${ICONS.search}</button></form>
      <div class="add-mine"></div>
      <div class="add-osm"></div>
      <button type="button" class="add-manual">Créer sans recherche</button>
    </div>`, 'tall');
  const input = $('input', sh), mine = $('.add-mine', sh), osm = $('.add-osm', sh);
  let rs = [], token = 0, found = [];
  const paintMine = () => {
    const ks = input.value.trim().length < 2 ? [] : queryParts(input.value).map(normName).filter(k => k.length >= 2);
    found = !ks.length ? [] : S.temples.filter(t => { const n = normName([t.name, t.nameJp, t.city].join(' ')); return ks.some(k => n.includes(k)); }).slice(0, 6);
    mine.innerHTML = found.length ? `<span class="flabel">Déjà visités</span>${found.map(t => `
      <button type="button" class="add-row" data-mine="${t.id}">
        ${t.photoId ? `<span class="add-thumb"><img data-photo="${t.photoId}" alt=""></span>` : `<span class="add-thumb seal">${kindMark(t.kind)}</span>`}
        <span class="add-txt"><b>${esc(t.name)}</b><small>${esc(place(t))}</small></span><span class="add-go">＋</span>
      </button>`).join('')}` : '';
    hydratePhotos(mine);
  };
  // near : rien d'écrit = les temples autour ; un nom = ce nom, du plus proche au plus loin
  const searchOSM = async (near = false) => {
    const q = input.value.trim();
    if (q.length < 2 && !near) { osm.innerHTML = ''; return; }
    const tok = ++token, label = near ? 'Autour de moi' : 'Au Japon';
    osm.innerHTML = `<span class="flabel">${label}</span><p class="muted small pad-s">Recherche…</p>`;
    let at = null;
    if (near) {
      try { at = await myPosition(); } catch { if (tok === token) osm.innerHTML = `<p class="muted small pad-s">Position indisponible.</p>`; return; }
      if (tok !== token) return;
    }
    try {
      rs = near && q.length < 2 ? await templesAround(at) : await searchTemples(q, at);
      if (tok !== token) return;
      const paint = () => {
        // un lieu déjà visité, déjà montré au-dessus, ne revient pas ici
        const shown = rs.map((r, n) => [r, n]).filter(([r]) => !found.some(t => hasLL(t) && samePlace(t, r)));
        osm.innerHTML = shown.length ? `<span class="flabel">${label}</span>${shown.map(([r, n]) => `
        <button type="button" class="add-row" data-osm="${n}">
          <span class="add-thumb seal">${kindMark(r.kind || 'tera')}</span>
          <span class="add-txt"><b>${esc(r.name || r.label)}</b><small>${whereTxt(r)}</small></span>
          ${r.km != null ? `<span class="add-km">${kmTxt(r.km)}</span>` : ''}
        </button>`).join('')}` : rs.length ? '' : `<span class="flabel">${label}</span><p class="muted small pad-s">Aucun résultat.</p>`; };
      paint();
      // romaji des lieux connus seulement en kanji : Wikidata (sûr) et lecture du nom, en même temps ; Wikidata a le dernier mot
      const kanjiOnly = rs.filter(r => !r.name && r.nameJp), noLink = rs.filter(r => r.nameJp && !r.wikidata && !r.commons);
      if (kanjiOnly.length) readingsFor(kanjiOnly).then(n => { if (n && tok === token) paint(); }).catch(() => {});
      if (noLink.length) romajiFor(noLink.slice(0, 40)).then(n => { if (n && tok === token) paint(); }).catch(() => {});
    } catch { if (tok === token) osm.innerHTML = `<p class="muted small pad-s">La recherche ne répond pas, réessaie.</p>`; }
  };
  $('.add-search', sh).addEventListener('submit', e => { e.preventDefault(); input.blur(); paintMine(); searchOSM(); });
  $('.add-near', sh).addEventListener('click', () => { input.blur(); paintMine(); searchOSM(true); });
  sh.addEventListener('click', async e => {
    const m = e.target.closest('[data-mine]'), o = e.target.closest('[data-osm]');
    if (m) { await closeSheet(); location.hash = `#/t/${m.dataset.mine}`; setTimeout(() => purchaseForm(m.dataset.mine), 200); }
    else if (o) {
      let p = rs[+o.dataset.osm];
      // choisi avant la fin de la recherche du lien Wikidata : on le cherche pour ce lieu seul (pour sa photo)
      if (!p.wikidata && !p.commons && p.nameJp) await Promise.race([romajiFor([p]).catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
      if (p.fromWd) {
        try { const rv = await Promise.race([reversePlace(p.lat, p.lng), new Promise(r => setTimeout(r, 4000))]); if (rv) p = { ...p, prefecture: rv.prefecture || p.prefecture, city: rv.city, address: rv.address }; } catch {}
      }
      templeForm(null, p);   // par-dessus la recherche : la croix y ramène
    }
    else if (e.target.closest('.add-manual')) { templeForm(null, input.value.trim() ? { name: input.value.trim() } : null); }
  });
  setTimeout(() => input.focus(), 250);
}

/* ---------- Formulaire temple ---------- */
function templeForm(existing, preset = null) {
  const isNew = !existing;
  const t = existing ? { ...existing } : { id: db.uid(), kind: 'tera', rating: 0, toat: false, createdAt: Date.now() };
  const toatOthers = toatList().filter(x => x.id !== t.id);
  const toatUsed = toatOthers.length;
  const toatFull = toatUsed >= TOAT_MAX && !t.toat;
  const sh = openSheet(`
    <header class="sheet-head"><button class="icon-btn" data-close aria-label="Fermer">✕</button>
      <h2>${isNew ? 'Nouveau lieu' : 'Modifier'}</h2>
      <button class="btn small primary" data-save>OK</button></header>
    <form class="sheet-body" novalidate>
      <div class="temple-photo"></div>
      <label class="field"><span>Nom</span><input name="name" placeholder="Kiyomizu-dera" autocomplete="off"><div class="dup"></div></label>
      <label class="field"><span>Nom japonais</span><input name="nameJp" lang="ja" placeholder="清水寺" autocomplete="off"></label>
      <div class="seg kind-seg" data-kinds>${Object.entries(KINDS).filter(([k]) => k !== 'autre').map(([k, v]) => `<button type="button" data-kind="${k}"><b>${v.mark}</b>${v.label}</button>`).join('')}</div>
      <div class="field"><span>Note</span><div class="rate-line" data-rating></div></div>
      <div class="toat-row">
        <label class="toat-check"><input type="checkbox" name="toat"><span>${toatBadge()} <small class="muted">${toatUsed} / ${TOAT_MAX}</small></span></label>
        ${toatFull ? `<label class="field toat-replace" hidden><span>À la place de</span><select name="toatReplace">
          <option value="">Choisir…</option>${toatOthers.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label>` : ''}
      </div>
      <div class="field loc-field"><span>Lieu</span>
        <div class="loc-row"><span class="loc-status"></span><button type="button" class="btn small" data-pick>Carte</button><button type="button" class="btn small" data-show-search>${ICONS.search}</button></div>
        <div class="search-row loc-search" hidden><input type="search" name="where" placeholder="Rechercher un lieu" enterkeyhint="search" autocomplete="off"><button type="button" class="btn" data-search>OK</button></div>
        <div class="results-box" hidden></div>
      </div>
      <div class="grid2">
        <label class="field"><span>Préfecture</span><select name="prefecture"><option value="">—</option>${PREFECTURES.map(p => `<option value="${p.fr}">${esc(p.fr)}</option>`).join('')}</select></label>
        <label class="field"><span>Ville</span><input name="city" autocomplete="off"></label>
      </div>
      <label class="field"><span>Commentaire</span><textarea name="comment" rows="3"></textarea></label>
      ${isNew ? '' : '<button type="button" class="link-danger" data-delete>Supprimer ce lieu</button>'}
    </form>`, 'full');

  const form = $('form', sh);
  const F = n => form.elements[n];
  F('name').value = t.name || '';
  F('nameJp').value = t.nameJp || '';
  F('prefecture').value = t.prefecture || '';
  F('city').value = tr(t.city || '');
  F('comment').value = t.comment || '';
  F('toat').checked = !!t.toat;
  const syncToat = () => { const r = $('.toat-replace', sh); if (r) r.hidden = !F('toat').checked; };
  F('toat').addEventListener('change', syncToat);

  const paintKind = () => $$('[data-kind]', sh).forEach(b => b.classList.toggle('on', b.dataset.kind === t.kind));
  const paintRating = () => {
    $('[data-rating]', sh).innerHTML = stars(t.rating, 'form-rate');
  };
  const paintLoc = () => {
    $('.loc-status', sh).innerHTML = hasLL(t) ? `${ICONS.pin}<span>Placé sur la carte</span>` : '<span class="muted">Non placé</span>';
  };
  // Photo du temple : 'keep' (actuelle), 'new' (trouvée ou choisie), 'none'
  const photo = { mode: t.photoId ? 'keep' : 'none', blob: null, url: '', credit: t.photoCredit || null, auto: false, searching: false, notFound: false };
  let photoToken = 0;
  const paintPhoto = () => {
    const box = $('.temple-photo', sh);
    const src = photo.mode === 'new' ? `src="${photo.url}"` : photo.mode === 'keep' ? `data-photo="${t.photoId}"` : '';
    const file = '<input type="file" accept="image/*" hidden data-photo-file>';
    if (photo.searching) box.innerHTML = '<div class="tp-empty"><span class="muted">Photo…</span></div>';
    else if (src) box.innerHTML = `<div class="tp-img"><img ${src} alt=""></div>
      <div class="tp-tools"><label class="tp-tool" aria-label="Changer">${ICONS.edit}${file}</label><button type="button" class="tp-tool" data-photo-rotate aria-label="Pivoter">↻</button><button type="button" class="tp-tool" data-photo-remove aria-label="Retirer">✕</button></div>
      ${photo.credit ? `<div class="credit">${esc(photo.credit.author || 'auteur inconnu')}${photo.credit.license ? ` · ${esc(photo.credit.license)}` : ''} · Wikimedia Commons</div>` : ''}`;
    else box.innerHTML = `<label class="tp-empty add">＋ Photo${file}</label>`;
    hydratePhotos(box);
  };
  const autoPhoto = async p => {
    if (!p.wikidata && !p.commons) { if (photo.mode === 'none' || photo.auto) { photo.mode = 'none'; photo.auto = false; photo.notFound = true; paintPhoto(); } return; }
    t.wikidata = p.wikidata || t.wikidata;
    if (photo.mode !== 'none' && !photo.auto) return;   // ne remplace pas une photo choisie à la main
    const tok = ++photoToken;
    photo.searching = true; paintPhoto();
    let found = null;
    try { found = await findTemplePhoto(p); } catch {}
    if (tok !== photoToken) return;
    photo.searching = false;
    if (found) Object.assign(photo, { mode: 'new', blob: found.blob, url: URL.createObjectURL(found.blob), credit: found.credit, auto: true, notFound: false });
    else Object.assign(photo, { mode: 'none', blob: null, url: '', credit: null, auto: false, notFound: true });
    paintPhoto();
  };
  sh.addEventListener('change', async e => {
    if (!e.target.matches('[data-photo-file]') || !e.target.files[0]) return;
    photoToken++;
    const blob = await compress(e.target.files[0]);
    Object.assign(photo, { mode: 'new', blob, url: URL.createObjectURL(blob), credit: null, auto: false, searching: false, notFound: false });
    paintPhoto();
  });

  paintKind(); paintRating(); paintLoc(); paintPhoto();

  const applyPlace = (p, overwrite) => {
    t.lat = p.lat; t.lng = p.lng;
    const set = (n, v) => { if (v && (overwrite || !F(n).value)) F(n).value = deMacron(v); };
    set('name', p.name || (overwrite ? p.label : ''));
    set('nameJp', p.nameJp);
    set('prefecture', p.prefecture);
    if (p.city && (overwrite || !F('city').value)) { t.city = deMacron(p.city); F('city').value = tr(t.city); }
    if (p.kind && (overwrite || isNew)) { t.kind = p.kind; paintKind(); }
    paintLoc();
  };

  const doSearch = async () => {
    const q = F('where').value.trim();
    const box = $('.results-box', sh);
    if (!q) return;
    box.hidden = false;
    box.innerHTML = '<p class="muted pad-s">Recherche…</p>';
    try {
      const rs = await searchPlace(q);
      box.innerHTML = rs.length
        ? rs.map((r, n) => `<button type="button" class="result" data-r="${n}"><b>${esc(r.label)}</b><small>${whereTxt(r)}</small></button>`).join('')
        : '<p class="muted pad-s">Aucun résultat.</p>';
      box.onclick = e => {
        const b = e.target.closest('[data-r]');
        if (!b) return;
        applyPlace(rs[+b.dataset.r], true);
        autoPhoto(rs[+b.dataset.r]);
        box.hidden = true;
        F('where').value = '';
        $('.loc-search', sh).hidden = true;
      };
    } catch {
      box.innerHTML = '<p class="muted pad-s">Hors connexion.</p>';
    }
  };

  setTimeout(() => {
    if (preset?.lat != null) { applyPlace(preset, true); autoPhoto(preset); }
    else if (preset?.name) F('name').value = preset.name;
    if (isNew && !preset) F('name').focus();
  }, 0);

  // Doublons
  F('name').addEventListener('input', () => {
    const v = norm(F('name').value).trim();
    const d = v.length > 2 && S.temples.find(x => x.id !== t.id && (norm(x.name).includes(v) || v.includes(norm(x.name))));
    $('.dup', sh).innerHTML = d ? `Déjà visité : <button type="button" class="dup-link" data-goto="${d.id}">${esc(d.name)}</button>` : '';
  });

  sh.addEventListener('click', async e => {
    const b = e.target.closest('button, a');
    if (!b) return;
    if (b.dataset.goto) { e.preventDefault(); await closeAll(); location.hash = `#/t/${b.dataset.goto}`; return; }
    if (b.dataset.kind) { t.kind = b.dataset.kind; paintKind(); }
    else if (b.dataset.action === 'form-rate') { const v = +b.dataset.value; t.rating = t.rating === v ? 0 : v; paintRating(); }
    else if (b.hasAttribute('data-search')) doSearch();
    else if (b.hasAttribute('data-show-search')) { const r = $('.loc-search', sh); r.hidden = !r.hidden; if (!r.hidden) F('where').focus(); }
    else if (b.hasAttribute('data-photo-rotate')) {
      const src = photo.mode === 'new' ? photo.blob : await blobOf(t.photoId);
      if (!src) return;
      const blob = await rotateBlob(src);
      Object.assign(photo, { mode: 'new', blob, url: URL.createObjectURL(blob) });
      paintPhoto();
    }
    else if (b.hasAttribute('data-photo-remove')) { photoToken++; Object.assign(photo, { mode: 'none', blob: null, url: '', credit: null, auto: false, notFound: false }); paintPhoto(); }
    else if (b.hasAttribute('data-pick')) {
      const ll = await pickOnMap(hasLL(t) ? [t.lat, t.lng] : null, t.kind);
      if (!ll) return;
      t.lat = ll.lat; t.lng = ll.lng; paintLoc();
      reversePlace(ll.lat, ll.lng).then(p => {
        if (!p) return;
        applyPlace({ ...p, lat: ll.lat, lng: ll.lng, name: p.isWorship ? p.name : '', label: '' }, false);
        if (p.isWorship) autoPhoto(p);   // seulement si l'épingle est posée sur un temple/sanctuaire connu
      }).catch(() => {});
    }
    else if (b.hasAttribute('data-delete')) {
      const n = S.purchases.filter(p => p.templeId === t.id).length;
      const ok = await ask(`Supprimer ${esc(t.name)} ?`, n ? `Avec ses ${n} achat${n > 1 ? 's' : ''} et leurs photos.` : '',
        [{ label: 'Supprimer', value: true, cls: 'danger' }]);
      if (!ok) return;
      await db.deleteTemple(t.id);
      await load();
      await closeSheet();
      toast('Lieu supprimé');
      location.hash = '#/explore';
    }
    else if (b.hasAttribute('data-save')) save();
  });
  F('where').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doSearch(); } });
  form.addEventListener('submit', e => { e.preventDefault(); });

  async function save() {
    t.name = F('name').value.trim();
    if (!t.name) { F('name').focus(); toast('Il manque le nom'); return; }
    t.nameJp = F('nameJp').value.trim();
    t.prefecture = F('prefecture').value;
    const city = F('city').value.trim();
    if (city !== tr(t.city || '')) t.city = city;   // ville non modifiée : on garde la forme d'origine, pas la traduction
    t.comment = F('comment').value.trim();
    const wasToat = !!existing?.toat;
    t.toat = F('toat').checked;
    let replaced = null;
    if (t.toat && !wasToat) {
      if (toatOthers.length >= TOAT_MAX) {
        replaced = toatOthers.find(x => x.id === F('toatReplace')?.value);
        if (!replaced) { toast('Choisis le temple que ce TOAT remplace'); F('toatReplace')?.focus(); return; }
      }
    }
    delete t.toatRank;
    if (photo.mode === 'new') {
      t.photoId = db.uid();
      await db.put('photos', { id: t.photoId, blob: photo.blob, createdAt: Date.now() }); forgetPhoto(t.photoId);
      urlCache.set(t.photoId, photo.url);
      t.photoCredit = photo.credit || null;
    } else if (photo.mode === 'none' && t.photoId) {
      delete t.photoId; delete t.photoCredit;
    }
    t.updatedAt = Date.now();
    await db.put('temples', t);
    // l'ancienne photo part en dernier : si le stockage est plein, elle est toujours là
    const old = existing?.photoId;
    if (old && old !== t.photoId) { await db.del('photos', old); urlCache.delete(old); }
    if (replaced) {
      const r = await db.get('temples', replaced.id);
      if (r) { r.toat = false; delete r.toatRank; await db.put('temples', r); }
    }
    navigator.storage?.persist?.().catch(() => {});
    await load();
    await closeAll();
    if (isNew) {
      location.hash = `#/t/${t.id}`;
      setTimeout(() => purchaseForm(t.id), 150);
    } else { toast('Enregistré'); render(); }
  }
}

/* ---------- Formulaire achat ---------- */
function purchaseForm(templeId, existing, presetDate) {
  const isNew = !existing;
  const temple = S.temples.find(x => x.id === templeId);
  const p = existing
    ? { ...existing, photoIds: [...(existing.photoIds || [])] }
    : { id: db.uid(), templeId, date: presetDate || today(), item: 'ecrit', price: '', note: '', photoIds: [], createdAt: Date.now() };
  const photos = p.photoIds.map(id => ({ id, existing: true }));
  const removed = [];

  const sh = openSheet(`
    <header class="sheet-head"><button class="icon-btn" data-close aria-label="Fermer">✕</button>
      <h2>${esc(temple?.name || '')}</h2>
      <button class="btn small primary" data-save>OK</button></header>
    <form class="sheet-body" novalidate>
      <div class="field">
        <div class="photo-grid"></div></div>
      <div class="field"><span>Type</span>
        <div class="item-grid">${Object.entries(ITEMS).map(([k, v]) => `<button type="button" data-item="${k}"><b>${v.icon}</b>${v.short}</button>`).join('')}</div></div>
      <div class="field book-field"><span>Carnet</span><div class="book-pick">
        <button type="button" class="none" data-book="" aria-label="Aucun carnet">✕</button>
        ${booksList().filter(b => b.id !== p.id).map(b => `<button type="button" data-book="${b.id}" ${b.photoIds?.[0] ? `data-bg="${b.photoIds[0]}"` : ''} aria-label="${esc(bookName(b))}"></button>`).join('')}
      </div></div>
 <button type="button" class="set-toggle fold-field" data-fold role="switch"><span>Triple page</span><i class="sw"></i></button>
      <label class="field"><span>Précision</span><input name="note" placeholder="Édition limitée, saisonnier…" autocomplete="off"></label>
      <div class="grid2">
        <label class="field"><span>Date</span><input type="date" name="date"></label>
        <label class="field"><span>Prix</span><div class="yen-input"><i>¥</i><input name="price" type="number" inputmode="numeric" min="0" step="1" placeholder="500"></div></label>
      </div>
      ${isNew ? '<button type="button" class="btn wide" data-save-more>＋ Encore un</button>' : '<button type="button" class="link-danger" data-delete>Supprimer</button>'}
    </form>`, 'full');

  const form = $('form', sh);
  const F = n => form.elements[n];
  F('note').value = p.note || '';
  F('date').value = p.date || today();
  F('price').value = p.price ?? '';
  let bookSel = p.bookId ?? (isNew ? bookForDate(p.date) : '');
  const paintBook = () => $$('[data-book]', sh).forEach(b => b.classList.toggle('on', b.dataset.book === bookSel));
  $$('.book-pick [data-bg]', sh).forEach(d => thumbURL(d.dataset.bg, 200).then(u => { if (u) d.style.backgroundImage = `url("${u}")`; }));
  paintBook();
  $('.book-pick', sh).addEventListener('click', e => { const b = e.target.closest('[data-book]'); if (b) { bookSel = b.dataset.book; paintBook(); } });

  const notePh = { ecrit: 'Édition limitée, saisonnier…', imprime: 'Édition limitée, saisonnier…', goshuincho: 'Couleur, motif du carnet…', autre: 'Omamori, ema…' };
  const paintItem = () => {
    $$('[data-item]', sh).forEach(b => b.classList.toggle('on', b.dataset.item === p.item));
    F('note').placeholder = notePh[p.item] || '';
    $('.book-field', sh).hidden = !BOOKABLE.includes(p.item) || !booksList().filter(b => b.id !== p.id).length;
    $('.fold-field', sh).hidden = !BOOKABLE.includes(p.item);
    $('.fold-field', sh).setAttribute('aria-checked', !!p.fold3);
    $('.fold-field .sw', sh).classList.toggle('on', !!p.fold3);
  };
  $('.fold-field', sh).addEventListener('click', () => { p.fold3 = !p.fold3; paintItem(); });
  const paintPhotos = () => {
    const g = $('.photo-grid', sh);
    g.innerHTML = photos.map((ph, n) => `<div class="thumb">${ph.url ? `<img src="${ph.url}" alt="">` : `<img data-photo="${ph.id}" alt="">`}<button type="button" class="rm" data-rm="${n}" aria-label="Retirer">✕</button><button type="button" class="rot" data-rot="${n}" aria-label="Pivoter">↻</button><button type="button" class="crop" data-crop="${n}" aria-label="Recadrer">⛶</button></div>`).join('') +
      `<label class="thumb add-photo"><input type="file" accept="image/*" multiple hidden><span>＋</span></label>`;
    hydratePhotos(g);
    $('input[type=file]', g).addEventListener('change', async e => {
      const files = [...e.target.files];
      if (!files.length) return;
      for (const f of files) {
        try {
          const edited = await editPhoto(f);
          if (!edited) continue;
          const blob = await compress(edited);
          photos.push({ id: db.uid(), blob, url: URL.createObjectURL(blob) });
        } catch { toast('Impossible de lire une photo'); }
      }
      paintPhotos();
    });
  };
  paintItem(); paintPhotos();

  sh.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.item) { p.item = b.dataset.item; paintItem(); }
    else if (b.dataset.crop != null) {
      const n = +b.dataset.crop, ph = photos[n];
      const src = ph.blob || await blobOf(ph.id);
      if (!src) return;
      const edited = await editPhoto(src, { full: true });   // déjà recadrée : on part de la photo entière
      if (!edited) return;
      const blob = await compress(edited);
      if (ph.existing) removed.push(ph.id);
      photos[n] = { id: db.uid(), blob, url: URL.createObjectURL(blob) };
      paintPhotos();
    }
    else if (b.dataset.rot != null) {
      const n = +b.dataset.rot, ph = photos[n];
      const src = ph.blob || await blobOf(ph.id);
      if (!src) return;
      const blob = await rotateBlob(src);
      if (ph.existing) removed.push(ph.id);
      photos[n] = { id: db.uid(), blob, url: URL.createObjectURL(blob) };
      paintPhotos();
    }
    else if (b.dataset.rm != null) {
      const [ph] = photos.splice(+b.dataset.rm, 1);
      if (ph.existing) removed.push(ph.id);
      paintPhotos();
    }
    else if (b.hasAttribute('data-save')) save(false);
    else if (b.hasAttribute('data-save-more')) save(true);
    else if (b.hasAttribute('data-delete')) {
      const ok = await ask('Supprimer cet achat ?', '', [{ label: 'Supprimer', value: true, cls: 'danger' }]);
      if (!ok) return;
      await db.deletePurchase(existing);
      await load();
      await closeSheet();
      toast('Achat supprimé');
      render();
    }
  });

  async function save(more) {
    p.note = F('note').value.trim();
    p.date = F('date').value || today();
    const pr = F('price').value;
    p.price = pr === '' ? '' : Math.max(0, Math.round(+pr));
    if (BOOKABLE.includes(p.item)) {
      const nb = bookSel;
      if (nb !== (existing?.bookId ?? null)) {
        p.bookId = nb;
        p.bookPage = nb ? Math.max(0, ...S.purchases.filter(x => x.bookId === nb && x.id !== p.id).map(x => x.bookPage || 0)) + 1 : undefined;
      }
    } else { delete p.bookId; delete p.bookPage; }
    if (!p.fold3 || !BOOKABLE.includes(p.item)) delete p.fold3;
    for (const ph of photos) if (!ph.existing) await db.put('photos', { id: ph.id, blob: ph.blob, createdAt: Date.now() });
    p.photoIds = photos.map(ph => ph.id);
    photos.forEach(ph => { if (ph.url) urlCache.set(ph.id, ph.url); });
    p.updatedAt = Date.now();
    await db.put('purchases', p);
    for (const id of removed) { await db.del('photos', id); urlCache.delete(id); }
    navigator.storage?.persist?.().catch(() => {});
    await load();
    await closeSheet();
    render();
    if (more) setTimeout(() => purchaseForm(templeId, null, p.date), 150);
  }
}

/* ---------- Sauvegarde ---------- */
const blobToDataURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });

async function exportData() {
  toast('Préparation de la sauvegarde…');
  const [temples, purchases, photos] = await Promise.all([db.getAll('temples'), db.getAll('purchases'), db.getAll('photos')]);
  const ph = [];
  for (const p of photos) ph.push({ id: p.id, createdAt: p.createdAt, data: await blobToDataURL(p.blob) });
  const json = JSON.stringify({ app: 'goshuin', version: 1, exportedAt: new Date().toISOString(), temples, purchases, photos: ph });
  const name = `goshuin-sauvegarde-${today()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  let done = false;
  if (navigator.canShare?.({ files: [file] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file], title: 'Sauvegarde Goshuin' }); done = true; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  if (!done) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  localStorage.setItem('lastExport', Date.now());
  toast('Sauvegarde exportée');
  const line = $('.b-backup p');
  if (line?.firstChild) { line.className = 'muted'; line.firstChild.textContent = 'Sauvegardé aujourd\'hui'; }
  if (S.view === 'bilan') renderBilan();
}

const okId = v => typeof v === 'string' && /^[\w-]{1,64}$/.test(v);
function cleanRecord(r) {
  if (!r || typeof r !== 'object' || !okId(r.id)) return null;
  const o = { ...r };
  for (const k of ['photoId', 'templeId', 'bookId']) if (o[k] && !okId(o[k])) delete o[k];
  if (o.photoIds) o.photoIds = Array.isArray(o.photoIds) ? o.photoIds.filter(okId) : [];
  for (const k of ['name', 'nameJp', 'nameBefore', 'city', 'prefecture', 'address', 'comment', 'note', 'date']) if (o[k] != null && typeof o[k] !== 'string') o[k] = String(o[k]);
  if (o.date && !/^\d{4}-\d\d-\d\d$/.test(o.date)) o.date = '';
  if (o.rating != null) o.rating = Math.min(4, Math.max(0, Math.round(+o.rating) || 0));
  if (o.price !== '' && o.price != null) o.price = Number.isFinite(+o.price) ? +o.price : '';
  if (o.item != null && !ITEMS[o.item]) o.item = 'autre';
  if (o.kind != null && !KINDS[o.kind]) o.kind = 'tera';
  if (o.photoCredit && !/^https:\/\//.test(o.photoCredit.url || '')) delete o.photoCredit;
  return o;
}
async function importData(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch { toast('Ce fichier n\'est pas une sauvegarde valide'); return; }
  if (data?.app !== 'goshuin' || !Array.isArray(data.temples)) { toast('Ce fichier n\'est pas une sauvegarde Goshuin'); return; }
  data.temples = data.temples.map(cleanRecord).filter(Boolean);
  data.purchases = (Array.isArray(data.purchases) ? data.purchases : []).map(cleanRecord).filter(Boolean);
  data.photos = (Array.isArray(data.photos) ? data.photos : []).filter(p => okId(p?.id) && /^data:(image\/(?!svg)[\w.+-]+|application\/octet-stream)?;base64,/.test(p.data));
  const mode = await ask('Importer la sauvegarde',
    `Le fichier contient ${data.temples.length} temple(s), ${data.purchases?.length || 0} achat(s) et ${data.photos?.length || 0} photo(s)${data.exportedAt ? `, exporté le ${new Date(data.exportedAt).toLocaleDateString('fr-FR')}` : ''}.`,
    [{ label: 'Ajouter à ma collection', value: 'merge' },
     { label: 'Remplacer toute ma collection', value: 'replace', cls: 'danger' }]);
  if (!mode) return;
  toast('Import en cours…');
  const photos = [];
  for (const p of data.photos || []) {
    try { photos.push({ id: p.id, createdAt: p.createdAt, blob: await (await fetch(p.data)).blob() }); } catch {}
  }
  try { await db.bulkPut({ temples: data.temples, purchases: data.purchases || [], photos }, false, mode === 'replace'); }
  catch (e) { console.warn('import', e); toast('Import impossible, rien n\'a changé'); return; }
  if (mode === 'replace') [urlCache, dimCache, thumbCache].forEach(m => m.clear());
  await load(true);
  fitted = false;
  setTimeout(autoFillPhotos, 500);
  const n = S.temples.filter(t => t.toat).length;
  if ($('.sheet.settings')) await closeSheet();
  toast(n > TOAT_MAX ? `Import terminé. Attention : ${n} TOAT, le maximum est ${TOAT_MAX}.` : 'Import terminé');
  render();
}

/* ---------- Navigation ---------- */
const VIEWS = ['explore', 't', 'books', 'book', 'social', 'bilan', 'ami', 'add'];
// Chaque page de l'historique reçoit un numéro : un numéro plus petit que l'actuel = vrai « retour »
let prevView = null, navCur = 0, navMax = +sessionStorage.getItem('navMax') || 0;
function route() {
  let [view, id, sub] = (location.hash.replace(/^#\/?/, '') || 'explore').split('/');
  const okId = x => /^[\w-]{1,64}$/.test(x || '');
  S.bookOwner = view === 'ami' && okId(id) && okId(sub) ? id : null;   // #/ami/lui/carnet : un carnet de cet ami
  if (S.bookOwner) [view, id, sub] = ['book', sub, null];
  const hs = history.state;
  let isBack = false;
  if (typeof hs?.navI === 'number') { isBack = hs.navI < navCur; navCur = hs.navI; }
  else { navCur = ++navMax; sessionStorage.setItem('navMax', navMax); history.replaceState({ ...(hs || {}), navI: navCur }, ''); }
  // depuis un onglet, un « retour » ne ramène jamais sur une page intérieure (profil d'un ami…)
  if (isBack && TAB_ROOTS.includes(prevView) && !TAB_ROOTS.includes(view) && VIEWS.includes(view)) { location.replace(`#/${prevView}`); return; }
  S.bookFocus = view === 'book' ? sub || null : null;
  S.view = VIEWS.includes(view) ? view : 'explore';
  const from = prevView;
  prevView = S.view;
  if (from === 'ami') friendY = S.bookOwner ? scrollY : 0; else if (from !== 'book') friendY = 0;
  if (S.view !== 'book' && bookView) { bookView.destroy(); bookView = null; }
  S.detailId = okId(id) ? id : null;   // identifiant venu de l'adresse : jamais de caractères spéciaux
  const mine = localStorage.getItem('theme');
  if (S.view !== 'ami' && !S.bookOwner && THEMES[mine] && theme !== mine) applyTheme(mine, false);
  // clavier fermé avant de cacher la page de son champ, sinon iOS garde l'écran décalé
  if (from && from !== S.view && document.activeElement?.matches('input, textarea')) document.activeElement.blur();
  tabsRest();
  $$('.view').forEach(v => { v.hidden = v.dataset.view !== S.view; });
  const tab = { t: 'explore', book: 'books', ami: 'social', add: 'social' }[S.bookOwner ? 'ami' : S.view] || S.view;
  $$('.tab[data-tab]').forEach(a => { const on = a.dataset.tab === tab; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  placeTabInd(!!from);
  document.body.dataset.view = S.view;
  if (S.view !== 'explore') { hidePeek(); if (S.sel) { S.sel = null; paintSelBar(); } }
  syncFx();
  render();
  if (S.view === 't' || (from && from !== S.view && !isBack)) window.scrollTo(0, 0);
  if (from && from !== S.view && !isBack && landed !== S.view) enterView(from);
  landed = null;
}
// Un onglet arrive du côté où il se trouve dans la barre, une page intérieure depuis la droite.
// Rien au retour (l'iPhone a sa propre animation) ni sur la carte (vue la plus ouverte).
function enterView(from) {
  const v = $(`.view[data-view="${S.view}"]`);
  if (!v || S.view === 'explore' || !animOn()) return;
  const a = TAB_ROOTS.indexOf(from), b = TAB_ROOTS.indexOf(S.view), x = lessMotion() ? 0 : b < 0 ? 28 : a < 0 ? 0 : Math.sign(b - a) * 18;
  const an = v.animate([{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'none' }], { duration: x ? 240 : 150, easing: EASE_OUT });
  setTimeout(() => an.cancel(), 400);   // une animation bloquée par le téléphone ne doit jamais laisser la page invisible
}

function render() {
  if (landed === S.view) return;   // déjà dessiné pendant le glissement
  if (swipe?.on) { swipe.late = true; return; }   // jamais redessiner sous le doigt : ce sera fait à l'arrivée
  if (S.view === 'explore') renderExplore();
  else if (S.view === 't') renderDetail();
  else if (S.view === 'bilan') renderBilan();
  else if (S.view === 'social') renderSocial();
  else if (S.view === 'books') renderBooks();
  else if (S.view === 'book') renderBook();
  else if (S.view === 'ami') renderFriend(S.detailId);
  else if (S.view === 'add') { const code = S.detailId; location.replace('#/social'); if (code) addFriendFlow(code); }
}

function setMode(m) {
  S.mode = m;
  localStorage.setItem('exMode', m);
  renderExplore();
}

/* ---------- Événements globaux ---------- */
function blockPageZoom() {
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(n => document.addEventListener(n, e => e.preventDefault(), { passive: false }));
  // Android : c'est `touch-action` (style.css) qui bloque le zoom. Pas d'écouteur touchmove ici : il ralentissait tout défilement.
}

// Barre du bas : glisser le pouce sur les onglets pour passer de l'un à l'autre
function slideTabs() {
  const bar = $('.tabbar'), ind = $('.tab-ind', bar), tabs = $$('.tab', bar);
  let st = null, blockClick = 0;
  const under = x => tabs.find(t => { const r = t.getBoundingClientRect(); return x >= r.left && x < r.right; }) || (x < tabs[0].getBoundingClientRect().left ? tabs[0] : tabs[tabs.length - 1]);
  const moveInd = (x, anim) => {
    const r = bar.getBoundingClientRect(), wTab = r.width / tabs.length;
    const left = Math.max(0, Math.min(r.width - wTab, x - r.left - wTab / 2));
    ind.style.transition = anim ? '' : 'none';
    ind.style.transform = `translateX(${left}px)`;
  };
  const hover = t => tabs.forEach(x => x.classList.toggle('hov', x === t));
  bar.addEventListener('touchstart', e => {
    st = { x: e.touches[0].clientX, slide: false };
  }, { passive: true });
  bar.addEventListener('touchmove', e => {
    if (!st) return;
    const x = e.touches[0].clientX;
    if (!st.slide && Math.abs(x - st.x) > 8) { st.slide = true; bar.classList.add('sliding'); }
    if (!st.slide) return;
    e.preventDefault();
    moveInd(x, false);
    hover(under(x));
  }, { passive: false });
  const end = e => {
    if (!st) return;
    const was = st.slide; st = null;
    bar.classList.remove('sliding');
    hover(null);
    if (!was) return;
    blockClick = Date.now();
    const x = e.changedTouches?.[0]?.clientX;
    const t = x == null ? null : under(x);
    if (t && t.dataset.tab !== S.view) goTab(t.dataset.tab);
    else placeTabInd(true);
  };
  bar.addEventListener('touchend', end);
  bar.addEventListener('touchcancel', end);
  bar.addEventListener('click', e => { if (Date.now() - blockClick < 500) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  addEventListener('resize', () => placeTabInd(false));
}
function placeTabInd(anim = true) {
  const bar = $('.tabbar'), ind = $('.tab-ind', bar), on = $('.tab.on', bar);
  if (!ind) return;
  if (!on) { ind.style.opacity = '0'; return; }
  ind.style.opacity = '';
  ind.style.transition = anim ? '' : 'none';
  ind.style.transform = `translateX(${on.offsetLeft}px)`;
}

// Glisser d'un onglet à l'autre : la page suit le doigt, sa voisine arrive à côté.
// Sur la carte, qui a besoin du doigt pour bouger, le geste part du bord droit de l'écran.
// `swipe` = le geste, puis l'arrivée, en cours. Toute page affichée passe par tabsRest() : aucune vue ne peut rester décalée.
let swipe = null, landed = null;
const tabView = n => $(`.view[data-view="${n}"]`);
function tabsRest() {
  clearTimeout(swipe?.timer); swipe?.off.abort(); swipe = null;
  TAB_ROOTS.forEach(n => { const v = tabView(n); v.classList.remove('tab-drag', 'tab-peek'); v.style.transform = v.style.transition = ''; });
}
// Change d'onglet tout de suite (sans attendre « hashchange », pendant lequel un nouveau geste partait de l'ancienne page)
function goTab(name) {
  if (S.view === name && location.hash === `#/${name}`) return;
  history.replaceState(history.state, '', `#/${name}`);
  route();
}
function swipeTabs() {
  const EDGE = 30, RENDER = { explore: renderExplore, books: renderBooks, social: renderSocial, bilan: renderBilan };
  const slidesX = el => { for (; el && !el.classList.contains('view'); el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true; return false; };
  const move = (v, x, anim = 'none') => { v.style.transition = anim; v.style.transform = `translate3d(${x}px, 0, 0)`; };
  const indicator = (dx, anim = 'none') => {
    const ind = $('.tab-ind');
    ind.style.transition = anim;
    ind.style.transform = `translateX(${(swipe.i - dx / innerWidth) * swipe.tabW}px)`;
  };
  const drop = v => { if (v) { v.hidden = true; v.classList.remove('tab-peek', 'tab-drag'); v.style.transform = v.style.transition = ''; } };
  const finish = () => {
    const { go, nb, late, i, dir } = swipe;
    if (go) { goTab(landed = TAB_ROOTS[i + dir]); if (late) render(); return; }
    tabsRest(); drop(nb); placeTabInd(false);
    if (late) render();
  };
  document.addEventListener('touchstart', e => {
    if (swipe?.timer) finish();   // on repose le doigt pendant l'arrivée : elle se termine tout de suite
    if (swipe) { if (swipe.on) end(e); else tabsRest(); return; }   // un deuxième doigt annule
    if (e.touches.length > 1 || !TAB_ROOTS.includes(S.view) || sheets.length || S.sel || e.target.closest?.('.tabbar, .fab, .fr-notif') || $('.viewer, .editor, .src-pick')) return;
    const x = e.touches[0].clientX, y = e.touches[0].clientY;
    if (e.target.closest('#map')) { if (x < innerWidth - EDGE) return; e.stopPropagation(); }   // la carte ne bouge pas en même temps
    else if (e.target.closest('select, .pref-map.zoomed') || slidesX(e.target)) return;
    swipe = { x, y, i: TAB_ROOTS.indexOf(S.view), cur: tabView(S.view), nb: null, dir: 0, dx: 0, pts: [[x, e.timeStamp]], off: new AbortController(), tabW: $('.tab-ind').offsetWidth };
    // si la page est redessinée sous le doigt, l'élément touché quitte le document et ses événements n'y remontent plus : on l'écoute aussi
    const o = { passive: !isIOS, signal: swipe.off.signal };
    e.target.addEventListener('touchmove', onMove, o); e.target.addEventListener('touchend', end, o); e.target.addEventListener('touchcancel', end, o);
  }, { passive: true, capture: true });
  const onMove = e => {
    const s = swipe;
    if (!s || s.timer || s.ev === e) return;
    s.ev = e;
    if (e.touches.length > 1) return end(e);
    const x = e.touches[0].clientX, dx = x - s.x, dy = e.touches[0].clientY - s.y;
    if (!s.on) {
      if (Math.abs(dy) > 8 && Math.abs(dy) >= Math.abs(dx)) return tabsRest();
      if (Math.abs(dx) > Math.abs(dy) && e.cancelable) e.preventDefault();   // sinon l'iPhone lance aussi le défilement vertical
      if (Math.abs(dx) < 10) return;
      if ($('.bk.lifted')) return tabsRest();
      s.on = true; s.x = x;
      s.cur.getAnimations().forEach(a => a.cancel());   // l'arrivée de la page (enterView) masquerait le suivi du doigt
      s.cur.classList.add('tab-drag');
      if (document.activeElement?.matches('input, textarea')) document.activeElement.blur();
      hidePeek();
      return;
    }
    if (e.cancelable) e.preventDefault();
    s.pts.push([x, e.timeStamp]); if (s.pts.length > 6) s.pts.shift();
    const dir = dx < 0 ? 1 : -1, n = TAB_ROOTS[s.i + dir];
    if (dir !== s.dir) {
      drop(s.nb);
      s.dir = dir; s.nb = n ? tabView(n) : null;
      if (s.nb) { s.nb.hidden = false; s.nb.classList.add('tab-peek', 'tab-drag'); RENDER[n](); }
    }
    s.dx = s.nb ? dx : 0;   // premier et dernier onglet : rien à côté, la page ne bouge pas
    move(s.cur, s.dx);
    if (s.nb) move(s.nb, s.dx + dir * innerWidth);
    indicator(s.dx);
  };
  const end = e => {
    const s = swipe;
    if (!s || s.timer) return;
    if (!s.on || !s.nb) { const n = s.nb; tabsRest(); drop(n); placeTabInd(false); if (s.late) render(); return; }
    const [x0, t0] = s.pts[0], [x1, t1] = s.pts.at(-1), v = (x1 - x0) / Math.max(1, t1 - t0) * (e.timeStamp - t1 < 80 ? 1 : 0);   // doigt arrêté avant de lâcher : pas d'élan
    s.go = e.type === 'touchend' && (Math.abs(v) > 0.3 ? Math.sign(v) === -s.dir : Math.abs(s.dx) > innerWidth * 0.4);
    const left = s.go ? innerWidth - Math.abs(s.dx) : Math.abs(s.dx);
    const ms = lessMotion() || !left ? 0 : Math.round(Math.max(180, Math.min(340, left / Math.max(0.9, Math.abs(v)) * 1.6))), tr = `transform ${ms}ms cubic-bezier(.32, .72, 0, 1)`;
    move(s.cur, s.go ? -s.dir * innerWidth : 0, tr);
    move(s.nb, s.go ? 0 : s.dir * innerWidth, tr);
    indicator(s.go ? -s.dir * innerWidth : 0, tr);
    s.timer = setTimeout(finish, ms + 20);
  };
  // Android règle ça avec touch-action (style.css) : un écouteur bloquant y ralentirait le défilement
  document.addEventListener('touchmove', onMove, { passive: !isIOS });
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', end);
}

// Sur les onglets, le geste « bord gauche » d'iOS ne sert à rien (pas de retour) : on le bloque
function blockEdgeBack() {
  document.addEventListener('touchstart', e => {
    if (!TAB_ROOTS.includes(S.view) || $('.viewer, .editor')) return;
    const x = e.touches[0].clientX;
    if (x < 30 || x > innerWidth - 30) e.preventDefault();
  }, { passive: false });
}
const TAB_ROOTS = ['explore', 'books', 'social', 'bilan'];

function bind() {
  blockPageZoom();
  blockEdgeBack();
  slideTabs();
  swipeTabs();
  // Les 3 onglets ne s'empilent pas dans l'historique : « retour » ne fait jamais passer d'un onglet à l'autre
  $('.tabbar').addEventListener('click', e => {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    goTab(tab.dataset.tab);
  });
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (!g || g.closest('.tabbar') || g.closest('.sheet') || e.target.closest('[data-fr-add], [data-fr-accept]')) return;
    if (e.target.closest('[data-action]') && e.target.closest('[data-action]') !== g && g.contains(e.target.closest('[data-action]'))) return;
    location.hash = g.dataset.go;
  });
  // Clavier : Entrée ouvre une carte, Échap ferme la fenêtre du dessus
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && sheets.length && !$('.viewer, .editor')) closeSheet();
    else if (e.key === 'Enter' && e.target.matches?.('[data-go][role=link]')) e.target.click();
    else if (e.key === 'Enter' && e.target.matches?.('.bk')) location.hash = `#/book/${e.target.dataset.id}`;
  });
  swipeBack($('.view-detail'));
  swipeBack($('.view-ami'));
  setupSelection($('#results'));
  window.addEventListener('hashchange', route);
  $('#add-btn').addEventListener('click', addFlow);

  $('#type-chips').addEventListener('click', e => {
    const b = e.target.closest('[data-type]');
    if (!b) return;
    S.type = b.dataset.type;
    hidePeek();
    renderExplore();
    if (S.mode === 'map') fitAll();
  });
  $('#map-fit').addEventListener('click', () => fitAll());
  $('#mode-btn').addEventListener('click', () => setMode(S.mode === 'map' ? 'list' : 'map'));
  $('#filter-btn').addEventListener('click', filterSheet);
  let qt = 0;
  $('#q-clear').addEventListener('click', e => {
    e.preventDefault();
    $('#q').value = ''; $('#q').dispatchEvent(new Event('input'));
  });
  $('#q').addEventListener('input', e => {
    S.f.q = e.target.value;
    $('#q-clear').hidden = !S.f.q;
    clearTimeout(qt);
    qt = setTimeout(() => { renderExplore(); if (S.mode === 'map' && S.f.q) fitAll(); requestAnimationFrame(pinTop); }, S.mode === 'map' ? 300 : 0);
  });
  $('#sort').addEventListener('change', e => { S.sort = e.target.value; localStorage.setItem('sort', S.sort); renderList(); });

  const resetFilters = () => {
    S.f = { q: '', pref: '', city: '', kind: '', year: '', rating: '' };
    S.type = 'all';
    $('#q').value = '';
    $('#q-clear').hidden = true;
    renderExplore();
  };

  // Classements : portée et critère
  $('.view-social').addEventListener('click', e => {
    const sc = e.target.closest('[data-lb-scope]'), me = e.target.closest('[data-lb-metric]');
    if (sc) { lbScope = sc.dataset.lbScope; localStorage.setItem('lbScope', lbScope); renderSocial(); }
    else if (me) { lbMetric = me.dataset.lbMetric; localStorage.setItem('lbMetric', lbMetric); paintSocial(); }
  });

  // Amis : accepter, refuser, retirer
  document.addEventListener('click', async e => {
    if (e.target.closest('.sheet')) return;
    const u = e.target.closest('[data-fr-unfriend]');
    if (u) {
      const ok = await ask('Retirer cet ami ?', '', [{ label: 'Retirer', value: true, cls: 'danger' }]);
      if (!ok) return;
      try { await cloud.removeFriend(u.dataset.frUnfriend); friendCache.delete(u.dataset.frUnfriend); dropFriendPhotos(u.dataset.frUnfriend); location.hash = '#/social'; } catch (err) { toast(err.message || 'Erreur'); }
      return;
    }
    friendAction(e);
  });

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-action]');
    if (!b || b.closest('.sheet')) return;
    const a = b.dataset.action;
    const t = S.temples.find(x => x.id === S.detailId);
    if (a === 'add') addFlow();
    else if (a === 'reload') location.reload();
    else if (a === 'settings') settingsSheet();
    else if (a === 'styles') stylesSheet();
    else if (a === 'login') loginSheet();
    else if (a === 'account') profileSheet();
    else if (a === 'share-code') shareCode();
    else if (a === 'add-friend') addFriendSheet();
    else if (a === 'friend-back') { if (history.length > 1 && sessionStorage.getItem('nav')) history.back(); else location.hash = '#/social'; }
    else if (a === 'sync-now') { await cloud.sync(); const st = cloud.state; toast(st.status === 'error' ? `Erreur : ${st.error}` : SYNC_LABEL[st.status] || ''); }
    else if (a === 'reset') resetFilters();
    else if (a === 'back') { if (sessionStorage.getItem('nav')) history.back(); else location.hash = '#/explore'; }
    else if (a === 'edit-temple' && t) templeForm(t);
    else if (a === 'add-purchase' && t) purchaseForm(t.id);
    else if (a === 'edit-purchase') { const p = S.purchases.find(x => x.id === b.dataset.id); if (p) purchaseForm(p.templeId, p); }
    else if (a === 'show-map' && t) { S.focus = t.id; S.mode = 'map'; localStorage.setItem('exMode', 'map'); location.hash = '#/explore'; }
    else if (a === 'view') viewer(b.dataset.ids.split(','), +b.dataset.n);
    else if (a === 'rate' && t) {
      const v = +b.dataset.value;
      t.rating = t.rating === v ? 0 : v;
      t.updatedAt = Date.now();
      await db.put('temples', t);
      renderDetail();
    }
    else if (a === 'export') exportData();
    else if (a === 'books-back') { if (sessionStorage.getItem('nav')) history.back(); else location.hash = S.bookOwner ? `#/ami/${S.bookOwner}` : '#/books'; }
    else if (a === 'book-organize') { const bk = S.purchases.find(p => p.id === S.detailId); if (bk) organizeBook(bk); }
    else if (a === 'toggle-currency') {
      localStorage.setItem('currency', localStorage.getItem('currency') === 'eur' ? 'jpy' : 'eur');
      renderBilan();
    }
  });

  document.addEventListener('change', async e => {
    if (e.target.id === 'import-file' && e.target.files[0]) { importData(e.target.files[0]); e.target.value = ''; }
  });

  window.addEventListener('hashchange', () => sessionStorage.setItem('nav', '1'));
}

// on n'écrit que si le texte change : sinon č, š, ž (slovène) feraient tourner l'observateur en boucle
const fixText = n => { if (MACR.test(n.data)) { const v = deMacron(n.data); if (v !== n.data) n.data = v; } };
function stripMacrons(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) fixText(n);
  if (root.querySelectorAll) root.querySelectorAll('[title], [aria-label], [placeholder]').forEach(e => {
    ['title', 'aria-label', 'placeholder'].forEach(a => { const v = e.getAttribute(a); if (v && MACR.test(v) && deMacron(v) !== v) e.setAttribute(a, deMacron(v)); });
  });
}
new MutationObserver(ms => ms.forEach(m => {
  if (m.type === 'characterData') fixText(m.target);
  else m.addedNodes.forEach(nd => nd.nodeType === 3 ? fixText(nd) : nd.nodeType === 1 && stripMacrons(nd));
})).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
stripMacrons(document.body);
// Saisie : une lettre à macron tapée ou collée devient la lettre simple
document.addEventListener('input', e => {
  const el = e.target;
  if (!/^(INPUT|TEXTAREA)$/.test(el.tagName) || !MACR.test(el.value)) return;
  const v = deMacron(el.value);
  if (v === el.value) return;
  const pos = el.selectionStart;
  el.value = v;
  try { el.setSelectionRange(pos, pos); } catch {}
}, true);

// Android : le sélecteur de photos récent n'offre pas l'appareil photo, on propose les deux
if (/Android/i.test(navigator.userAgent)) document.addEventListener('click', e => {
  const inp = e.target.closest('input[type=file]') || e.target.closest('label')?.querySelector('input[type=file]');
  if (!inp || !/^image/.test(inp.accept) || inp.dataset.direct) return;
  e.preventDefault(); e.stopPropagation();
  const ov = document.createElement('div');
  ov.className = 'src-pick';
  ov.innerHTML = `<div class="src-box"><button type="button" data-src="cam">${ICONS.camera} Appareil photo</button><button type="button" data-src="gal">${ICONS.down} Galerie</button></div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', ev => {
    const b = ev.target.closest('[data-src]');
    ov.remove();
    if (b?.dataset.src === 'cam') {
      const c = document.createElement('input');
      c.type = 'file'; c.accept = 'image/*'; c.setAttribute('capture', 'environment');
      c.onchange = () => { const dt = new DataTransfer(); [...c.files].forEach(f => dt.items.add(f)); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); };
      c.click();
    } else if (b) { inp.dataset.direct = '1'; inp.click(); setTimeout(() => delete inp.dataset.direct, 500); }
  });
}, true);

/* ---------- Démarrage ---------- */
// Écran de lancement : le torii apparaît, puis on « passe » à travers dès que l'app est prête (au moins 0,3 s, sinon ça clignote)
function endSplash() {
  const s = document.getElementById('splash');
  if (!s) return;
  setTimeout(() => { s.classList.add('go'); setTimeout(() => s.remove(), 400); }, Math.max(0, 300 - performance.now()));
}
// Pendant l'écran de lancement : couvertures des carnets, premières photos et photos de profil déjà prêtes (au plus 0,2 s)
const warm = [];
function preload() {
  const img = u => { const i = new Image(); warm.push(i); i.src = u; return i.decode().catch(() => {}); };
  const ids = [...shelfList().map(b => b.photoIds?.[0]), ...S.temples.slice(0, 10).map(t => t.photoId)].filter(Boolean);
  const avs = [localStorage.getItem('myAvatar'), ...(soc.friends || []).map(f => f.profile?.avatar)].filter(u => /^https?:/.test(u || ''));
  return Promise.race([
    Promise.all([...ids.map(id => thumbURL(id, THUMB_SMALL).then(u => u && img(u))), ...avs.map(img)]),
    new Promise(r => setTimeout(r, 200)),
  ]).catch(() => {});
}
// Écriture refusée par le téléphone : on le dit, au lieu d'un bouton OK qui ne fait rien
addEventListener('unhandledrejection', e => {
  const n = e.reason?.name;
  if (n === 'QuotaExceededError') toast('Stockage plein : non enregistré');
  else if (n === 'UnknownError' || n === 'InvalidStateError') toast('Erreur');
});
async function start() {
  bind();
  await load();
  route();
  await preload();
  endSplash();
  cloud.onState(st => { if (st.profile) localStorage.setItem('myAvatar', st.profile.avatar || ''); });
  cloud.setStatsSource(() => ({ ...computeStats(), theme, ...(isPrivate() ? { private: true } : {}) }));
  cloud.onRemoteChange(async () => { await load(true); render(); setTimeout(fixNames, 4000); });
  cloud.onState(() => { refreshAccount(); refreshAcctToggles(); });
  let lastUser = null, lastBoot = cloud.state.booting;
  cloud.onState(st => { if (devOn() && st.profile && !isDev()) { localStorage.removeItem('devMode'); checkUnlocks(true); } const u = st.user?.id || null; if (u !== lastUser) { lastUser = u; if (['bilan', 'social', 'ami'].includes(S.view)) render(); } else if (lastBoot !== st.booting && S.view === 'social') paintSocial(); lastBoot = st.booting; });
  cloud.onLogin(st => {
    if (!st.profile || !cloud.PSEUDO_RE.test(st.profile.username || '')) profileSheet(!st.profile);
    const code = localStorage.getItem('pendingFriend');
    if (code && st.profile) { localStorage.removeItem('pendingFriend'); addFriendSheet(code); }
    if (S.view === 'bilan') renderBilan();
    if (st.profile) setTimeout(askPushOnce, 2500);
  });
  setInterval(() => { if (!document.hidden) refreshAccount(); }, 60e3);
  cloud.onSaved(() => toast('Collection sauvegardée en ligne ✓'));
  cloud.start();
  setTimeout(autoFillPhotos, 1500);
  setTimeout(fixNames, 4000);
  setTimeout(() => purgeFriendPhotos().then(warmThumbs), 2500);
  setTimeout(() => { book3d(); import('./editor.js'); }, 3000);   // prêts avant qu'on les ouvre
  refreshRate();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').then(reg => {
      // Quand on revient sur l'app, on regarde s'il y a une nouvelle version…
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
    // … et une fois installée, on recharge quand l'app passe à l'arrière-plan : jamais sous les yeux
    const hadSW = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadSW || reloaded) return;
      reloaded = true;
      // ni pendant une saisie ou une fenêtre ouverte : ce sera la fois d'après
      const go = () => { if (document.hidden && !sheets.length && !$('.viewer, .editor') && !document.activeElement?.matches('input, textarea')) location.reload(); };
      document.addEventListener('visibilitychange', go);
      go();
    });
  }
}
start();
