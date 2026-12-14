// flow { id }: (`id`: its key, `<space>--<id>` for a flow of a space other than default) a flow is among the flows of this machine (alta-flow-0.1 §7), valid, and approved as its files are
// now. A flow an installed chart ships (alta-chart §9 `flows`) holds only while the machine's copy is the one the
// release's chart ships: the same files, by sha256 (an upgrade that changes the flow makes its `flow.add` part run
// again). Read only: the flow's folders and the approvals file; the result never carries a file's content.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { flowProblems } from "../flows/local.mjs";
import { keyOf, libraryDir, listFiles } from "../flows/store.mjs";
import { shippingChart } from "../lib/charts.mjs";

// A flow's key: its id, or `<space>--<id>` for the flow of an instance of a space other than default (RFC 0020 §7).
const ID = /^([a-z][a-z0-9-]{1,31}--)?[a-z][a-z0-9-]{1,40}$/;

/** Every file of a flow folder (as `addFlow` copies it: no dot file, no link) and its sha256, as one digest. */
export function flowFolderDigest(dir) {
  const h = createHash("sha256");
  for (const f of listFiles(dir)) h.update(`${f}\0`).update(createHash("sha256").update(readFileSync(join(dir, f))).digest("hex")).update("\n");
  return h.digest("hex");
}

export default async function flow(k, env, via = "") {
  const id = String(k.id ?? "");
  if (!ID.test(id)) return { status: "unverifiable", detail: "flow: not a flow id" };
  const dir = libraryDir(id);
  if (!dir) return { status: "fail", detail: `the flow ${id} is not on this machine${via}` };
  let problems;
  try { problems = flowProblems(dir); } catch (e) { return { status: "unverifiable", detail: `the flow ${id} cannot be read${via}` }; }
  if (problems.length) return { status: "fail", detail: `the flow ${id}: ${String(problems[0]).slice(0, 200)}${via}` };
  const { space, id: own } = keyOf(id);
  const shipped = shippingChart(own, space);
  if (shipped) {
    let same;
    try { same = flowFolderDigest(shipped.dir) === flowFolderDigest(dir); } catch { return { status: "unverifiable", detail: `the flow ${id} cannot be read${via}` }; }
    if (!same) return { status: "fail", detail: `the flow ${id} on this machine is not the one the chart ${shipped.chart} ships now${via}` };
  }
  return { status: "pass", detail: `the flow ${id} is on this machine, approved${via}` };
}
