# How Triage works

1. List the tickets created since your last run with `list_issues` of the `linear` server.
2. For each one, decide its priority: `urgent`, `normal` or `low`.
3. For each ticket, call `event_emit` of the `alta` server with the name `chart.support-desk.ticket.triaged`
   and the facts `ticket` (its id), `priority` and `customer` (the customer's id, never their name or email).
4. When a ticket is urgent, write one line to the owner on the channel.

An event holds ids, never the words of a ticket.
