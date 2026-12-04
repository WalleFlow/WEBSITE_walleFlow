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
- [ ] Lighthouse, capturas 8 anchos, axe, teclado, `npm run links`

### Fase 9 · Endurecimiento y auditoría
- [ ] CSP aplicada, firewall, Auth, Dependabot, CodeQL, gitleaks
- [ ] `docs/SECURITY_AUDIT.md` (subagente independiente)

### Fase 10 · Despliegue
- [ ] Vercel (plan confirmado), variables, cron, producción pública
- [ ] QA final sobre `*.vercel.app`
- [ ] `docs/HANDOFF.md`
