# 06 · Seguridad y auditoría

Walle es una fintech: su sitio será revisado por equipos de cumplimiento y es un objetivo natural de phishing y spam. La seguridad se diseña desde la fase 1 y se audita al final.

## Requisitos de implementación

### Cabeceras HTTP (todas las respuestas)
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (solo producción).
- **Content-Security-Policy** generada a partir de las integraciones activas: `default-src 'self'`; `script-src` sin `'unsafe-inline'` ni `'unsafe-eval'` en producción (nonce + `'strict-dynamic'`, o hashes/SRI si se mantiene el renderizado estático; documentar la decisión y su costo de rendimiento en `DECISIONS.md`); `object-src 'none'`; `base-uri 'self'`; `form-action 'self'`; `frame-ancestors 'none'`; `frame-src` solo Turnstile y lo estrictamente necesario; `img-src` con Supabase Storage y los dominios de pixels activos; `connect-src` con Supabase y los endpoints de medición activos; `upgrade-insecure-requests`. CSP más estricta aún en `/admin` (sin terceros salvo Supabase y Turnstile).
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictiva (cámara, micrófono, geolocalización, pagos, USB… desactivados), `Cross-Origin-Opener-Policy: same-origin`.
- Sin cabecera `X-Powered-By` (`poweredByHeader: false`).
- Objetivo: **A+** en Mozilla HTTP Observatory y **A** o superior en securityheaders.com.

### Formularios y API
- Validación zod en servidor (la del cliente es solo UX); longitudes máximas; normalización de email y teléfono.
- **Turnstile** verificado en servidor (incluye comprobación de `hostname` y `action`), **honeypot** oculto y tiempo mínimo de llenado (> 2 s).
- **Límite de tasa** por IP hasheada (con `IP_HASH_SALT`) y por email: p. ej. 5 envíos por hora por IP, 3 por día por email, con `rate_limit_hits` en Supabase. Respuesta 429 con mensaje claro. Evaluar además una regla de rate limiting en el Firewall de Vercel.
- Las Server Actions solo aceptan su origen (comprobación de `Origin` que Next hace por defecto; configurar `serverActions.allowedOrigins` cuando exista el dominio).
- `/api/track` y `/api/cron/*`: métodos permitidos explícitos, cuerpo validado, cron protegido con `Authorization: Bearer ${CRON_SECRET}` comparado en tiempo constante.
- Correos: escapar todo dato del usuario en las plantillas; nunca usar el email del lead como remitente (solo `reply-to`).
- Mensajes de error genéricos hacia afuera; detalle solo en logs del servidor, sin datos personales.

### Autenticación y admin
- Ver `docs/04`: invitación, MFA obligatoria (`aal2`), verificación en servidor en cada acción, roles, auditoría.
- Supabase Auth: registro desactivado, URL del sitio y URLs de redirección restringidas a los dominios reales, CAPTCHA (Turnstile) activo, límites de tasa por defecto revisados, plantillas de correo de Auth con la marca.
- Las cookies de sesión son `httpOnly`, `secure`, `sameSite=lax`.

### Datos
- RLS en todas las tablas y advisors de Supabase en verde.
- Minimización: solo los campos del formulario; IP solo como hash; sin datos de tarjeta jamás.
- Retención: leads `spam` se borran a los 30 días; `heartbeat` y `rate_limit_hits` se purgan a los 30 días (tarea del cron).
- La clave secreta de Supabase solo en `lib/supabase/admin.ts` con `import "server-only"`; prohibido en componentes cliente (verificarlo con búsqueda en el bundle de cliente tras el build).
- Markdown (artículos, legales, FAQs) renderizado con sanitización (`rehype-sanitize`), sin HTML crudo; enlaces externos con `rel="noopener noreferrer"`.
- Uploads: solo imágenes raster, verificación del tipo real (magic bytes), máximo 5 MB, nombre UUID, sin SVG.

### Cadena de suministro y repositorio
- Repositorio **privado**. Rama `main` protegida (PR + CI en verde para fusionar).
- **Dependabot** (npm y GitHub Actions) y **CodeQL** activados; `npm audit --omit=dev` sin vulnerabilidades altas o críticas; `npm audit signatures`.
- Escaneo de secretos (secret scanning de GitHub + `gitleaks` en CI). `.env*` en `.gitignore` excepto `.env.example`.
- GitHub Actions con permisos mínimos (`permissions: contents: read`) y acciones fijadas a SHA.
- Dependencias mínimas: cada paquete nuevo se justifica en `DECISIONS.md`.

### Plataforma
- Vercel: producción **pública** (sin Deployment Protection en producción; es requisito de la revisión de los socios), previews protegidas; variables separadas por entorno; Firewall con reglas básicas (bloquear rutas típicas de escaneo como `/wp-admin`, `/.env`, `/.git`).
- `/.well-known/security.txt` (RFC 9116) con `Contact: mailto:security@walleflow.com`, `Expires`, `Preferred-Languages: en, es`, `Policy` → `/security`.

## Auditoría final → `docs/SECURITY_AUDIT.md`

La realiza un **subagente revisor independiente** (y, si está disponible en Claude Code, también el comando `/security-review`). Debe ejecutar las verificaciones, no solo leer código.

Checklist mínimo:
1. Mapeo OWASP Top 10 (2021/2025) y OWASP ASVS nivel 1 sobre el sitio y el admin.
2. Cabeceras y CSP en producción/preview con `curl -I` y Observatory; sin errores de CSP en consola en ninguna página.
3. RLS: pruebas reales con la clave publicable (intentar leer `leads`, borradores, `profiles`, escribir en cualquier tabla: todo debe fallar) y advisors de Supabase sin alertas.
4. Admin: acceso sin sesión, con sesión `aal1`, con rol `editor` a funciones de `admin`, llamadas directas a Server Actions sin sesión: todo debe fallar.
5. Formulario: envío sin Turnstile, con honeypot lleno, por encima del límite de tasa, con cargas maliciosas (XSS en todos los campos, cadenas enormes, Unicode raro): todo rechazado o neutralizado; la notificación por correo no ejecuta HTML inyectado.
6. Cron y `/api/track`: sin secreto → 401; métodos no permitidos → 405.
7. Bundle de cliente sin secretos (`grep` de `sb_secret`, `service_role`, `RESEND`, tokens de CAPI en `.next/static`).
8. Dependencias: `npm audit`, licencias, paquetes abandonados.
9. Uploads: archivo no imagen renombrado a `.png`, SVG, > 5 MB: rechazados.
10. Privacidad: ningún pixel ni cookie no necesaria antes del consentimiento (verificar con Playwright inspeccionando peticiones y cookies); GPC respetado.
11. Errores: páginas 404/500 sin trazas; logs sin datos personales.
12. Configuración de Supabase Auth, Vercel y GitHub según esta lista.

Formato del informe: resumen ejecutivo; tabla de hallazgos (ID, severidad Crítica/Alta/Media/Baja/Informativa, componente, descripción, evidencia, corrección, estado); lo verificado sin hallazgos; riesgos aceptados con justificación; acciones manuales que debe hacer el equipo (p. ej., activar MFA en las cuentas de GitHub, Vercel y Supabase de cada socio). Todos los hallazgos críticos y altos se corrigen y se re-verifican antes del despliegue final.
