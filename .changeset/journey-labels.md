---
"@altasystem/sdk": minor
"@altasystem/ui-core": minor
"@altasystem/ui": minor
---

A guide (`alta.onboarding/0.3`) can reword a step's choices and fields: `steps.<id>.choices.<choice id>` and
`steps.<id>.inputs.<input id>` take a `label` and a `hint` (rules `beat.step-choice`, `beat.step-input`). `journey()`
puts them in place of the quest's words, and `<alta-step-chain>` and `<alta-journey>` take `line="plain"`: the step's
line as a plain sentence, without the guide's name, avatar or typing.
