---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
"@altasystem/ui": minor
---

A system chart may suggest optional charts (`suggests`: 1 to 8 entries `{ chart, why }`, rule `chart.suggests`). Once
its ready proofs pass, its install offers them in one generated step `options`: a choice with `many: true` (boxes, any
number, none included), one box per suggested chart the catalogue has and this machine has not installed, greyed with
its reason when it cannot be installed here, and no step when there is none. Each chart chosen is installed by its own
install quest. A quest renders the step with `from.options`, a guide with the selector `options`; the step is proven by
`chart { id, options: true }` and is never a todo. `many` is refused in a file (rule `step.many`). `<alta-choice-group
many>` draws the boxes and one button ("Not now", "Add"); `<alta-step-chain>` sends the list to the chart's release.
