-- Invitaciones de grupo: un mismo enlace sirve para varias personas.
-- Caduca a los 30 días, admite un máximo opcional de usos y quien lo creó puede anularlo.

alter table public.invites
  add column max_uses int check (max_uses > 0),
  add column uses int not null default 0 check (uses >= 0),
  add column revoked_at timestamptz;

alter table public.invites alter column expires_at set default now() + interval '30 days';

-- Las invitaciones anteriores eran de un solo uso.
update public.invites
set max_uses = 1,
    uses = case when used_by is null then 0 else 1 end;

comment on column public.invites.used_by is 'Última persona que usó el enlace.';

-- ¿Se puede usar todavía este enlace?
create function public.invite_is_valid(inv public.invites)
returns boolean
language sql
stable
set search_path = ''
as $$
  select inv.revoked_at is null
    and inv.expires_at > now()
    and (inv.max_uses is null or inv.uses < inv.max_uses);
$$;

create or replace function public.invite_info(invite_code uuid)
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
    and public.invite_is_valid(i);
$$;

create or replace function public.redeem_invite(invite_code uuid, name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  inv public.invites;
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'not_authenticated';
  end if;
  if exists (select 1 from public.profiles where id = me) then
    return;
  end if;

  select * into inv from public.invites where code = invite_code for update;
  if not found or not public.invite_is_valid(inv) then
    raise exception 'invalid_invite';
  end if;

  insert into public.profiles (id, display_name) values (me, name);
  update public.invites
  set uses = uses + 1, used_by = me, used_at = now()
  where code = invite_code;
  insert into public.follows (follower_id, followed_id)
  values (me, inv.created_by), (inv.created_by, me)
  on conflict do nothing;
end;
$$;

-- Quien crea un enlace puede anularlo (o cambiar su caducidad y máximo de usos).
create policy "cada uno gestiona sus invitaciones" on public.invites
  for update to authenticated
  using (created_by = (select auth.uid()))
  with check (created_by = (select auth.uid()));
