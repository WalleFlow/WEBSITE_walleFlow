# 00 · Brief del sitio

## Qué es Walle

Walle es una plataforma de pagos **no custodia** para negocios independientes en **Estados Unidos** (base en Miami, Florida):

- El **cliente final** paga con **tarjeta, en dólares**, desde el sitio web del negocio, un **enlace de pago** o un **código QR**. No necesita saber nada de cripto.
- **Socios de pago licenciados** procesan la tarjeta y convierten el monto a **USDC** (stablecoin de un dólar).
- El **negocio** recibe el USDC directamente en **una billetera que él controla**, normalmente en minutos.
- **Walle es software**: orquesta y registra cada paso. **Nunca retiene fondos** ni tiene las llaves de la billetera del negocio.

Estado: **beta privada**. Walle está incorporando sus primeros negocios. Hoy opera con un socio de infraestructura y sigue evaluando otros; por eso el sitio **no nombra a ningún proveedor** y describe el modelo de forma agnóstica ("licensed payment partners").

Entidad legal: **Worldwide Asset Liquidity & Ledger Exchange LLC**, Florida limited liability company (Sunbiz L26000485688), Miami, FL. El nombre "Walle" viene de las iniciales de la razón social. Dominio previsto: `walleflow.com` (confirmar con el usuario antes de usarlo en metadatos).

## Objetivos del sitio, en orden

1. **Superar la revisión de dominio y KYB de los socios de pago.** Requisitos que publica nuestro socio actual para esa revisión:
   - Sitio **en vivo y público**: ninguna página detrás de contraseña ni login (el admin sí, pero no es parte del sitio público). En Vercel, la protección de despliegue no debe aplicar a producción.
   - **Totalmente funcional**: todas las páginas y enlaces funcionan; nada "en construcción", ni lorem ipsum, ni "coming soon".
   - **Páginas legales completas**: como mínimo Términos y Política de privacidad, que describan claramente el negocio.
   - **Coincidencia de entidad**: la razón social de los documentos de verificación aparece en el footer y en las páginas legales, escrita exactamente igual.
   - **Descripción clara de los servicios.**
   - Presencia en redes (piden enlazar las redes sociales de la empresa).
2. **Dar cara al negocio**: verse como una fintech seria, cara y confiable desde el primer segundo.
3. **Captar negocios** (formulario "Request access") y ser el **destino de la pauta** (Meta, Google, TikTok, LinkedIn) con medición completa.
4. **SEO** a mediano plazo, en inglés y español.
5. **Autonomía del equipo**: textos, FAQs, SEO, landings, legales, pixels y leads se gestionan desde el panel admin.

## Audiencias

| Audiencia | Qué necesita ver |
|---|---|
| Dueños y gerentes de negocios independientes en EE. UU. (primero Miami; muchos hispanohablantes) | Qué gana (cobrar más rápido, control del dinero), cómo funciona sin jerga, que su cliente paga normal con tarjeta, cómo empezar. |
| Equipos de cumplimiento de socios de pago (revisores de KYB) | Qué hace exactamente Walle, que no custodia, quién es la entidad, legales completos, contacto real. |
| Futuros socios, procesadores e inversionistas | Seriedad, claridad del modelo, equipo y entidad. |

**Idiomas:** inglés por defecto (mercado de EE. UU. y revisores), español como segundo idioma completo (comercios hispanohablantes). Ambos con la misma calidad; el español en registro formal ("usted"), sin regionalismos.

## Verticales (los únicos que se mencionan)

1. **Alquiler de botes y autos** — depósitos de reserva y pagos completos en línea.
2. **Construcción y servicios para el hogar** — anticipos, trabajos pequeños y facturas por enlace de pago.
3. **Restaurantes y bares, solo su canal en línea** — pedidos en línea, reservas, entradas a eventos y eventos privados. No se ofrece cobro presencial con datáfono.

El selector «Tipo de negocio» del formulario de contacto tiene más opciones (categorías estándar y no restringidas, más «Otro»), por pedido del propietario (D-197). Esa lista solo clasifica a quien escribe: no amplía los verticales que el sitio promociona ni se usa en otros textos.

## Mensajes clave

- Pagos con tarjeta en USD → USDC en **su** billetera, **normalmente en minutos** (siempre con nota al pie).
- **Walle nunca retiene su dinero.** Es software; lo regulado lo hacen socios licenciados.
- Su cliente **paga como siempre**: tarjeta, en dólares, sin cripto.
- Tres formas de cobrar: **checkout en su sitio, enlace de pago, código QR**.
- Hecho en **Miami** para negocios independientes de EE. UU.
- Tagline oficial: *"Instant settlement, full control of your money."* / *"Liquidación instantánea, control total del dinero."* (solo como firma de marca, no como promesa técnica).

## Lo que el sitio **no** dice nunca

- Nombres de proveedores (MoonPay u otros), bancos, redes de tarjetas o emisores, ni sus logos. "USDC" sí se nombra como término técnico.
- Que Walle "cobra en nombre de" los comercios, que es un banco, exchange, custodio o billetera.
- Afirmaciones regulatorias no validadas (licencias propias, "no somos transmisores de dinero", "cumplimos con X").
- Garantías de tiempo ("instantáneo garantizado", "en 60 segundos"), de precio ("la comisión más baja") o de rendimiento.
- Testimonios, clientes, cifras de tracción o prensa inexistentes.
- Lenguaje de hype cripto ("revolucionario", "to the moon", "web3", "DeFi").
- Péptidos, productos farmacéuticos, cannabis o cualquier categoría restringida; tampoco el análisis de riesgo interno.
- El EIN, documentos de identidad o teléfonos personales de los socios.

## Tono de voz (de la Identidad de Marca v2.0)

Claro, confiable, técnicamente preciso, moderno y humano. Frases cortas, verbos simples, sin superlativos. Se define cada término técnico la primera vez que aparece (USDC, stablecoin, billetera, liquidación, KYB, no custodia). Escribir como un fundador explicándole el negocio a un comercio en la misma mesa.

## Datos de contacto (configurables en el admin; confirmar con el usuario)

- Correo general: `hello@walleflow.com` · privacidad: `privacy@walleflow.com` · seguridad: `security@walleflow.com` (crear como alias en Google Workspace).
- Notificaciones de leads: lista de correos del equipo (César, Jaime, María Alejandra).
- Dirección: en el footer solo "Miami, Florida"; la dirección completa de la entidad aparece en las páginas legales si el equipo lo aprueba (es una decisión pendiente; dejarlo configurable).
- WhatsApp, enlace para agendar llamada y redes sociales: opcionales; solo se muestran si tienen valor.
