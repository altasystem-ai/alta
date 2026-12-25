---
title: Install MCP servers
type: guide
description: "Declare the MCP servers a chart's agents use: the install connects each one to the runtime, asks for its key and proves it; the removal takes it away."
---

# Install MCP servers

By the end of this page, an agent chart declares an MCP server, its agent may call two of the server's tools, `alta lint` accepts the chart, and the plan shows the step that connects the server.

An agent uses the tools of an MCP server like any other tool: `mcp.<server>.<tool>` in its `permissions.tools`. A server declared in `mcp` is installed the way every part is: a plan card, the owner's agreement, a proof. Removing the chart takes it away. Nothing is registered by hand.

The server already comes in an Agent Plugin, a folder with a `plugin.json`? [Put the plugin in the chart](/marketplace/install-a-plugin#chart) instead: its servers and its skills come together.

<Prereqs time="15 minutes">

- The [Quickstart](/start/quickstart): `alta chart new`, `alta lint` and `alta template`.
- No Alta OS is needed: `alta lint` and `alta template` read the chart and install nothing.

</Prereqs>

<Steps>

<Step title="Start an agent chart" id="new">

```sh [Terminal]
alta chart new issue-scout --kind agent
```

The command writes `issue-scout/chart.json`, a `README.md` and the agent's two files. A complete chart built this way is in the repository, at `examples/chart-agent/issue-scout`: the `mcp` and `external` blocks below are drawn from it.

</Step>

<Step title="Say where the server comes from" id="server">

Add `mcp` to `chart.json`, one entry per server:

<!-- example: examples/chart-agent/issue-scout/chart.json#/mcp -->
```json [issue-scout/chart.json: mcp]
(drawn from the example)
```

`from` is one of:

| `from` | What the runtime does |
|---|---|
| `{ "npm": "<package>", "version": "1.2.3" }` | starts `npx -y --prefer-offline <package>@1.2.3` on the machine; the install downloads the package, so the server starts with no network |
| `{ "pypi": "<project>", "version": "1.2.3" }` | starts `uvx <project>==1.2.3` on the machine |
| `{ "url": "https://…" }` | connects to that online server (`"transport": "sse"` for an older one) |

The version is exact: never a range, never `latest` (<ErrorRef id="chart.mcp" />). A chart never ships the server's code and never names a program to run. `tools` lists what the server gives: once written, an agent may name only those.

```sh [Terminal]
alta lint issue-scout
```

The first line starts with `FAIL`: <ErrorRef id="external.undeclared" /> on `mcp.github.from`. Downloading the package is a network use at install, and no service covers it yet.

</Step>

<Step title="Declare what reaches the network" id="network">

Add `external`, with one service per network use: the registry the package comes from, at install, and the API the server calls, at run time, with the account it needs and what leaves the machine.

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

<Step title="Allow its tools to the agent" id="tools">

In the agent's `permissions.tools`, replace the `allow` list with the server's tools the agent may call. Leave `deny` as it is:

```json [issue-scout/chart.json: agents[0].permissions.tools]
"allow": ["mcp.github.list_issues", "mcp.github.get_issue"]
```

```sh [Terminal]
alta lint issue-scout
```

Still `ok`. A tool the server does not list in `tools` is an error. A server that no `mcp` declares is a warning: the owner would have to register it by hand (<ErrorRef id="chart.mcp-tool" />).

</Step>

<Step title="Read the plan" id="plan">

```sh [Terminal]
alta template issue-scout
```

Nothing is installed. Four sections of the plan show the server:

| Section | What to look at |
|---|---|
| `risk:` | `Risk: high`: a server from a package registry runs its code on the machine. An online server counts as `medium` |
| `network:` | `npm`, with the words `Only to install.`, and `GitHub`, with what leaves the machine |
| `parts:` | the generated part `mcp-github`, which runs `mcp.add` before `agent` and is undone by `mcp.remove` |
| `proofs:` | `mcp`, listed first |

The part runs `mcp.add`, whose capability is `install`: the skeleton already lists it. After the install, the server is read again every hour, and a failure offers its step again.

`alta template issue-scout --consent` prints the text of the consent step. It counts `1 MCP server` and has one line per server, with where it runs, where it comes from and what it asks for.

</Step>

</Steps>

## The key is asked, never written {#secrets}

A key or a token is a **secret** of the server. Write `"secret:<id>"` as the whole value of a variable (`env`) or of a header (`headers`; `"Bearer secret:<id>"` works too), and declare it in `secrets` with the words the owner reads. For an online server:

```json [chart.json: mcp, an online server]
"linear": {
  "from": { "url": "https://mcp.linear.app/mcp" },
  "headers": { "Authorization": "Bearer secret:key" },
  "secrets": { "key": { "label": { "en": "A Linear API key", "fr": "Une clé d'API Linear" } } }
}
```

At install, the server's step asks for the secret in a password field. It goes to the owner's own server, then to the runtime's own secret store: never into the chart, a value, the runtime's config or a log. The removal takes away the secrets the chart's server wrote.

A value the owner chooses that is not secret (a team, a region) is a value of the chart, written `"$<value>"`. An online server takes `headers`, not `env`, and its host is a service of the phase `run`.

## If alta lint refuses the chart

`alta lint issue-scout --json` gives the validator's full message for each problem, with the hosts to declare.

| Rule | What it found | Fix |
|---|---|---|
| <ErrorRef id="external.undeclared" /> | a package to download or an online server, and no service for it | a service with `registry.npmjs.org` (npm) or `pypi.org` and `files.pythonhosted.org` (PyPI) in the phase `install`; the server's host in the phase `run` |
| <ErrorRef id="chart.locality-first" /> | `local-first`, and a service is required at run time | `"locality": "cloud"`, or `"required": false` on the service |
| <ErrorRef id="chart.mcp" /> | a version that is not exact, or an address that is not `https` | pin the version; write an `https` address |
| <ErrorRef id="chart.mcp-secret" /> | a key written in the chart, a `secret:<id>` that `secrets` does not declare, or a secret never used | declare it in `secrets` and write `"secret:<id>"` where it goes |
| <ErrorRef id="chart.mcp-tool" /> | an agent names a tool the server does not list | add it to the server's `tools`, or remove it from `allow` |
| <ErrorRef id="chart.capabilities" /> | `capabilities` does not list `install` | add `install` |

<NextSteps :items="[
  { title: 'Make a connector chart', text: 'A module that connects a tool or an account to the agents.', link: '/charts/guides/connector', kind: 'guide' },
  { title: 'Declare online services', text: 'Locality, online services, accounts, what leaves the machine.', link: '/charts/guides/declare-services', kind: 'guide' },
  { title: 'alta.chart/0.1, MCP servers', text: 'The field mcp, its rules, the secrets, the removal.', link: '/reference/advanced/specs/alta-chart-0.1', kind: 'reference' },
]" />
