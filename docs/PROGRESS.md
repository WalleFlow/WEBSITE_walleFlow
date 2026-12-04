# Progreso del proyecto `walle-web`

Memoria entre sesiones. Se actualiza al cerrar cada tarea. Plan completo y criterios de aceptación en `docs/08-fases-y-qa.md`.

Última actualización: 2026-12-04

## Estado actual

**Fases 0, 1 y 2 cerradas y fusionadas a `main`** (2026-12-04). Rama activa: `phase/03-site`.

Fases 3, 4 y 6 construidas (4 y 6 con commit local; la 3 revisada por la sesión principal con capturas a 390/1440 EN/ES, pendiente de commit junto con la 5). En curso, en paralelo y en la misma carpeta (cada subagente con su `NEXT_DIST_DIR` y puerto): integración de la Fase 5 (`.next-p5`/3500), Fase 7 SEO (`.next-p7`/3700) y archivos de CI/seguridad del repo (`.github/`). Después: Fase 8, auditoría de la 9 y Fase 10.

Infraestructura:
- GitHub `WalleFlow/WEBSITE_walleFlow` (público por ahora), `gh` con la cuenta `WalleFlow`.
- Supabase `WEBSITE_walleFlow` (ref `ymnywmsyeujxyyvfvlla`, `ca-central-1`): 5 migraciones, RLS en todas las tablas, contenido sembrado, advisor de seguridad en 0.
- Vercel: equipo `walle-flow`, proyecto `walle-web` (`prj_xEiRulUDzP4VK6xwq5Y18bGNw1VW`) enlazado al repo; `main` → producción. Dominio de producción: **https://walleflow.vercel.app** (también `walle-web-lac.vercel.app`). Variables ya puestas: `NEXT_PUBLIC_SITE_URL` (producción), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `EMAIL_FROM`. **Faltan (las escribe el usuario)**: `SUPABASE_SECRET_KEY`, `CRON_SECRET`, `IP_HASH_SALT`, y cuando existan `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`.

Forma de trabajo acordada (2026-12-04): la sesión principal (Fable) analiza, diseña y decide; subagentes Opus/Sonnet ejecutan. El usuario autorizó terminar todas las fases y desplegar sin supervisión; notas para el handoff en `docs/plans/handoff-notas.md`.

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
- [ ] Formulario, Server Action, Turnstile, honeypot, rate limit
- [ ] Correos Resend EN/ES
- [ ] Canales alternativos

### Fase 5 · Consentimiento, medición y landings
- [ ] Banner + Consent Mode v2 + GPC + modo EE. UU.
- [ ] Capa de eventos, `/api/track`, CAPI, atribución
- [ ] CSP por integraciones
- [ ] `/lp/[slug]`

### Fase 6 · Panel administrativo
- [ ] Login + MFA + invitaciones + roles
- [ ] Módulos de `docs/04`
- [ ] Draft Mode + revalidación

### Fase 7 · SEO
- [ ] Metadatos, hreflang, sitemap, robots, JSON-LD, OG, llms.txt, security.txt, redirecciones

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

Pendiente: TBT móvil de Contacto (~245 ms) y How it works (~212 ms) por encima del indicador de 200 ms aunque el rendimiento es ≥ 95; el H1 del Home en inglés a 360–430 px sigue en cuatro líneas (D-158); el lead del hero del Home no lleva `*` (D-163); re-sembrar en Supabase los textos corregidos de `home.solutions` si la copia publicada coincide con los defaults.

### Fase 9 · Endurecimiento y auditoría
- [ ] CSP aplicada, firewall, Auth, Dependabot, CodeQL, gitleaks
- [ ] `docs/SECURITY_AUDIT.md` (subagente independiente)

### Fase 10 · Despliegue
- [ ] Vercel (plan confirmado), variables, cron, producción pública
- [ ] QA final sobre `*.vercel.app`
- [ ] `docs/HANDOFF.md`
