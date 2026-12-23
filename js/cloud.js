/* Goshuin 2.0 : compte, synchronisation en ligne (Supabase) et amis.
   Le téléphone reste la source principale : tout marche hors ligne,
   les changements partent en ligne dès que possible (le dernier qui écrit gagne). */
import * as db from './db.js';

export const SB_URL = 'https://vukcaoziasebbkbyntdz.supabase.co';
const SB_KEY = 'sb_publishable_Gi42dUq3WJcsZSpQTwdb0w_GTNEZ6Cj';
export const GOOGLE_CLIENT_ID = '955490706765-jn89c8cfhbllchp4ijq170l944s318m8.apps.googleusercontent.com';
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm';
const STORE = { temple: 'temples', purchase: 'purchases', photo: 'photos' };
const QKEY = 'syncQueue', PULLKEY = 'syncPull', USERKEY = 'syncUser';

let sb = null, sbP = null;
export const state = { user: null, profile: null, status: 'off', error: '', lastSync: +localStorage.getItem('syncLast') || 0 };
const listeners = new Set();
export const onState = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach(fn => { try { fn(state); } catch {} });
const setStatus = (s, err = '') => { state.status = s; state.error = err; emit(); };

// Une session existe déjà sur ce téléphone ? (évite de charger la bibliothèque pour rien)
export const hasSession = () => Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k));
state.booting = hasSession();   // compte en cours de chargement : l'interface montre un squelette

export function client() {
  if (sb) return Promise.resolve(sb);
  if (!sbP) sbP = import(LIB).then(m => {
    sb = m.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' } });
    sb.auth.onAuthStateChange((ev, session) => {
      const u = session?.user || null;
      if ((u?.id || null) !== (state.user?.id || null)) { state.user = u; state.profile = null; state.booting = !!u; emit(); if (u) afterLogin(); }
    });
    return sb;
  }).catch(e => { sbP = null; throw e; });
  return sbP;
}

/* ---------- File d'attente des changements locaux ---------- */
const readQ = () => { try { return JSON.parse(localStorage.getItem(QKEY)) || {}; } catch { return {}; } };
const writeQ = q => localStorage.setItem(QKEY, JSON.stringify(q));
let pushTimer = 0;
db.onChange((kind, id, op) => {
  // chaque changement a son numéro : modifié pendant l'envoi, il n'est pas pris pour celui qui vient de partir
  const q = readQ(); q[`${kind}:${id}`] = `${op}@${db.uid()}`; writeQ(q);
  if (state.user) { clearTimeout(pushTimer); pushTimer = setTimeout(() => sync(), 3000); }
});
const isUp = v => String(v).startsWith('up');
export const pending = () => Object.keys(readQ()).length;

/* ---------- Connexion ---------- */
export async function signInEmail(email) {
  const c = await client();
  const { error } = await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) throw error;
}
export async function verifyEmail(email, token) {
  const c = await client();
  let r = await c.auth.verifyOtp({ email, token, type: 'email' });
  if (r.error) r = await c.auth.verifyOtp({ email, token, type: 'signup' });
  if (r.error) throw r.error;
  return r.data.user;
}
export async function signInGoogleToken(idToken, nonce) {
  const c = await client();
  const { data, error } = await c.auth.signInWithIdToken({ provider: 'google', token: idToken, nonce });
  if (error) throw error;
  return data.user;
}
export async function signInGoogleRedirect() {
  const c = await client();
  const { error } = await c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
  if (error) throw error;
}
function reset() {
  state.user = null; state.profile = null; state.lastSync = 0; lastStats = ''; tried.clear(); repaired = false;
  // la file et la position restent : à la reconnexion, on reprend où on en était au lieu de tout renvoyer
  ['localIds', 'socialCache', 'pushOn', 'pushAsked', 'syncSaved', 'syncLast', 'profilePrivate', 'myAvatar', 'frSeen'].forEach(k => localStorage.removeItem(k));
  setStatus('off');
}
// Après « Tout effacer » ou la suppression du compte : la prochaine connexion repart de zéro
export const forgetSync = () => [PULLKEY, USERKEY, QKEY].forEach(k => localStorage.removeItem(k));
// Déconnecte ce téléphone seulement. Rien n'est effacé, ni ici ni en ligne.
export async function signOut() {
  const c = await client();
  closing = true; clearTimeout(pushTimer);
  try {
    await running;
    const { error } = await c.auth.signOut({ scope: 'local' });
    if (error) Object.keys(localStorage).filter(k => /^sb-.*-auth-token/.test(k)).forEach(k => localStorage.removeItem(k));   // hors connexion : la session reste sinon
    reset();
  } finally { closing = false; }
}

// Supprime le compte et tout ce qu'il a en ligne. On vérifie d'abord que la fonction existe (update-5.sql) :
// sans elle, rien n'est touché. Les photos partent avant le compte, sinon plus personne ne pourrait les effacer.
let closing = false;
async function emptyFolder(c, bucket, uid) {
  const box = c.storage.from(bucket);
  for (;;) {
    const { data, error } = await box.list(uid, { limit: 1000 });
    if (error) throw error;
    if (!data.length) return;
    const r = await box.remove(data.map(f => `${uid}/${f.name}`));
    if (r.error) throw r.error;
    if (!r.data?.length) throw new Error('Photos non supprimées, réessaie');
  }
}
export async function deleteAccount() {
  if (!navigator.onLine) throw new Error('Pas de connexion');
  const c = await client(), uid = state.user.id;
  const ready = await c.rpc('delete_account', { sure: false });
  if (ready.error || ready.data !== 'ok') throw new Error('Suppression indisponible pour le moment');
  closing = true; clearTimeout(pushTimer);
  try {
    await running;   // une synchronisation en cours pourrait renvoyer des photos
    await emptyFolder(c, 'photos', uid);
    await emptyFolder(c, 'avatars', uid);
    const { error } = await c.rpc('delete_account', { sure: true });
    if (error) throw error;
    await c.auth.signOut({ scope: 'local' });
    reset(); forgetSync();
  } finally { closing = false; }
}

/* ---------- Profil ---------- */
// « Profil privé » : c'est la version en ligne qui fait foi, sur tous les appareils
function setProfile(p) {
  state.profile = p;
  if (p?.stats?.private) localStorage.setItem('profilePrivate', '1');
  else if (p) localStorage.removeItem('profilePrivate');
  emit();
}
export async function loadProfile() {
  if (!state.user) return null;
  const c = await client();
  const { data, error } = await c.from('profiles').select('*').eq('id', state.user.id).maybeSingle();
  if (error) throw error;
  setProfile(data);
  return data;
}
export async function pseudoFree(u) {
  const c = await client();
  const { data, error } = await c.from('profiles').select('id').eq('username', u).maybeSingle();
  if (error) throw error;
  return !data || data.id === state.user?.id;
}
export async function saveProfile(fields) {
  const c = await client();
  const row = { id: state.user.id, ...fields, updated_at: new Date().toISOString() };
  let { data, error } = await c.from('profiles').upsert(row).select().single();
  if (error && /display_name/.test(error.message || '')) {   // colonne pas encore créée (update-3.sql)
    delete row.display_name;
    ({ data, error } = await c.from('profiles').upsert(row).select().single());
    if (!error) state.noDisplayName = true;
  }
  if (error) throw error.code === '23505' ? new Error('Ce pseudo est déjà pris') : error;
  setProfile(data);
  return data;
}

// Photo de profil : carré 320 px, dans le dossier public "avatars"
export async function uploadAvatar(blob) {
  const c = await client();
  const bm = await createImageBitmap(blob);
  const side = Math.min(bm.width, bm.height), S = 320;
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  cv.getContext('2d').drawImage(bm, (bm.width - side) / 2, (bm.height - side) / 2, side, side, 0, 0, S, S);
  const small = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85));
  const path = `${state.user.id}/avatar.jpg`;
  const { error } = await c.storage.from('avatars').upload(path, small, { upsert: true, contentType: 'image/jpeg' });
  if (error) throw error;
  return `${c.storage.from('avatars').getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
}

let onLoginCb = null;
export const onLogin = fn => { onLoginCb = fn; };
// Accueil seulement une fois le profil lu : sans réponse du réseau, on ne sait pas s'il existe (la synchro réessaie)
let greeting = null;
const greet = () => greeting ||= loadProfile().then(() => { state.booting = false; emit(); try { onLoginCb?.(state); } catch (e) { console.warn(e); } }).catch(e => { greeting = null; throw e; });
async function afterLogin() {
  greeting = null;
  try { await greet(); } catch { state.booting = false; emit(); }
  sync();
}
// Premier passage de ce compte sur ce téléphone : ce qui n'est pas encore en ligne part, le reste est repris d'en ligne
async function adopt(c) {
  const uid = state.user.id, online = new Set();
  for (let off = 0; ; off += 1000) {
    const { data, error } = await c.from('items').select('kind,id').eq('user_id', uid).eq('deleted', false).order('id').order('kind').range(off, off + 999);
    if (error) throw error;
    data.forEach(r => online.add(`${r.kind}:${r.id}`));
    if (data.length < 1000) break;
  }
  const mine = [];
  for (const [kind, st] of Object.entries(STORE)) (await db.allKeys(st)).forEach(k => mine.push(`${kind}:${k}`));
  const q = readQ();
  // les suppressions en attente visaient le compte d'avant
  if (localStorage.getItem(USERKEY)) for (const k in q) if (!isUp(q[k])) delete q[k];
  mine.forEach(k => { if (!online.has(k)) q[k] ||= 'up'; });
  writeQ(q);
  localStorage.removeItem(PULLKEY);
  localStorage.setItem(USERKEY, uid);
}

export async function start() {
  if (!hasSession() && !/[?#&](code|access_token)=/.test(location.href)) return;
  try {
    const c = await client();
    const { data } = await c.auth.getSession();
    if (data.session && !state.user) { state.user = data.session.user; state.booting = true; emit(); afterLogin(); }
    else if (!data.session) { state.booting = false; emit(); }
  } catch { state.booting = false; setStatus('offline'); }
  addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  addEventListener('focus', () => sync());
  // App restée ouverte (ex. sur ordinateur) : on regarde chaque minute s'il y a du nouveau
  setInterval(() => { if (!document.hidden) sync(); }, 60e3);
}

/* ---------- Photos : version allégée pour le cloud ---------- */
async function shrink(blob, max = 1600, q = 0.82) {
  const asJpeg = () => blob.type === 'image/jpeg' ? blob : new Blob([blob], { type: 'image/jpeg' });   // le serveur refuse un fichier sans type
  try {
    const bm = await createImageBitmap(blob);
    const k = Math.min(1, max / Math.max(bm.width, bm.height));
    if (k === 1 && blob.size < 450e3 && blob.type === 'image/jpeg') return blob;
    const c = document.createElement('canvas');
    c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
    c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
    return await new Promise(r => c.toBlob(b => r(b || asJpeg()), 'image/jpeg', q));
  } catch { return asJpeg(); }
}

/* ---------- Synchronisation ---------- */
let running = null, again = false, onPulled = null, onSavedCb = null;
export const onSaved = fn => { onSavedCb = fn; };
export const onRemoteChange = fn => { onPulled = fn; };

export function sync() {
  if (!state.user || closing) return Promise.resolve();
  if (running) { again = true; return running; }
  running = (async () => {
    do {
      again = false;
      if (!navigator.onLine) { setStatus('offline'); break; }
      setStatus('syncing');
      try {
        const c = await client();
        await greet();
        if (localStorage.getItem(USERKEY) !== state.user.id) await adopt(c);
        // 1) les données (rapide) dans les deux sens, 2) puis les photos, une par une
        await push(c, false);
        const { changed, photos, restored } = await pull(c);
        if (restored) { again = true; await push(c, false); }
        if (changed) onPulled?.();
        await pushStats(c);
        await push(c, true);
        if (await fetchPhotos(c, photos)) onPulled?.();
        if (await repairPhotos(c)) { again = true; onPulled?.(); }
        state.lastSync = Date.now(); localStorage.setItem('syncLast', state.lastSync);
        setStatus('ok');
        if (!pending() && localStorage.getItem('syncSaved') !== state.user.id) {
          localStorage.setItem('syncSaved', state.user.id);
          onSavedCb?.();
        }
      } catch (e) {
        console.warn('sync', e);
        setStatus('error', e?.message || String(e));
        break;
      }
    } while (again && !closing);
  })().finally(() => { running = null; });
  return running;
}

async function push(c, photos) {
  const uid = state.user.id;
  const q = readQ();
  const keys = Object.keys(q).filter(k => k.startsWith('photo:') === photos);
  if (!keys.length) return;
  const now = () => new Date().toISOString();
  if (!photos) {
    for (let i = 0; i < keys.length; i += 200) {
      const part = keys.slice(i, i + 200), rows = [], done = [];
      for (const key of part) {
        const op = q[key], j = key.indexOf(':'), kind = key.slice(0, j), id = key.slice(j + 1);
        done.push([key, op]);
        if (!STORE[kind]) continue;
        const rec = isUp(op) ? await db.get(STORE[kind], id) : null;
        if (isUp(op) && !rec) continue;   // vidé d'ici (import, « Tout effacer ») : jamais effacé en ligne
        rows.push(rec ? { user_id: uid, kind, id, data: rec, deleted: false, updated_at: now() }
                      : { user_id: uid, kind, id, data: {}, deleted: true, updated_at: now() });
      }
      if (rows.length) await upsert(c, rows);
      clear(done);
    }
    return;
  }
  // Photos : chacune est envoyée puis notée tout de suite (une coupure ne fait rien perdre)
  for (const key of keys) {
    if (closing) return;
    const op = q[key], id = key.slice(6), path = `${uid}/${id}.jpg`;
    if (isUp(op)) {
      const rec = await db.get('photos', id);
      if (rec?.blob) {
        const { error } = await c.storage.from('photos').upload(path, await shrink(rec.blob), { upsert: true, contentType: 'image/jpeg' });
        if (error) throw error;
        await upsert(c, [{ user_id: uid, kind: 'photo', id, data: { createdAt: rec.createdAt || Date.now() }, deleted: false, updated_at: now() }]);
      }
    } else {
      await c.storage.from('photos').remove([path]);
      await upsert(c, [{ user_id: uid, kind: 'photo', id, data: {}, deleted: true, updated_at: now() }]);
    }
    clear([[key, op]]);
    setStatus('syncing');
  }
}
async function upsert(c, rows) {
  const { error } = await c.from('items').upsert(rows, { onConflict: 'user_id,kind,id' });
  if (error) throw error;
}
// N'efface de la file que si rien n'a changé pendant l'envoi
function clear(done) {
  const q = readQ();
  done.forEach(([k, op]) => { if (q[k] === op) delete q[k]; });
  writeQ(q);
}

async function pull(c) {
  const uid = state.user.id;
  const since = +localStorage.getItem(PULLKEY) || 0;
  // marge de 10 min pour les horloges de téléphones un peu décalées
  const from = new Date(Math.max(0, since - 600e3)).toISOString();
  let page = 0, max = since, changed = false;
  const q = readQ(), photos = [];
  let restoredAny = false;
  for (;;) {
    const { data, error } = await c.from('items').select('kind,id,data,deleted,updated_at')
      .eq('user_id', uid).gt('updated_at', from).order('updated_at').range(page * 1000, page * 1000 + 999);
    if (error) throw error;
    if (!data.length) break;
    const keys = {};
    for (const st of Object.values(STORE)) keys[st] = new Set(await db.allKeys(st));
    // Sécurité : une vague de suppressions venue d'ailleurs ne vide jamais ce téléphone
    const dels = data.filter(r => r.deleted && STORE[r.kind] && r.kind !== 'photo' && !q[`${r.kind}:${r.id}`] && keys[STORE[r.kind]].has(r.id));
    const localCount = keys.temples.size + keys.purchases.size;
    // ressemble à un effacement complet : presque tout, ou presque tous les lieux (des goshuins modifiés ici ne doivent pas masquer la vague)
    const blockDel = dels.length > 20 && (dels.length > localCount * 0.8 || dels.filter(r => r.kind === 'temple').length > keys.temples.size * 0.8);
    if (blockDel) {
      const q2 = readQ();
      dels.forEach(r => { q2[`${r.kind}:${r.id}`] = 'up'; });
      writeQ(q2);
      Object.assign(q, q2);
      restoredAny = true;
    }
    // Lieux et achats : lus puis écrits en une seule fois (un par un, une première connexion durait plusieurs secondes)
    const local = {}, fresh = { temples: [], purchases: [], photos: [] };
    for (const st of ['temples', 'purchases']) {
      const ids = data.filter(r => STORE[r.kind] === st && !r.deleted && keys[st].has(r.id)).map(r => r.id), recs = await db.getMany(st, ids);
      local[st] = new Map(ids.map((id, i) => [id, JSON.stringify(recs[i])]));
    }
    for (const r of data) {
      max = Math.max(max, Date.parse(r.updated_at));
      const key = `${r.kind}:${r.id}`, st = STORE[r.kind];
      if (!st || q[key]) continue;
      if (r.deleted) {
        if (r.kind === 'photo' && blockDel) continue;
        if (keys[st].has(r.id) && !readQ()[key]) { await db.del(st, r.id, true); changed = true; }
      } else if (r.kind === 'photo') photos.push(r);
      else if (local[st].get(r.id) !== JSON.stringify(r.data)) fresh[st].push(r.data);
    }
    // changement local pas encore envoyé (même fait à l'instant) : il gagne
    const mine = readQ();
    fresh.temples = fresh.temples.filter(d => !mine[`temple:${d.id}`]);
    fresh.purchases = fresh.purchases.filter(d => !mine[`purchase:${d.id}`]);
    if (fresh.temples.length + fresh.purchases.length) { await db.bulkPut(fresh, true); changed = true; }
    if (data.length < 1000) break;
    page++;
  }
  localStorage.setItem(PULLKEY, String(max));
  return { changed, photos, restored: restoredAny };
}

// Photos manquantes sur ce téléphone : quatre à la fois, les plus récentes d'abord
const tried = new Set();
async function fetchPhotos(c, rows) {
  const uid = state.user.id;
  let changed = false;
  // + les photos utilisées ici mais absentes (téléchargement raté la fois d'avant)
  const have = new Set(await db.allKeys('photos'));
  const used = [...(await db.getAll('purchases')).flatMap(p => p.photoIds || []), ...(await db.getAll('temples')).map(t => t.photoId).filter(Boolean)];
  const ids = new Set(rows.map(r => r.id));
  for (const id of used) if (!have.has(id) && !ids.has(id) && !tried.has(id)) { tried.add(id); rows.push({ id, data: {} }); }
  await Promise.all([1, 2, 3, 4].map(async () => {
    for (let r; !closing && (r = rows.pop());) {
      if (have.has(r.id)) continue;
      const { data: blob, error } = await c.storage.from('photos').download(`${uid}/${r.id}.jpg`);
      if (error || !blob) continue;
      await db.put('photos', { id: r.id, blob, createdAt: r.data?.createdAt || Date.now() }, true);
      changed = true;
    }
  }));
  return changed;
}

// Une fois par lancement : compare avec le dossier en ligne. Photo d'ici absente en ligne : renvoyée ;
// photo en ligne absente d'ici : téléchargée. Rattrape tout envoi raté.
let repaired = false;
async function repairPhotos(c) {
  if (repaired) return false;
  repaired = true;
  const uid = state.user.id, box = c.storage.from('photos'), online = new Set();
  for (let off = 0; ; off += 1000) {
    const { data, error } = await box.list(uid, { limit: 1000, offset: off });
    if (error) { repaired = false; return false; }
    data.forEach(f => online.add(f.name.replace(/\.jpg$/, '')));
    if (data.length < 1000) break;
  }
  const have = new Set(await db.allKeys('photos'));
  const used = new Set([...(await db.getAll('purchases')).flatMap(p => p.photoIds || []), ...(await db.getAll('temples')).map(t => t.photoId).filter(Boolean)]);
  const q = readQ();
  let up = false, got = false;
  for (const id of used) {
    if (have.has(id) && !online.has(id)) { if (!q[`photo:${id}`]) { q[`photo:${id}`] = 'up'; up = true; } }
    else if (!have.has(id) && online.has(id)) {
      const { data: blob } = await box.download(`${uid}/${id}.jpg`);
      if (blob) { await db.put('photos', { id, blob, createdAt: Date.now() }, true); got = true; }
    }
  }
  if (up) writeQ(q);
  return up || got;
}

// Résumé visible par les amis (sans les prix)
let statsFn = null, lastStats = '';
export const setStatsSource = fn => { statsFn = fn; };
async function pushStats(c) {
  if (!statsFn || !state.profile) return;
  if (JSON.stringify(statsFn()) === lastStats) return;
  await loadProfile();   // « privé » a pu changer sur un autre appareil
  if (!state.profile) return;
  const stats = statsFn(), s = JSON.stringify(stats);
  const { error } = await c.from('profiles').update({ stats, updated_at: new Date().toISOString() }).eq('id', state.user.id);
  if (!error) { lastStats = s; state.profile.stats = stats; }
}

/* ---------- Amis ---------- */
// Profils des autres : leurs chiffres sont forcés en nombres et leurs listes en textes,
// un texte glissé là par un compte malveillant ne doit jamais s'afficher comme du code
const num = v => Math.max(0, Math.floor(+v) || 0);
const strs = (a, n) => Array.isArray(a) ? a.filter(x => typeof x === 'string').slice(0, n) : [];
export function cleanProfile(p) {
  if (!p) return p;
  const s = p.stats && typeof p.stats === 'object' ? p.stats : {};
  return { ...p, stats: { places: num(s.places), goshuins: num(s.goshuins), books: num(s.books), prefs: strs(s.prefs, 47), toat: strs(s.toat, 10),
    theme: typeof s.theme === 'string' ? s.theme : '', ...(s.private ? { private: true } : {}) } };
}
export const PSEUDO_RE = /^[a-z0-9_.]{3,20}$/;
export const cleanPseudo = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_.]/g, '').slice(0, 20);
export async function addFriend(name) {
  const c = await client();
  const u = cleanPseudo(name);
  const { data: p, error: e1 } = await c.from('profiles').select('id,friend_code').eq('username', u).maybeSingle();
  if (e1) throw e1;
  if (!p) throw new Error(`@${u} n'existe pas`);
  if (p.id === state.user.id) throw new Error('C\'est toi !');
  const { error } = await c.rpc('add_friend', { code: p.friend_code });
  if (error) throw error;
  notify('request', p.id);
}
export async function friends() {
  const c = await client();
  const me = state.user.id;
  const { data: fs, error } = await c.from('friendships').select('*');
  if (error) throw error;
  const ids = [...new Set(fs.map(f => f.requester === me ? f.addressee : f.requester))];
  let profiles = [];
  if (ids.length) {
    const r = await c.from('profiles').select('*').in('id', ids);
    if (r.error) throw r.error;
    profiles = r.data.map(cleanProfile);
  }
  const P = Object.fromEntries(profiles.map(p => [p.id, p]));
  return fs.map(f => {
    const other = f.requester === me ? f.addressee : f.requester;
    return { id: other, profile: P[other] || { id: other }, status: f.status, incoming: f.addressee === me, requester: f.requester, addressee: f.addressee };
  });
}
// Classement général : tous les profils ayant un pseudo (lisibles par les connectés)
export async function leaderboard() {
  const c = await client();
  const { data, error } = await c.from('profiles').select('id,username,display_name,avatar,stats').not('username', 'is', null).limit(1000);
  if (error) throw error;
  return data.map(cleanProfile);
}
export async function acceptFriend(id) {
  const c = await client();
  const { error } = await c.from('friendships').update({ status: 'accepted' }).eq('requester', id).eq('addressee', state.user.id);
  if (error) throw error;
  notify('accept', id);
}

/* ---------- Notifications push ---------- */
// La fonction Supabase « push » vérifie elle-même la demande avant d'envoyer (pas de notification inventée)
async function notify(event, other) {
  // keepalive : l'envoi part même si l'app est fermée juste après ; un second essai si le serveur dormait
  let last = '';
  for (let i = 0; i < 2; i++) try {
    const { data: { session } } = await (await client()).auth.getSession();
    const r = await fetch(`${SB_URL}/functions/v1/push`, { method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: `Bearer ${session?.access_token}` }, body: JSON.stringify({ event, other }) });
    last = `${r.status} ${await r.text()}`;
    if (r.ok) break;
    await new Promise(res => setTimeout(res, 2000));
  } catch (e) { last = String(e?.message || e); await new Promise(res => setTimeout(res, 2000)); }
  state.onPush?.(event, last);   // mode développeur : réponse du serveur affichée
}
// Clé publique VAPID (publique par nature) : écrite ici pour ne pas attendre le réveil de la fonction
export const pushKey = async () => 'BMZo4MAabxYpvd-YZXlhGq8KC8UCNHqQgidK_i9MNJe0wuMm6mmDYkzdiPJvRVKP9T3Zdik7T7H2CNHrHrJ_504';
export async function savePush(sub, lang) {
  const c = await client();
  const { error } = await c.from('push_subs').upsert({ endpoint: sub.endpoint, user_id: state.user.id, sub, lang });
  if (error) throw error;
}
export async function removeFriend(id) {
  const c = await client();
  const me = state.user.id;
  const { error } = await c.from('friendships').delete().or(`and(requester.eq.${me},addressee.eq.${id}),and(requester.eq.${id},addressee.eq.${me})`);
  if (error) throw error;
}
const ID_RE = /^[\w-]{1,64}$/;
// Photos d'un ami : le serveur ne les donne qu'à ses amis (règle « photos lire »)
export async function friendPhoto(uid, id) {
  const { data, error } = await (await client()).storage.from('photos').download(`${uid}/${id}.jpg`, {}, { cache: 'no-store' });   // pas non plus dans le cache du navigateur
  if (error) throw error;
  return data;
}
// Largeur et hauteur d'un JPEG, lues dans son en-tête
export function jpegSize(b) {
  for (let i = 2; i + 9 < b.length && b[i] === 0xff;) {
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b[i + 5] << 8 | b[i + 6], w: b[i + 7] << 8 | b[i + 8] };
    i += 2 + (b[i + 2] << 8 | b[i + 3]);
  }
  return null;
}
export async function photoSizes(uid, ids) {
  const { data, error } = await (await client()).storage.from('photos').createSignedUrls(ids.map(id => `${uid}/${id}.jpg`), 600);
  if (error) throw error;
  return Promise.all(data.map(async s => {
    if (!s.signedUrl) return null;
    try { return jpegSize(new Uint8Array(await (await fetch(s.signedUrl, { cache: 'no-store', headers: { Range: 'bytes=0-16383' } })).arrayBuffer())); } catch { return null; }
  }));
}
export async function friendData(id) {
  const c = await client();
  // le serveur rend 1000 lignes au plus : on demande la suite tant qu'il y en a. Seulement les champs affichés, jamais les prix.
  const items = async () => {
    const data = [];
    for (;;) {
      const r = await c.from('items').select('kind,id,name:data->name,prefecture:data->prefecture,city:data->city,toat:data->toat,item:data->item,templeId:data->templeId,bookId:data->bookId,bookPage:data->bookPage,shelf:data->shelf,fold3:data->fold3,date:data->date,createdAt:data->createdAt,photoIds:data->photoIds')
        .eq('user_id', id).eq('deleted', false).in('kind', ['temple', 'purchase']).order('kind').order('id').range(data.length, data.length + 999);
      if (r.error) throw r.error;
      // numéros écrits par un autre compte : ils finissent dans la page et dans des adresses, rien d'autre que des lettres et des chiffres
      data.push(...r.data.filter(d => ID_RE.test(d.id)).map(({ kind, ...d }) => ({ kind, data: { ...d, photoIds: strs(d.photoIds, 20).filter(x => ID_RE.test(x)), date: typeof d.date === 'string' ? d.date : '' } })));
      if (r.data.length < 1000) return { data };
    }
  };
  const [p, it] = await Promise.all([c.from('profiles').select('*').eq('id', id).maybeSingle(), items()]);
  if (p.error) throw p.error;
  return {
    profile: cleanProfile(p.data),
    temples: it.data.filter(r => r.kind === 'temple').map(r => r.data),
    purchases: it.data.filter(r => r.kind === 'purchase').map(r => r.data),
  };
}
