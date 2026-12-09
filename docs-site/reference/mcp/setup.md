---
title: "Set up the author MCP"
type: reference
---

# Set up the author MCP

The author server is part of the `alta` command: `alta mcp --author --root <dir>` speaks MCP on standard input and output, for one folder of content. Add it to your agent once; the agent starts it when it needs it.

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

Twelve tools: to learn (`genres`, `docs`, `schema`, `executors`, `checks`), to write (`scaffold`, `list`, `read`, `write`) and to check (`step`, `check`, `pack`). Each is on [Tools of the author MCP](/reference/mcp/tools), with its arguments and an example. The server never runs a command and never opens the network.

The guide [Connect the author MCP](https://world.altasystem.ai/docs/guides/tools/connect-mcp) walks through a first session.
