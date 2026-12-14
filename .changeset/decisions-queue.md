---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
---

Decisions (RFC 0022): `alta lint` reads the owner's queue of decisions (`alta.decisions/0.1`) and standing agreements
(`alta.agreements/0.1`), with their JSON Schemas; a flow's human step may ask `pick` (`items`, `pick`) and a review may
be marked `agreeable` (rules `flow.pick`, `flow.agreeable`); the warning `chart.owner-channel`; the events
`decision.opened` and `decision.closed`, and the fact `picked` of `person.answered`. The flows API's `AskingRow` may
carry `count`, and its `ask` may be `pick`.
