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
    req.onsuccess = () => { req.result.onclose = () => { dbPromise = null; }; resolve(req.result); };
    req.onerror = () => { dbPromise = null; reject(req.error); };
  });
  return dbPromise;
}

// Tout ou rien : une écriture qui échoue annule les autres de la même opération.
// L'iPhone ferme parfois la base quand l'app dort : on la rouvre et on refait l'opération une fois.
function tx(stores, mode, fn, retry = true) {
  const p = open();
  return p.then(db => new Promise((resolve, reject) => {
    const t = db.transaction(stores, mode);
    let result;
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
    try { Promise.resolve(fn(t)).then(r => { result = r; }, reject); }
    catch (e) { reject(e); t.abort(); }
  })).catch(e => {
    if (!retry || !/^(InvalidState|Unknown)Error$/.test(e?.name)) throw e;
    if (dbPromise === p) dbPromise = null;
    return tx(stores, mode, fn, false);
  });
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

// Les goshuins rangés dans un carnet supprimé ne sont plus rangés nulle part
const unfiled = (all, gone) => all.filter(p => gone.has(p.bookId) && !gone.has(p.id)).map(p => { const q = { ...p, bookId: '' }; delete q.bookPage; return q; });

export async function deletePurchase(p) {
  const loose = p.item === 'goshuincho' ? unfiled(await getAll('purchases'), new Set([p.id])) : [];
  await tx(['purchases', 'photos'], 'readwrite', t => {
    t.objectStore('purchases').delete(p.id);
    loose.forEach(q => t.objectStore('purchases').put(q));
    (p.photoIds || []).forEach(id => t.objectStore('photos').delete(id));
  });
  changed('purchases', p.id, 'del');
  loose.forEach(q => changed('purchases', q.id, 'up'));
  (p.photoIds || []).forEach(id => changed('photos', id, 'del'));
}

export async function deleteTemple(id) {
  const all = await getAll('purchases'), purchases = all.filter(p => p.templeId === id);
  const loose = unfiled(all, new Set(purchases.map(p => p.id)));
  const temple = await get('temples', id);
  await tx(['temples', 'purchases', 'photos'], 'readwrite', t => {
    t.objectStore('temples').delete(id);
    if (temple?.photoId) t.objectStore('photos').delete(temple.photoId);
    loose.forEach(q => t.objectStore('purchases').put(q));
    purchases.forEach(p => {
      t.objectStore('purchases').delete(p.id);
      (p.photoIds || []).forEach(pid => t.objectStore('photos').delete(pid));
    });
  });
  changed('temples', id, 'del');
  loose.forEach(q => changed('purchases', q.id, 'up'));
  if (temple?.photoId) changed('photos', temple.photoId, 'del');
  purchases.forEach(p => { changed('purchases', p.id, 'del'); (p.photoIds || []).forEach(pid => changed('photos', pid, 'del')); });
}

// Vide ce téléphone seulement : rien n'est jamais effacé en ligne par ce biais
export async function clearAll() {
  await tx(['temples', 'purchases', 'photos', 'thumbs'], 'readwrite', t => {
    ['temples', 'purchases', 'photos', 'thumbs'].forEach(s => t.objectStore(s).clear());
  });
}

// replace : l'ancienne collection part dans la même opération, donc elle reste si l'écriture échoue
export async function bulkPut(data, silent, replace) {
  const stores = ['temples', 'purchases', 'photos', ...(replace ? ['thumbs'] : [])];
  await tx(stores, 'readwrite', t => {
    if (replace) stores.forEach(s => t.objectStore(s).clear());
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
