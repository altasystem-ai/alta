// Executor mcp.remove: the inverse of mcp.add in a chart's removal (alta-chart-extensions-0.2 §10a): the bound runtime's verb
// `mcp.set` with `state: "off"` takes the server away with the secrets it wrote, only when this chart registered it.
// Proof: the server is no longer saved.

import { mcpInput } from "../runtimes/mcp-input.mjs";
import { routed } from "../runtimes/route.mjs";

export default routed("mcp.remove", "mcp.set", a => ({ ...mcpInput({ chart: a.chart, server: a.server, space: a.space, state: "off" }), state: "off" }));
