# Decisiones

Registro de decisiones no especificadas en `docs/`: qué se decidió, por qué y qué alternativa se descartó.

| # | Fecha | Decisión | Por qué | Alternativa descartada |
|---|---|---|---|---|
| D-001 | 2026-12-04 | Usar el repositorio que creó el usuario, `WalleFlow/WEBSITE_walleFlow`, en vez de crear `walle-web`. | El usuario ya lo creó y entregó la URL. | Crear `walle-web` con `gh repo create`. |
| D-002 | 2026-12-04 | No crear `.mcp.json` a partir de `setup/mcp.json`. | Instrucción del usuario: los MCP se conectan como plugins/conectores de la instalación, para no duplicar servidores. `setup/` se conserva como referencia. | Copiar `setup/mcp.json` como pide `docs/08` (fase 0). |
| D-003 | 2026-12-04 | Node.js 26 (LTS activo en diciembre de 2026) como versión de desarrollo y de Vercel. | Ya instalado; es la LTS vigente. | Fijar una LTS anterior. |
| D-004 | 2026-12-04 | Rama inicial `main` con el kit (CLAUDE.md, docs, brand, setup, README, PROMPT_INICIAL). | `docs/08` fase 0. | — |
