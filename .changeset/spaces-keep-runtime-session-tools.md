---
"@altasystem/sdk": minor
---

A runtime manifest no longer has `separation`, and the executor `runtime.config-unset` is gone. Installing a chart in a space changes nothing in the runtime's settings for every agent (OpenClaw's Gateway-wide `tools.sessions.visibility` is never written, and a value already there is left as it is) and adds nothing to an agent's tool policy beyond its chart's own. The agents of a space keep the runtime's own session tools: on OpenClaw they can read and write the sessions of the owner's other agents and of other spaces' agents. A space still keeps its files, its knowledge, its connections and Alta's own tools (held to the space by the instance's token) to itself.
