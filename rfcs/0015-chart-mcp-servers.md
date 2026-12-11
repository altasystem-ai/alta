# RFC 0015: A chart declares its MCP servers, and installs them like any part

| | |
|---|---|
| State | draft |
| Format | `alta.chart/0.1` (`mcp`, new); `alta.runtime/0.1` (verb `mcp.set`, new); executors `mcp.add`, `mcp.remove` and check `mcp`, new |
| Issue | none (asked by the owner on 2026-12-11) |
| Authors | the maintainers |

## Problem

A chart allows its agents the tools of an MCP server (`mcp.linear.list_issues`), but it cannot provide the server.
The owner registers it by hand in the runtime (on OpenClaw, `openclaw mcp set …`), under the name the chart uses,
with the account it needs, and nothing checks that the names match. The tutorial's support desk asks for two servers
this way (`linear`, and Alta's own `alta`). The standard said a `package` of type MCP would come; the field did not
exist.

## Proposal

A top-level field `mcp`, by server id: where the server comes from (an npm or PyPI package pinned to an exact version,
an https address, or one of Alta's own servers for Alta's own charts), its arguments, variables or headers, the secrets
the owner gives, the tools it gives. Each server becomes one generated part `mcp-<server>` (executor `mcp.add`), with
the plan card, the owner's yes, the proof `mcp { server }`, an `alive` proof, an undo and a removal step (`mcp.remove`),
the way every part is installed, proven, repaired and removed. The full text is alta-chart-0.1 §10a.

A secret is named by `"secret:<id>"` where it goes (an environment variable, a header, or `"Bearer secret:<id>"`); the
server's step asks it in the page; it reaches the adapter in `ctx.secrets` only and goes to the runtime's own secret
store. A runtime answers the new verb `mcp.set` (alta-runtime-0.1 §3, `McpInput`).

The chart `flows-inngest` (0.3.0) declares Alta's events server this way, so `mcp.alta.event_emit` works once it is
installed, with no step by hand.

## Rules

- `chart.mcp` (error): the shape, an unpinned version, an address that is not https (http only on 127.0.0.1), arguments
  or variables on an online server, headers on a started one, a kind that installs none (content, skill, runtime).
- `chart.mcp-alta` (error): Alta's own server in another chart, the id `alta`, or more than its name.
- `chart.mcp-secret` (error): a literal that looks like a secret, a secret in the arguments or the address, a secret
  named and not declared, declared and not used.
- `chart.mcp-tool`: a server an agent names and no `mcp` declares (warning; `alta` and `gbrain` are known), a tool its
  server does not list in `tools` (error).
- `chart.capabilities`: the generated part needs `install`. `external.undeclared`: the download (install) and the
  online server (run) are network uses a service must cover.

## Compatibility

Additive: a chart without `mcp` stays valid. An older reader refuses the key (`chart.unknown-key`): an author sets
`requires.alta` to the first version that reads it. A new server, another source for one, a new secret, variable or
header, or a tool list that grows is a widening: the consent again.

## Security and privacy

- No code is shipped and no program is named: a package of a public registry at an exact version, an address, or
  Alta's own server (Alta's own charts only). Still, a package is code that runs with the agents' calls: the risk is
  `high` (`risk.mcp-code`), and an online server `medium` (`risk.mcp-online`), both said at consent with the source.
- A server never sets the variables that change how a program is found or loaded (`PATH`, `NODE_OPTIONS`, …).
- The secret never travels in the chart, a value, an argv, a log, the run's journal or the release; the adapter keeps
  it in the runtime's own store (OpenClaw: `~/.openclaw/.env`, 0600, read by the Gateway at start) and gives the
  runtime a reference. The removal takes it away.
- A server registered by hand or by another chart is replaced only after the card says so, put back on undo, and
  never taken away by another chart's removal.

## How it is shown

The consent step: "1 MCP server", then one line per server ("MCP server github: runs on this machine, from npm
@modelcontextprotocol/server-github 2025.4.8. Asks for: A GitHub token that can read issues (kept in the runtime's
secret store)."), in French « Serveur MCP github : tourne sur cette machine, depuis npm … ». The server's own step
"Connect the MCP server github" / « Brancher le serveur MCP github », with its secret inputs.

## Alternatives

- A chart of kind `package` per server, required by the agents' chart: kept possible (a package chart may declare
  `mcp`), but an agent chart that needs one server should not need a second chart.
- Letting a chart name a program: refused, nothing from a file is run as code.
- The runtime's own secret references (OpenClaw SecretRef): its `mcp.servers` documents `${VAR}` substitution, not
  SecretRef; the adapter uses the documented way.

## Implementation and examples

`core/charts/mcp.ts` (the field, the generated parts and proofs, the spec, the rules, the widening, the network, the
consent lines), `core/charts/{chart,bindings,plan,external,risk}.ts`, `core/runtimes/capabilities.ts`, executors
`mcp.add` and `mcp.remove`, check `mcp`, `server/runtimes/mcp-input.mjs`, the OpenClaw adapter
(`runtimes/openclaw/exec/mcp-set.mjs`, `checks/mcp.mjs`), the fake `openclaw mcp`. Examples:
`examples/chart-agent/issue-scout`, `examples/chart-team/support-desk`, `modules/flows-inngest`. Tests:
`tests/chart-mcp.test.ts`.

## Open questions

- Hermes does not answer `mcp.set` yet: a chart with `mcp` installs there without its servers' step succeeding.
- A server that signs in with OAuth (`openclaw mcp login`) is not covered: a sign-in kind for it would come next.

## Changes during comment
