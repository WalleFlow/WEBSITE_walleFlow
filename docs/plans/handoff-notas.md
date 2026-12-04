# Notas para `docs/HANDOFF.md` (se van acumulando durante la construcción)

## Para el abogado (documentos legales v1.0, redactados el 2026-12-04)

1. **Derechos de privacidad estatales para todos.** La Política de privacidad concede acceso, corrección, eliminación y exclusión a todos los visitantes, aunque Walle pueda estar por debajo de los umbrales de la mayoría de leyes estatales. Incluye un paso de apelación y remisión al fiscal general del estado.
2. **Plazo de respuesta.** "Dentro de 45 días" está escrito como compromiso propio, con prórroga "dentro del plazo que permita la ley".
3. **Bases legales.** Hay un párrafo de "base legal" al estilo GDPR (consentimiento, pasos previos a un contrato, interés legítimo, obligación legal). Mantener o quitar.
4. **Datos de conversión hacia plataformas publicitarias.** La política dice que los envíos del formulario pueden mandar datos técnicos y, solo con consentimiento de marketing, correo y teléfono con hash. No detalla que la IP y el user agent se envían desde el servidor. Confirmar que coincide con lo que hace el código, sobre todo en el modo de exclusión de EE. UU.
5. **Categoría de la cookie `walle_attr`.** La política remite a la tabla generada; el equipo debe decidir si se fija antes del consentimiento y cómo se clasifica.
6. **Retención de datos del admin.** Para usuarios del admin y el registro de cambios: "mientras sea necesario por seguridad y obligaciones legales", sin plazo fijo.
7. **Términos del servicio.** Tope de responsabilidad de USD 100; edad mínima 18; jurisdicción exclusiva en Miami-Dade, sin cláusula de arbitraje ni renuncia a acciones colectivas; el Acuerdo de comercio prevalece sobre los Términos; los cambios sustanciales rigen al publicar la nueva versión con aviso "razonable".
8. **Política de uso aceptable.** Se añadieron categorías más allá de `docs/09`: sorteos, esquemas multinivel, acceso prepagado, partes de armas de fuego, y una sección de "prácticas prohibidas" (adelantos de efectivo, dividir una venta en varios pagos, mover fondos entre cuentas). "Prevalecen las reglas del socio cuando son más estrictas" debe confirmarse con cada socio de pago.
9. **Divulgaciones.** Afirma que Walle no recibe depósitos, no presta, no paga intereses, no cambia divisas ni activos digitales por cuenta propia y no custodia activos digitales. Son hechos, no afirmaciones regulatorias, pero hay que confirmar que son exactos. También dice que los socios deciden sobre cada negocio y cada pago, y gestionan reembolsos y disputas.
10. **"Emitido por un tercero regulado".** Los artículos y el sitio describen así al USDC (texto aprobado en `docs/03`). Es una afirmación sobre el emisor que el abogado puede querer suavizar.
11. **Dirección.** Algunos documentos dicen "Nuestra ubicación es {{address}}"; la dirección completa sigue siendo decisión pendiente del equipo.
12. **Términos jurídicos en español.** Revisar "Acuerdo de comercio", "sociedad de responsabilidad limitada (LLC) de Florida" y "fiscal general (*attorney general*)".

## Pendientes del equipo (formulario y correos, fase 4)

- **Turnstile:** crear el widget en Cloudflare (hostnames `walleflow.vercel.app`, `localhost` y luego el dominio) y escribir `NEXT_PUBLIC_TURNSTILE_SITE_KEY` y `TURNSTILE_SECRET_KEY` en Vercel. Hasta entonces el formulario se protege con honeypot, tiempo mínimo y límite de tasa (D-017).
- **Resend:** `RESEND_API_KEY`, dominio de envío `send.walleflow.com` verificado en el DNS. Hasta entonces los leads se guardan pero no se envía ningún correo.
- **Destinatarios de leads:** lista vacía en Admin → Configuración; sin ella no hay notificación interna.
- **Textos añadidos que no estaban en `docs/03`** (revisar en el admin): error de teléfono, error de mensaje demasiado largo, opción "Choose one", aviso "(opens in a new tab)", título del éxito, etiquetas de canales y del botón flotante.
- La notificación interna va siempre en inglés; la respuesta automática, en el idioma del lead.
- El botón flotante de contacto está apagado por defecto.

## Pendientes del equipo (panel admin, fase 6)

**Primer administrador:** `npm run admin:invite -- persona@walleflow.com "Nombre Apellido"` (rol admin por defecto; `--role=editor` para editor). La persona abre el enlace del correo, define una contraseña de al menos 12 caracteres y enrola su TOTP en una app autenticadora.

**Ajustes de Supabase Auth que solo se pueden hacer en el dashboard:**
- Desactivar el registro público (sign-ups).
- Site URL = URL de producción; Redirect URLs: añadir `/admin/auth/callback` y `/admin/auth/confirm` (producción, previews y `http://localhost:3000`).
- Plantillas de correo "Invite" y "Reset password": enlazar a `{{ .SiteURL }}/admin/auth/confirm?token_hash={{ .TokenHash }}&type=invite` (o `type=recovery`).
- Activar CAPTCHA con Turnstile (junto con `NEXT_PUBLIC_TURNSTILE_SITE_KEY`).
- Longitud mínima de contraseña 12 y protección contra contraseñas filtradas.
- Mantener MFA TOTP activo, configurar SMTP propio (Resend) y revisar los límites de tasa.

**Parcial / conocido:**
- Los artículos "programados" se guardan, pero nada los pasa a "publicados" todavía (D-070).
- Una subida de imagen iniciada y no terminada deja un archivo huérfano en Storage (D-065).
- Las filas de auditoría creadas por las pruebas permanecen (el registro es solo de inserción).
