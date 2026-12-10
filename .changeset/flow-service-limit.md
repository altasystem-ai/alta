---
"@altasystem/sdk": minor
---

Flows: a service may set `limit: { atOnce }` (1 to 64), how many steps may call it at the same time over every run of the flow. New rule `flow.service-limit`; both engines hold the limit.
