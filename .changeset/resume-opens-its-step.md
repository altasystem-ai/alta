---
"@altasystem/ui": minor
"@altasystem/ui-core": minor
---

A todo's action carries the connection it is about: `alta-connection-action` and `alta-system-action` give `connection`, `InstanceTodo` and `SystemAction` have it. `<alta-setup>`'s details keep what a step's last run printed once it stops, and say why it stopped (`setup.details.silent` when nothing was printed): a failed step never shows an empty log. `runPrinted` gives what a run printed: its command, its last lines, why it failed.
