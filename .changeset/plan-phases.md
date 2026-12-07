---
"@altasystem/ui-core": minor
"@altasystem/ui": minor
"@altasystem/sdk": minor
---

The plan card says its verb, its sentence, what is kept, and its phases. A quest step (alta.game/0.3) and an
executor's card may say the verb of the button that agrees (`cta`) and the one sentence of a brief view (`lead`); the
step's come first (SDK rule `step.words`). A card may list what stays as it is (`kept`, shown under "Kept as it is")
and the milestones of its run (`phases`). A run going reports `{ phase, percent }`: `runNow` gives the one state the
quest, the panel, the chip and `<alta-run-progress>` say (the phase's title and the percent of the whole run), and
`subSteps` lists the card's phases; the guess from log lines is only a fallback before the first phase. Breaking: the
card's `progress` flag and the run's `progress.label` are gone.
