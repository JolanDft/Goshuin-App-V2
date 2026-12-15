// Fonction Supabase « push » : envoie une notification quand on reçoit une demande d'ami
// ou quand sa demande est acceptée. Elle vérifie tout elle-même dans la base avant d'envoyer.
// Secrets à créer dans Supabase : VAPID_PUBLIC_KEY et VAPID_PRIVATE_KEY.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const SB_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const PUB = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
const PRIV = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
if (PUB && PRIV) webpush.setVapidDetails('mailto:goshuindex@gmail.com', PUB, PRIV);

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const TXT: Record<string, Record<string, string>> = {
  request: { fr: 'veut être ton ami', en: 'wants to be your friend', sl: 'želi biti tvoj prijatelj' },
  accept: { fr: 'a accepté ta demande d\'ami', en: 'accepted your friend request', sl: 'je sprejel(a) tvojo prošnjo' },
};
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const body = await req.json().catch(() => ({}));
  if (body.event === 'key') return json({ key: PUB });
  if (!PUB || !PRIV) return json({ error: 'vapid' }, 500);

  // qui appelle ? (le compte connecté, d'après son jeton)
  const asUser = createClient(SB_URL, ANON, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const { data: { user: me } } = await asUser.auth.getUser();
  if (!me) return json({ error: 'auth' }, 401);
  const other = String(body.other ?? '');
  const db = createClient(SB_URL, SERVICE);

  let row, flag;
  if (body.event === 'request') {
    ({ data: row } = await db.from('friendships').select('*').eq('requester', me.id).eq('addressee', other).maybeSingle());
    if (!row || row.status !== 'pending' || row.notified_req) return json({ sent: 0 });
    flag = 'notified_req';
  } else if (body.event === 'accept') {
    ({ data: row } = await db.from('friendships').select('*').eq('requester', other).eq('addressee', me.id).maybeSingle());
    if (!row || row.status !== 'accepted' || row.notified_acc) return json({ sent: 0 });
    flag = 'notified_acc';
  } else return json({ error: 'event' }, 400);

  await db.from('friendships').update({ [flag]: true }).eq('requester', row.requester).eq('addressee', row.addressee);
  const { data: prof } = await db.from('profiles').select('display_name,username').eq('id', me.id).maybeSingle();
  const name = prof?.display_name || prof?.username || 'GoshuinDex';
  const { data: subs } = await db.from('push_subs').select('*').eq('user_id', other);

  let sent = 0;
  await Promise.all((subs ?? []).map(async s => {
    const payload = JSON.stringify({ title: name, body: TXT[body.event][s.lang] ?? TXT[body.event].fr, url: './#/social', tag: `friend-${me.id}` });
    try { await webpush.sendNotification(s.sub, payload); sent++; }
    catch (e) { if (e?.statusCode === 404 || e?.statusCode === 410) await db.from('push_subs').delete().eq('endpoint', s.endpoint); }
  }));
  return json({ sent });
});
