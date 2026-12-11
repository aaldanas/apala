@AGENTS.md

# Apala: guía para trabajar en este repositorio

Apala es una alternativa sencilla a Goodreads para un grupo pequeño de amigos. Es una web app (PWA) y su interfaz está en castellano y en euskera.

## Convenciones

- **Textos:** ningún texto de la interfaz va fijo en el código. Todos los textos están en `messages/es.json` y `messages/eu.json`, con las mismas claves en los dos. Los textos en euskera necesitan revisión de un hablante nativo; márcalo en el PR cuando añadas textos nuevos.
- **Vocabulario:** en castellano la interfaz dice «apala», no «estantería» («En tu apala», «Mi apala»). Los cuatro estados de un libro son Quiero leer, Leyendo, Leído y Dejados (en euskera: Irakurtzeko, Irakurtzen, Irakurrita y Utzitakoak). En código se llaman `want`, `reading`, `read` y `left`.
- **Valoraciones:** de 0,5 a 5, en pasos de 0,5, y se muestran con coma decimal (`formatRating`).
- **Estilo visual:** el tema de madera y papel está en `src/app/globals.css` (`@theme`). Usa esos colores (`bg-paper`, `text-ink`, `bg-wood`…) y las fuentes `font-display` (Fraunces), `font-sans` (Inter) y `font-serif` (Lora). No uses letra manuscrita.
- **Accesibilidad:** usa botones y enlaces reales y deja áreas táctiles de al menos 44 px. Los botones que solo tienen un icono o un código llevan `aria-label`.

## Datos y seguridad

- El esquema se cambia **solo** con una migración nueva en `supabase/migrations/`. No se editan las migraciones que ya existen.
- Toda tabla nueva lleva RLS y políticas. Las reglas son estas: solo los miembros (`public.is_member()`) ven datos y cada uno modifica solo lo suyo.
- Cada política nueva necesita una prueba en `supabase/tests/rls.test.ts`.

## Antes de dar algo por terminado

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Next.js 16 ha cambiado cosas respecto a versiones anteriores: el antiguo middleware se llama ahora `src/proxy.ts`, y las APIs de `cookies()` y `params` son asíncronas. Consulta `node_modules/next/dist/docs/` antes de usar una API que no conozcas.
