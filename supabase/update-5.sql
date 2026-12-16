-- GoshuinDex 2.4 : supprimer son compte
-- À coller une fois dans Supabase → SQL Editor → New query → Run.
-- Ce script n'efface rien : il crée seulement la fonction utilisée par le bouton « Supprimer mon compte ».

-- Chacun ne peut supprimer que SON compte (auth.uid()). Profil, collection, amitiés et notifications partent avec lui.
-- sure = false : simple vérification, rien n'est supprimé.
create or replace function public.delete_account(sure boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if sure then delete from auth.users where id = auth.uid(); end if;
  return 'ok';
end;
$$;
revoke all on function public.delete_account(boolean) from public, anon;
grant execute on function public.delete_account(boolean) to authenticated;
