// A plugin installed alone is installed as a chart (docs/standards/alta-plugin-0.1.md §8): this one, written from what the plugin
// says of itself, with its files in `plugins/<name>/`. Everything a chart gets (the plan, the proofs, the removal)
// then holds for a plugin. Pure.

import { CHART_CATEGORIES, reservedPrefix, type ChartCategory } from "../charts/chart";
import { CHART_ID } from "../charts/catalog";
import { isVersion } from "../charts/semver";
import { CHART_SCHEMA, STORE_EXTENSION } from "../charts/short";
import { serverName, type PluginFrom } from "./expand";
import type { Plugin, Said } from "./plugin";

/** The name of the plugin in its chart: its files are in `plugins/plugin/`. */
export const PLUGIN_SELF = "plugin";
/** The id of the chart of a plugin: its name, or `plugin-<name>` when a chart could not have it. */
export const pluginChartId = (name: string): string => {
  const id = name.toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 34).replace(/-+$/, "");
  return CHART_ID.test(id) && !reservedPrefix(id) ? id : `plugin-${id}`;
};

/** What a library shows of a plugin, in `extensions["ai.altasystem"]`: its name and what it does in both languages, where it is listed. */
export interface PluginPage { title?: Said; description?: Said; categories?: ChartCategory[] }
const both = (v: unknown, max: number): v is Said => typeof v === "object" && v !== null && ["en", "fr"].every(l => { const s = (v as Record<string, unknown>)[l]; return typeof s === "string" && !!s.trim() && s.length <= max; });
const categories = (v: unknown): v is ChartCategory[] => Array.isArray(v) && v.length > 0 && v.length <= 3 && new Set(v).size === v.length && v.every(x => (CHART_CATEGORIES as readonly unknown[]).includes(x));
/** What the author wrote of it, and the fields that are not of this shape (`wrong`): a program leaves them out, a registry refuses them. */
export function pageOf(p: Pick<Plugin, "alta">): { page: PluginPage; wrong: string[] } {
  const { title, description, categories: cats } = p.alta ?? {}, wrong: string[] = [], page: PluginPage = {};
  if (both(title, 80)) page.title = { en: title.en, fr: title.fr }; else if (title !== undefined) wrong.push("title: { en, fr }, 80 characters at most");
  if (both(description, 400)) page.description = { en: description.en, fr: description.fr }; else if (description !== undefined) wrong.push("description: { en, fr }, 400 characters at most");
  if (categories(cats)) page.categories = [...cats]; else if (cats !== undefined) wrong.push(`categories: 1 to 3 of ${CHART_CATEGORIES.join(", ")}`);
  return { page, wrong };
}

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
export interface PluginChart { schema: string; name: string; version: string; displayName?: string | Said; description: string | Said; author: { name: string }; license?: string; plugins?: Record<string, object>; extensions?: Record<string, object> }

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
  const { page } = pageOf(p);
  const store = { ...(page.categories ? { categories: page.categories } : {}), ...(o.changes !== undefined ? { changes: o.changes } : {}) };
  return {
    schema: CHART_SCHEMA, name: id, version: isVersion(p.version) ? p.version! : "0.0.0",
    ...(page.title ? { displayName: page.title } : p.title && p.title !== id ? { displayName: p.title } : {}),
    description: page.description ?? (p.description || p.title || p.name).slice(0, 400),
    author: { name: p.author?.name || p.name }, ...(p.license ? { license: p.license } : {}),
    ...(Object.keys(self).length ? { plugins: { [PLUGIN_SELF]: self } } : {}),
    ...(Object.keys(store).length ? { extensions: { [STORE_EXTENSION]: store } } : {}),
  };
}
