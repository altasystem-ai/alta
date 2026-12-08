---
"@altasystem/cli": minor
---

`alta repairs policy` shows the machine's repair policy (`auto` or `ask`, with what is wrong with the value in `system.toml` when it is neither: exit 1), and `alta repairs policy auto|ask` sets it through the machine's server (`POST /api/repairs/policy`), which writes the `repair` line of `~/.config/alta/system.toml` and nothing else. Next to the policy, `alta repairs policy` and `alta repairs list` show the machine switch as the guard job obeys it, `allow_repair = true` in `system.toml` (`allowRepair` in `GET /api/repairs`, which replaces `capOn`, the flag of the server that answered). `alta repairs list` shows each repair's class and the policy that applies to it; under `auto` a safe repair reads "repaired by itself, then reported".
