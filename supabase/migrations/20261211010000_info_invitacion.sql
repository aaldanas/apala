-- Datos públicos de una invitación válida: solo el nombre de quien invita.
-- Lo usa la página de invitación antes de que el invitado tenga cuenta.
create function public.invite_info(invite_code uuid)
returns table (inviter_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.display_name
  from public.invites i
  join public.profiles p on p.id = i.created_by
  where i.code = invite_code
    and i.used_by is null
    and i.expires_at > now();
$$;

revoke execute on function public.invite_info(uuid) from public;
grant execute on function public.invite_info(uuid) to anon, authenticated;
