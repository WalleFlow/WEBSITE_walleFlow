# Auditoría de seguridad · walle-web

| Campo | Valor |
|---|---|
| Fecha | 2026-12-04 (primera pasada 06:05–06:40; **segunda pasada** 07:15–07:40, hora local) |
| Auditor | Subagente revisor independiente (no escribió el código auditado) |
| Commit auditado | Segunda pasada: `c79969e` (correcciones) y `699adca` (HEAD, solo `.gitleaks.toml`), rama `phase/03-site`, árbol de trabajo con cambios de otro agente solo en `scripts/` y `tsconfig.json`. Primera pasada: `92b7618` (rama `phase/03-site`). **El árbol tenía trabajo sin commitear de las fases 3, 5 y 7** (≈110 rutas modificadas o nuevas según `git status`); se auditó el árbol de trabajo tal como estaba. Los archivos de consentimiento, medición, landings y `src/proxy.ts`, que otro agente seguía tocando, se leyeron al final, hacia las 06:18, sobre `92b7618` más los cambios sin commitear de ese momento. |
| Alcance | Sitio público (`src/app/[locale]/(site)`, `(campaign)`), panel `/admin`, Server Actions, Route Handlers (`/api/track`, `/api/cron/heartbeat`, `/api/admin/*`), proxy, cabeceras, CSP, Supabase (RLS, privilegios, funciones, Storage, ajustes de Auth visibles), correos, CI y cadena de suministro, repositorio de GitHub. |
| Referencia | `docs/06-seguridad.md` (checklist), `docs/04-admin-cms.md`, `docs/05-seo-y-pauta.md`, `CLAUDE.md`, `docs/DECISIONS.md` |


## Actualización posterior a la auditoría (2026-12-04, configuración de paneles)

Cambios de configuración hechos después de la segunda pasada, desde los paneles con la sesión del propietario. No modifican los hallazgos de código.

| Hallazgo | Estado | Evidencia |
|---|---|---|
| SA-002 (registro público en Supabase Auth) | **Cerrado** | `GET /auth/v1/settings` devuelve `disable_signup: true`. Además: contraseña mínima 12, Site URL y Redirect URLs restringidas a producción y `localhost`, TOTP activo (D-185). |
| SA-013 (`main` sin protección) | **Cerrado** | `main` exige pull request y las comprobaciones de CI, análisis de secretos y CodeQL; sin `force-push`. |
| SA-027 (contraseñas filtradas) | Abierto | La protección es del plan Pro de Supabase; se activa al contratar el plan. |
| SA-001 (repositorio público) | Abierto | Decisión del propietario, acotada en el tiempo. |
| Firewall de Vercel | Hecho | Regla de límite de frecuencia: 100 POST por minuto e IP → 429 (D-184). Bot Protection desactivado a propósito. |
| Variables secretas en Vercel | Hecho | `SUPABASE_SECRET_KEY`, `CRON_SECRET`, `IP_HASH_SALT` como Sensitive en Production y Preview (comprobado por nombre); `/api/cron/heartbeat` responde 401 sin credenciales. |

**Abiertos tras esta actualización: Crítico 0 · Alto 1 (SA-001) · Medio 0 · Bajo 1 (SA-027).** El rediseño v2 (fase 11) solo toca presentación: no añade rutas, formularios, acciones de servidor, cabeceras ni acceso a datos.


## Segunda pasada (2026-12-04, commit `c79969e`)

Re-auditoría de las correcciones de SA-003 a SA-012 (y SA-015, SA-018) leyendo el código y probándolo de nuevo, sin dar por buena la descripción del cambio.

**Hallazgos abiertos: Crítico 0 · Alto 1 · Medio 1 · Bajo 2 · Informativo 11.**

| Severidad | Abiertos |
|---|---|
| Alto | SA-001 (repositorio público: decisión del propietario aceptada y acotada en el tiempo) |
| Medio | SA-002 (registro público en Supabase Auth) |
| Bajo | SA-013 (parcial: `main` sin protección), SA-027 (contraseñas filtradas, sin confirmar) |
| Informativo | SA-014, SA-016, SA-017, SA-019, SA-020, SA-021, SA-022 a SA-026 |

Corregidos y verificados: SA-003 a SA-012, SA-015 y SA-018 (12). Los cuatro abiertos de severidad Bajo o superior son de configuración (GitHub y Supabase) y los resuelve el propietario desde el panel; **no queda ningún hallazgo de código de severidad Bajo o superior**.

Pruebas de esta pasada:

- Build propio (`NEXT_DIST_DIR=.next-audit`, `next start` en el puerto 3900).
- `curl -sI` de páginas, admin, 404 y rutas no HTML, incluyendo cabeceras `x-nonce` y `Content-Security-Policy` forjadas.
- Dos scripts de Playwright:
  - `csp-browser.mjs`: violaciones de CSP, consola, terceros y cookies en 10 rutas;
  - `csp-inject.mjs`: inyección simulada de HTML conservando la cabecera.
- e2e `csp`, `contact-form`, `contact-validation` y `admin-panel`: 39 en verde y 4 omitidas (cargadores de proveedores, requieren el build con anulaciones). `admin-panel` se repitió sola con 1 worker: 8/8.
- Unidades de seguridad: 137/137 en 9 archivos.
- `npm run test:db`: 81/81 contra la BD real, incluidas las nuevas pruebas de columnas de `leads`, `lead_notes` y `consume_rate_limit`.
- Advisor de seguridad: 0 avisos.
- Privilegios y definiciones de funciones consultados por SQL de solo lectura.
- `gh api`: visibilidad, protección de rama y `security_and_analysis`.
- `/auth/v1/settings`.

Limpieza: un lead de prueba que dejó una ejecución e2e interrumpida (`*@admin.e2e.walleflow.test`) se borró con la clave de servicio; al cerrar quedan 0 usuarios de Auth y 0 leads, y el hero de Home quedó como estaba.

### Lo que sigue sin poder verificarse hasta producción

- Cabeceras reales en Vercel (CDN, `x-vercel-*`, HSTS servido por la plataforma), `allowedOrigins` con el dominio final y Observatory/securityheaders.
- Las páginas son ahora dinámicas (`Cache-Control: private, no-cache, no-store`, necesario para el nonce): conviene comprobar en Vercel el impacto en TTFB/LCP (lo verifica el QA de rendimiento) y que no se sirva HTML cacheado con un nonce viejo.
- Píxeles reales bajo la CSP aplicada: las 4 pruebas de `csp.spec` con todas las integraciones necesitan un build con `NEXT_PUBLIC_WALLE_TEST_OVERRIDES=1` y no se ejecutaron. Por código, `loadScript` pone el nonce y `'strict-dynamic'` propaga la confianza; repetir en un preview con IDs reales antes de activar la pauta.
- Turnstile y Resend reales (sin claves en local): la condición de la respuesta automática se verificó por código y pruebas unitarias.
- Suplantación de IP en Vercel para el límite de tasa; Firewall de Vercel; protección de previews.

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
- **CSP con nonce**: en la primera pasada estaba en `Report-Only`; verificada aplicada en la segunda pasada.

## Resumen ejecutivo

*(Resumen de la primera pasada, commit `92b7618`; el estado actual está en "Segunda pasada".)*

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

Recuento de la primera pasada: **Crítico 0 · Alto 1 · Medio 4 · Bajo 8 · Informativo 8.** (Estado actual: ver "Segunda pasada").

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
| SA-001 | **Alto** | Repositorio GitHub | `WalleFlow/WEBSITE_walleFlow` (configuración) | El repositorio es **público**; `docs/06` exige que sea privado. Cualquiera puede leer: (a) `CLAUDE.md`, `README.md`, `PROMPT_INICIAL.md`, `docs/00-brief.md` y `docs/08`, que nombran al proveedor de pagos, contra la regla 1 de `CLAUDE.md` (un revisor KYB o un competidor lo encuentra al buscar la marca); (b) `docs/DECISIONS.md` y `docs/06`, que describen los controles y los riesgos aceptados (p. ej., D-017: sin Turnstile mientras falte la clave), un mapa útil para un atacante; (c) correos internos `@walleflow.com` en `docs/`. No se encontraron secretos en el historial. | `gh repo view … --json visibility` → `"visibility":"PUBLIC"`; `git grep -il <proveedor> HEAD` → 5 archivos (`CLAUDE.md`, `PROMPT_INICIAL.md`, `README.md`, `docs/00-brief.md`, `docs/08-fases-y-qa.md`). | El propietario debe pasar el repositorio a **privado** de inmediato (Settings → General → Danger Zone). Hay que asumir que el contenido ya pudo copiarse (lleva público desde 2026-12-04T00:09Z): conviene revisar si algo de `docs/` debe considerarse divulgado. | Abierto · **decisión del propietario aceptada y acotada en el tiempo**: el repositorio sigue público hasta contratar los planes de pago (re-test: `gh api` → `visibility: public`). Al cambiarlo a privado, comprobar que CI, CodeQL y el heartbeat siguen funcionando con los minutos de Actions del plan. |
| SA-002 | Medio | Supabase Auth | Panel de Supabase (Auth → Sign In / Providers) | El **registro público está habilitado**. Cualquiera con la clave publicable (pública) puede crear una cuenta con `POST /auth/v1/signup` y, tras confirmar su correo, obtener una sesión `authenticated`. RLS hoy la deja sin acceso a nada (todas las políticas exigen `is_staff()`/`is_admin()`), pero: (1) incumple `docs/04` y `docs/06` ("registro desactivado"); (2) rompe la defensa en profundidad: cualquier política futura escrita `to authenticated` sin comprobación de rol quedaría expuesta a desconocidos; (3) permite enviar correos de confirmación del proyecto a direcciones arbitrarias y agotar la cuota de correo de Auth, lo que bloquearía las invitaciones y recuperaciones del equipo. | `GET /auth/v1/settings` (clave publicable) → `"disable_signup":false`, `"mailer_autoconfirm":false`, `external: ["email"]`. | Desactivar "Allow new users to sign up" en Supabase Auth. Las invitaciones (`inviteUserByEmail` con la clave secreta) siguen funcionando. Revisar después `auth.users` por cuentas sin perfil. | Abierto (re-test: `GET /auth/v1/settings` → `disable_signup:false`; `mailer_autoconfirm:false` y `anonymous_users:false`). Acción del propietario. |
| SA-003 | Medio | CSP (sitio y admin) | `src/lib/security/csp.ts:102`, `:126`, `:149`; `src/proxy.ts:41`, `:116` | La CSP se envía como `Content-Security-Policy-Report-Only` (no bloquea nada), con `script-src 'self' 'unsafe-inline'` también en `/admin`, sin `upgrade-insecure-requests` y sin `report-to`/`report-uri`, así que los informes solo aparecen en la consola de quien navega. Hoy no hay mitigación de XSS por CSP en ninguna página. **Pendiente de re-verificación** tras el paso previsto a CSP con nonce y `'strict-dynamic'` (D-010, D-089). El constructor es correcto en lo demás: solo añade hosts fijos de una tabla, nunca valores de la base de datos, y los IDs de las integraciones están limitados a `[A-Za-z0-9_-]` (`src/content/schema/settings.ts:7-11`). | `curl -sI /` y `/admin/login` → `content-security-policy-report-only: default-src 'self'; script-src 'self' 'unsafe-inline'; …`; ninguna cabecera `Content-Security-Policy`. | Pasar a `Content-Security-Policy` con nonce por petición y `'strict-dynamic'`, sin `'unsafe-inline'` en `script-src` (en `/admin` primero, donde el renderizado ya es dinámico); añadir `upgrade-insecure-requests` y un endpoint `report-to`. Volver a ejecutar esta auditoría de cabeceras. | Corregido (verificado el 2026-12-04, commit c79969e). CSP **aplicada** (`Content-Security-Policy`) con nonce por petición (16 bytes, base64) y `'strict-dynamic'`; sin `'unsafe-inline'`/`'unsafe-eval'` en `script-src` fuera de dev; `upgrade-insecure-requests`. Re-test: (a) un nonce distinto por respuesta; las cabeceras `x-nonce`, `Content-Security-Policy` y `…-Report-Only` enviadas por el cliente se descartan (`applyCspToRequest`, `src/proxy.ts:44`), una sola CSP en la respuesta y ningún valor del atacante en cabeceras ni HTML; (b) los valores de configuración pasan por `safeSource` (solo palabras clave, nonce válido u origen `https?://host[:puerto]`), pruebas en `csp.test.ts`; (c) 21/21 `<script>` con nonce en `/`, 16/16 en `/admin/login` y 100 % en otras 13 rutas; (d) Chromium real en `/`, `/es`, `/contact`, `/es/contacto`, `/legal/privacy`, `/how-it-works`, `/solutions/rentals`, `/admin/login`, 404 y `/foo.bar`: 0 eventos `securitypolicyviolation`, 0 mensajes de CSP, runtime de Next hidratado; (e) inyección simulada (cuerpo reescrito conservando la cabecera) en `/`, `/admin/login` y `/contact`: script inline, `onerror`, script externo y `javascript:` bloqueados; (f) e2e `csp.spec` en verde (4 pruebas de cargadores de proveedores omitidas por no ser un build con anulaciones). Quedan `style-src 'unsafe-inline'` (D-131, aceptado) y los matices SA-022 y SA-025. |
| SA-004 | Medio | Cabeceras / admin | `next.config.ts:31-44`; `src/lib/security/csp.ts:125` | **Sin protección anti-framing aplicada**: no hay `X-Frame-Options` y `frame-ancestors 'none'` solo existe dentro de la CSP Report-Only, que los navegadores no aplican. Un sitio malicioso puede enmarcar `/admin/*` con la sesión del staff y provocar clics (clickjacking) sobre "Eliminar lead", "Revalidar todo", cambios de rol, etc. | `curl -sI http://localhost:3900/admin/login` → sin `X-Frame-Options` ni `Content-Security-Policy`. | Añadir ya `X-Frame-Options: DENY` en `securityHeaders` (independiente del calendario de la CSP) y mantener `frame-ancestors 'none'` en la CSP aplicada. | Corregido (verificado el 2026-12-04, commit c79969e). `X-Frame-Options: DENY` (`next.config.ts:66`) y `frame-ancestors 'none'` aplicado en todas las páginas, `/admin` incluido; las respuestas no HTML (`/api/*`, `robots.txt`, `sitemap.xml`, `llms.txt`, manifest, `/.well-known/*`, `/og/*`) llevan `default-src 'none'; frame-ancestors 'none'` (verificado con `curl -sI`). `serverActions.allowedOrigins` explícito (`next.config.ts:83`). |
| SA-005 | Medio | Formulario de leads / correo | `src/app/actions/lead.ts:147-148`, `:255-276`; `src/lib/email/templates.ts:105-110`; D-017, D-043 | Turnstile **solo se exige si existen sus claves** (D-017) y la respuesta automática se envía a **cualquier dirección** escrita en el formulario, con el primer "nombre" del remitente (hasta 100 caracteres sin espacios, p. ej., un dominio o URL) dentro de un correo con la marca Walle y el remitente `EMAIL_FROM`. Sin CAPTCHA, un script (la Server Action `beginLead` emite el token de tiempo a cualquiera y basta esperar 2 s) puede usar el sitio como **relé de spam o phishing** y dañar la reputación del dominio de envío, lo que afectaría la revisión de los socios. Los límites (3/día por correo de destino, 5/h por IP completa) no frenan rotar destinatarios ni direcciones IPv6. El escape HTML y de cabeceras es correcto: no hay inyección de HTML ni de cabeceras. | Lectura de código; dinámico: el envío con `<img src=x onerror=…>` y `"'\`=` se guarda literal y se responde éxito (no hay Turnstile en el entorno). La plantilla inserta `firstNameOf(data.name)` en el saludo. | (1) En producción (`VERCEL_ENV=production`), **fallar cerrado** si faltan las claves de Turnstile, o no enviar la respuesta automática mientras Turnstile no esté activo; (2) quitar el nombre del remitente de la respuesta automática (saludo genérico) o limitarlo a letras; (3) tope global de respuestas automáticas por hora; (4) regla de rate limiting en el Firewall de Vercel para el POST de `/contact` y `/lp/*`. | Corregido (verificado el 2026-12-04, commit c79969e). La respuesta automática solo se envía si Turnstile está configurado **y** verificó el token de ese envío (`turnstileVerified`, `src/app/actions/lead.ts:163-180`), y además consume un tope global de 30/h que **falla cerrado** si el almacén falla (`autoReplyAllowed`, `:269-278`). La plantilla ya no contiene texto del visitante (saludo fijo). Sin Turnstile, el lead se guarda pero no hay respuesta automática. No se encontró forma de saltar la condición (`lead-action.test.ts` en verde). Matiz: SA-023. |
| SA-006 | Bajo | RLS `lead_notes` | `supabase/migrations/20261204081621_row_level_security.sql:190-191` | `lead_notes_update` permite a **cualquier** staff (`editor` incluido) modificar notas ajenas y cambiar la columna `author` (con `WITH CHECK` solo de `is_staff()`). Con su propio JWT, un editor puede reescribir el historial y atribuírselo a otro. La auditoría de `lead_notes` solo guarda `lead_id`, no el contenido anterior. | `pg_policies`: `lead_notes_update … qual: is_staff() with_check: is_staff()`. | Política `using (author = auth.uid())` y `with check (author = auth.uid())`, o quitar el `UPDATE` (las notas como historial inmutable) dejando `DELETE` solo para admin. | Corregido (verificado el 2026-12-04, commit c79969e). Política `lead_notes_update` eliminada y `UPDATE` revocado (migración `20261204114115`). En vivo: `authenticated` sin `UPDATE` en `lead_notes`; `npm run test:db` 81/81 ("cannot edit its own note", "cannot edit another author's note"). |
| SA-007 | Bajo | RLS `leads` | `…row_level_security.sql:178-179`; `supabase/migrations/20261204081555_roles_publish_audit.sql` (`audit_row`) | `leads_update` permite a un editor cambiar **cualquier columna** de un lead (correo, consentimientos, `ip_hash`, UTM) llamando a PostgREST con su propio JWT, sin pasar por la app. El trigger de auditoría solo registra `status` y `assigned_to`, así que esa manipulación no deja rastro. | `pg_policies` y `has_table_privilege('authenticated', …, 'UPDATE')` = true en todas las columnas. | `REVOKE UPDATE ON public.leads FROM authenticated; GRANT UPDATE (status, assigned_to, updated_at) ON public.leads TO authenticated;` | Corregido (verificado el 2026-12-04, commit c79969e). `UPDATE` de `leads` limitado por columna a `(status, assigned_to)`. En vivo: `has_column_privilege` solo en esas dos; `test:db` comprueba `42501` en `email`, consentimientos, `ip_hash`, `utm_source` y `created_at`, y que el flujo de estado/asignación sigue funcionando. El código del admin solo actualiza esas columnas; la ruta con clave de servicio (insert del lead, heartbeat) no se ve afectada. e2e `admin-panel` 8/8. |
| SA-008 | Bajo | Validación del lead | `src/lib/validation/lead.ts:64-99` | Los campos de texto no eliminan caracteres de control. Un **NUL (U+0000)** en el mensaje hace fallar el `INSERT` (Postgres `22P05`): el visitante ve el error genérico y el lead se pierde. También se aceptan controles de bidireccionalidad (U+202E), que permiten falsear cómo se ve un nombre en el admin y en el correo interno. | Dinámico: mensaje con `\u0000` → "We couldn't send your request…"; log del servidor `[lead] insert failed { code: '22P05' }`. | `.transform(v => v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g, ''))` en `name`, `company` y `message` (conservando `\n` en el mensaje). | Corregido (verificado el 2026-12-04, commit c79969e). `stripControlChars` (`src/lib/validation/lead.ts:74`) en nombre, empresa y mensaje: quita C0, DEL y controles bidi; un mensaje con NUL se guarda (`lead-sanitize.test.ts`). Matiz residual en `sourcePath`: SA-024. |
| SA-009 | Bajo | Límite de tasa | `src/lib/security/rate-limit.ts:35-58`; `src/lib/security/client-ip.ts:5-15` | El límite cuenta y luego inserta (no es atómico): una ráfaga concurrente supera el límite. La clave por IP usa la dirección completa: una sola máquina con un `/64` IPv6 tiene un cubo nuevo por dirección. Falla abierto si la tabla no responde (D-041, documentado). | Lectura de código. | Función SQL que inserte y cuente en una transacción (`pg_advisory_xact_lock` por clave) y agrupar IPv6 por `/64`. Complementar con el Firewall de Vercel (SA-005). | Corregido (verificado el 2026-12-04, commit c79969e). `consume_rate_limit` atómico con `pg_advisory_xact_lock` en orden fijo; `private.consume_rate_limit` `SECURITY DEFINER` con `search_path=''` y límites de entrada; `EXECUTE` solo para `service_role` (en vivo: sin `anon`/`authenticated`; advisor de seguridad 0 avisos). `test:db`: "a concurrent burst never exceeds the limit" y "cannot call the rate-limit function". IPv6 agrupado por /64 y IPv4 mapeado normalizado (`client-ip.ts`). Sigue fallando abierto ante errores del almacén (D-041), salvo el tope de la respuesta automática. |
| SA-010 | Bajo | `/api/track` | `src/lib/tracking/track-handler.ts:132`, `:206-213` | Quien conozca un `event_id` de un lead de menos de 2 h y envíe una cookie `walle_consent` forjada con `marketing:true` (y la cabecera `Origin` correcta, trivial fuera del navegador) recibe `user_data` con el **SHA-256 del correo y del teléfono** del lead. Ese hash es reversible por diccionario. Además, la primera llamada consume el "una vez por evento" y la conversión legítima se pierde. El `event_id` se comparte con las plataformas de píxeles. | Lectura de código; la ruta responde `202 {"forwarded":0}` sin consentimiento (verificado). | Vincular `/api/track` al navegador que envió el lead: una cookie `httpOnly` firmada (HMAC) que fija `submitLead` con el `event_id`. O no devolver `user_data` y calcular las conversiones mejoradas en el navegador con los valores que el propio visitante acaba de escribir. | Corregido (verificado el 2026-12-04, commit c79969e). `/api/track` exige la cookie `walle_lead` (`httpOnly`, 2 h) = `event_id` + HMAC-SHA256 con contexto `walle-lead-event:` (separado del token de tiempo mínimo, formato distinto: sin colisión posible), comparada con `timingSafeEqual`; se emite solo con consentimiento de marketing y sin GPC, y se borra al reenviar. Repetición limitada a un envío por evento y por IP. La respuesta ya no devuelve `user_data`: el hash de correo y teléfono se calcula en el navegador con lo que el visitante acaba de escribir. |
| SA-011 | Bajo | Medios / Storage | `src/app/admin/(protected)/medios/actions.ts:17-27`; D-065 | Una URL firmada emitida y no finalizada deja en el bucket público un objeto **no validado por bytes mágicos** (el bucket solo valida el `Content-Type` declarado y el tamaño). Requiere staff `aal2`; con `nosniff` el riesgo es bajo, pero el bucket puede alojar contenido arbitrario bajo el dominio de Supabase del proyecto. | Bucket: `public=true`, `file_size_limit=5242880`, tipos `png/jpeg/webp/avif`; prueba: subida con `text/html` → `415` (MIME declarado). | Tarea programada que borre objetos de `media` sin fila en `public.media` con más de 1 h, o subir a un bucket privado temporal y mover tras validar. | Corregido (verificado el 2026-12-04, commit c79969e) (mitigado). El heartbeat borra objetos de la raíz del bucket `media` con más de 24 h y sin fila en `media.path` (orden por `created_at`, páginas de 100, máx. 2 000 revisados y 200 borrados por ejecución, desplazamiento ajustado tras borrar). Sin carrera realista (la finalización ocurre segundos después de la subida; umbral de 24 h). Residual: un objeto no finalizado puede seguir servido hasta ~48 h (24 h + periodicidad del cron). |
| SA-012 | Bajo | Auth admin | `src/app/admin/auth/signout/route.ts:13-15` | El cierre de sesión forzado acepta `GET` sin protección CSRF: cualquier página puede cerrar la sesión de un miembro del staff (`<img src="/admin/auth/signout">`). Impacto: molestia. | `curl /admin/auth/signout?reason=inactive` → `303` y `signOut`. | Exigir `POST` con comprobación de `Origin` o `Sec-Fetch-Site: same-origin`, y hacer que las guardas redirijan a una página que publique el formulario. | Corregido (verificado el 2026-12-04, commit c79969e). `/admin/auth/signout` solo acepta `POST` same-origin (`Origin`/`Sec-Fetch-Site`, `src/lib/security/same-origin.ts`); `GET`/`HEAD`/`PUT`/`PATCH`/`DELETE` → 405; destino fijo `/admin/login` (sin redirección abierta). `/admin/login?reason=…` solo cierra la sesión si el servidor acaba de confirmar que está revocada (`inactive`/`forbidden`); una sesión válida se redirige a `/admin`. e2e "SA-012" en verde dentro de la suite `admin-panel` (8/8; aislada falla porque depende de la sesión creada por las pruebas anteriores de la suite en serie, no por el código). |
| SA-013 | Bajo | GitHub | Configuración del repositorio | `main` **sin protección de rama**: cualquier push con acceso de escritura llega a producción sin PR ni CI, contra `docs/06`. Las actualizaciones de seguridad de Dependabot están **desactivadas** (el archivo `dependabot.yml` solo cubre versiones). | `gh api repos/…/branches/main/protection` → `404 Branch not protected`; `security_and_analysis.dependabot_security_updates = disabled`. | Proteger `main` (PR obligatorio + checks `CI`, `Gitleaks` y `CodeQL`), activar Dependabot security updates. | Parcial. Re-test `gh api`: `dependabot_security_updates: enabled`, alertas de vulnerabilidades activas (204), 0 alertas abiertas; `secret_scanning` y `push_protection` activos. **`main` sigue sin protección** (404 "Branch not protected", 0 rulesets). CodeQL aún no tiene análisis (solo corre en `main` y en PR hacia `main`). |
| SA-014 | Informativo | CSP con GTM | `src/lib/security/csp.ts:16-21` | Con GTM activo, `script-src` permite `www.googletagmanager.com`. Quien controle el contenedor de GTM puede ejecutar cualquier script en el sitio: es un bypass conocido de CSP. | Lectura de código. | Restringir la edición del contenedor GTM a los socios con MFA y preferir los adaptadores directos cuando sea posible. | Abierto (informativo; riesgo inherente a GTM). Con `'strict-dynamic'`, la lista de hosts se ignora en navegadores CSP3: lo que cargue el script de GTM (que recibe el nonce) hereda la confianza. |
| SA-015 | Informativo | Server Actions | `next.config.ts` (sin `experimental.serverActions.allowedOrigins`) | Next aplica su comprobación de `Origin` contra `Host`/`x-forwarded-host` por defecto y el formulario añade la suya. Verificado: `Origin` ajeno → 500 de Next, sin `Origin` → `verification`. Falta fijar `allowedOrigins` cuando exista el dominio definitivo (`docs/06`). | Script `lead-probe.mjs`. | Configurar `serverActions.allowedOrigins` con el dominio de producción. | Corregido (verificado el 2026-12-04, commit c79969e). `experimental.serverActions.allowedOrigins` = `walleflow.vercel.app`, `walle-web-lac.vercel.app` y el host de `NEXT_PUBLIC_SITE_URL` (`next.config.ts:83`). Confirmar que `walle-web-lac.vercel.app` es un alias del proyecto de Walle; si no, quitarlo. |
| SA-016 | Informativo | Redirecciones | `src/lib/seo/redirects.ts:61-66` | Los editores pueden crear redirecciones a **cualquier URL https externa** desde cualquier ruta pública no reservada (incluida `/contact`). La validación de destino es correcta (sin `//`, `/\`, credenciales ni controles; bucles y cadenas acotados), pero un editor comprometido puede desviar el tráfico de pago a un dominio de phishing. | Lectura de código y pruebas unitarias en verde. | Exigir rol `admin` (o una lista de dominios permitidos) para destinos externos. | Abierto (sin cambios en `src/lib/seo/redirects.ts`). |
| SA-017 | Informativo | Retención | `src/lib/security/heartbeat.ts:55` | Los leads `spam` se borran por `created_at` > 30 días, no por la fecha en que se marcaron: un lead antiguo marcado hoy como spam se borra en la siguiente ejecución, sin margen para deshacer. | Lectura de código. | Guardar `status_changed_at` y purgar por esa fecha. | Abierto (sin cambios: `heartbeat.ts:178` sigue borrando por `created_at`). |
| SA-018 | Informativo | CSP / consola | Dependencia `zod` (cliente) | En `/contact` y `/admin/login` la CSP Report-Only registra "Evaluating a string as JavaScript violates … 'unsafe-eval'" (la detección de JIT de zod 4). Con la CSP aplicada seguirá apareciendo un error en consola, y `docs/06` pide "sin errores de CSP en consola". | Script `privacy.mjs`: 1 informe en cada una de esas dos páginas. | `z.config({ jitless: true })` en el punto de entrada del cliente. | Corregido (verificado el 2026-12-04, commit c79969e). `<ZodJitless />` fija `z.config({ jitless: true })` en el cliente; con la CSP aplicada, 0 mensajes de `unsafe-eval` en `/contact` y `/admin/login`. |
| SA-019 | Informativo | RLS `private_settings` | `…row_level_security.sql:67-68`; D-016 | Los editores pueden leer `private_settings` (destinatarios de leads). Es coherente con D-016, pero `docs/04` no lo lista; impacto mínimo. | Prueba `editor aal2` → `read_private_settings: rows:1`. | Aceptable; documentarlo en `docs/04` o restringirlo a `is_admin()`. | Abierto (aceptado, D-016). |
| SA-020 | Informativo | MFA y enlaces | `src/lib/auth/actions.ts:135-157`, `:201-226` | (a) Un miembro del staff que aún no enroló TOTP puede ser "enrolado" por quien conozca su contraseña (primer factor = confianza al primer uso). (b) La variante `tokens` de `completeEmailLink` fija cualquier sesión válida que se le pase (CSRF de inicio de sesión; solo útil a otro miembro del staff). | Lectura de código. | Enrolar a los tres socios de inmediato; preferir plantillas `token_hash` y retirar la variante `tokens` cuando se configuren. | Abierto (sin cambios en `src/lib/auth/actions.ts`). |
| SA-021 | Informativo | Cabeceras | Respuestas de `next start` | `NEXT_LOCALE` sin `Secure` (no es sensible). El HSTS se emite también en local (`NODE_ENV=production`); es inocuo. | `curl -sI /es`. | Ninguna obligatoria. | Abierto (sin cambios). |
| SA-022 | Informativo | CSP / proxy | `src/proxy.ts:187` (matcher `.*[.].*` y `_next`); `next.config.ts:16-23` | Las respuestas HTML 404 de rutas con punto o bajo `/_next` (`/foo.bar`, `/es/x.y`, `/es/legal/privacy.html`, `/_next/static/x.js`) no pasan por el proxy y salen **sin CSP** (solo XFO y el resto de cabeceras). La página es estática y no refleja nada de la URL, así que hoy no es explotable, pero Observatory u otros escáneres pueden puntuar esas rutas. | `curl -sI http://localhost:3900/foo.bar` → 404 HTML sin `content-security-policy`. | Añadir en `next.config.ts` una CSP estática de respaldo para las rutas que el proxy no cubre (p. ej. `default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'`, sin nonce) o acotar la exclusión del matcher a extensiones de estáticos reales (`.png`, `.svg`, `.ico`, `.webp`, `.txt`, `.xml`…). | Abierto |
| SA-023 | Informativo | Respuesta automática | `src/app/actions/lead.ts:269-278` | El tope global de 30 respuestas automáticas por hora es compartido: quien resuelva Turnstile 30 veces en una hora (granjas de CAPTCHA) agota el cupo y los leads legítimos de esa hora no reciben la cortesía. El lead se guarda y el equipo recibe la notificación, así que no hay pérdida de datos. | Lectura de código; `lead-action.test.ts`. | Aceptable. Si se observa abuso: tope adicional por IP/correo para la respuesta automática y alerta cuando se alcance el global. | Abierto |
| SA-024 | Informativo | Validación del lead | `src/lib/validation/lead.ts:175` | `sourcePath` (`^\/[^\s]*$`) acepta NUL y otros controles: el `INSERT` falla (`22P05`). El campo lo rellena el cliente con `location.pathname`, así que solo un atacante que forje la petición puede enviarlo, y solo hace fallar su propio envío. | Lectura de código (residual de SA-008). | Aplicar `stripControlChars` o una regex `^\/[\x21-\x7E]*$` a `sourcePath`. | Abierto |
| SA-025 | Informativo | CSP / operación | `src/lib/security/csp.ts:234` (`cspHeaderName`) | `CSP_REPORT_ONLY=1` solo cambia el **nombre** de la cabecera (vuelve a `Report-Only`); no altera directivas, no quita `X-Frame-Options` ni `frame-ancestors` (que en Report-Only no se aplica, pero XFO sigue protegiendo). Cualquier otro valor deja la CSP aplicada. No hay `report-to`/`report-uri`: las violaciones en producción no se recogen en ningún sitio. | Lectura de código y `csp.test.ts`. | Documentar `CSP_REPORT_ONLY` como interruptor de emergencia en `HANDOFF.md`. Opcional: endpoint de informes (`report-to`) con límite de tamaño y de tasa. | Abierto |
| SA-026 | Informativo | Gitleaks | `.gitleaks.toml:27`, `:35-43` | (a) El patrón de ruta `^.env.example$` perdió el escape de los puntos (coincide con cualquier carácter); impacto nulo en la práctica. (b) La regla genérica de entropía no se aplica bajo `tests/`; las reglas específicas (Supabase, Resend, Turnstile, claves de nube, JWT, claves privadas) sí. Es razonable, pero un secreto genérico pegado en una prueba no se detectaría. | `git show 699adca`. | Volver a escapar `^\.env\.example$`. Mantener el resto; secret scanning y push protection de GitHub cubren el hueco. | Abierto |
| SA-027 | Bajo | Supabase Auth | Panel de Supabase (Auth → Attack Protection) | Protección contra contraseñas filtradas (HaveIBeenPwned): no se puede confirmar desde fuera. El advisor de seguridad devuelve hoy 0 avisos (antes reportaba "Leaked Password Protection Disabled"), pero `/auth/v1/settings` no expone el ajuste y la función depende del plan. La MFA obligatoria limita el impacto. | `get_advisors(security)` → `[]`. | El propietario confirma en el panel que está activada (o la activa al contratar el plan que la incluya). | Abierto (pendiente de confirmación del propietario) |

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
| `admin/auth/signout/route.ts` | `POST` (otros métodos: 405) | Solo same-origin (`isSameOriginRequest`); destino fijo `/admin/login` (SA-012 corregido) | — |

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
| 2 | CSP generada de las integraciones activas, sin `'unsafe-inline'`/`'unsafe-eval'` en `script-src`, `object-src 'none'`, `base-uri`, `form-action`, `frame-ancestors 'none'`, `frame-src` mínimo, `upgrade-insecure-requests` | Cumple | Segunda pasada: CSP aplicada con nonce y `'strict-dynamic'`, `upgrade-insecure-requests`, 0 violaciones en navegador e inyecciones bloqueadas (SA-003). `style-src 'unsafe-inline'` aceptado (D-131). Matiz: 404 de rutas con punto sin CSP (SA-022). |
| 3 | CSP más estricta en `/admin` | Cumple | `buildAdminCsp` aplicada en `/admin/*`: sin terceros salvo Supabase y Turnstile, nonce en 16/16 scripts de `/admin/login`, 0 violaciones. |
| 4 | `nosniff`, `Referrer-Policy`, `Permissions-Policy` restrictiva, COOP `same-origin` | Cumple | `curl -sI` en 12 rutas. |
| 5 | Sin `X-Powered-By` | Cumple | `poweredByHeader: false` (`next.config.ts:50`); cabecera ausente. |
| 6 | Observatory A+ / securityheaders A | No verificable | Sin despliegue público. En local están todas las cabeceras que puntúan (CSP aplicada, XFO, HSTS, COOP…); `style-src 'unsafe-inline'` puede restar en Observatory. |
| 7 | zod en servidor, longitudes máximas, normalización de correo y teléfono | Cumple | `leadFieldsSchema`; nombre de 50 000 caracteres → `invalid`. Ver SA-008 (controles). |
| 8 | Turnstile en servidor (hostname y action), honeypot y tiempo mínimo > 2 s | Parcial | Honeypot y token HMAC verificados en e2e; Turnstile correcto en código. Sin claves el formulario sigue aceptando envíos (D-017), pero ya **sin respuesta automática** (SA-005 corregido). Pasa a Cumple al configurar las claves en producción. |
| 9 | Límite por IP hasheada y por correo, 429 con mensaje claro, regla de Firewall de Vercel | Parcial | Límite atómico (`consume_rate_limit`, ráfaga concurrente probada en `test:db`), IPv6 por /64 (SA-009 corregido). La Server Action devuelve `rateLimited` en el cuerpo (no hay 429 HTTP posible); el Firewall no es verificable. |
| 10 | Server Actions solo de su origen; `allowedOrigins` con el dominio | Cumple | `allowedOrigins` explícito (`next.config.ts:83`, SA-015); origen ajeno rechazado (e2e). Confirmar el alias `walle-web-lac.vercel.app`. |
| 11 | `/api/track` y `/api/cron/*`: métodos explícitos, cuerpo validado, Bearer en tiempo constante | Cumple | `GET`/`PUT /api/track` → 405, sin `Origin` → 403, > 2 KB → 413, cuerpo inválido → 400; heartbeat sin o con secreto erróneo → 401, `POST`/`DELETE` → 405; `timingSafeEqual` sobre SHA-256 (`cron-auth.ts`). |
| 12 | Correos: escapar datos del usuario; el correo del lead solo como `reply-to` | Cumple | `escapeHtml`/`headerText` en `templates.ts`; `from` = `EMAIL_FROM`; pruebas unitarias en verde. Abuso de la respuesta automática: SA-005. |
| 13 | Errores genéricos hacia afuera; logs sin datos personales | Cumple | Respuestas `verification`/`generic`; logs con códigos (`[lead] insert failed { code }`); 404 sin trazas. |
| 14 | Invitación, MFA `aal2`, verificación en servidor en cada acción, roles, auditoría | Cumple | Tabla de guardas; e2e `admin-panel` 8/8; `is_staff()` exige `aal2` en `private.current_staff_role()`. |
| 15 | Supabase Auth: registro desactivado, URLs restringidas, CAPTCHA, límites, plantillas | No cumple | Re-test: `disable_signup:false` (SA-002); contraseñas filtradas sin confirmar (SA-027); el resto no es verificable (acciones del propietario). |
| 16 | Cookies de sesión `httpOnly`, `secure`, `sameSite=lax` | Cumple | `sessionCookieOptions` (`src/lib/auth/cookies.ts`) en `server.ts` y en el proxy; `secure` en producción. |
| 17 | RLS en todas las tablas; advisors en verde | Cumple | Advisor de seguridad: 0 avisos tras la migración `20261204114115`; `test:db` 81/81. |
| 18 | Minimización, IP solo como hash, sin datos de tarjeta | Cumple | `ip_hash` salado; sin campos de tarjeta; `user_agent` recortado a 300 (previsto en `docs/04`). |
| 19 | Retención 30 días (spam, heartbeat, `rate_limit_hits`) | Cumple | `heartbeat.ts:55` (matiz en SA-017). |
| 20 | Clave secreta solo en `server-only`; bundle de cliente limpio | Cumple | `admin.ts` con `server-only`; grep de nombres y **valores** en `.next-audit/static` (68 archivos) y en 549 HTML/RSC prerenderizados: 0 coincidencias. |
| 21 | Markdown con `rehype-sanitize`, sin HTML crudo, enlaces externos `noopener noreferrer` | Cumple | `Markdown.tsx` y `MarkdownPreview.tsx`; único `dangerouslySetInnerHTML` = JSON-LD con escape de `< > &` U+2028/2029. |
| 22 | Uploads: raster, bytes mágicos, ≤ 5 MB, UUID, sin SVG | Cumple | `image.ts` + `finalizeUpload`; bucket con lista de MIME y 5 MB; `text/html` → 415. Huérfanos barridos por el heartbeat (SA-011 corregido). |
| 23 | Repositorio privado; `main` protegida | No cumple | Re-test: público (SA-001, decisión temporal del propietario) y `main` sin protección (SA-013). |
| 24 | Dependabot y CodeQL; `npm audit --omit=dev` sin altas; `npm audit signatures` | Cumple (CodeQL pendiente de su primera ejecución) | Dependabot: alertas y actualizaciones de seguridad activadas, 0 alertas abiertas. `npm audit` = 0 en la primera pasada. CodeQL solo corre en `main` y en PR hacia `main`: aún sin análisis. |
| 25 | Secret scanning + gitleaks; `.env*` ignorado salvo `.env.example` | Cumple | `secret_scanning` y `push_protection` activos; gitleaks en verde en `699adca` (matices en SA-026). |
| 26 | Actions con permisos mínimos y fijadas a SHA | Cumple | `permissions: contents: read` (`heartbeat.yml`: `{}`); todas las acciones con SHA y `persist-credentials: false`. |
| 27 | Dependencias mínimas justificadas | No verificable | No se auditó la justificación paquete a paquete. |
| 28 | Vercel: producción pública, previews protegidas, variables por entorno, Firewall | No verificable | Sin acceso al panel de Vercel (acciones del propietario). |
| 29 | `/.well-known/security.txt` RFC 9116 | Cumple | `200 text/plain`; `Contact`, `Expires` (+180 días, `revalidate` diario), `Preferred-Languages: en, es`, `Canonical`, `Policy` → `/security`. |

### Checklist de la auditoría final

| # | Verificación | Veredicto | Evidencia |
|---|---|---|---|
| 1 | OWASP Top 10 / ASVS L1 | Parcial | A01, A02, A03, A04 (SA-005 corregido), A06, A07, A08, A09 (SA-006/007 corregidos), A10: cumple. A05 (configuración): SA-001, SA-002, SA-013 abiertos (panel); SA-003/004 corregidos. |
| 2 | Cabeceras y CSP con `curl -I` y Observatory; sin errores de CSP en consola | Cumple en local | `curl` en 20+ rutas y Chromium sin violaciones ni mensajes de CSP (SA-018 corregido). Observatory pendiente de producción; matiz SA-022. |
| 3 | RLS con la clave publicable y advisors | Cumple | `npm run test:db` 67/67; advisors de seguridad: 0. |
| 4 | Admin sin sesión, `aal1`, `editor` sobre funciones de admin, Server Actions directas | Cumple | e2e `admin-panel` y script `rls-staff.mjs`. |
| 5 | Formulario sin Turnstile, honeypot, límite, XSS, cadenas enormes, Unicode raro; el correo no ejecuta HTML | Cumple | Honeypot, tiempo mínimo, límite atómico, XSS literal, 50 000 caracteres rechazados, NUL y bidi saneados (SA-008); sin Turnstile no hay respuesta automática (SA-005). Residual SA-024. |
| 6 | Cron y `/api/track`: sin secreto 401, métodos 405 | Cumple | Ver requisito 11. |
| 7 | Bundle sin secretos | Cumple | Ver requisito 20. |
| 8 | Dependencias: audit, licencias, abandonados | Parcial | audit y firmas en verde; licencias y paquetes abandonados no revisados. |
| 9 | Uploads: no imagen como `.png`, SVG, > 5 MB rechazados | Cumple | `finalizeUpload` valida bytes mágicos y tamaño y borra el objeto (pruebas `admin-image`); el bucket rechaza MIME no raster (`415` verificado) y > 5 MB (`file_size_limit`). |
| 10 | Privacidad: ningún píxel ni cookie no necesaria antes del consentimiento; GPC | Cumple (con integraciones apagadas) | Playwright en `/`, `/es`, `/contact` y `/how-it-works`: 0 hosts de terceros y solo `NEXT_LOCALE`. Código: `TrackingScripts` no inyecta nada sin elección; `walle_attr` solo con consentimiento; GPC fuerza `marketing:false` y `/api/track` lo respeta. No se probó con IDs simulados. |
| 11 | Errores 404/500 sin trazas; logs sin datos personales | Cumple | 404 HTML genérico; logs de `[lead]`/`[admin]`/`[track]` solo con códigos. |
| 12 | Configuración de Supabase Auth, Vercel y GitHub | No cumple | SA-001, SA-002, SA-013 (parcial), SA-027; Vercel no verificable. |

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
| D-010 / D-089 / D-131 | CSP | Resuelto: CSP aplicada con nonce (SA-003, SA-004 corregidos). Queda `style-src 'unsafe-inline'` (D-131), aceptable: no permite ejecutar scripts. |
| D-017 | Turnstile y Resend opcionales | Ya no permite el relé de spam (sin Turnstile no hay respuesta automática). Configurar ambos antes del lanzamiento. |
| D-041 | Límite de tasa que falla abierto | Aceptable: ahora es atómico; la respuesta automática falla cerrada. |
| D-065 | Objetos huérfanos en Storage | Mitigado por el barrido del heartbeat (SA-011). |
| D-016 | `private_settings` legible por editores | Aceptable (SA-019). |

## Acciones del propietario (solo panel)

**Supabase (proyecto `ymnywmsyeujxyyvfvlla`)**
1. Auth → desactivar **"Allow new users to sign up"** (SA-002).
2. Auth → URL Configuration: Site URL = dominio de producción; Redirect URLs solo `https://<dominio>/admin/auth/callback`, `/admin/auth/confirm` y los previews necesarios.
3. Auth → Attack Protection: activar **CAPTCHA con Turnstile** (clave secreta de Cloudflare) y confirmar la **protección contra contraseñas filtradas** (SA-027); longitud mínima de contraseña = 12.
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
1. Pasar el repositorio a **privado** (SA-001) en cuanto se contraten los planes de pago (decisión del propietario, acotada en el tiempo). Hasta entonces, no subir documentos internos nuevos.
2. Proteger `main`: PR obligatorio, checks `CI`, `Gitleaks` y `CodeQL` requeridos, sin push forzado (SA-013).
3. ~~Activar Dependabot security updates y alertas~~ (hecho, verificado en la segunda pasada). Mantener secret scanning y push protection (activos).
4. MFA obligatoria en la cuenta `WalleFlow` y en la de cada socio.

**Cloudflare / Resend**
1. Crear el widget de Turnstile con los dominios de producción (y de preview si aplica).
2. Verificar el dominio de envío en Resend con SPF, DKIM y DMARC (`p=quarantine` como mínimo) antes de activar la respuesta automática (SA-005).

## Re-verificación pendiente

Al desplegar en Vercel (preview y producción):

- `curl -I` de Home, una página interior, `/admin/login`, un 404 con punto (SA-022) y `/api/track`; Observatory y securityheaders.com;
- `csp.spec` completo (con `NEXT_PUBLIC_WALLE_TEST_OVERRIDES=1` solo en un preview) y la verificación de píxeles antes del consentimiento con IDs reales;
- un envío del formulario con Turnstile y Resend configurados (respuesta automática incluida);
- tras SA-001: CI, CodeQL y heartbeat siguen funcionando con el repositorio privado; tras SA-013: la protección de `main` exige `CI`, `Gitleaks` y `CodeQL`.

## Cambios posteriores a la segunda pasada (sesión principal, 2026-12-04)

Esta sección la escribe quien implementó los cambios, no el auditor. Queda pendiente de re-verificación independiente.

- **SA-024** (ruta de origen del lead): `sourcePath` rechaza espacios y caracteres de control (`src/lib/validation/lead.ts`). Pruebas unitarias de leads en verde.
- **SA-026** (origen del sitio sin `NEXT_PUBLIC_SITE_URL`): `siteOrigin()` usa `VERCEL_URL` como respaldo (`src/lib/seo/site.ts`).
- **Rutas de escaneo**: `src/proxy.ts` responde 404 vacío a `/wp-admin`, `/.git`, `/phpmyadmin` y similares antes de cualquier render o consulta (D-172). Las reglas del Firewall de Vercel siguen siendo un paso del propietario.
- **CodeQL, primera ejecución sobre `main` (`6b9ca3b`)**: 7 alertas.
  - Corregidas: `js/useless-regexp-character-escape` ×2 en `scripts/ensure-local-secrets.mjs` (la expresión perdía sus clases de espacio en blanco al construirse desde una plantilla; ahora compara el nombre sin expresión regular), `js/file-system-race` en `scripts/ensure-local-secrets.mjs` y `scripts/messages-index.mjs` (lectura directa con manejo de `ENOENT`), `js/incomplete-multi-character-sanitization` en `src/lib/seo/json-ld.ts` (las etiquetas se eliminan en bucle hasta que el texto no cambia; la salida ya se escapaba al serializar el JSON-LD).
  - Descartadas con justificación en GitHub: `js/bad-tag-filter` en `tests/e2e/csp.spec.ts` (expresión de una prueba que enumera etiquetas `script`, no un filtro) y `js/user-controlled-bypass` en `src/lib/auth/actions.ts` (la rama solo elige qué verificación de Supabase atiende el enlace; todas verifican la credencial en el servidor y después se comprueba el rol).
- **Producción (`https://walleflow.vercel.app`)**: CSP aplicada con nonce distinto por petición, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` y `Permissions-Policy` presentes; `/admin` redirige al inicio de sesión; `/api/cron/heartbeat` responde 503 mientras falte `CRON_SECRET`.
- **SA-013**: protección de `main` aplicada tras la fusión final (pull request obligatorio, comprobaciones `Lint, typecheck, test, build`, `Secret scan` y `Analyze (javascript-typescript)`, sin `force-push` ni borrado).
