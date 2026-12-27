// A run started by an event (docs/standards/alta-flow-0.1.md §3.1): what the engine that listens (the Inngest worker)
// calls when an event a flow names in `on` happens. The rules are core/flows/run.ts `fromEvent`; this prepares the
// run's folder as a start by a person does. Never starts a flow that is not valid and approved as it is now.

import { core } from "../lib/core.mjs";
import { flowProblems } from "./local.mjs";
import { libraryDir, dropUnstarted, loadRun, prepareRun, readFlowFolder, saveRun } from "./store.mjs";
import { flowWaitLines } from "../knowledge/requires.mjs";
import { flowSpace } from "../lib/charts.mjs";

const R = await core("flows/run.ts");
/** What a run started at a time names as its cause: no event of the catalog, no fact. */
export const SCHEDULE = "schedule";

/**
 * Starts the run `runId` of the flow in `folder` (default: the flow `flowId` of this machine) for its trigger number
 * `index` and the event `{ id, name, data }`, or the `events` of a batch. Returns `{ started: true, run }`, or `{ started: false, why }`.
 * Called twice for the same run id (the engine tried again), it starts one run.
 */
export function startFromEvent({ flowId, folder = libraryDir(flowId), index, event, events = [event], runId, engine = "inngest", now = new Date().toISOString() }) {
  if (loadRun(runId)) return { started: true, run: runId };
  if (!folder) return { started: false, why: `the flow ${flowId} is no longer on this machine` };
  const problems = flowProblems(folder);
  if (problems.length) return { started: false, why: problems[0] };
  const { flow } = readFlowFolder(folder);
  const t = flow.on?.[index];
  const first = events[0];
  if (!t || !first || events.some(e => e.name !== (t.schedule !== undefined ? SCHEDULE : t.event))) return { started: false, why: "the flow no longer starts on this event" };
  // A flow whose `requires` does not hold starts nothing, and says why (alta-knowledge-0.1 §7).
  const space = flowSpace(flow, folder);   // the space of the instance that added the flow (RFC 0020 §7)
  // A flow of a space hears only the events of its space (the envelope's `space`, given to Inngest as `data.space`); a
  // flow of the machine scope hears every event (RFC 0020 §7, open question 5); an event of no space is default's.
  if (space && t.schedule === undefined && events.some(e => (e.space ?? e.data?.space ?? "default") !== space)) return { started: false, why: `the event is not of the space ${space}` };
  const waits = flowWaitLines(flow, { space });
  if (waits.length) return { started: false, why: waits.map(l => l.en).join(" ") };
  const from = R.fromEvents(flow, t, events.map(e => e.data ?? {}));
  if (from.skip) return { started: false, why: from.skip };
  dropUnstarted(runId);   // a first try stopped while it prepared the folder: it is prepared again
  const given = prepareRun(runId, folder, flow, from.inputs);
  saveRun({ ...R.startRun(flow, runId, given, now, { cause: { event: first.name, id: String(first.id ?? ""), depth: from.depth, ...(from.events > 1 ? { events: from.events } : {}) }, ...(space ? { space } : {}) }), engine });
  return { started: true, run: runId };
}
