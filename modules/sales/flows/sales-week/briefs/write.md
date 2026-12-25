Write sales' part of the week the choice `week` names, for the lead's weekly report.

Read the profile (`goals` first, then `offer`) with `knowledge.read`. Search this chart's documents of that week with
`knowledge.search` (`since` the Monday of that week): the kinds `sales.prospects` and `sales.replies`. Read the ones
you use.

The part, one page at most:

1. The companies found and read, the emails sent (first emails and follow-ups), the replies by kind, with the reply
   rate over the emails sent.
2. The conversations open: each interested reply, its company and where it stands.
3. What worked: the signals and the subjects that got replies; what did not.
4. Three proposals for next week, each in one line with why (an area, a kind of company, a change to the pitch).
5. What waits for the owner, and what was not done and why (a block to complete, the mailbox not set, Google not
   connected).

Only what the documents say; a week with no email is said in one line.

Write it with `knowledge.write`, kind `week`, a title with the week, `about: ["goals"]`, and the same text in
`part/part.md`. Then say the event `report.ready` with `mcp.alta.event_emit`: `{ "name": "report.ready", "data": {
"week": "<the week>", "file": "<the document's id>" } }`. End with `{"note":"<the document's id>"}`.
