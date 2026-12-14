// The events of a run (alta-event-0.1 §3): said when the run is saved, whatever the engine. Never throws.

import { core } from "../lib/core.mjs";
import { emitAll } from "./emit.mjs";

const RE = await core("events/run-events.ts");

/** Says what changed between the run as it was kept (`before`, null when new) and as it is saved now. */
export function tellRun(before, after, flowOf) {
  try {
    if (process.env.ALTA_EVENTS === "0") return;
    if (before && before.state === after.state && JSON.stringify(before.steps) === JSON.stringify(after.steps)) return;
    // A run's events carry the run's space (RFC 0020 §7); a run of the machine scope has none.
    emitAll(RE.runEvents(flowOf(), before, after), "flows", { space: after?.space });
  } catch { /* a run never waits on its events */ }
}
