---
"@altasystem/sdk": minor
"@altasystem/cli": minor
---

A quest may render a chart's install with `from` (`alta.game/0.3`, RFC 0003 §4): its steps are the chart's generated steps for the parts, sign-ins, needs, values and ready proofs it names, after its own steps, with its own words. New rules `quest.from`, `quest.from-step`, `quest.from-cover`, `quest.from-order` and the warning `env.charts`; `alta lint` checks `from` against the charts of the build's catalog and of the files checked.
