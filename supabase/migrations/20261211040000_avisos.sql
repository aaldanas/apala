-- Avisos: te enteras cuando alguien entra en Apala y cuando le gusta o comenta
-- tu actividad. Los escriben triggers; cada uno solo ve y marca como leídos los suyos.

create type public.notification_kind as enum ('joined', 'liked', 'commented');

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  activity_id uuid references public.activities (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (user_id <> actor_id),
  check ((kind = 'joined') = (activity_id is null)),
  check ((kind = 'commented') = (comment_id is not null))
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

create policy "cada uno ve sus avisos" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "cada uno marca sus avisos" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- De un aviso solo se puede cambiar si está leído; nadie los crea ni los borra a mano.
revoke insert, update, delete, truncate on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Alguien entra en Apala: se avisa a todos los demás miembros.
create function public.notify_joined()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, actor_id, kind)
  select p.id, new.id, 'joined'
  from public.profiles p
  where p.id <> new.id;
  return new;
end;
$$;

create trigger profiles_notify_joined
after insert on public.profiles
for each row execute function public.notify_joined();

-- Me gusta: se avisa al dueño de la actividad; si lo quitan, el aviso desaparece.
create function public.notify_reaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, actor_id, kind, activity_id)
    select a.user_id, new.user_id, 'liked', new.activity_id
    from public.activities a
    where a.id = new.activity_id and a.user_id <> new.user_id;
    return new;
  end if;

  delete from public.notifications
  where kind = 'liked' and actor_id = old.user_id and activity_id = old.activity_id;
  return old;
end;
$$;

create trigger reactions_notify
after insert or delete on public.reactions
for each row execute function public.notify_reaction();

-- Comentario: se avisa al dueño de la actividad. Si se borra, el aviso se va con él.
create function public.notify_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, actor_id, kind, activity_id, comment_id)
  select a.user_id, new.user_id, 'commented', new.activity_id, new.id
  from public.activities a
  where a.id = new.activity_id and a.user_id <> new.user_id;
  return new;
end;
$$;

create trigger comments_notify
after insert on public.comments
for each row execute function public.notify_comment();

-- Funciones de trigger: no hace falta que nadie pueda llamarlas.
revoke execute on function public.notify_joined() from public, anon, authenticated;
revoke execute on function public.notify_reaction() from public, anon, authenticated;
revoke execute on function public.notify_comment() from public, anon, authenticated;
