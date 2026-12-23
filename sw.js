// Service worker : l'app fonctionne hors connexion après la première ouverture.
const VERSION = 'gv2-134';
const SHELL = [
  './', 'index.html', 'css/style.css', 'js/boot.js', 'js/app.js', 'js/db.js', 'js/data.js', 'js/japan-map.js', 'js/editor.js', 'js/book3d.js', 'js/scenes.js', 'js/scenes2.js', 'js/cloud.js', 'js/seasons.js', 'js/paliers.js', 'js/regions.js', 'js/i18n.js', 'js/onyomi.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'img/torii.svg',
  ...'sakura natsu aki fuyu okinawa fujisan sumie ajisai kinpaku hotaru neo tanabata yuyake koi pachinko matsuri yozakura fujidana toro kitsune biei juhyo arashiyama tottori iya sakurajima kintsugi'.split(' ').flatMap(k => [`img/styles/${k}.jpg`, `img/styles/${k}-c.jpg`]),
];
// Bibliothèques et polices (adresses à version fixe) : gardées d'une version de l'app à l'autre
const LIBS = 'gv2-libs';
const LIB_URLS = [
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css',
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js',
  'https://fonts.googleapis.com/css2?family=Shippori+Mincho:wght@500;700;800&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap',
];
const TILES = 'gv2-tiles';
const MAX_TILES = 1500;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    // 'reload' : jamais la copie du cache HTTP (GitHub Pages garde 10 min), sinon on figerait d'anciens fichiers
    await c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
    const l = await caches.open(LIBS);
    await Promise.all(LIB_URLS.map(async u => { if (!await l.match(u)) await l.add(new Request(u, { mode: 'cors' })); }).map(p => p.catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('gv2-') && ![VERSION, TILES, LIBS].includes(k)) await caches.delete(k);
    // dictionnaire japonais de la version 2.66 (12 Mo), plus utilisé
    const l = await caches.open(LIBS);
    for (const k of await l.keys()) if (k.url.includes('/kuromoji@')) await l.delete(k);
    await self.clients.claim();
  })());
});

let puts = 0;
async function trimTiles() {
  if (++puts % 200) return;          // on ne fait le ménage que de temps en temps
  const c = await caches.open(TILES);
  const keys = await c.keys();
  for (let i = 0; i < keys.length - MAX_TILES; i++) await c.delete(keys[i]);
}

// Réseau, mais pas plus de `ms` si on a déjà une copie
async function netFirst(e, c, ms) {
  const net = fetch(e.request).then(r => {
    if (r.ok) e.waitUntil(c.put(e.request, r.clone()).then(trimTiles).catch(() => {}));
    return r;
  });
  const late = new Promise(res => setTimeout(res, ms)).then(() => c.match(e.request));
  try { return await Promise.race([net, late]) || await net; }
  catch { return (await c.match(e.request)) || Response.error(); }
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;

  // Fonds de carte : les tuiles à adresse datée ne changent jamais → cache d'abord ; le reste → réseau d'abord
  if (url.hostname.endsWith('tile.openstreetmap.fr') || url.hostname === 'tiles.openfreemap.org' || url.pathname.startsWith('/elevation-tiles-prod/')) {
    e.respondWith((async () => {
      const c = await caches.open(TILES);
      const fixed = !url.hostname.endsWith('.fr') && /\.(pbf|png)$/.test(url.pathname);
      return (fixed && await c.match(e.request)) || netFirst(e, c, 1500);
    })());
    return;
  }

  // Recherche de lieux : toujours en ligne
  if (url.hostname.includes('nominatim')) return;

  // App : cache d'abord (ouverture immédiate). Les mises à jour arrivent par une nouvelle VERSION de ce fichier.
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      const hit = await c.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      try { return await fetch(e.request); }
      catch { return (e.request.mode === 'navigate' && await c.match('index.html')) || Response.error(); }
    })());
    return;
  }

  // Bibliothèques et polices : cache d'abord (versions fixes)
  if (url.hostname === 'unpkg.com' || url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith((async () => {
      const c = await caches.open(LIBS);
      const cached = await c.match(e.request);
      if (cached) return cached;
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    })());
  }
});

// Notifications push (demandes d'ami)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch {}
  const who = /^friend-([0-9a-f-]{36})/.exec(d.tag || '')?.[1];   // le tag porte l'id de l'expéditeur : on ouvre son profil
  e.waitUntil(self.registration.showNotification(d.title || 'GoshuinDex', {
    body: d.body || '', tag: d.tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: who ? `./#/ami/${who}` : d.url || './#/social' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  let url = new URL(e.notification.data?.url || './#/social', self.registration.scope).href;
  if (!url.startsWith(self.registration.scope)) url = self.registration.scope;   // jamais vers un autre site
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = all[0];
    if (w) { await w.focus(); return w.navigate(url).catch(() => {}); }
    return self.clients.openWindow(url);
  })());
});
