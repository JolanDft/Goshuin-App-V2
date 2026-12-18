-- GoshuinDex 2.64 : sécurité des demandes d'ami
-- À coller une fois dans Supabase → SQL Editor → New query → Run. N'efface rien.
-- Avant : celui qui recevait une demande pouvait réécrire toute la ligne (changer l'expéditeur)
-- et se déclarer « ami » de n'importe qui, donc lire sa collection et ses photos.
-- Après : il ne peut changer que l'état de la demande, et seulement pour l'accepter.

revoke update on public.friendships from authenticated;
grant update (status) on public.friendships to authenticated;

drop policy if exists "accepter une demande" on public.friendships;
create policy "accepter une demande" on public.friendships for update to authenticated
  using (addressee = auth.uid())
  with check (addressee = auth.uid() and status = 'accepted');
