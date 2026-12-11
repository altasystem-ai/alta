---
"@altasystem/sdk": minor
---

A chart declares the events its agents and programs say: `events: [{ name, title, needs?, may? }]` (rule `chart.events`). On the machine the event is `chart.<chart id>.<name>`; it is accepted only while a chart that declares it is installed, with the facts that chart lists, and a flow may start on it (`on`).
