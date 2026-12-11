---
"@altasystem/sdk": minor
---

Events of the machine (`alta.event/0.1`, schema `alta.event`): a closed catalog (`agent.asked`, `agent.answered`, `agent.failed`, `agent.refused`, `person.asked`, `person.answered`, `flow.run.*`, `flow.step.*`, `audio.received`, `audio.transcribed`) and `custom.<name>`. A flow may start on an event: `on: [{ event, when?, inputs?, batch? }]` (rule `flow.on`; `batch: { max, wait }` gives one run for several events). A step that will not do its work ends with `{"refused":"why"}`: it fails at once and is never tried again. Engine capability `start.event`.
