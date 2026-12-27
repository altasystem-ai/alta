// Which flows of the machine the worker serves (worker.mjs), apart from the worker so that it is tested without a port.

import { createHash } from "node:crypto";
import { flowProblems } from "../../server/flows/local.mjs";

/** The flows to serve now, and a mark that changes when what is served must change. */
export function servable(entries, problemsOf = flowProblems) {
  const flows = [], skipped = [], marks = [];
  for (const e of entries) {
    let problems;
    try { problems = e.error ? [e.error] : problemsOf(e.dir); } catch (err) { problems = [String(err?.message ?? err)]; }
    if (problems.length) { skipped.push({ id: e.id, why: problems[0] }); marks.push(`${e.id}:-`); continue; }
    // A flow of a space other than default is served under its key, `<space>--<id>` (RFC 0020 §7): two spaces may
    // hold the same flow.
    flows.push(e.id !== e.flow.id ? { ...e.flow, key: e.id } : e.flow);
    // The functions of a flow depend on its id, its title, the events it starts on and the limits of its services,
    // and nothing else of the file: the run reads its own copy.
    const limits = (e.flow.services ?? []).map(sv => [sv.id, sv.title?.en ?? "", sv.limit?.atOnce ?? null]);
    marks.push(`${e.id}:${createHash("sha256").update(JSON.stringify([e.flow.id, e.flow.title?.en ?? "", e.flow.on ?? [], limits])).digest("hex").slice(0, 12)}`);
  }
  return { flows, skipped, mark: marks.sort().join(",") };
}

/**
 * What Inngest was told of (worker.mjs). `serve(ids)`: these flows are served from now on, in this version; `ids()`:
 * those Inngest knows, a flow that left is gone at once; `told(ticket)`: a sync asked at `ticket()` went through;
 * `pending()`: Inngest was not told of what is served as it is now, also when a flow changed (its events, its
 * limits) and kept its id.
 */
export function registry() {
  let served = [], known = [], version = 0, said = 0;
  return {
    serve(ids) { served = [...ids]; known = known.filter(id => served.includes(id)); version++; },
    ticket: () => ({ version, ids: served }),
    told(t) { known = t.ids.filter(id => served.includes(id)); said = t.version; },
    ids: () => known,
    pending: () => served.length > 0 && said !== version,
  };
}
