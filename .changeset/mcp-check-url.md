---
"@altasystem/sdk": minor
---

The check `mcp` takes `url`: the address the MCP server must be saved at in the runtime (https, or http on 127.0.0.1); a server saved at another address fails. The proof `alta-mcp` uses it to fail when the runtime holds an older address of the owner's server.
