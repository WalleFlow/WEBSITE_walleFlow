# 03 · Contenido EN / ES

Este documento es el **seed** de la base de datos (`content_sections`, `faqs`, `seo_pages`) y de `src/content/defaults/`. Cada bloque tiene una clave `pagina.seccion`. Los textos de interfaz (botones genéricos, errores, banner) van a `messages/{en,es}.json`.

Reglas: no inventar datos; no nombrar proveedores; las piezas marcadas **[CONFIRMAR]** se publican tal cual pero quedan listadas en `docs/HANDOFF.md` para que el equipo de Walle las valide en el admin. El español usa "usted". Los saltos de línea de titulares se controlan con `\n` en el contenido de cada idioma.

---

## Global

**Tagline** — EN: *Instant settlement, full control of your money.* · ES: *Liquidación instantánea, control total del dinero.*

**Nav** — EN: How it works · Solutions · Security · About · Insights · CTA "Request access" · ES: Cómo funciona · Soluciones · Seguridad · Nosotros · Recursos · CTA "Solicitar acceso". Menú móvil añade "Contact" / "Contacto".

**Nota de beta (debajo de los CTA principales)** — EN: Now onboarding US businesses for our beta. · ES: Estamos incorporando negocios en EE. UU. para nuestra beta.

**Nota al pie de tiempos (`footnote.settlement`)** — EN: Typical settlement time once a payment is approved. Actual times depend on the payment method, identity verification and network conditions. · ES: Tiempo habitual de liquidación una vez aprobado el pago. Los tiempos reales dependen del método de pago, la verificación de identidad y las condiciones de la red.

---

## Home (`home.*`)

### `home.hero`
- **title** — EN: Card payments,\nsettled to a wallet\nyou control. · ES: Pagos con tarjeta,\nliquidados en una billetera\nque usted controla.
- **lead** — EN: Your customers pay by card in US dollars. You receive USDC in your own wallet, typically within minutes. Walle never holds your funds. · ES: Sus clientes pagan con tarjeta en dólares. Usted recibe USDC en su propia billetera, normalmente en minutos. Walle nunca retiene sus fondos.
- **primaryCta** — Request access / Solicitar acceso → contact
- **secondaryCta** — See how it works / Ver cómo funciona → how
- **mockup** — concepto: "Boat rental · Saturday, 9:00 AM" / "Alquiler de bote · sábado, 9:00 a. m."; monto `$240.00`; botón "Pay $240.00" / "Pagar $240.00"; nota "Sample checkout" / "Checkout de ejemplo".

### `home.wait`
- **title** — EN: You made the sale.\nWhy wait days to get paid? · ES: Ya hizo la venta.\n¿Por qué esperar días para recibir el pago?
- **body** — EN: With traditional card processing, funds usually reach your bank account two to five business days after the sale, and some processors hold back part of every sale as a reserve. That is money you have already earned, sitting where you can't use it. · ES: Con el procesamiento tradicional de tarjetas, los fondos suelen llegar a su cuenta bancaria entre dos y cinco días hábiles después de la venta, y algunos procesadores retienen una parte de cada venta como reserva. Es dinero que ya ganó, detenido donde no lo puede usar.
- **compare** — EN: "Traditional card settlement — 2–5 business days" / "With Walle — minutes after approval*" · ES: "Liquidación tradicional con tarjeta — 2 a 5 días hábiles" / "Con Walle — minutos después de la aprobación*" (+ `footnote.settlement`).

### `home.how` (recorrido de 3 pasos)
- **title** — EN: From card to wallet,\nin three steps. · ES: De la tarjeta a la billetera,\nen tres pasos.
- **step1** — EN: **Your customer pays by card.** They check out on your website or open a payment link you sent, and pay in US dollars with their card, like any online purchase. They don't need a crypto wallet. · ES: **Su cliente paga con tarjeta.** Paga en su sitio web o desde un enlace de pago que usted le envía, en dólares y con su tarjeta, como en cualquier compra en línea. No necesita una billetera cripto.
- **step2** — EN: **Walle orchestrates the payment.** Our software routes the payment through licensed payment partners, who process the card and convert the amount to USDC. Every step is recorded. · ES: **Walle orquesta el pago.** Nuestro software dirige el pago a través de socios de pago licenciados, que procesan la tarjeta y convierten el monto a USDC. Cada paso queda registrado.
- **step3** — EN: **USDC lands in your wallet.** The funds arrive in the wallet you designated, a wallet only you control. You decide what comes next: keep them, send them or convert them to dollars with your provider. · ES: **El USDC llega a su billetera.** Los fondos llegan a la billetera que usted designó, una billetera que solo usted controla. Usted decide qué sigue: conservarlos, enviarlos o convertirlos a dólares con su proveedor.
- **nodes** (etiquetas de la línea) — Tap · Approved · Converted · Settled / Pago · Aprobado · Convertido · Liquidado
- **definition** — EN: USDC is a stablecoin: a digital dollar designed to hold a value of one US dollar. It is issued by a regulated third party, not by Walle. · ES: El USDC es una stablecoin: un dólar digital diseñado para mantener el valor de un dólar estadounidense. Lo emite un tercero regulado, no Walle.
- **link** — See the full process / Ver el proceso completo → how

### `home.ways`
- **title** — EN: One checkout,\nthree ways to get paid. · ES: Un checkout,\ntres formas de recibir pagos.
- **web** — EN: **On your website.** Add Walle to your site's checkout. Customers pay by card on a secure, hosted payment page. · ES: **En su sitio web.** Integre Walle al checkout de su sitio. Sus clientes pagan con tarjeta en una página de pago segura.
- **link** — EN: **With a payment link.** Send it by text, email or WhatsApp. Made for deposits, invoices and bookings. · ES: **Con un enlace de pago.** Envíelo por mensaje de texto, correo o WhatsApp. Pensado para depósitos, facturas y reservas.
- **qr** — EN: **With a QR code.** Add it to an invoice, a quote or a booking confirmation. Your customer scans it and pays from their phone. · ES: **Con un código QR.** Agréguelo a una factura, una cotización o una confirmación de reserva. Su cliente lo escanea y paga desde su teléfono.
- **dashboard** [CONFIRMAR para la beta] — EN: And one place to follow every payment: its status, its settlement and its amount in US dollars. · ES: Y un solo lugar para seguir cada pago: su estado, su liquidación y su monto en dólares.

### `home.custody`
- **title** — EN: Your money never\nsits with us. · ES: Su dinero nunca\nse queda con nosotros.
- **body** — EN: Walle is software, not a bank. We don't hold customer or merchant funds, and we never have access to your wallet's keys. Payments are processed by licensed partners and settle directly to the wallet you control. · ES: Walle es software, no un banco. No retenemos fondos de clientes ni de comercios, y nunca tenemos acceso a las llaves de su billetera. Los pagos los procesan socios licenciados y se liquidan directamente en la billetera que usted controla.
- **points**
  - EN: **No custody.** We never hold customer or merchant funds. · ES: **Sin custodia.** Nunca retenemos fondos de clientes ni de comercios.
  - EN: **Your wallet, your keys.** Settlement goes to a wallet you control. We never see or store its private keys. · ES: **Su billetera, sus llaves.** La liquidación va a una billetera que usted controla. Nunca vemos ni guardamos sus llaves privadas.
  - EN: **Licensed partners.** Card processing and conversion are handled by licensed payment partners. · ES: **Socios licenciados.** El procesamiento de tarjetas y la conversión los realizan socios de pago licenciados.
  - EN: **A record of every step.** Each payment leaves a clear trail, from approval to settlement. · ES: **Un registro de cada paso.** Cada pago deja un rastro claro, desde la aprobación hasta la liquidación.
- **link** — How we protect you / Cómo lo protegemos → security

### `home.solutions`
- **title** — EN: Built for the way you sell. · ES: Pensado para su forma de vender.
- **rentals** — EN: **Boat and car rentals.** Take booking deposits and full payments online, and see the funds in your wallet within minutes. · ES: **Alquiler de botes y autos.** Cobre depósitos y reservas en línea, y vea los fondos en su billetera en minutos.
- **homeServices** — EN: **Construction and home services.** Send a payment link for deposits, small jobs and invoices, without waiting for checks to clear. · ES: **Construcción y servicios para el hogar.** Envíe un enlace de pago para anticipos, trabajos pequeños y facturas, sin esperar a que se acrediten los cheques.
- **restaurants** — EN: **Restaurants and bars.** Get paid for online orders, reservations, event tickets and private events. · ES: **Restaurantes y bares.** Reciba pagos por pedidos en línea, reservas, entradas para eventos y eventos privados.
- **link por panel** — Explore / Explorar → solution.*

### `home.faq`
- **title** — EN: Questions, answered. · ES: Preguntas frecuentes.
- Muestra las FAQs marcadas `show_on_home` (1, 2, 3, 4 y 6 de la lista). Enlace "All questions" / "Todas las preguntas" → `/how-it-works#faq`.

### `home.cta`
- **title** — EN: Join the Walle beta. · ES: Únase a la beta de Walle.
- **body** [CONFIRMAR plazo de respuesta] — EN: We're onboarding a limited number of US businesses. Tell us how you sell and we'll reply within one business day. · ES: Estamos incorporando un número limitado de negocios en EE. UU. Cuéntenos cómo vende y le responderemos en un día hábil.
- **cta** — Request access / Solicitar acceso

---

## How it works (`how.*`)

- **hero.title** — EN: How Walle works. · ES: Cómo funciona Walle.
- **hero.lead** — EN: A card payment on one end, USDC in your wallet on the other, and licensed partners handling the regulated steps in between. · ES: Un pago con tarjeta en un extremo, USDC en su billetera en el otro, y socios licenciados a cargo de los pasos regulados entre ambos.
- **sees.title** — EN: Two sides of the same payment · ES: Los dos lados del mismo pago
- **sees.customer** — EN: *What your customer sees:* a payment page or link with your business name and the amount; payment by card in US dollars; an identity check when our partners require it; a confirmation when the payment is complete. · ES: *Lo que ve su cliente:* una página o enlace de pago con el nombre de su negocio y el monto; pago con tarjeta en dólares; una verificación de identidad cuando nuestros socios la requieren; una confirmación cuando el pago termina.
- **sees.merchant** [CONFIRMAR] — EN: *What you see:* each payment's status as it moves, its settlement to your wallet, the amount in US dollars and your full payment history. · ES: *Lo que ve usted:* el estado de cada pago mientras avanza, su liquidación en su billetera, el monto en dólares y su historial completo de pagos.
- **money.title** — EN: Where the money is at each step · ES: Dónde está el dinero en cada paso
- **money.table** (Step / What happens / Who handles it — Paso / Qué ocurre / Quién lo gestiona):
  1. Payment / Pago — The customer pays by card in USD. / El cliente paga con tarjeta en USD. — Licensed payment partner / Socio de pago licenciado
  2. Conversion / Conversión — The amount is converted to USDC. / El monto se convierte a USDC. — Licensed payment partner / Socio de pago licenciado
  3. Settlement / Liquidación — USDC is sent to your wallet. / El USDC se envía a su billetera. — Delivered to the wallet you control / Se entrega en la billetera que usted controla
  - Throughout / En todo momento — Walle coordinates the steps and records each event. / Walle coordina los pasos y registra cada evento. — Walle, as software. Never holds funds. / Walle, como software. Nunca retiene fondos.
- **start.title** — EN: Getting started · ES: Cómo empezar
- **start.steps** (secuencia real, numerada):
  1. EN: **Request access.** Tell us about your business and how you sell. · ES: **Solicite acceso.** Cuéntenos sobre su negocio y cómo vende.
  2. EN: **Verify your business.** Complete a business verification (KYB) with our payment partners: company documents and the identity of its owners. · ES: **Verifique su negocio.** Complete una verificación de empresa (KYB) con nuestros socios de pago: documentos de la empresa e identidad de sus dueños.
  3. EN: **Connect your wallet.** Add the address of a wallet that can receive USDC. If you don't have one yet, we'll help you choose one. · ES: **Conecte su billetera.** Agregue la dirección de una billetera que pueda recibir USDC. Si aún no tiene una, le ayudamos a elegirla.
  4. EN: **Start getting paid.** Add the checkout to your website or send your first payment link. · ES: **Empiece a cobrar.** Agregue el checkout a su sitio web o envíe su primer enlace de pago.
- **glossary.title** — EN: Plain-language glossary · ES: Glosario en lenguaje claro
  - Stablecoin — EN: A digital currency designed to keep a stable value, usually one US dollar. · ES: Moneda digital diseñada para mantener un valor estable, normalmente un dólar.
  - USDC — EN: A dollar stablecoin issued by a regulated third party. · ES: Stablecoin en dólares emitida por un tercero regulado.
  - Wallet / Billetera — EN: Where USDC is kept. Whoever controls its keys controls the funds. · ES: Donde se guarda el USDC. Quien controla sus llaves controla los fondos.
  - Settlement / Liquidación — EN: The moment the funds actually reach your wallet. · ES: El momento en que los fondos llegan de verdad a su billetera.
  - KYB — EN: "Know your business": the verification payment companies do before accepting a business. · ES: "Conozca a su empresa": la verificación que hacen las empresas de pagos antes de aceptar un negocio.
  - Non-custodial / No custodia — EN: Walle never holds or controls your money. · ES: Walle nunca retiene ni controla su dinero.
- **faq** — todas las FAQs publicadas, con ancla `#faq`.

---

## Solutions (`solutions.*`)

- **index.title** — EN: Solutions · ES: Soluciones · **index.lead** — EN: Walle is built for independent US businesses that take deposits, bookings and orders. · ES: Walle está pensado para negocios independientes de EE. UU. que cobran depósitos, reservas y pedidos.

### `solution.rentals`
- **title** — EN: Get paid for every booking,\ndeposit included. · ES: Cobre cada reserva,\ndepósito incluido.
- **lead** — EN: Boat and car rental businesses use Walle to take deposits and full payments online and receive them in USDC, typically within minutes. · ES: Los negocios de alquiler de botes y autos usan Walle para cobrar depósitos y pagos completos en línea y recibirlos en USDC, normalmente en minutos.
- **uses**
  - EN: **Booking deposits.** Send a payment link as soon as a customer reserves a date. · ES: **Depósitos de reserva.** Envíe un enlace de pago en cuanto un cliente reserve una fecha.
  - EN: **Payment in full.** Collect the balance before the rental, online or with a QR code on the booking confirmation. · ES: **Pago completo.** Cobre el saldo antes del alquiler, en línea o con un código QR en la confirmación de la reserva.
  - EN: **Cash flow in high season.** Have funds available for maintenance, fuel and staff when demand peaks. · ES: **Flujo de caja en temporada alta.** Tenga fondos disponibles para mantenimiento, combustible y personal cuando la demanda sube.
- **mockup** — depósito de reserva "Day charter deposit" / "Depósito de alquiler por día", `$500.00`, etiqueta "Sample".

### `solution.home-services`
- **title** — EN: Send a link.\nGet paid for the job. · ES: Envíe un enlace.\nCobre el trabajo.
- **lead** — EN: Contractors and home service businesses use Walle to collect deposits and invoices with a payment link, without waiting for checks or transfers to clear. · ES: Los contratistas y negocios de servicios para el hogar usan Walle para cobrar anticipos y facturas con un enlace de pago, sin esperar a que se acrediten cheques o transferencias.
- **uses**
  - EN: **Project deposits.** Request the deposit the day the quote is approved. · ES: **Anticipos de obra.** Pida el anticipo el mismo día en que se aprueba la cotización.
  - EN: **Small jobs and repairs.** Get paid on the spot when the job is done. · ES: **Trabajos pequeños y reparaciones.** Cobre en el momento en que termina el trabajo.
  - EN: **Invoices.** Add a payment link or QR code to every invoice and quote. · ES: **Facturas.** Agregue un enlace de pago o un código QR a cada factura y cotización.
- **mockup** — factura "Invoice #1042 · Kitchen repair" / "Factura #1042 · Reparación de cocina", `$1,850.00`, QR, etiqueta "Sample".

### `solution.restaurants`
- **title** — EN: Online orders, reservations\nand events, paid by card. · ES: Pedidos en línea, reservas\ny eventos, pagados con tarjeta.
- **lead** — EN: Restaurants and bars use Walle for their online sales: orders, reservation deposits, event tickets and private events. · ES: Los restaurantes y bares usan Walle para sus ventas en línea: pedidos, depósitos de reserva, entradas para eventos y eventos privados.
- **uses**
  - EN: **Online orders.** Accept card payments for pickup and delivery orders. · ES: **Pedidos en línea.** Acepte pagos con tarjeta para pedidos para recoger y a domicilio.
  - EN: **Reservation deposits.** Reduce no-shows by taking a deposit when the table is booked. · ES: **Depósitos de reserva.** Reduzca las ausencias cobrando un depósito al reservar la mesa.
  - EN: **Events and private bookings.** Sell tickets and collect deposits for private events. · ES: **Eventos y reservas privadas.** Venda entradas y cobre depósitos para eventos privados.
- **mockup** — "Saturday tasting menu · 2 guests" / "Menú degustación del sábado · 2 personas", `$180.00`, etiqueta "Sample".

Cada página de vertical termina con 3 FAQs relevantes y el bloque `home.cta`.

---

## Security (`security.*`)

- **hero.title** — EN: Security and compliance. · ES: Seguridad y cumplimiento.
- **hero.lead** — EN: Walle is designed so your money never has to pass through us. · ES: Walle está diseñado para que su dinero nunca tenga que pasar por nosotros.
- **custody** — EN: **Non-custodial by design.** Walle is software that coordinates payments. We don't hold customer or merchant funds and we have no access to your wallet's keys. · ES: **No custodio por diseño.** Walle es software que coordina pagos. No retenemos fondos de clientes ni de comercios y no tenemos acceso a las llaves de su billetera.
- **partners** — EN: **Licensed payment partners.** Card processing, identity checks and conversion to USDC are performed by licensed partners under their own regulatory obligations. · ES: **Socios de pago licenciados.** El procesamiento de tarjetas, las verificaciones de identidad y la conversión a USDC los realizan socios licenciados bajo sus propias obligaciones regulatorias.
- **kyb** — EN: **Verified businesses.** Every business on Walle completes a business verification before it can accept payments. · ES: **Negocios verificados.** Cada negocio en Walle completa una verificación de empresa antes de poder recibir pagos.
- **data** — EN: **Your data.** We don't store card numbers: card details are entered on our partners' secure payment pages. Data is encrypted in transit and at rest by our infrastructure providers, and staff access requires multi-factor authentication. · ES: **Sus datos.** No guardamos números de tarjeta: los datos de la tarjeta se ingresan en las páginas de pago seguras de nuestros socios. Los datos se cifran en tránsito y en reposo por nuestros proveedores de infraestructura, y el acceso del equipo requiere autenticación multifactor.
- **use** — EN: **Responsible use.** Walle is not available for prohibited or restricted activities. See our Acceptable use policy. · ES: **Uso responsable.** Walle no está disponible para actividades prohibidas o restringidas. Consulte nuestra Política de uso aceptable.
- **report** — EN: **Report a security issue.** Write to security@walleflow.com. We acknowledge reports within two business days. · ES: **Reporte un problema de seguridad.** Escriba a security@walleflow.com. Confirmamos la recepción en un plazo de dos días hábiles. [CONFIRMAR plazo]

---

## About (`about.*`)

- **hero.title** — EN: Built in Miami for\nindependent businesses. · ES: Hecho en Miami para\nnegocios independientes.
- **hero.lead** — EN: Walle stands for Worldwide Asset Liquidity & Ledger Exchange. We build payment software that gives businesses faster settlement without giving up control of their money. · ES: Walle significa Worldwide Asset Liquidity & Ledger Exchange. Creamos software de pagos que da a los negocios una liquidación más rápida sin renunciar al control de su dinero.
- **mission** — EN: Our mission is to give every independent business in the United States access to fast, stable settlement in a wallet it controls. · ES: Nuestra misión es dar a cada negocio independiente de Estados Unidos acceso a una liquidación rápida y estable en una billetera que controla.
- **beliefs**
  - EN: **Your money should be yours, sooner.** · ES: **Su dinero debe ser suyo, antes.**
  - EN: **Clear over clever.** We explain fees, settlement and custody in plain words. · ES: **Claridad ante todo.** Explicamos comisiones, liquidación y custodia con palabras simples.
  - EN: **Software, not custody.** We coordinate payments; we don't hold them. · ES: **Software, no custodia.** Coordinamos pagos; no los retenemos.
- **team** (sección opcional, apagada por defecto; nombres y cargos [CONFIRMAR]): César Emilio Castaño Marín, Jaime Orozco, María Alejandra Gómez.
- **company** — EN: Walle is operated by Worldwide Asset Liquidity & Ledger Exchange LLC, a Florida limited liability company based in Miami. · ES: Walle es operado por Worldwide Asset Liquidity & Ledger Exchange LLC, una sociedad de responsabilidad limitada de Florida con sede en Miami.

---

## Contact (`contact.*`)

- **hero.title** — EN: Talk to the Walle team. · ES: Hable con el equipo de Walle.
- **hero.lead** — EN: Tell us about your business and how you sell. We reply within one business day. · ES: Cuéntenos sobre su negocio y cómo vende. Respondemos en un día hábil.
- **form** (etiquetas en `messages`):

| Campo | EN | ES | Reglas |
|---|---|---|---|
| name | Full name | Nombre completo | Requerido, 2–100 |
| email | Work email | Correo de trabajo | Requerido, email válido |
| company | Company name | Nombre de la empresa | Requerido, 2–120 |
| phone | Phone (optional) | Teléfono (opcional) | Opcional. Grupo con una sola etiqueta visible: selector de prefijo (nombre accesible "Country code" / "Código de país"; opciones "<país> (+<código>)" con nombres de `Intl.DisplayNames`, Estados Unidos primero y luego alfabético; valor ISO 3166-1 alfa-2, por defecto US) + número. Se guarda en E.164: con prefijo 1, 10 dígitos (u 11 empezando por 1); con otro prefijo, 4–14 dígitos y ≤ 15 en total; si se escribe con "+", se toma tal cual y se ignora el selector. "00" (o "011" con +1) equivale a "+". Se quita el troncal: "8" con +7 y "0" en los demás, salvo Italia, San Marino, Vaticano y Costa de Marfil. Siempre 7–15 dígitos. Cuba, Irán y Corea del Norte no se ofrecen ni se aceptan (D-197). |
| businessType | Business type | Tipo de negocio | Requerido: Boat or car rentals / Alquiler de botes o autos · Construction or home services / Construcción o servicios para el hogar · Restaurant or bar / Restaurante o bar · Retail store / Tienda minorista · Online store / Tienda en línea · Professional services / Servicios profesionales · Beauty and personal care / Belleza y cuidado personal · Fitness and sports / Gimnasios y deportes · Education and classes / Educación y clases · Events and venues / Eventos y salones · Auto repair and services / Talleres y servicios automotrices · Other (please specify) / Otro (especifique) |
| businessTypeOther | What type of business? | ¿Qué tipo de negocio es? | Solo aparece (justo debajo del selector) y es requerido si se elige "Other"; una línea, 2–80. Se guarda en `leads.business_type_detail`; con otro tipo se ignora. |
| monthlyVolume | Estimated monthly card sales | Ventas mensuales estimadas con tarjeta | Requerido: Under $10,000 / Menos de USD 10.000 · $10,000–$50,000 · $50,000–$250,000 · Over $250,000 / Más de USD 250.000 · Not sure yet / Aún no lo sé |
| message | How can we help? (optional) | ¿En qué le podemos ayudar? (opcional) | ≤ 2000 |
| consentPrivacy | I agree to the Privacy Policy. | Acepto la Política de privacidad. | Requerido (enlace a la política) |
| consentMarketing | Send me occasional product updates. | Quiero recibir novedades ocasionales del producto. | Opcional, desmarcado |

- **submit** — Send request / Enviar solicitud · **pending** — Sending… / Enviando…
- **success** — EN: Thanks, {firstName}. We received your request and will reply to {email} within one business day. · ES: Gracias, {firstName}. Recibimos su solicitud y le responderemos a {email} en un día hábil.
- **errors** — EN / ES:
  - Enter your full name. / Escriba su nombre completo.
  - Enter a valid email, like name@company.com. / Escriba un correo válido, como nombre@empresa.com.
  - Enter your company name. / Escriba el nombre de su empresa.
  - Enter a valid phone number for the country code you chose. / Escriba un teléfono válido para el código de país que eligió.
  - Choose your business type. / Elija su tipo de negocio.
  - Enter your type of business. / Escriba su tipo de negocio.
  - Choose an estimate of your monthly card sales. / Elija un estimado de sus ventas mensuales con tarjeta.
  - Accept the Privacy Policy to continue. / Acepte la Política de privacidad para continuar.
  - We couldn't verify this request. Reload the page and try again. / No pudimos verificar esta solicitud. Recargue la página e intente de nuevo.
  - Too many attempts from this connection. Wait a few minutes and try again. / Demasiados intentos desde esta conexión. Espere unos minutos e intente de nuevo.
  - We couldn't send your request. Try again, or write to {email}. / No pudimos enviar su solicitud. Intente de nuevo o escriba a {email}.
- **channels** — EN: Prefer email? {email} · ES: ¿Prefiere el correo? {email} — más WhatsApp y "Book a call / Agendar una llamada" si están configurados.

## Thank you (`thanks.*`, noindex)
- EN: **Request received.** We'll reply to your email within one business day. Meanwhile, see how Walle works. · ES: **Solicitud recibida.** Le responderemos por correo en un día hábil. Mientras tanto, vea cómo funciona Walle.

## 404
- EN: **This page doesn't exist.** Check the address or go back to the home page. [Go to home] · ES: **Esta página no existe.** Revise la dirección o vuelva al inicio. [Ir al inicio]

---

## FAQs (`faqs`, EN/ES)

1. **Does my customer need crypto or a crypto wallet?** No. Your customer pays by card in US dollars on a secure payment page. Depending on the payment, our partners may ask them to verify their identity. · **¿Mi cliente necesita cripto o una billetera cripto?** No. Su cliente paga con tarjeta en dólares en una página de pago segura. Según el pago, nuestros socios pueden pedirle verificar su identidad.
2. **What is USDC?** A stablecoin: a digital dollar designed to hold a value of one US dollar. It is issued by a regulated third party, not by Walle, and can be kept, sent or converted to dollars with providers that support it. · **¿Qué es el USDC?** Una stablecoin: un dólar digital diseñado para mantener el valor de un dólar estadounidense. Lo emite un tercero regulado, no Walle, y se puede conservar, enviar o convertir a dólares con proveedores que lo admitan.
3. **Does Walle hold my money?** No. Walle is software. Payments are processed and converted by licensed payment partners and settle directly to the wallet you designate. We never hold your funds or your wallet's keys. · **¿Walle retiene mi dinero?** No. Walle es software. Los pagos los procesan y convierten socios de pago licenciados y se liquidan directamente en la billetera que usted designa. Nunca retenemos sus fondos ni las llaves de su billetera.
4. **How fast is settlement?** Typically within minutes after a payment is approved. Times depend on the payment method, identity verification and network conditions. · **¿Qué tan rápida es la liquidación?** Normalmente en minutos después de aprobado el pago. Los tiempos dependen del método de pago, la verificación de identidad y las condiciones de la red.
5. **What do I need to get started?** A business registered in the United States, a wallet that can receive USDC on a supported network (we can help you choose one) and a business verification completed with our partners. · **¿Qué necesito para empezar?** Un negocio registrado en Estados Unidos, una billetera que pueda recibir USDC en una red compatible (le ayudamos a elegirla) y una verificación de empresa completada con nuestros socios.
6. **How much does it cost?** During the beta, pricing is set for each business based on its volume and how it sells. You'll know exactly what you pay before you accept your first payment. · **¿Cuánto cuesta?** Durante la beta, el precio se define para cada negocio según su volumen y su forma de vender. Sabrá exactamente cuánto paga antes de aceptar su primer pago.
7. **What about refunds and card disputes?** They are handled under our payment partners' policies, which we walk you through during onboarding. Keep in mind that a stablecoin transfer can't be reversed once it settles. · **¿Qué pasa con los reembolsos y las disputas con tarjeta?** Se gestionan según las políticas de nuestros socios de pago, que le explicamos durante la incorporación. Tenga en cuenta que una transferencia de stablecoin no se puede revertir una vez liquidada.
8. **How do I turn USDC into dollars in my bank?** Through an exchange or provider of your choice that supports USDC. Walle doesn't perform that conversion. · **¿Cómo convierto el USDC en dólares en mi banco?** Con un exchange o proveedor de su elección que admita USDC. Walle no realiza esa conversión.
9. **How should I account for payments received in USDC?** A sale is business income whatever form the payment takes. Talk to your accountant about how to record it; you'll have each payment's amount in US dollars to make that easier. · **¿Cómo debo registrar los pagos recibidos en USDC?** Una venta es ingreso del negocio, sin importar en qué forma llegue el pago. Consulte con su contador cómo registrarla; tendrá el monto de cada pago en dólares para facilitarlo.
10. **Which businesses can use Walle?** Legally operating businesses in the United States that sell legitimate goods and services. Some categories aren't supported; see our Acceptable use policy. Availability can vary by state. · **¿Qué negocios pueden usar Walle?** Negocios que operan legalmente en Estados Unidos y venden bienes y servicios legítimos. Algunas categorías no están admitidas; consulte nuestra Política de uso aceptable. La disponibilidad puede variar según el estado.
11. **Is Walle available outside the US?** Not yet. During the beta, Walle is available only to businesses in the United States. · **¿Walle está disponible fuera de EE. UU.?** Todavía no. Durante la beta, Walle está disponible solo para negocios en Estados Unidos.

`show_on_home`: 1, 2, 3, 4, 6.

---

## Footer y divulgaciones (`footer.*`)

- Columnas — EN: Product (How it works, Solutions, Security) · Company (About, Contact, Insights) · Legal (Terms of service, Privacy policy, Cookie policy, Acceptable use, Refund policy, Disclosures, Cookie settings) · ES: Producto (Cómo funciona, Soluciones, Seguridad) · Compañía (Nosotros, Contacto, Recursos) · Legal (Términos del servicio, Política de privacidad, Política de cookies, Uso aceptable, Política de reembolsos, Divulgaciones, Configuración de cookies). Si el modo de privacidad de EE. UU. está activo, añadir "Your privacy choices" / "Sus opciones de privacidad".
- **disclosure** — EN: Walle is a software provider. Walle is not a bank and does not hold customer or merchant funds. Payment processing and conversion services are provided by licensed third-party partners, subject to their terms and eligibility requirements. USDC is a stablecoin issued by a third party; Walle does not issue stablecoins. Stablecoins are not legal tender and are not insured by the FDIC. Stablecoin transfers are generally irreversible. · ES: Walle es un proveedor de software. Walle no es un banco y no retiene fondos de clientes ni de comercios. Los servicios de procesamiento de pagos y de conversión los prestan socios externos licenciados, sujetos a sus términos y requisitos de elegibilidad. El USDC es una stablecoin emitida por un tercero; Walle no emite stablecoins. Las stablecoins no son moneda de curso legal ni están aseguradas por la FDIC. Las transferencias de stablecoins por lo general son irreversibles.
- **copyright** — EN: © {year} {legalName}, a Florida limited liability company. Miami, Florida. · ES: © {year} {legalName}, sociedad de responsabilidad limitada de Florida. Miami, Florida.

---

## Banner de consentimiento (`messages.consent`)

- EN: **Your privacy choices.** We use cookies to keep this site working and, with your permission, to measure traffic and the performance of our ads. [Accept all] [Reject non-essential] [Choose] · ES: **Sus opciones de privacidad.** Usamos cookies para que este sitio funcione y, con su permiso, para medir el tráfico y el rendimiento de nuestros anuncios. [Aceptar todas] [Rechazar no esenciales] [Elegir]
- Categorías — Necessary / Necesarias: "Needed for the site to work and to remember your choices." / "Necesarias para que el sitio funcione y recuerde sus opciones." (siempre activas) · Analytics / Analítica: "Help us understand how the site is used." / "Nos ayudan a entender cómo se usa el sitio." · Marketing: "Let us measure our ads and show relevant ones on other platforms." / "Nos permiten medir nuestros anuncios y mostrarle anuncios relevantes en otras plataformas." · [Save choices] / [Guardar opciones]

---

## Correos (Resend)

- **Notificación interna** — Asunto: `New lead: {company} · {businessType} · {monthlyVolume}`. Cuerpo: todos los campos, idioma, página de origen, UTM y clic IDs, y botón "Open in admin" a `/admin/leads/{id}`. Responder-a: el correo del lead.
- **Respuesta automática** — EN asunto: "We received your request" · cuerpo: Hello, thanks for your interest in Walle. We received your request and a member of our team will reply within one business day. If you'd like to add anything, just reply to this email. — The Walle team. · ES asunto: "Recibimos su solicitud" · cuerpo: Hola: gracias por su interés en Walle. Recibimos su solicitud y una persona de nuestro equipo le responderá en un día hábil. Si desea agregar algo, responda a este correo. — El equipo de Walle. Saludo genérico, sin ningún dato escrito por el visitante (SA-005). Pie: razón social, Miami, FL, enlace a la Política de privacidad. HTML con marca (logotipo, verde y crema) + versión de texto plano.

---

## SEO por página (`seo_pages`)

Títulos ≤ 60 caracteres, descripciones ≤ 155. Plantilla de título: `{título} | Walle` salvo en la Home.

| Página | EN title | EN description | ES title | ES description |
|---|---|---|---|---|
| home | Walle: card payments settled in USDC to your wallet | Accept card payments in US dollars and receive USDC in a wallet you control, typically within minutes. Non-custodial payments for US businesses. | Walle: pagos con tarjeta liquidados en USDC | Acepte pagos con tarjeta en dólares y reciba USDC en una billetera que usted controla, normalmente en minutos. Pagos no custodios en EE. UU. |
| how | How it works | From card payment to USDC in your wallet: what your customer sees, where the money is at each step and how to get started. | Cómo funciona | Del pago con tarjeta al USDC en su billetera: lo que ve su cliente, dónde está el dinero en cada paso y cómo empezar. |
| solutions | Solutions for US businesses | Payment links, QR codes and website checkout for rentals, construction and home services, and restaurants and bars. | Soluciones para negocios en EE. UU. | Enlaces de pago, códigos QR y checkout web para alquileres, construcción y servicios para el hogar, y restaurantes y bares. |
| solution.rentals | Payments for boat and car rentals | Take booking deposits and full payments by card and receive USDC in your own wallet, typically within minutes. | Pagos para alquiler de botes y autos | Cobre depósitos y reservas con tarjeta y reciba USDC en su propia billetera, normalmente en minutos. |
| solution.home-services | Payment links for contractors | Collect deposits and invoices by card with a payment link or QR code, and receive USDC in a wallet you control. | Enlaces de pago para contratistas | Cobre anticipos y facturas con tarjeta mediante un enlace de pago o código QR, y reciba USDC en una billetera que usted controla. |
| solution.restaurants | Online payments for restaurants and bars | Get paid by card for online orders, reservation deposits, event tickets and private events, settled in USDC. | Pagos en línea para restaurantes y bares | Reciba pagos con tarjeta por pedidos en línea, depósitos de reserva, entradas y eventos privados, liquidados en USDC. |
| security | Security and compliance | Walle is non-custodial: we never hold your funds or your wallet keys. Licensed partners handle card processing and conversion. | Seguridad y cumplimiento | Walle es no custodio: nunca retenemos sus fondos ni las llaves de su billetera. Socios licenciados procesan las tarjetas y la conversión. |
| about | About Walle | Walle is a Miami-based payments software company building fast, non-custodial settlement for independent US businesses. | Sobre Walle | Walle es una empresa de software de pagos con sede en Miami que crea liquidación rápida y no custodia para negocios de EE. UU. |
| contact | Request access | Tell us about your business and how you sell. The Walle team replies within one business day. | Solicitar acceso | Cuéntenos sobre su negocio y cómo vende. El equipo de Walle responde en un día hábil. |
| legal.* | {Document name} | {Document name} of Walle, operated by Worldwide Asset Liquidity & Ledger Exchange LLC. | {Nombre del documento} | {Nombre del documento} de Walle, operado por Worldwide Asset Liquidity & Ledger Exchange LLC. |
| legal.refunds | Refund Policy | Refund Policy of Walle, operated by Worldwide Asset Liquidity & Ledger Exchange LLC. | Política de reembolsos | Política de reembolsos de Walle, operado por Worldwide Asset Liquidity & Ledger Exchange LLC. |
