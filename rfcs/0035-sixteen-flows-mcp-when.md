# RFC 0035: A chart ships up to 16 flows; an MCP server under a value reaches the network only then; its tools by the space's name

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` (`flows`: 1 to 16, was 1 to 8; §10a: the network use of a server with `when`), `alta.runtime/0.1` §3 (`RenderInput.tools` names a chart's server by its runtime name) |
| Issue | none (a member chart publishing to a Lovable site needed a ninth flow, 2026-12-15) |
| Authors | the maintainers |

## Problem

1. A chart lists the flows it ships in `flows`, 1 to 8 (`MAX_CHART_FLOWS`). A member of a space built on the recipe
   "one mission, one flow" (a skill, a flow, a source, an event, a switch) reaches eight missions quickly: the chart
   `marketing-machine` has seven missions and the part of the week, and publishing a Lovable site needs a ninth flow.
   Merging two missions in one flow to stay under the limit would tie two switches to one set of steps.
2. An MCP server of `mcp` may carry `when` (installed only under a value), but the network check of `alta lint`
   (`external.undeclared`) counted its host for every choice of values: a server installed only when a mission is on
   asked for a service of `external.services` that holds in every case, so its consent line said the service even
   with the mission off.

3. In a space other than `default`, a chart's own MCP server is registered as `<space>--<server>` (RFC 0020 §5), but
   the agent's tools reached the adapter as `mcp.<server>.<tool>`: the agent's switches named a server the runtime
   does not have, so the tools never reached it.

## Proposal

1. `flows` takes 1 to 16 folders. Nothing else changes: each flow is still added by a part `flow.add` and approved
   with its files.
2. The network use of an MCP server (`mcpNet`, `core/charts/mcp.ts`) carries the server's `when`; the network check
   counts it only for the choices of values where `when` holds, as it does for a part. A service of
   `external.services` with the same `when` covers it.

3. `RenderInput.tools` writes each tool of a server the chart declares in `mcp` or uses (`space.uses`) with the
   server's runtime name in the instance's scope: `mcp.atelier-nord--posts.list` (`spacedTools`,
   `server/runtimes/render-input.mjs`). Alta's own server keeps its word `alta`, written per instance by the adapter
   (`altaUnits`); a server of the machine keeps its name.

## Compatibility

A chart valid before stays valid. A chart that declared a service without `when` to cover a server under a value
keeps passing; it may now give that service the same `when`.

## Done

`MAX_CHART_FLOWS` and the JSON schema (16), `alta-chart-0.1` §9 and §10a, `alta-runtime-0.1` §3, `mcpNet` and the network check, `spacedTools`, the chart
`marketing-machine` (nine flows, its MCP server `meta-ads` under the value `ads-review`).
