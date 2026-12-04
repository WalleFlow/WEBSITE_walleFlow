# 05 · SEO y módulo de pauta

## SEO técnico

- **Metadatos** con la API de metadata de Next por página e idioma, alimentados por `seo_pages` (fallback a `docs/03`). `metadataBase` = `NEXT_PUBLIC_SITE_URL`.
- **Canónicas** absolutas; **hreflang** `en`, `es` y `x-default` (→ EN) en todas las páginas indexables, también en el sitemap.
- **`sitemap.ts`** dinámico: páginas estáticas de ambos idiomas, artículos publicados, legales vigentes; excluye `noindex`, `/lp/*`, gracias y admin. `lastModified` real desde la BD.
- **`robots.ts`**: permite todo excepto `/admin`, `/api`, `/lp/`, páginas de gracias; incluye la URL del sitemap. En despliegues de preview (`VERCEL_ENV !== 'production'`): `Disallow: /` y `X-Robots-Tag: noindex`.
- **Datos estructurados (JSON-LD)**: `Organization` (nombre Walle, `legalName`, logo, URL, `sameAs` de redes configuradas, `contactPoint`, dirección solo si está habilitada), `WebSite` (con `inLanguage`), `BreadcrumbList` en páginas internas, `FAQPage` donde se muestran FAQs, `Article` en Recursos, `Service` en cada vertical. Validar con la prueba de resultados enriquecidos.
- **Imágenes OG** dinámicas con `next/og` (`opengraph-image.tsx`): fondo verde, logotipo, titular de la página en Lato 900, 1200×630, por idioma. El admin puede reemplazarlas por una imagen subida.
- **Semántica**: un H1 por página, encabezados en orden, enlaces internos descriptivos entre Home ↔ verticales ↔ Cómo funciona ↔ Seguridad, migas de pan visibles en verticales y artículos.
- **Rendimiento** = SEO: estático por defecto, `next/font`, imágenes optimizadas, JS mínimo en el cliente, sin bloqueo por scripts de terceros (se cargan después del consentimiento y con `afterInteractive`/`lazyOnload`).
- **Redirecciones** gestionadas desde el admin (tabla `redirects`), aplicadas en `proxy.ts` con caché.
- **`llms.txt`**: resumen en texto plano de qué es Walle y enlaces a las páginas principales (EN).
- **Verificaciones**: metaetiquetas de Google Search Console, Bing y Meta (verificación de dominio) desde `site_settings`; además se documenta la alternativa por registro DNS en `docs/07`.
- **Búsquedas objetivo** (para titulares, H2 y artículos, sin forzar palabras clave): *accept card payments get paid in USDC*, *stablecoin settlement for businesses*, *USDC payments for small business*, *non-custodial payment platform*, *payment links for contractors*, *online payments for restaurants*, *pagos con tarjeta en USDC*, *recibir pagos en USDC negocio*.

## Consentimiento (requisito previo de toda medición)

- Banner propio (`docs/02` y textos en `docs/03`) con tres categorías: necesarias, analítica, marketing. Botones de igual peso para aceptar y rechazar. Preferencias reabribles desde el footer ("Cookie settings").
- **Modo por defecto: opt-in global** (nada de analítica ni marketing se carga hasta que el usuario acepta). Opción en el admin: **"Modo EE. UU." (opt-out)** para visitantes de EE. UU. (país por la cabecera `x-vercel-ip-country`), con enlace "Your privacy choices" en el footer; resto del mundo sigue en opt-in.
- Respetar la señal **Global Privacy Control** (`navigator.globalPrivacyControl`): equivale a rechazar marketing.
- **Google Consent Mode v2**: `gtag('consent','default', {ad_storage, analytics_storage, ad_user_data, ad_personalization: 'denied', wait_for_update: 500})` antes de GTM; `update` al elegir.
- Meta `fbq('consent','revoke'|'grant')`, TikTok `holdConsent`/`grantConsent`, LinkedIn y Clarity cargan solo con consentimiento de marketing/analítica (Clarity con su API de consentimiento).
- Elección guardada en cookie de primera parte `walle_consent` (180 días) con versión de la política; si la versión cambia, se vuelve a preguntar.
- Vercel Web Analytics y Speed Insights (sin cookies) se cargan siempre.

## Integraciones de medición (activables desde el admin)

GTM (contenedor como hub opcional), GA4, Google Ads (conversión + conversiones mejoradas), Meta Pixel + **Conversions API**, TikTok Pixel (+ Events API opcional), LinkedIn Insight Tag (+ conversión), Microsoft Clarity. Cada integración: ID en `site_settings`, interruptor, categoría de consentimiento, dominios que añade a la CSP (la CSP se construye a partir de las integraciones activas).

Regla: si GTM está activo, los eventos se publican en `dataLayer` y las etiquetas se configuran en GTM; los pixels directos solo se inyectan en código si GTM está apagado. Así se evita duplicar eventos.

## Capa de eventos

Un único `track(event, params)` (cliente) que reparte a los destinos activos y respeta el consentimiento, y un endpoint `/api/track` (servidor) para los eventos de conversión. Todos los eventos de conversión llevan `event_id` (UUID) para deduplicar navegador ↔ servidor.

| Interacción | Evento interno | GA4 | Meta | TikTok | Google Ads / LinkedIn |
|---|---|---|---|---|---|
| Vista de página | `page_view` | `page_view` | `PageView` | `Pageview` | Insight tag |
| Vista de vertical | `view_solution` | `view_item` (`item_category` = vertical) | `ViewContent` | `ViewContent` | — |
| Clic en CTA principal | `cta_click` (`cta_id`, `location`) | `select_content` | — | `ClickButton` | — |
| Primer campo del formulario | `form_start` | `form_start` | — | — | — |
| Lead enviado con éxito | `generate_lead` (`business_type`, `monthly_volume`, `locale`) | `generate_lead` | `Lead` (+ CAPI) | `SubmitForm` (+ Events API) | Conversión de Ads y de LinkedIn |
| Clic en WhatsApp, correo o teléfono | `contact_click` (`channel`) | `contact` | `Contact` | `Contact` | Conversión secundaria opcional |
| Clic en "Agendar llamada" | `schedule_click` | `schedule` | `Schedule` | — | — |

Servidor (Meta CAPI, y TikTok Events API si está activo) para `Lead`: `event_id`, `event_source_url`, `client_ip_address`, `client_user_agent`, `fbc`, `fbp` y, **solo con consentimiento de marketing**, email y teléfono normalizados y con SHA-256. Las conversiones mejoradas de Google usan los mismos datos hasheados vía `gtag('set','user_data')` con consentimiento. Los fallos de envío server-side se registran sin afectar al usuario.

## Atribución

- En la primera visita y en cada visita con parámetros: guardar `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `gclid`, `gbraid`, `wbraid`, `fbclid` (y construir `_fbc`), `ttclid`, `li_fat_id`, `referrer` y página de entrada en una cookie de primera parte `walle_attr` (90 días, *first touch* + *last touch*).
- El formulario adjunta la atribución al lead; el admin la muestra y permite filtrar por ella.

## Landings de campaña (`/lp/[slug]`)

Pensadas para pauta: una sola meta (enviar el formulario).

- Layout mínimo: logotipo, CTA que hace scroll al formulario, footer legal corto (razón social, Términos, Privacidad, Cookies). Sin menú.
- Estructura: hero con **mensaje coincidente con el anuncio** (variante de titular elegida por `?v=` entre las definidas en el admin; nunca texto libre desde la URL) → formulario visible sin scroll en escritorio y CTA fijo inferior en móvil → 3 beneficios → los 3 pasos → franja de confianza (no custodia, socios licenciados, empresa en Miami) → 3 FAQs → formulario repetido.
- Formulario corto (nombre, correo, empresa, tipo de negocio, volumen; resto opcional).
- `noindex` por defecto, LCP < 1,8 s en 4G, peso de JS mínimo, sin Lenis.
- Tras el envío: redirección a `/thank-you` (o `/es/gracias`) con el evento de conversión disparado una sola vez (protección contra recargas).
- Las páginas de vertical también sirven como destino de anuncios por intención de búsqueda.

## Listo para pauta (checklist)

- [ ] Meta: dominio verificado, pixel + CAPI con deduplicación comprobada en el Administrador de eventos (modo prueba).
- [ ] Google: GA4 recibiendo `generate_lead` marcado como evento clave; conversión de Ads importada o con etiqueta propia; consent mode verificado con Tag Assistant.
- [ ] TikTok y LinkedIn: eventos de prueba recibidos (si se activan).
- [ ] UTM y clic IDs llegando a la tabla `leads`.
- [ ] Landing por vertical en EN y ES creadas desde el admin y probadas con URL de campaña.
