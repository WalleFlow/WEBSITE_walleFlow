# Walle — entrega del sitio (`docs/HANDOFF.md`)

Documento para el equipo de Walle. Explica qué quedó construido, qué falta hacer **de su parte**, cómo usar el panel administrativo y cómo pedir cambios.

- Sitio en producción: **https://walleflow.vercel.app** (inglés) y **https://walleflow.vercel.app/es** (español).
- Panel administrativo: **https://walleflow.vercel.app/admin** (interfaz en español).
- Repositorio: `WalleFlow/WEBSITE_walleFlow` en GitHub. La rama `main` es producción: cada cambio que llega a `main` se despliega solo en Vercel.
- Base de datos: proyecto de Supabase `WEBSITE_walleFlow` (ref `ymnywmsyeujxyyvfvlla`).
- Hosting: Vercel, equipo `walle-flow`, proyecto `walle-web`.

> Regla de oro al editar contenido: **nunca** nombrar proveedores de pago, bancos ni redes; nada de testimonios, cifras o clientes inventados; los tiempos de liquidación siempre matizados ("normalmente en minutos") y con su nota al pie.

---

## 1. Paso a paso de su parte (en este orden)

### 1.1 Variables secretas en Vercel (5 minutos) — sin esto el formulario no guarda leads

Las tres variables ya existen en su archivo local `.env.local`. Para no copiarlas a mano hay un archivo listo para importar, `.env.vercel-import`, en la carpeta del proyecto (no se sube a GitHub). Si no existe, créelo con:

```powershell
node scripts/vercel-env-file.mjs
```

1. Vercel → proyecto `walle-web` → **Settings → Environment Variables**.
2. Botón **Import .env** (o arrastre el archivo `.env.vercel-import` sobre el formulario). Marque **Production** y **Preview**, tipo **Sensitive**, y guarde.
3. **Borre** el archivo `.env.vercel-import` de su equipo.
4. **Deployments → último despliegue de producción → Redeploy**.

| Variable | Para qué sirve |
|---|---|
| `SUPABASE_SECRET_KEY` | Guardar leads, invitar usuarios del admin y el latido diario. |
| `CRON_SECRET` | Autoriza el latido diario (`/api/cron/heartbeat`) que evita que Supabase pause el proyecto. |
| `IP_HASH_SALT` | Anonimiza IP y correo en el límite de envíos del formulario y firma el control anti-bots. |

No pegue estos valores en ningún chat. Compruebe después en Admin → Sistema que Supabase aparece "configurado" y, al día siguiente, que hay un latido registrado.

### 1.2 Primer usuario del panel (5 minutos)

En la carpeta del proyecto, con `.env.local` completo:

```powershell
npm run admin:invite -- su-correo@walleflow.com "Nombre Apellido"
```

Llega un correo de invitación. La persona define una contraseña de al menos 12 caracteres y enrola su segundo factor (TOTP) con una app autenticadora (1Password, Google Authenticator, Authy). Sin segundo factor no se puede entrar a nada. Los demás usuarios se invitan desde **Admin → Usuarios** (rol `admin` o `editor`).

### 1.3 Ajustes de Supabase Auth — hecho el 4-dic-2026 (queda lo que depende de planes de pago)

Ya configurado en Supabase → **Authentication**:

- Registro público desactivado ("Allow new users to sign up" apagado). Los usuarios solo entran por invitación.
- Site URL = `https://walleflow.vercel.app`. Redirect URLs: `/admin/auth/callback` y `/admin/auth/confirm` para `https://walleflow.vercel.app` y para `http://localhost:3000`. **Cuando conecte `walleflow.com`, cambie la Site URL y añada las mismas dos rutas con el dominio nuevo.**
- Longitud mínima de contraseña: 12. TOTP activo.

Pendiente, porque el plan gratuito no lo permite:

1. **Protección contra contraseñas filtradas** (Sign In / Providers → Email): solo en plan Pro. Actívela al pasar a Pro; es el único aviso abierto del asesor de seguridad de Supabase.
2. **Plantillas de correo**: Supabase solo deja editarlas con SMTP propio. Con las plantillas por defecto la invitación y la recuperación funcionan igual (el sitio acepta los dos formatos de enlace). Con el SMTP por defecto Supabase solo envía a correos de miembros de la organización y con un límite bajo por hora: invite primero a un correo que sea miembro de la organización de Supabase.
3. Cuando exista Resend (1.5): configure el SMTP propio (Emails → SMTP Settings) para que los correos de acceso salgan del dominio de Walle; entonces puede poner en "Invite user" el enlace `{{ .SiteURL }}/admin/auth/confirm?token_hash={{ .TokenHash }}&type=invite` y en "Reset password" el mismo con `type=recovery`. Cuando exista Turnstile (1.4): activar CAPTCHA con Turnstile en Attack Protection.

### 1.4 Cloudflare Turnstile (anti-spam del formulario)

Cree un widget en Cloudflare Turnstile con los hostnames `walleflow.vercel.app` y `localhost` (después, `walleflow.com` y `www.walleflow.com`). Escriba en Vercel `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY` y redespliegue. Mientras no existan, el formulario se protege con campo trampa, tiempo mínimo y límite de envíos, y **no se envía la respuesta automática al visitante** (medida contra el abuso del correo): el lead se guarda y el equipo recibe su notificación.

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

Los cinco documentos (Términos, Privacidad, Cookies, Uso aceptable, Divulgaciones) están publicados como versión 1.0 en inglés y español. **Deben ser revisados por un abogado de EE. UU.** Puntos concretos para esa revisión en la sección 6. Consulte también si conviene registrar "Walle" como nombre ficticio en Sunbiz.

### 1.10 Dominio `walleflow.com` (al final)

Ver sección 7.

---

## 2. Qué quedó construido

- **Sitio público bilingüe**: Home, How it works, Solutions y tres verticales (alquiler de botes y autos, construcción y servicios del hogar, restaurantes y bares), Security, About, Contact, Thank you, cinco páginas legales y página 404.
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

El sitio no afirma ningún estatus regulatorio. Si el abogado valida alguno, se añade desde el panel.

---

## 7. Conectar el dominio `walleflow.com`

Hágalo cuando el sitio esté aprobado en `walleflow.vercel.app`:

1. Vercel → proyecto → Domains: agregar `walleflow.com` y `www.walleflow.com` (canónico recomendado: el dominio raíz; `www` redirige).
2. En el registrador: crear **solo** los registros que indique Vercel (A del dominio raíz y CNAME de `www`). **No cambie los nameservers ni toque MX, SPF o DKIM de Google Workspace.**
3. Vercel: cambiar `NEXT_PUBLIC_SITE_URL` a `https://walleflow.com` (Production) y redesplegar.
4. Supabase Auth: Site URL y Redirect URLs con el dominio nuevo.
5. Turnstile: añadir los hostnames. Resend: dominio verificado.
6. Google Search Console (verificación por TXT) y Bing Webmaster Tools: enviar `https://walleflow.com/sitemap.xml`. Meta: verificación de dominio.
7. Repetir la comprobación final (`docs/08-fases-y-qa.md`): enlaces, formulario, correos, pixels, cabeceras.
8. Recién entonces, enviar el dominio a la revisión de los socios de pago.

Puede pedirle estos pasos a Claude Code con el "Prompt 4" del `README.md`.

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
- Detalles visuales menores anotados en `docs/PROGRESS.md`.

---

## 9. Cómo pedir cambios a Claude Code

Abra la carpeta del proyecto en Claude Code y pida el cambio en lenguaje normal. Claude lee `CLAUDE.md`, `docs/PROGRESS.md` y `docs/DECISIONS.md` al empezar. Algunos ejemplos:

- "Añade una vertical nueva para X siguiendo las existentes" (antes, confirme que el vertical está permitido en `docs/00-brief.md`).
- "Conecta el dominio walleflow.com siguiendo docs/07" (Prompt 4 del README).
- "Crea la sección pública de artículos (Insights) con los borradores del admin".

Para textos, imágenes, FAQs, SEO, legales, landings y pixels **no hace falta código**: use el panel.

Comandos útiles: `npm run dev` (local), `npm run check` (lint, tipos y pruebas), `npm run build`, `npm run test:e2e`, `npm run links`, `npm run db:seed` (vuelve a sembrar el contenido por defecto sin pisar lo editado).
