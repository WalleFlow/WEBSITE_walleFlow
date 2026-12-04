# Plan · Fase 1 — Base del proyecto y sistema de diseño

Rama `phase/01-scaffold`. Complementa `docs/01`, `docs/02` y `docs/08`; si algo choca, mandan esos documentos y `CLAUDE.md`.
Se ejecuta en dos etapas: **A (andamiaje)** y **B (sistema de diseño y cromo)**. Nadie hace commit ni push: lo hace la sesión principal tras revisar.

## Versiones verificadas (2026-12-04, `npm view`)

next 16.5.0 · react / react-dom 19.3.1 · typescript 7.0.2 · tailwindcss / @tailwindcss/postcss 4.3.5 · next-intl 4.16.3 · motion 14.14.0 · lenis 1.3.30 · zod 4.6.7 · vitest 5.1.2 · @playwright/test 1.65.2 · @axe-core/playwright 4.14.1 · eslint 10.16.0 · eslint-config-next 16.5.0 · prettier 3.10.2 · prettier-plugin-tailwindcss 0.8.1 · lucide-react 1.87.0.

Antes de fijar cada una, comprobar `peerDependencies` (sobre todo TypeScript 7 y ESLint 10 contra `next`, `eslint-config-next` y `typescript-eslint`). Si una versión mayor no es compatible, usar la última compatible y anotarlo en `docs/DECISIONS.md`. Leer la documentación para agentes que trae `next` dentro de `node_modules/next` y la de next-intl 4 antes de escribir código.

## Etapa A — Andamiaje

1. **Proyecto**: Next App Router, TS `strict` (+ `noUncheckedIndexedAccess`), alias `@/` → `src/`, sin `any`. Montaje manual (la carpeta no está vacía; no usar `create-next-app` aquí). `poweredByHeader: false`, `reactStrictMode`.
2. **Scripts** (`package.json`): `dev`, `build`, `start`, `lint`, `typecheck`, `test` (Vitest, una pasada), `test:e2e` (Playwright), `check` (lint + typecheck + test), `links` (`scripts/check-links.mjs`: rastrea desde `/` y `/es` contra `http://localhost:3000`, sigue enlaces internos y falla si alguno no responde 200 o si encuentra `href="#"`), `shots` (capturas de revisión, ver etapa B), `format`. `db:types` se añade en la fase 2.
3. **Tooling**: ESLint flat config (next core-web-vitals + typescript), Prettier con plugin de Tailwind, Vitest (entorno node; jsdom solo si hace falta), Playwright con proyecto chromium y `webServer` sobre `next build && next start` (puerto 3000), `@axe-core/playwright`.
4. **i18n (next-intl)** en `src/lib/i18n/{routing,request,navigation}.ts`:
   - `locales ['en','es']`, `defaultLocale 'en'`, `localePrefix 'as-needed'`, `localeDetection: false`.
   - `pathnames` con **rutas internas en inglés y externas localizadas**, todas estáticas (tabla de `docs/01`), incluidas las de vertical y legales una por una, p. ej. `'/solutions/rentals': { en: '/solutions/rentals', es: '/soluciones/alquileres' }`, `'/legal/terms': { en: '/legal/terms', es: '/legal/terminos' }`. Así `[slug]` y `[doc]` reciben siempre la clave interna (`rentals`, `construction-home-services`, `restaurants-bars`; `terms`, `privacy`, `cookies`, `acceptable-use`, `disclosures`) y el selector de idioma conserva la página con `usePathname()` + `<Link locale>`.
   - Insights y `/lp` quedan para sus fases (no se enlazan aún).
   - Mensajes en `src/messages/{en,es}.json`. Tipado de mensajes y de rutas activado.
5. **`src/proxy.ts`** (nombre de Next 16): compone el middleware de next-intl y añade la detección exigida por `docs/01`: **solo** en `/`, **solo** si no hay cookie `NEXT_LOCALE` y el `User-Agent` no es de un bot, si `Accept-Language` prefiere español → 307 a `/es`. Con cookie `NEXT_LOCALE=es` en `/` → `/es`. Las URL explícitas nunca se redirigen. La lógica de decisión va en una función pura (`src/lib/i18n/detect.ts`) con pruebas unitarias. `matcher` excluye `/admin`, `/api`, `/_next`, archivos estáticos y rutas especiales.
6. **Rutas** (`src/app/[locale]/…`, layout raíz con `<html lang>`; `generateStaticParams` + `setRequestLocale`; todo estático):
   - `(site)`: home, `how-it-works`, `solutions`, `solutions/[slug]`, `security`, `about`, `contact`, `legal/[doc]`, `thank-you`.
   - En esta fase cada página renderiza solo su cabecera real (H1 + lead de `docs/03`) con un componente `PageHero`; el contenido completo llega en la fase 3. Legales: H1 = nombre del documento. Nada de "próximamente" ni lorem.
   - 404 localizada (`not-found.tsx` + `[...rest]` que llama a `notFound()`), con el texto de `docs/03`.
7. **Contenido**: textos de interfaz (nav, footer, botones, 404, etiquetas a11y) en `messages`. Cabeceras de página y ajustes del sitio en `src/content/defaults/` (`en.json`, `es.json`, `settings.ts` con `legalName = "Worldwide Asset Liquidity & Ledger Exchange LLC"`, correos `hello@/privacy@/security@walleflow.com`, redes vacías, `insightsEnabled: false`). Ningún texto visible hardcodeado en componentes. Los saltos `\n` de los titulares se respetan.
8. **Cabeceras** (`next.config.ts` → `headers()`): `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictiva, `Cross-Origin-Opener-Policy: same-origin`, HSTS solo en producción, y **`Content-Security-Policy-Report-Only`** con la política base de `docs/06` (se aplica de verdad en la fase 9).
9. **Iconos y manifest**: `app/icon.png`, `app/apple-icon.png` y `app/favicon.ico` generados desde `brand/logo/walle-logo-icono-redondeado.png` (script puntual con `sharp`), `manifest.ts` (name "Walle", `theme_color` y `background_color` `#0B4740`).
10. **Pruebas mínimas**: unitarias de `detect.ts` y de la tabla de rutas (cada clave tiene EN y ES, sin duplicados). E2E: cada ruta responde 200 en EN y ES con `<html lang>` correcto y un solo H1.

Aceptación etapa A: `npm run check` y `npm run build` en verde; `npm run links` sin errores.

## Etapa B — Sistema de diseño y cromo

### Tokens (`src/styles/globals.css`, `@theme`)
- Colores exactos de `docs/02`. Profundidad solo por mezcla: `--color-forest-deep: color-mix(in oklab, #0B4740 78%, black)` y `--color-forest-abyss: color-mix(in oklab, #0B4740 60%, black)`. Sin hex nuevos.
- Escala tipográfica de `docs/02` como utilidades (`text-display`, `text-h1`, `text-h2`, `text-h3`, `text-lead`, `text-body`, `text-small`, `text-tagline`) con su peso, interlineado y tracking. `text-wrap: balance` en titulares, `pretty` en párrafos, `tabular-nums` como utilidad.
- Radios: `--radius-glass: 28px`, `--radius-card: 20px`, `--radius-field: 14px`, píldora. `corner-shape: squircle` vía `@supports`.
- Curva `--ease-ios: cubic-bezier(0.32, 0.72, 0, 1)`. Márgenes laterales `--gutter: clamp(20px, 5vw, 64px)`; contenedor 1280 px (1440 para piezas visuales).
- **Superficies**: atributo `data-surface="forest" | "cream" | "deep"` que fija `--fg`, `--fg-muted`, `--fg-strong`, `--hairline`, `--ring` para que los componentes se adapten sin variantes duplicadas. Sobre forest: fuerte `white`, cuerpo `mist`, secundario `sage` (solo ≥ 16 px). Sobre crema: `ink` / `muted`, anillo de foco `forest`.
- Foco visible global: `outline: 2px solid var(--ring); outline-offset: 3px`. `::selection` en teal translúcido.
- Material de vidrio como utilidades `glass` (sobre verde) y `glass-light` (sobre crema) con el CSS de `docs/02`, y respaldo sólido con `@supports not (backdrop-filter: blur(1px))`.

### Tipografía
Lato con `next/font/google`: una llamada para normal 300/400/700/900 (`subsets: ['latin']`, `display: 'swap'`, variable `--font-lato`) y otra para itálica 400 **sin preload** (variable `--font-lato-italic`, usada solo por `text-tagline`). Verificar en la doc de Next que `latin-ext` siga disponible por `unicode-range` sin precargarse; si no, añadirlo a `subsets`.

### Movimiento (`src/components/motion/`)
- `springs.ts`: `ui = { type:'spring', stiffness:380, damping:34, mass:0.9 }`, `sheet = { type:'spring', stiffness:260, damping:30 }`, `easeIos`.
- `SmoothScroll`: Lenis (`lerp 0.1`, `smoothWheel`, sin `syncTouch`), importado de forma diferida tras la primera inactividad, desactivado con `prefers-reduced-motion` y fuera de `(site)`.
- Solo `transform`, `opacity`, `clip-path`, `filter`. Con movimiento reducido: estados finales y fundidos ≤ 150 ms.

### Componentes (`src/components/site/`)
**Logo** — marca "W" (path de `brand/logo/walle-logo-blanco.svg`, `fill="currentColor"`, `aria-hidden`) + "walle" en Lato 900 minúscula, tracking −0,03em. Enlace a home con nombre accesible "Walle".

**Nav** — píldora de vidrio fija, centrada, a 16 px del borde superior, ancho según contenido (máx. `100% − 2·gutter`), alto 60 px, radio píldora.
- Escritorio (≥ 1024 px): logo · enlaces (How it works, Solutions, Security, About) · LangSwitch · CTA teal de 44 px.
- Enlaces 15 px / 400 en `mist`; el activo (`aria-current="page"`) en blanco. Un resaltado de vidrio (`rgb(255 255 255 / .08)`, píldora) se desliza con el resorte `ui` hacia el enlace bajo el puntero o con foco y descansa en el activo. Sin subrayados ni puntos.
- Al bajar 80 px se compacta: `scale(.94)` con origen arriba al centro y vidrio más opaco (70 %). Se oculta (`translateY(-140%)`, `--ease-ios`, 320 ms) al bajar rápido (> 900 px/s) pasado 320 px; reaparece con cualquier scroll hacia arriba, al llegar arriba o cuando el foco entra en la nav.
- Móvil (< 1024 px): logo · CTA (mismo texto) · botón de menú de 44 px con icono de dos líneas que pasa a "cerrar".
- Con movimiento reducido: sin compactar ni ocultar.

**LangSwitch** — control segmentado EN | ES de vidrio; cada opción es un `<Link>` real (`<a hreflang lang>`) de 44 × 36 px visual y área táctil ≥ 44 px, `aria-label` "English" / "Español", `aria-current="true"` en el activo. El pulgar (blanco al 16 % con borde interior luminoso) se desliza con el resorte `ui` de forma optimista al hacer clic. Navega a la página equivalente.

**MobileMenu** — `<dialog>` nativo abierto con `showModal()` (foco atrapado, `Esc`, capa superior). Hoja inferior de vidrio (forest al 72 %, blur 28 px), alto `92dvh`, esquinas superiores de 28 px, agarradera de 36 × 5 px. Entra desde abajo con el resorte `sheet`; se arrastra hacia abajo para cerrar (> 120 px o velocidad > 500 px/s); fondo `forest-abyss` al 60 %. Contenido alineado a la izquierda: enlaces en Lato 900 de 2 rem (How it works, Solutions, Security, About, Contact), luego LangSwitch, CTA teal a todo el ancho y la nota de beta. Bloquea el scroll del fondo y devuelve el foco al botón al cerrar.

**Button** — `primary` (sobre verde: teal + texto ink; sobre crema: forest + texto blanco, resuelto por `data-surface`), `secondary` (vidrio), `tertiary` (texto con subrayado que crece desde la izquierda con `scaleX`). Tamaños `lg` 52 px y `md` 44 px, peso 700, píldora. Presión `scale(.97)` con resorte. Sin flechas ni iconos pegados. Renderiza `<Link>` o `<button>`.

**SkipLink** — primer elemento enfocable, visible solo con foco, lleva a `#main`.

**PageHero** — H1 de página + lead, alineado a la izquierda, ancho máx. de lead 52ch, respiro superior `clamp(140px, 18vh, 220px)`. En la Home (provisional hasta la fase 3): H1 `text-display`, lead, CTA primario + secundario y la nota de beta en `sage`.

**Footer** — sobre `data-surface="deep"`. Columna izquierda: "walle" en Lato 900 a `clamp(4rem, 9vw, 8.5rem)`, blanco, y debajo el tagline en itálica; a la derecha tres columnas (Product / Company / Legal) con enlaces 16 px en `mist`, subrayado animado al pasar. Debajo, una línea fina (`sage` al 40 %), el correo de contacto, las redes (solo las que tengan URL), el texto de divulgación en `mist` a 14 px con medida ≤ 68ch y el copyright con `legalName` exacto. "Cookie settings" e Insights no se renderizan hasta que existan (fases 5 y 6). Enlace "Contact" presente.

**NotFound** — verde, alineado a la izquierda: una línea vertical fina con un nodo hueco (un asiento que no existe), H1, texto y botón "Go to home".

### Capturas de revisión
`npm run shots`: Playwright recorre todas las rutas en EN y ES a 390 y 1440 px (página completa) y guarda en `test-results/shots/{locale}-{ruta}-{ancho}.png`, más: menú móvil abierto (390), nav compactada tras scroll (1440) y foco visible en el primer enlace (1440).

### E2E de la fase
Selector de idioma conserva la página en todas las rutas (ida y vuelta); menú móvil abre, atrapa el foco, cierra con `Esc` y devuelve el foco; skip link; axe sin violaciones en todas las rutas a 390 y 1440; sin scroll horizontal en 360, 390, 430, 768, 1024, 1280, 1440 y 1920; `prefers-reduced-motion` no rompe nada.

Aceptación etapa B: `npm run check`, `npm run build`, `npm run test:e2e` y `npm run links` en verde; Lighthouse móvil ≥ 95 en `/` (medir y reportar las cuatro categorías).
