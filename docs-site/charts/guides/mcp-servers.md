---
title: Install MCP servers
type: guide
description: "Give a chart's agents an MCP server with an Agent Plugin: the install connects it to the runtime, asks for its key and proves it; the removal takes it away."
---

# Install MCP servers

By the end of this page, an agent chart holds a plugin with one MCP server, its agent may call two of the server's tools, `alta lint` accepts the chart, and the plan shows the step that connects the server.

A chart gives its agents MCP servers with an [Agent Plugin](/marketplace/install-a-plugin): a folder with a `plugin.json` and an `mcp.json`, in an open format that other programs read too. Each server is installed the way every part is: a plan card, the owner's agreement, a proof. Removing the chart takes it away. Nothing is registered by hand.

<Prereqs time="15 minutes">

- The [Quickstart](/start/quickstart): `alta chart new`, `alta lint` and `alta template`.
- No Alta OS is needed: `alta lint` and `alta template` read the chart and install nothing.

</Prereqs>

<Steps>

<Step title="Start an agent chart" id="new">

```sh [Terminal]
alta chart new issue-scout --kind agent
mkdir -p issue-scout/plugins/github
```

The first command writes `issue-scout/chart.json`, a `README.md` and the agent's two files. The second makes the folder of the plugin. A complete chart built this way is in the repository, at `examples/chart-agent/issue-scout`: the files and the blocks below are drawn from it.

Does the server already come in a plugin? Copy its folder there, unchanged, and go to [Give the plugin to the agent](#agent).

</Step>

<Step title="Say where the server comes from" id="server">

`mcp.json` lists the servers, one entry per server:

<!-- example: examples/chart-agent/issue-scout/plugins/github/mcp.json -->
```json [issue-scout/plugins/github/mcp.json]
(drawn from the example)
```

| The server | What to write | What the runtime does |
|---|---|---|
| a package of npm | `"type": "stdio"`, `"command": "npx"`, `"args": ["-y", "<package>@1.2.3"]` | starts it on the machine |
| a package of PyPI | `"type": "stdio"`, `"command": "uvx"`, `"args": ["<project>==1.2.3"]` | starts it on the machine |
| an online server | `"type": "streamable-http"` (`"sse"` for an older one), `"url": "https://…"` | connects to it |

Write the exact version. A range is refused (<ErrorRef id="chart.plugin-refused" />). With no version, the chart must give it in `plugins.<name>.versions` (<ErrorRef id="chart.plugin-version" />). A program of the plugin's own, such as a script in its folder, is refused too: see [What is refused](/marketplace/install-a-plugin#refused).

</Step>

<Step title="Describe the plugin" id="plugin">

`plugin.json` says what the plugin is. Under `extensions`, `ai.altasystem` holds the words Alta shows: the title of the server, and what is asked for the variable that `mcp.json` leaves open.

<!-- example: examples/chart-agent/issue-scout/plugins/github/plugin.json -->
```json [issue-scout/plugins/github/plugin.json]
(drawn from the example)
```

Another program that reads the format ignores `extensions`: the same folder installs there.

</Step>

<Step title="Give the plugin to the agent" id="agent">

In `chart.json`, declare the plugin. The name is the one of its folder under `plugins/`:

<!-- example: examples/chart-agent/issue-scout/chart.json#/plugins -->
```json [issue-scout/chart.json: plugins]
(drawn from the example)
```

Then name it in the agent, next to `"model"`:

```json [issue-scout/chart.json: agents[0].plugins]
"plugins": ["github"]
```

```sh [Terminal]
alta lint issue-scout
```

The first line starts with `ok`. A plugin that no agent gets, or whose folder is missing, is an error (<ErrorRef id="chart.plugin" />).

</Step>

<Step title="Declare what the server reaches" id="network">

The download of the package is already declared: Alta reads it in the plugin. What the package itself calls is written nowhere but in its code, so the chart says it. Add `external`, with the API the server calls, the account it needs and what leaves the machine:

<!-- example: examples/chart-agent/issue-scout/chart.json#/external -->
```json [issue-scout/chart.json: external]
(drawn from the example)
```

The agent does not work without GitHub: change `"locality"` from `"local-first"` to `"cloud"`. Then check again:

```sh [Terminal]
alta lint issue-scout
```

The first line starts with `ok` and the last one counts `0 errors`. With `local-first` left in place, lint answers <ErrorRef id="chart.locality-first" />: a service is required at run time.

</Step>

<Step title="Keep only the tools it needs" id="tools">

An agent gets every tool of the servers of its plugins. As soon as its `allow` names one tool of a server, it gets the ones it names and no other. In the agent's `permissions.tools`, replace the `allow` list. Leave `deny` as it is:

```json [issue-scout/chart.json: agents[0].permissions.tools]
"allow": ["mcp.github.list_issues", "mcp.github.get_issue"]
```

```sh [Terminal]
alta lint issue-scout
```

Still `ok`. A tool is written `mcp.<server>.<tool>`, with the name of the server in `mcp.json`. `alta lint` does not know the tools of a server: copy their names from its documentation. A server that no plugin of the chart brings is a warning (<ErrorRef id="chart.mcp-tool" />).

</Step>

<Step title="Read the plan" id="plan">

```sh [Terminal]
alta template issue-scout
```

Nothing is installed. Four sections of the plan show the server:

| Section | What to look at |
|---|---|
| `risk:` | `Risk: high`: a server from a package registry runs its code on the machine. An online server counts as `medium` |
| `network:` | `GitHub`, with what leaves the machine, and `npm`, with the words `Only to install.` |
| `parts:` | the generated part `mcp-github`, which runs `mcp.add` before `agent` and is undone by `mcp.remove` |
| `proofs:` | `mcp`, listed first |

The part runs `mcp.add`, whose capability is `install`: the skeleton already lists it. After the install, the server is read again every hour, and a failure offers its step again.

`alta template issue-scout --consent` prints the text of the consent step. It counts `1 MCP server` and has one line per server, with where it runs, where it comes from and what it asks for.

</Step>

</Steps>

## The key is asked, never written {#secrets}

Never write a key or a token in `mcp.json`. Leave its place open with `${NAME}`, as the whole value of a variable (`env`) or of a header (`headers`; `Bearer ${NAME}` works too). Then give the words the owner reads, under the same name, in `extensions` of `plugin.json`:

<!-- example: examples/chart-team/support-desk/plugins/linear/mcp.json#/mcpServers -->
```json [mcp.json: mcpServers, an online server]
(drawn from the example)
```

<!-- example: examples/chart-team/support-desk/plugins/linear/plugin.json#/extensions -->
```json [plugin.json: extensions]
(drawn from the example)
```

At install, the server's step asks for the secret in a password field. It goes to the owner's own server, then to the runtime's own secret store: never into the chart, a value, the runtime's config or a log. The removal takes away the secrets the chart's server wrote.

A name with `KEY`, `TOKEN`, `SECRET` or `PASSWORD`, or a value after `Bearer`, is a secret. Any other name, such as `REGION`, becomes a [value](/charts/concepts/values) of the chart, asked as plain text; `"secret": true` in its entry of `asks` makes it a secret, and `"optional": true` lets the owner leave it empty.

## An online server is declared for you {#online}

The address of an online server becomes a service of `external`, with its host and general words. To say more, such as the kind of account or what leaves the machine, write that service in the chart with the id `plugin-<server>`: it takes the place of the generated one. `examples/chart-team/support-desk` does it for Linear.

## If alta lint refuses the chart

`alta lint issue-scout --json` gives the validator's full message for each problem.

| Rule | What it found | Fix |
|---|---|---|
| <ErrorRef id="chart.plugin" /> | the folder `plugins/<name>/` is missing or is not a plugin, or no agent gets it | put the files there; add the name to `agents[].plugins` |
| <ErrorRef id="chart.plugin-version" /> | the version of a package is left open | write it in `mcp.json`, or in `plugins.<name>.versions` for a plugin made by someone else |
| <ErrorRef id="chart.plugin-refused" /> | a range of versions, or a program of the plugin's own | write an exact version; use a published package or an online server |
| <ErrorRef id="chart.plugin-left" /> | a server is left out: an unknown field, or an address that is not `https` | read the message, then correct `mcp.json` |
| <ErrorRef id="chart.locality-first" /> | `local-first`, and a service is required at run time | `"locality": "cloud"`, or `"required": false` on the service |
| <ErrorRef id="chart.mcp-tool" /> | an agent names a tool of a server the chart does not have | correct the name of the server, or add the plugin that brings it |

<NextSteps :items="[
  { title: 'Make a connector chart', text: 'A module that connects a tool or an account to the agents.', link: '/charts/guides/connector', kind: 'guide' },
  { title: 'Publish a plugin', text: 'The same folder, installed by other programs too.', link: '/marketplace/publish-a-plugin', kind: 'guide' },
  { title: 'Declare online services', text: 'Locality, online services, accounts, what leaves the machine.', link: '/charts/guides/declare-services', kind: 'guide' },
]" />
