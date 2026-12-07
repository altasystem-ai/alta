---
"@altasystem/cli": minor
---

`alta status` reads this machine's state document (`alta.system/1`) from its server (`GET /api/system`): sync and health per release, `alta status <chart>` one line per object with what differs, `--todo` what is left to do, always with the time the document was computed; `--json` prints the document as served. The output `alta.status/1` is removed, with no alias. `--history <chart>` is unchanged.
