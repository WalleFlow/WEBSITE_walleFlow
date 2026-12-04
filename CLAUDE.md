# Walle — sitio web (`walle-web`)

Sitio público + panel administrativo de **Walle** (marca de *Worldwide Asset Liquidity & Ledger Exchange LLC*, Florida, Miami). Walle es una plataforma de pagos **no custodia** para negocios independientes en EE. UU.: el cliente paga con tarjeta en dólares y el negocio recibe USDC en una billetera que solo él controla, a través de **socios de pago licenciados**. El producto está en **beta privada**.

El sitio tiene cuatro trabajos, en este orden: (1) superar la revisión de dominio/KYB de los socios de pago, (2) darle cara y credibilidad al negocio, (3) captar negocios interesados y ser el destino de la pauta, (4) posicionar en buscadores. El equipo de Walle debe poder editar el contenido sin tocar código.

## Fuente de verdad

| Archivo | Cuándo leerlo |
|---|---|
| `docs/00-brief.md` | Al iniciar cada sesión. Negocio, audiencia, mensajes y lo que **no** se puede decir. |
| `docs/01-arquitectura.md` | Fases 1–2 y cualquier cambio estructural (rutas, i18n, datos, variables de entorno). |
| `docs/02-diseno.md` | Antes de crear o cambiar cualquier componente visual o animación. |
| `docs/03-contenido.md` | Textos EN/ES de cada página, formularios, correos y metadatos SEO. Es el seed de la BD. |
| `docs/04-admin-cms.md` | Esquema de BD, RLS, auth/MFA y módulos del panel. |
| `docs/05-seo-y-pauta.md` | SEO técnico, consentimiento, pixels, eventos, landings de campaña. |
| `docs/06-seguridad.md` | Antes de tocar auth, formularios, headers, uploads o la BD. Plantilla de la auditoría. |
| `docs/07-despliegue.md` | GitHub, Vercel, Supabase, heartbeat, correo, dominio. |
| `docs/08-fases-y-qa.md` | El plan de trabajo por fases, criterios de aceptación y QA final. |
| `docs/09-legal.md` | Requisitos de las páginas legales. |
| `docs/PROGRESS.md` | Lo creas en la fase 0 y lo actualizas al cerrar cada tarea. Es tu memoria entre sesiones. |
| `docs/DECISIONS.md` | Lo creas tú. Registra cada decisión no especificada (qué, por qué, alternativa descartada). |

Prioridad ante contradicciones: este archivo > `00-brief.md` > documento específico. Si algo no está definido, elige la opción más simple y segura, regístrala en `docs/DECISIONS.md` y continúa.

Recursos de marca en `brand/logo/` (marca "W" en SVG/PNG, verde y blanca, cuadrada e icono redondeado). El logotipo "walle" se compone en Lato 900, minúscula.

## Stack

Antes de instalar, verifica la última versión estable con `npm view <paquete> version` y usa la documentación de esa versión (Next.js ≥ 16.3 trae documentación para agentes dentro del paquete; en Next 16 el middleware se llama `proxy.ts`).

- **Next.js** (última estable), App Router, TypeScript `strict`, React Server Components por defecto.
- **Tailwind CSS v4** con tokens en CSS (`@theme`). **shadcn/ui** solo en el admin, re-estilizado con los tokens.
- **next-intl**: inglés por defecto sin prefijo, español en `/es`, rutas localizadas.
- **Motion** (`motion/react`) para animación y **Lenis** para scroll suave. Nada de GSAP ni WebGL salvo necesidad justificada en `DECISIONS.md`.
- **Supabase** (Postgres, Auth, Storage) con `@supabase/ssr`; migraciones SQL versionadas en `supabase/migrations/`.
- **Resend** (correo transaccional), **Cloudflare Turnstile** (anti-spam), **Vercel** (hosting, Cron, Web Analytics, Speed Insights).
- **zod** para toda validación, **React Hook Form** en formularios.
- Pruebas: **Vitest** (unidad) y **Playwright** + `@axe-core/playwright` (e2e, visual, accesibilidad).
- Gestor de paquetes: **npm**.

## Reglas no negociables

### Contenido y cumplimiento
1. **Nunca** nombrar a MoonPay ni a ningún otro proveedor de pagos, on-ramp, banco o red, ni usar sus logos. Siempre "licensed payment partners" / "socios de pago licenciados". El sitio debe seguir siendo verdadero si mañana cambia el proveedor.
2. **Cero contenido inventado**: sin testimonios, logos de clientes, cifras de volumen, número de comercios, premios ni prensa. Los mockups de producto llevan la etiqueta "Sample" / "Ejemplo" y montos netos de comisiones.
3. No afirmar estatus regulatorio no validado por abogado (p. ej., "no somos money transmitter"). Usar solo los textos de divulgación de `docs/03-contenido.md`.
4. Los tiempos de liquidación siempre matizados ("typically within minutes") con nota al pie. Precios: "definidos por negocio durante la beta" hasta que el equipo los publique.
5. Solo los verticales de `docs/00-brief.md`. No mencionar productos regulados ni categorías restringidas.
6. La razón social se muestra **exacta** (valor `legalName` de la configuración) en el footer y en todas las páginas legales.
7. Ningún enlace roto, `href="#"`, botón muerto ni sección vacía. Si una sección no tiene contenido publicado (p. ej., Insights sin artículos, una red social sin URL), su enlace no se renderiza.
8. "walle" en minúscula solo como logotipo; "Walle" en el texto; nunca "WALLE".

### Seguridad
- Secretos solo en `.env.local` y en las variables de Vercel. **Nunca** leas, imprimas ni pidas pegar en el chat el valor de un secreto: indícale al usuario el nombre de la variable y que la escriba él.
- La clave secreta de Supabase solo en código de servidor (`import "server-only"`). **RLS activado en todas las tablas**, sin excepción.
- Cada acción del admin verifica en el servidor sesión, rol y MFA (`aal2`); `proxy.ts` es una capa extra, nunca la única.
- zod en toda entrada; Markdown sanitizado al renderizar; uploads solo imágenes raster ≤ 5 MB (sin SVG).
- Lee `docs/06-seguridad.md` antes de tocar auth, formularios, headers, uploads o la BD.

### Diseño y calidad
- Seguir `docs/02-diseno.md` al pie de la letra. Solo la tipografía Lato. Solo la paleta de marca (y derivados por opacidad o `color-mix`).
- Mobile-first, responsive de 360 a 1920 px. WCAG 2.2 AA. `prefers-reduced-motion` respetado en todo.
- Presupuesto: Lighthouse móvil ≥ 95 en las cuatro categorías (Home, How it works, una Solution, Contact); LCP < 2,0 s, CLS < 0,05, INP < 200 ms.
- Server Components por defecto; `"use client"` solo en islas interactivas.
- Ningún texto visible hardcodeado: la UI sale de `messages/{en,es}.json` y el contenido editable de Supabase, con los valores de `src/content/defaults/` como respaldo si la BD no responde (el sitio público nunca debe caerse por Supabase).

## Comandos (créalos en la fase 1)
- `npm run dev` · `npm run build` · `npm run start`
- `npm run lint` · `npm run typecheck` · `npm run test` · `npm run test:e2e`
- `npm run check` → lint + typecheck + test
- `npm run db:types` → genera `src/lib/supabase/database.types.ts`
- `npm run links` → verifica que todos los enlaces internos respondan 200 contra el servidor local

## Forma de trabajar
- Sigue las fases de `docs/08-fases-y-qa.md` en orden. Al empezar cada fase, planifica (modo plan) y luego implementa sin pedir permiso.
- Al cerrar cada fase: `npm run check` y `npm run build` en verde, capturas de Playwright a 390 px y 1440 px revisadas por ti, commit con Conventional Commits en inglés, push y `docs/PROGRESS.md` actualizado.
- Detente y pregunta solo para: credenciales o IDs (el usuario las escribe en `.env.local` o en Vercel), decisiones de negocio, o acciones irreversibles o con costo (crear recursos de pago, borrar datos, tocar DNS).
- Usa el MCP de Supabase (migraciones, tipos, advisors) y el de Vercel (proyecto, despliegues, logs) de `.mcp.json`. Opera solo sobre los recursos de Walle.
- Las revisiones de seguridad y el QA final los hace un subagente que no escribió el código.
- Si una sesión se interrumpe, retoma desde `docs/PROGRESS.md` y `git log`.

## Convenciones de código
- TypeScript estricto, sin `any`. Alias `@/` → `src/`. Identificadores y comentarios en inglés; documentación del proyecto en español.
- Estructura de carpetas: `docs/01-arquitectura.md`. Un componente por archivo, PascalCase.
- Ramas: `main` = producción; una rama por fase (`phase/01-scaffold`, …) fusionada a `main` al cerrarla.

## Definition of done del proyecto
Checklist final de `docs/08-fases-y-qa.md` completo, `docs/SECURITY_AUDIT.md` sin hallazgos críticos ni altos abiertos, producción desplegada en Vercel con URL pública y `docs/HANDOFF.md` escrito para el equipo de Walle.
