# Plan · Fase 3 — Páginas públicas (dirección de arte)

Complementa `docs/02` (manda siempre) y usa el contenido de `docs/03` a través de los fetchers de la fase 2. Este documento fija las decisiones de composición y movimiento que `docs/02` deja abiertas. La página de **Contacto** no se toca aquí: es de la fase 4.

Regla de oro: **una sola pieza memorable** (el recorrido de la gota por el libro mayor). Todo lo demás es tipografía grande, aire y reglas finas. Si una sección empieza a parecer una plantilla de SaaS (tarjetas iguales en fila, iconos en círculos, insignias, degradados), se rehace.

## Sistema común

**Reglas de libro mayor.** El recurso gráfico del sitio son líneas de 1 px: la línea vertical del libro (columna fija) y reglas horizontales que separan "asientos". Sobre verde: `sage` al 40 %. Sobre crema: `forest` al 18 %. Las listas se resuelven como filas con regla, no como tarjetas. Una **doble regla** (dos líneas a 3 px) marca la fila de cierre, como el total de un libro contable.

**Línea del libro (Home).** Recorre todo `<main>`. Escritorio: `x = gutter + 1 columna`; el texto empieza `clamp(28px, 3vw, 56px)` a su derecha. Móvil: a 20 px del borde, contenido con `padding-left: 44px`. Segmento activo en `teal` desde el inicio hasta la gota (`scaleY`, origen arriba). Tras la liquidación, la línea sigue fina y sin gota hasta el CTA final, donde termina en un codo redondeado que apunta al centro.

**La gota.** Círculo `teal` de 12 px con halo radial (24 px, 35 % → 0). Descansa a `30vh` del borde superior mientras se hace scroll (se desplaza con la página por la línea). Con movimiento reducido no existe: los nodos se muestran ya encendidos.

**Fondo interpolado (Home).** Capas fijas a pantalla completa (`forest` base, `cream`, `forest-deep`) cuya **opacidad** sigue el scroll; el cambio ocurre cuando la costura entre dos secciones cruza del 60 % al 40 % del alto de la ventana, y las variables de texto (`--fg`, `--fg-muted`, `--hairline`, `--ring`) cambian a la mitad. Es mejora progresiva: el HTML del servidor trae cada sección con su fondo sólido y su `data-surface`; el cliente activa las capas al montar. Con movimiento reducido se queda el fondo sólido por sección. Tarjetas, mockups y vidrio llevan su propia superficie y no cambian.

**Mockups.** Todos en código (DOM/SVG), con etiqueta "Sample" / "Ejemplo" y los montos de `docs/03`. Sin marcas de terceros, sin números de tarjeta, sin URLs inventadas. El QR es un patrón decorativo determinista (no escaneable), `aria-hidden`.

**Movimiento.** `LazyMotion` + `m` (`domAnimation`); el arrastre del menú móvil carga `domMax` aparte. Revelado por línea con máscara solo en el H2 de la declaración de custodia. Nada de fundidos de entrada por sección.

## Home

1. **Hero** (`forest`, `min-height: 100svh`). Columnas 2–7: H1 `text-display` en tres líneas (saltos del contenido), lead ≤ 52ch, CTA primario + secundario de vidrio, nota de beta en `sage`. Columnas 8–12: **CheckoutSheet** de vidrio (≈ 360 × 440 px, radio 28): etiqueta "Sample checkout", concepto, monto `$240.00` en Lato 900 tabular, fila de tarjeta con icono lineal y puntos, botón "Pay $240.00". En móvil la hoja va debajo del texto.
   - Una **regla fina** sale del botón Pay, baja, gira a la izquierda bajo el hero y se une a la línea del libro. Es el camino de la gota.
   - **Carga orquestada** (una vez, ≤ 2,2 s): el H1 ya está; la hoja sube 24 px con el resorte de hojas; a ~0,9 s el botón se presiona solo (`scale .97`); la gota se desprende, recorre la regla en ~0,9 s y aterriza en la línea con un rebote corto. No bloquea clics ni scroll.
   - Imán ≤ 6 px solo en el CTA primario (puntero fino).
2. **La espera** (`cream`). Columnas 2–7: H2 y cuerpo. Debajo, desplazada a columnas 6–12, la comparación como dos filas con regla: "Traditional card settlement" con una barra larga (`forest`) que **se llena con el scroll** (la espera se siente al desplazarse) y la etiqueta "2–5 business days"; "With Walle" con un trazo corto `teal` que se completa enseguida y "minutes after approval*". Nota al pie `footnote.settlement` en pequeño. Las barras son ilustrativas: sin escala ni cifras añadidas.
3. **Cómo funciona** (`forest`). H2 en flujo normal y luego panel fijado (`sticky`, 100vh dentro de una sección de ~320vh) en escritorio:
   - Sobre la línea del libro, cuatro nodos: Tap (22vh), Approved (44vh), Converted (56vh), Settled (78vh). A la derecha de la línea, los tres pasos: número dorado + etiqueta del nodo como única "eyebrow" permitida, título H3 y texto. El paso activo al 100 %, los otros al 35 %.
   - Columnas 8–12: escenario que cambia con el paso: (1) CheckoutSheet compacta; (2) **registro**: filas con regla que se van asentando ("Approved", "Converted"), etiqueta "Sample"; (3) **WalletCard**: etiqueta de billetera del negocio, saldo que cuenta hasta `+ 232.80 USDC`, "Sample · net of fees".
   - La gota llega a `30vh` = nodo Tap y avanza de nodo en nodo con el progreso (se detiene un instante en cada uno). En Settled se vuelve **dorada**, la tarjeta recibe un único destello dorado y el contador corre (~0,9 s). Es el único uso luminoso del dorado en todo el sitio.
   - Al soltar el panel: definición de USDC en pequeño y enlace terciario "See the full process".
   - Móvil: sin sticky; pasos en vertical, nodo a la izquierda, visual debajo de cada paso, gota avanzando por paso.
4. **Tres formas de cobrar** (`cream`). H2 a la izquierda (columnas 2–6). A la derecha, tres **asientos** con regla, no tarjetas: cada fila con un visual propio y de tamaño distinto (marco de navegador con mini checkout; burbuja de mensaje con un chip "Payment link"; esquina de factura con QR decorativo), título en negrita y texto. Cierra la frase del panel de seguimiento en estilo lead, tras una doble regla.
5. **Custodia** (`forest-deep`, a sangre, 200 px de respiro). **Statement**: "Your money never / sits with us." a `clamp(3rem, 9vw, 9rem)`, blanco, a la izquierda, revelado por línea. Debajo el cuerpo (lead, ≤ 52ch) y los cuatro puntos en 2 × 2 **sin tarjetas**: regla superior, título en negrita, texto. Enlace terciario "How we protect you".
6. **Verticales** (`cream`). Tres **SolutionPanel** escalonados: cada uno ocupa 9 de 12 columnas con desplazamiento alterno (2–10, 4–12, 2–10); superficies blanco / `forest` / blanco; el mockup sobresale 24 px por arriba a la derecha. Mockups: comprobante de depósito ($500.00), factura #1042 con QR ($1,850.00), pedido de menú degustación ($180.00). Enlace "Explore" terciario.
7. **FAQ** (`cream`). Columnas 2–5: H2 y enlace "All questions". Columnas 6–12: acordeón con reglas, pregunta en 20 px negrita, icono de dos líneas que gira a "menos", respuesta en `muted`, altura con resorte.
8. **CTA final** (`forest`). Centrado (única sección centrada): H2, cuerpo, CTA primario, nota de beta. La línea del libro termina aquí en su codo.

## Páginas interiores

Todas: hero en `forest` con `PageHero`, línea fina a la izquierda con un nodo a la altura del H1; contenido en `cream`; banda final `home.cta`.

- **How it works.** "Los dos lados del mismo pago" como **libro abierto**: un panel ancho con lomo central (regla vertical), página izquierda "lo que ve su cliente", derecha "lo que ve usted", cada una con su lista. "Dónde está el dinero" como **tabla real** (`<table>`, tres columnas, reglas, primera columna en negrita) y la fila "En todo momento" bajo doble regla; en móvil, filas apiladas. "Cómo empezar" sobre `forest`: cuatro pasos con número dorado sobre una línea horizontal con nodos (vertical en móvil). Glosario en `cream` como lista de definiciones a dos columnas. FAQs completas con ancla `#faq`.
- **Solutions.** Hero + los tres SolutionPanel en grande.
- **Vertical.** Migas visibles (Solutions / vertical) sobre el H1; H1 en dos líneas, lead, CTA primario; a la derecha su mockup. Usos como tres filas con regla (H3 + texto). Tres FAQs del vertical. `view_solution` se medirá en la fase 5.
- **Security.** El bloque de no custodia como banda `forest-deep` tipo Statement reducido. El resto, filas a dos columnas (título a la izquierda, texto a la derecha) con reglas. Enlaces reales a la Política de uso aceptable y `mailto:` de seguridad.
- **About.** Misión como cita grande (peso 300, `clamp(1.75rem, 3vw, 3rem)`). Creencias: tres filas con la frase en negrita grande, sin numerar. **Ficha de la entidad** con filas etiqueta/valor (razón social exacta, tipo de entidad, sede), pensada para revisores de KYB. Equipo apagado por defecto.
- **Legales.** `cream`, columna de 68ch, índice lateral pegajoso generado de los `##`, versión y fecha de vigencia bajo el H1. Markdown con `react-markdown` + `rehype-sanitize` (sin HTML crudo), enlaces externos con `rel="noopener noreferrer"`; sustitución de `{{legalName}}`, `{{address}}` y correos desde ajustes; `[[cookie-table]]` renderiza la tabla de cookies (en esta fase, las de primera parte).
- **Thank you.** `forest`, nodo relleno en `teal` (asiento registrado), texto y enlace a Cómo funciona. `noindex`.

## Revisión antes de cerrar

Capturas a 390 y 1440 px, EN y ES, de cada página, más: hero tras la carga, el recorrido en sus tres pasos, el momento dorado y la Home completa con movimiento reducido. Se revisan contra los antipatrones de `docs/02`. Sin scroll horizontal en los 8 anchos. Lighthouse móvil ≥ 95 en Home, How it works y una vertical.
