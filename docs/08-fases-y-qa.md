# 08 · Fases de construcción y QA

Cada fase: rama propia → plan → implementación → `npm run check` + `npm run build` → capturas de Playwright (390 px y 1440 px, EN y ES) revisadas → commit → fusión a `main` → `docs/PROGRESS.md` actualizado. No se avanza con una fase en rojo.

## Fase 0 · Preparación
- Confirmar que la carpeta está fuera de OneDrive; verificar Node LTS, git, `gh auth status` (cuenta de Walle), MCP de Supabase y Vercel respondiendo (`/mcp`).
- Si `.mcp.json` o `.claude/settings.json` no existen, créalos copiando `setup/mcp.json` y `setup/claude-settings.json`, pide al usuario el Project ref de Supabase si falta y pídele reiniciar Claude Code para cargar los MCP. Conserva `setup/` en el repo como referencia.
- `git init`, `.gitignore`, `.gitattributes`, primer commit con `CLAUDE.md`, `docs/`, `brand/`. Crear el repo privado en GitHub (confirmar owner) y hacer push.
- Crear `docs/PROGRESS.md` (todas las fases con casillas) y `docs/DECISIONS.md`.
- Pedir al usuario lo que falte para las fases 1–2 (ver lista en `README.md`).
- **Aceptación:** repo remoto con el kit; MCP funcionando; lista de pendientes del usuario clara.

## Fase 1 · Base del proyecto y sistema de diseño
- Next.js (última estable) con TypeScript strict, Tailwind v4, ESLint + Prettier, alias `@/`, scripts de `CLAUDE.md`, Vitest y Playwright configurados.
- next-intl con rutas localizadas (`docs/01`), `messages/en.json` y `es.json`.
- Tokens de `docs/02` en `globals.css` (`@theme`), Lato con `next/font`, primitivas de movimiento (presets de resorte, Lenis provider con desactivación por movimiento reducido).
- Componentes de estructura: Nav flotante, LangSwitch, menú móvil (hoja), Footer, botones, enlace "saltar al contenido", 404.
- Iconos y metadatos base (favicon, apple-icon, manifest) desde `brand/logo/`.
- Cabeceras de seguridad básicas (CSP en modo *report-only* hasta la fase 9).
- **Aceptación:** navegación EN/ES funcionando con el selector conservando la ruta; Lighthouse ≥ 95 en una página vacía con layout; sin errores de accesibilidad de axe.

## Fase 2 · Supabase: datos, seed y heartbeat
- Migraciones del esquema y RLS de `docs/04`, funciones auxiliares, triggers de `updated_at` y auditoría, bucket `media`.
- `src/content/defaults/` con todo `docs/03`; seed idempotente en EN y ES.
- Clientes `@supabase/ssr` (server, client, admin `server-only`), tipos generados, fetchers con caché por tags y fallback a defaults.
- `/api/cron/heartbeat` + `vercel.json`.
- Advisors de Supabase en verde.
- **Aceptación:** pruebas que confirman que `anon` no lee `leads` ni borradores; el sitio renderiza con defaults si se apaga la variable de Supabase; heartbeat probado en local con el secreto.

## Fase 3 · Páginas públicas
- Home completa con el concepto de `docs/02`: hero (carga orquestada), "la espera", recorrido de 3 pasos con la gota y la línea del libro mayor, tres formas de cobrar, declaración de no custodia, verticales, FAQ, CTA final.
- How it works, Solutions (índice + 3 verticales con mockups propios), Security, About (equipo apagado por defecto), Legal (plantilla de lectura), Thank you.
- Todo el texto desde i18n/BD; ningún texto hardcodeado.
- **Aceptación:** todas las páginas en EN y ES en los 8 anchos de `docs/02` sin scroll horizontal; movimiento reducido verificado; Lighthouse ≥ 95 en Home, How it works y una vertical; revisión visual propia contra los antipatrones de `docs/02`.

## Fase 4 · Contacto y leads
- Formulario (React Hook Form + zod), Server Action, Turnstile, honeypot, límite de tasa, guardado en `leads` con atribución y estado de consentimiento.
- Correos con Resend (notificación interna + respuesta automática EN/ES, HTML + texto).
- Canales alternativos (correo, WhatsApp y agenda si están configurados) y botón flotante opcional.
- **Aceptación:** e2e del envío feliz y de cada error de `docs/03`; correo recibido en ambos idiomas; lead visible en la BD con UTM de prueba.

## Fase 5 · Consentimiento, medición y landings de campaña
- Banner y preferencias de `docs/05`, Consent Mode v2, GPC, modo EE. UU. opcional.
- Capa de eventos, adaptadores por plataforma, `/api/track` con Meta CAPI (y TikTok opcional), deduplicación por `event_id`, atribución `walle_attr`.
- CSP construida a partir de las integraciones activas.
- `/lp/[slug]` con variantes de titular y formulario corto; redirección a gracias con conversión única.
- **Aceptación:** prueba Playwright que demuestra que no se carga ningún script ni cookie de medición antes del consentimiento; modo prueba mostrando los eventos con `event_id`; landing de ejemplo funcional en EN y ES (como borrador).

## Fase 6 · Panel administrativo
- Login + MFA (enrolamiento y desafío), invitaciones, roles.
- Módulos de `docs/04` en este orden: Leads → Contenido → FAQs → SEO → Configuración → Medición → Landings → Recursos → Legales → Medios → Usuarios → Auditoría → Sistema.
- Vista previa con Draft Mode; revalidación por tags al publicar.
- **Aceptación:** e2e de login con MFA (TOTP generado en la prueba), edición y publicación de un bloque de la Home reflejada en el sitio, cambio de estado de un lead, exportación CSV; un `editor` no accede a módulos de `admin`.

## Fase 7 · SEO
- Metadatos, canónicas, hreflang, sitemap, robots (incluido `noindex` en previews), JSON-LD, imágenes OG dinámicas, `llms.txt`, `security.txt`, redirecciones.
- **Aceptación:** validación de JSON-LD sin errores; sitemap con ambos idiomas y alternates; previews con `noindex`; todas las páginas con título y descripción únicos.

## Fase 8 · Rendimiento, accesibilidad y responsive
- Medir y optimizar con Lighthouse (móvil y escritorio) y la pestaña de rendimiento; revisar peso de JS por ruta.
- Suite de Playwright: capturas en 360, 390, 430, 768, 1024, 1280, 1440 y 1920 px de todas las páginas en EN y ES; axe sin violaciones; navegación completa por teclado; movimiento reducido.
- `npm run links`: cero enlaces rotos.
- **Aceptación:** presupuestos de `CLAUDE.md` cumplidos; informe breve en `docs/PROGRESS.md`.

## Fase 9 · Endurecimiento y auditoría de seguridad
- CSP en modo de aplicación, cabeceras finales, firewall de Vercel, configuración de Auth, Dependabot, CodeQL, gitleaks.
- Auditoría completa de `docs/06` por un subagente independiente → `docs/SECURITY_AUDIT.md`; corregir y re-verificar críticos y altos.
- **Aceptación:** informe sin críticos ni altos abiertos.

## Fase 10 · Despliegue
- Proyecto en Vercel (plan confirmado por el usuario), variables por entorno (las escribe el usuario), cron activo, previews protegidas y producción pública.
- Despliegue a producción en `*.vercel.app` y QA final completo sobre esa URL.
- `docs/HANDOFF.md` para el equipo de Walle: cómo entrar al admin, cómo editar cada cosa, pendientes `[CONFIRMAR]`, acciones manuales (MFA en cuentas, alias de correo, redes sociales, revisión legal), pasos para conectar el dominio (`docs/07`) y cómo pedir cambios a Claude Code.

---

## QA final (checklist)

**Contenido y cumplimiento**
- [ ] Ninguna mención a proveedores de pagos ni logos de terceros: buscar "moonpay" y nombres de otros proveedores en `src/`, `messages/`, `supabase/` y en el HTML renderizado de todas las páginas (los `docs/` quedan fuera): cero resultados.
- [ ] Sin testimonios, cifras ni clientes inventados; mockups con "Sample" / "Ejemplo".
- [ ] Razón social idéntica en footer, legales, JSON-LD y correos.
- [ ] Divulgaciones del footer presentes en EN y ES.
- [ ] Nota al pie en cada mención de tiempo de liquidación.
- [ ] Ortografía y gramática revisadas en ambos idiomas (incluidas tildes y signos de apertura en español).

**Funcionamiento**
- [ ] Todas las páginas responden 200; cero enlaces rotos; ningún `href="#"`.
- [ ] Selector de idioma conserva la página en todas las rutas.
- [ ] Formulario: éxito, cada error, correo interno y respuesta automática en ambos idiomas.
- [ ] Admin: login con MFA, edición y publicación reflejadas, leads, exportación.
- [ ] Heartbeat ejecutado en producción y visible en Admin → Sistema.

**Calidad**
- [ ] Lighthouse móvil ≥ 95 (4 categorías) en Home, How it works, una vertical y Contact.
- [ ] axe sin violaciones; teclado completo; movimiento reducido.
- [ ] Capturas revisadas en los 8 anchos, EN y ES.

**Medición y privacidad**
- [ ] Nada se carga antes del consentimiento; GPC respetado; preferencias reabribles.
- [ ] Eventos de `docs/05` verificados en modo prueba (con los IDs disponibles).

**Seguridad**
- [ ] `docs/SECURITY_AUDIT.md` sin críticos ni altos abiertos; Observatory A+.

## Preparación para la revisión de los socios de pago
- [ ] URL pública sin contraseña (producción sin Deployment Protection), HTTPS.
- [ ] Sitio completo: nada "en construcción", "coming soon" ni lorem ipsum.
- [ ] Servicios descritos con claridad (Home, How it works, Solutions).
- [ ] Términos y Política de privacidad completos que describen el negocio, con la razón social exacta.
- [ ] Razón social en el footer.
- [ ] Datos de contacto reales y funcionales.
- [ ] Redes sociales de la empresa enlazadas (las que existan).
