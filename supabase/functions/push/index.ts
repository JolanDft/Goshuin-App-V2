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
  const { data: { user: me }, error: eAuth } = await asUser.auth.getUser();
  if (!me) { console.log('[push] auth', eAuth?.message); return json({ error: 'auth' }, 401); }
  const other = String(body.other ?? '');
  const db = createClient(SB_URL, SERVICE);
  const out = (o: Record<string, unknown>) => { console.log('[push]', body.event, JSON.stringify(o)); return json(o); };

  let row, flag, e1;
  if (body.event === 'request') {
    ({ data: row, error: e1 } = await db.from('friendships').select('*').eq('requester', me.id).eq('addressee', other).maybeSingle());
    if (!row || row.status !== 'pending' || row.notified_req) return out({ sent: 0, why: e1?.message ?? (row ? `${row.status} ${row.notified_req}` : 'no row') });
    flag = 'notified_req';
  } else if (body.event === 'accept') {
    ({ data: row, error: e1 } = await db.from('friendships').select('*').eq('requester', other).eq('addressee', me.id).maybeSingle());
    if (!row || row.status !== 'accepted' || row.notified_acc) return out({ sent: 0, why: e1?.message ?? (row ? `${row.status} ${row.notified_acc}` : 'no row') });
    flag = 'notified_acc';
  } else return json({ error: 'event' }, 400);

  const { error: eFlag } = await db.from('friendships').update({ [flag]: true }).eq('requester', row.requester).eq('addressee', row.addressee);
  const { data: prof } = await db.from('profiles').select('display_name,username').eq('id', me.id).maybeSingle();
  const name = prof?.display_name || prof?.username || 'GoshuinDex';
  const { data: subs, error: eSubs } = await db.from('push_subs').select('*').eq('user_id', other);

  let sent = 0;
  const errors: string[] = [];
  await Promise.all((subs ?? []).map(async s => {
    // tag unique : sur iPhone, une notification qui en remplace une autre du même tag peut arriver sans bruit
    const payload = JSON.stringify({ title: name, body: TXT[body.event][s.lang] ?? TXT[body.event].fr, url: './#/social', tag: `friend-${me.id}-${Date.now()}` });
    try { await webpush.sendNotification(s.sub, payload); sent++; }
    catch (e) {
      errors.push(`${e?.statusCode ?? ''} ${e?.body ?? e?.message ?? e}`.slice(0, 200));
      if (e?.statusCode === 404 || e?.statusCode === 410) await db.from('push_subs').delete().eq('endpoint', s.endpoint);
    }
  }));
  return out({ sent, subs: subs?.length ?? 0, errors, flag: eFlag?.message, subsErr: eSubs?.message });
});
