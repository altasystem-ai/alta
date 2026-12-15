---
"@altasystem/ui-core": patch
"@altasystem/ui": patch
---

The request that asks an agreed install to go on (`/api/charts/drive`) is sent with `keepalive`, and `<alta-setup>` asks the server to carry an agreed install on when the window closes or reloads (`pagehide`), as when the element is taken away.
