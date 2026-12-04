# walle-web · Kit de construcción del sitio de Walle

Esta carpeta contiene todo lo que Claude Code necesita para construir el sitio web de Walle (público bilingüe + panel administrativo) en las cuentas de Walle de GitHub, Vercel y Supabase. Aquí no hay código todavía: hay especificación, marca y configuración.

```
walle-web/
├── README.md              ← esta guía (para el equipo de Walle)
├── PROMPT_INICIAL.md      ← los prompts que se pegan en Claude Code
├── CLAUDE.md              ← instrucciones permanentes que Claude Code lee en cada sesión
├── setup/
│   ├── mcp.json              ← se copia como .mcp.json (conexión con Supabase y Vercel)
│   └── claude-settings.json  ← se copia como .claude/settings.json (bloquea lectura de secretos y push forzados)
├── .env.example           ← variables de entorno que hará falta llenar
├── .gitignore · .gitattributes
├── brand/logo/            ← logos oficiales (SVG y PNG)
└── docs/
    ├── 00-brief.md            negocio, objetivos, mensajes y lo que no se dice
    ├── 01-arquitectura.md     stack, mapa del sitio, rutas EN/ES, datos, variables
    ├── 02-diseno.md           concepto "libro mayor líquido", tokens, componentes, movimiento
    ├── 03-contenido.md        todos los textos en inglés y español + SEO
    ├── 04-admin-cms.md        panel admin, base de datos y seguridad de datos (RLS)
    ├── 05-seo-y-pauta.md      SEO técnico, cookies, pixels, eventos, landings de campaña
    ├── 06-seguridad.md        requisitos y auditoría de seguridad
    ├── 07-despliegue.md       GitHub, Vercel, Supabase, heartbeat, correo, dominio
    ├── 08-fases-y-qa.md       plan por fases, criterios de aceptación y QA final
    └── 09-legal.md            requisitos de las páginas legales
```

## Lo que se va a construir

- Sitio **multipágina** en inglés (principal) y español, con selector EN/ES tipo slider: Home, Cómo funciona, Soluciones (alquileres; construcción y servicios; restaurantes y bares), Seguridad, Nosotros, Contacto, Recursos (blog, oculto hasta que haya artículos), 5 páginas legales y landings de campaña.
- Diseño de lujo tipo iOS: nav flotante de vidrio, una gota de "liquidez" que recorre la página por una línea de "libro mayor" a medida que se hace scroll, tipografía Lato y paleta oficial de Walle.
- **Panel admin** con MFA: leads, contenido EN/ES, FAQs, artículos, landings, SEO, legales, pixels, configuración, medios, usuarios, auditoría y estado del sistema.
- **Módulo de pauta**: banner de cookies con Consent Mode v2, GTM/GA4/Google Ads, Meta Pixel + Conversions API, TikTok, LinkedIn y Clarity activables desde el admin; captura de UTM y clic IDs en cada lead; landings `/lp/...` sin menú.
- SEO técnico completo, formulario de contacto con anti-spam y correos automáticos, **heartbeat** diario para que Supabase no se pause, auditoría de seguridad documentada.
- El sitio **no menciona a MoonPay** ni a ningún proveedor: habla de "socios de pago licenciados", así sigue siendo válido si cambian o suman procesadores.

## Antes de abrir Claude Code (una sola vez)

1. **Copie esta carpeta fuera de OneDrive**, por ejemplo a `C:\dev\walle-web`, y trabaje ahí. OneDrive sincroniza miles de archivos de `node_modules` y `.next` y bloquea archivos durante la instalación y el build. La copia de respaldo del código será GitHub; esta carpeta en OneDrive queda como referencia.
2. Instale en el PC: **Node.js LTS**, **Git for Windows** y **GitHub CLI**. Luego, en una terminal: `gh auth login` con la cuenta de GitHub de Walle.
3. Inicie sesión en **Claude Code** con la cuenta de Walle.
4. En **Supabase** (cuenta de Walle): cree un proyecto llamado `walle-web`, región **East US (N. Virginia)**, y guarde la contraseña de la base de datos en un gestor de contraseñas. Copie el **Project ref** (Settings → General).
5. Active los dos archivos de configuración de Claude Code. En PowerShell, dentro de `C:\dev\walle-web`:
   ```powershell
   Copy-Item setup\mcp.json .mcp.json
   New-Item -ItemType Directory -Force .claude | Out-Null
   Copy-Item setup\claude-settings.json .claude\settings.json
   ```
   Después abra `.mcp.json` y reemplace `REEMPLAZAR_CON_PROJECT_REF` por el Project ref de Supabase.
6. En **Vercel** (cuenta de Walle): tenga el equipo listo. El plan gratuito (Hobby) es solo para uso personal no comercial; para Walle corresponde **Pro**.
7. Más adelante (Claude Code lo pedirá en la fase 4): cuenta de **Resend** (correo) y de **Cloudflare** (Turnstile, anti-spam). Ambas tienen plan gratuito.

## Arrancar

1. Abra una terminal en `C:\dev\walle-web` y ejecute `claude`.
2. Acepte los servidores MCP de `.mcp.json` cuando se lo pregunte. Luego escriba `/mcp`, entre a **supabase** y a **vercel** y autentíquese en el navegador.
3. Pegue el **Prompt 1** de `PROMPT_INICIAL.md`.
4. Claude Code hará la verificación inicial y le enviará un mensaje con el plan, lo que necesita de usted y cualquier duda. Respóndale y déjelo trabajar.
5. Si cierra la sesión o se llena el contexto, use el **Prompt 2** para retomar.

**Secretos:** cuando Claude Code pida una clave, escríbala usted en `.env.local` (local) o en las variables de entorno de Vercel. No la pegue en el chat; el proyecto está configurado para que Claude Code no lea esos archivos.

## Lo que le van a pedir (y cuándo)

| Fase | Qué |
|---|---|
| 0 | Confirmar el *owner* del repositorio en GitHub (usuario u organización de Walle). |
| 2 | URL y claves de Supabase en `.env.local` (Settings → API keys). |
| 4 | Claves de Turnstile y Resend; verificar el subdominio de envío `send.walleflow.com` en el DNS. Correos que reciben los leads. |
| 5 | IDs de pixels y medición (pueden quedar vacíos y llenarse luego desde el admin). |
| 6 | Correos de los usuarios del admin; cada uno configura su MFA con una app autenticadora. |
| 10 | Confirmar la creación del proyecto en Vercel (plan Pro) y escribir las variables de producción. |

## Decisiones pendientes del equipo

Claude Code dejará todo funcionando con valores por defecto y los listará en `docs/HANDOFF.md`, pero conviene resolverlos antes de enviar el sitio a revisión:

- [ ] Confirmar el dominio **walleflow.com**.
- [ ] Crear en Google Workspace los alias `hello@`, `privacy@` y `security@walleflow.com`.
- [ ] Decidir si la dirección completa de la LLC (es un apartamento) aparece en las páginas legales o solo "Miami, Florida".
- [ ] Mostrar o no la sección de equipo (nombres y cargos de los tres socios).
- [ ] Confirmar el compromiso de respuesta "en un día hábil".
- [ ] Confirmar qué verá el comercio en la beta (estado de pagos, historial en USD); si no estará listo, ajustar esos textos en el admin.
- [ ] Crear al menos la página de **LinkedIn** de Walle (la revisión de socios pide redes sociales).
- [ ] Revisión de las 5 páginas legales por un **abogado de EE. UU.** La Política de uso aceptable excluye *research chemicals* y productos farmacéuticos sin licencia, en línea con lo declarado a los socios de pago.
- [ ] Consultar con el abogado si conviene registrar "Walle" como nombre ficticio (*fictitious name*) en Sunbiz, ya que la marca difiere de la razón social.

## Después de la construcción

1. Revisar el sitio en la URL `*.vercel.app`, el panel admin y `docs/SECURITY_AUDIT.md`.
2. Conectar el dominio con el **Prompt 4** (sin tocar los registros de correo de Google Workspace).
3. Verificar el dominio en Google Search Console y Meta, y enviar el sitemap.
4. Enviar el dominio a la revisión de los socios de pago (checklist al final de `docs/08-fases-y-qa.md`).

## Costos recurrentes previstos

Vercel Pro (por miembro del equipo, mensual), Supabase Free al inicio y Pro cuando entren leads reales, Resend y Cloudflare Turnstile gratuitos en este volumen, y el dominio que ya tienen. Verifique los precios vigentes en cada servicio antes de contratar.
