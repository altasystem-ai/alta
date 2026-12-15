---
"@altasystem/sdk": patch
---

`agent.create` on OpenClaw puts the chart's texts back after the runtime adds the agent, so its files no longer read as edited by hand; an upgrade with "replace edited" writes again every agent whose files differ on the machine.
