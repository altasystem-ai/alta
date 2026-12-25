// A plugin installed alone is installed as a chart (docs/standards/alta-plugin-0.1.md §8): this one, written from what the plugin
// says of itself, with its files in `plugins/<name>/`. Everything a chart gets (the plan, the proofs, the removal)
// then holds for a plugin. Pure.

import { reservedPrefix, CHART_SCHEMA, type Chart } from "../charts/chart";
import { CHART_ID } from "../charts/catalog";
import { isVersion } from "../charts/semver";
import { mcpWay } from "../charts/mcp";
import { GUEST_AGENT, serverName, pluginFolder, withPlugins, type PluginFrom } from "./expand";
import type { Plugin } from "./plugin";

/** The name of the plugin in its chart: its files are in `plugins/plugin/`. */
export const PLUGIN_SELF = "plugin";
/** The id of the chart of a plugin: its name, or `plugin-<name>` when a chart could not have it. */
export const pluginChartId = (name: string): string => {
  const id = name.toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 34).replace(/-+$/, "");
  return CHART_ID.test(id) && !reservedPrefix(id) ? id : `plugin-${id}`;
};

export interface ChartOfPluginOptions {
  /** Where it was taken; absent for a folder of this machine. */
  from?: PluginFrom;
  /** The versions fixed for the packages it leaves open. */
  versions?: Record<string, string>;
  /** The names the main agent's skills and the machine's servers already have, for the chart of this id: the plugin's own go beside them. */
  taken?: (chart: string) => { skills: ReadonlySet<string>; servers: ReadonlySet<string> };
  /** Is its publisher verified (alta-plugin-0.1 §4)? */
  verified?: boolean;
}

/** The chart.json of a plugin installed alone. Its files go in `plugins/plugin/`. */
export function chartOfPlugin(p: Plugin, o: ChartOfPluginOptions = {}): Chart {
  const same = (s: string) => ({ en: s, fr: s });
  const id = pluginChartId(p.name), taken = o.taken?.(id);
  const beside = (xs: string[], used: ReadonlySet<string> | undefined, max: number) => {
    const out: Record<string, string> = {};
    for (const x of xs) if (used?.has(serverName(x))) for (let i = 1; ; i++) {
      const n = `${`${id}-${serverName(x)}`.slice(0, max - (i > 1 ? 3 : 0)).replace(/-+$/, "")}${i > 1 ? `-${i}` : ""}`;
      if (!used.has(n) && !Object.values(out).includes(n)) { out[x] = n; break; }
    }
    return Object.keys(out).length ? out : undefined;
  };
  const renamed = { skills: beside(p.skills.map(s => s.slug), taken?.skills, 64), servers: beside(p.servers.map(s => s.id), taken?.servers, 28) };
  const names = { ...(renamed.skills ? { skills: renamed.skills } : {}), ...(renamed.servers ? { servers: renamed.servers } : {}) };
  const base = {
    schema: CHART_SCHEMA, id, version: isVersion(p.version) ? p.version : "0.0.0", kind: "skill",
    title: same(p.title || p.name), summary: same((p.description || p.title || p.name).slice(0, 400)),
    author: p.author?.name || p.name, license: p.license || "LicenseRef-unknown", price: "free", origin: "community",
    source: { git: o.from?.git ?? "https://localhost/plugin", commit: o.from?.commit ?? "0".repeat(40), sha256: o.from?.sha256 ?? "0".repeat(64) },
    support: { platforms: [{ os: "macos" }, { os: "linux" }], hosted: "ok" },
    capabilities: ["install"],
    plugins: { [PLUGIN_SELF]: { ...(o.from ? { from: o.from } : {}), ...(o.versions && Object.keys(o.versions).length ? { versions: o.versions } : {}), ...(Object.keys(names).length ? { names } : {}) } },
    parts: [],
  } as unknown as Chart;
  const c = withPlugins(base, at => (at === pluginFolder(PLUGIN_SELF) ? { ok: true, plugin: p, left: [] } : undefined), { verified: o.verified });
  const servers = Object.entries(c.mcp ?? {});
  const ready = [
    ...(c.skills ?? []).flatMap(s => ("slug" in s ? [{ type: "skill", name: s.slug, agent: GUEST_AGENT }] : [])),
    ...servers.map(([server]) => ({ type: "mcp", server })),
  ];
  return { ...base, locality: servers.some(([, s]) => mcpWay(s) === "url") ? "cloud" : "local", proofs: { ready } } as unknown as Chart;
}
