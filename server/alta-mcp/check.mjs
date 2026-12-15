// alta-mcp { chart?, space? }: an instance's Alta server is connected (RFC 0020 §6): the owner's server holds a token for the
// instance (its record's shape only, never a token) and the bound runtime holds the server under the instance's runtime
// name at the address of this server now, `http://127.0.0.1:<the port it listens on>/mcp` (the runtime's own check
// `mcp { server, url }`, from its config): a server saved at another port (an older launch on another one) fails, so the
// part `alta` drifts and the machine's document has a todo to connect it again. A guard round (`--guard-once`, its own
// process) compares with the port the machine keeps (server/lib/port.mjs). `chart`: the chart, when the proof is not that chart's own
// (env.chart otherwise); the space is the check's own `space` (the instance's, RFC 0020 §5), else the step's
// (env.space), else the chart's scope. Read only.

import { HOME } from "../lib/paths.mjs";
import { isListening, listenPort } from "../lib/mode.mjs";
import { readKeptPort } from "../lib/port.mjs";
import { MCP_PATH } from "./server.mjs";
import { routedCheck } from "../runtimes/route.mjs";
import { CHART_ID, scopeOf, serverName } from "./instance.mjs";
import { hasToken } from "./tokens.mjs";

/** The address of Alta's own MCP server at a port: the one alta.connect gives the runtime, the one this check wants. */
export const altaUrl = port => `http://127.0.0.1:${port}${MCP_PATH}`;

/** The port of Alta's server: this process's when it listens; else (a guard round) the port the machine keeps, or null. */
export const altaPort = (home = HOME) => (isListening() ? listenPort() : readKeptPort(home));

export default async function altaMcp(k, env = {}, via = "") {
  const chart = k?.chart ?? env.chart;
  if (!CHART_ID.test(String(chart ?? ""))) return { status: "unverifiable", detail: `alta-mcp: no chart to read${via}` };
  const home = env.home ?? HOME;
  const { scope, found } = scopeOf(chart, k?.space ?? env.space, home);
  if (!found) return { status: "fail", detail: `the chart ${chart} is not installed in ${scope}${via}` };
  if (!hasToken(scope, chart, home)) return { status: "fail", detail: `no token of Alta's server for ${scope}/${chart}${via}` };
  // The server's own port; in a guard round (another process), the port the machine keeps (`--port kept`).
  const port = env.port ?? altaPort(home);
  if (!Number.isInteger(port) || port <= 0) return { status: "unverifiable", detail: `the owner's server does not listen on a port yet${via}` };
  const r = await routedCheck({ type: "mcp", server: serverName(scope, chart), url: altaUrl(port) }, { ...env, chart }, via);
  return r?.status === "pass" ? { status: "pass", detail: `Alta's tools connected for ${scope}/${chart}${via}` } : r;
}
