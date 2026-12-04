# 02 · Diseño, movimiento y experiencia

## Concepto: "El libro mayor líquido"

Walle = *Worldwide Asset **Liquidity** & **Ledger** Exchange*. El sitio convierte esas dos palabras en su lenguaje visual:

- **Ledger (libro mayor):** una línea fina y continua recorre la Home de arriba abajo, como el margen de un libro contable. Las secciones se "asientan" sobre ella como entradas del registro.
- **Liquidity (liquidez):** el dinero en movimiento es una **gota de teal** que nace en el botón de pago del hero y viaja por esa línea a medida que el usuario hace scroll, hasta "liquidarse" en la billetera del negocio, donde se vuelve **dorada** (el único momento en que el dorado brilla).
- **iOS:** el cromo de la interfaz (nav, selector de idioma, hojas modales, banner de cookies, mockup del checkout) usa materiales tipo *Liquid Glass*: translúcidos, con desenfoque, borde interior luminoso y física de resorte. El contenido no es vidrio; el vidrio es solo para lo que el usuario toca.

**Dónde se gasta la audacia:** en una sola cosa memorable, el recorrido de la gota por el libro mayor. Todo lo demás es silencioso, preciso y con mucho aire. Lujo = espacio, tipografía grande y movimiento que responde, no adornos.

**Sensación buscada:** banca privada suiza diseñada por el equipo de interfaz de Apple. Fino, caro, sereno, seguro.

## Paleta (marca v2.0)

| Token | Hex | Rol en el sitio |
|---|---|---|
| `forest` | `#0B4740` | Superficie principal. El sitio es mayoritariamente verde profundo ("la bóveda"). |
| `cream` | `#F5F2EA` | Superficies de lectura: secciones de contenido largo, legales, artículos, formularios. |
| `white` | `#FFFFFF` | Tarjetas sobre crema, campos de formulario, texto sobre verde en titulares. |
| `teal` | `#2FB08E` | El dinero en movimiento: la gota, la línea activa, foco, estados de éxito, CTA sobre verde. |
| `gold` | `#D9A23B` | Solo el instante de la liquidación y los números de paso. Escaso a propósito. |
| `ink` | `#15211F` | Texto sobre claros y texto de botones teal. |
| `muted` | `#5E6D69` | Texto secundario sobre claros. |
| `mist` | `#E8EFEA` | Texto de cuerpo sobre verde. |
| `sage` | `#9FB5AE` | Texto secundario sobre verde. |

Profundidad: tonos más oscuros del verde **solo** con `color-mix(in oklab, #0B4740 X%, black)` y transparencias de los colores de marca; no se introducen hex nuevos. El blanco puro y el negro puro no se usan como fondo.

### Contraste medido (WCAG 2.2)

| Combinación | Ratio | Uso permitido |
|---|---|---|
| mist / forest | 9,03 | Cuerpo de texto |
| white / forest | 10,56 | Titulares |
| sage / forest | 4,87 | Texto secundario (≥ 16 px) |
| gold / forest | 4,61 | Números, etiquetas cortas |
| teal / forest | 3,88 | **Solo** texto ≥ 24 px o 19 px bold, iconos, bordes, foco |
| ink / cream | 14,79 · forest / cream 9,43 · muted / cream 4,85 | Texto sobre crema |
| teal / cream 2,43 · gold / cream 2,04 | — | **Nunca texto**; solo decoración y bordes |
| ink / teal | 6,08 | Texto de botones teal |
| white / teal | 2,72 | **Prohibido** |

## Tipografía

Una sola familia, como exige la marca: **Lato** (vía `next/font/google`, pesos 300, 400, 700, 900 y 400 itálica, `display: swap`, subset latin + latin-ext). La personalidad sale de los **extremos de peso** (900 contra 300) y de la escala, no de una segunda fuente.

| Rol | Tamaño (clamp) | Peso | Interlineado | Tracking |
|---|---|---|---|---|
| Display (H1 del hero) | `clamp(2.75rem, 5.5vw + 1rem, 6.75rem)` | 900 | 0,96 | −0,035em |
| H1 de página | `clamp(2.5rem, 4vw + 1rem, 5rem)` | 900 | 1,0 | −0,03em |
| H2 | `clamp(2rem, 3vw + 1rem, 3.75rem)` | 900 | 1,04 | −0,025em |
| H3 | `clamp(1.25rem, 0.8vw + 1rem, 1.625rem)` | 700 | 1,2 | −0,01em |
| Lead | `clamp(1.125rem, 0.5vw + 1rem, 1.5rem)` | 300 | 1,45 | 0 |
| Cuerpo | `1.0625rem` | 400 | 1,6 | 0 |
| Pequeño / notas al pie | `0.875rem` | 400 | 1,5 | 0,005em |
| Tagline | `1.125rem` | 400 itálica | 1,4 | 0 |

- Medida de línea: cuerpo ≤ 68 caracteres; lead ≤ 52; titulares ≤ 16 palabras y equilibrados con `text-wrap: balance`; párrafos con `text-wrap: pretty`.
- Cifras con `font-variant-numeric: tabular-nums` (montos, contadores, tiempos).
- Los titulares grandes son elementos de diseño: se cortan en líneas con intención (control manual de saltos por idioma en el contenido) y se revelan por línea con máscara en su primera aparición. **El H1 del hero no se anima** (es el LCP): está visible desde el primer frame.
- Etiquetas en *sentence case*. Las "eyebrows" en mayúsculas de los documentos de marca **no** se usan sobre cada título: solo donde aportan información real (el número y nombre de cada paso del recorrido).
- Sin palabras resaltadas en otro color o en itálica dentro de un titular. Sin flechas "→" pegadas a los botones. Sin cadenas con puntos medios ("A · B · C") como adorno.

## Retícula y composición

- 12 columnas, ancho máximo de contenido 1280 px (1440 px para piezas visuales), márgenes laterales `clamp(20px, 5vw, 64px)`.
- **Alineación a la izquierda**, composición asimétrica. Nada centrado salvo el CTA final y momentos puntuales.
- La **línea del libro mayor** ocupa una columna fija: en escritorio a la altura de la columna 2; en móvil a 20 px del borde izquierdo, con el contenido desplazado a su derecha.
- Ritmo vertical generoso: secciones de 120–200 px de alto de respiro en escritorio, 72–96 px en móvil.
- Jerarquía de radios (no un radio único para todo): cromo de vidrio = píldora o 28 px con esquinas continuas (`corner-shape: squircle` como mejora progresiva); tarjetas de contenido = 20 px; campos = 14 px; botones = píldora.
- Nada de rejillas de tarjetas idénticas con la misma sombra. Cada sección tiene una composición propia.

```
HOME — escritorio (1440)
┌───────────────────────────────────────────────────────────────┐
│            ( walle   How · Solutions · Security · About  EN|ES  [Request access] )   ← nav de vidrio flotante
│                                                               │
│  │  Card payments,                         ┌──────────────┐   │
│  │  settled to a wallet                    │  checkout    │   │  ← hoja de vidrio (mockup)
│  │  you control.                           │  $240.00     │   │
│  │  lead…                                  │  [ Pay ]  ●──┼── gota teal
│  │  [Request access] [See how it works]    └──────────────┘   │
│  ●  (la gota cae a la línea)                                  │
│  │                                                            │
│  │  You made the sale. Why wait days…    2–5 days ━━━━━━━━━━  │  ← fondo transita a crema
│  │                                        Walle   ━          │
│  ●  Step 1 — Your customer pays by card   [mockup]            │  ← sección fijada (sticky):
│  ●  Step 2 — Walle orchestrates           [registro]          │     la gota avanza con el scroll
│  ●  Step 3 — USDC lands in your wallet    [billetera ✦ dorado]│
│  │                                                            │
│  │  One checkout, three ways to get paid (web · link · QR)    │
│  │  Your money never sits with us.  (declaración a sangre)    │
│  │  Built for the way you sell (3 verticales, paneles)        │
│  │  FAQ                                                       │
│  ╰─ Join the Walle beta  [Request access]                     │
└───────────────────────────────────────────────────────────────┘
```

## Superficies de la Home (secuencia)

Hero en `forest` → "La espera" transiciona a `cream` → "Cómo funciona" vuelve a `forest` (sección fijada con la gota) → "Tres formas de cobrar" en `cream` → "Su dinero nunca se queda con nosotros" en `forest` profundo, declaración tipográfica a toda la pantalla → Verticales en `cream` → FAQ en `cream` → CTA final y footer en `forest`.

El cambio de fondo entre secciones se interpola con el scroll (un fondo fijo cuyo color sigue el progreso), y el color del texto cambia en el umbral para no pasar nunca por contrastes ilegibles.

## Material de vidrio (Liquid Glass)

```css
/* base sobre fondos verdes */
background: color-mix(in oklab, var(--color-forest) 55%, transparent);
backdrop-filter: blur(24px) saturate(170%);
border: 1px solid rgb(255 255 255 / 0.14);
box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.18), 0 10px 40px -12px rgb(0 0 0 / 0.45);
```

- Variante clara sobre crema (`cream` al 65 % con borde `forest` al 8 %).
- Brillo especular: gradiente radial sutil que sigue al puntero en escritorio (solo en elementos interactivos).
- Refracción con `feDisplacementMap` solo como mejora en Chromium; en Safari/Firefox, desenfoque normal. Sin `backdrop-filter` → fondo sólido equivalente.
- Máximo 3 capas de vidrio visibles a la vez (rendimiento en móvil).

## Componentes del sitio

- **Nav flotante:** píldora de vidrio centrada a 16 px del borde superior. Se compacta al bajar 80 px, se oculta al hacer scroll rápido hacia abajo y reaparece al subir. Contiene logotipo, 4–5 enlaces, selector de idioma y CTA. En móvil: logotipo + CTA corto + botón de menú que abre una **hoja** (bottom sheet) a pantalla casi completa con física de resorte, arrastrable para cerrar, foco atrapado y `Esc` para cerrar.
- **Selector EN/ES (slider):** control segmentado tipo iOS con un "pulgar" de vidrio que se desliza con resorte. Implementado como **dos enlaces `<a hreflang>`** (rastreables y accesibles), `aria-current` en el activo, área táctil ≥ 44 px. Conserva la página equivalente.
- **Botones:** primario sobre verde = fondo `teal`, texto `ink`; primario sobre crema = fondo `forest`, texto `white`; secundario = vidrio; terciario = texto con subrayado animado. Estado de presión con escala 0,97 y resorte. Imán sutil (≤ 6 px) solo en el CTA del hero.
- **CheckoutSheet (mockup):** hoja de pago genérica de vidrio (sin marcas de terceros): concepto, monto, botón "Pay $240.00", nota "Sample checkout". Construida en código, no imagen.
- **WalletCard (mockup):** tarjeta de billetera con saldo que sube al liquidarse ("+ 232.80 USDC", etiqueta "Sample · net of fees") y destello dorado único.
- **LedgerLine:** SVG de trazo de 1 px (`sage` al 40 %) con segmento activo `teal`; marcas de paso como nodos; la gota es un círculo con un brillo radial.
- **StepEntry:** número dorado, título, texto, visual. Solo en el recorrido de 3 pasos y en "Cómo empezar" (que sí son secuencias).
- **Statement:** titular a sangre de 2–3 líneas con tipografía display, para "Your money never sits with us".
- **SolutionPanel:** paneles amplios por vertical con un mockup contextual (depósito de reserva, factura con QR, pedido en línea), no tarjetas idénticas.
- **FAQ:** acordeón accesible (`<details>`/`<summary>` mejorado o Radix), altura animada con resorte, un ítem abierto a la vez opcional.
- **ContactForm:** campos grandes, etiqueta siempre visible, errores en línea, envío optimista con estado de carga, éxito con animación de "registro asentado" en la línea.
- **ConsentBanner:** hoja de vidrio inferior, compacta, sin bloquear la lectura; panel de preferencias como hoja modal.
- **FloatingContact (opcional desde el admin):** botón circular de vidrio abajo a la derecha que despliega WhatsApp / correo / agendar llamada. Oculto en `/lp/*` si ya hay formulario visible.
- **Footer:** logotipo grande en Lato 900, tagline en itálica, columnas de enlaces, correo, redes, divulgaciones legales y razón social exacta.
- **Páginas legales y artículos:** fondo crema, columna de lectura de 68 caracteres, índice lateral pegajoso en escritorio, fecha de vigencia visible.

Iconografía: lineal de 1,5 px (Lucide), en pocos lugares. Sin ilustraciones de stock, sin fotos de stock de personas, sin monedas ni cohetes cripto. El "imaginario" son los mockups de producto construidos en código y la línea del libro mayor. El admin permite subir fotografía propia por vertical más adelante.

## Movimiento

Principio: **un solo momento orquestado + movimiento que responde al usuario**. Nada de "fade-up" genérico en cada sección.

1. **Carga del hero (una vez, ≤ 2,2 s, no bloquea nada):** el titular ya está visible; la hoja de checkout sube con resorte, el botón "Pay" se presiona solo, se desprende la gota y cae a la línea del libro mayor.
2. **Recorrido de liquidación (scroll):** en "Cómo funciona" la sección queda fijada (`position: sticky`) mientras la gota avanza por la línea (`pathLength` ligado a `useScroll`). Cada nodo se enciende al pasar: *Tap → Approved → Converted → Settled*. En *Settled* la billetera recibe el saldo con un contador y la gota se vuelve dorada. Al salir de la sección, la línea sigue fina hasta el CTA final.
3. **Respuesta a interacciones:** resortes en nav, selector, hojas, acordeones, botones y formulario.

Presets:
- Resorte de interfaz: `{ type: "spring", stiffness: 380, damping: 34, mass: 0.9 }`.
- Resorte de hojas: `{ type: "spring", stiffness: 260, damping: 30 }`.
- Curva no elástica (estilo hoja de iOS): `cubic-bezier(0.32, 0.72, 0, 1)`, 240–480 ms.
- Lenis: `lerp: 0.1`, `smoothWheel: true`, sin `syncTouch` (en táctil manda el scroll nativo). Desactivado en `/admin` y con movimiento reducido.

Reglas:
- Animar solo `transform`, `opacity`, `clip-path` y `filter`. Pausar todo lo que esté fuera de pantalla (`IntersectionObserver`).
- `prefers-reduced-motion`: sin Lenis, sin sticky animado, sin gota viajera; se muestran los estados finales y transiciones de opacidad ≤ 150 ms.
- Ninguna animación retrasa contenido ni interacción. Ningún texto aparece letra por letra.

## Responsive

Puntos de prueba obligatorios: 360, 390, 430, 768, 1024, 1280, 1440, 1920 px. En móvil la sección fijada del recorrido se convierte en una secuencia vertical simple con la línea al borde izquierdo y la gota avanzando por paso (sin sticky largo). Áreas táctiles ≥ 44 × 44 px. Sin scroll horizontal en ningún ancho. La nav nunca tapa el inicio de una sección enlazada (`scroll-margin-top`).

## Accesibilidad (WCAG 2.2 AA)

Enlace "Saltar al contenido", un solo H1 por página, encabezados en orden, foco visible (`outline` 2 px `teal` con desplazamiento 3 px, también sobre crema con anillo `forest`), navegación completa por teclado, hojas modales con foco atrapado, `aria-live` en el formulario, textos alternativos, controles con nombre accesible, sin información transmitida solo por color.

## Panel admin

Mismo sistema, en modo sobrio: fondo `cream`, barra lateral `forest`, tablas y formularios de shadcn/ui re-estilizados con los tokens, Lato. Sin vidrio ni animaciones decorativas; solo transiciones funcionales. Optimizado para escritorio y usable en tablet.

## Antipatrones (rechazar en revisión)

- Hero genérico con "número gigante + etiqueta + gradiente", orbes de gradiente o blobs 3D.
- Rejillas de tarjetas idénticas con la misma sombra gris.
- Eyebrow en mayúsculas encima de cada titular; numeración 01/02/03 en contenido que no es secuencia.
- Palabras de un titular pintadas de otro color; flechas "→" en botones; puntos medios decorativos.
- Fotos de stock, monedas, gráficos de velas, cohetes, lenguaje o estética "cripto".
- Animaciones de entrada en cada sección; parallax por todas partes; cursores personalizados.
