---
"@altasystem/cli": patch
---

`alta lint` checks a flow with the chart whose folder holds it (`<chart>/flows/<id>/`) before any other chart of the same id: a flow's agents and the blocks it requires are no longer read from an example that shares its chart's id.
