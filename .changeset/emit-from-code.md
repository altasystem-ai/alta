---
"@altasystem/sdk": minor
---

`emit(name, data?, { chart?, id?, source? })` in `@altasystem/sdk/node`: a program of a chart says an event on the owner's machine, through the new route `POST /api/events` of its server. No client or key of the flows engine in the chart's code; the machine checks that an installed chart declares the event, keeps it and passes it on. It never throws.
