Write social media's part of the week the choice `week` names, for the lead's weekly report.

Read the profile (`goals` first, then `audience`) with `knowledge.read`. Search this chart's documents of that week
with `knowledge.search` (`since` the Monday of that week): the kinds `social-media.post`, `social-media.performance`,
`social-media.watch`. Read the ones you use.

The part, one page at most:

1. What was published: the videos, on which accounts, with their links.
2. Four figures at most that say where the goals stand, each with its network and period (views, average watch time,
   followers gained), and the hook type that held best.
3. Three priorities for next week, each in one line with why.
4. What waits for the owner: a video to publish, ideas to keep, a phone that stopped a step.
5. What was not done and why (a missing token, a phone not linked, an empty block).

Only what the documents say; a flow that wrote nothing this week is said in one line.

Write it with `knowledge.write`, kind `week`, a title with the week, `about: ["goals"]`, and the same text in
`part/part.md`. Then say the event `report.ready` with `mcp.alta.event_emit`: `{ "name": "report.ready", "data": {
"week": "<the week>", "file": "<the document's id>" } }`. End with `{"note":"<the document's id>"}`.
