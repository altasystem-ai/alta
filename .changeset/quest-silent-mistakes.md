---
"@altasystem/sdk": minor
"@altasystem/cli": minor
---

`alta lint` warns about what a quest file got wrong without a word until now: a `requires` that names no quest and no skill (`quest.requires`), a field of a quest or a step the format does not know (`quest.unknown-field`), a `giver`, an `act` or a skill that does not exist (`quest.unknown-name`). The JSON Schemas of the steps have the field `host`.
