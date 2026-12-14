// The input of the verb `mcp.set` (docs/standards/alta-runtime-0.1.md §3, `McpInput`): one MCP server of an installed
// chart (alta-chart-0.1 §10a), resolved here from the chart and its release, so an adapter never reads Alta's files.
//
//   mcpInput({ chart, server }) → McpInput | { chart, server, error }
//
//   chart, server   as asked (server: the id under the chart's `mcp`)
//   owner           the chart's owner label { chart, revision } (alta-runtime §3.2)
//   name            the name the runtime registers it under (`alta` for Alta's own)
//   stdio           a server the runtime starts: { command, args, env }. npm: `npx -y <package>@<version> …args`;
//                   PyPI: `uvx <package>==<version> …args`; Alta's own `events`: this server's node and
//                   `server/events/cli.mjs mcp`. The program is the absolute path found on this machine, else its name.
//   http            an online server: { url, transport, headers }
//   secrets         [{ arg, label }]: the run's secret arguments (secret1 …) and their words. In `env` and `headers` a
//                   value is a text, or { secret: "<arg>" } for a secret the run carries (ctx.secrets), never its value.
//
// Read only. Never a secret: the release keeps none.

import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { installedChart } from "../lib/charts.mjs";
import { bin } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { ownerLabel } from "./render-input.mjs";

const M = await core("charts/mcp.ts");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SERVER_ID = /^[a-z][a-z0-9-]{0,27}$/;

/** A program's absolute path on this machine, else its bare name (the runtime's own PATH then finds it, or fails). */
const program = name => { try { return bin(name); } catch { return name; } };

/** Alta's own servers (closed: core/charts/mcp.ts ALTA_MCP): how this machine starts each. */
const ALTA = {
  events: () => ({ command: process.execPath, args: [join(ROOT, "server", "events", "cli.mjs"), "mcp"],
    // In the Mac app the program is the app itself: without this word it would open its window instead of the server.
    ...(process.versions.electron ? { env: { ELECTRON_RUN_AS_NODE: "1" } } : {}) }),
};

export function mcpInput({ chart, server } = {}) {
  if (!chart) return { chart, server, error: "no chart named" };
  if (typeof server !== "string" || !SERVER_ID.test(server)) return { chart, server, error: "no server named" };
  const c = installedChart(chart);
  if (!c) return { chart, server, error: `the chart ${chart} is not installed` };
  const spec = M.mcpSpec(c.chart, server, c.release.values ?? {});
  if (!spec) return { chart, server, error: `the chart ${chart} has no MCP server ${server} with these values` };
  const words = new Map(M.mcpSecrets(M.mcpOf(c.chart)[server]).map(x => [x.arg, x.label]));
  const out = { chart, server, owner: ownerLabel({ ...c.release, chart }), name: spec.name, secrets: spec.secrets.map(x => ({ arg: x.arg, label: words.get(x.arg) })) };
  if (spec.way === "url") return { ...out, http: { url: spec.url, transport: spec.transport, headers: spec.headers } };
  if (spec.way === "alta") {
    const run = ALTA[spec.alta]?.();
    return run ? { ...out, stdio: { env: {}, ...run } } : { ...out, error: `Alta has no MCP server ${spec.alta}` };
  }
  const run = spec.way === "npm"
    ? { command: program("npx"), args: ["-y", `${spec.package}@${spec.version}`, ...spec.args] }
    : { command: program("uvx"), args: [`${spec.package}==${spec.version}`, ...spec.args] };
  return { ...out, stdio: { ...run, env: spec.env } };
}
