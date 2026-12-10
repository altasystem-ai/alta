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
    flows.push(e.flow);
    // The function of a flow depends on its id, its title and nothing else of the file: the run reads its own copy.
    marks.push(`${e.id}:${createHash("sha256").update(JSON.stringify([e.flow.id, e.flow.title?.en ?? ""])).digest("hex").slice(0, 12)}`);
  }
  return { flows, skipped, mark: marks.sort().join(",") };
}
