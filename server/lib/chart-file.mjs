// The chart of a folder of this machine, with what its plugins bring (docs/standards/alta-chart-0.1.md §10b): every
// reader of a chart goes through here, so that none has to know what a plugin is. Read only.
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { join, sep } from "node:path";
import { core } from "./core.mjs";
import { readPluginFolder } from "./plugin-files.mjs";

const { withPlugins } = await core("plugins/expand.ts");
const S = await core("charts/short.ts");

/** What core/charts/short.ts reads of a chart folder. A link that leaves the folder is not there. */
function shortFolder(folder) {
  const at = p => { try { const f = realpathSync(join(folder, p)); return f.startsWith(realpathSync(folder) + sep) ? f : null; } catch { return null; } };
  const plugins = existsSync(join(folder, "plugins")) ? readdirSync(join(folder, "plugins")).filter(n => existsSync(join(folder, "plugins", n, "plugin.json"))).sort() : [];
  return { text: p => { const f = at(p); try { return f ? readFileSync(f, "utf8") : undefined; } catch { return undefined; } }, has: p => at(p) !== null, plugins };
}

/** The chart.json of `folder`, its plugins turned into skills, servers and values, or null when it cannot be read. */
export function readChart(folder) {
  let c;
  try { c = JSON.parse(readFileSync(join(folder, "chart.json"), "utf8")); } catch { return null; }
  if (c?.schema === S.SHORT_SCHEMA) c = S.fromShort(c, shortFolder(folder));
  return withPlugins(c, at => readPluginFolder(join(folder, at)));
}
