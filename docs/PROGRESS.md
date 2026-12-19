# Progreso del proyecto `walle-web`

Memoria entre sesiones. Se actualiza al cerrar cada tarea. Plan completo y criterios de aceptación en `docs/08-fases-y-qa.md`.

Última actualización: 2026-12-18

## Estado actual

**Fases 0 a 12 cerradas y fusionadas a `main`** (fase 12 el 2026-12-18: política de reembolsos y superficies invertidas, ver abajo). **Producción: https://www.walleflow.com** (EN) y `/es` (ES); `walleflow.com` y `walleflow.vercel.app` redirigen ahí (dominio conectado el 2026-12-05, D-191 y D-192). La fase 11 es el rediseño v2, «Liquidez en movimiento» (`docs/02-diseno.md`, sección «Revisión v2»; D-178 a D-183). QA final independiente en `docs/QA_FINAL.md`, auditoría en `docs/SECURITY_AUDIT.md`, entrega en `docs/HANDOFF.md`.

Hecho el 4-dic-2026 además del rediseño:
- El propietario importó en Vercel `SUPABASE_SECRET_KEY`, `CRON_SECRET` e `IP_HASH_SALT` (Production y Preview, tipo Sensitive) y se redesplegó: el latido responde 401 sin credenciales (antes 503) y el formulario ya puede guardar leads.
- Supabase Auth configurado desde el panel (D-185): registro público desactivado (SA-002 cerrado), contraseña mínima 12, Site URL y Redirect URLs, TOTP.
- Vercel: Web Analytics y Speed Insights activos, `NEXT_PUBLIC_VERCEL_INSIGHTS=1`, regla de Firewall de 100 POST por minuto e IP (D-184, D-186).

Hecho el 5-dic-2026 (dominio): `NEXT_PUBLIC_SITE_URL` = `https://www.walleflow.com` y redespliegue (canonical, `hreflang`, robots, sitemap y datos estructurados verificados con el dominio nuevo); redirección 308 de `walleflow.vercel.app`; Site URL y Redirect URLs de Supabase Auth con el dominio nuevo.

Hecho el 6-dic-2026: primer administrador del panel con segundo factor; `.env.vercel-import` borrado; `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY` (Sensitive) en Production y redespliegue: el control de Turnstile aparece en `/contact` (al empezar a llenar el formulario) y en `/admin/login`. CAPTCHA de Supabase Auth activado por el propietario. Menú del panel en móvil: por debajo de `lg` la barra lateral pasa a un cajón que se abre desde una barra superior fija (D-193).

Hecho el 7-dic-2026: dominio `walleflow.com` verificado en Resend (DKIM, subdominio de rebotes `send.walleflow.com` y DMARC en Cloudflare; Google Workspace intacto), `RESEND_API_KEY` en Production y `EMAIL_FROM` corregido a `Walle <hello@walleflow.com>` (D-196). Panel: cajón móvil v2 sin anillo de foco ni tirones (D-194), submenús de Contenido, Legales y SEO y barra «Ir a la sección» en páginas largas (D-195). Formulario de contacto: prefijo de país en el teléfono y más tipos de negocio con «Otro» libre (D-197).

Hecho el 18-dic-2026 (fase 12): sexto documento legal, **Política de reembolsos** (`/legal/refunds`, `/es/legal/reembolsos`, v1.0, editable en Admin → Legales, enlazada en el pie; migración `legal_refunds` aplicada y filas EN/ES sembradas, también las de SEO), y **diseño v3 con las superficies invertidas** (`forest` ↔ `cream`, `deep` ↔ `white`) en todo el sitio público y las landings. Pendiente del abogado: revisar la política (lista en `docs/HANDOFF.md`, sección del abogado, punto 13).

Qué falta, y de quién depende (pasos en orden en `docs/HANDOFF.md`, sección 7):
- **Del propietario**: confirmar que llegan los correos del formulario; alias `hello@`, `privacy@` y `security@` en Google Workspace (lo hace quien tenga la consola de administración); plan de Vercel (Hobby no admite uso comercial) y Supabase Pro (protección de contraseñas filtradas, SA-027); repositorio privado (SA-001); indexación en Google Search Console y Bing; decisiones de negocio; revisión legal.

Infraestructura:
- GitHub `WalleFlow/WEBSITE_walleFlow` (público por ahora), `gh` con la cuenta `WalleFlow`. CI, CodeQL y Gitleaks en verde sobre `main`. Dependabot activo (PR abiertos de versiones mayores: ESLint 10 y TypeScript 7; no fusionar sin probar).
- Supabase `WEBSITE_walleFlow` (ref `ymnywmsyeujxyyvfvlla`, `ca-central-1`): RLS en todas las tablas, contenido sembrado.
- Vercel: equipo `walle-flow`, proyecto `walle-web` (`prj_xEiRulUDzP4VK6xwq5Y18bGNw1VW`) enlazado al repo; `main` → producción; los previews están protegidos con inicio de sesión de Vercel. Variables ya puestas: `NEXT_PUBLIC_SITE_URL` (producción), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `EMAIL_FROM`. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY` (solo Production, 6-dic). `NEXT_PUBLIC_VERCEL_INSIGHTS=1`. `RESEND_API_KEY` (7-dic).
- El conector de Vercel no puede modificar el Firewall (403; la regla se creó desde el panel) ni se usa la CLI local de Vercel (está en otra cuenta).

Forma de trabajo acordada (2026-12-04): la sesión principal (Fable) analiza, diseña y decide; subagentes Opus/Sonnet ejecutan. Las revisiones de seguridad y el QA final los hace un subagente que no escribió el código.

## Fases

### Fase 0 · Preparación
- [x] Leer `CLAUDE.md` y `docs/00`–`09`
- [x] Carpeta fuera de OneDrive (`C:\Users\Cesar Castaño\Desktop\WALLE\walle-web`; OneDrive está en `C:\Users\Cesar Castaño\OneDrive`)
- [x] Node 26.13.0 (LTS), npm 11.20.0, git 2.46.1, gh 2.105.0
- [x] `.env.local` existe; nombres coinciden con `.env.example` (ninguno falta). Vacíos: Turnstile (2), Resend, `CRON_SECRET`, `IP_HASH_SALT`, CAPI Meta/TikTok
- [x] `.claude/settings.json` creado desde `setup/claude-settings.json`; **no** se crea `.mcp.json` (instrucción del usuario)
- [x] `docs/PROGRESS.md` y `docs/DECISIONS.md` creados
- [x] `git init` + primer commit local en `main`
- [x] Conectores de Supabase y Vercel respondiendo (2026-12-04). GitHub se opera con `gh` (cuenta `WalleFlow`, permiso ADMIN)
- [x] Push de `main` a `WalleFlow/WEBSITE_walleFlow` (repo **público** por decisión temporal del usuario; pasarlo a privado más adelante)
- [x] Proyecto de Supabase de Walle: `WEBSITE_walleFlow` (ref `ymnywmsyeujxyyvfvlla`, org "WalleFlow's Org"), único de la cuenta. Se conserva en `ca-central-1` aunque la spec pedía `us-east-1` (el usuario delegó la decisión el 2026-12-04; pendiente de anotar en `DECISIONS.md` como D-005 cuando termine la etapa A). Vercel: equipo `walle-flow`, sin proyecto aún

### Fase 1 · Base del proyecto y sistema de diseño
- [x] Next.js + TS strict + Tailwind v4 + ESLint/Prettier + scripts
- [x] next-intl con rutas localizadas + messages EN/ES
- [x] Tokens, Lato, primitivas de movimiento, Lenis
- [x] Nav, LangSwitch, menú móvil, Footer, botones, skip link, 404
- [x] Iconos y manifest
- [x] Cabeceras de seguridad (CSP report-only)
- [x] Vitest + Playwright + axe

### Fase 2 · Supabase: datos, seed y heartbeat
- [x] Migraciones + RLS + triggers + bucket `media`
- [x] `src/content/defaults/` + seed idempotente
- [x] Clientes `@supabase/ssr`, tipos, fetchers con fallback
- [x] `/api/cron/heartbeat` + `vercel.json`
- [x] Advisors en verde

### Fase 3 · Páginas públicas
- [x] Home (concepto libro mayor líquido): 8 secciones, recorrido fijado de la gota, momento dorado en la liquidación
- [x] How it works, Solutions + 3 verticales, Security, About, Legal (5), Thank you
- [x] Revisión contra antipatrones de `docs/02` (capturas 390/1440 EN/ES revisadas; ajustes: contraste de pasos inactivos 35 % → 60 %, enlace de privacidad del formulario sin prefijo `/en`)
- Verificación del subagente: build con 32 URLs estáticas, 167 pruebas unitarias, e2e de sitio 83/83, Lighthouse móvil Home 96–98/100/100/100, How it works 96/100/100/100, vertical 99/100/100/100 (LCP 0,9 s, CLS 0)
- Pendiente visual menor (fase 8): héroes interiores algo cortos, mezcla de fondo crema↔verde a mitad de scroll, hueco tras el recorrido fijado

### Fase 4 · Contacto y leads
- [x] Formulario (React Hook Form + zod), Server Action `submitLead`, Turnstile opcional, campo trampa, tiempo mínimo, límite de envíos atómico (IPv6 por /64)
- [x] Correos Resend EN/ES (notificación interna y respuesta automática solo con Turnstile verificado, tope global de 30/h)
- [x] Canales alternativos y botón flotante (apagado por defecto)

### Fase 5 · Consentimiento, medición y landings
- [x] Banner + Consent Mode v2 + GPC + modo EE. UU. (D-080–D-095)
- [x] Capa de eventos, `/api/track` (ligado a cookie firmada), CAPI, atribución
- [x] CSP por integraciones
- [x] `/lp/[slug]`

### Fase 6 · Panel administrativo
- [x] Login + MFA (TOTP, `aal2`) + invitaciones + roles
- [x] 14 módulos de `docs/04`
- [x] Draft Mode + revalidación por etiquetas

### Fase 7 · SEO
- [x] Metadatos, hreflang, sitemap, robots, JSON-LD, imágenes OG, `llms.txt`, `security.txt`, redirecciones (D-100–D-110)

### Fase 8 · Rendimiento, accesibilidad y responsive
- [x] Lighthouse, capturas 8 anchos, axe, teclado, `npm run links` (2026-12-04, sin commit; decisiones D-150–D-164)

Mediciones (build de producción local `next start`, carga de la máquina ~7 %, 3 corridas, mediana [rango]):

| Página | Móvil perf · a11y · bp · seo | LCP móvil | TBT móvil | CLS | Escritorio (4 cat.) |
|---|---|---|---|---|---|
| `/` | 98 [98] · 100 · 100 · 100 | 1,22 s | 176 ms [159–179] | 0 | 100 · 100 · 100 · 100 (LCP 0,35 s) |
| `/how-it-works` | 96 [96–98] · 100 · 100 · 100 | 1,22 s | 212 ms [151–225] | 0 | 100 × 4 |
| `/solutions/rentals` | 99 [97–99] · 100 · 100 · 100 | 1,22 s | 116 ms [108–188] | 0 | 100 × 4 |
| `/contact` | 95 [95–96] · 100 · 100 · 100 | 1,22 s | 245 ms [216–248] | 0 | 100 × 4 |
| `/es` | 98 [90–98] · 100 · 100 · 100 | 1,22 s | 171 ms [145–425] | 0 | — |
| `/legal/privacy` | 98 [98] · 100 · 100 · 100 | 1,22 s | 153 ms | 0 | — |

- JS de primera carga (gzip): 257–259 KB en todas las páginas públicas, 307 KB en Contacto (zod + react-hook-form + Turnstile), 170 KB en el 404. zod ya no va en todas las páginas (D-160).
- axe (WCAG 2.2 A/AA + buenas prácticas): 0 violaciones en todas las páginas EN/ES a 390 y 1440 y en los estados (menú móvil, FAQ abierta, banner, panel de preferencias, formulario con errores, recorrido fijado a 0,12/0,45/0,7 con pasos inactivos al 60 %).
- Teclado: recorrido completo en Home EN/ES, Contacto y Privacidad a 390 y 1440: enlace de salto primero, anillo visible en cada parada, selector de idioma alcanzable, sin trampas; hojas modales atrapan el foco y lo devuelven (corregido en preferencias, D-161).
- Movimiento reducido y sin JS: estados finales, `232.80` siempre, recorrido como secuencia vertical (D-159); FAQ nativas abren sin JS.
- `npm run links`: 30 URLs, todas 200; sin `href="#"`, vacíos ni `javascript:`; ningún botón sin función. Selector de idioma conserva la página en todas las rutas.
- Capturas: `scripts/shots-p8.*` → `test-results/shots-p8/` (antes: `test-results/shots-p8-before/`).

Corregido: cartera en `0.00` (D-151), fundido de fondo (D-152), hueco tras el recorrido (D-153), rastro teal (D-154), composición del hero del Home (D-155), cabeceras interiores (D-156), borde izquierdo en móvil (D-157), «¿Por / qué» (D-158), recorrido sin JS (D-159), zod global (D-160), foco del panel de preferencias (D-161), 404 (D-162), textos (D-163), CTA del menú móvil (D-164).

Cerrado después (commit `96709f3`): marca `*` de nota al pie en las afirmaciones de tiempo de liquidación del hero del Home, héroes interiores y paneles de soluciones (D-171); texto publicado de `home.solutions` actualizado en Supabase (EN y ES, filas no editadas por el equipo).

Pendiente menor: TBT móvil de Contacto (~245 ms) y How it works (~212 ms) por encima del indicador de 200 ms aunque el rendimiento es ≥ 95; el H1 del Home en inglés a 360–430 px sigue en cuatro líneas (D-158).

### Fase 9 · Endurecimiento y auditoría
- [x] CSP aplicada con nonce por petición (D-130–D-135), Dependabot, CodeQL, Gitleaks, CI
- [x] `docs/SECURITY_AUDIT.md` (subagente independiente, dos pasadas): sin hallazgos críticos; el único alto abierto es de decisión del propietario (SA-001, repositorio público). Abiertos de panel: SA-002 (registro público en Supabase Auth), SA-013 (protección de `main`), SA-027 (contraseñas filtradas)
- [x] CodeQL (primera ejecución en `main`): 7 alertas; 5 corregidas (regex de `ensure-local-secrets`, lecturas con comprobación previa en dos scripts, limpieza de etiquetas en JSON-LD) y 2 descartadas con justificación (regex de una prueba; selección de método de verificación en `completeEmailLink`)
- [x] Regla del Firewall de Vercel desde el panel (D-184: 100 POST por minuto e IP; el conector no tiene permiso; las rutas de escaneo ya se responden con 404 desde `src/proxy.ts`, D-172)

### Fase 10 · Despliegue
- [x] Producción pública en Vercel: https://walleflow.vercel.app (`main` en `0e0213f`), variables públicas puestas, cron del latido definido en `vercel.json`
- [x] QA final independiente sobre la URL pública: `docs/QA_FINAL.md` (24 puntos: 14 pasan, 6 no verificables sin las credenciales del propietario, 4 fallos de los que 3 dependen del propietario). Hallazgos: ninguno crítico ni alto; QA-001 a QA-006 cerrados (D-174–D-177), QA-007 del propietario
- [x] Medición de referencia (PageSpeed Insights, móvil, producción): Home 97 · 100 · 100 · 100 (LCP 0,9 s, TBT 190 ms, CLS 0); Contacto 100 · 100 · 100 · 100. Observatory de Mozilla: A+ (120)
- [x] `docs/HANDOFF.md`
- [x] Protección de `main` en GitHub (pull request + CI, análisis de secretos y CodeQL; sin `force-push`)
- [ ] **Del propietario**: variables secretas en Vercel (`.env.vercel-import`) y redespliegue; plan de Vercel confirmado; primer usuario del admin; Supabase Auth; Turnstile; Resend; analítica y firewall de Vercel; repositorio privado; dominio `walleflow.com`

### Fase 11 · Rediseño v2, «Liquidez en movimiento» (rama `phase/11-redesign`)
- [x] Dirección de diseño escrita al inicio de `docs/02-diseno.md` (prevalece sobre el resto del documento): logotipo marca + «alle», lenguaje gráfico, una pieza gráfica por sección, reglas de movimiento y de móvil
- [x] Base de movimiento: `src/styles/motion.css`, `SceneObserver` (`data-scene` en bucle con pausa fuera de pantalla, `data-rise` de entrada única; contenido visible sin JavaScript)
- [x] Marca y páginas interiores: logotipo nuevo en nav, menú móvil, pie y admin; trazos de la W; gráficos de Security, About y verticales; `PageHero` con hueco gráfico
- [x] Hero del Home: `PaymentScene` (enlace de pago → tarjeta → conversión → saldo en USDC), CSS puro, etiqueta «Sample»/«Ejemplo»; el hero conserva su fondo verde (D-182)
- [x] Secciones del Home: carrera de espera (`WaitRace`), tres formas de cobrar (`WaysStage`), diagrama de flujo (`FlowDiagram`, también en How it works), iconos de principios y verticales
- [x] `npm run check` y `npm run build` en verde; capturas a 390 px (ES) y 1440 px (EN) revisadas en Home y páginas interiores: sin desbordes horizontales ni errores de consola
- [x] Revisión independiente del rediseño (subagente que no escribió el código): sin hallazgos críticos ni altos; cumplimiento, textos, alcance y corrección limpios. Dos medios de accesibilidad corregidos (D-187 control de pausa, D-188 foco en bloques ocultos), un texto del diagrama alineado con la redacción aprobada (D-189) y dos excepciones registradas (D-190)
- [x] Suite e2e completa (392 pruebas con la del control de pausa): las que fallaron por tiempo agotado con el equipo saturado se repitieron aparte con dos procesos y pasaron. Nota: la suite escribe en el proyecto real de Supabase y limpia al terminar; conviene correrla con `--workers=2` en este equipo
- [x] Fusionado a `main` por pull request (WalleFlow/WEBSITE_walleFlow#3, `97bc777`) y desplegado en producción
- [x] Verificación en producción: 24 rutas EN/ES en 200, página inexistente en 404, latido sin credenciales en 401, razón social exacta en el pie, etiqueta «Sample»/«Ejemplo» en la escena. Envío de prueba del formulario de contacto: el lead se guardó en Supabase (la clave secreta importada funciona) y se borró después
- [x] Medición tras el rediseño (PageSpeed Insights, móvil, producción): Home 99 · 100 · 100 · 100 (LCP 1,0 s, TBT 130 ms, CLS 0). Lighthouse en la máquina local, más lenta (mediana de 3): Home 88, How it works 92, vertical de alquileres 95, Contacto 93; accesibilidad, buenas prácticas y SEO en 100 en las cuatro

Observaciones menores abiertas del rediseño: los dígitos del saldo se ven mezclados a mitad del giro; las piezas de «formas de cobrar» pueden quedar un instante vacías al reiniciar el bucle; en la primera visita en móvil el aviso de cookies tapa el borde superior de la escena del hero; el logotipo del admin lleva «alle» fijo en el código.

Para retomar: leer `docs/HANDOFF.md` sección 1 (pasos del propietario) y `docs/QA_FINAL.md`. Cuando las variables secretas estén en Vercel, repetir en producción: envío del formulario, latido (`/api/cron/heartbeat` con `CRON_SECRET`), inicio de sesión del admin con MFA y exportación de leads.

### Fase 12 · Política de reembolsos y diseño v3, superficies invertidas (rama `phase/12-refunds-surfaces`)

Cerrada el 2026-12-18. Decisiones D-198 a D-206.

- **Política de reembolsos** (`refunds`): textos EN/ES en `src/content/defaults/legal/`, clave añadida a esquemas, rutas, SEO, sitemap, imagen para redes, pie, panel (Legales, SEO) y seed. `legal/index.json` admite versión y fecha por documento (D-204). Migración `20261218120000_legal_refunds.sql` aplicada al proyecto de Walle; filas iniciales insertadas con los textos por defecto. Los otros cinco documentos no cambiaron.
- **Superficies invertidas** (`docs/02-diseno.md`, «Revisión v3»): página y cabeceras en crema, cuerpos en verde, secciones especiales en blanco; la escena del hero y el escenario del recorrido viven en baldosas `deep` (`SurfaceTile`); las tres formas de cobrar, en baldosas blancas; el resto de piezas se re-entonó sin marco. Navegación, menú móvil, aviso de cookies, CTA fija, panel y correos no se invierten (D-199). Contacto: formulario en panel blanco sobre verde. Legales: cabecera crema y cuerpo blanco de lectura.
- **Trabajo en paralelo**: tres agentes en worktrees aislados (reembolsos, Home y cromo, páginas interiores y landings), integrados en la rama de la fase; revisión independiente por un cuarto agente que no escribió el código.
- **Revisión independiente**: sin hallazgos críticos. Un alto corregido (enlace «saltar al contenido» ilegible sobre la navegación con la página en crema) y medios corregidos (contraste del menú flotante de contacto sobre fondos claros; la política ya no dice que «forma parte» de los Términos, que no rigen los servicios de pago; orden de secciones en el documento de diseño). Bajos corregidos: botón secundario y baldosas atados a la superficie más cercana, colores del manifiesto, costura crema/blanco en la landing.
- **Verificación**: `npm run check` en verde (433 pruebas unitarias, 0 errores de lint); `npm run build` correcto; e2e con 2 trabajadores: 396 pasan en la corrida completa y, tras las correcciones, las 177 de accesibilidad, cromo, desbordamiento, Home, movimiento, sin JavaScript y SEO pasan (la prueba «the trail follows the drop» falló una vez por carga de la máquina y pasa 3 de 3 a solas). `admin-panel.spec.ts` no corre contra el proyecto real desde que el CAPTCHA de Supabase Auth está activo (ya anotado en `docs/HANDOFF.md`). Capturas a 390 px (ES) y 1440 px (EN) de todas las páginas revisadas.
- **Sin verificar localmente**: las landings de campaña (no hay ninguna publicada ni contenido por defecto); se revisaron por código.
