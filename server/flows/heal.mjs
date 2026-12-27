// A run on Inngest that its engine lost is taken up again by itself (alta-flow §8.2). Inngest gives up on a function
// after its retries: a worker away for a few minutes (a restart that came late, a flow not served while it was being
// approved) leaves a run that waits on disk with no function behind it, and an answer then moves nothing. The worker
// looks, now and then, at each such run: when Inngest says its function failed or was cancelled while the run itself
// still goes on (or was only stopped by the engine), or never started one for it, the run is started again for the
// same run. Its function reads the run as it is: what was done stays done, what waits for a person still waits.
// A run whose function goes on is never started twice; an answer left while Inngest did not answer is told again.

import { statSync } from "node:fs";
import { core } from "../lib/core.mjs";
import { R } from "./execute.mjs";
import { inngestRunsOf, sendEvent } from "./inngest.mjs";
import { engineRefPath, flowKey, listRuns, loadEngineRef, runFlow, saveEngineRef, saveRun, waitingAnswers } from "./store.mjs";

const { saidEn } = await core("flows/said.ts");

/** How many times a run the engine stopped is taken up again by itself. */
export const STOPS = 3;
const ENDED = ["done", "failed", "cancelled"];
const ALIVE = status => !["Completed", "Failed", "Cancelled"].includes(status);
/** Failed only because the engine stopped (`R.stop`), with no step of its own failed: nothing of the work went wrong. */
export const engineStopped = run => run.state === "failed" && !!run.error && /^the engine stopped: /.test(saidEn(run.error))
  && !Object.values(run.steps ?? {}).some(x => x.state === "failed");

/**
 * Takes up again the runs of the `served` flows (their keys) that Inngest lost. `graceMs`: how long a start may take before a run with
 * no Inngest run at all counts as lost, and how long an answer may wait before it is told again. Returns what it did,
 * one line per run.
 * @param {{ served?: string[], graceMs?: number, now?: number, runsOf?: typeof inngestRunsOf, send?: typeof sendEvent }} [opts]
 */
export async function healRuns({ served, graceMs = 3 * 60_000, now = Date.now(), runsOf = inngestRunsOf, send = sendEvent } = {}) {
  const said = [];
  for (const run of listRuns()) {
    if (run.engine !== "inngest" || !served.includes(flowKey(run.flow.id, run.space))) continue;
    const stoppedOnly = engineStopped(run);
    if (ENDED.includes(run.state) && !stoppedOnly) continue;
    const ref = loadEngineRef(run.id);
    // when the run was last sent to Inngest: its engine.json, else its start
    let since = Date.parse(run.startedAt) || 0;
    try { since = statSync(engineRefPath(run.id)).mtimeMs; } catch { /* no engine.json: since its start */ }
    const runs = ref?.event ? await runsOf(ref.event) : [];
    if (runs === null) continue;                       // Inngest does not answer: nothing can be said
    if (runs.some(r => ALIVE(r.status))) {             // its function goes on: an answer it never heard of is told again
      if (stoppedOnly) continue;
      const late = waitingAnswers(run.id).filter(a => now - a.at >= graceMs);
      for (const a of late) { try { await send("alta/flow.answer", { run: run.id, key: a.key }); } catch { /* Inngest down: told again next time */ } }
      if (late.length) said.push(`${run.id}: ${late.map(a => a.key).join(", ")} told again to its function`);
      continue;
    }
    const last = runs[0];
    if (!last && !stoppedOnly && now - since < graceMs) continue;   // just sent: Inngest has not started it yet
    if (stoppedOnly) {
      if ((ref?.stops ?? 0) >= STOPS) continue;          // stopped again and again: a person looks (alta-flow retry)
      try { saveRun(R.retryRun(runFlow(run.id).flow, run)); } catch { continue; }
    }
    let ids;
    try { ids = await send("alta/flow.start", { run: run.id, flow: flowKey(run.flow.id, run.space) }); } catch { continue; }
    if (ids?.[0]) saveEngineRef(run.id, { engine: "inngest", event: ids[0], ...(stoppedOnly ? { stops: (ref?.stops ?? 0) + 1 } : ref?.stops ? { stops: ref.stops } : {}) });
    said.push(`${run.id}: taken up again (${last ? `its Inngest run ${last.status.toLowerCase()}` : "Inngest never started it"})`);
  }
  return said;
}
