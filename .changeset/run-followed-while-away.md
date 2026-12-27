---
"@altasystem/ui-core": patch
---

A run whose reads fail for a while (the server restarts, the network is away) is followed again when the server answers; only a run the server says it does not know is taken for lost.
