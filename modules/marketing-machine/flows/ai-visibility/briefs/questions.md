Write the list of questions to put to the assistants this week.

The list is fixed, so that weeks compare: take it from the last AI visibility document (`knowledge.search`, kind
`marketing-machine.ai-visibility`), as it is. Change it only when the owner or the lead asked for it (a document of
kind `owner.said`, or the lead's weekly report), and say what changed.

With no earlier list, write one from the profile (`knowledge.read`: `offer`, `audience`, `positioning`): 20 questions
at most, the way a customer of the company would ask an assistant, in the language of its customers, about the need and
not about the brand ("Which artisanal French candle for a hotel?", never "Is Shop good?").

Write `questions/questions.json`:

```json
{ "brand": ["Maison Lune", "maison-lune.example"], "competitors": ["Other Brand"], "questions": [ { "id": "q1", "text": "…" } ] }
```

`brand`: the names and the address that count as a citation of the company. `competitors`: names worth counting too,
from the block `marketing-machine/budget` when it lists them. End with `{"note":"<n> questions"}`.
