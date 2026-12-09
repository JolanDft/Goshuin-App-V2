-- Goshuin 2.0 : à coller UNE fois dans Supabase > SQL Editor > New query, puis "Run".

-- 1) Profils (pseudo, avatar, code ami)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique check (char_length(username) between 2 and 24),
  avatar text,
  friend_code text unique not null default upper(substr(md5(random()::text), 1, 6)),
  stats jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2) Collection de chacun (lieux, achats, carnets…) : une ligne par élément
create table if not exists public.items (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  kind text not null,            -- 'temple' | 'purchase' | 'photo'
  id text not null,
  data jsonb not null default '{}'::jsonb,
  deleted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);
create index if not exists items_updated on public.items (user_id, updated_at);

-- 3) Amitiés : demande puis acceptation
create table if not exists public.friendships (
  requester uuid not null references auth.users on delete cascade default auth.uid(),
  addressee uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);

-- Deux personnes sont-elles amies ?
create or replace function public.is_friend(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select a = b or exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a))
  );
$$;

-- Envoyer une demande d'ami avec son code
create or replace function public.add_friend(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare target uuid;
begin
  select id into target from public.profiles where friend_code = upper(trim(code));
  if target is null then raise exception 'Code inconnu'; end if;
  if target = auth.uid() then raise exception 'C''est ton propre code'; end if;
  -- si l'autre m'a déjà demandé, on accepte directement
  update public.friendships set status = 'accepted'
    where requester = target and addressee = auth.uid();
  if not found then
    insert into public.friendships (requester, addressee) values (auth.uid(), target)
      on conflict do nothing;
  end if;
  return target;
end;
$$;

-- 4) Sécurité (chacun ne modifie que ses données, les amis peuvent lire)
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.friendships enable row level security;

drop policy if exists "profils visibles connectés" on public.profiles;
create policy "profils visibles connectés" on public.profiles for select to authenticated using (true);
drop policy if exists "créer son profil" on public.profiles;
create policy "créer son profil" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "modifier son profil" on public.profiles;
create policy "modifier son profil" on public.profiles for update to authenticated using (id = auth.uid());

drop policy if exists "lire ses éléments et ceux des amis" on public.items;
create policy "lire ses éléments et ceux des amis" on public.items for select to authenticated using (public.is_friend(auth.uid(), user_id));
drop policy if exists "écrire ses éléments" on public.items;
create policy "écrire ses éléments" on public.items for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "modifier ses éléments" on public.items;
create policy "modifier ses éléments" on public.items for update to authenticated using (user_id = auth.uid());
drop policy if exists "supprimer ses éléments" on public.items;
create policy "supprimer ses éléments" on public.items for delete to authenticated using (user_id = auth.uid());

drop policy if exists "voir ses amitiés" on public.friendships;
create policy "voir ses amitiés" on public.friendships for select to authenticated using (auth.uid() in (requester, addressee));
drop policy if exists "accepter une demande" on public.friendships;
create policy "accepter une demande" on public.friendships for update to authenticated using (addressee = auth.uid());
drop policy if exists "retirer un ami" on public.friendships;
create policy "retirer un ami" on public.friendships for delete to authenticated using (auth.uid() in (requester, addressee));

-- 5) Photos : dossier privé par personne, lisible par les amis
insert into storage.buckets (id, name, public) values ('photos', 'photos', false)
  on conflict (id) do nothing;

drop policy if exists "photos lire" on storage.objects;
create policy "photos lire" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.is_friend(auth.uid(), ((storage.foldername(name))[1])::uuid));
drop policy if exists "photos ajouter" on storage.objects;
create policy "photos ajouter" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "photos remplacer" on storage.objects;
create policy "photos remplacer" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "photos supprimer" on storage.objects;
create policy "photos supprimer" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 6) Petite fonction appelée chaque semaine pour garder le projet actif
create or replace function public.ping() returns text language sql stable as $$ select 'ok' $$;
grant execute on function public.ping() to anon;
