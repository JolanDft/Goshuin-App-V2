-- GoshuinDex 2.74 : notifications push
-- À coller une fois dans Supabase → SQL Editor → Run. N'efface rien.
-- La fonction « push » (rôle service_role) n'avait aucun droit de lecture : « permission denied for table friendships ».
-- On lui donne seulement ce qu'elle utilise.
grant select, update (notified_req, notified_acc) on public.friendships to service_role;
grant select on public.profiles to service_role;
grant select, delete on public.push_subs to service_role;
