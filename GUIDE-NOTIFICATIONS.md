# Notifications push dans une PWA (iPhone + Android) avec Supabase

Recette générale, tirée de GoshuinDex. À donner telle quelle à Claude.
Cas d'exemple : « Alice envoie une demande d'ami à Bob → le téléphone de Bob sonne, même app fermée ».

## Vue d'ensemble

1. Le téléphone de Bob **s'abonne** (Web Push) et enregistre son abonnement dans une table `push_subs`.
2. Quand Alice agit (demande d'ami), son app appelle une **Edge Function** Supabase `push`.
3. La fonction **vérifie dans la base** que l'événement est vrai, puis envoie la notification à tous les abonnements de Bob (lib `web-push` + clés VAPID).
4. Le **service worker** de Bob affiche la notification et ouvre la bonne page au toucher.

## 1. Clés VAPID

- Générer une paire (ex. `npx web-push generate-vapid-keys`).
- Clé **privée** : seulement dans les secrets Supabase (`VAPID_PRIVATE_KEY`), jamais dans le dépôt.
- Clé **publique** : secret `VAPID_PUBLIC_KEY` **et** écrite en dur dans l'app (elle est publique). Ne pas la demander au serveur au moment de s'abonner : la fonction peut mettre plusieurs secondes à se réveiller, l'interrupteur paraît alors très lent.

## 2. Base de données (SQL Editor)

```sql
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  sub jsonb not null,
  lang text default 'fr',
  created_at timestamptz default now()
);
alter table public.push_subs enable row level security;
create policy "lire"      on public.push_subs for select to authenticated using (user_id = auth.uid());
create policy "ajouter"   on public.push_subs for insert to authenticated with check (user_id = auth.uid());
create policy "modifier"  on public.push_subs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "supprimer" on public.push_subs for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.push_subs to authenticated;

-- une seule notification par événement
alter table public.friendships add column if not exists notified_req boolean default false;
alter table public.friendships add column if not exists notified_acc boolean default false;

-- ⚠️ LE PIÈGE QUI NOUS A BLOQUÉS : sur les projets Supabase récents, le rôle service_role
-- n'a PAS automatiquement le droit de lire les tables. Sans ça : « permission denied for table … »
-- et aucune notification ne part, sans aucune erreur visible côté app.
grant select, update (notified_req, notified_acc) on public.friendships to service_role;
grant select on public.profiles to service_role;
grant select, delete on public.push_subs to service_role;
```

Vérifier les droits : `select table_name, privilege_type from information_schema.role_table_grants where grantee = 'service_role' and table_schema = 'public';`

## 3. Edge Function `push` (Deno)

Points clés :
- Identifier l'appelant avec **son** jeton (`createClient(URL, ANON, { global: { headers: { Authorization } } })` puis `auth.getUser()`), jamais avec un id envoyé par l'app.
- Lire et écrire la base avec un client `SUPABASE_SERVICE_ROLE_KEY` (d'où les `grant` ci-dessus).
- Vérifier l'événement (la demande existe, est `pending`, pas encore notifiée), cocher le drapeau, puis envoyer.
- `webpush.setVapidDetails('mailto:…', PUB, PRIV)` puis `webpush.sendNotification(sub, JSON.stringify(payload))`.
- Si l'envoi répond **404 ou 410** : l'abonnement est mort, le supprimer de `push_subs`.
- **Écrire la raison de chaque abandon et chaque erreur** avec `console.log` (Edge Functions → push → Logs). Sans ça, on ne peut rien diagnostiquer : c'est ce log qui a révélé le problème de droits.
- Mettre l'id de l'expéditeur dans le `tag` (ex. `friend-<id>-<horodatage>`). Un tag **unique** par notification : sur iPhone, une notification qui en remplace une autre du même tag peut arriver sans son ni bannière.
- En-têtes CORS : `Access-Control-Allow-Origin: *` et `Access-Control-Allow-Headers: authorization, x-client-info, apikey, content-type`, et répondre à `OPTIONS`.

Code complet de référence : `supabase/functions/push/index.ts` de GoshuinDex.

## 4. Côté app

S'abonner (bouton dans les réglages) :

```js
// iPhone : seulement si l'app est ajoutée à l'écran d'accueil (iOS 16.4+), et seulement après un toucher
const reg = await navigator.serviceWorker.ready;
if (await Notification.requestPermission() !== 'granted') return;
const fresh = () => reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64urlToBytes(VAPID_PUBLIC) });
let sub = (await reg.pushManager.getSubscription()) || await fresh();
try { await supabase.from('push_subs').upsert({ endpoint: sub.endpoint, user_id: me.id, sub: sub.toJSON(), lang }); }
catch {   // adresse déjà liée à un autre compte sur ce téléphone : en prendre une neuve
  await sub.unsubscribe(); sub = await fresh();
  await supabase.from('push_subs').upsert({ endpoint: sub.endpoint, user_id: me.id, sub: sub.toJSON(), lang });
}
```

- Vérifier qu'une erreur de `upsert` est bien visible (pas avalée en silence).
- À chaque ouverture de l'app, si la permission est accordée : refaire ce `upsert` (garde l'abonnement à jour).
- À la **déconnexion** : `sub.unsubscribe()`, sinon l'ancien compte continue de recevoir les notifications de ce téléphone.
- Interrupteur : le faire basculer **tout de suite** à l'écran, faire le travail ensuite, et le remettre si ça échoue.

Prévenir le serveur après l'action (Alice) :

```js
fetch(`${SUPABASE_URL}/functions/v1/push`, {
  method: 'POST', keepalive: true,   // part même si l'app est fermée juste après
  headers: { 'Content-Type': 'application/json', apikey: ANON_KEY, Authorization: `Bearer ${session.access_token}` },
  body: JSON.stringify({ event: 'request', other: bobId }),
});
```

Réessayer une fois si la réponse n'est pas `ok`. En mode développeur, afficher la réponse du serveur : ça fait gagner des heures.

## 5. Service worker

```js
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch {}
  const who = /^friend-([0-9a-f-]{36})/.exec(d.tag || '')?.[1];
  e.waitUntil(self.registration.showNotification(d.title || 'App', {
    body: d.body || '', tag: d.tag, icon: 'icons/icon-192.png',
    data: { url: who ? `./#/ami/${who}` : d.url || './' },   // ouvre le profil de l'expéditeur
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const [w] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (w) { await w.focus(); return w.navigate(url).catch(() => {}); }
    return self.clients.openWindow(url);
  })());
});
```

Toujours afficher une notification dans l'événement `push` (iOS coupe l'abonnement sinon). Changer la version du cache du service worker à chaque mise à jour.

## 6. Tester et diagnostiquer

1. Deux comptes, deux appareils (ou PC → téléphone). L'app du destinataire **fermée**.
2. Rien ne sonne ? Dans l'ordre :
   - Journal de la fonction (Supabase → Edge Functions → push → Logs) : la raison écrite par `console.log`.
   - `permission denied for table …` → les `grant … to service_role` (étape 2).
   - `sent: 0` sans erreur → le destinataire n'a aucune ligne dans `push_subs` (abonnement pas enregistré, ou lié à un autre compte).
   - Erreur 403 d'Apple ou de Google → problème de clés VAPID ou d'adresse `mailto:`.
   - Le drapeau `notified_req` est déjà à `true` → la notification de cette demande est déjà partie une fois ; annuler et renvoyer la demande.
3. iPhone : l'app doit être ouverte depuis l'écran d'accueil, pas depuis Safari, et les notifications autorisées dans Réglages → Notifications.
