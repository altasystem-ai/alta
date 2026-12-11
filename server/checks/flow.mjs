// flow { id }: a flow is among the flows of this machine (alta-flow-0.1 §7), valid, and approved as its files are
// now. Read only: the flow's folder and the approvals file; the result never carries a file's content.
import { flowProblems } from "../flows/local.mjs";
import { libraryDir } from "../flows/store.mjs";

const ID = /^[a-z][a-z0-9-]{1,40}$/;

export default async function flow(k, env, via = "") {
  const id = String(k.id ?? "");
  if (!ID.test(id)) return { status: "unverifiable", detail: "flow: not a flow id" };
  const dir = libraryDir(id);
  if (!dir) return { status: "fail", detail: `the flow ${id} is not on this machine${via}` };
  let problems;
  try { problems = flowProblems(dir); } catch (e) { return { status: "unverifiable", detail: `the flow ${id} cannot be read${via}` }; }
  return problems.length ? { status: "fail", detail: `the flow ${id}: ${String(problems[0]).slice(0, 200)}${via}` } : { status: "pass", detail: `the flow ${id} is on this machine, approved${via}` };
}
