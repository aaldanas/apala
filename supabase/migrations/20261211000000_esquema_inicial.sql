-- Apala · esquema inicial
-- Tablas del documento de requisitos, con seguridad por fila (RLS).
-- Regla general: solo los miembros (usuarios con perfil, que entraron con invitación)
-- ven datos; dentro, todo es visible para todos y cada uno modifica solo lo suyo.

-- Tipos -------------------------------------------------------------------

create type public.shelf_status as enum ('want', 'reading', 'read', 'left');
create type public.activity_kind as enum ('wants', 'started', 'finished', 'left', 'reviewed');

-- Tablas ------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  avatar_url text,
  locale text not null default 'es' check (locale in ('es', 'eu')),
  show_want_in_feed boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 300),
  authors text[] not null default '{}',
  published_year int,
  page_count int check (page_count > 0),
  cover_url text,
  isbn13 text,
  source text not null default 'openlibrary' check (source in ('openlibrary', 'googlebooks', 'manual')),
  external_id text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (source, external_id)
);

create table public.user_books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  status public.shelf_status not null,
  position double precision not null default 0,
  edition_pages int check (edition_pages > 0),
  left_at_page int check (left_at_page >= 0),
  left_at_percent smallint check (left_at_percent between 0 and 100),
  rating numeric(2, 1) check (rating between 0.5 and 5 and rating * 2 = floor(rating * 2)),
  review text check (char_length(review) <= 5000),
  review_has_spoilers boolean not null default false,
  started_on date,
  finished_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, book_id),
  check (left_at_page is null or left_at_percent is null)
);

create index user_books_shelf_idx on public.user_books (user_id, status, position);

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followed_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  check (follower_id <> followed_id)
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  user_book_id uuid not null references public.user_books (id) on delete cascade,
  kind public.activity_kind not null,
  created_at timestamptz not null default now()
);

create index activities_feed_idx on public.activities (created_at desc);

create table public.reactions (
  activity_id uuid not null references public.activities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (activity_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table public.invites (
  code uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles (id) on delete cascade,
  used_by uuid references public.profiles (id) on delete set null,
  used_at timestamptz,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);

-- Funciones ---------------------------------------------------------------

-- ¿El usuario actual es miembro de Apala (tiene perfil)?
create function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()));
$$;

-- Canjea una invitación: crea el perfil y hace que invitado e invitador se sigan.
create function public.redeem_invite(invite_code uuid, name text)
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
  if not found or inv.used_by is not null or inv.expires_at < now() then
    raise exception 'invalid_invite';
  end if;

  insert into public.profiles (id, display_name) values (me, name);
  update public.invites set used_by = me, used_at = now() where code = invite_code;
  insert into public.follows (follower_id, followed_id)
  values (me, inv.created_by), (inv.created_by, me)
  on conflict do nothing;
end;
$$;

revoke execute on function public.redeem_invite(uuid, text) from public, anon;
grant execute on function public.redeem_invite(uuid, text) to authenticated;

-- Mantiene updated_at al día.
create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger user_books_touch
before update on public.user_books
for each row execute function public.touch_updated_at();

-- Crea la actividad del feed cuando cambia el estado o se publica una reseña.
create function public.log_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.activities (user_id, user_book_id, kind)
    values (
      new.user_id,
      new.id,
      case new.status
        when 'want' then 'wants'
        when 'reading' then 'started'
        when 'read' then 'finished'
        when 'left' then 'left'
      end::public.activity_kind
    );
  end if;

  if new.review is not null and (tg_op = 'INSERT' or old.review is null) then
    insert into public.activities (user_id, user_book_id, kind)
    values (new.user_id, new.id, 'reviewed');
  end if;

  return new;
end;
$$;

create trigger user_books_activity
after insert or update on public.user_books
for each row execute function public.log_activity();

-- Seguridad por fila ------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.user_books enable row level security;
alter table public.follows enable row level security;
alter table public.activities enable row level security;
alter table public.reactions enable row level security;
alter table public.comments enable row level security;
alter table public.invites enable row level security;

-- Perfiles: visibles para los miembros; cada uno edita el suyo. Se crean con redeem_invite.
create policy "miembros ven perfiles" on public.profiles
  for select to authenticated using ((select public.is_member()));
create policy "cada uno edita su perfil" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Libros: catálogo compartido; cualquier miembro añade, nadie edita ni borra.
create policy "miembros ven libros" on public.books
  for select to authenticated using ((select public.is_member()));
create policy "miembros añaden libros" on public.books
  for insert to authenticated with check ((select public.is_member()) and created_by = (select auth.uid()));

-- Apalas: todas visibles; cada uno gestiona la suya.
create policy "miembros ven apalas" on public.user_books
  for select to authenticated using ((select public.is_member()));
create policy "cada uno añade a su apala" on public.user_books
  for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_member()));
create policy "cada uno edita su apala" on public.user_books
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cada uno borra de su apala" on public.user_books
  for delete to authenticated using (user_id = (select auth.uid()));

-- Seguir: sin solicitud; cada uno gestiona a quién sigue.
create policy "miembros ven seguimientos" on public.follows
  for select to authenticated using ((select public.is_member()));
create policy "cada uno sigue" on public.follows
  for insert to authenticated with check (follower_id = (select auth.uid()) and (select public.is_member()));
create policy "cada uno deja de seguir" on public.follows
  for delete to authenticated using (follower_id = (select auth.uid()));

-- Actividad: la escribe el trigger. «Quiero leer» solo se ve si su dueño lo permite (RF-20).
create policy "miembros ven la actividad" on public.activities
  for select to authenticated using (
    (select public.is_member())
    and (
      kind <> 'wants'
      or user_id = (select auth.uid())
      or exists (select 1 from public.profiles p where p.id = user_id and p.show_want_in_feed)
    )
  );

-- Reacciones y comentarios: visibles para miembros; cada uno gestiona los suyos.
create policy "miembros ven reacciones" on public.reactions
  for select to authenticated using ((select public.is_member()));
create policy "cada uno reacciona" on public.reactions
  for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_member()));
create policy "cada uno quita su reacción" on public.reactions
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "miembros ven comentarios" on public.comments
  for select to authenticated using ((select public.is_member()));
create policy "cada uno comenta" on public.comments
  for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_member()));
create policy "cada uno edita su comentario" on public.comments
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "cada uno borra su comentario" on public.comments
  for delete to authenticated using (user_id = (select auth.uid()));

-- Invitaciones: cada uno ve y crea las suyas; se canjean con redeem_invite.
create policy "cada uno ve sus invitaciones" on public.invites
  for select to authenticated using (created_by = (select auth.uid()));
create policy "miembros invitan" on public.invites
  for insert to authenticated with check (created_by = (select auth.uid()) and (select public.is_member()));
