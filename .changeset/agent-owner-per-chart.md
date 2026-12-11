---
"@altasystem/cli": patch
"@altasystem/sdk": patch
---

An agent, an automation or an MCP server belongs to one installed chart: `alta install` refuses a chart that declares one another installed chart owns (naming the owner and what to rename) instead of saying "already there", and `alta uninstall` never puts away what another chart declares too. `alta chart new --kind agent` names the agent after the chart, its "next:" line says `alta lint ./<folder>` then `alta install ./<folder>`, and the proofs after `--yes` name the need a check proves instead of printing the chart's check twice.
