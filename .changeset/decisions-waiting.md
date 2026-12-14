---
"@altasystem/sdk": minor
---

The queue of decisions (`alta.decisions/0.1`) says what waits: `waiting { total, spaces }`, the open items not put aside, counted by the server at each build, put aside and filter (`waitingOf`), so a page or a command line reads the count and never computes it. `alta lint` and the JSON Schema refuse a queue whose `waiting` is not its open items' (`decisions.format`).
