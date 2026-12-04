# Auditoría de seguridad · walle-web

| Campo | Valor |
|---|---|
| Fecha | 2026-12-04 (primera pasada, 06:05–06:40 hora local) |
| Auditor | Subagente revisor independiente (no escribió el código auditado) |
| Commit auditado | `92b7618` (rama `phase/03-site`). **El árbol tenía trabajo sin commitear de las fases 3, 5 y 7** (≈110 rutas modificadas o nuevas según `git status`); se auditó el árbol de trabajo tal como estaba. Los archivos de consentimiento, medición, landings y `src/proxy.ts`, que otro agente seguía tocando, se leyeron al final, hacia las 06:18, sobre `92b7618` más los cambios sin commitear de ese momento. |
| Alcance | Sitio público (`src/app/[locale]/(site)`, `(campaign)`), panel `/admin`, Server Actions, Route Handlers (`/api/track`, `/api/cron/heartbeat`, `/api/admin/*`), proxy, cabeceras, CSP, Supabase (RLS, privilegios, funciones, Storage, ajustes de Auth visibles), correos, CI y cadena de suministro, repositorio de GitHub. |
| Referencia | `docs/06-seguridad.md` (checklist), `docs/04-admin-cms.md`, `docs/05-seo-y-pauta.md`, `CLAUDE.md`, `docs/DECISIONS.md` |

## Método

- **Estático**: lectura de todo el código de servidor, guardas, migraciones, CSP y plantillas. Se enumeró cada Server Action y cada Route Handler.
- **Base de datos (proyecto `ymnywmsyeujxyyvfvlla`, solo lectura)**: advisors de seguridad y rendimiento; `pg_class`/`has_table_privilege` (RLS y privilegios de `anon`/`authenticated` por tabla); `pg_policies`; `pg_proc` (`prosecdef`, `proconfig`, `EXECUTE`); `storage.buckets`. Ninguna sentencia de escritura ni DDL por SQL.
- **Pruebas de RLS**: `npm run test:db` (67/67 en verde: `anon` no lee ni escribe tablas privadas ni borradores). Además, el script propio `scratchpad/audit/rls-staff.mjs` creó un usuario `editor` temporal, probó con sesión `aal1` y luego `aal2` (lectura de tablas privadas, autoescalada de rol, inserción en `audit_log`, `publish_legal_document`, subida de HTML a Storage) y lo borró al terminar.
- **Dinámico**: build propio (`NEXT_DIST_DIR=.next-audit`, puerto 3900). `curl -I` de Home, una página interior, `/es`, `/admin/login`, `/admin`, `/admin/leads`, rutas API, un estático y un 404. Métodos y autenticación de `/api/track`, `/api/cron/heartbeat`, `/api/admin/*`. Suites e2e `contact-form` y `admin-panel` contra ese servidor (14/14 en verde). Script Playwright propio para el formulario (cargas XSS, reenvío de la Server Action sin `Origin`, con `Origin` ajeno, nombre de 50 000 caracteres, token falsificado, `event_id` repetido, carácter NUL) y otro de privacidad (peticiones a terceros y cookies antes de elegir, mensajes de CSP en consola). Grep del bundle de cliente (`.next-audit/static`) por nombres **y por los valores reales** de los secretos (comparación en memoria, sin imprimirlos). Unidades de seguridad (110 pruebas en 11 archivos).
- **Cadena de suministro**: `npm audit --omit=dev`, `npm audit`, `npm audit signatures`; escaneo de `git log -p --all` buscando patrones de clave; revisión de los workflows; `gh api` para la visibilidad del repositorio, la protección de `main` y los ajustes de seguridad.

### Lo que no se pudo probar

- **Producción y preview en Vercel**: no hay despliegue que probar; las cabeceras se verificaron sobre `next start` local. Observatory y securityheaders.com no se ejecutaron.
- **Turnstile y Resend**: no están configurados en `.env.local` (de los secretos opcionales, solo existen `SUPABASE_SECRET_KEY`, `CRON_SECRET` e `IP_HASH_SALT`). No se probó la verificación real de Turnstile ni el envío de correos; el escape de las plantillas se verificó con código y pruebas unitarias.
- **Píxeles antes del consentimiento con IDs simulados**: la anulación de pruebas exige compilar con `NEXT_PUBLIC_WALLE_TEST_OVERRIDES=1` y el build de auditoría no la llevaba. Se verificó con la configuración real (todas las integraciones apagadas) y leyendo el código.
- **Ajustes del panel de Supabase Auth** (URL del sitio, redirecciones, CAPTCHA, límites, plantillas, longitud mínima de contraseña): solo son visibles los campos públicos de `/auth/v1/settings`.
- **Suplantación de IP en Vercel** (`x-real-ip`/`x-forwarded-for`): depende de la plataforma; en local la cabecera es del cliente.
- **CSP con nonce**: la CSP está en `Report-Only` por diseño. Su estado queda **pendiente de re-verificación** cuando pase a aplicarse.

## Resumen ejecutivo

No hay hallazgos críticos. La base es sólida:

- RLS y privilegios de tabla son correctos y se comprobaron con usuarios reales (`anon`, `aal1`, `editor aal2`).
- Toda Server Action y todo Route Handler del admin exige `requireStaff` con `aal2` antes de tocar datos.
- El formulario de leads rechaza orígenes ajenos, tokens falsificados y entradas fuera de rango.
- Correos, CSV, Markdown y JSON-LD escapan o sanean correctamente.
- No hay secretos en el bundle de cliente ni en el historial de git, y `npm audit` está en 0.

El hallazgo **alto** es de configuración: **el repositorio de GitHub es público**, contra `docs/06`. Expone el brief interno y `CLAUDE.md`, que nombran al proveedor de pagos (regla 1 de `CLAUDE.md`), y las decisiones que describen los riesgos aceptados.

Los **medios** son:

- El registro público sigue abierto en Supabase Auth.
- La CSP aún no protege: `Report-Only` y `'unsafe-inline'`.
- No hay ninguna protección anti-framing aplicada en `/admin`.
- El formulario funciona sin CAPTCHA y envía una respuesta automática con un nombre controlado por el remitente a cualquier dirección, lo que permite usarlo como relé de spam o phishing.

Recuento: **Crítico 0 · Alto 1 · Medio 4 · Bajo 8 · Informativo 8.**

## Rúbrica de severidad

Severidad = explotabilidad × impacto.

- **Crítico**: explotable sin autenticación, con acceso a datos personales o control del admin.
- **Alto**: explotable de forma trivial con impacto relevante (confidencialidad del negocio, cumplimiento, toma de cuentas), o que bloquea un requisito explícito de despliegue.
- **Medio**: explotable con condiciones (interacción de la víctima, configuración pendiente) o defensa en profundidad ausente con impacto moderado.
- **Bajo**: requiere un usuario interno (staff) o tiene impacto limitado (integridad menor, abuso acotado).
- **Informativo**: buena práctica o riesgo aceptado documentado, sin vulnerabilidad explotable hoy.

## Hallazgos

| ID | Severidad | Componente | Archivo:línea | Descripción | Evidencia | Corrección recomendada | Estado |
|---|---|---|---|---|---|---|---|
| SA-001 | **Alto** | Repositorio GitHub | `WalleFlow/WEBSITE_walleFlow` (configuración) | El repositorio es **público**; `docs/06` exige que sea privado. Cualquiera puede leer: (a) `CLAUDE.md`, `README.md`, `PROMPT_INICIAL.md`, `docs/00-brief.md` y `docs/08`, que nombran al proveedor de pagos, contra la regla 1 de `CLAUDE.md` (un revisor KYB o un competidor lo encuentra al buscar la marca); (b) `docs/DECISIONS.md` y `docs/06`, que describen los controles y los riesgos aceptados (p. ej., D-017: sin Turnstile mientras falte la clave), un mapa útil para un atacante; (c) correos internos `@walleflow.com` en `docs/`. No se encontraron secretos en el historial. | `gh repo view … --json visibility` → `"visibility":"PUBLIC"`; `git grep -il <proveedor> HEAD` → 5 archivos (`CLAUDE.md`, `PROMPT_INICIAL.md`, `README.md`, `docs/00-brief.md`, `docs/08-fases-y-qa.md`). | El propietario debe pasar el repositorio a **privado** de inmediato (Settings → General → Danger Zone). Hay que asumir que el contenido ya pudo copiarse (lleva público desde 2026-12-04T00:09Z): conviene revisar si algo de `docs/` debe considerarse divulgado. | Abierto |
| SA-002 | Medio | Supabase Auth | Panel de Supabase (Auth → Sign In / Providers) | El **registro público está habilitado**. Cualquiera con la clave publicable (pública) puede crear una cuenta con `POST /auth/v1/signup` y, tras confirmar su correo, obtener una sesión `authenticated`. RLS hoy la deja sin acceso a nada (todas las políticas exigen `is_staff()`/`is_admin()`), pero: (1) incumple `docs/04` y `docs/06` ("registro desactivado"); (2) rompe la defensa en profundidad: cualquier política futura escrita `to authenticated` sin comprobación de rol quedaría expuesta a desconocidos; (3) permite enviar correos de confirmación del proyecto a direcciones arbitrarias y agotar la cuota de correo de Auth, lo que bloquearía las invitaciones y recuperaciones del equipo. | `GET /auth/v1/settings` (clave publicable) → `"disable_signup":false`, `"mailer_autoconfirm":false`, `external: ["email"]`. | Desactivar "Allow new users to sign up" en Supabase Auth. Las invitaciones (`inviteUserByEmail` con la clave secreta) siguen funcionando. Revisar después `auth.users` por cuentas sin perfil. | Abierto |
| SA-003 | Medio | CSP (sitio y admin) | `src/lib/security/csp.ts:102`, `:126`, `:149`; `src/proxy.ts:41`, `:116` | La CSP se envía como `Content-Security-Policy-Report-Only` (no bloquea nada), con `script-src 'self' 'unsafe-inline'` también en `/admin`, sin `upgrade-insecure-requests` y sin `report-to`/`report-uri`, así que los informes solo aparecen en la consola de quien navega. Hoy no hay mitigación de XSS por CSP en ninguna página. **Pendiente de re-verificación** tras el paso previsto a CSP con nonce y `'strict-dynamic'` (D-010, D-089). El constructor es correcto en lo demás: solo añade hosts fijos de una tabla, nunca valores de la base de datos, y los IDs de las integraciones están limitados a `[A-Za-z0-9_-]` (`src/content/schema/settings.ts:7-11`). | `curl -sI /` y `/admin/login` → `content-security-policy-report-only: default-src 'self'; script-src 'self' 'unsafe-inline'; …`; ninguna cabecera `Content-Security-Policy`. | Pasar a `Content-Security-Policy` con nonce por petición y `'strict-dynamic'`, sin `'unsafe-inline'` en `script-src` (en `/admin` primero, donde el renderizado ya es dinámico); añadir `upgrade-insecure-requests` y un endpoint `report-to`. Volver a ejecutar esta auditoría de cabeceras. | Abierto |
| SA-004 | Medio | Cabeceras / admin | `next.config.ts:31-44`; `src/lib/security/csp.ts:125` | **Sin protección anti-framing aplicada**: no hay `X-Frame-Options` y `frame-ancestors 'none'` solo existe dentro de la CSP Report-Only, que los navegadores no aplican. Un sitio malicioso puede enmarcar `/admin/*` con la sesión del staff y provocar clics (clickjacking) sobre "Eliminar lead", "Revalidar todo", cambios de rol, etc. | `curl -sI http://localhost:3900/admin/login` → sin `X-Frame-Options` ni `Content-Security-Policy`. | Añadir ya `X-Frame-Options: DENY` en `securityHeaders` (independiente del calendario de la CSP) y mantener `frame-ancestors 'none'` en la CSP aplicada. | Abierto |
| SA-005 | Medio | Formulario de leads / correo | `src/app/actions/lead.ts:147-148`, `:255-276`; `src/lib/email/templates.ts:105-110`; D-017, D-043 | Turnstile **solo se exige si existen sus claves** (D-017) y la respuesta automática se envía a **cualquier dirección** escrita en el formulario, con el primer "nombre" del remitente (hasta 100 caracteres sin espacios, p. ej., un dominio o URL) dentro de un correo con la marca Walle y el remitente `EMAIL_FROM`. Sin CAPTCHA, un script (la Server Action `beginLead` emite el token de tiempo a cualquiera y basta esperar 2 s) puede usar el sitio como **relé de spam o phishing** y dañar la reputación del dominio de envío, lo que afectaría la revisión de los socios. Los límites (3/día por correo de destino, 5/h por IP completa) no frenan rotar destinatarios ni direcciones IPv6. El escape HTML y de cabeceras es correcto: no hay inyección de HTML ni de cabeceras. | Lectura de código; dinámico: el envío con `<img src=x onerror=…>` y `"'\`=` se guarda literal y se responde éxito (no hay Turnstile en el entorno). La plantilla inserta `firstNameOf(data.name)` en el saludo. | (1) En producción (`VERCEL_ENV=production`), **fallar cerrado** si faltan las claves de Turnstile, o no enviar la respuesta automática mientras Turnstile no esté activo; (2) quitar el nombre del remitente de la respuesta automática (saludo genérico) o limitarlo a letras; (3) tope global de respuestas automáticas por hora; (4) regla de rate limiting en el Firewall de Vercel para el POST de `/contact` y `/lp/*`. | Abierto |
| SA-006 | Bajo | RLS `lead_notes` | `supabase/migrations/20261204081621_row_level_security.sql:190-191` | `lead_notes_update` permite a **cualquier** staff (`editor` incluido) modificar notas ajenas y cambiar la columna `author` (con `WITH CHECK` solo de `is_staff()`). Con su propio JWT, un editor puede reescribir el historial y atribuírselo a otro. La auditoría de `lead_notes` solo guarda `lead_id`, no el contenido anterior. | `pg_policies`: `lead_notes_update … qual: is_staff() with_check: is_staff()`. | Política `using (author = auth.uid())` y `with check (author = auth.uid())`, o quitar el `UPDATE` (las notas como historial inmutable) dejando `DELETE` solo para admin. | Abierto |
| SA-007 | Bajo | RLS `leads` | `…row_level_security.sql:178-179`; `supabase/migrations/20261204081555_roles_publish_audit.sql` (`audit_row`) | `leads_update` permite a un editor cambiar **cualquier columna** de un lead (correo, consentimientos, `ip_hash`, UTM) llamando a PostgREST con su propio JWT, sin pasar por la app. El trigger de auditoría solo registra `status` y `assigned_to`, así que esa manipulación no deja rastro. | `pg_policies` y `has_table_privilege('authenticated', …, 'UPDATE')` = true en todas las columnas. | `REVOKE UPDATE ON public.leads FROM authenticated; GRANT UPDATE (status, assigned_to, updated_at) ON public.leads TO authenticated;` | Abierto |
| SA-008 | Bajo | Validación del lead | `src/lib/validation/lead.ts:64-99` | Los campos de texto no eliminan caracteres de control. Un **NUL (U+0000)** en el mensaje hace fallar el `INSERT` (Postgres `22P05`): el visitante ve el error genérico y el lead se pierde. También se aceptan controles de bidireccionalidad (U+202E), que permiten falsear cómo se ve un nombre en el admin y en el correo interno. | Dinámico: mensaje con `\u0000` → "We couldn't send your request…"; log del servidor `[lead] insert failed { code: '22P05' }`. | `.transform(v => v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g, ''))` en `name`, `company` y `message` (conservando `\n` en el mensaje). | Abierto |
| SA-009 | Bajo | Límite de tasa | `src/lib/security/rate-limit.ts:35-58`; `src/lib/security/client-ip.ts:5-15` | El límite cuenta y luego inserta (no es atómico): una ráfaga concurrente supera el límite. La clave por IP usa la dirección completa: una sola máquina con un `/64` IPv6 tiene un cubo nuevo por dirección. Falla abierto si la tabla no responde (D-041, documentado). | Lectura de código. | Función SQL que inserte y cuente en una transacción (`pg_advisory_xact_lock` por clave) y agrupar IPv6 por `/64`. Complementar con el Firewall de Vercel (SA-005). | Abierto |
| SA-010 | Bajo | `/api/track` | `src/lib/tracking/track-handler.ts:132`, `:206-213` | Quien conozca un `event_id` de un lead de menos de 2 h y envíe una cookie `walle_consent` forjada con `marketing:true` (y la cabecera `Origin` correcta, trivial fuera del navegador) recibe `user_data` con el **SHA-256 del correo y del teléfono** del lead. Ese hash es reversible por diccionario. Además, la primera llamada consume el "una vez por evento" y la conversión legítima se pierde. El `event_id` se comparte con las plataformas de píxeles. | Lectura de código; la ruta responde `202 {"forwarded":0}` sin consentimiento (verificado). | Vincular `/api/track` al navegador que envió el lead: una cookie `httpOnly` firmada (HMAC) que fija `submitLead` con el `event_id`. O no devolver `user_data` y calcular las conversiones mejoradas en el navegador con los valores que el propio visitante acaba de escribir. | Abierto |
| SA-011 | Bajo | Medios / Storage | `src/app/admin/(protected)/medios/actions.ts:17-27`; D-065 | Una URL firmada emitida y no finalizada deja en el bucket público un objeto **no validado por bytes mágicos** (el bucket solo valida el `Content-Type` declarado y el tamaño). Requiere staff `aal2`; con `nosniff` el riesgo es bajo, pero el bucket puede alojar contenido arbitrario bajo el dominio de Supabase del proyecto. | Bucket: `public=true`, `file_size_limit=5242880`, tipos `png/jpeg/webp/avif`; prueba: subida con `text/html` → `415` (MIME declarado). | Tarea programada que borre objetos de `media` sin fila en `public.media` con más de 1 h, o subir a un bucket privado temporal y mover tras validar. | Abierto |
| SA-012 | Bajo | Auth admin | `src/app/admin/auth/signout/route.ts:13-15` | El cierre de sesión forzado acepta `GET` sin protección CSRF: cualquier página puede cerrar la sesión de un miembro del staff (`<img src="/admin/auth/signout">`). Impacto: molestia. | `curl /admin/auth/signout?reason=inactive` → `303` y `signOut`. | Exigir `POST` con comprobación de `Origin` o `Sec-Fetch-Site: same-origin`, y hacer que las guardas redirijan a una página que publique el formulario. | Abierto |
| SA-013 | Bajo | GitHub | Configuración del repositorio | `main` **sin protección de rama**: cualquier push con acceso de escritura llega a producción sin PR ni CI, contra `docs/06`. Las actualizaciones de seguridad de Dependabot están **desactivadas** (el archivo `dependabot.yml` solo cubre versiones). | `gh api repos/…/branches/main/protection` → `404 Branch not protected`; `security_and_analysis.dependabot_security_updates = disabled`. | Proteger `main` (PR obligatorio + checks `CI`, `Gitleaks` y `CodeQL`), activar Dependabot security updates. | Abierto |
| SA-014 | Informativo | CSP con GTM | `src/lib/security/csp.ts:16-21` | Con GTM activo, `script-src` permite `www.googletagmanager.com`. Quien controle el contenedor de GTM puede ejecutar cualquier script en el sitio: es un bypass conocido de CSP. | Lectura de código. | Restringir la edición del contenedor GTM a los socios con MFA y preferir los adaptadores directos cuando sea posible. | Abierto |
| SA-015 | Informativo | Server Actions | `next.config.ts` (sin `experimental.serverActions.allowedOrigins`) | Next aplica su comprobación de `Origin` contra `Host`/`x-forwarded-host` por defecto y el formulario añade la suya. Verificado: `Origin` ajeno → 500 de Next, sin `Origin` → `verification`. Falta fijar `allowedOrigins` cuando exista el dominio definitivo (`docs/06`). | Script `lead-probe.mjs`. | Configurar `serverActions.allowedOrigins` con el dominio de producción. | Abierto |
| SA-016 | Informativo | Redirecciones | `src/lib/seo/redirects.ts:61-66` | Los editores pueden crear redirecciones a **cualquier URL https externa** desde cualquier ruta pública no reservada (incluida `/contact`). La validación de destino es correcta (sin `//`, `/\`, credenciales ni controles; bucles y cadenas acotados), pero un editor comprometido puede desviar el tráfico de pago a un dominio de phishing. | Lectura de código y pruebas unitarias en verde. | Exigir rol `admin` (o una lista de dominios permitidos) para destinos externos. | Abierto |
| SA-017 | Informativo | Retención | `src/lib/security/heartbeat.ts:55` | Los leads `spam` se borran por `created_at` > 30 días, no por la fecha en que se marcaron: un lead antiguo marcado hoy como spam se borra en la siguiente ejecución, sin margen para deshacer. | Lectura de código. | Guardar `status_changed_at` y purgar por esa fecha. | Abierto |
| SA-018 | Informativo | CSP / consola | Dependencia `zod` (cliente) | En `/contact` y `/admin/login` la CSP Report-Only registra "Evaluating a string as JavaScript violates … 'unsafe-eval'" (la detección de JIT de zod 4). Con la CSP aplicada seguirá apareciendo un error en consola, y `docs/06` pide "sin errores de CSP en consola". | Script `privacy.mjs`: 1 informe en cada una de esas dos páginas. | `z.config({ jitless: true })` en el punto de entrada del cliente. | Abierto |
| SA-019 | Informativo | RLS `private_settings` | `…row_level_security.sql:67-68`; D-016 | Los editores pueden leer `private_settings` (destinatarios de leads). Es coherente con D-016, pero `docs/04` no lo lista; impacto mínimo. | Prueba `editor aal2` → `read_private_settings: rows:1`. | Aceptable; documentarlo en `docs/04` o restringirlo a `is_admin()`. | Abierto |
| SA-020 | Informativo | MFA y enlaces | `src/lib/auth/actions.ts:135-157`, `:201-226` | (a) Un miembro del staff que aún no enroló TOTP puede ser "enrolado" por quien conozca su contraseña (primer factor = confianza al primer uso). (b) La variante `tokens` de `completeEmailLink` fija cualquier sesión válida que se le pase (CSRF de inicio de sesión; solo útil a otro miembro del staff). | Lectura de código. | Enrolar a los tres socios de inmediato; preferir plantillas `token_hash` y retirar la variante `tokens` cuando se configuren. | Abierto |
| SA-021 | Informativo | Cabeceras | Respuestas de `next start` | `NEXT_LOCALE` sin `Secure` (no es sensible). El HSTS se emite también en local (`NODE_ENV=production`); es inocuo. | `curl -sI /es`. | Ninguna obligatoria. | Abierto |

### Tabla de guardas del admin (verificada por lectura y por e2e)

Todas las acciones del admin pasan por `runStaffAction` (`src/lib/admin/action.ts:202-236`), que llama a `requireStaff({ aal: 'aal2', ...requirement })` **antes** de validar la entrada o tocar datos. Las consultas usan la sesión del usuario, así que RLS aplica como cuarta capa.

| Archivo | Acción / handler | Guarda | Rol |
|---|---|---|---|
| `admin/(protected)/configuracion/actions.ts` | `saveSettings` | `runStaffAction` aal2 | admin |
| `admin/(protected)/medicion/actions.ts` | `saveTracking` | `runStaffAction` aal2 | admin |
| `admin/(protected)/legales/actions.ts` | `publishLegalVersion` | `runStaffAction` aal2 (+ `is_admin()` en la función SQL y RLS) | admin |
| `admin/(protected)/usuarios/actions.ts` | `inviteUser`, `updateUserRole`, `setUserActive`, `resetUserMfa` | `runStaffAction` aal2 (+ "no a uno mismo") | admin |
| `admin/(protected)/sistema/actions.ts` | `revalidateAll` | `runStaffAction` aal2 | admin |
| `admin/(protected)/leads/actions.ts` | `updateLead`, `addLeadNote` / `deleteLead` | `runStaffAction` aal2 | editor / admin |
| `admin/(protected)/contenido/actions.ts` | `saveSectionDraft`, `publishSection`, `discardSectionDraft` | `runStaffAction` aal2 | editor |
| `admin/(protected)/faqs/actions.ts` | `saveFaq`, `reorderFaqs`, `deleteFaq` | `runStaffAction` aal2 | editor |
| `admin/(protected)/landings/actions.ts` | `saveLanding`, `deleteLanding` | `runStaffAction` aal2 | editor |
| `admin/(protected)/recursos/actions.ts` | `savePost`, `deletePost` | `runStaffAction` aal2 | editor |
| `admin/(protected)/seo/actions.ts` | `saveSeo`, `createRedirect`, `toggleRedirect`, `deleteRedirect` | `runStaffAction` aal2 | editor |
| `admin/(protected)/medios/actions.ts` | `createUploadSlot`, `finalizeUpload`, `updateMediaAlt`, `deleteMedia` | `runStaffAction` aal2 | editor |
| `lib/auth/actions.ts` | `signIn`, `requestPasswordRecovery`, `completeEmailLink` | Sin sesión por definición. Verifican perfil staff activo tras autenticar y cierran la sesión si no lo es. | — |
| `lib/auth/actions.ts` | `setPassword`, `startTotpEnrollment`, `verifyTotpEnrollment`, `verifyTotpChallenge` | `requireStaff({ aal: 'aal1' })`. `setPassword` exige `aal2` si ya hay factor TOTP. El enrolamiento se rechaza si ya hay un factor verificado. | staff |
| `lib/auth/actions.ts` | `signOut` | Cierra la sesión que traigan las cookies | — |
| `api/admin/leads/export/route.ts` | `GET` (otros métodos: 405) | `requireStaff({ role: 'editor', aal: 'aal2' })` | editor |
| `api/admin/preview/route.ts` | `GET` | `requireStaff({ role: 'editor', aal: 'aal2' })`; destino sacado de la tabla de rutas | editor |
| `api/admin/preview/exit/route.ts` | `POST` | Ninguna (solo desactiva Draft Mode; inocuo) | — |
| `admin/auth/signout/route.ts` | `GET` | Ninguna (ver SA-012) | — |

No falta ninguna guarda. Verificado dinámicamente:

- Sin sesión: el proxy responde `307` → `/admin/login`; el CSV responde `401` y la vista previa `401`.
- Con sesión `aal1`: el proxy redirige a `/admin/mfa` y el CSV responde `403`.
- Un `editor` que llama a la acción `revalidateAll` recibe `forbidden`, y los módulos solo para admin lo redirigen a `?acceso=denegado`.
- Por PostgREST directo, un `editor aal2` no puede autoasignarse `admin` (`0 filas`), insertar en `audit_log` (`42501`) ni publicar un documento legal (`42501`).

## Checklist de `docs/06-seguridad.md`

### Requisitos de implementación

| # | Requisito | Veredicto | Evidencia |
|---|---|---|---|
| 1 | HSTS `max-age=63072000; includeSubDomains; preload` (producción) | Cumple | `curl -sI /` en el build de producción. |
| 2 | CSP generada de las integraciones activas, sin `'unsafe-inline'`/`'unsafe-eval'` en `script-src`, `object-src 'none'`, `base-uri`, `form-action`, `frame-ancestors 'none'`, `frame-src` mínimo, `upgrade-insecure-requests` | Parcial | Directivas presentes y generadas por integración, pero en Report-Only, con `'unsafe-inline'` y sin `upgrade-insecure-requests` (SA-003). Pendiente de re-verificación. |
| 3 | CSP más estricta en `/admin` | Parcial | `buildAdminCsp` sin terceros salvo Supabase y Turnstile, pero misma debilidad (SA-003). |
| 4 | `nosniff`, `Referrer-Policy`, `Permissions-Policy` restrictiva, COOP `same-origin` | Cumple | `curl -sI` en 12 rutas. |
| 5 | Sin `X-Powered-By` | Cumple | `poweredByHeader: false` (`next.config.ts:50`); cabecera ausente. |
| 6 | Observatory A+ / securityheaders A | No verificable | Sin despliegue público; con la CSP en Report-Only y sin XFO no alcanzaría A+ (SA-003, SA-004). |
| 7 | zod en servidor, longitudes máximas, normalización de correo y teléfono | Cumple | `leadFieldsSchema`; nombre de 50 000 caracteres → `invalid`. Ver SA-008 (controles). |
| 8 | Turnstile en servidor (hostname y action), honeypot y tiempo mínimo > 2 s | Parcial | Honeypot y token HMAC (comparación en tiempo constante, ventana 2 s–2 h) verificados en e2e. Turnstile correcto en código, pero falla abierto sin claves (SA-005). |
| 9 | Límite por IP hasheada y por correo, 429 con mensaje claro, regla de Firewall de Vercel | Parcial | 5/h IP y 3/día correo con claves `sha256(sal+valor)`; e2e "rate limit" en verde. La Server Action devuelve `rateLimited` en el cuerpo (no hay 429 HTTP posible); no es atómico (SA-009); el Firewall no es verificable. |
| 10 | Server Actions solo de su origen; `allowedOrigins` con el dominio | Parcial | Origen ajeno → 500 y sin `Origin` → `verification` (verificado); falta `allowedOrigins` (SA-015). |
| 11 | `/api/track` y `/api/cron/*`: métodos explícitos, cuerpo validado, Bearer en tiempo constante | Cumple | `GET`/`PUT /api/track` → 405, sin `Origin` → 403, > 2 KB → 413, cuerpo inválido → 400; heartbeat sin o con secreto erróneo → 401, `POST`/`DELETE` → 405; `timingSafeEqual` sobre SHA-256 (`cron-auth.ts`). |
| 12 | Correos: escapar datos del usuario; el correo del lead solo como `reply-to` | Cumple | `escapeHtml`/`headerText` en `templates.ts`; `from` = `EMAIL_FROM`; pruebas unitarias en verde. Abuso de la respuesta automática: SA-005. |
| 13 | Errores genéricos hacia afuera; logs sin datos personales | Cumple | Respuestas `verification`/`generic`; logs con códigos (`[lead] insert failed { code }`); 404 sin trazas. |
| 14 | Invitación, MFA `aal2`, verificación en servidor en cada acción, roles, auditoría | Cumple | Tabla de guardas; e2e `admin-panel` 8/8; `is_staff()` exige `aal2` en `private.current_staff_role()`. |
| 15 | Supabase Auth: registro desactivado, URLs restringidas, CAPTCHA, límites, plantillas | No cumple | `disable_signup:false` (SA-002); el resto no es verificable (acciones del propietario). |
| 16 | Cookies de sesión `httpOnly`, `secure`, `sameSite=lax` | Cumple | `sessionCookieOptions` (`src/lib/auth/cookies.ts`) en `server.ts` y en el proxy; `secure` en producción. |
| 17 | RLS en todas las tablas; advisors en verde | Cumple | 16/16 tablas con `relrowsecurity=true` y políticas; advisor de seguridad: 0 avisos; rendimiento: solo `unused_index` (INFO, D-023). |
| 18 | Minimización, IP solo como hash, sin datos de tarjeta | Cumple | `ip_hash` salado; sin campos de tarjeta; `user_agent` recortado a 300 (previsto en `docs/04`). |
| 19 | Retención 30 días (spam, heartbeat, `rate_limit_hits`) | Cumple | `heartbeat.ts:55` (matiz en SA-017). |
| 20 | Clave secreta solo en `server-only`; bundle de cliente limpio | Cumple | `admin.ts` con `server-only`; grep de nombres y **valores** en `.next-audit/static` (68 archivos) y en 549 HTML/RSC prerenderizados: 0 coincidencias. |
| 21 | Markdown con `rehype-sanitize`, sin HTML crudo, enlaces externos `noopener noreferrer` | Cumple | `Markdown.tsx` y `MarkdownPreview.tsx`; único `dangerouslySetInnerHTML` = JSON-LD con escape de `< > &` U+2028/2029. |
| 22 | Uploads: raster, bytes mágicos, ≤ 5 MB, UUID, sin SVG | Cumple | `image.ts` + `finalizeUpload`; bucket con lista de MIME y 5 MB; `text/html` → 415. Matiz: SA-011. |
| 23 | Repositorio privado; `main` protegida | No cumple | Público (SA-001); sin protección (SA-013). |
| 24 | Dependabot y CodeQL; `npm audit --omit=dev` sin altas; `npm audit signatures` | Parcial | Workflows y `dependabot.yml` presentes; `npm audit` = 0 vulnerabilidades (producción y total); firmas: 543 verificadas, 154 atestaciones. Las actualizaciones de seguridad de Dependabot están desactivadas (SA-013). |
| 25 | Secret scanning + gitleaks; `.env*` ignorado salvo `.env.example` | Cumple | `secret_scanning` y `push_protection` activados; `gitleaks.yml`; `.gitignore:24-26`; historial sin secretos (solo una clave publicable ficticia en una prueba, en la lista permitida). |
| 26 | Actions con permisos mínimos y fijadas a SHA | Cumple | `permissions: contents: read` (`heartbeat.yml`: `{}`); todas las acciones con SHA y `persist-credentials: false`. |
| 27 | Dependencias mínimas justificadas | No verificable | No se auditó la justificación paquete a paquete. |
| 28 | Vercel: producción pública, previews protegidas, variables por entorno, Firewall | No verificable | Sin acceso al panel de Vercel (acciones del propietario). |
| 29 | `/.well-known/security.txt` RFC 9116 | Cumple | `200 text/plain`; `Contact`, `Expires` (+180 días, `revalidate` diario), `Preferred-Languages: en, es`, `Canonical`, `Policy` → `/security`. |

### Checklist de la auditoría final

| # | Verificación | Veredicto | Evidencia |
|---|---|---|---|
| 1 | OWASP Top 10 / ASVS L1 | Parcial | A01 (control de acceso): cumple (guardas + RLS). A02 (criptografía): cumple (HMAC, SHA-256 salado, HSTS). A03 (inyección): cumple (zod, PostgREST parametrizado, `sanitizeSearch`, escape en correos y CSV). A04 (diseño inseguro): SA-005. A05 (configuración): SA-001, SA-002, SA-003, SA-004. A06 (componentes): 0 vulnerabilidades. A07 (identificación): MFA obligatoria; límites en manos de Supabase. A08 (integridad): Actions fijadas a SHA y firmas npm. A09 (registro): auditoría por triggers, matices en SA-006 y SA-007. A10 (SSRF): sin URL controladas por el usuario en `fetch`. |
| 2 | Cabeceras y CSP con `curl -I` y Observatory; sin errores de CSP en consola | Parcial | `curl` hecho en local; Observatory no; informes de CSP en `/contact` y `/admin/login` (SA-018). |
| 3 | RLS con la clave publicable y advisors | Cumple | `npm run test:db` 67/67; advisors de seguridad: 0. |
| 4 | Admin sin sesión, `aal1`, `editor` sobre funciones de admin, Server Actions directas | Cumple | e2e `admin-panel` y script `rls-staff.mjs`. |
| 5 | Formulario sin Turnstile, honeypot, límite, XSS, cadenas enormes, Unicode raro; el correo no ejecuta HTML | Parcial | Honeypot, tiempo mínimo, límite, XSS (se guarda literal y React escapa), 50 000 caracteres rechazados. Sin Turnstile configurado no hay rechazo (SA-005); NUL rompe el insert (SA-008). |
| 6 | Cron y `/api/track`: sin secreto 401, métodos 405 | Cumple | Ver requisito 11. |
| 7 | Bundle sin secretos | Cumple | Ver requisito 20. |
| 8 | Dependencias: audit, licencias, abandonados | Parcial | audit y firmas en verde; licencias y paquetes abandonados no revisados. |
| 9 | Uploads: no imagen como `.png`, SVG, > 5 MB rechazados | Cumple | `finalizeUpload` valida bytes mágicos y tamaño y borra el objeto (pruebas `admin-image`); el bucket rechaza MIME no raster (`415` verificado) y > 5 MB (`file_size_limit`). |
| 10 | Privacidad: ningún píxel ni cookie no necesaria antes del consentimiento; GPC | Cumple (con integraciones apagadas) | Playwright en `/`, `/es`, `/contact` y `/how-it-works`: 0 hosts de terceros y solo `NEXT_LOCALE`. Código: `TrackingScripts` no inyecta nada sin elección; `walle_attr` solo con consentimiento; GPC fuerza `marketing:false` y `/api/track` lo respeta. No se probó con IDs simulados. |
| 11 | Errores 404/500 sin trazas; logs sin datos personales | Cumple | 404 HTML genérico; logs de `[lead]`/`[admin]`/`[track]` solo con códigos. |
| 12 | Configuración de Supabase Auth, Vercel y GitHub | No cumple | SA-001, SA-002, SA-013; Vercel no verificable. |

## Verificado sin hallazgos

- **Secretos**: `SUPABASE_SECRET_KEY` solo en `src/lib/supabase/admin.ts` (`server-only`). Las demás claves se leen en Server Actions, Route Handlers o módulos `server-only`. Los `NEXT_PUBLIC_*` son solo URL del sitio, URL y clave publicable de Supabase, clave de sitio de Turnstile, `VERCEL_ENV` y el indicador de pruebas.
- **Anulación de pruebas `walle_test_tracking`**: solo se aplica con `NEXT_PUBLIC_WALLE_TEST_OVERRIDES === '1'` **y** `VERCEL_ENV !== 'production'` **y** `NEXT_PUBLIC_VERCEL_ENV !== 'production'` (`src/lib/tracking/config.ts:119-125`). Vercel fija `VERCEL_ENV=production` en build y en ejecución de producción, así que un despliegue de producción no puede activarla aunque alguien defina el indicador. En previews sí podría, si el indicador se define allí (impacto: solo CSP e IDs de prueba validados por zod).
- **Cookies**: `walle_consent` y `walle_attr` (`SameSite=Lax`, `Secure` en HTTPS) y `walle_geo` (sesión). Su manipulación solo cambia la medición del propio visitante; el servidor no confía en ellas para nada sensible, salvo SA-010.
- **Funciones SQL**: `is_staff`/`is_admin`/`publish_*` son `SECURITY INVOKER` con `search_path=''`. `private.current_staff_role()` y `audit_row()` son `SECURITY DEFINER` con `search_path=''`, sin `EXECUTE` para `anon`, y `audit_row` tampoco para `authenticated`. `audit_log` no tiene políticas de escritura (inmutable para el staff; inserción probada → `42501`). `anon` no tiene privilegio alguno sobre las 7 tablas privadas ni `TRUNCATE`.
- **Borradores**: `content_sections`, `faqs`, `landing_pages`, `posts` y `legal_documents` solo exponen a `anon` filas publicadas o vigentes (`test:db`). Draft Mode solo superpone borradores con una sesión `aal2` y RLS de staff.
- **Redirecciones del proxy**: sin redirección abierta por URL (el destino sale de la BD validado), rutas reservadas protegidas, bucles y cadenas de más de 5 saltos descartados. La vista previa redirige solo a la tabla de rutas; `safeAdminNext` solo acepta `/admin…` sin `//`.
- **CSV**: celdas entre comillas, prefijo `'` ante `= + - @ \t \r` (también tras espacios), BOM, `Cache-Control: private, no-store`, `nosniff`, solo `GET`.
- **`/admin`**: `Cache-Control: private, no-store` y `X-Robots-Tag: noindex, nofollow` en todas sus respuestas; `robots.txt` excluye `/admin` y `/api/`.
- **Contenido de la BD**: cada fetcher valida con zod al leer (respaldo por defecto); las URL de redes sociales son solo `https`; los IDs de píxel están limitados a `[A-Za-z0-9_-]`.
- **Cumplimiento de contenido**: grep de proveedores, bancos, redes de tarjeta y billeteras en `src/`, `supabase/` y `scripts/` → 0 coincidencias (solo nombres de iconos de `lucide`). Las menciones están fuera del código, en documentos del repositorio público (SA-001).

## Riesgos aceptados (decisiones del equipo) y su lectura

| Decisión | Riesgo | Lectura del auditor |
|---|---|---|
| D-010 / D-089 | CSP en Report-Only con `'unsafe-inline'` | Temporal; se reporta igualmente (SA-003, SA-004) porque hoy no protege. |
| D-017 | Turnstile y Resend opcionales | Aceptable antes del lanzamiento, **no en producción** sin un plan alternativo (SA-005). |
| D-041 | Límite de tasa que falla abierto | Aceptable con Turnstile activo; débil sin él (SA-009). |
| D-065 | Objetos huérfanos en Storage | Riesgo bajo (SA-011); conviene limpieza automática. |
| D-016 | `private_settings` legible por editores | Aceptable (SA-019). |

## Acciones del propietario (solo panel)

**Supabase (proyecto `ymnywmsyeujxyyvfvlla`)**
1. Auth → desactivar **"Allow new users to sign up"** (SA-002).
2. Auth → URL Configuration: Site URL = dominio de producción; Redirect URLs solo `https://<dominio>/admin/auth/callback`, `/admin/auth/confirm` y los previews necesarios.
3. Auth → Attack Protection: activar **CAPTCHA con Turnstile** (clave secreta de Cloudflare) y **protección contra contraseñas filtradas**; longitud mínima de contraseña = 12.
4. Auth → Rate Limits: revisar los de inicio de sesión, verificación, token refresh y correo; configurar **SMTP propio** (Resend) para no depender de la cuota del correo integrado.
5. Auth → Email Templates: plantillas con la marca y enlaces `token_hash` → `/admin/auth/confirm`.
6. Auth → MFA: TOTP habilitado; que los tres socios enrolen su factor cuanto antes (SA-020).
7. Cuenta de Supabase de cada socio con MFA.

**Vercel**
1. Mantener la producción **pública** y activar **Deployment Protection** en previews.
2. Variables separadas por entorno; en Production: `TURNSTILE_SECRET_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `CRON_SECRET` (≥ 32), `IP_HASH_SALT` (≥ 16), `SUPABASE_SECRET_KEY`. **No** definir `NEXT_PUBLIC_WALLE_TEST_OVERRIDES` en Production ni en Preview.
3. Firewall: reglas que bloqueen `/wp-admin`, `/wp-login.php`, `/.env`, `/.git`, `/xmlrpc.php`, `/phpmyadmin`, y **rate limiting** para los POST a `/contact`, `/es/contacto`, `/lp/*` y `/api/track`.
4. Cuentas de Vercel con MFA; revisar los miembros del equipo `walle-flow`.

**GitHub (`WalleFlow/WEBSITE_walleFlow`)**
1. Pasar el repositorio a **privado** (SA-001).
2. Proteger `main`: PR obligatorio, checks `CI`, `Gitleaks` y `CodeQL` requeridos, sin push forzado (SA-013).
3. Activar **Dependabot security updates** y alertas; mantener secret scanning y push protection (ya activos).
4. MFA obligatoria en la cuenta `WalleFlow` y en la de cada socio.

**Cloudflare / Resend**
1. Crear el widget de Turnstile con los dominios de producción (y de preview si aplica).
2. Verificar el dominio de envío en Resend con SPF, DKIM y DMARC (`p=quarantine` como mínimo) antes de activar la respuesta automática (SA-005).

## Re-verificación pendiente

Tras corregir SA-001 a SA-005 y pasar la CSP a modo aplicado con nonce:

- repetir `curl -I` y Observatory sobre el despliegue de preview y el de producción;
- repetir `privacy.mjs` con IDs de prueba (build con `NEXT_PUBLIC_WALLE_TEST_OVERRIDES=1`) para confirmar que no hay terceros antes del consentimiento ni errores de CSP en consola;
- repetir el envío del formulario con Turnstile configurado.
