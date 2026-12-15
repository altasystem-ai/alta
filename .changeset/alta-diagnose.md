---
"@altasystem/cli": minor
---

`alta diagnose`: reads the server's error journal (`<save dir>/logs/errors.jsonl`): every answer 500 and every failed run, with where in the code it broke and no secret. Read only, no network, works when the server is stopped; `--json` for the whole lines.
