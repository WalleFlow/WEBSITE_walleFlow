# QA final · Walle (`walle-web`)

| Campo | Valor |
|---|---|
| Fecha | 2026-12-04 |
| Commit bajo prueba | `6b9ca3b` (`main`) |
| URL | https://walleflow.vercel.app |
| Revisor | Subagente independiente de QA (no escribió el código) |
| Herramientas | Node 26.13, Playwright (Chromium 159.0.8154.6), `@axe-core/playwright` (wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa), Lighthouse 13.7.0 (móvil, `benchmarkIndex` 1300), `curl`, Mozilla Observatory API v2 |
| Alcance | Las 28 URL de `/sitemap.xml` (14 EN + 14 ES), `/admin`, `/admin/login`, `/admin/recuperar`, 404 EN/ES, `/llms.txt`, `robots.txt`, `/.well-known/security.txt`, manifest, iconos, 28 imágenes OG y los endpoints `/api/*` |

Restricciones respetadas: no se envió el formulario de contacto en producción (solo validación del lado del cliente), no se crearon cuentas, no se tocaron datos de Supabase, no se usó la CLI local de Vercel y no se leyeron archivos `.env*`. Las evidencias (capturas, JSON de axe y de Lighthouse) están en `test-results/qa-final/` (ignorado por git).

Elementos ya conocidos y **confirmados** (no se reportan como hallazgos): `/api/cron/heartbeat` responde `503 {"error":"not_configured"}`; el envío de leads no puede completarse sin las claves pendientes; Vercel Analytics/Speed Insights no se montan (no hay ninguna petición a `/_vercel/*`); ningún píxel de terceros carga (cero peticiones a terceros en 62 cargas de página y en los 6 escenarios de consentimiento); no existe ningún enlace a Insights; el HTML de servidor del 404 es el shell de Next y se completa al hidratar (tras la hidratación muestra H1, navegación y footer con la razón social en EN y ES); las respuestas FAQ y Divulgaciones llevan la salvedad en línea y el hero/paneles llevan asterisco con nota al pie en la misma página.

---

## 1. Resultado del checklist de `docs/08` (QA final y preparación para socios)

| # | Ítem | Resultado | Evidencia |
|---|---|---|---|
| 1 | Ninguna mención a proveedores ni logos de terceros (repo y HTML renderizado) | **Pass** | Búsqueda insensible a mayúsculas de ~80 marcas (MoonPay, Stripe, Circle, Coinbase, Transak, Ramp, Visa, Mastercard, Amex, PayPal, Square, Plaid, Wise, Banxa, Mercuryo, Adyen, Venmo, Zelle, Apple/Google Pay, Solana, Ethereum, Polygon, Base, Binance, Kraken, Chase, Paxos, Fireblocks, Toast, Clover, etc.) en el HTML completo (texto, payload RSC y JSON-LD) de 33 URL y en `src/`, `src/messages/`, `src/messages-admin/`, `src/content/` y `supabase/`: cero coincidencias reales (solo nombres de clase de iconos `lucide-circle-*`). |
| 2 | Sin testimonios, cifras ni clientes inventados; mockups con "Sample"/"Ejemplo" | **Pass** | Sin testimonios, premios, prensa, cifras de volumen ni número de comercios. Todos los mockups (Home, Soluciones, verticales) llevan "Sample"/"Ejemplo"; los montos de billetera dicen "Sample · net of fees" / "neto de comisiones" (240,00 → 232,80 USDC). |
| 3 | Razón social idéntica en footer, legales, JSON-LD y correos | **Pass** (correos no verificables) | "Worldwide Asset Liquidity & Ledger Exchange LLC" exacta en el footer de las 28 URL, en las 10 páginas legales, en `/about`/`/es/nosotros`, en `legalName` del JSON-LD `Organization` y en `llms.txt`. Sin variantes. Los correos no se pudieron revisar (no se envió el formulario). |
| 4 | Divulgaciones del footer presentes en EN y ES | **Pass** | Texto idéntico al de `docs/03` (§ Footer y divulgaciones) en las 28 URL y en el 404 hidratado. |
| 5 | Nota al pie en cada mención de tiempo de liquidación | **Pass** | Hero de Home, tarjeta de alquileres (Home y Soluciones) y hero de `/solutions/rentals` con asterisco y nota "* Typical settlement time…" en la misma página (EN/ES). FAQ y Divulgaciones con salvedad en línea. Toda mención va matizada ("typically"/"normalmente"). Observación: las meta descripciones, el JSON-LD `WebSite`/`Service` y `llms.txt` dicen "typically within minutes" sin nota (formatos que no admiten notas al pie; `llms.txt` incluye la salvedad como párrafo). La firma "Instant settlement, full control of your money." del footer es el tagline autorizado por `docs/00`. |
| 6 | Ortografía y gramática en ambos idiomas | **Pass** | Revisión de lectura de las páginas de muestra y barrido automático del texto visible en ES: todas las preguntas y exclamaciones llevan signo de apertura; tildes correctas; registro "usted" consistente. No se hallaron errores. |
| 7 | Todas las páginas 200; cero enlaces rotos; ningún `href="#"` | **Pass** | 28/28 URL del sitemap → 200. 31 destinos internos únicos → 200 directo, sin cadenas de redirección. 0 `href="#"`, 0 `href` vacíos, 0 `target=_blank` sin `noopener` (no hay enlaces externos; solo `mailto:`). Únicos enlaces a otro idioma: el selector EN/ES (escritorio y menú móvil). |
| 8 | Selector de idioma conserva la página en todas las rutas | **Pass** | Clic real en el selector en las 28 URL a 1440 px (cabecera) y a 390 px (menú móvil): 56/56 llevan a la ruta equivalente con `lang` correcto. También en el 404 (`/pagina-inexistente` ↔ `/es/pagina-inexistente`). |
| 9 | Formulario: éxito, cada error, correo interno y respuesta automática en ambos idiomas | **No verificable** (parcial) | Validación de cliente verificada en EN/ES a 390 y 1440: los 6 mensajes de error aparecen con `aria-invalid`, el foco pasa al primer campo inválido y no se envían datos (solo la llamada `beginLead` al enfocar). El correo inválido muestra "Enter a valid email, like name@company.com." / "Escriba un correo válido, como nombre@empresa.com.". Éxito, correo interno y respuesta automática no se probaron (prohibido enviar en producción; faltan claves). |
| 10 | Admin: login con MFA, edición y publicación, leads, exportación | **No verificable** | No se crean cuentas. Verificado solo: `/admin` → 307 a `/admin/login`, login con `noindex, nofollow, nocache`, `X-Robots-Tag` y `no-store`; `/api/admin/leads/export` y `/api/admin/preview` → 401 sin sesión. |
| 11 | Heartbeat ejecutado en producción y visible en Admin → Sistema | **No cumple** (conocido) | `GET /api/cron/heartbeat` → `503 {"ok":false,"error":"not_configured"}` con o sin `Authorization`. Pendiente de `CRON_SECRET`/`SUPABASE_SECRET_KEY`. |
| 12 | Lighthouse móvil ≥ 95 (4 categorías) en Home, How it works, una vertical y Contact | **No cumple** | Rendimiento 90 / 91 / 91 / 93 (medianas de 3 corridas). Accesibilidad, buenas prácticas y SEO = 100 en las 12 corridas. Ver § 2 y QA-001. |
| 13 | axe sin violaciones; teclado completo; movimiento reducido | **No cumple** (menor) | axe: 0 violaciones en las 60 cargas del sitio público (28 URL + 2 páginas 404 × 2 anchos); **1 violación** `color-contrast` en `/admin/login` (390 y 1440, QA-004). Teclado: el primer Tab enfoca "Skip to content", Enter lleva el foco a `<main>`; 59 tabulaciones en Home recorren 30 controles únicos, todos con indicador de foco visible. Menú móvil: foco atrapado (14 Tab), Esc cierra y devuelve el foco al botón. FAQ abre/cierra con clic y Enter. Movimiento reducido: 0 elementos ocultos u `opacity:0` sin hacer scroll en 5 páginas × 2 anchos. Contraste transitorio no detectable por axe: QA-002. |
| 14 | Capturas revisadas en los 8 anchos, EN y ES | **No verificable** (parcial) | Revisadas capturas a 390 y 1440 px, EN y ES (18 páginas × 2 anchos, por recorrido de scroll real) y fotogramas de la Home a 1440. Desbordamiento horizontal medido en 360, 390, 768, 1024, 1440 y 1920 px en las 31 páginas: 0 px en todos. No se revisaron visualmente 430 ni 1280 px. |
| 15 | Nada se carga antes del consentimiento; GPC respetado; preferencias reabribles | **Pass** | 0 peticiones a terceros antes y después de aceptar, rechazar y elegir (390 y 1440). La elección persiste al navegar a otra página y otro idioma. "Cookie settings" del footer reabre el panel. Con `navigator.globalPrivacyControl = true`, "Accept all" guarda `marketing:false` y el panel muestra la nota de GPC. Cookies `walle_consent` y `walle_attr`: `Secure`, `SameSite=Lax`; `walle_attr` solo se crea tras aceptar. |
| 16 | Eventos de `docs/05` verificados en modo prueba | **No verificable** | No hay IDs de píxeles configurados. `/api/track` rechaza correctamente (ver § 3). |
| 17 | `docs/SECURITY_AUDIT.md` sin críticos ni altos abiertos; Observatory A+ | **No cumple** | Observatory: **A+ (120/100)**, 11 de 12 pruebas superadas (la API v2 no indica cuál falla). `SECURITY_AUDIT.md` mantiene **1 Alto abierto** (SA-001, repositorio público, aceptado por el propietario); se confirmó que `WalleFlow/WEBSITE_walleFlow` sigue `PUBLIC` y que `main` sigue sin protección (SA-013). |
| 18 | URL pública sin contraseña, HTTPS | **Pass** | 200 sin autenticación; HSTS `max-age=63072000; includeSubDomains; preload`. |
| 19 | Nada "en construcción", "coming soon" ni lorem ipsum | **Pass** | Cero coincidencias de lorem/ipsum/TODO/`[CONFIRMAR]`/coming soon/próximamente/claves de mensajes sin traducir en las 33 URL. |
| 20 | Servicios descritos con claridad | **Pass** | Home, How it works, Soluciones y las 3 verticales describen el flujo tarjeta → socios licenciados → USDC en billetera propia. |
| 21 | Términos y Privacidad completos con la razón social exacta | **Pass** | Ambos en EN y ES, con versión y fecha de vigencia y la razón social exacta. |
| 22 | Razón social en el footer | **Pass** | Ver ítem 3. |
| 23 | Datos de contacto reales y funcionales | **No verificable** | Se muestran `hello@`, `privacy@` y `security@walleflow.com`; `walleflow.com` tiene MX de Google Workspace, pero no se envió correo para probar los buzones/alias. |
| 24 | Redes sociales de la empresa enlazadas (las que existan) | **No verificable** | No hay ninguna red configurada; correctamente no se renderiza ningún enlace. Ver QA-007. |

**Totales: 24 ítems · Pass 14 · No cumple 4 (uno conocido) · No verificable 6.**

---

## 2. Cifras medidas

### Lighthouse móvil (producción, 3 corridas por página)

| Página | Corridas (perf) | Mediana perf · a11y · bp · seo | LCP (mediana) | CLS | TBT (mediana [mín–máx]) |
|---|---|---|---|---|---|
| `/` | 89 · 90 · 91 | **90** · 100 · 100 · 100 | 1,18 s | 0,000 | 366 ms [271–403] |
| `/how-it-works` | 91 · 87 · 94 | **91** · 100 · 100 · 100 | 1,10 s | 0,000 | 377 ms [281–519] |
| `/solutions/rentals` | 91 · 90 · 91 | **91** · 100 · 100 · 100 | 1,08 s | 0,000 | 381 ms [376–398] |
| `/contact` | 88 · 93 · 95 | **93** · 100 · 100 · 100 | 1,03 s | 0,000 | 334 ms [255–462] |

Presupuesto: ≥ 95 en las cuatro categorías (incumplido solo en rendimiento), LCP < 2,0 s (cumple), CLS < 0,05 (cumple). Desglose de la Home (corrida 2): hilo principal 2,4 s, de los cuales evaluación de scripts 1,0 s y estilo/maquetación 0,54 s; el chunk `1t-xbs0lat75r.js` (react-dom, hidratación) suma ~600 ms de scripting y el runtime `turbopack-*.js` ~240–370 ms; 6 tareas largas (la mayor, 241 ms). Peso total 363 KiB.

### Accesibilidad y estructura

- axe: 62 análisis (31 URL × 2 anchos); 0 violaciones en el sitio público, 1 en `/admin/login`.
- Un único H1 en las 31 páginas (incluido el 404 hidratado); sin saltos de nivel de encabezado.
- `lang="en"` en las 14 URL inglesas y `lang="es"` en las 14 españolas; `/admin/login` en `es` por diseño (`docs/04`).
- Tipografía computada: solo Lato, salvo los `<code>` de la Política de cookies (QA-005).

### Cabeceras y seguridad (producción)

| Comprobación | Resultado |
|---|---|
| CSP en HTML | Aplicada (no Report-Only), `script-src 'self' 'nonce-…' 'strict-dynamic'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` |
| Nonce por petición | Dos peticiones a `/es` → nonces distintos; todos los `<script>` de las 31 páginas llevan `nonce` (0 sin nonce) |
| No HTML (`robots.txt`, `sitemap.xml`, `llms.txt`, `security.txt`, manifest, OG, `/api/*`) | `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` |
| HSTS · X-Frame-Options · nosniff · Referrer-Policy · Permissions-Policy · COOP | Presentes en todas las respuestas (`DENY`, `strict-origin-when-cross-origin`, `same-origin`) |
| `/admin/**` | `X-Robots-Tag: noindex, nofollow`, `Cache-Control: private, no-store`, meta `noindex, nofollow, nocache` |
| `/api/track` | GET → 405; POST sin `Origin` propio → 403; POST con origen propio y cuerpo inválido (`{garbage`, `[]`, `null`, `{"event":"x"}`) → 400 `invalid`; 100 KB → 413; origen ajeno → 403. Sin detalles internos |
| `/api/admin/leads/export`, `/api/admin/preview` | 401 `unauthenticated` (también con cookie de sesión falsa); POST a preview → 405 |
| Server Action falsa | `400 Invalid Server Action request.` sin traza |
| Exposición | `*.js.map` → 403; `/.env`, `/.env.local`, `/.git/config`, `/.git/HEAD`, `/package.json`, `/server.js` → 404 |
| Cookies | `NEXT_LOCALE` sin `Secure` (ya en SA-021); `walle_consent` y `walle_attr` con `Secure; SameSite=Lax` |
| 404 de rutas con punto (`/package.json`, `/.env`) | HTML sin CSP (ya registrado como SA-022; confirmado) |
| Mozilla Observatory | A+ · 120 · 11/12 pruebas |

### SEO técnico

- `canonical` y `hreflang` (en, es, x-default) recíprocos en las 28 URL, todos con origen `https://walleflow.vercel.app`; coinciden con el sitemap.
- 28 `og:image` → 200, `image/png`, 1200×630; `twitter:image` igual. `icon.png` 512×512, `apple-icon.png` 180×180, `favicon.ico` 200.
- `robots.txt` excluye `/admin`, `/api/`, `/lp/`, `/es/lp/`, `/thank-you`, `/es/gracias` y declara el sitemap; `security.txt` válido (Contact, Expires 2027-06-02, Canonical, Policy); manifest válido.
- `/thank-you` y `/es/gracias` → 200 con `noindex, nofollow`; `/insights`, `/es/recursos`, `/blog`, `/lp/test` → 404.

---

## 3. Hallazgos

| ID | Severidad | Resumen |
|---|---|---|
| QA-001 | Medio | Rendimiento Lighthouse móvil por debajo de 95 en las 4 páginas del presupuesto (TBT) |
| QA-002 | Bajo | Contraste insuficiente durante el fundido de fondo de la Home (p. ej., banda CTA final) |
| QA-003 | Bajo | H1 de la Home en español a 390 px en cinco líneas con "tarjeta," aislada |
| QA-004 | Bajo | Violación axe `color-contrast` en `/admin/login` (sufijo "Panel" del logotipo) |
| QA-005 | Bajo | Nombres de cookies en tipografía monoespaciada del sistema (no Lato) |
| QA-006 | Bajo | `Permissions-Policy` con `browsing-topics` genera un aviso de consola en todas las páginas |
| QA-007 | Informativo | Dominio `walleflow.com` sin apuntar al sitio y sin redes sociales enlazadas |

### QA-001 · Medio · Rendimiento Lighthouse móvil < 95

- **URL / viewport:** `/`, `/how-it-works`, `/solutions/rentals`, `/contact` · Lighthouse móvil (Moto G Power emulado, CPU 4×).
- **Descripción:** el rendimiento queda en 90 / 91 / 91 / 93 (medianas; solo 1 de 12 corridas llegó a 95). LCP (~1,1 s) y CLS (0) cumplen; lo que penaliza es el TBT (334–381 ms de mediana, hasta 519 ms). El costo viene casi todo de la hidratación de React (`/_next/static/immutable/chunks/1t-xbs0lat75r.js`, ~530–600 ms de scripting simulado), de la evaluación del runtime de Turbopack (240–370 ms) y de 0,5 s de estilo/maquetación. `docs/PROGRESS.md` registra 96–98 medidos contra el servidor local; contra producción y en esta máquina (`benchmarkIndex` 1300) el resultado es menor y reproducible en las cuatro páginas.
- **Reproducción:** `LH_RUNS=3 LIGHTHOUSE_CLI=<lighthouse 13.7>/cli/index.js node <copia de scripts/shots-lighthouse.mjs con origen https://walleflow.vercel.app> test-results/qa-final / /how-it-works /solutions/rentals /contact`. Informes JSON en `test-results/qa-final/lh-mobile-*.json`.
- **Archivo sospechoso:** no hay un único responsable; candidatos: islas cliente montadas en todas las páginas desde `src/components/site/SiteFrame.tsx` / `NavShell.tsx` / `src/components/motion/SmoothScroll.tsx` (Lenis) y `src/components/consent/SiteConsent.tsx`, que obligan a hidratar en cada carga. Reducir JS hidratado o diferir islas no críticas.

### QA-002 · Bajo · Contraste insuficiente durante el fundido de fondo de la Home

- **URL / viewport:** `/` y `/es`, 390×844 y 1440×900 (cualquier ancho con el fondo interpolado activo).
- **Descripción:** el fondo de la Home cambia entre secciones con un fundido que ocurre mientras la unión entre dos secciones está entre el 55 % y el 45 % de la altura de la ventana. En el punto medio el fondo es una mezcla ~50 % forest/cream (≈ `rgb(158,178,171)`) y el color del texto salta a mitad del fundido. Si el usuario se detiene ahí —por ejemplo, con la banda final "Join the Walle beta." centrada en pantalla, posición natural para el último CTA— el titular queda oscuro sobre gris salvia y la línea "Now onboarding US businesses for our beta." medida en la captura tiene un contraste de **2,4:1** (exige 4,5:1). axe no lo detecta porque el color se calcula a partir de las capas fijas con `opacity`. Al seguir desplazándose, el estado se resuelve.
- **Reproducción:** a 390×844, en `/`, ejecutar `const s=[...document.querySelectorAll('[data-home-section]')].pop(); scrollTo(0, s.getBoundingClientRect().top+scrollY-innerHeight*0.5)` y esperar 1,5 s: `[data-blend-layer="cream"]` queda con `opacity≈0.5`. Captura: `test-results/qa-final/cta-en-390.png`.
- **Archivo sospechoso:** `src/components/site/home/HomeMotion.tsx:24-25` (`BLEND_START = 0.55`, `BLEND_SPAN = 0.1`) y `:170-190` (cálculo de pesos y cambio de `data-surface` en `progress < 0.5`). Opciones: cambiar de superficie al inicio o al final del fundido, acortarlo o fijar el estado final cuando el desplazamiento se detiene.

### QA-003 · Bajo · H1 de la Home en español a 390 px

- **URL / viewport:** `https://walleflow.vercel.app/es`, 390×844 (también 360 px).
- **Descripción:** el titular se parte en cinco líneas: "Pagos con / tarjeta, / liquidados en / una billetera que / usted controla.", dejando "tarjeta," sola en la segunda línea, lo que se ve desequilibrado frente al resto de titulares. En inglés el H1 queda en cuatro líneas ("settled to / a wallet"), caso aceptado en D-158; el español no está cubierto por esa decisión.
- **Reproducción:** abrir `/es` a 390×844 y observar el hero. Captura: `test-results/qa-final/crops/S-es-390-00.png`.
- **Archivo sospechoso:** `src/components/site/home/HomeHero.tsx:40-46` (`display-fit` con `--fit-chars`) y el título del hero en ES (`src/content/defaults/es/home.json` y su copia publicada en Supabase); se puede resolver con saltos manuales en el texto ES (como hace `Lines`) o un tamaño display menor en móvil.

### QA-004 · Bajo · Contraste en `/admin/login`

- **URL / viewport:** `https://walleflow.vercel.app/admin/login`, 390×844 y 1440×900.
- **Descripción:** axe (`color-contrast`, impacto serious) marca el sufijo "Panel" del logotipo del admin: `#517a73` sobre `#f5f2ea`, 12 px negrita, contraste 4,28:1 (exige 4,5:1). Es la única violación de axe en todo el sitio.
- **Reproducción:** ejecutar `@axe-core/playwright` con las etiquetas wcag2a/wcag2aa/wcag21aa/wcag22aa sobre `/admin/login`.
- **Archivo sospechoso:** `src/components/admin/AdminLogo.tsx:24` (`opacity-70` sobre el color de texto). Subir la opacidad (≥ 0,75) o usar un color sólido de la paleta.

### QA-005 · Bajo · Tipografía monoespaciada en la Política de cookies

- **URL / viewport:** `https://walleflow.vercel.app/legal/cookies` y `/es/legal/cookies`, todos los anchos.
- **Descripción:** los nombres de cookies (`walle_consent`, `NEXT_LOCALE`, `walle_attr`…) se muestran en `<code>` con la fuente monoespaciada del sistema (`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas…`), tanto en la tabla como en el texto Markdown. `CLAUDE.md` y `docs/02` exigen solo Lato. Es el único lugar del sitio público con otra familia tipográfica.
- **Reproducción:** en `/legal/cookies`, `getComputedStyle(document.querySelector('main code')).fontFamily`.
- **Archivo sospechoso:** `src/components/site/legal/CookieTable.tsx:33` y `src/styles/globals.css:873-876` (la regla `& code` del Markdown fija tamaño y peso pero no `font-family`, así que hereda el monoespaciado del preflight de Tailwind). Añadir `font-family: inherit` (o la variable de Lato) a `code`.

### QA-006 · Bajo · Aviso de consola por `browsing-topics`

- **URL / viewport:** todas las páginas, ambos anchos.
- **Descripción:** Chromium 159 escribe en la consola, en cada carga, "Error with Permissions-Policy header: Unrecognized feature: 'browsing-topics'." La API Topics ya no está reconocida por el navegador, así que la directiva no aporta nada y ensucia la consola (es la única entrada de consola en las 28 páginas públicas; no hay errores de JavaScript ni violaciones de CSP).
- **Reproducción:** abrir cualquier página con Chrome actual y revisar la consola.
- **Archivo sospechoso:** `next.config.ts:45` (lista `permissionsPolicy`). Quitar `browsing-topics` (o conservarlo solo si se requiere para navegadores antiguos, aceptando el aviso).

### QA-007 · Informativo · Dominio y redes sociales para la revisión KYB

- **URL:** `https://walleflow.com` y el footer de todas las páginas.
- **Descripción:** `walleflow.com` tiene registros MX (Google Workspace) pero ningún registro A: el sitio solo existe en `walleflow.vercel.app`, mientras que todos los correos de contacto son `@walleflow.com`. Tampoco hay ninguna red social configurada (correctamente, no se renderiza ningún enlace). Ambos puntos los pide la revisión de dominio/KYB de los socios (`docs/00`, objetivo 1) y están listados como pendientes del propietario en `docs/HANDOFF.md` (§ 1.10 y tabla de configuración). No es un defecto del código.
- **Reproducción:** `nslookup walleflow.com 8.8.8.8`; revisar el footer.
- **Archivo sospechoso:** ninguno (configuración de DNS/Vercel y Admin → Configuración).

---

## 4. Verificaciones sin hallazgos (resumen)

- Navegación: menú móvil (abre como `<dialog>` modal, `aria-expanded`, foco atrapado, Esc, cierre al navegar, sin bloqueo de scroll residual), enlaces de cabecera y footer, botón "Request access".
- Botón flotante de contacto: desactivado por configuración (`settings.features.floatingContact`), así que no se renderiza; comportamiento esperado.
- Contenido regulatorio: "licensed" se aplica solo a los socios; "FDIC" solo en la divulgación negativa ("not insured by the FDIC"); sin "money transmitter" ni "regulated by" aplicados a Walle; "WALLE" en mayúsculas no aparece en texto visible.
- 404: estado 404 real, `noindex`, H1 y footer con razón social tras hidratar, selector de idioma funcional.
- Visual (390 y 1440, EN/ES): sin texto cortado ni superpuesto, sin contenido bajo la barra fija, mockups completos, footer correcto; solo la paleta forest/cream/verde de marca. Las repeticiones que aparecen en las capturas cosidas de la Home a 1440 y de la columna lateral de Contacto/legales son artefactos de elementos `sticky` al coser fotogramas, comprobados con fotogramas individuales.

---

## Respuesta a los hallazgos (sesión principal, 2026-12-04)

Esta sección la escribe quien corrigió, no quien revisó.

| ID | Estado | Qué se hizo |
|---|---|---|
| QA-001 | Cerrado con medición de referencia | PageSpeed Insights de Google (móvil) sobre producción: Home 97 · 100 · 100 · 100 (LCP 0,9 s, TBT 190 ms, CLS 0) y Contacto 100 · 100 · 100 · 100 (TBT 30 ms). Lighthouse local repetido con la máquina libre: Home 94 [92–95], Contacto 95 [92–95]. La diferencia es la velocidad de la máquina de prueba (D-177). |
| QA-002 | Corregido | El fondo del Home cambia de superficie al cruzar el centro de la ventana con una transición de 360 ms; ninguna posición de scroll queda a medio mezclar (comprobado en 7 posiciones por costura: 0 estados intermedios) (D-175). |
| QA-003 | Corregido | H1 del Home en español a 360–430 px: cuatro líneas, «Pagos con tarjeta,» en una sola (D-174). |
| QA-004 | Corregido | Sufijo «Panel» del admin con más contraste (D-176). |
| QA-005 | Corregido | Los nombres de cookies se muestran en Lato (D-176). |
| QA-006 | Corregido | `browsing-topics` retirado de `Permissions-Policy`; consola limpia (D-176). |
| QA-007 | Del propietario | Dominio y redes sociales: pasos 1.8 y 1.10 de `docs/HANDOFF.md`. |

Puntos del checklist que siguen dependiendo del propietario: latido (falta `CRON_SECRET` en Vercel), envío real del formulario y correos (faltan las variables secretas, Turnstile y Resend), inicio de sesión del admin con MFA en producción (falta el primer usuario), eventos de medición (faltan IDs) y SA-001 (repositorio público).
