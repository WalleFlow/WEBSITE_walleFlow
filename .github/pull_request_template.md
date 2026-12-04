## Qué cambia y por qué

<!-- Una o dos frases. -->

## Checklist

- [ ] No nombra proveedores de pagos, on-ramps, bancos ni redes; solo "socios de pago licenciados" / "licensed payment partners".
- [ ] No inventa contenido: sin testimonios, logos de clientes, cifras, premios ni prensa. Los mockups llevan la etiqueta "Sample" / "Ejemplo".
- [ ] Sin afirmaciones regulatorias ni promesas de tiempo o precio fuera de los textos de `docs/03-contenido.md`.
- [ ] Ningún texto visible hardcodeado: sale de `messages/{en,es}` o del contenido editable (con respaldo en `src/content/defaults/`).
- [ ] Sin enlaces rotos, `href="#"`, botones muertos ni secciones vacías.
- [ ] `npm run check` y `npm run build` pasan en local.
- [ ] Cambio visual: capturas a 390 px y 1440 px adjuntas.
- [ ] Cambio sensible (auth, formularios, BD, uploads, headers): zod en toda entrada, RLS activado en tablas nuevas, sesión + rol + MFA (`aal2`) verificados en el servidor, sin secretos en el código.
- [ ] Decisiones no especificadas registradas en `docs/DECISIONS.md`.
