---
title: Make a connector chart
type: guide
description: "Build a module that only connects the machine to a channel, a source or an account, and say so with connects, so that the machine's connections list it."
---

# Make a connector chart

By the end of this page, a module chart connects a space to an issue tracker through an online MCP server, says so with `connects`, and passes `alta lint`.

Some charts add a capability: an agent, a team, a morning summary. Others only connect the machine to something of the owner's, such as an issue tracker, a mailbox, a tablet or a voice, and the other charts use them.

A chart says it is of the second kind with one field, `connects`. A store then leaves it out of its cards, and the machine's connections list it with what uses it.

<Prereqs time="15 minutes">

- The [Quickstart](/start/quickstart): `alta chart new`, `alta lint` and `alta template`.
- [Install MCP servers](/charts/guides/mcp-servers): the connection of this page is an online MCP server.
- [Spaces](/charts/guides/spaces): a connector is installed once per machine or once per space.

</Prereqs>

<Steps>

<Step title="Say what it connects" id="connects">

```sh [Terminal]
alta chart new tracker-link --kind module
```

What a store says of a chart goes in its extension, `ai.altasystem.store`. Add `connects` there, in `tracker-link/chart.json`. Only a chart with no agent of its own may say it. Its `kind` says where the machine's connections list it:

| `kind` | What it is | `directions` |
|---|---|---|
| `channel` | where the owner writes to the agents: they read the messages sent to them there and answer | left out |
| `source` | what the agents read of the owner's, where they send files | `read`, `send`: one or both |
| `account` | an online service the owner signs in to, such as a voice or a transcription | none: leave it out |
| `machine` | a part of the machine, what runs on it, such as a local voice or a local transcription | none: leave it out |

<!-- example: examples/chart-module/connector/chart.json#/extensions/ai.altasystem.store/connects -->
```json [tracker-link/chart.json: extensions → ai.altasystem.store → connects]
(drawn from the example)
```

A channel, an account or a part of the machine says only its kind: `"connects": { "kind": "account" }`.

```sh [Terminal]
alta lint tracker-link
```

The first line starts with `ok`. A kind outside the list, a source with no direction, a direction written twice, or any direction on another kind is refused (<ErrorRef id="chart.connects" />).

</Step>

<Step title="Connect it once" id="connect">

The connection itself is made of steps, sign-ins and proofs. The skeleton ships a daily automation, which is a capability of its own: remove `questions`, `automations` and the file `daily.md`.

What follows goes in the engine's extension, `ai.altasystem.engine`: add `"requires": ["ai.altasystem.engine"]` at the root of the file, then `space`, `plugins`, `parts` and `proofs` in the extension. Here, the connection is an [Agent Plugin](/marketplace/install-a-plugin) with one online MCP server, shared by the space, its key asked once and kept in the runtime's secret store.

<!-- example: examples/chart-module/connector/chart.json#/extensions/ai.altasystem.engine/space -->
```json [tracker-link/chart.json: extensions → ai.altasystem.engine → space]
(drawn from the example)
```

<!-- example: examples/chart-module/connector/chart.json#/extensions/ai.altasystem.engine/plugins -->
```json [tracker-link/chart.json: extensions → ai.altasystem.engine → plugins]
(drawn from the example)
```

The plugin is a folder of the chart, `plugins/issue-tracker/`, with two files:

<!-- example: examples/chart-module/connector/plugins/issue-tracker/mcp.json -->
```json [tracker-link/plugins/issue-tracker/mcp.json]
(drawn from the example)
```

<!-- example: examples/chart-module/connector/plugins/issue-tracker/plugin.json -->
```json [tracker-link/plugins/issue-tracker/plugin.json]
(drawn from the example)
```

A chart with no agent and no automation has a part of its own: here, the one that connects the server.

<!-- example: examples/chart-module/connector/chart.json#/extensions/ai.altasystem.engine/parts -->
```json [tracker-link/chart.json: extensions → ai.altasystem.engine → parts]
(drawn from the example)
```

<!-- example: examples/chart-module/connector/chart.json#/extensions/ai.altasystem.engine/proofs -->
```json [tracker-link/chart.json: extensions → ai.altasystem.engine → proofs]
(drawn from the example)
```

`"share": "space"` on the plugin registers its servers once per space, and only a chart of space scope may say it (<ErrorRef id="chart.space-cross" />). `connects` widens nothing: the plan, the consent and the risk come from these fields alone.

</Step>

<Step title="Declare what reaches the network" id="network">

An online server is a network use at run time: Alta declares the address of the server by itself, in general words. To say which account it needs and what leaves the machine, add its service to `external` with the id `plugin-<server>`, which takes the place of the generated one:

<!-- example: examples/chart-module/connector/chart.json#/extensions/ai.altasystem.engine/external -->
```json [tracker-link/chart.json: extensions → ai.altasystem.engine → external]
(drawn from the example)
```

```sh [Terminal]
alta lint tracker-link
```

The first line starts with `ok` and the last one counts `0 errors`. The chart need not say that it works online: it is worked out from the server.

</Step>

<Step title="Read the plan" id="check">

```sh [Terminal]
alta template tracker-link
```

Nothing is installed. The plan has one part, `mcp-tracker`, which runs `mcp.add` and is undone by `mcp.remove`, and one proof, `mcp`. Its risk is `medium`: the agents send their tool calls to an online server. `network:` names the service, with the account it needs and what leaves the machine.

</Step>

<Step title="Use it from another chart" id="use">

A chart that reads the tracker requires the connector in `requires.charts`, and names the shared server in `space.uses`, both in the engine's extension:

```json [chart.json of the chart that uses it: extensions → ai.altasystem.engine]
"requires": { "charts": [{ "id": "alta-os", "version": ">=0.1.0 <1.0.0" }, { "id": "tracker-link", "version": ">=0.1.0" }] },
"space": { "uses": ["mcp:tracker"] }
```

Its agents may then have `mcp.tracker.<tool>` in their `tools`. Without `space.uses`, lint warns that the owner would have to register the server by hand (<ErrorRef id="chart.mcp-tool" />).

The catalog row of that chart lists the connector in `uses`, with `connected` when the connector is installed on the machine: a store shows it on the card's "Uses" line.

</Step>

</Steps>

## Pitfalls

| Do | Avoid |
|---|---|
| `connects` on a module that only connects something | `connects` on a chart that adds a capability of its own: a store would no longer list it |
| The directions it is really used for | `send` on a source the agents only read |
| `requires.charts` in each chart that uses it | A connector the owner has to find in a store: it is never a card |

A complete connector is in the repository, at `examples/chart-module/connector`: the blocks of this page are drawn from it.

<NextSteps :items="[
  { title: 'Install MCP servers', text: 'The servers a chart gives its agents.', link: '/charts/guides/mcp-servers', kind: 'guide' },
  { title: 'Install an agent in a space', text: 'A chart per space, and what the space shares.', link: '/charts/guides/spaces', kind: 'guide' },
  { title: 'Chart reference', text: 'Every field of a chart.', link: '/charts/reference', kind: 'reference' },
]" />
