# Progreso del proyecto `walle-web`

Memoria entre sesiones. Se actualiza al cerrar cada tarea. Plan completo y criterios de aceptación en `docs/08-fases-y-qa.md`.

Última actualización: 2026-12-04

## Estado actual

**Fase 0 · Preparación — en curso (bloqueada por accesos).** Esperando respuesta del usuario al mensaje inicial (plan, pendientes y vacíos).

## Fases

### Fase 0 · Preparación
- [x] Leer `CLAUDE.md` y `docs/00`–`09`
- [x] Carpeta fuera de OneDrive (`C:\Users\Cesar Castaño\Desktop\WALLE\walle-web`; OneDrive está en `C:\Users\Cesar Castaño\OneDrive`)
- [x] Node 26.13.0 (LTS), npm 11.20.0, git 2.46.1, gh 2.105.0
- [x] `.env.local` existe; nombres coinciden con `.env.example` (ninguno falta). Vacíos: Turnstile (2), Resend, `CRON_SECRET`, `IP_HASH_SALT`, CAPI Meta/TikTok
- [x] `.claude/settings.json` creado desde `setup/claude-settings.json`; **no** se crea `.mcp.json` (instrucción del usuario)
- [x] `docs/PROGRESS.md` y `docs/DECISIONS.md` creados
- [x] `git init` + primer commit local en `main`
- [ ] MCP de Supabase, Vercel y GitHub respondiendo en la sesión — **no están conectados** (solo artifacts, docs y scheduled-tasks)
- [ ] Push a `WalleFlow/WEBSITE_walleFlow` — `gh` autenticado como `GocasAutomations` con permiso **READ**; el repo es **público** (la spec pide privado)
- [ ] Confirmar proyecto de Supabase de Walle (listar proyectos cuando el MCP responda)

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
