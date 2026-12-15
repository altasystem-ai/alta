---
"@altasystem/sdk": patch
---

A new executor, `runtime.config-unset`, takes a runtime setting out (a removal puts back a setting that was not set before). `agent.archive` copies the agent's workspace into the archive of the removed instance before the runtime deletes the agent.
