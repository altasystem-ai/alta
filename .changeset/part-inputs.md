---
"@altasystem/sdk": minor
---

A part is applied with inputs; when they change, it is no longer up to date. `part { id, inputs }`: `inputs` lists
the needs a part is applied with (`{ "channel": "need:channel" }`, under the name of the argument that passes each),
and the check passes only when the engine's marker kept those inputs as they are bound now (in the engine's words,
`inbox` is `none`). The engine's marker keeps `inputs` (`--model`, `--channel`). The list is checked both ways:
`chart.part-inputs-missing`, `chart.part-inputs-unused`, `chart.part-inputs`. alta-os 0.7.0: the parts `agents`
and `mind` name their inputs.
