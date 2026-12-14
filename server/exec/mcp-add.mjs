// Executor mcp.add: connects one MCP server a chart declares (alta-chart-0.1 §10a, `mcp`) to the bound runtime, through
// its verb `mcp.set` (alta-runtime §3): the input is resolved from the installed chart and its release
// (server/runtimes/mcp-input.mjs). The secrets the server asks are typed in the page as `secret1` … `secret4` and reach
// the adapter only in `ctx.secrets`, never in the input. Proof: the `mcp { server }` check. Undo: the adapter puts back
// what was there and takes the secrets it wrote away.

import { mcpInput } from "../runtimes/mcp-input.mjs";
import { routed } from "../runtimes/route.mjs";

export default routed("mcp.add", "mcp.set", a => mcpInput({ chart: a.chart, server: a.server, space: a.space }));
