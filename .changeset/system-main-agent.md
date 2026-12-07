---
"@altasystem/sdk": minor
---

A chart of kind `system` describes the runtime's own main agent with `main: { "name": "$name" }` (rules
`chart.main-kind`, `chart.main-name`); it generates the part `main`, the executor `agent.render-main { name }` (the
bound runtime's `agent.render` of its main agent), proven by `identity`. The executor `setup.daemon-name` is removed:
use `agent.render-main`.
