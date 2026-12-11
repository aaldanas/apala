-- Perfil: descripción breve y foto. La foto se guarda reducida (unos 256 px) en
-- su propia tabla y la sirve la app en /foto/<id>, solo para miembros.

alter table public.profiles
  add column bio text check (char_length(bio) <= 160);

-- avatar_url ya existía sin uso. A partir de ahora solo la escribe el trigger de
-- abajo y siempre apunta a la foto de la propia persona.
alter table public.profiles
  add constraint profiles_avatar_url_check
  check (avatar_url is null or avatar_url ~ ('^/foto/' || id::text || '\?v=[0-9]+$'));

revoke update on public.profiles from anon, authenticated;
grant update (display_name, locale, show_want_in_feed, bio) on public.profiles to authenticated;

create table public.profile_photos (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  image text not null check (
    char_length(image) <= 120000
    and image ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$'
  )
);

alter table public.profile_photos enable row level security;

create policy "miembros ven fotos" on public.profile_photos
  for select to authenticated using ((select public.is_member()));
create policy "cada uno sube su foto" on public.profile_photos
  for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_member()));
create policy "cada uno cambia su foto" on public.profile_photos
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cada uno quita su foto" on public.profile_photos
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.profile_photos from anon;

-- Cada cambio de foto pone en avatar_url una dirección nueva, para que el navegador
-- no siga enseñando la anterior.
create function public.sync_avatar_url()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    update public.profiles set avatar_url = null where id = old.user_id;
    return old;
  end if;

  update public.profiles
  set avatar_url = '/foto/' || new.user_id || '?v=' || (floor(extract(epoch from clock_timestamp()) * 1000))::bigint
  where id = new.user_id;
  return new;
end;
$$;

create trigger profile_photos_sync_avatar
after insert or update or delete on public.profile_photos
for each row execute function public.sync_avatar_url();

revoke execute on function public.sync_avatar_url() from public, anon, authenticated;
