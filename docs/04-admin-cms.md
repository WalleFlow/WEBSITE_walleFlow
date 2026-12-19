# 04 · Panel administrativo y base de datos

Ruta `/admin` (sin prefijo de idioma, interfaz en español, `noindex`, excluida de `robots.txt` y del sitemap). Usuarios iniciales: los tres socios de Walle con correos `@walleflow.com` [CONFIRMAR correos].

## Autenticación y acceso

- **Supabase Auth**, correo + contraseña. **Registro público desactivado**; los usuarios entran solo por invitación desde el admin (rol `admin`).
- **MFA TOTP obligatoria** para todo el panel: tras el login, si el usuario no tiene factor → pantalla de enrolamiento; si lo tiene → desafío. Las rutas protegidas y todas las mutaciones exigen `aal2`.
- Turnstile en login y recuperación de contraseña (Supabase Auth admite CAPTCHA con Turnstile de forma nativa).
- Contraseña mínima de 12 caracteres; activar la protección contra contraseñas filtradas si el plan de Supabase lo permite.
- Sesión por cookies `httpOnly` con `@supabase/ssr`; cierre de sesión en todos los dispositivos disponible.
- Roles en `profiles.role`: `admin` (todo, incluidos usuarios, tracking y legales) y `editor` (contenido, FAQs, artículos, landings, SEO, leads).
- Verificación en tres capas: `proxy.ts` (redirección), layout del área protegida (servidor) y **cada Server Action** (`requireStaff({ role, aal: 'aal2' })`). RLS es la cuarta capa.

## Módulos

| Módulo | Qué permite | Rol |
|---|---|---|
| **Inicio** | Leads de los últimos 7/30 días, por fuente (`utm_source`) y por vertical; últimos leads; estado del heartbeat; accesos rápidos. | editor |
| **Leads** | Tabla con filtros (fecha, estado, vertical, volumen, fuente, idioma), búsqueda, detalle con todos los campos y UTM, cambio de estado (`new → contacted → qualified → won / lost / spam`), notas con historial, exportar CSV, eliminar (solo admin, con confirmación). | editor |
| **Contenido del sitio** | Edición por página y sección, EN y ES lado a lado, con los campos de cada bloque (formularios generados desde esquemas zod, no JSON crudo). Guardar borrador → vista previa (Draft Mode) → publicar. | editor |
| **FAQs** | Crear, ordenar (arrastrar), publicar, marcar "mostrar en Home", asociar a páginas de vertical. | editor |
| **Recursos (blog)** | Artículos EN/ES vinculados por `translation_key`, editor Markdown con vista previa, portada, etiquetas, borrador/programado/publicado, SEO propio. | editor |
| **Landings de campaña** | Crear `/lp/[slug]` por idioma con titular, subtítulo, beneficios, vertical, variante de formulario, variantes de titular para A/B por parámetro, `noindex` por defecto, URL de prueba con UTM. | editor |
| **SEO** | Título, descripción, imagen OG, `noindex` y canónica por página e idioma; redirecciones 301/302. | editor |
| **Legales** | Edición Markdown de los 5 documentos por idioma, con número de versión y fecha de vigencia; cada publicación crea versión nueva (historial consultable). | admin |
| **Medición y pixels** | IDs de GTM, GA4, Google Ads (ID + etiqueta de conversión), Meta Pixel, TikTok, LinkedIn Insight, Clarity; activar/desactivar cada uno; modo de consentimiento; códigos de verificación (Search Console, Bing, Meta); "modo prueba" que muestra en consola los eventos. | admin |
| **Configuración** | Razón social (`legalName`), dirección y si se muestra, correos (general, privacidad, seguridad, destinatarios de leads), WhatsApp, enlace de agenda, redes sociales, interruptores (botón flotante de contacto, sección de equipo, enlace a Recursos), plazo de respuesta mostrado. | admin |
| **Medios** | Biblioteca de imágenes (Supabase Storage, bucket `media`), alt obligatorio en ambos idiomas, borrar si no está en uso. | editor |
| **Usuarios** | Invitar, cambiar rol, desactivar, ver estado de MFA. | admin |
| **Auditoría** | Registro de quién cambió qué y cuándo (todas las mutaciones). | admin |
| **Sistema** | Último heartbeat, estado de integraciones (Resend, Turnstile, Supabase), versión desplegada, botón "revalidar todo el sitio". | admin |

Cada guardado invalida las etiquetas de caché afectadas. Los formularios del admin validan con los mismos esquemas zod que el servidor.

## Esquema (migraciones en `supabase/migrations/`)

Convenciones: `id uuid default gen_random_uuid()`, `created_at/updated_at timestamptz default now()` con trigger, `locale text check (locale in ('en','es'))`, `updated_by uuid references auth.users`.

```text
profiles            id (= auth.users.id) · email · full_name · role ('admin'|'editor') · is_active
site_settings       id int = 1 (fila única) · data jsonb (validado por zod en la app) · updated_by
content_sections    page · section · locale · status ('draft'|'published') · data jsonb
                    unique (page, section, locale, status)
faqs                translation_key · locale · question · answer_md · sort · is_published
                    · show_on_home · pages text[]
posts               translation_key · locale · slug · title · excerpt · body_md · cover_path · cover_alt
                    · tags text[] · author_name · status ('draft'|'scheduled'|'published') · published_at
                    · seo_title · seo_description · og_image_path · unique (locale, slug)
landing_pages       translation_key · locale · slug · internal_name · vertical · content jsonb
                    · headline_variants jsonb · form_variant · is_published · noindex default true
                    · unique (locale, slug)
legal_documents     doc_key ('terms'|'privacy'|'cookies'|'acceptable-use'|'disclosures'|'refunds') · locale
                    · version · effective_date · body_md · is_current
seo_pages           route_key · locale · title · description · og_image_path · noindex · canonical
                    · unique (route_key, locale)
redirects           source · destination · permanent · is_active
media               path · alt_en · alt_es · width · height · mime · size_bytes
leads               name · email · phone · company · business_type · monthly_volume · message · locale
                    · source_path · landing_slug · utm_source · utm_medium · utm_campaign · utm_term
                    · utm_content · gclid · gbraid · wbraid · fbclid · fbc · fbp · ttclid · li_fat_id
                    · referrer · consent_privacy · consent_marketing · consent_state jsonb
                    · ip_hash · user_agent · status · assigned_to · event_id (dedupe de pixels)
lead_notes          lead_id → leads · author → profiles · body
audit_log           actor · action · entity · entity_id · diff jsonb · created_at
rate_limit_hits     key · created_at   (índice por key + created_at; limpieza diaria)
heartbeat           id bigserial · pinged_at · source
```

Publicar contenido = copiar la fila `draft` a la fila `published` en una transacción (función `publish_content_section(page, section, locale)` con `security definer` y verificación de rol).

## RLS (activado en **todas** las tablas)

Funciones auxiliares `public.is_staff()` y `public.is_admin()` (`security definer`, `stable`, `set search_path = ''`) que leen `profiles` y además exigen `(auth.jwt() ->> 'aal') = 'aal2'`.

| Tabla | `anon` (sitio público) | Staff (editor) | Admin |
|---|---|---|---|
| content_sections | SELECT solo `status = 'published'` | CRUD | CRUD |
| faqs, landing_pages | SELECT solo publicados | CRUD | CRUD |
| posts | SELECT `status='published' and published_at <= now()` | CRUD | CRUD |
| legal_documents | SELECT solo `is_current` | SELECT | CRUD |
| seo_pages, redirects, media | SELECT | CRUD | CRUD |
| site_settings | SELECT (no contiene secretos) | SELECT | UPDATE |
| leads, lead_notes | **Ninguno** (los inserta el servidor con la clave secreta tras validar) | SELECT, UPDATE | + DELETE |
| profiles | Ninguno | SELECT propio | CRUD |
| audit_log | Ninguno | Ninguno | SELECT (escritura solo por triggers) |
| rate_limit_hits, heartbeat | Ninguno | Ninguno | SELECT |

Storage: bucket `media` de lectura pública; escritura solo staff; tipos permitidos `image/png`, `image/jpeg`, `image/webp`, `image/avif`; máximo 5 MB; nombres de archivo generados (UUID), nunca el nombre original.

Al terminar las migraciones, ejecutar los **advisors de seguridad y rendimiento** de Supabase (MCP `get_advisors`) y corregir todo lo que reporten.

## Seed

`supabase/seed.sql` (o un script `npm run db:seed` idempotente) carga desde `src/content/defaults/` todo el contenido de `docs/03-contenido.md` como `published` en EN y ES, las FAQs, los SEO por página, los seis documentos legales (versión y fecha de `legal/index.json`, con anulación por documento) y `site_settings` con los valores por defecto. Dos artículos educativos de Recursos se crean como **borrador** (no publicados) para que el equipo los revise: "What is stablecoin settlement?" y "Non-custodial payments, explained", con sus versiones en español; sin cifras ni afirmaciones que requieran fuente.
