-- Goshuin 2.0, mise à jour 3 : prénom affiché sur le profil
alter table public.profiles add column if not exists display_name text check (char_length(display_name) <= 30);
