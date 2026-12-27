// tools/read-chart.mjs: what a folder listed here holds, for the checks: a chart (chart.json), or an Agent Plugin alone
// (plugin.json and no chart.json). For a plugin, this reads what the index build writes in its chart (alta.index/0.1,
// "A charts repository"): its id from its name, its publisher from its author. Reads only; nothing of the folder is run.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const RESERVED = ["alta-", "core-", "openclaw-", "claude-", "official-"];
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/;
const readJson = (p) => { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return undefined; } };

/** Does this folder hold an Agent Plugin and no chart? */
export const isPlugin = (dir) => !existsSync(join(dir, "chart.json")) && existsSync(join(dir, "plugin.json"));

/** The id of the chart of a plugin: its name, or `plugin-<name>` when a chart could not have it. */
export function pluginId(name) {
  const id = String(name ?? "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 34).replace(/-+$/, "");
  return /^[a-z][a-z0-9-]{1,40}$/.test(id) && !RESERVED.some((p) => id.startsWith(p)) ? id : `plugin-${id}`;
}

/** The chart of a folder: { name, version, author, extensions?, plugin? }; undefined when neither file reads. */
export function readChart(dir) {
  if (!isPlugin(dir)) return readJson(join(dir, "chart.json"));
  const p = readJson(join(dir, "plugin.json"));
  if (!p || typeof p !== "object" || typeof p.name !== "string") return undefined;
  return { plugin: true, name: pluginId(p.name), version: SEMVER.test(p.version ?? "") ? p.version : "0.0.0", author: { name: p.author?.name || p.name } };
}
