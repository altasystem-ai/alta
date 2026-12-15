---
"@altasystem/cli": patch
---

`alta lint` refuses an MCP server whose `env` points npx or uvx at another registry or index, loads code first or
trusts another certificate authority: every `NPM_CONFIG_*`, `UV_*`, `PIP_*`, `PYTHON*`, `LD_*`, `DYLD_*` variable and
the proxy and certificate variables, so the consent's "runs <package>@<version> from npm" stays true.
