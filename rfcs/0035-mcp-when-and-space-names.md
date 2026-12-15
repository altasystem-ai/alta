# RFC 0035: An MCP server under a value reaches the network only then, and an agent names it by the space's name

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` §10a (the network use of a server with `when`), `alta.runtime/0.1` §3 (`RenderInput.tools` names a chart's server by its runtime name) |
| Issue | none (found while giving the marketing member Meta's ads MCP server, 2026-12-15) |
| Authors | the maintainers |

## Problem

1. An MCP server of `mcp` may carry `when` (installed only under a value), but the network check of `alta lint`
   (`external.undeclared`) counted its host for every choice of values: a server installed only when a mission is on
   asked for a service of `external.services` that holds in every case, so its consent line said the service even
   with the mission off.
2. In a space other than `default`, a chart's own MCP server is registered as `<space>--<server>` (RFC 0020 §5), but
   the agent's tools reached the adapter as `mcp.<server>.<tool>`: the agent's switches named a server the runtime
   does not have, so the tools never reached it.

## Proposal

1. The network use of an MCP server (`mcpNet`, `core/charts/mcp.ts`) carries the server's `when`; the network check
   counts it only for the choices of values where `when` holds, as it does for a part. A service of
   `external.services` with the same `when` covers it.
2. `RenderInput.tools` writes each tool of a server the chart declares in `mcp` or uses (`space.uses`) with the
   server's runtime name in the instance's scope: `mcp.atelier-nord--posts.list` (`spacedTools`,
   `server/runtimes/render-input.mjs`). Alta's own server keeps its word `alta`, written per instance by the adapter
   (`altaUnits`); a server of the machine keeps its name.

## Compatibility

A chart valid before stays valid. A chart that declared a service without `when` to cover a server under a value
keeps passing; it may now give that service the same `when`.

## Done

`alta-chart-0.1` §10a, `alta-runtime-0.1` §3, `mcpNet` and the network check, `spacedTools`, the chart
`marketing-machine` (its MCP server `meta-ads` under the value `ads-review`).
