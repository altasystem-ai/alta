Write today's emails, with the skill `cold-email`.

Read `todo/todo.json`: `fresh` are the new addresses the check accepted, `followUps` the follow-ups due. Read
`leads/leads.json` for each new address's signals and person. Read `sales/pitch`, `sales/sender`, `voice`, `offer`
with `knowledge.read`; for a follow-up, search the documents of kind `sales.replies` for its address.

Write `written/written.json`:

```json
{ "sender": { "name": "…", "company": "…", "address": "…", "host": "smtp.gmail.com", "postal": "…", "perDay": 20, "language": "fr" },
  "emails": [ { "to": "claire@atelier-martin.example", "step": 1, "subject": "…", "body": "…" } ] }
```

`sender` exactly as the block `sales/sender` says (the mail server's host name, the number of first emails a day).
One email per entry of `fresh` and of `followUps`, to that exact address, `step` 1 for a new one, else the
follow-up's `step`. A follow-up keeps the thread: give no subject. The body is plain text, 120 words at most for a
first email, 70 for a follow-up, no footer (the flow adds the signature, the postal address and the line to stop),
no attachment, no tracking link.

The flow then lays each email out for the owner from this file, exactly as it will leave.

End with `{"note":{"en":"<n> first emails, <n> follow-ups","fr":"<n> premiers e-mails, <n> relances"}}`.
