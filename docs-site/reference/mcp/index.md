---
title: "MCP"
type: index
description: "Alta speaks the Model Context Protocol: the author server lets a coding agent write and check a chart in one folder."
---

# MCP

Alta speaks the Model Context Protocol, so a coding agent can use the same tools as an author: create a chart, read the reference, write files and check them.

| Profile | For | Status |
|---|---|---|
| **Author** | Your coding agent writes content in one folder, with [the tools of the author server](/reference/mcp/tools), from `scaffold` to `check` | <Badge type="tip" text="Available" /> |
| **Machine** | An owner's agents read the machine's state and *propose* actions; the owner agrees to each plan | <Badge type="warning" text="Preview" /> |

Start with [Setup](/reference/mcp/setup). The author server never runs a command, never opens the network and never writes outside its root folder. Today it runs from a checkout of the repository, not from the npm package: without a checkout, an agent gets the same checks from the CLI ([Use with an AI agent](/start/agents)).
