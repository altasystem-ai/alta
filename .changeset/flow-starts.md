---
"@altasystem/sdk": minor
---

A flow's trigger says how its starts are paced: `quiet` (one run once no such event came for that long), `limit` (`{ runs, per, over?: "wait" | "drop" }`), `key` (one count per value of a fact), and a trigger may be a `schedule` (five cron fields, with `tz`) instead of an event. Rules `flow.on-pace` and `flow.on-schedule`.
