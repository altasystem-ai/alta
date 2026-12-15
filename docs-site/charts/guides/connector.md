---
title: Make a connector chart
type: guide
description: "Say with connects that your module connects the machine to a channel, a source or an account, so that a store leaves it out and the machine's connections list it."
---

# Make a connector chart

Some charts add a capability: an agent, a team, a morning summary. Others only connect the machine to something of the owner's, such as an issue tracker, a mail box, a tablet or a voice on the machine, and the other charts use them. Your chart says it is of the second kind with one field, `connects`. A store then leaves it out of its cards, and the machine's connections list it with what uses it.

<Prereqs time="10 minutes">

- A module chart with parts: the module of [Package a module](/charts/guides/module), or the server of [Install MCP servers](/charts/guides/mcp-servers).
- [Spaces](/charts/guides/spaces): a connector is installed once per machine or once per space.

</Prereqs>

<Steps>

<Step title="Say what it connects" id="connects">

Add `connects` at the top level of a chart of kind `module`. Its `kind` says where the machine's connections list it:

| `kind` | What it is | `directions` |
|---|---|---|
| `channel` | where the agents talk with the owner, or messages they read | `talk`, `read`: one or both |
| `source` | what the agents read of the owner's, where they send files | `read`, `send`: one or both |
| `account` | what the agents work with, such as a voice or a transcription | none: leave it out |

```json [chart.json: connects]
"connects": { "kind": "source", "directions": ["read"] }
```

An account says only its kind: `"connects": { "kind": "account" }`.

</Step>

<Step title="Connect it once" id="connect">

The connection itself is the chart's own parts, sign-ins and proofs, unchanged. Here, an online MCP server shared by the space, its key asked once and kept in the runtime's secret store:

```json [chart.json: mcp, parts]
"space": { "scope": "space" },
"mcp": {
  "tracker": {
    "from": { "url": "https://mcp.linear.app/mcp" },
    "headers": { "Authorization": "Bearer secret:key" },
    "secrets": { "key": { "label": { "en": "An API key that can read issues", "fr": "Une clé d'API qui peut lire les tickets" } } },
    "tools": ["list_issues", "get_issue", "search_issues"],
    "share": "space"
  }
},
"parts": [{ "id": "mcp-tracker", "do": "mcp.add", "args": { "server": "tracker" }, "undo": "auto", "proof": [{ "type": "mcp", "server": "tracker" }] }]
```

`connects` widens nothing: the plan, the consent and the risk come from these fields alone.

</Step>

<Step title="Use it from another chart" id="use">

A chart that reads the tracker requires the connector, and names the shared server:

```json [chart.json of the chart that uses it]
"requires": { "charts": [{ "id": "alta-os", "version": ">=0.5.0" }, { "id": "connector", "version": ">=0.1.0" }] },
"space": { "uses": ["mcp:tracker"] }
```

Its catalog row then lists the connector in `uses`, with `connected` when the connector is installed on the machine: a store shows it on the card's "Uses" line.

</Step>

<Step title="Check it" id="check">

```sh [Terminal]
alta lint examples/chart-module/connector
```

`chart.connects` refuses a kind outside the list, a channel or a source with no direction, a direction its kind does not have, any direction on an account, and `connects` on a chart that is not a module or that is installed per project.

</Step>

</Steps>

## Pitfalls

| Do | Avoid |
|---|---|
| `connects` on a module that only connects something | `connects` on a chart that adds a capability of its own: it would leave the store |
| The directions it is really used for | `send` on a source the agents only read |
| `requires.charts` in each chart that uses it | A connector the owner has to find in a store: it is never a card |

The complete example is `examples/chart-module/connector/chart.json`.

<NextSteps :items="[
  { title: 'Install MCP servers', text: 'The servers a chart gives its agents.', link: '/charts/guides/mcp-servers', kind: 'guide' },
  { title: 'Install an agent in a space', text: 'A chart per space, and what the space shares.', link: '/charts/guides/spaces', kind: 'guide' },
  { title: 'Chart reference', text: 'Every field of a chart.', link: '/charts/reference', kind: 'reference' },
]" />
