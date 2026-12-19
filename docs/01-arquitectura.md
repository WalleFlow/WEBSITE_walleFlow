# 01 · Arquitectura

## Decisión: sitio multipágina (no landing única)

Se eligió multipágina porque: (a) los revisores de KYB esperan páginas separadas de servicios, seguridad, empresa, contacto y legales; (b) cada vertical necesita su propia URL para SEO y como destino de pauta con mensaje coincidente; (c) el panel admin gestiona contenido por página. La Home funciona como landing completa (se entiende el negocio sin salir de ella) y el resto profundiza.

## Mapa del sitio

| Clave | EN (sin prefijo) | ES (`/es`) | Indexable |
|---|---|---|---|
| home | `/` | `/es` | Sí |
| how | `/how-it-works` | `/es/como-funciona` | Sí |
| solutions | `/solutions` | `/es/soluciones` | Sí |
| solution.rentals | `/solutions/rentals` | `/es/soluciones/alquileres` | Sí |
| solution.home-services | `/solutions/construction-home-services` | `/es/soluciones/construccion-y-servicios` | Sí |
| solution.restaurants | `/solutions/restaurants-bars` | `/es/soluciones/restaurantes-y-bares` | Sí |
| security | `/security` | `/es/seguridad` | Sí |
| about | `/about` | `/es/nosotros` | Sí |
| contact | `/contact` | `/es/contacto` | Sí |
| insights | `/insights`, `/insights/[slug]` | `/es/recursos`, `/es/recursos/[slug]` | Sí (oculto del menú y del sitemap mientras no haya artículos publicados en ese idioma) |
| legal | `/legal/terms`, `/legal/privacy`, `/legal/cookies`, `/legal/acceptable-use`, `/legal/refunds`, `/legal/disclosures` | `/es/legal/terminos`, `/es/legal/privacidad`, `/es/legal/cookies`, `/es/legal/uso-aceptable`, `/es/legal/reembolsos`, `/es/legal/divulgaciones` | Sí |
| thank-you | `/thank-you` | `/es/gracias` | No |
| campaign | `/lp/[slug]` | `/es/lp/[slug]` | No por defecto |
| admin | `/admin/**` (sin idioma; interfaz en español) | — | No |

Especiales: `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/llms.txt`, `/.well-known/security.txt`, `/opengraph-image` por ruta, `icon` y `apple-icon` generados desde `brand/logo/walle-logo-icono-redondeado.png`.

Navegación principal: How it works · Solutions · Security · About · (Insights si hay artículos) · selector EN/ES · CTA "Request access" (→ `/contact`). "Contact" vive en el footer, en el menú móvil y en el CTA.

## Estructura de carpetas

```
src/
  app/
    [locale]/
      (site)/            layout con nav flotante + footer
        page.tsx         home
        how-it-works/  solutions/  solutions/[slug]/  security/  about/  contact/
        insights/  insights/[slug]/  legal/[doc]/  thank-you/
      (campaign)/lp/[slug]/   layout mínimo (logo + CTA, footer legal corto)
      not-found.tsx
    admin/
      login/  mfa/  (protected)/...      ver docs/04
    api/
      cron/heartbeat/route.ts
      track/route.ts                     eventos server-side (Meta CAPI, etc.)
    sitemap.ts  robots.ts  manifest.ts  llms.txt/route.ts  .well-known/security.txt/route.ts
  components/
    site/       Nav, LangSwitch, Footer, Hero, LedgerLine, CheckoutSheet, WalletCard, ...
    motion/     primitivas de animación reutilizables (Reveal, ScrollProgress, Spring presets)
    forms/      ContactForm, campos, Turnstile
    consent/    ConsentBanner, ConsentProvider
    admin/      componentes del panel
    ui/         shadcn (solo admin)
  lib/
    supabase/   server.ts, client.ts, admin.ts (server-only), database.types.ts
    content/    fetchers con caché por tags + fallback a defaults
    i18n/       routing.ts, request.ts, navigation.ts
    tracking/   event bus, adaptadores (gtag, fbq, ttq, lintrk, clarity), capi.ts
    seo/        metadata helpers, json-ld
    security/   headers/CSP, rate limit, turnstile, sanitize
    email/      plantillas Resend (EN/ES)
    validation/ esquemas zod compartidos
  content/defaults/   JSON con el contenido de docs/03 (seed y respaldo)
  messages/           en.json, es.json (textos de interfaz)
  styles/             globals.css con @theme
supabase/
  migrations/  seed.sql
tests/
  unit/  e2e/
```

## Internacionalización (next-intl)

- `locales: ['en', 'es']`, `defaultLocale: 'en'`, `localePrefix: 'as-needed'`, `pathnames` localizados según la tabla.
- Detección de idioma solo en la primera visita a `/` (Accept-Language); después manda la cookie `NEXT_LOCALE` que fija el selector. Los bots y las URL explícitas (`/es/...`) nunca se redirigen.
- El selector EN/ES conserva la página equivalente. En artículos y landings usa `translation_key` para encontrar la versión del otro idioma; si no existe, lleva al índice correspondiente.
- `<html lang>` correcto, `hreflang` (`en`, `es`, `x-default` → EN) en cada página indexable.
- Textos de interfaz (nav, botones, formularios, errores, banner de cookies) en `messages/*.json`. Contenido editable (titulares, párrafos, FAQs, artículos, legales) en Supabase.

## Datos y renderizado

- Las páginas públicas son estáticas o con revalidación por tags; las mutaciones del admin invalidan los tags afectados (usa la API de caché de la versión instalada de Next: `cacheTag`/`revalidateTag`/`updateTag` o equivalente).
- Los fetchers de contenido (`lib/content`) leen con la clave publicable y RLS (solo filas publicadas). Si Supabase falla o está pausado, devuelven `content/defaults` y registran el error: **el sitio público nunca muestra un error por la BD**.
- El formulario de contacto escribe en `leads` desde una Server Action con la clave secreta, solo después de validar Turnstile, honeypot, zod y límite de tasa.
- Imágenes con `next/image` (AVIF/WebP), subidas al bucket `media` de Supabase Storage y servidas desde allí (configurar `images.remotePatterns`).

## Variables de entorno (`.env.example`)

| Variable | Dónde | Uso |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | público | URL canónica (primero `*.vercel.app`, luego el dominio) |
| `NEXT_PUBLIC_SUPABASE_URL` | público | URL del proyecto |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | público | Clave publicable (`sb_publishable_…`; o `anon` si el proyecto aún la usa) |
| `SUPABASE_SECRET_KEY` | servidor | Clave secreta (`sb_secret_…`; o `service_role`). Solo `server-only` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | público / servidor | Anti-spam |
| `RESEND_API_KEY` | servidor | Envío de correos |
| `EMAIL_FROM` | servidor | p. ej. `Walle <hello@send.walleflow.com>` |
| `CRON_SECRET` | servidor | Protege `/api/cron/*` (Vercel lo envía como Bearer) |
| `IP_HASH_SALT` | servidor | Sal para guardar IPs como hash (nunca en claro) |
| `META_CAPI_ACCESS_TOKEN` | servidor | Conversions API de Meta (opcional hasta que haya pixel) |
| `TIKTOK_EVENTS_ACCESS_TOKEN` | servidor | Events API de TikTok (opcional) |

Los IDs públicos de pixels y verificaciones (GTM, GA4, Google Ads, Meta Pixel, TikTok, LinkedIn, Clarity, Search Console, Bing, verificación de dominio de Meta) se guardan en `site_settings` y se editan desde el admin; no van en variables de entorno.

## Integraciones

| Servicio | Para qué | Plan inicial |
|---|---|---|
| Vercel | Hosting, Cron, Analytics, Speed Insights, Firewall | **Pro** (el plan Hobby es solo para uso personal no comercial) |
| Supabase | BD, Auth, Storage | Free al inicio (con heartbeat); Pro cuando haya leads reales que proteger con backups |
| Resend | Notificación de leads y respuesta automática | Free |
| Cloudflare Turnstile | Anti-spam en formularios y login | Free |
| Google Tag Manager / GA4 / Google Ads, Meta, TikTok, LinkedIn, Microsoft Clarity | Medición y pauta | Se activan desde el admin cuando existan las cuentas |
