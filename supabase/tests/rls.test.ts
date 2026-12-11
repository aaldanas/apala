// Pruebas de las políticas de seguridad (RNF-06, RNF-07) sin Docker:
// se ejecuta la migración real en PGlite (Postgres en WebAssembly) sobre un
// esquema `auth` mínimo que imita el de Supabase.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const MIGRATIONS = join(__dirname, "..", "migrations");

const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema public, auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
`;

const ANE = "00000000-0000-0000-0000-00000000000a";
const JON = "00000000-0000-0000-0000-00000000000b";
const OUTSIDER = "00000000-0000-0000-0000-00000000000c";
const MAITE = "00000000-0000-0000-0000-00000000000d";
const IKER = "00000000-0000-0000-0000-00000000000e";
const LEIRE = "00000000-0000-0000-0000-00000000000f";

let db: PGlite;

/** Ejecuta `sql` sin sesión (rol anon), dentro de una transacción. */
async function asAnon<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role anon;`);
    return (await tx.query<T>(sql, params)).rows;
  });
}

/** Ejecuta `sql` como el usuario `userId` (rol authenticated), dentro de una transacción. */
async function as<T = Record<string, unknown>>(userId: string, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role authenticated; select set_config('request.jwt.claim.sub', '${userId}', true);`);
    return (await tx.query<T>(sql, params)).rows;
  });
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of readdirSync(MIGRATIONS).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS, file), "utf8"));
  }
  // Ane es la primera miembro (se crea a mano, como en el README). Jon y un desconocido tienen cuenta pero no perfil.
  await db.exec(`
    insert into auth.users values ('${ANE}'), ('${JON}'), ('${OUTSIDER}'), ('${MAITE}'), ('${IKER}'), ('${LEIRE}');
    insert into public.profiles (id, display_name) values ('${ANE}', 'Ane');
  `);
});

afterAll(async () => {
  await db.close();
});

describe("invitaciones", () => {
  let code: string;

  it("un miembro crea una invitación (de un solo uso en esta prueba)", async () => {
    const rows = await as<{ code: string }>(
      ANE,
      `insert into public.invites (created_by, max_uses) values ($1, 1) returning code`,
      [ANE],
    );
    code = rows[0].code;
    expect(code).toBeTruthy();
  });

  it("sin cuenta solo se ve el nombre de quien invita", async () => {
    expect(await asAnon(`select * from public.invite_info($1)`, [code])).toEqual([{ inviter_name: "Ane" }]);
    expect(await asAnon(`select * from public.invites`)).toEqual([]);
  });

  it("alguien sin perfil no ve nada", async () => {
    expect(await as(JON, `select * from public.profiles`)).toHaveLength(0);
  });

  it("al canjearla se crea el perfil y ambos se siguen", async () => {
    await as(JON, `select public.redeem_invite($1, 'Jon')`, [code]);
    expect(await as(JON, `select display_name from public.profiles order by display_name`)).toEqual([
      { display_name: "Ane" },
      { display_name: "Jon" },
    ]);
    expect(await as(JON, `select * from public.follows`)).toHaveLength(2);
  });

  it("una invitación con el máximo de usos agotado no vale", async () => {
    await expect(as(OUTSIDER, `select public.redeem_invite($1, 'Intruso')`, [code])).rejects.toThrow(/invalid_invite/);
  });

  it("una invitación agotada ya no muestra quién invita", async () => {
    expect(await asAnon(`select * from public.invite_info($1)`, [code])).toEqual([]);
  });

  it("un código inventado no vale", async () => {
    await expect(
      as(OUTSIDER, `select public.redeem_invite('11111111-1111-1111-1111-111111111111', 'Intruso')`),
    ).rejects.toThrow(/invalid_invite/);
  });
});

describe("enlace de grupo", () => {
  let group: string;

  it("por defecto sirve para varias personas y caduca a los 30 días", async () => {
    const [row] = await as<{ code: string; max_uses: number | null; days: number }>(
      JON,
      `insert into public.invites (created_by) values ($1)
       returning code, max_uses, round(extract(epoch from expires_at - now()) / 86400)::int as days`,
      [JON],
    );
    group = row.code;
    expect(row.max_uses).toBeNull();
    expect(row.days).toBe(30);
  });

  it("varias personas entran con el mismo enlace y cuenta los usos", async () => {
    await as(MAITE, `select public.redeem_invite($1, 'Maite')`, [group]);
    await as(IKER, `select public.redeem_invite($1, 'Iker')`, [group]);
    const [inv] = await as<{ uses: number }>(JON, `select uses from public.invites where code = $1`, [group]);
    expect(inv.uses).toBe(2);
    expect(await as(MAITE, `select followed_id from public.follows where follower_id = $1`, [MAITE])).toEqual([
      { followed_id: JON },
    ]);
  });

  it("nadie puede anular el enlace de otro", async () => {
    expect(await as(ANE, `update public.invites set revoked_at = now() where code = $1 returning code`, [group])).toHaveLength(0);
  });

  it("anulado, deja de valer y de mostrar quién invita", async () => {
    await as(JON, `update public.invites set revoked_at = now() where code = $1`, [group]);
    expect(await asAnon(`select * from public.invite_info($1)`, [group])).toEqual([]);
    await expect(as(LEIRE, `select public.redeem_invite($1, 'Leire')`, [group])).rejects.toThrow(/invalid_invite/);
  });

  it("caducado, deja de valer", async () => {
    const [row] = await as<{ code: string }>(
      JON,
      `insert into public.invites (created_by, expires_at) values ($1, now() - interval '1 minute') returning code`,
      [JON],
    );
    await expect(as(LEIRE, `select public.redeem_invite($1, 'Leire')`, [row.code])).rejects.toThrow(/invalid_invite/);
  });
});

describe("apalas", () => {
  let bookId: string;

  it("un miembro añade un libro y lo pone en su apala", async () => {
    const [book] = await as<{ id: string }>(
      ANE,
      `insert into public.books (title, authors, page_count, source, created_by)
       values ('Obabakoak', '{Bernardo Atxaga}', 360, 'manual', $1) returning id`,
      [ANE],
    );
    bookId = book.id;
    await as(ANE, `insert into public.user_books (user_id, book_id, status, edition_pages) values ($1, $2, 'reading', 412)`, [
      ANE,
      bookId,
    ]);
    expect(await as(JON, `select status, edition_pages from public.user_books`)).toEqual([
      { status: "reading", edition_pages: 412 },
    ]);
  });

  it("nadie puede escribir en la apala de otro", async () => {
    await expect(
      as(JON, `insert into public.user_books (user_id, book_id, status) values ($1, $2, 'read')`, [ANE, bookId]),
    ).rejects.toThrow(/row-level security/);
    const updated = await as(JON, `update public.user_books set status = 'left' where user_id = $1 returning id`, [ANE]);
    expect(updated).toHaveLength(0);
  });

  it("las valoraciones solo admiten medias estrellas entre 0,5 y 5", async () => {
    await expect(as(ANE, `update public.user_books set rating = 4.3 where user_id = $1`, [ANE])).rejects.toThrow(/check/);
    await expect(as(ANE, `update public.user_books set rating = 0 where user_id = $1`, [ANE])).rejects.toThrow(/check/);
    const [row] = await as<{ rating: string }>(ANE, `update public.user_books set rating = 4.5 where user_id = $1 returning rating`, [ANE]);
    expect(row.rating).toBe("4.5");
  });

  it("al dejar un libro se guarda la página o el porcentaje, pero no ambos", async () => {
    await expect(
      as(ANE, `update public.user_books set status = 'left', left_at_page = 80, left_at_percent = 20 where user_id = $1`, [ANE]),
    ).rejects.toThrow(/check/);
    await as(ANE, `update public.user_books set status = 'left', left_at_page = 80 where user_id = $1`, [ANE]);
  });
});

describe("seguir", () => {
  it("cada uno decide a quién sigue, sin solicitud", async () => {
    await as(MAITE, `insert into public.follows (follower_id, followed_id) values ($1, $2)`, [MAITE, ANE]);
    expect(await as(ANE, `select * from public.follows where follower_id = $1 and followed_id = $2`, [MAITE, ANE])).toHaveLength(1);
  });

  it("nadie puede hacer que otro siga a alguien ni quitarle a quién sigue", async () => {
    await expect(
      as(JON, `insert into public.follows (follower_id, followed_id) values ($1, $2)`, [IKER, ANE]),
    ).rejects.toThrow(/row-level security/);
    expect(await as(JON, `delete from public.follows where follower_id = $1 returning follower_id`, [MAITE])).toHaveLength(0);
  });

  it("nadie se sigue a sí mismo", async () => {
    await expect(as(ANE, `insert into public.follows (follower_id, followed_id) values ($1, $1)`, [ANE])).rejects.toThrow(/check/);
  });
});

describe("quitar libros", () => {
  it("nadie puede quitar libros de la apala de otro", async () => {
    expect(await as(JON, `delete from public.user_books where user_id = $1 returning id`, [ANE])).toHaveLength(0);
    expect(await as(ANE, `select id from public.user_books where user_id = $1`, [ANE])).not.toHaveLength(0);
  });
});

describe("feed", () => {
  it("cada cambio de estado genera una actividad visible para los amigos", async () => {
    const kinds = await as<{ kind: string }>(JON, `select kind from public.activities order by created_at, kind`);
    expect(kinds.map((k) => k.kind)).toEqual(["started", "left"]);
  });

  it("«Quiero leer» no sale en el feed de otros salvo que el dueño lo permita", async () => {
    const [book] = await as<{ id: string }>(
      ANE,
      `insert into public.books (title, source, created_by) values ('Rayuela', 'manual', $1) returning id`,
      [ANE],
    );
    await as(ANE, `insert into public.user_books (user_id, book_id, status) values ($1, $2, 'want')`, [ANE, book.id]);

    const hidden = await as(JON, `select * from public.activities where kind = 'wants'`);
    expect(hidden).toHaveLength(0);
    expect(await as(ANE, `select * from public.activities where kind = 'wants'`)).toHaveLength(1);

    await as(ANE, `update public.profiles set show_want_in_feed = true where id = $1`, [ANE]);
    expect(await as(JON, `select * from public.activities where kind = 'wants'`)).toHaveLength(1);
  });

  it("nadie puede inventarse actividad ajena", async () => {
    await expect(
      as(JON, `insert into public.activities (user_id, user_book_id, kind) select $1, id, 'finished' from public.user_books limit 1`, [ANE]),
    ).rejects.toThrow(/row-level security/);
  });

  it("solo puedes borrar tus propios comentarios", async () => {
    const [activity] = await as<{ id: string }>(ANE, `select id from public.activities limit 1`);
    await as(JON, `insert into public.comments (activity_id, user_id, body) values ($1, $2, 'Me lo apunto')`, [activity.id, JON]);
    const deleted = await as(ANE, `delete from public.comments returning id`);
    expect(deleted).toHaveLength(0);
    expect(await as(JON, `delete from public.comments returning id`)).toHaveLength(1);
  });
});

describe("funciones internas", () => {
  const canExecute = async (role: string, fn: string) => {
    const [row] = (
      await db.query<{ ok: boolean }>(`select has_function_privilege($1, $2, 'execute') as ok`, [role, fn])
    ).rows;
    return row.ok;
  };

  it("nadie puede llamar a la función del trigger del feed", async () => {
    expect(await canExecute("anon", "public.log_activity()")).toBe(false);
    expect(await canExecute("authenticated", "public.log_activity()")).toBe(false);
  });

  it("sin sesión no se puede preguntar quién es miembro", async () => {
    expect(await canExecute("anon", "public.is_member()")).toBe(false);
    expect(await canExecute("authenticated", "public.is_member()")).toBe(true);
  });

  it("el feed sigue generando actividad sin ese permiso", async () => {
    const [book] = await as<{ id: string }>(
      ANE,
      `insert into public.books (title, source, created_by) values ('Obabakoak', 'manual', $1) returning id`,
      [ANE],
    );
    await as(ANE, `insert into public.user_books (user_id, book_id, status) values ($1, $2, 'reading')`, [ANE, book.id]);
    const rows = await as(
      ANE,
      `select a.kind from public.activities a join public.user_books ub on ub.id = a.user_book_id where ub.book_id = $1`,
      [book.id],
    );
    expect(rows).toEqual([{ kind: "started" }]);
  });
});

describe("avisos", () => {
  const myNotifications = (userId: string) =>
    as<{ kind: string; actor_id: string; activity_id: string | null; comment_id: string | null }>(
      userId,
      `select kind, actor_id, activity_id, comment_id from public.notifications order by created_at, actor_id`,
    );

  const aneActivity = async () => {
    const [activity] = await as<{ id: string }>(ANE, `select id from public.activities where user_id = $1 limit 1`, [ANE]);
    return activity.id;
  };

  it("cuando alguien entra en Apala, los que ya estaban se enteran", async () => {
    const joined = (await myNotifications(ANE)).filter((n) => n.kind === "joined").map((n) => n.actor_id);
    expect(joined).toEqual(expect.arrayContaining([JON, MAITE, IKER]));
    expect(joined).not.toContain(ANE);
    expect(joined).not.toContain(LEIRE);
  });

  it("nadie ve los avisos de otra persona", async () => {
    expect(await as(JON, `select * from public.notifications where user_id = $1`, [ANE])).toHaveLength(0);
    expect(await asAnon(`select * from public.notifications`)).toHaveLength(0);
  });

  it("un me gusta avisa al dueño, y si se quita el aviso desaparece", async () => {
    const activity = await aneActivity();
    await as(JON, `insert into public.reactions (activity_id, user_id) values ($1, $2)`, [activity, JON]);
    const likes = (await myNotifications(ANE)).filter((n) => n.kind === "liked");
    expect(likes).toEqual([{ kind: "liked", actor_id: JON, activity_id: activity, comment_id: null }]);

    await as(JON, `delete from public.reactions where activity_id = $1 and user_id = $2`, [activity, JON]);
    expect((await myNotifications(ANE)).filter((n) => n.kind === "liked")).toHaveLength(0);
  });

  it("darte me gusta a ti mismo no genera aviso", async () => {
    const activity = await aneActivity();
    await as(ANE, `insert into public.reactions (activity_id, user_id) values ($1, $2)`, [activity, ANE]);
    expect((await myNotifications(ANE)).filter((n) => n.kind === "liked")).toHaveLength(0);
    await as(ANE, `delete from public.reactions where activity_id = $1 and user_id = $2`, [activity, ANE]);
  });

  it("un comentario avisa al dueño con el comentario enlazado", async () => {
    const activity = await aneActivity();
    const [comment] = await as<{ id: string }>(
      JON,
      `insert into public.comments (activity_id, user_id, body) values ($1, $2, 'Qué buena pinta') returning id`,
      [activity, JON],
    );
    const comments = (await myNotifications(ANE)).filter((n) => n.kind === "commented");
    expect(comments).toEqual([{ kind: "commented", actor_id: JON, activity_id: activity, comment_id: comment.id }]);
  });

  it("cada uno marca como leídos solo los suyos", async () => {
    const marked = await as(ANE, `update public.notifications set read_at = now() where read_at is null returning id`);
    expect(marked.length).toBeGreaterThan(0);
    expect(await as(JON, `update public.notifications set read_at = now() where user_id = $1 returning id`, [ANE])).toHaveLength(0);
  });

  it("nadie puede crear, cambiar ni borrar avisos a mano", async () => {
    await expect(
      as(JON, `insert into public.notifications (user_id, actor_id, kind) values ($1, $2, 'joined')`, [JON, ANE]),
    ).rejects.toThrow(/permission denied/);
    await expect(as(ANE, `update public.notifications set kind = 'joined'`)).rejects.toThrow(/permission denied/);
    await expect(as(ANE, `delete from public.notifications`)).rejects.toThrow(/permission denied/);
  });

  it("nadie puede llamar a las funciones que escriben los avisos", async () => {
    for (const fn of ["public.notify_joined()", "public.notify_reaction()", "public.notify_comment()"]) {
      for (const role of ["anon", "authenticated"]) {
        const [row] = (
          await db.query<{ ok: boolean }>(`select has_function_privilege($1, $2, 'execute') as ok`, [role, fn])
        ).rows;
        expect(row.ok).toBe(false);
      }
    }
  });
});

describe("perfil", () => {
  const PHOTO = "data:image/png;base64,iVBORw0KGgo=";
  const avatarOf = async (id: string) => {
    const [row] = await as<{ avatar_url: string | null }>(JON, `select avatar_url from public.profiles where id = $1`, [id]);
    return row.avatar_url;
  };

  it("cada uno escribe su descripción, de hasta 160 caracteres", async () => {
    await as(ANE, `update public.profiles set bio = 'Novela negra y poesía' where id = $1`, [ANE]);
    const [ane] = await as<{ bio: string }>(JON, `select bio from public.profiles where id = $1`, [ANE]);
    expect(ane.bio).toBe("Novela negra y poesía");
    await expect(as(ANE, `update public.profiles set bio = repeat('a', 161) where id = $1`, [ANE])).rejects.toThrow(/check constraint/);
    expect(await as(JON, `update public.profiles set bio = 'Hackeado' where id = $1 returning id`, [ANE])).toHaveLength(0);
  });

  it("los ajustes de siempre se siguen pudiendo cambiar", async () => {
    expect(await as(ANE, `update public.profiles set locale = 'eu', show_want_in_feed = true where id = $1 returning id`, [ANE])).toHaveLength(1);
    await as(ANE, `update public.profiles set locale = 'es' where id = $1`, [ANE]);
  });

  it("nadie escribe la dirección de su foto a mano", async () => {
    await expect(
      as(ANE, `update public.profiles set avatar_url = 'https://example.com/espia.png' where id = $1`, [ANE]),
    ).rejects.toThrow(/permission denied/);
  });

  it("al subir una foto, su dirección queda en el perfil y los miembros la ven", async () => {
    await as(ANE, `insert into public.profile_photos (user_id, image) values ($1, $2)`, [ANE, PHOTO]);
    expect(await avatarOf(ANE)).toMatch(new RegExp(`^/foto/${ANE}\\?v=\\d+$`));
    expect(await as(JON, `select image from public.profile_photos where user_id = $1`, [ANE])).toEqual([{ image: PHOTO }]);
    expect(await asAnon(`select image from public.profile_photos`).catch(() => [])).toHaveLength(0);
  });

  it("cambiar la foto cambia la dirección, para que no se vea la vieja", async () => {
    const before = await avatarOf(ANE);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await as(ANE, `update public.profile_photos set image = $2 where user_id = $1`, [ANE, "data:image/jpeg;base64,/9j/4AAQ"]);
    expect(await avatarOf(ANE)).not.toBe(before);
  });

  it("nadie sube, cambia ni quita la foto de otra persona", async () => {
    await expect(
      as(JON, `insert into public.profile_photos (user_id, image) values ($1, $2)`, [ANE, PHOTO]),
    ).rejects.toThrow(/row-level security|duplicate key/);
    expect(await as(JON, `update public.profile_photos set image = $2 where user_id = $1 returning user_id`, [ANE, PHOTO])).toHaveLength(0);
    expect(await as(JON, `delete from public.profile_photos where user_id = $1 returning user_id`, [ANE])).toHaveLength(0);
  });

  it("quien no es miembro no puede subir foto", async () => {
    await expect(
      as(OUTSIDER, `insert into public.profile_photos (user_id, image) values ($1, $2)`, [OUTSIDER, PHOTO]),
    ).rejects.toThrow(/row-level security|foreign key/);
  });

  it("solo se guardan imágenes pequeñas en base64", async () => {
    for (const image of ["https://example.com/yo.png", "data:image/svg+xml;base64,PHN2Zz4=", `data:image/jpeg;base64,${"A".repeat(120_000)}`]) {
      await expect(
        as(JON, `insert into public.profile_photos (user_id, image) values ($1, $2)`, [JON, image]),
      ).rejects.toThrow(/check constraint/);
    }
  });

  it("al quitar la foto vuelve la inicial", async () => {
    await as(ANE, `delete from public.profile_photos where user_id = $1`, [ANE]);
    expect(await avatarOf(ANE)).toBeNull();
  });

  it("nadie puede llamar a la función que escribe la dirección de la foto", async () => {
    for (const role of ["anon", "authenticated"]) {
      const [row] = (
        await db.query<{ ok: boolean }>(`select has_function_privilege($1, 'public.sync_avatar_url()', 'execute') as ok`, [role])
      ).rows;
      expect(row.ok).toBe(false);
    }
  });
});

describe("progreso", () => {
  let userBookId: string;
  const activities = async () =>
    (await as<{ n: number }>(ANE, `select count(*)::int as n from public.activities where user_id = $1`, [ANE]))[0].n;

  beforeAll(async () => {
    const [book] = await as<{ id: string }>(
      ANE,
      `insert into public.books (title, authors, page_count, source, created_by)
       values ('Soinujolearen semea', '{Bernardo Atxaga}', 400, 'manual', $1) returning id`,
      [ANE],
    );
    const [row] = await as<{ id: string }>(
      ANE,
      `insert into public.user_books (user_id, book_id, status) values ($1, $2, 'reading') returning id`,
      [ANE, book.id],
    );
    userBookId = row.id;
  });

  it("cada uno apunta la página por la que va y los miembros la ven", async () => {
    await as(ANE, `update public.user_books set current_page = 120 where id = $1`, [userBookId]);
    const [row] = await as<{ current_page: number }>(JON, `select current_page from public.user_books where id = $1`, [userBookId]);
    expect(row.current_page).toBe(120);
  });

  it("nadie cambia la página de otro", async () => {
    expect(await as(JON, `update public.user_books set current_page = 5 where id = $1 returning id`, [userBookId])).toHaveLength(0);
    const [row] = await as<{ current_page: number }>(ANE, `select current_page from public.user_books where id = $1`, [userBookId]);
    expect(row.current_page).toBe(120);
  });

  it("la página no puede ser negativa", async () => {
    await expect(as(ANE, `update public.user_books set current_page = -1 where id = $1`, [userBookId])).rejects.toThrow(/check/);
  });

  it("cambiar de página no publica nada en el feed", async () => {
    const before = await activities();
    await as(ANE, `update public.user_books set current_page = 121 where id = $1`, [userBookId]);
    expect(await activities()).toBe(before);
  });
});
