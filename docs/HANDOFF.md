# Walle — entrega del sitio (`docs/HANDOFF.md`)

Documento para el equipo de Walle. Explica qué quedó construido, qué falta hacer **de su parte**, cómo usar el panel administrativo y cómo pedir cambios.

- Sitio en producción: **https://www.walleflow.com** (inglés) y **https://www.walleflow.com/es** (español). `walleflow.com` y `walleflow.vercel.app` redirigen ahí.
- Panel administrativo: **https://www.walleflow.com/admin** (interfaz en español).
- Repositorio: `WalleFlow/WEBSITE_walleFlow` en GitHub. La rama `main` es producción: cada cambio que llega a `main` se despliega solo en Vercel.
- Base de datos: proyecto de Supabase `WEBSITE_walleFlow` (ref `ymnywmsyeujxyyvfvlla`).
- Hosting: Vercel, equipo `walle-flow`, proyecto `walle-web`.

> Regla de oro al editar contenido: **nunca** nombrar proveedores de pago, bancos ni redes; nada de testimonios, cifras o clientes inventados; los tiempos de liquidación siempre matizados ("normalmente en minutos") y con su nota al pie.

---

## 1. Paso a paso de su parte (en este orden)

### 1.1 Variables secretas en Vercel — hecho el 4-dic-2026

`SUPABASE_SECRET_KEY`, `CRON_SECRET` e `IP_HASH_SALT` ya están en Vercel (Production y Preview, tipo Sensitive) y producción se redesplegó con ellas. **Solo falta borrar de su equipo el archivo `.env.vercel-import`** (está en la carpeta del proyecto y no se sube a GitHub).

| Variable | Para qué sirve |
|---|---|
| `SUPABASE_SECRET_KEY` | Guardar leads, invitar usuarios del admin y el latido diario. |
| `CRON_SECRET` | Autoriza el latido diario (`/api/cron/heartbeat`) que evita que Supabase pause el proyecto. |
| `IP_HASH_SALT` | Anonimiza IP y correo en el límite de envíos del formulario y firma el control anti-bots. |

No pegue estos valores en ningún chat. Compruebe en Admin → Sistema que Supabase aparece "configurado" y, al día siguiente, que hay un latido registrado.

### 1.2 Primer usuario del panel (5 minutos)

En la carpeta del proyecto, con `.env.local` completo:

```powershell
npm.cmd run admin:invite -- su-correo@walleflow.com "Nombre Apellido"
```

En Windows use `npm.cmd` (y `npx.cmd`): si PowerShell tiene bloqueada la ejecución de scripts, `npm` a secas falla con «running scripts is disabled on this system».

Llega un correo de invitación. La persona define una contraseña de al menos 12 caracteres y enrola su segundo factor (TOTP) con una app autenticadora (1Password, Google Authenticator, Authy). Sin segundo factor no se puede entrar a nada. Los demás usuarios se invitan desde **Admin → Usuarios** (rol `admin` o `editor`).

### 1.3 Ajustes de Supabase Auth — hecho el 4-dic-2026 (queda lo que depende de planes de pago)

Ya configurado en Supabase → **Authentication**:

- Registro público desactivado ("Allow new users to sign up" apagado). Los usuarios solo entran por invitación.
- Site URL = `https://www.walleflow.com` (desde el 5-dic-2026). Redirect URLs: `/admin/auth/callback` y `/admin/auth/confirm` para `https://www.walleflow.com`, `https://walleflow.vercel.app` y `http://localhost:3000`.
- Longitud mínima de contraseña: 12. TOTP activo.

Pendiente, porque el plan gratuito no lo permite:

1. **Protección contra contraseñas filtradas** (Sign In / Providers → Email): solo en plan Pro. Actívela al pasar a Pro; es el único aviso abierto del asesor de seguridad de Supabase.
2. **Plantillas de correo**: Supabase solo deja editarlas con SMTP propio. Con las plantillas por defecto la invitación y la recuperación funcionan igual (el sitio acepta los dos formatos de enlace). Con el SMTP por defecto Supabase solo envía a correos de miembros de la organización y con un límite bajo por hora: invite primero a un correo que sea miembro de la organización de Supabase.
3. Cuando exista Resend (1.5): configure el SMTP propio (Emails → SMTP Settings) para que los correos de acceso salgan del dominio de Walle; entonces puede poner en "Invite user" el enlace `{{ .SiteURL }}/admin/auth/confirm?token_hash={{ .TokenHash }}&type=invite` y en "Reset password" el mismo con `type=recovery`. Cuando exista Turnstile (1.4): activar CAPTCHA con Turnstile en Attack Protection.

### 1.4 Cloudflare Turnstile (anti-spam del formulario)

Cree un widget en Cloudflare Turnstile con los hostnames `walleflow.com` y `localhost`. Escriba en Vercel `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY` y redespliegue. Mientras no existan, el formulario se protege con campo trampa, tiempo mínimo y límite de envíos, y **no se envía la respuesta automática al visitante** (medida contra el abuso del correo): el lead se guarda y el equipo recibe su notificación.

### 1.5 Correo (Resend)

1. Cuenta en Resend y dominio de envío `send.walleflow.com` (registros DKIM/SPF/MX **del subdominio**; no toque los registros de Google Workspace del dominio principal).
2. Escriba `RESEND_API_KEY` en Vercel y redespliegue.
3. En **Admin → Configuración**, escriba los correos que reciben los leads.

Hasta entonces los leads **sí se guardan** y se ven en Admin → Leads, pero no sale ningún correo (ni la notificación interna ni la respuesta automática).

### 1.6 Panel de Vercel: analítica y firewall — hecho el 4-dic-2026

- **Web Analytics** activado en la opción gratuita del plan Hobby (50.000 eventos al mes, 30 días de historial) y **Speed Insights** disponible. La variable `NEXT_PUBLIC_VERCEL_INSIGHTS=1` ya existe en Production; los datos aparecen tras el siguiente despliegue.
- **Firewall → Rules**: regla "Rate limit POST requests" publicada (más de 100 peticiones POST por minuto desde una misma IP reciben 429). Las rutas típicas de escaneo (`/wp-admin`, `/.git`, `/phpmyadmin`…) ya se responden con 404 desde el propio sitio.
- La **protección contra bots** de Vercel quedó apagada a propósito: reta a todo lo que no sea un navegador y puede frenar a los robots de revisión de los socios de pago. Actívela en modo "Log" si quiere observar antes de decidir.

### 1.7 Cuentas y plan

- Activar MFA en las cuentas de GitHub, Vercel, Supabase, Cloudflare y Resend.
- **Vercel Pro**: el plan Hobby es solo para uso personal no comercial. El proyecto se creó sin cambiar de plan; confírmelo o cámbielo ustedes.
- Volver **privado** el repositorio de GitHub cuando terminen de contratar (hoy es público y `docs/` contiene información interna del negocio). Es el único hallazgo de severidad alta que queda abierto en la auditoría (SA-001).
- GitHub: la rama `main` queda protegida (cambios por pull request con CI, análisis de secretos y CodeQL en verde; sin `force-push`). Hay dos pull requests automáticos de Dependabot con versiones mayores (ESLint 10 y TypeScript 7): no los fusionen sin probar; pídanle a Claude Code que los revise.
- Supabase: pasar a Pro cuando entren leads reales (copias diarias y sin pausas).
- Crear en Google Workspace los alias `hello@`, `privacy@` y `security@walleflow.com` (el sitio ya los muestra).

### 1.8 Decisiones de negocio pendientes

Todas se cambian desde el panel, sin código:

| Decisión | Dónde se cambia |
|---|---|
| Dirección completa de la LLC o solo "Miami, Florida" (hoy: "Miami, Florida") | Admin → Configuración |
| Mostrar la sección de equipo en About (hoy apagada; nombres y cargos por confirmar) | Admin → Contenido → About |
| Promesa "le responderemos en un día hábil" (Home, banda final) | Admin → Contenido → Home |
| Lo que verá el comercio en la beta (estado de pagos, historial en USD): Home "tres formas de cobrar" y How it works "lo que ve usted" | Admin → Contenido |
| "Confirmamos la recepción en dos días hábiles" (Security, reporte de fallos) | Admin → Contenido → Security |
| URL de LinkedIn y otras redes (la revisión de socios las pide; sin URL no se muestra el enlace) | Admin → Configuración |
| Entradas a eventos en el vertical de restaurantes frente a la Política de uso aceptable | Con el abogado |
| IDs de medición (GA4, GTM, Meta, TikTok, LinkedIn, Clarity) | Admin → Medición y pixels |
| Botón flotante de contacto (hoy apagado) | Admin → Configuración |

### 1.9 Revisión legal

Los seis documentos (Términos, Privacidad, Cookies, Uso aceptable, Reembolsos, Divulgaciones) están publicados como versión 1.0 en inglés y español (la Política de reembolsos se añadió el 18-dic-2026 con fecha de vigencia propia). **Deben ser revisados por un abogado de EE. UU.** Puntos concretos para esa revisión en la sección 6. Consulte también si conviene registrar "Walle" como nombre ficticio en Sunbiz.

### 1.10 Dominio `walleflow.com` — conectado el 5-dic-2026

El dominio ya está en producción. El estado y los pasos que faltan, en orden, están en la sección 7.

---

## 2. Qué quedó construido

- **Sitio público bilingüe**: Home, How it works, Solutions y tres verticales (alquiler de botes y autos, construcción y servicios del hogar, restaurantes y bares), Security, About, Contact, Thank you, seis páginas legales y página 404.
- **Diseño v2, «Liquidez en movimiento»** (4-dic-2026): logotipo con la marca W como primera letra, escena animada del pago en el hero del Home, una pieza gráfica por sección y animaciones que se pausan fuera de pantalla y respetan la preferencia de menos movimiento. Reglas en `docs/02-diseno.md`, sección «Revisión v2».
- **Diseño v3, superficies invertidas** (18-dic-2026, pedido de los socios): donde el sitio era verde ahora es claro y viceversa. Las cabeceras y el cierre van en crema, los cuerpos en verde, y las piezas de producto (la escena del pago, el recorrido) viven en paneles verdes enmarcados. La navegación, el aviso de cookies, el panel administrativo y los correos no cambiaron. Reglas en `docs/02-diseno.md`, «Revisión v3».
- **Formulario de contacto** con validación, defensas anti-spam, guardado en Supabase y correos (cuando haya Resend).
- **Panel administrativo** con segundo factor obligatorio y 14 módulos (sección 3).
- **Consentimiento de cookies, medición y landings de campaña** (`/lp/...`): nada de terceros se carga sin consentimiento.
- **SEO técnico**: metadatos por página, sitemap, robots, datos estructurados, imágenes para redes.
- **Seguridad**: RLS en todas las tablas, política de seguridad de contenido (CSP) estricta con nonce por petición, cabeceras, CI, análisis de código, de dependencias y de secretos, auditoría independiente en `docs/SECURITY_AUDIT.md`.
- **Comprobación final** independiente sobre la URL pública: `docs/QA_FINAL.md`.

El sitio público nunca depende de la base de datos para mostrarse: si Supabase no responde, usa una copia del contenido incluida en el código.

---

## 3. Cómo usar el panel

Entre en `/admin`, con correo, contraseña y código de la app autenticadora.

| Módulo | Qué se hace |
|---|---|
| **Inicio** | Resumen: leads recientes y estado general. |
| **Leads** | Ver, filtrar, cambiar estado, asignar, añadir notas y exportar a CSV. |
| **Contenido** | Textos de cada página en inglés y español, lado a lado. Guardar borrador → Vista previa → Publicar. |
| **FAQs** | Preguntas frecuentes: orden, en qué páginas salen y si aparecen en la Home. |
| **Recursos** | Artículos (hay dos borradores). No existe todavía una sección pública de artículos; ver sección 8. |
| **Landings** | Páginas de campaña `/lp/...` con variantes de titular para anuncios. |
| **SEO** | Título y descripción por página, `noindex` y redirecciones. |
| **Medios** | Imágenes (PNG, JPG, WebP, AVIF, máx. 5 MB) con texto alternativo en ambos idiomas. |
| **Legales** | Cada publicación crea una versión nueva con fecha de vigencia e historial. |
| **Medición y pixels** | IDs públicos de analítica y anuncios, modo de consentimiento y modo de prueba. |
| **Configuración** | Razón social, correos, redes, destinatarios de leads, botón flotante. |
| **Usuarios** | Invitar, cambiar rol, desactivar (solo administradores). |
| **Auditoría** | Registro de quién cambió qué (no se puede editar ni borrar). |
| **Sistema** | Último latido, estado de las integraciones, versión desplegada y "revalidar todo". |

Los saltos de línea de los titulares se controlan escribiendo `\n` en el campo. Los cambios publicados aparecen en el sitio en segundos; si algo no se refresca, use Sistema → "revalidar todo".

---

## 4. Textos marcados [CONFIRMAR] en la especificación

Están publicados tal cual; valídelos o edítelos en Admin → Contenido:

1. **Home → Tres formas de cobrar → frase del panel**: "Y un solo lugar para seguir cada pago: su estado, su liquidación y su monto en dólares."
2. **Home → Banda final**: "…le responderemos en un día hábil."
3. **How it works → Lo que ve usted**: estado de cada pago, liquidación en su billetera, monto en dólares e historial completo.
4. **About → Equipo**: nombres y cargos (sección apagada).
5. **Usuarios del admin**: correos `@walleflow.com` de los tres socios.

Textos que se añadieron porque la especificación no los traía (formulario): error de teléfono, error de mensaje demasiado largo, opción "Choose one", aviso "(opens in a new tab)", título del mensaje de éxito, etiquetas de canales y del botón flotante. Revíselos en el panel.

---

## 5. Medición y privacidad

- Sin IDs configurados no se carga ningún script de terceros.
- Con IDs, cada script espera al consentimiento de su categoría (analítica o marketing). La señal Global Privacy Control del navegador se respeta como rechazo de marketing.
- El pie de página trae "Configuración de cookies" para reabrir las preferencias.
- La notificación interna de un lead va en inglés; la respuesta automática, en el idioma del lead.

---

## 6. Para el abogado (documentos legales v1.0, 2026-12-04)

1. **Derechos de privacidad estatales para todos.** La Política de privacidad concede acceso, corrección, eliminación y exclusión a todos los visitantes, aunque Walle pueda estar por debajo de los umbrales de la mayoría de leyes estatales. Incluye apelación y remisión al fiscal general del estado.
2. **Plazo de respuesta.** "Dentro de 45 días", con prórroga "dentro del plazo que permita la ley".
3. **Bases legales.** Hay un párrafo de "base legal" al estilo GDPR. Mantener o quitar.
4. **Datos de conversión hacia plataformas publicitarias.** La política dice que los envíos del formulario pueden mandar datos técnicos y, solo con consentimiento de marketing, correo y teléfono con hash. Confirmar que coincide con lo que hace el sitio, sobre todo en el modo de exclusión de EE. UU.
5. **Cookie `walle_attr`** (atribución de campañas): hoy se trata como analítica y solo se escribe con consentimiento.
6. **Retención de datos del admin**: "mientras sea necesario por seguridad y obligaciones legales", sin plazo fijo.
7. **Términos del servicio.** Tope de responsabilidad de USD 100; edad mínima 18; jurisdicción exclusiva en Miami-Dade, sin arbitraje ni renuncia a acciones colectivas; el Acuerdo de comercio prevalece sobre los Términos; los cambios sustanciales rigen al publicar la nueva versión con aviso "razonable".
8. **Política de uso aceptable.** Se añadieron categorías más allá de la especificación (sorteos, esquemas multinivel, acceso prepagado, partes de armas de fuego) y una sección de "prácticas prohibidas". "Prevalecen las reglas del socio cuando son más estrictas" debe confirmarse con cada socio de pago.
9. **Divulgaciones.** Afirma que Walle no recibe depósitos, no presta, no paga intereses, no cambia divisas ni activos digitales por cuenta propia y no custodia activos digitales; y que los socios deciden sobre cada negocio y cada pago, y gestionan reembolsos y disputas. Confirmar que es exacto.
10. **"Emitido por un tercero regulado"** (sobre el USDC): texto aprobado en la especificación; el abogado puede querer suavizarlo.
11. **Dirección**: algunos documentos dicen "Nuestra ubicación es …" con el valor de Configuración.
12. **Términos jurídicos en español**: "Acuerdo de comercio", "sociedad de responsabilidad limitada (LLC) de Florida", "fiscal general (*attorney general*)".
13. **Política de reembolsos** (`refunds`, v1.0, vigente desde 2026-12-18). Validar:
    - **Merchant of record.** El texto dice que Walle no es el vendedor ni el *merchant of record* de los bienes o servicios y no es parte de la venta. Confirmar con los contratos de cada socio de pago quién figura como *merchant of record* del cargo con tarjeta (el negocio, el socio o ninguno de los dos para la conversión) y ajustar si hace falta.
    - **Mecánica del reembolso a la tarjeta.** Dice que, cuando es posible, lo procesa el socio que gestionó el pago con sus términos y tiempos; que el reembolso es un pago nuevo financiado por el negocio (la liquidación en USDC no se revierte); que nunca supera la compra original y se expresa en dólares por el importe original. Confirmar con cada socio si admite reembolsos a la tarjeta, cómo los financia el negocio (en USDC o en dólares) y quién asume la diferencia de conversión.
    - **Comisiones no reembolsables.** Las de Walle, las de procesamiento y conversión de los socios y las de red no se devuelven en un pago completado, aunque el negocio reembolse o pierda una disputa, "salvo que el acuerdo de comercio diga otra cosa o la ley lo exija". Comprobar que coincide con el acuerdo de comercio y con lo que cobran los socios.
    - **Contracargos.** Se atribuyen al negocio (contracargos, reversiones, comisiones, penalizaciones y pérdidas) "según su acuerdo de comercio y los términos de los socios". Confirmar que el acuerdo de comercio lo recoge y si Walle puede quedar expuesto frente a un socio.
    - **Avisos de consumo por estado.** Algunos estados exigen avisos concretos sobre políticas de devolución (p. ej., mostrar la política antes de la compra o un reembolso por defecto si no se publica). La política exige al negocio publicar la suya antes de la compra y cumplir la ley; valorar si hace falta algo más, en especial para Florida.
    - **Relación con los Términos.** La política dice que "debe leerse junto con" los Términos y el acuerdo de comercio, y que la limitación de responsabilidad de los Términos se le aplica "en la máxima medida que la ley permita". Pero los Términos (que no se tocaron: siguen en v1.0 del 4-dic-2026) declaran que no rigen los servicios de pago y no citan esta política. Decidir si los Términos la incorporan por referencia, si pasa a ser un anexo del acuerdo de comercio, o ambas cosas.
    - **Privacidad.** La política prevé que Walle comparta registros de la transacción y datos de una disputa con el negocio y con los socios de pago. La Política de privacidad (v1.0) solo describe compartir datos con los socios para la incorporación. Valorar si se amplía la Política de privacidad para cubrir disputas y reembolsos.
    - **Uso aceptable.** La política menciona la suspensión por disputas o reembolsos excesivos "además" de la Política de uso aceptable, que hoy no habla de disputas. Valorar si se añade allí.
    - Español: "comerciante registrado (*merchant of record*)", "contracargos", "emisor de la tarjeta".

El sitio no afirma ningún estatus regulatorio. Si el abogado valida alguno, se añade desde el panel.

---

## 7. Dominio `walleflow.com`: estado y pasos finales de lanzamiento

### Estado comprobado el 5-dic-2026

- `www.walleflow.com` es el dominio principal (200, certificado válido). `walleflow.com` y `walleflow.vercel.app` redirigen a él con 308. El alias técnico `walle-web-lac.vercel.app` sigue activo y su canonical apunta a `www`.
- El DNS está en Cloudflare en modo solo DNS. El correo de Google Workspace (MX, SPF, DMARC) no se tocó.
- `NEXT_PUBLIC_SITE_URL` = `https://www.walleflow.com` (Production): canonical, `hreflang`, `robots.txt`, las 28 URLs del `sitemap.xml`, Open Graph y datos estructurados usan el dominio nuevo.
- Supabase Auth: Site URL `https://www.walleflow.com`; Redirect URLs de `www.walleflow.com`, `walleflow.vercel.app` y `localhost` (`/admin/auth/callback` y `/admin/auth/confirm`).
- El latido diario corre desde Vercel.
- 6-dic-2026: primer administrador activo con segundo factor (paso A). Turnstile configurado en producción y comprobado en `/contact` y `/admin/login` (paso B). CAPTCHA de Supabase Auth activo con Turnstile.
- 7-dic-2026: dominio `walleflow.com` verificado en Resend. En Cloudflare están la DKIM (`resend._domainkey`), el subdominio de rebotes `send.walleflow.com` y DMARC (`p=none`); el MX y el SPF de Google Workspace siguen intactos. En Vercel (Production) están `RESEND_API_KEY` y `EMAIL_FROM` = `Walle <hello@walleflow.com>`, y en **Admin → Configuración** hay un destinatario de leads.

### Pasos que faltan, en orden

**A. Limpieza y primer usuario del panel (usted, 10 min) — hecho el 6-dic-2026**

1. Borre `.env.vercel-import` de la carpeta del proyecto.
2. Invite al primer administrador. El correo debe ser miembro de la organización de Supabase (sin SMTP propio, Supabase solo envía a miembros):

   ```powershell
   $env:NEXT_PUBLIC_SITE_URL="https://www.walleflow.com"; npm.cmd run admin:invite -- su-correo@walleflow.com "Nombre Apellido"
   ```

3. Abra el correo, defina una contraseña de 12 caracteres o más y enrole el segundo factor con una app autenticadora.
4. Entre a `https://www.walleflow.com/admin` → **Sistema** y confirme que Supabase y el latido aparecen bien. Los demás usuarios se invitan desde **Admin → Usuarios**.

**B. Cloudflare Turnstile (quien administre Cloudflare, 15 min) — hecho el 6-dic-2026**

1. Cloudflare → **Turnstile → Add widget**. Hostnames: `walleflow.com` y `localhost`. Modo Managed.
2. En Vercel cree `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY` (Sensitive), **solo en Production**: los previews de Vercel no están entre los hostnames del widget, y sin las claves el formulario usa las demás defensas. No pegue los valores en ningún chat.
3. Redespliegue. Compruebe que **Admin → Sistema** muestra Turnstile configurado y que el control aparece en `/contact` y en `/admin/login`.
4. Solo después, y tras comprobar que puede entrar al panel con el control visible: Supabase → **Authentication → Attack Protection** → activar CAPTCHA con Turnstile y la misma clave secreta. Si se activa antes del paso 3, nadie puede entrar al panel; en ese caso apáguelo.

**C. Correo con Resend (usted, y quien administre Cloudflare para el DNS, 30 min) — pasos 1 a 3 y 5 hechos el 7-dic-2026**

1. Resend → **Domains → Add Domain** → `walleflow.com` (el que quedó verificado).
2. En Cloudflare → DNS cree exactamente los registros que muestre Resend, en modo "DNS only". No toque el MX ni el SPF de Google Workspace del dominio principal: Resend usa su propio subdominio de rebotes (`send.walleflow.com`).
3. Con el dominio verificado: **API Keys** → clave de solo envío → variables `RESEND_API_KEY` (Sensitive) y `EMAIL_FROM` en Vercel → redesplegar. `EMAIL_FROM` debe usar el dominio verificado: `Walle <hello@walleflow.com>`. Con otro dominio (por ejemplo `@send.walleflow.com`) Resend rechaza el envío y los registros de Vercel muestran `[email] …: send failed` con el motivo.
4. Opcional: Supabase → **Authentication → Emails → SMTP Settings**: host `smtp.resend.com`, puerto 465, usuario `resend`, contraseña = una clave de Resend, remitente `hello@walleflow.com`. Luego ponga en las plantillas los enlaces de la sección 1.3. Así los correos de acceso al panel salen del dominio de Walle y se puede invitar a personas que no son miembros de Supabase.
5. **Admin → Configuración** → correos que reciben los leads.
6. En Google Workspace (consola de administración) cree los alias `hello@`, `privacy@` y `security@walleflow.com`. Son las direcciones que el sitio muestra y a las que llegan las respuestas de los visitantes.
7. Prueba: envíe el formulario de `/contact` con un correo suyo. Deben llegar la notificación interna y la respuesta automática, y el lead debe verse en Admin → Leads. Si no llega, revise en Vercel → Logs las líneas `[email]` (dan el código y el motivo de Resend, sin datos del visitante) y en Resend → **Emails** el estado de cada envío.

**D. Indexación (usted)**

1. **Google Search Console** → Añadir propiedad → **Dominio** → `walleflow.com`. Añada en Cloudflare el registro TXT que indique; ya existe un TXT de verificación de Google: no lo reemplace, agregue otro si se lo pide. Alternativa: propiedad de prefijo `https://www.walleflow.com` con metaetiqueta, cuyo código se pega en **Admin → Medición y pixels → Verificación**.
2. **Sitemaps** → enviar `https://www.walleflow.com/sitemap.xml` (28 URLs).
3. **Inspección de URLs** → "Solicitar indexación" para Home, `/es`, How it works, Solutions, los tres verticales, Security, About y Contact.
4. **Bing Webmaster Tools** → importar desde Search Console y enviar el mismo sitemap.
5. **Meta** (si va a pautar): Business Settings → Brand Safety → Domains → `walleflow.com` → código de la metaetiqueta en **Admin → Medición y pixels → Verificación**.
6. A los 3–7 días revise en Search Console: Páginas (indexadas, sin "duplicada"), Mejoras (FAQ y rutas de navegación) y que las versiones `/es` aparezcan como alternativas.

**E. Medición y pauta (usted, cuando tenga los IDs)**

1. **Admin → Medición y pixels**: IDs de GA4, GTM, Google Ads, Meta, TikTok, LinkedIn y Clarity. Active primero el modo de prueba, verifique y apáguelo.
2. Elija el modo de consentimiento: opt-in global (el actual) o "Modo EE. UU.".
3. **Admin → Landings**: páginas `/lp/...` de campaña, siempre con UTMs en los anuncios.

**F. Negocio y legal**

1. Revisión de los seis documentos legales por un abogado de EE. UU. (sección 6).
2. Textos [CONFIRMAR] (sección 4) y decisiones de la sección 1.8.
3. Con todo lo anterior listo, envíe `www.walleflow.com` a la revisión de los socios de pago.

**G. Seguridad de cuentas**

Segundo factor en GitHub, Vercel, Supabase, Cloudflare, Resend y Google Workspace.

**H. Planes de pago y repositorio privado (al final)**

1. **Vercel Pro** (Settings → Billing): Hobby no admite uso comercial; hágalo antes de pautar.
2. **Supabase Pro**: después active la protección de contraseñas filtradas (Authentication → Sign In / Providers → Email; SA-027).
3. **Repositorio privado** (GitHub → Settings → General → Danger Zone → Change visibility; SA-001). Después compruebe que un cambio de prueba despliega en Vercel y que la CI corre. Por confirmar en ese momento: con el plan gratuito de GitHub un repositorio privado de organización puede perder CodeQL y la protección de `main`.

---

## 8. Limitaciones conocidas

- **Artículos**: no existe todavía la sección pública de artículos (Insights). Los artículos programados pasan a publicados en la siguiente ejecución diaria del latido, no al minuto exacto.
- **Subidas de imágenes interrumpidas**: el latido diario borra los archivos huérfanos de más de 24 h.
- **Respuesta automática al visitante**: solo se envía con Turnstile configurado y con un tope global de 30 por hora.
- **Página 404**: responde con el código 404 correcto, pero su contenido aparece al cargar el JavaScript.
- **Añadir un pixel o script de un proveedor nuevo** (uno que no esté en Admin → Medición) requiere código: hay que autorizar sus dominios en la política de seguridad de contenido (`src/lib/security/csp.ts`). Los proveedores ya previstos se autorizan solos al escribir su ID en el panel.
- **Válvula de emergencia de la CSP**: si un cambio futuro hiciera que el navegador bloquee algo legítimo, la variable `CSP_REPORT_ONLY=1` en Vercel (y redesplegar) pasa la política a modo de solo informe mientras se corrige. Quítela después.
- **Rendimiento**: en móvil, Contacto y How it works superan por poco el indicador de 200 ms de bloqueo (TBT) aunque su puntuación de Lighthouse es ≥ 95.
- **Filas de auditoría de las pruebas**: el registro es solo de inserción, así que las de las pruebas automáticas permanecen.
- **Pruebas automáticas del panel**: con el CAPTCHA de Supabase activo, los usuarios de prueba no pueden iniciar sesión (`captcha_failed`), así que `admin-panel.spec.ts` y `admin-shots.spec.ts` no corren contra el proyecto real. Para correrlas: apagar el CAPTCHA unos minutos en Supabase, ejecutarlas y volver a encenderlo; o usar un proyecto de Supabase aparte para pruebas.
- Detalles visuales menores anotados en `docs/PROGRESS.md`.

---

## 9. Cómo pedir cambios a Claude Code

Abra la carpeta del proyecto en Claude Code y pida el cambio en lenguaje normal. Claude lee `CLAUDE.md`, `docs/PROGRESS.md` y `docs/DECISIONS.md` al empezar. Algunos ejemplos:

- "Añade una vertical nueva para X siguiendo las existentes" (antes, confirme que el vertical está permitido en `docs/00-brief.md`).
- "Conecta el dominio walleflow.com siguiendo docs/07" (Prompt 4 del README).
- "Crea la sección pública de artículos (Insights) con los borradores del admin".

Para textos, imágenes, FAQs, SEO, legales, landings y pixels **no hace falta código**: use el panel.

Comandos útiles: `npm run dev` (local), `npm run check` (lint, tipos y pruebas), `npm run build`, `npm run test:e2e`, `npm run links`, `npm run db:seed` (vuelve a sembrar el contenido por defecto sin pisar lo editado).
