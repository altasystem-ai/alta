// Where a test reads the release record of an installed chart (RFC 0020 §2): the machine scope's folder when it holds
// one, else the folder of the chart's space (`default` when none is named).
import { existsSync } from "node:fs";
import { join } from "node:path";

/** The folder of a chart's release records: `~/.local/state/alta/charts/<id>` or `…/spaces/<space>/charts/<id>`. */
export function chartState(home: string, id: string, space = "default"): string {
  const machine = join(home, ".local/state/alta/charts", id);
  return existsSync(join(machine, "release.json")) ? machine : join(home, ".local/state/alta/spaces", space, "charts", id);
}
/** The release.json of a chart. */
export const releaseFile = (home: string, id: string, space = "default") => join(chartState(home, id, space), "release.json");
