---
"@altasystem/sdk": patch
"@altasystem/cli": patch
---

The password or key of a flow is kept for one space: another space is asked for its own, and the check `flow-secret` reads the secrets file every engine reads, never the environment of the server.
