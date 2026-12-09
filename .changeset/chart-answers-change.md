---
"@altasystem/ui-core": minor
"@altasystem/ui": minor
"@altasystem/cli": patch
---

A step a chart generates for a quest with `from` sends its answer to the chart's release: `AltaClient.chartConsent`
and `chartAnswer` (POST /api/charts/consent, /api/charts/answer); `releaseOf`, `releaseAnswerOf` and `changeable`
read it from the served step's id, `selector` and `chart` check. `<alta-step-chain>` shows a chart's consent (what it
asks for, then an explicit yes), posts a need's provider or a value, says a refusal under the step, and, once done,
draws a **Change** button on a need with more than one provider or a value (`alta-step-change`, `change(id)`).
`<alta-journey>` has the same button on a done row and plays that step's beat to change it. `alta world dev` stages the
engine's chart, so the quests rendered from it are there in its demo.
