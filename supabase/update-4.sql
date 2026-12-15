-- GoshuinDex 2.4 : notifications push
-- À coller une fois dans Supabase → SQL Editor → Run.

-- Les téléphones abonnés aux notifications
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  sub jsonb not null,
  lang text default 'fr',
  created_at timestamptz default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "abonnements lire" on public.push_subs;
create policy "abonnements lire" on public.push_subs for select to authenticated using (user_id = auth.uid());
drop policy if exists "abonnements ajouter" on public.push_subs;
create policy "abonnements ajouter" on public.push_subs for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "abonnements modifier" on public.push_subs;
create policy "abonnements modifier" on public.push_subs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "abonnements supprimer" on public.push_subs;
create policy "abonnements supprimer" on public.push_subs for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.push_subs to authenticated;

-- Une seule notification par demande et par acceptation
alter table public.friendships add column if not exists notified_req boolean default false;
alter table public.friendships add column if not exists notified_acc boolean default false;
