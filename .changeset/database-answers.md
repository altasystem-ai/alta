---
"@altasystem/sdk": patch
---

The check `database` takes `answers: true`: it passes when the Postgres answers, whatever it lets Alta do, and fails when it does not, also for a Postgres that was on the machine before Alta.
