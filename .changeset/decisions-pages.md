---
"@altasystem/ui-core": minor
---

The decisions as a page opens and answers them: `decisionsSource` (a run, a file of it, what a pick offers, the answer of a step, "Later", the budget of messages, the standing agreements: offer, give, revoke, pause, resume), `decisionsDemo` in `testing`, and helpers that arrange the queue without counting it (`queueView`, `bySpace`, `targetOf`), list the files an instance reads (`readFilesOf`) and check a pick (`pickAnswerProblem`) and an agreement's limits (`limitProblems`) with the core's rules. The flows API says what a pick offers: `GET /api/flows/runs/<run>/pick?key=` (alta-flow-0.1 §12).
