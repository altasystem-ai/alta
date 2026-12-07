---
"@altasystem/ui-core": minor
"@altasystem/ui": minor
"@altasystem/sdk": patch
---

The journey respects the quests' locks: a step of a quest that waits for another quest of the guide (or for a level)
is `locked`, never current, and says what comes first (`after`, in the guide's words). An action its owner turned off
on the server (403 `turned off`, or `caps` of GET /api/game) has its own state: `off` in the run flow and
`<alta-plan-card>`, `block: "off"` in the sign-in, `off` on a journey step; "unavailable" now means only that this
version cannot do it. The check `fresh` passes only with a marker: the fresh start's, or the clean-start note the install's first part writes on a machine with no previous install; unmarked, it fails over a previous install and is unverifiable on a clean machine.
