# Support desk

The chart of the tutorial "Deploy your first chart with Alta" (`docs-site/charts/tour.md`): a triage agent that reads
the new tickets through an MCP server every hour and says an event for each one, and a writer that drafts replies.

- `flows/answer-ticket/` starts on `chart.support-desk.ticket.triaged` when the priority is urgent (one count per
  ticket, `quiet` 2 minutes, at most 20 starts an hour): the writer drafts, a script checks, the owner approves, and
  the last step says `chart.support-desk.reply.approved`.
- `flows/weekly-digest/` starts every Friday at 17:00, Paris time.

The MCP servers `linear` and `alta` are registered by the owner in the runtime; the chart only allows their tools.
