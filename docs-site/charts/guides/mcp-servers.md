---
title: Give your agents an MCP server
type: guide
description: "Declare the MCP servers your agents use in the chart: the install connects each one to the runtime, asks for its key at its own step, proves it, and the removal takes it away."
---

# Give your agents an MCP server

An agent uses the tools of an MCP server like any Alta tool: `mcp.<server>.<tool>` in its `permissions.tools`. Declare the server in your chart's `mcp`, and the install connects it to the runtime with its own step, the way every part is installed: a card, the owner's yes, a proof. Removing the chart takes it away. Nothing is registered by hand.

## 1. Say where the server comes from

```json [chart.json]
"mcp": {
  "github": {
    "title": { "en": "GitHub issues and pull requests", "fr": "Les tickets et pull requests de GitHub" },
    "from": { "npm": "@modelcontextprotocol/server-github", "version": "2025.4.8" },
    "env": { "GITHUB_PERSONAL_ACCESS_TOKEN": "secret:token" },
    "secrets": {
      "token": {
        "label": { "en": "A GitHub token that can read issues", "fr": "Un jeton GitHub qui peut lire les tickets" },
        "hint": { "en": "github.com, Settings, Developer settings, fine-grained token.", "fr": "github.com, Settings, Developer settings, jeton à portée fine." }
      }
    },
    "tools": ["list_issues", "get_issue", "search_issues", "get_issue_comments"]
  }
}
```

`from` is one of:

| `from` | What the runtime does |
|---|---|
| `{ "npm": "<package>", "version": "1.2.3" }` | starts `npx -y <package>@1.2.3` on the machine |
| `{ "pypi": "<project>", "version": "1.2.3" }` | starts `uvx <project>==1.2.3` on the machine |
| `{ "url": "https://…" }` | connects to that online server (`"transport": "sse"` for an older one) |

The version is exact: never a range. Your chart never ships the server's code and never names a program.

## 2. Ask for the key, never write it

A key or a token is a **secret** of the server. Write `"secret:<id>"` as the whole value of a variable (`env`) or a header (`headers`; `"Bearer secret:<id>"` works too), and declare it in `secrets` with the words the owner reads. For an online server:

```json [chart.json]
"linear": {
  "from": { "url": "https://mcp.linear.app/mcp" },
  "headers": { "Authorization": "Bearer secret:key" },
  "secrets": { "key": { "label": { "en": "A Linear API key", "fr": "Une clé d'API Linear" } } }
}
```

At install, the server's step asks for it in a password field. It goes to the owner's own server, then to the runtime's own secret store: never into the chart, a value, the runtime's config or a log. A value the owner chooses that is not secret (a team, a region) is a value of the chart, written `"$<value>"`.

## 3. Allow its tools to your agents

```json [chart.json]
"permissions": { "tools": { "allow": ["mcp.github.list_issues", "mcp.github.get_issue"], "deny": ["shell.run"] } }
```

With `tools` written on the server, `alta lint` refuses a tool it does not list. A server your agents name and no `mcp` declares is a warning: the owner would have to register it by hand.

## 4. Declare what reaches the network

The download of a package is a network use at install (`registry.npmjs.org`, or `pypi.org`), an online server one at run time: add the services to `external`, with the account the server needs and what leaves the machine. The consent step shows them, with one line per MCP server and the secrets it asks for.

## 5. Check it

```sh [Terminal]
alta lint ./issue-scout
alta template ./issue-scout
```

The plan has the step `part-mcp-github` before your agents, proven by `mcp { "server": "github" }`. The generated part runs `mcp.add`: your chart lists the capability `install`. The full example is `examples/chart-agent/issue-scout`.

<NextSteps :items="[
  { title: 'Declare what goes online', text: 'Locality, online services, accounts, what leaves the machine.', link: '/charts/guides/declare-services', kind: 'guide' },
  { title: 'alta.chart/0.1, MCP servers', text: 'The field mcp, its rules, the secrets, the removal.', link: '/reference/advanced/specs/alta-chart-0.1', kind: 'reference' },
]" />
