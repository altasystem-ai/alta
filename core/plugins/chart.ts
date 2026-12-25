// A plugin installed alone is installed as a chart (docs/standards/alta-plugin-0.1.md §8): this one, written from what the plugin
// says of itself, with its files in `plugins/<name>/`. Everything a chart gets (the plan, the proofs, the removal)
// then holds for a plugin. Pure.

import { reservedPrefix } from "../charts/chart";
import { CHART_ID } from "../charts/catalog";
import { isVersion } from "../charts/semver";
import { CHART_SCHEMA, STORE_EXTENSION } from "../charts/short";
import { serverName, type PluginFrom } from "./expand";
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
  /** What is new in this version, for the library. */
  changes?: unknown;
}

/** What its author would have written. */
export interface PluginChart { schema: string; name: string; version: string; displayName?: string; description: string; author: { name: string }; license?: string; plugins?: Record<string, object>; extensions?: Record<string, object> }

/** The chart.json of a plugin installed alone. Its files go in `plugins/plugin/`. */
export function chartOfPlugin(p: Plugin, o: ChartOfPluginOptions = {}): PluginChart {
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
  const self = { ...(o.from ? { from: o.from } : {}), ...(o.versions && Object.keys(o.versions).length ? { versions: o.versions } : {}), ...(Object.keys(names).length ? { names } : {}) };
  return {
    schema: CHART_SCHEMA, name: id, version: isVersion(p.version) ? p.version! : "0.0.0",
    ...(p.title && p.title !== id ? { displayName: p.title } : {}), description: (p.description || p.title || p.name).slice(0, 400),
    author: { name: p.author?.name || p.name }, ...(p.license ? { license: p.license } : {}),
    ...(Object.keys(self).length ? { plugins: { [PLUGIN_SELF]: self } } : {}),
    ...(o.changes !== undefined ? { extensions: { [STORE_EXTENSION]: { changes: o.changes } } } : {}),
  };
}
