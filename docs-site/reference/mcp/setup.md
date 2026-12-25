---
title: "Set up the author MCP"
type: reference
description: "Connect the author MCP server to a coding agent: the command, its two options, Claude Code and the clients that read a configuration file."
---

# Set up the author MCP

The author server is started by the `alta` command: `alta mcp --author --root <dir>` speaks MCP on standard input and output, for one folder of content. Add it to your agent once; the agent starts it when it needs it.

<Callout type="note">

The author server is not in the npm package yet. It needs `alta` installed from a checkout of the repository: see [From the repository](/start/install#from-the-repository). With the npm package, the command answers that the author server is not part of this package and exits with code 2.

</Callout>

## The command {#command}

```text
alta mcp --author --root <dir>
```

| Option | Description |
|---|---|
| `--author` | The author profile: scaffold, read, write and check content. The only profile available today. |
| `--root` | The folder the agent works in. It reads and writes nothing outside it, follows no link out of it, and writes only `.json`, `.md` and `.txt` files. |

## Claude Code {#claude-code}

From the folder of your content:

```sh [Terminal]
claude mcp add alta-author -- alta mcp --author --root .
```

## Claude Desktop, Cursor and other clients {#config-file}

Clients that read a configuration file take the same command. Put the full path of your folder in `--root`:

<!-- example: examples/mcp/mcp.json -->
```json [mcp.json]
(drawn from the example)
```

## What the agent can do {#tools}

Eleven tools for charts and steps: to learn (`docs`, `schema`, `executors`, `checks`), to write (`scaffold`, `list`, `read`, `write`) and to check (`step`, `check`, `pack`). Each is on [Tools of the author MCP](/reference/mcp/tools), with its arguments, and an example for the main ones. The server never runs a command and never opens the network.

[Use with an AI agent](/start/agents) walks through a first session.
