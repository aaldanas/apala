# apala

**Tu librería digital, para compartir con tus amigos.**

Apala («estantería» en euskera) es una alternativa sencilla a Goodreads pensada para un grupo pequeño de amigos. Tú colocas tus libros en tu apala y ves lo que leen y opinan tus amigos. Funciona en castellano y en euskera.

> Proyecto personal y de portfolio. Estado actual: **primera versión completa**, en pruebas con amigos.

## Qué hace (v1)

- **Tu apala:** cuatro baldas (Leyendo, Quiero leer, Leído y Dejados) con los libros de lomo. Al tocar un lomo, el libro gira y enseña la portada. Los libros se reordenan arrastrándolos.
- **Valoraciones y reseñas:** de 0,5 a 5 estrellas, en medias estrellas, sobre una página de cuaderno. Las reseñas se pueden marcar como spoiler.
- **Páginas de tu edición:** al empezar un libro confirmas o corriges su número de páginas. Al dejarlo, apuntas la página o el porcentaje donde lo dejaste.
- **Amigos:** se sigue a alguien sin solicitud. El feed muestra lo que empiezan, terminan, reseñan o dejan.
- **Solo con invitación:** cada miembro crea un enlace de grupo, que se manda una vez al grupo de amigos. Vale para varias personas durante 30 días y se puede anular.
- **Libros fuera del catálogo:** si un libro no aparece en Open Library, se añade a mano.
- **Ajustes:** el idioma se guarda en tu perfil y decides si «Quiero leer» sale en el feed.
- **Instalable:** se añade a la pantalla de inicio del móvil como una app (PWA).
- **Bilingüe:** castellano y euskera desde el primer día.

## Stack

| Capa | Elección |
| --- | --- |
| App | Next.js 16 (App Router), React 19, TypeScript |
| Estilos | Tailwind CSS 4; fuentes autoalojadas (Fraunces, Inter, Lora) |
| Idiomas | next-intl, sin idioma en la URL (cookie + perfil) |
| Datos y auth | Supabase: Postgres con seguridad por fila (RLS), Auth |
| Pruebas | Vitest + Testing Library; políticas RLS probadas con PGlite |
| CI / hosting | GitHub Actions; Vercel |

## Puesta en marcha

Requisitos: Node 22 o superior.

```bash
npm install
cp .env.example .env.local   # rellena los datos de tu proyecto de Supabase
npm run dev
```

Sin `.env.local` la app arranca igualmente, pero sin sesión ni datos.

### Base de datos

El esquema está en [`supabase/migrations`](supabase/migrations). Hay dos formas de aplicarlo:

- **Con la CLI de Supabase:** `npx supabase link --project-ref <tu-proyecto>` y después `npx supabase db push`.
- **A mano:** pega el contenido del archivo de migración en el SQL Editor del panel de Supabase.

### Login

En el panel de Supabase, en la configuración de URLs de Authentication:

- **Site URL:** la dirección de la app (por ejemplo, la de Vercel).
- **Redirect URLs:** `https://<tu-dominio>/auth/callback` y, para desarrollo, `http://localhost:3000/auth/callback`.

El enlace mágico por email funciona sin más configuración. Para entrar con Google hay que activar el proveedor Google en Authentication y crear sus credenciales en Google Cloud.

### Primer miembro

Apala solo admite miembros con invitación, así que el primer miembro se crea a mano. Entra en la app con tu email (llegarás a una pantalla que pide invitación) y, en el SQL Editor, ejecuta:

```sql
insert into public.profiles (id, display_name)
select id, 'Tu nombre' from auth.users where email = 'tu@email.com';
```

Recarga la app: ya eres miembro y puedes crear invitaciones para el resto.

### Cómo funciona una invitación

1. Un miembro crea un enlace de grupo (`/invitacion/<código>`). Vale para varias personas durante 30 días, admite un máximo opcional de usos y se puede anular.
2. El invitado lo abre, ve quién le invita y lo acepta.
3. Entra con su email o con Google.
4. Elige su nombre. En ese momento se canjea la invitación, se crea su perfil y él y quien le invitó pasan a seguirse.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run lint` | ESLint |
| `npm run typecheck` | Genera los tipos de rutas y pasa TypeScript |
| `npm test` | Todas las pruebas: componentes, lógica y políticas de la base de datos |
| `npm run build` | Build de producción |

## Seguridad de los datos

Las reglas de acceso viven en la base de datos, no en el cliente:

- Solo los miembros (usuarios con perfil) ven datos.
- Dentro, todas las apalas y perfiles son visibles, pero cada uno modifica solo lo suyo.
- La actividad del feed la genera un trigger, así que nadie puede inventarse actividad ajena.
- «Quiero leer» solo aparece en el feed si su dueño lo permite.

[`supabase/tests/rls.test.ts`](supabase/tests/rls.test.ts) ejecuta la migración real en [PGlite](https://pglite.dev) (Postgres en WebAssembly) y comprueba estas reglas en cada push, sin Docker.

## Estructura

```
messages/            Textos de la interfaz (es.json, eu.json)
src/app/             Rutas de Next.js
src/components/      Componentes de interfaz
src/i18n/            Configuración de idiomas
src/lib/books/       Lógica de baldas y valoraciones
src/lib/supabase/    Clientes de Supabase
src/proxy.ts         Refresco de la sesión de Supabase
supabase/            Migraciones SQL y pruebas de las políticas
```
