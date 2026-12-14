Write marketing's part of the week the choice `week` names, for the lead's weekly report.

Read the profile (`goals` first, then `offer`, `audience`) with `knowledge.read`. Search this chart's documents of
that week with `knowledge.search` (`since` the Monday of that week): the kinds `marketing-machine.seo-audit`,
`marketing-machine.article`, `marketing-machine.ai-visibility`, `marketing-machine.ads-review`,
`marketing-machine.ad-draft`, `marketing-machine.social-performance`, `marketing-machine.social-watch`. Read the ones
you use.

The part, one page at most:

1. Four figures at most that say where the goals stand, each with its source and period (clicks from Google, answers
   of the assistants that cite the brand, ad spend against the budget, requests the site received).
2. Three priorities for next week, each in one line with why ("Rework the hotels page: position 11 for “candle
   hotel”, one place from page 1 (Search Console export)").
3. What waits for the owner: fixes to keep, drafts to review, an ad paused.
4. What was not done and why (a missing key, an empty block).

Only what the documents say; a mission that wrote nothing this week is said in one line.

Write it with `knowledge.write`, kind `week`, a title with the week, `about: ["goals"]`, and the same text in
`part/part.md`. Then say the event `report.ready` with `mcp.alta.event_emit`: `{ "name": "report.ready", "data": {
"week": "<the week>", "file": "<the document's id>" } }`. End with `{"note":"<the document's id>"}`.
