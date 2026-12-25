---
title: Trust
type: concept
description: "What a chart may ask of a machine and what it never can: closed lists, a pinned source, a computed risk level, and a new version that asks for more asks again."
---

# Trust

Trust in a chart rests on what the format cannot express, not on who wrote it. A chart is data: it can only name actions, checks and tools that Alta OS already knows, and everything it asks for is shown on the first step of an install, before anything changes.

<!-- example: examples/chart-agent/morning-brief/chart.json#/agents/0/permissions -->
```json [chart.json: what the agent may do]
(drawn from the example)
```

`allow` is the whole list of tools this agent may use, and `deny` always wins.

## Origin and source

- `origin: "alta"` marks Alta's own charts. `origin: "community"` charts come from any git repository and never say `verified` themselves (<ErrorRef id="chart.community-verified" />).
- A community chart must carry a `source` (<ErrorRef id="chart.community-source" />): the repository, one full commit of 40 hexadecimal characters, and the tree digest `alta package` prints. Never a branch.
- The release records the chart's digest: a changed file is a different chart.

## Personal or shareable

A chart is personal until it says `"privacy": "shareable"`: it stays in a private repository, and `alta package --public` refuses it. A shareable chart is read whole and refused when it holds a secret, a token, a path in a home folder, an e-mail address or a word of the author's private list. See [Share an agent](/charts/guides/share).

## Capabilities and permissions

- **Capabilities** are what the owner's server must allow: `install`, `setup`, `ask`. The list must equal what the actions named by the chart need, nothing missing and nothing extra (<ErrorRef id="chart.capabilities" />). A server started without one shows the chart as `Blocked`, with the reason `CapabilityOff`.
- **Permissions** are what each agent may do: the tools it may use or never use, the channels it may write on. Tools have one name on every runtime (`fs.read`, `channel.send`, `mcp.<server>.<tool>`); a runtime's own tool name is refused (<ErrorRef id="chart.tool" />).
- **A community chart runs no program of its own.** `exec.mode` is `deny` unless the chart is Alta's (<ErrorRef id="chart.exec-alta" />), and eight tools are never in its `allow`: `shell.session`, `agent.spawn`, `runtime.admin`, `devices.use`, `secrets.use`, `computer.use`, `phone.see` and `phone.act` (<ErrorRef id="chart.tools-floor" />).

## The risk level

The risk level is computed from what the chart names, never declared: `low`, `medium` or `high`, with each reason in words. The first step of an install shows it, a repository's index carries it and `alta verify` prints it. It is never the word "safe": a chart at `low` still runs an agent.

| Level | What gives it, for example |
|---|---|
| `high` | a part that changes the machine's settings, a repair that runs without asking, an MCP server installed from a package registry, an automation that calls an online model on its own and sends more than prompts |
| `medium` | installing programs, a sign-in, an agent that writes on a channel or may reach the network where it chooses, an online service at run time |
| `low` | none of the above: the chart asks for nothing beyond its own files |

## A new version that asks for more

An upgrade that adds a capability, a tool, a channel, a sign-in, a repair, an online service, an MCP server or a need is a **widening**. A repair is compared by its id, its kind and its target: a second restart, of another service, is a widening too. A widening always shows the first step again, and is never applied by a repair or by an update in the background.

## What a chart can never do

- Run a command of its own, or add an action to the closed lists.
- Hold a secret, or read one back.
- Tick a repair box for the owner, or allow everything at once.
- Make a change that its plan does not list.

The full list of rules is on [the errors page](/reference/errors); each one links to its fix.

<NextSteps :items="[
  { title: 'Locality and online services', text: 'What leaves the machine, and what lint can prove.', link: '/charts/concepts/locality', kind: 'concept' },
  { title: 'Publish a chart', text: 'Pin a commit and list it in a repository.', link: '/marketplace/publish', kind: 'guide' },
  { title: 'Every field of chart.json', text: 'origin, source, capabilities, permissions.', link: '/reference/standards/chart', kind: 'reference' },
]" />
