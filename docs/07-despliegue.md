# 07 · Infraestructura y despliegue

Todo vive en las cuentas de Walle (GitHub, Vercel, Supabase, Resend, Cloudflare). Claude Code nunca crea recursos con costo sin confirmación del usuario.

## Entorno local (Windows)

- El repositorio debe estar **fuera de OneDrive** (recomendado `C:\dev\walle-web`): la sincronización de `node_modules` y `.next` bloquea archivos y produce errores `EPERM` en `npm install` y `next build`. Si la carpeta actual está dentro de OneDrive, detente y pide al usuario que la mueva.
- Requisitos: Node.js LTS, Git for Windows, GitHub CLI (`gh auth login` con la cuenta de Walle), Claude Code con la cuenta de Walle. Opcionales: Vercel CLI, Supabase CLI.
- Finales de línea: `.gitattributes` con `* text=auto eol=lf`.

## GitHub

- Repositorio **privado** `walle-web` en la cuenta u organización de Walle (`gh repo create`, confirmar el *owner* con el usuario).
- `main` protegida: PR obligatorio y checks en verde.
- CI (`.github/workflows/ci.yml`) en cada PR y push a `main`: `npm ci`, lint, typecheck, tests unitarios, build, `npm audit --omit=dev --audit-level=high`, gitleaks. Playwright e2e contra el preview de Vercel (o contra `next start` en CI).
- Dependabot semanal, CodeQL, secret scanning y push protection activados.

## Supabase

- El usuario crea el proyecto en el dashboard (nombre `walle-web`, región **East US (N. Virginia)**, contraseña de BD guardada en su gestor de contraseñas) y comparte solo el *Project ref* para `.mcp.json`.
- Migraciones en `supabase/migrations/` aplicadas con el MCP (`apply_migration`) o con la CLI; nunca cambios manuales sin migración.
- Tipos: `npm run db:types` (MCP `generate_typescript_types` o CLI).
- Auth: registro desactivado, Site URL = URL de producción, Redirect URLs = producción + previews de Vercel + `http://localhost:3000`, CAPTCHA Turnstile, plantillas de correo con marca, SMTP propio (Resend) para que los correos de Auth salgan del dominio de Walle.
- Storage: bucket `media` (ver `docs/04`).
- Cuando el MCP ya no necesite escribir (después del lanzamiento), cambiar su URL a `read_only=true`.
- Plan Free al inicio. Pasar a Pro cuando entren leads reales (backups diarios y sin pausas por inactividad).

## Heartbeat de Supabase

El plan Free pausa los proyectos con poca actividad en la base de datos durante 7 días. Para evitarlo:

- `GET /api/cron/heartbeat` (Node runtime): valida `Authorization: Bearer ${CRON_SECRET}`; inserta una fila en `heartbeat` con `source = 'vercel-cron'` (una **escritura** real en la BD); purga filas de más de 30 días en `heartbeat` y `rate_limit_hits`, y leads `spam` de más de 30 días; responde `{ ok: true, at }`. Errores registrados y visibles en Admin → Sistema.
- Programación en `vercel.json` (`crons`) **diaria**, p. ej. `0 13 * * *`. Vercel está migrando Cron Jobs a "Schedules": usa el mecanismo vigente según su documentación actual.
- Respaldo opcional: workflow de GitHub Actions cada 3 días que llama al mismo endpoint con el secreto guardado en *Actions secrets*.
- Admin → Sistema muestra la fecha del último latido y alerta si supera 48 h.

## Vercel

- **Plan Pro**: el plan Hobby está restringido a uso personal no comercial, y Walle es un negocio. Confirmar con el usuario antes de crear el proyecto.
- Proyecto conectado al repositorio de GitHub; `main` → Producción; cada PR → Preview.
- Región de funciones: `iad1` (Washington, D. C.), junto a Supabase en N. Virginia.
- Variables de entorno por entorno (Production / Preview / Development) según `docs/01`. El usuario las escribe en el dashboard de Vercel o con `vercel env add` (interactivo); Claude Code no ve los valores.
- **Deployment Protection**: activada para previews, **desactivada para producción** (el sitio debe ser público para la revisión de los socios).
- Activar Web Analytics y Speed Insights.
- Firewall: reglas básicas de `docs/06`.

## Correo (Resend)

- Dominio de envío en un **subdominio** (`send.walleflow.com`) para no tocar el SPF ni el MX de Google Workspace del dominio principal. Registros DKIM/SPF/MX del subdominio en el DNS del dominio; DMARC si no existe.
- Remitente `Walle <hello@send.walleflow.com>`, `reply-to` = `hello@walleflow.com` (o el lead en la notificación interna).
- **Estado real (D-196):** el equipo verificó en Resend el dominio raíz `walleflow.com`. Resend pone el SPF y el MX de rebotes en su propio subdominio (`send.walleflow.com`), así que el correo de Google Workspace no se toca. El remitente es `Walle <hello@walleflow.com>`.
- Hasta que el dominio esté verificado, usar el remitente de prueba de Resend solo en desarrollo.

## Cloudflare Turnstile

Un widget con hostnames: `localhost`, el dominio `*.vercel.app` del proyecto y, después, `walleflow.com` y `www.walleflow.com`. Claves en variables de entorno.

## Dominio (al final, cuando todo esté aprobado en `*.vercel.app`)

1. En Vercel: agregar `walleflow.com` y `www.walleflow.com`; elegir el canónico (recomendado el dominio raíz, con `www` → 301).
2. En el registrador del dominio: crear **solo** los registros que indique Vercel (A del dominio raíz y CNAME de `www`). **No cambiar los nameservers ni tocar MX, SPF ni DKIM de Google Workspace**: el correo de `@walleflow.com` ya funciona y no debe interrumpirse.
3. Actualizar `NEXT_PUBLIC_SITE_URL` y redesplegar.
4. Supabase Auth: Site URL y Redirect URLs con el dominio.
5. Turnstile y Resend: hostname/dominio confirmados.
6. `serverActions.allowedOrigins` y CSP con el dominio.
7. Google Search Console (verificación por DNS TXT) y Bing Webmaster Tools; enviar el sitemap.
8. Meta: verificación de dominio (metaetiqueta desde el admin o TXT).
9. Probar de nuevo: enlaces, formularios, correos, pixels, cabeceras (`docs/08`, QA final).
10. Recién entonces, enviar el dominio a la revisión de los socios de pago.
