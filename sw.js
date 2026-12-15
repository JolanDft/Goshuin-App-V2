// Service worker : l'app fonctionne hors connexion après la première ouverture.
const VERSION = 'gv2-70';
const SHELL = [
  './', 'index.html', 'css/style.css', 'js/app.js', 'js/db.js', 'js/data.js', 'js/japan-map.js', 'js/editor.js', 'js/book3d.js', 'js/fx.js', 'js/cloud.js', 'js/seasons.js', 'js/pickers.js', 'js/i18n.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];
const LEAFLET = [
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css',
  'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js',
];
const TILES = 'gv2-tiles';
const MAX_TILES = 1500;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(SHELL);
    await Promise.all(LEAFLET.map(u => c.add(new Request(u, { mode: 'cors' })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('gv2-') && k !== VERSION && k !== TILES) await caches.delete(k);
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

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;

  // Fonds de carte : réseau d'abord, sinon cache (zones déjà vues)
  if (url.hostname.endsWith('tile.openstreetmap.fr') || url.hostname === 'tiles.openfreemap.org' || url.pathname.startsWith('/elevation-tiles-prod/')) {
    e.respondWith((async () => {
      const c = await caches.open(TILES);
      try {
        const r = await fetch(e.request);
        if (r.ok) e.waitUntil(c.put(e.request, r.clone()).then(trimTiles).catch(() => {}));
        return r;
      } catch {
        return (await c.match(e.request)) || Response.error();
      }
    })());
    return;
  }

  // Recherche de lieux : toujours en ligne
  if (url.hostname.includes('nominatim')) return;

  // App : réseau d'abord (pour avoir toujours la dernière version), cache si hors connexion
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      try {
        const r = await fetch(e.request, { cache: 'no-cache' });
        if (r.ok) c.put(e.request, r.clone());
        return r;
      } catch {
        return (await c.match(e.request, { ignoreSearch: true }))
          || (e.request.mode === 'navigate' ? await c.match('index.html') : null)
          || Response.error();
      }
    })());
    return;
  }

  // Bibliothèques et polices : cache d'abord (versions fixes)
  if (url.hostname === 'unpkg.com' || url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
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
  e.waitUntil(self.registration.showNotification(d.title || 'GoshuinDex', {
    body: d.body || '', tag: d.tag, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { url: d.url || './#/social' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || './#/social', self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const w = all[0];
    if (w) { await w.focus(); return w.navigate(url).catch(() => {}); }
    return self.clients.openWindow(url);
  })());
});
