-- GoshuinDex 2.9 : deux petits verrous de plus
-- À coller une fois dans Supabase → SQL Editor → New query → Run.
-- N'efface rien, ne modifie ni collection ni photo. L'app marche avec ou sans.

-- 1. Avant : n'importe quel inscrit pouvait demander si deux AUTRES personnes sont amies.
--    Après : la réponse n'est donnée qu'à l'une des deux.
create or replace function public.is_friend(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(auth.uid() in (a, b), false) and (a = b or exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a))
  ));
$$;

-- 2. Avant : aucun contrôle sur la taille ni le type des fichiers envoyés.
--    Après : des images seulement, 10 Mo au plus par photo (l'app les réduit bien en dessous) et 1 Mo pour un avatar.
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'] where id = 'photos';
update storage.buckets set file_size_limit = 1048576, allowed_mime_types = array['image/jpeg'] where id = 'avatars';
