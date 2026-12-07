---
"@altasystem/cli": minor
---

`alta runtime test <id> --live` runs the conformance of `observe` (alta-runtime §3.2): once each conformance chart's
agents are rendered, every agent is listed present and every automation listed, each with the chart's owner label
(expect.json `observe.after`), or that list is `"unknown"`; two answers in a row are closed, equal and hold no model
and no line of an agent's files. The executor `skill.install` takes an optional `chart` (the chart whose part runs
it), so the runtime labels the skill.
