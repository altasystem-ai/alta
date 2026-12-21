---
"@altasystem/sdk": minor
"@altasystem/cli": minor
"@altasystem/ui-core": minor
---

Alta listens to the runtime: the check `runtime` takes the state `linked`, and the repair kind `runtime.link` (executor of the same name) puts Alta's own plugin in it. A turn that fails, an automation that ends, a command that waits for an approval and a message between two agents become events of the machine (`agent.turn.failed`, `automation.done`, `automation.failed`, `approval.asked`, `approval.closed`, `agent.messaged`), and the daily cap of messages holds inside the runtime too.
