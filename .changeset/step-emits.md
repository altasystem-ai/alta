---
"@altasystem/sdk": minor
---

A step of a flow says events when it is done: `emits: [{ event, data? }]` (rule `flow.emits`), a chart's event or a `custom.` one, with facts written in the flow or taken from a text or choice input. The schemas of a flow's `on` and of an event now accept a chart's event name (`chart.<chart id>.<name>`), as the validator already did.
