---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
"@altasystem/ui": minor
---

A guide (`alta.onboarding/0.3`) names what a quest with `from` renders of a chart instead of its generated step ids:
each step the game generates from a chart carries the selector it comes with (`selector`, computed with the
install order from the chart and its bindings; refused in a file, rule `step.selector`), and `only` takes the selectors `part:<id>`, `need:<id>` (the need step, its provider's sign-ins and sites, the bind),
`value:<id>` (with `part-main` when the main agent's name references it), `signin:<id>` and `ready`; `consent` is shown
with any generated step. `journey()` and the core's `beatShown` match them against the steps' `selector`. `alta lint`
(`beat.only`, `beat.step-choice`) refuses an ill-formed selector, a selector on a quest without `from` or naming what
its `from` does not, a required value with neither `from` nor `default` left out, and, on a need step, a choice that is
not a provider of the need's kind.
