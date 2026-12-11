---
"@altasystem/sdk": minor
---

A chart service declares how it answers on its port, `"protocol": "http" | "tcp"` (default `http`): `alta lint` refuses another value or a protocol without a port, and the check `service { id }` proves a `tcp` service with a plain connection that sends nothing.
