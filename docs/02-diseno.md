# 02 · Diseño, movimiento y experiencia

## Revisión v3 (18-dic-2026) · Superficies invertidas

**Esta sección manda sobre la v2 y sobre el resto del documento en todo lo que toca a fondos y color.** Nace de un pedido de los socios: donde el sitio era verde ahora es claro, y donde era claro ahora es verde. Todo lo demás de la v2 sigue vigente (logotipo, lenguaje gráfico, escenas, movimiento, móvil primero, control de pausa).

### La regla

Las cuatro superficies se intercambian por parejas, en todo el sitio público y en las landings de campaña:

| Antes | Ahora |
|---|---|
| `forest` | `cream` |
| `cream` | `forest` |
| `deep` | `white` |
| `white` | `deep` |

Los tokens de cada superficie (`--surface`, `--fg`, `--fg-strong`, `--fg-muted`, `--hairline`, `--ring`, botón primario) **no cambian**: cambia qué superficie usa cada sección. El fondo de la página (`html`, `body`) y el `theme-color` pasan a `cream` con `color-scheme: light`.

Ritmo del Home: hero `cream` → la espera `forest` → recorrido `cream` → formas de cobrar `forest` → custodia `white` → verticales `forest` → preguntas `forest` → cierre `cream` → pie `white`. Páginas interiores: cabecera `cream`, cuerpo `forest`, secciones especiales `white`.

### Lo que no se invierte (cromo y objetos)

- **Navegación**: la píldora sigue siendo de vidrio verde con texto claro, sobre cualquier fondo. Es el ancla de marca sobre la cabecera clara. Lo mismo el menú móvil, el aviso de cookies, la hoja de preferencias, la barra de CTA fija y la franja de vista previa.
- **Objetos de producto**: la tarjeta del cliente sigue clara; las billeteras, el registro de pago y la hoja de checkout siguen oscuros. Son objetos, no fondos.
- **Panel administrativo**, correos e imágenes para redes (`/og`): sin cambios.
- **Dorado**: solo en el instante de la liquidación y nunca como texto sobre superficies claras (no alcanza contraste). Sobre claro, lo que antes era texto dorado pasa a `forest`.

### Baldosas: cómo conviven las piezas gráficas con el fondo nuevo

Cada pieza gráfica fue dibujada para una superficie. Al invertir el fondo hay dos caminos, en este orden de preferencia:

1. **Sin marco**, si la pieza ya se pinta con los tokens de superficie (o tiene un tono `on-forest` / `on-cream`) y se lee bien sobre el fondo nuevo: trazos de la W, corrientes, diagrama de flujo, línea del libro mayor, acordeones, listas.
2. **En baldosa** (`SurfaceTile`), si la pieza depende de su superficie original (vidrio, objetos oscuros, texto claro fijo): la pieza conserva su paleta dentro de un panel de la superficie original, con radio `--radius-glass`, borde fino y relleno generoso, apoyado sobre el fondo invertido. La escena del hero vive en una baldosa `deep` sobre el hero `cream`; el escenario del recorrido, igual. Una pieza clara sobre sección verde va en baldosa `white`.

Reglas de las baldosas: una por pieza, nunca anidadas; ancho completo de su columna; en móvil respetan el borde de la línea del libro mayor; no llevan sombra dura (como mucho una sombra ambiental muy suave sobre claro); el contenido no se recorta ni produce scroll horizontal a 360 px. El resultado debe leerse como viñetas de producto enmarcadas, ordenadas sobre un fondo limpio.

### Texto y contraste

- Titulares sobre claro: `ink` (`text-fg-strong`). Texto secundario sobre claro: `muted`, nunca `sage`.
- Sobre verde: blanco, `mist` y `sage` (este último solo a 16 px o más), como antes.
- Ningún color fijo de texto (`text-white`, `mist`, `sage`, `ink`) fuera de una baldosa o de un objeto: fuera de ellos, solo tokens de superficie.
- WCAG 2.2 AA en todo: las pruebas de axe a 390 y 1440 px deben pasar sin excepciones nuevas.

### Fundido del Home

Se conserva (D-175): cada sección declara su base nueva en `data-surface-base` y el fondo cambia al cruzar la costura. El hero sigue fuera del fundido (D-182), ahora con su base `cream`.

## Revisión v2 (4-dic-2026) · "Liquidez en movimiento"

**Esta sección manda sobre el resto del documento cuando haya contradicción.** Nace de la revisión del dueño: el sitio se sentía plano y con pocos elementos gráficos, y el logotipo junto a la marca "W" parecía una W repetida. Se conserva lo que funciona (paleta, Lato, la línea del libro mayor y la gota que sigue el scroll, el vidrio del cromo) y se cambia la regla de fondo: **cada sección lleva al menos una pieza gráfica construida en código, y el movimiento cuenta la historia del producto**.

### Logotipo en el sitio

- La marca "W" **es la inicial**: el lockup es `LogoMark` + "alle" en Lato 900 minúscula. Nunca la marca seguida de "walle" completo.
- La marca mide la altura de las mayúsculas (≈ 0,74em), apoyada en la línea base, con 0,05em de separación; se lee "Walle".
- Se usa en el nav, en el menú móvil, en el footer (grande) y en el panel admin. El nombre accesible del enlace es "Walle"; "alle" va con `aria-hidden` y `translate="no"`. El texto "alle" sale de `common.logotypeTail`.
- La marca sola (sin "alle") se usa como favicon, en fondos gráficos y cuando el nav se compacta por debajo de 360 px.

### Lenguaje gráfico (solo paleta de marca, todo en SVG/CSS, sin imágenes)

1. **Trazos de la W.** Los tres paralelogramos inclinados de la marca, a gran escala, como fondo de héroes y cierres: `white` al 3–5 % sobre verde, `forest` al 4–6 % sobre crema, con deriva lenta (≤ 24 px en 18–24 s) o entrando trazo a trazo. Nunca compiten con el texto.
2. **La corriente.** Líneas curvas de 1 px (`sage` al 35 % / `hairline`) por las que viajan gotas `teal` (trazo con `stroke-dasharray` animado o gotas con `offset-path`). Conecta objetos entre sí: tarjeta → checkout → billetera. Es la versión horizontal de la línea del libro mayor.
3. **Objetos de producto ilustrados**, planos y geométricos, con el mismo radio y grosor en todo el sitio:
   - *Tarjeta del cliente*: cara `cream`→`mist`, chip `teal`, cuatro grupos de puntos `ink`, sin marca de red, sin número, sin nombre.
   - *Billetera del cliente* (de bolsillo): dos solapas `forest-abyss` con costura punteada `sage`.
   - *Teléfono / hoja de checkout*: vidrio (el `CheckoutSheet` actual).
   - *Billetera del negocio*: tarjeta `forest-abyss` (el `WalletCard` actual) con el destello `gold`.
   - *Nodo de socios*: cápsula de vidrio con el texto "Licensed payment partners" (nunca un nombre ni un logo).
   - *Nodo Walle*: la marca "W" dentro de un círculo con borde punteado: software, al lado del flujo, nunca dentro.
4. **Iconos Lucide** de 1,5 px, ahora permitidos en grande (48–160 px, opacidad baja) como ilustración de cada vertical y de cada principio.

El dorado sigue reservado al instante de la liquidación. No hay monedas, logos de cripto, gráficos de velas ni cohetes. El USDC se muestra como texto ("232.80 USDC"), nunca con el logo del emisor. Todo mockup lleva "Sample" / "Ejemplo".

### Escena del hero: "Del bolsillo a su billetera" (`PaymentScene`)

Reemplaza la hoja estática del hero. Un escenario de proporción fija (sin saltos de diseño) donde cuatro tiempos se suceden en bucle (~11 s), solo con `transform` y `opacity`, en CSS (se reproduce antes de la hidratación):

| Tiempo | Qué pasa | Rótulo del paso |
|---|---|---|
| 1 · 0–22 % | La billetera del cliente entra abajo a la izquierda; la tarjeta sale de ella, se endereza y va al centro. | Card / Tarjeta |
| 2 · 22–50 % | Sube la hoja de checkout; la tarjeta se acopla al campo "Card", los puntos del número se llenan en secuencia, el botón "Pay $240.00" se presiona y aparece la marca de aprobado. | Checkout / Pago |
| 3 · 50–70 % | Una gota `teal` sale del botón y viaja por la corriente pasando por la cápsula "USD → USDC". El checkout se retira al fondo (escala 0,86, opacidad 0,35). | Conversion / Conversión |
| 4 · 70–100 % | Entra la billetera del negocio; la gota cae en ella y se vuelve dorada, el saldo sube a "+ 232.80 USDC", destello dorado, estado "Settled". Pausa y reinicio con fundido. | Settled / Liquidado |

- Debajo del escenario, un indicador de 4 pasos (puntos + rótulo activo) sincronizado con el bucle.
- Un solo objeto protagonista a la vez; los demás quedan detrás, pequeños y atenuados. Así cabe en 360 px.
- Estado sin movimiento (`prefers-reduced-motion`) y de respaldo: composición final estática (checkout atrás, billetera del negocio delante con el saldo, corriente dibujada).
- La gota que cae a la línea del libro mayor al cargar se conserva: sale de la base del escenario.
- Tamaños: móvil ancho completo × ~400 px; desde 1024 px, columna derecha (≈ 480–540 px de ancho × ~560 px).
- Decorativa: `aria-hidden`, el texto de la sección dice lo mismo.

### Piezas gráficas por sección (Home)

| Sección | Pieza |
|---|---|
| Hero | `PaymentScene` + trazos de la W de fondo con deriva. |
| La espera | **La carrera**: dos carriles. Tradicional: cinco casillas de día que se van marcando despacio mientras una gota avanza a saltos. Walle: la gota recorre el carril de una vez y la billetera del final destella en dorado. Ilustrativo, sin escala ni cifras nuevas; los rótulos y valores son los del contenido. |
| Cómo funciona | Se conserva el recorrido fijado con la gota. Pulido móvil. |
| Tres formas de cobrar | Cada forma es una pieza animada: navegador con cursor que pulsa "Pay"; hilo de mensajes donde llega el enlace y se toca; código QR con línea de escaneo. En escritorio, lista a la izquierda que avanza sola (y se puede elegir) y escenario grande a la derecha; en móvil, tres bloques apilados con su pieza encima del texto. |
| Custodia | **Diagrama de flujo** bajo la declaración: tarjeta del cliente → socios de pago licenciados → su billetera, unidos por la corriente con gotas en movimiento; el nodo Walle queda al lado, unido con líneas punteadas (instrucciones), y ninguna gota pasa por él. Horizontal en escritorio, vertical en móvil. Los cuatro principios llevan icono. |
| Verticales | Cada panel suma un icono lineal grande de su vertical detrás del mockup y una entrada con desplazamiento. |
| CTA final | La marca "W" grande se arma trazo a trazo; corrientes que convergen hacia el botón. |

Páginas interiores: `PageHero` admite una pieza gráfica a la derecha (debajo del texto en móvil). How it works → diagrama de flujo; Solutions → composición de los tres iconos de vertical; cada Solution → su mockup con el icono grande; Security → llave + billetera dentro de un anillo punteado que gira despacio; About → la marca "W" armándose; Contact → sin pieza (manda el formulario).

### Movimiento (sustituye el principio "un solo momento orquestado")

- **Escenas** (`data-scene`): coreografías en bucle hechas en CSS. `SceneObserver` las pausa fuera de pantalla (`data-paused`). Solo `transform`, `opacity`, `stroke-dashoffset` y `offset-distance`.
- **Entradas** (`data-rise`): cada bloque gráfico y cada titular H2 entra una vez al aparecer (titulares por líneas con máscara: `data-rise-from="lines"` + `<RevealLines>`; bloques con `data-rise` y `--rise-i` para escalonar). Lo que ya está en pantalla al cargar no se oculta nunca. **El H1 del hero sigue sin animarse (LCP).**
- **Respuesta**: resortes en nav, botones, hojas y acordeones, como antes. Inclinación suave (≤ 4°) al pasar el puntero por los paneles de vertical, solo con puntero fino.
- `prefers-reduced-motion`: ninguna escena se mueve; se muestran los estados finales.
- **Control de pausa** (`MotionToggle`, WCAG 2.2.2): junto a la escena del hero del Home y en el pie de todas las páginas. Pausa y reanuda todas las escenas con `<html data-motion="paused">`. Toda animación en bucle nueva debe vivir dentro de un `data-scene` para que el control y la pausa fuera de pantalla la alcancen.
- Presupuesto intacto: Lighthouse móvil ≥ 95, LCP < 2,0 s, CLS < 0,05. Nada de librerías nuevas, vídeo, Lottie, canvas ni WebGL. Como mucho 2 escenas reproduciéndose a la vez.

### Móvil primero (360–430 px)

- Orden de cada sección: titular → texto corto → **pieza gráfica** → detalle (listas, principios, enlaces). La pieza nunca queda al final ni recortada.
- Hero: H1, lead, botón primario a todo el ancho, enlace secundario como texto subrayado (no un segundo botón), nota de beta y la escena asomando sobre el pliegue.
- Las piezas ocupan el ancho útil completo, con altura fija por `aspect-ratio`; nada produce scroll horizontal.
- Los escenarios horizontales pasan a vertical (diagrama de custodia, carrera) en vez de encogerse hasta ser ilegibles. Texto dentro de las piezas ≥ 13 px.
- La línea del libro mayor sigue a 20 px del borde izquierdo; las piezas la respetan (`ledger-pad`).

### Antipatrones que dejan de aplicar y los que siguen

- Dejan de aplicar: "nada de animaciones de entrada por sección", "iconos en pocos lugares", "todo lo demás es silencioso".
- Siguen: sin fotos de stock, sin estética cripto (monedas, velas, cohetes), sin orbes ni blobs de gradiente, sin rejillas de tarjetas idénticas, sin texto letra por letra, sin flechas en botones, sin palabras del titular en otro color, sin contenido inventado (ni cifras ni movimientos "en vivo" simulados fuera de un mockup rotulado "Sample").

---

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

Mismo sistema, en modo sobrio: fondo `cream`, barra lateral `forest`, tablas y formularios de shadcn/ui re-estilizados con los tokens, Lato. Sin vidrio ni animaciones decorativas; solo transiciones funcionales. Optimizado para escritorio y usable en tablet y móvil: por debajo de `lg` la barra lateral se convierte en una barra superior fija con un botón «Menú» que abre la navegación en un cajón lateral, para que el contenido empiece en la primera pantalla (D-193). El cajón se desliza solo con `transform` y abre con el foco en el panel, sin anillo visible (D-194). Las secciones con páginas propias (Contenido, Legales, SEO) despliegan sus subpáginas en la barra lateral, y las páginas largas llevan bajo la cabecera una barra fija «Ir a la sección» con un botón por bloque (D-195).

## Antipatrones (rechazar en revisión)

- Hero genérico con "número gigante + etiqueta + gradiente", orbes de gradiente o blobs 3D.
- Rejillas de tarjetas idénticas con la misma sombra gris.
- Eyebrow en mayúsculas encima de cada titular; numeración 01/02/03 en contenido que no es secuencia.
- Palabras de un titular pintadas de otro color; flechas "→" en botones; puntos medios decorativos.
- Fotos de stock, monedas, gráficos de velas, cohetes, lenguaje o estética "cripto".
- Animaciones de entrada en cada sección; parallax por todas partes; cursores personalizados.
