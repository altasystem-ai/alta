// A chart's removal begins when the owner agrees to it (docs/standards/runs-routes-checks.md, `POST /api/charts/remove`):
// with the first step of its remove quest (server/routes/runs.mjs), or with the request itself (the CLI's `--yes`, a
// removal with no step). Its waiting threads stop and its standing agreements end there, never before.
import { endInstance } from "../decisions/agreements.mjs";
import { isProjectScope } from "../spaces/paths.mjs";
import { threads } from "../threads/index.mjs";
import { markRemoving } from "../lib/releases.mjs";
import { refreshSoon, refreshSystem } from "../system/refresh.mjs";

/**
 * @param {string} id
 * @param {string} [space]
 */
export async function startRemoval(id, space) {
  const r = markRemoving(id, space);
  if (!isProjectScope(r.space)) { await threads.stopInstance(r.space ?? "default", id); endInstance(r.space, id); }
  // The machine's document leaves it out at once: the pages no longer show it, long before its last step.
  refreshSystem(undefined, { cached: true });
  refreshSoon();
  return r;
}
