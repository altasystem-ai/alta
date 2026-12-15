---
"@altasystem/cli": patch
---

`alta lint` refuses a flow whose service names one of the engine's own variables (`ALTA_*`, `INNGEST_*`) as its
secret, and the engine never gives one to a step.
