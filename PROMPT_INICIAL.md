# Prompts para Claude Code

Abra una terminal en la carpeta del proyecto (fuera de OneDrive), ejecute `claude` con la cuenta de Walle, apruebe los servidores MCP y pegue el **Prompt 1**. Los demás se usan cuando corresponda.

---

## Prompt 1 · Construcción completa

```
Vas a construir el sitio web completo de Walle en este repositorio: sitio público bilingüe (EN/ES) y panel administrativo, sobre Next.js, Supabase y Vercel. Toda la especificación está en CLAUDE.md y en la carpeta docs/.

1. Lee CLAUDE.md y después todos los archivos de docs/ completos, en orden (00 a 09), antes de escribir código.
2. Ejecuta la Fase 0 de docs/08-fases-y-qa.md: verifica que la carpeta no está dentro de OneDrive, que Node LTS, git y gh están instalados, que gh está autenticado con la cuenta de GitHub de Walle y que los MCP de Supabase y Vercel responden. Crea docs/PROGRESS.md y docs/DECISIONS.md.
3. Luego envíame UN mensaje corto con: (a) el plan de fases, (b) todo lo que vas a necesitar de mí y en qué fase (IDs, cuentas, variables que yo escribiré en .env.local o en Vercel, confirmaciones de costo), y (c) cualquier contradicción o vacío que encuentres en los documentos. Espera mi respuesta solo esta vez.
4. Después avanza fase por fase hasta la Fase 10 sin pedirme permiso entre fases. Detente únicamente para credenciales, decisiones de negocio o acciones irreversibles o con costo, como indica CLAUDE.md.
5. Cierra cada fase con sus criterios de aceptación: npm run check y build en verde, capturas de Playwright revisadas por ti en 390 y 1440 px en ambos idiomas, commit, push y docs/PROGRESS.md al día.
6. El diseño es el corazón de este proyecto: debe sentirse fino, caro, minimalista y tipo iOS, con el concepto "libro mayor líquido" de docs/02-diseno.md. Antes de dar por cerrada la Fase 3, revisa tus capturas contra la lista de antipatrones de ese documento y corrige lo que se parezca a una plantilla genérica.
7. Al terminar: auditoría de seguridad con un subagente independiente (docs/06 → docs/SECURITY_AUDIT.md), QA final completo, despliegue a producción en Vercel con URL pública *.vercel.app y docs/HANDOFF.md para el equipo.

Nunca leas ni me pidas pegar en el chat el valor de un secreto: dime el nombre de la variable y yo la escribo. Nunca menciones a MoonPay ni a ningún proveedor de pagos en el sitio.
```

---

## Prompt 2 · Retomar en una sesión nueva

```
Retoma el proyecto Walle. Lee CLAUDE.md, docs/PROGRESS.md y docs/DECISIONS.md, revisa git status y git log, y continúa con la siguiente tarea pendiente de docs/08-fases-y-qa.md siguiendo las mismas reglas.
```

---

## Prompt 3 · Pedir un cambio puntual

```
Lee CLAUDE.md y docs/02-diseno.md. Cambio solicitado: <describa el cambio>. Hazlo en una rama nueva, verifica con npm run check, build y capturas en 390 y 1440 px, y abre un PR con el resumen y las capturas.
```

---

## Prompt 4 · Conectar el dominio (cuando el sitio esté aprobado en *.vercel.app)

```
Vamos a conectar el dominio walleflow.com siguiendo la sección "Dominio" de docs/07-despliegue.md. Agrega los dominios en Vercel, dime exactamente qué registros DNS debo crear en mi registrador (sin tocar MX, SPF ni DKIM de Google Workspace), espera mi confirmación de que los creé, y luego completa los pasos 3 a 9 y el QA final sobre el dominio.
```
