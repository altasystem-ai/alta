// The chart of a folder of this machine, with what its plugins bring (docs/standards/alta-chart-0.1.md §10b): every
// reader of a chart goes through here, so that none has to know what a plugin is. Read only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { core } from "./core.mjs";
import { readPluginFolder } from "./plugin-files.mjs";

const { withPlugins } = await core("plugins/expand.ts");

/** The chart.json of `folder`, its plugins turned into skills, servers and values, or null when it cannot be read. */
export function readChart(folder) {
  let c;
  try { c = JSON.parse(readFileSync(join(folder, "chart.json"), "utf8")); } catch { return null; }
  return withPlugins(c, at => readPluginFolder(join(folder, at)));
}
