# Progreso del proyecto `walle-web`

Memoria entre sesiones. Se actualiza al cerrar cada tarea. Plan completo y criterios de aceptación en `docs/08-fases-y-qa.md`.

Última actualización: 2026-12-04

## Estado actual

**Fase 1 en curso en local** (rama `phase/01-scaffold`, plan en `docs/plans/fase-01.md`). Etapa A (andamiaje) delegada a un subagente; después sigue la etapa B (sistema de diseño y cromo).

Forma de trabajo acordada (2026-12-04): la sesión principal (Fable) analiza, diseña y decide; subagentes Opus/Sonnet ejecutan.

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
- [ ] Next.js + TS strict + Tailwind v4 + ESLint/Prettier + scripts
- [ ] next-intl con rutas localizadas + messages EN/ES
- [ ] Tokens, Lato, primitivas de movimiento, Lenis
- [ ] Nav, LangSwitch, menú móvil, Footer, botones, skip link, 404
- [ ] Iconos y manifest
- [ ] Cabeceras de seguridad (CSP report-only)
- [ ] Vitest + Playwright + axe

### Fase 2 · Supabase: datos, seed y heartbeat
- [ ] Migraciones + RLS + triggers + bucket `media`
- [ ] `src/content/defaults/` + seed idempotente
- [ ] Clientes `@supabase/ssr`, tipos, fetchers con fallback
- [ ] `/api/cron/heartbeat` + `vercel.json`
- [ ] Advisors en verde

### Fase 3 · Páginas públicas
- [ ] Home (concepto libro mayor líquido)
- [ ] How it works, Solutions + 3 verticales, Security, About, Legal, Thank you
- [ ] Revisión contra antipatrones de `docs/02`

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
