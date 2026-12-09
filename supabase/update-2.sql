-- Goshuin 2.0, mise à jour 2 : à coller dans Supabase > SQL Editor > New query, puis "Run".

-- 1) Autorisations d'accès aux tables (corrige "permission denied")
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.items, public.friendships to authenticated;
grant execute on function public.is_friend(uuid, uuid) to authenticated;
grant execute on function public.add_friend(text) to authenticated;
grant execute on function public.ping() to anon, authenticated;

-- 2) Photos de profil : visibles par tous, chacun ne modifie que la sienne
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
  on conflict (id) do update set public = true;

drop policy if exists "avatars lire" on storage.objects;
create policy "avatars lire" on storage.objects for select
  using (bucket_id = 'avatars');
drop policy if exists "avatars ajouter" on storage.objects;
create policy "avatars ajouter" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars remplacer" on storage.objects;
create policy "avatars remplacer" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars supprimer" on storage.objects;
create policy "avatars supprimer" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
