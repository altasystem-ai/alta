---
"@altasystem/sdk": minor
---

A chart can say it needs a database (RFC 0015): the need kind `database` with the feature `vector`, bound by the owner to `postgres-own` (a Postgres that is Alta's own) or `postgres-existing` (the one already on the machine), and the check `database { provider, feature?, name? }`. The schemas, the rule `check.database` and the reference pages know them.
