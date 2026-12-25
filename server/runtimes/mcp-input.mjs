// The input of the verb `mcp.set` (docs/standards/alta-runtime-0.1.md §3, `McpInput`): one MCP server of an installed
// chart (alta-chart-extensions-0.2 §10a), resolved here from the chart and its release, so an adapter never reads Alta's files.
//
//   mcpInput({ chart, server, space? }) → McpInput | { chart, server, error }
//
//   chart, server   as asked (server: the id under the chart's `mcp`); space: the instance's (absent: the machine
//                   scope, else `default`)
//   owner           the chart's owner label { chart, revision, space? } (alta-runtime §3.2); a server shared with the
//                   space (`share: "space"`) carries the space's label too: `space` always, `share: "space"`
//   name            the name the runtime registers it under: its runtime name (RFC 0020 §5), the id in the machine
//                   scope and in `default`, `<space>--<id>` in another space (30 characters at most)
//   stdio           a server the runtime starts: { command, args, env }. npm: `npx -y --prefer-offline <package>@<version> …args` (downloaded by the install, so it starts with no network);
//                   PyPI: `uvx <package>==<version> …args`. The program is the absolute path found on this machine,
//                   else its name. (Alta's own server is no chart's: alta.connect gives its input, server/alta-mcp/.)
//                   A plugin's server also has `cwd`, and its env the plugin's two folders (`ofPlugin`).
//   http            an online server: { url, transport, headers }
//   agents          the runtime names of the agents of the instance that allow one of its tools (`mcp.<id>.<tool>`):
//                   a runtime that hands a server to every agent unless told gives it to
//                   these only. Absent for a server shared with the space (`share: "space"`): other instances use it.
//   secrets         [{ arg, label }]: the run's secret arguments (secret1 …) and their words. In `env` and `headers` a
//                   value is a text, or { secret: "<arg>" } for a secret the run carries (ctx.secrets), never its value.
//
// Read only. Never a secret: the release keeps none.

import { existsSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { readChart } from "../lib/chart-file.mjs";
import { chartsDir, installedChart, MACHINE } from "../lib/charts.mjs";
import { bin } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { ownerLabel } from "./render-input.mjs";

const M = await core("charts/mcp.ts");
const SP = await core("spaces/spaces.ts");
const SERVER_ID = /^[a-z][a-z0-9-]{0,27}$/;

/** A program's absolute path on this machine, else its bare name (the runtime's own PATH then finds it, or fails). */
const program = name => { try { return bin(name); } catch { return name; } };

const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

/**
 * A server of an earlier revision the release has to take away (`retiring`), that its chart no longer declares (the step
 * `retire-mcp-<id>`, alta-chart §15): its declaration in that revision's kept copy, or null.
 */
function retiredServer(c, server, scope) {
  if (Object.hasOwn(M.mcpOf(c.raw), server)) return null;
  for (const was of new Set((Array.isArray(c.release.retiring) ? c.release.retiring : []).map(x => x.revision))) {
    const h = readJson(join(chartsDir(scope), c.release.chart ?? c.raw.id, "releases", `${was}.json`));
    const old = typeof h?.kept === "string" && existsSync(join(h.kept, "chart.json")) ? readChart(h.kept) : null;
    const def = old?.id === c.raw.id ? M.mcpOf(old)[server] : undefined;
    if (def && typeof def === "object") return { chart: old, def };
  }
  return null;
}

/** Where a plugin of an installed chart keeps what it writes, from one version to the next (Agent Plugins, `PLUGIN_DATA`). */
export const pluginDataDir = (scope, chart, plugin, home = HOME) => join(pluginsDataDir(scope, chart, home), plugin);
/** The folder that holds those of a chart's plugins: it goes to the archive when the chart is removed. */
export const pluginsDataDir = (scope, chart, home = HOME) => join(home, ".local/share/alta/plugins", scope, chart);
/**
 * Where a plugin's server the space shares (`share: "space"`) keeps what it writes: the space's, not the folder of the
 * chart that registered it, which may be removed first. It goes to the archive with the last instance that has it.
 */
export const sharedDataDir = (scope, server, home = HOME) => pluginDataDir(scope, ".shared", server, home);

/**
 * The command of a plugin's server as it runs: `${PLUGIN_ROOT}` and `${PLUGIN_DATA}` replaced once, the two given in its
 * environment, a program of its own (`./…`) by its whole path (alta-plugin-0.1 §5). `shared`: the server's id when it is the space's.
 */
function ofPlugin(run, plugin, c, scope, shared) {
  const root = realpathSync(join(c.folder, "plugins", plugin)), data = shared ? sharedDataDir(scope, shared) : pluginDataDir(scope, c.release.chart ?? c.raw.id, plugin);
  const put = v => (typeof v === "string" ? v.replace(/\$\{PLUGIN_(ROOT|DATA)\}/g, (_, k) => (k === "ROOT" ? root : data)) : v);
  const at = v => { const x = put(v); return x.startsWith("./") ? join(root, x) : x; };
  return {
    command: run.command.startsWith("./") ? at(run.command) : isAbsolute(run.command) ? run.command : program(run.command),
    args: run.args.map(put), env: { ...Object.fromEntries(Object.entries(run.env).map(([k, v]) => [k, put(v)])), PLUGIN_ROOT: root, PLUGIN_DATA: data },
    cwd: run.cwd ? at(run.cwd) : root,
  };
}

/**
 * @param {{ chart?: string, server?: string, space?: string, state?: string }} [args]
 */
export function mcpInput({ chart, server, space, state } = {}) {
  if (!chart) return { chart, server, error: "no chart named" };
  if (typeof server !== "string" || !SERVER_ID.test(server)) return { chart, server, error: "no server named" };
  const c = installedChart(chart, space);
  if (!c) return { chart, server, error: `the chart ${chart} is not installed${space ? ` in ${space}` : ""}` };
  const scope0 = SP.chartScope(c.raw) === "machine" ? MACHINE : SP.isScope(c.release.space) ? c.release.space : SP.DEFAULT_SPACE;
  // Taking away a server the revision replaced declared (`state: "off"`): its name is all the runtime needs. A server
  // registered the way Alta's own charts did before RFC 0020 §6 (`from: { alta: … }`) was registered as `alta`.
  // Taking away a server of the space this instance only uses (`space.uses`), as the last one that uses it (RFC 0020
  // §9, the step `undo-uses-<server>`): its name and the space's label are all the runtime needs.
  if (state === "off" && !Object.hasOwn(M.mcpOf(c.raw), server) && SP.chartUses(c.raw).includes(server) && scope0 !== MACHINE)
    return { chart, server, owner: { ...ownerLabel({ ...c.release, chart }), space: scope0, share: "space" }, name: SP.runtimeName(scope0, server), secrets: [] };
  const gone = state === "off" ? retiredServer(c, server, scope0) : null;
  if (gone) {
    const legacy = gone.def.from && typeof gone.def.from === "object" && "alta" in gone.def.from;
    const name = SP.runtimeName(scope0, legacy ? M.ALTA_SERVER : server);
    return { chart, server, owner: ownerLabel({ ...c.release, chart }), name, secrets: [] };
  }
  const spec = M.mcpSpec(c.chart, server, c.release.values ?? {});
  if (!spec) return { chart, server, error: `the chart ${chart} has no MCP server ${server} with these values` };
  const name = SP.runtimeName(scope0, spec.name);
  if (name.length > SP.RUNTIME_SERVER_MAX) return { chart, server, error: `${name} is longer than the runtime takes for an MCP server (${SP.RUNTIME_SERVER_MAX})` };
  const words = new Map(M.mcpSecrets(M.mcpOf(c.chart)[server]).map(x => [x.arg, x.label]));
  const shared = M.mcpOf(c.chart)[server]?.share === "space";
  const agents = shared ? null : (c.chart.agents ?? []).filter(a => typeof a?.id === "string" && a.id !== "main"
    && (a.permissions?.tools?.allow ?? []).some(t => typeof t === "string" && t.startsWith(`mcp.${server}.`) && !(a.permissions?.tools?.deny ?? []).includes(t))).map(a => (Array.isArray(c.release?.main) && c.release.main.includes(a.id) ? SP.hostOf(a.id, c.release.values) : SP.runtimeName(scope0, a.id)));
  // A server of the space carries the space's label (alta-runtime §3.2): any instance of the space that declares or
  // uses it may take it away, as the last one does.
  const owner = shared && scope0 !== MACHINE ? { ...ownerLabel({ ...c.release, chart }), space: scope0, share: "space" } : ownerLabel({ ...c.release, chart });
  const out = { chart, server, owner, name, ...(agents ? { agents } : {}), secrets: spec.secrets.map(x => ({ arg: x.arg, label: words.get(x.arg) })) };
  if (spec.way === "url") return { ...out, http: { url: spec.url, transport: spec.transport, headers: spec.headers } };
  const run = spec.way === "npm"
    ? { command: program("npx"), args: ["-y", "--prefer-offline", ...(spec.bin ? ["--package", `${spec.package}@${spec.version}`, spec.bin] : [`${spec.package}@${spec.version}`]), ...spec.args] }
    : spec.way === "pypi" ? { command: program("uvx"), args: [...(spec.bin ? ["--from", `${spec.package}==${spec.version}`, spec.bin] : [`${spec.package}==${spec.version}`]), ...spec.args] }
      : { command: spec.program, args: spec.args, ...(spec.cwd ? { cwd: spec.cwd } : {}) };
  return { ...out, stdio: spec.plugin ? ofPlugin({ ...run, env: spec.env }, spec.plugin, c, scope0, shared ? server : undefined) : { ...run, env: spec.env } };
}
