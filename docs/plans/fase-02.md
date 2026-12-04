# Plan · Fase 2 — Supabase: datos, seed y heartbeat

Complementa `docs/04`, `docs/01` y `docs/06`. Proyecto de Supabase: **`WEBSITE_walleFlow`, ref `ymnywmsyeujxyyvfvlla`** (único autorizado). Las migraciones se aplican con el conector de Supabase (`apply_migration`) y se guardan idénticas en `supabase/migrations/`.

## Decisiones

1. **Esquema**: el de `docs/04`, tal cual, con sus convenciones. Añadidos:
   - `private_settings` (fila única, `data jsonb`): destinatarios de leads y cualquier ajuste que no deba ser público. `site_settings` queda legible por `anon`, así que no puede contener esos correos. RLS: sin acceso `anon`; staff SELECT; admin UPDATE; el servidor lo lee con la clave secreta.
   - `leads.status` con `check` en (`new`,`contacted`,`qualified`,`won`,`lost`,`spam`), por defecto `new`.
   - `legal_documents`: índice único parcial `(doc_key, locale) where is_current`.
2. **Funciones** en `public`, `security definer`, `stable`, `set search_path = ''`: `is_staff()` e `is_admin()` (leen `profiles`, exigen `is_active` y `(select auth.jwt() ->> 'aal') = 'aal2'`). `revoke execute … from public, anon`; `grant execute … to authenticated`. `publish_content_section(page, section, locale)` verifica `is_staff()` y copia `draft` → `published` en una transacción.
3. **RLS en todas las tablas**, políticas separadas por rol (`to anon, authenticated` para lectura pública; `to authenticated` con `is_staff()`/`is_admin()` para el resto), según la tabla de `docs/04`. Las políticas envuelven las funciones en `(select …)` para que el planificador las evalúe una vez. Índices en todas las claves foráneas y en los filtros habituales (lo exigen los advisors).
4. **Triggers**: `set_updated_at` en todas las tablas con `updated_at`. Auditoría (`audit_row`, `security definer`) en `site_settings`, `private_settings`, `content_sections`, `faqs`, `posts`, `landing_pages`, `legal_documents`, `seo_pages`, `redirects`, `media`, `profiles`, `leads` y `lead_notes`. `diff` guarda solo las columnas cambiadas. En `leads` no se audita el INSERT (lo hace el servidor) y el `diff` nunca incluye datos personales: solo `status` y `assigned_to`; el DELETE registra solo el `id`.
5. **Storage**: bucket `media` público de lectura, 5 MB, tipos `image/png|jpeg|webp|avif`; escritura solo staff.
6. **Contenido** (`src/content/`):
   - `schema/`: un esquema zod por sección (`home.hero`, `home.wait`, …) y los de `site_settings`, FAQ, SEO. Son la única fuente de tipos; los reutiliza el admin en la fase 6.
   - `defaults/{en,es}/{page}.json`: todo `docs/03`, literal, con una clave por sección; `defaults/faqs.json` (11 FAQs, `showOnHome` 1, 2, 3, 4, 6, y `pages` por vertical: rentals 1/4/6, home-services 3/4/7, restaurants 1/4/10), `defaults/seo.json`, `defaults/settings.ts`. Los legales y artículos ya están en `defaults/legal/` y `defaults/posts/` (los escribe otro agente).
   - Se migran al nuevo formato los `en.json`/`es.json` provisionales de la fase 1 y se actualiza `PageHero` para leer de los fetchers.
7. **Fetchers** (`src/lib/content/`): `getSection`, `getFaqs`, `getSeo`, `getSettings`, `getLegalDocument`, `getPosts`. Leen con la clave publicable (cliente sin cookies, apto para render estático), cachean con etiquetas (`content:{page}:{locale}`, `faqs:{locale}`, `seo`, `settings`, `legal:{doc}:{locale}`, `posts:{locale}`) usando la API de caché de Next 16.5, validan con zod y, ante error, fila ausente o dato inválido, devuelven el default y registran el error en el servidor (sin datos personales). Si faltan las variables de Supabase, ni siquiera intentan la petición. **El sitio nunca falla por la BD.**
8. **Clientes** (`src/lib/supabase/`): `server.ts` (cookies, `@supabase/ssr`), `client.ts`, `public.ts` (publicable, sin cookies), `admin.ts` (`import "server-only"`, clave secreta). `database.types.ts` generado con el conector (`generate_typescript_types`); `npm run db:types` documenta cómo regenerarlo.
9. **Seed** idempotente: `npm run db:seed` → `scripts/seed.ts`, ejecutado con `node --env-file=.env.local` (nunca imprime variables). Hace upsert de contenido publicado EN/ES, FAQs, SEO, los cinco legales como versión 1.0 vigente, `site_settings`, `private_settings` (destinatarios vacíos) y los dos artículos como **borrador**. No pisa filas que ya editó el equipo (`on conflict do nothing` salvo con `--force`).
10. **Heartbeat**: `GET /api/cron/heartbeat` (runtime Node), `Authorization: Bearer ${CRON_SECRET}` comparado en tiempo constante, inserta en `heartbeat`, purga > 30 días (`heartbeat`, `rate_limit_hits`, leads `spam`), responde `{ ok, at }`; 401 sin secreto, 405 en otros métodos, 503 si falta configuración. `vercel.json` con cron diario `0 13 * * *` y región `iad1`.
11. **Secretos locales**: `scripts/ensure-local-secrets.mjs` rellena `CRON_SECRET` e `IP_HASH_SALT` en `.env.local` con valores aleatorios **solo si están vacíos**, sin imprimirlos.

## Aceptación
- Advisors de seguridad y rendimiento de Supabase sin alertas (o cada alerta restante justificada en `DECISIONS.md`).
- Pruebas contra la BD real con la clave publicable: `anon` no lee `leads`, `lead_notes`, `profiles`, `audit_log`, `private_settings`, `rate_limit_hits`, `heartbeat` ni borradores, y no puede escribir en ninguna tabla.
- El sitio compila y renderiza con defaults sin variables de Supabase.
- Heartbeat probado en local: 200 con el secreto y fila nueva en `heartbeat`; 401 sin él.
- `npm run check` y `npm run build` en verde.
