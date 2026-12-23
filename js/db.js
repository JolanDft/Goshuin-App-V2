// Stockage local (IndexedDB) : temples, achats, photos.
const DB_NAME = 'goshuin';
const DB_VERSION = 2;
let dbPromise = null;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('temples')) db.createObjectStore('temples', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('purchases')) {
        const s = db.createObjectStore('purchases', { keyPath: 'id' });
        s.createIndex('templeId', 'templeId');
      }
      if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' });
      // Miniatures prêtes à afficher (listes, cartes) : pas synchronisées, recréées si besoin
      if (!db.objectStoreNames.contains('thumbs')) db.createObjectStore('thumbs', { keyPath: 'key' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(stores, mode, fn) {
  return open().then(db => new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode);
    let result;
    Promise.resolve(fn(t)).then(r => { result = r; });
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

const reqP = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

// Suivi des changements pour la synchronisation en ligne
const KIND = { temples: 'temple', purchases: 'purchase', photos: 'photo' };
let hook = null;
export const onChange = fn => { hook = fn; };
const changed = (store, id, op) => { if (hook && KIND[store] && id != null) hook(KIND[store], String(id), op); };

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const getAll = store => tx([store], 'readonly', t => reqP(t.objectStore(store).getAll()));
export const getMany = (store, ids) => tx([store], 'readonly', t => Promise.all(ids.map(id => reqP(t.objectStore(store).get(id)))));
export const get = (store, id) => tx([store], 'readonly', t => reqP(t.objectStore(store).get(id)));
// silent : écriture venue du cloud, à ne pas renvoyer. Pas de coupure globale : ce que l'utilisateur
// enregistre pendant une synchronisation reste noté et part en ligne.
export const put = (store, obj, silent) => tx(store === 'photos' ? ['photos', 'thumbs'] : [store], 'readwrite', t => {
  t.objectStore(store).put(obj);
  // photo remplacée : ses miniatures seront refaites
  if (store === 'photos') ['640', '1280'].forEach(m => t.objectStore('thumbs').delete(`${obj.id}@${m}`));
  return obj;
}).then(r => { if (!silent) changed(store, obj.id, 'up'); return r; });
export const del = (store, id, silent) => tx([store], 'readwrite', t => { t.objectStore(store).delete(id); }).then(() => { if (!silent) changed(store, id, 'del'); });

export async function deletePurchase(p) {
  await tx(['purchases', 'photos'], 'readwrite', t => {
    t.objectStore('purchases').delete(p.id);
    (p.photoIds || []).forEach(id => t.objectStore('photos').delete(id));
  });
  changed('purchases', p.id, 'del');
  (p.photoIds || []).forEach(id => changed('photos', id, 'del'));
}

export async function deleteTemple(id) {
  const purchases = (await getAll('purchases')).filter(p => p.templeId === id);
  const temple = await get('temples', id);
  await tx(['temples', 'purchases', 'photos'], 'readwrite', t => {
    t.objectStore('temples').delete(id);
    if (temple?.photoId) t.objectStore('photos').delete(temple.photoId);
    purchases.forEach(p => {
      t.objectStore('purchases').delete(p.id);
      (p.photoIds || []).forEach(pid => t.objectStore('photos').delete(pid));
    });
  });
  changed('temples', id, 'del');
  if (temple?.photoId) changed('photos', temple.photoId, 'del');
  purchases.forEach(p => { changed('purchases', p.id, 'del'); (p.photoIds || []).forEach(pid => changed('photos', pid, 'del')); });
}

// Garde seulement ces lieux et achats, avec leurs photos. Comme clearAll : ce téléphone seulement, rien n'est noté pour le cloud
export async function keepOnly(ids) {
  const [ts, ps] = await Promise.all([getAll('temples'), getAll('purchases')]);
  const pics = new Set([...ts.filter(t => ids.has(t.id)).map(t => t.photoId), ...ps.filter(p => ids.has(p.id)).flatMap(p => p.photoIds || [])]);
  const photos = await allKeys('photos');
  await tx(['temples', 'purchases', 'photos', 'thumbs'], 'readwrite', t => {
    const drop = (st, ks) => ks.forEach(k => t.objectStore(st).delete(k));
    drop('temples', ts.map(x => x.id).filter(k => !ids.has(k)));
    drop('purchases', ps.map(x => x.id).filter(k => !ids.has(k)));
    drop('photos', photos.filter(k => !pics.has(k)));
    t.objectStore('thumbs').clear();
  });
}

// Vide ce téléphone seulement : rien n'est jamais effacé en ligne par ce biais
export async function clearAll() {
  await tx(['temples', 'purchases', 'photos', 'thumbs'], 'readwrite', t => {
    ['temples', 'purchases', 'photos', 'thumbs'].forEach(s => t.objectStore(s).clear());
  });
}

export async function bulkPut(data, silent) {
  await tx(['temples', 'purchases', 'photos'], 'readwrite', t => {
    data.temples.forEach(o => t.objectStore('temples').put(o));
    data.purchases.forEach(o => t.objectStore('purchases').put(o));
    data.photos.forEach(o => t.objectStore('photos').put(o));
  });
  if (silent) return;
  data.temples.forEach(o => changed('temples', o.id, 'up'));
  data.purchases.forEach(o => changed('purchases', o.id, 'up'));
  data.photos.forEach(o => changed('photos', o.id, 'up'));
}

export const allKeys = st => tx([st], 'readonly', t => reqP(t.objectStore(st).getAllKeys()));
