// Which instance a call of Alta's own MCP server is about (RFC 0020 §6, alta-spaces-0.1 §6), read only: the scope of a
// chart (a space, or `machine`), the folder that keeps its release record and its token's record, and the agents of the
// chart with the tools of Alta's server each allows. The token alone tells the space and the chart (tokens.mjs); nothing
// here takes them from an agent.
//
// The folders and records are the release records' own (server/lib/charts.mjs `chartsDir`, `readRelease`): a chart of the
// machine scope, or an instance of a space.

import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";
import { chartsDir, instanceFile, readRelease } from "../lib/charts.mjs";
import { DEFAULT_SPACE } from "../spaces/paths.mjs";

const S = await core("spaces/spaces.ts");
const M = await core("charts/mcp.ts");

export const MACHINE = S.MACHINE_SCOPE;
export const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
export const SCOPE = /^[a-z][a-z0-9-]{1,31}$/;

/** The folder of an instance's records: its release record, its history, its token's record. */
export const instanceDir = (scope, chart, home = HOME) => join(chartsDir(scope, home), chart);

/** The release record of an instance and its chart file, or null: { release, chart, folder }. */
export function instanceChart(scope, chart, home = HOME) {
  if (!SCOPE.test(String(scope ?? "")) || !CHART_ID.test(String(chart ?? ""))) return null;
  if (!readRelease(chart, scope, home)) return null;
  const f = instanceFile(chart, scope, home);
  return f ? { release: f.record, chart: f.chart, folder: f.folder } : null;
}

/**
 * The scope of an installed chart: the space a step names (`machine` for the machine scope), else the machine scope
 * when the chart there is of machine scope, else `default`. { scope, found } (found: its release record and chart).
 */
export function scopeOf(chart, space, home = HOME) {
  if (space !== undefined && space !== null && space !== "") return { scope: String(space), found: instanceChart(String(space), chart, home) };
  const machine = instanceChart(MACHINE, chart, home);
  if (machine && S.chartScope(machine.chart) === "machine") return { scope: MACHINE, found: machine };
  return { scope: DEFAULT_SPACE, found: instanceChart(DEFAULT_SPACE, chart, home) };
}

/** The instance's id (`<space or machine>/<chart>`) and its Alta server's runtime name (`alta-<10 hex>`). */
export const instanceId = (scope, chart) => S.instanceId(scope, chart);
export const serverName = (scope, chart) => S.altaServerName(scope, chart);

/** The agents of a chart that allow a tool of Alta's server: [{ agent, tools }] (core/charts/mcp.ts altaToolsOf). */
export const altaAgents = chart => M.altaToolsOf(chart);
/** The agents of a chart that allow one Alta tool of Alta's server (`knowledge.write`, `mcp.alta.event_emit`). */
export const agentsAllowing = (chart, tool) => M.altaToolsOf(chart).filter(a => a.tools.some(w => M.altaToolMatches(w, tool))).map(a => a.agent);
