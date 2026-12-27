import { join } from "node:path";
import { readChart } from "../../packages/sdk/src/node";

/**
 * A chart of the repository with what its plugins bring (alta-chart-extensions-0.2 §10b), as plain data a test may change: its
 * servers in `mcp`, its skills in `skills`, and nothing that names a plugin.
 */
export function chartWithoutPlugins(folder: string): any {
  const c = JSON.parse(JSON.stringify(readChart(join(import.meta.dirname, "../..", folder))));
  delete c.plugins;
  for (const x of [...(c.agents ?? []), ...(c.skills ?? []), ...Object.values(c.mcp ?? {})] as any[]) { delete x.plugins; delete x.plugin; }
  if (!c.skills?.length) delete c.skills;
  return c;
}
