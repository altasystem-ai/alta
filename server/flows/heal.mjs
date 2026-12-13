// A run on Inngest that its engine lost is taken up again by itself (alta-flow §8.2). Inngest gives up on a function
// after its retries: a worker away for a few minutes (a restart that came late, a flow not served while it was being
// approved) leaves a run that waits on disk with no function behind it, and an answer then moves nothing. The worker
// looks, now and then, at each such run: when Inngest says its function failed or was cancelled while the run itself
// still goes on, or never started one for it, the run is started again for the same run. Its function reads the run as
// it is: what was done stays done, what waits for a person still waits.

import { statSync } from "node:fs";
import { inngestRunsOf, sendEvent } from "./inngest.mjs";
import { engineRefPath, listRuns, loadEngineRef, saveEngineRef } from "./store.mjs";

const ENDED = ["done", "failed", "cancelled"];
const ALIVE = status => !["Completed", "Failed", "Cancelled"].includes(status);

/**
 * Takes up again the runs of `served` flows that Inngest lost. `graceMs`: how long a start may take before a run with
 * no Inngest run at all counts as lost. Returns what it did, one line per run.
 */
export async function healRuns({ served, graceMs = 3 * 60_000, now = Date.now(), runsOf = inngestRunsOf, send = sendEvent } = {}) {
  const said = [];
  for (const run of listRuns()) {
    if (run.engine !== "inngest" || ENDED.includes(run.state) || !served.includes(run.flow.id)) continue;
    const ref = loadEngineRef(run.id);
    // when the run was last sent to Inngest: its engine.json, else its start
    let since = Date.parse(run.startedAt) || 0;
    try { since = statSync(engineRefPath(run.id)).mtimeMs; } catch {}
    const runs = ref?.event ? await runsOf(ref.event) : [];
    if (runs === null) continue;                       // Inngest does not answer: nothing can be said
    if (runs.some(r => ALIVE(r.status))) continue;     // its function goes on
    const last = runs[0];
    if (!last && now - since < graceMs) continue;      // just sent: Inngest has not started it yet
    let ids;
    try { ids = await send("alta/flow.start", { run: run.id, flow: run.flow.id }); } catch { continue; }
    if (ids?.[0]) saveEngineRef(run.id, { engine: "inngest", event: ids[0] });
    said.push(`${run.id}: taken up again (${last ? `its Inngest run ${last.status.toLowerCase()}` : "Inngest never started it"})`);
  }
  return said;
}
