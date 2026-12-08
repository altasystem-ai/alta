---
"@altasystem/sdk": minor
---

`all { of }` is a standard check type an author can declare: 1 to 16 checks that must all pass, in one list (none of
them `all`, rule `check.all`), each validated as a proof of its own (its `"need:<id>"` arguments included). It fails
with the first check that fails, named `of[<i>] <type>`, with that check's reason and message. A chart's proof may be
an `all` (`chart.proof-check` no longer refuses it); what the game builds for the step of a part is an `all` a chart
could have written.
