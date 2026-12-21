// instructions {}: the engine's rules are in the main agent's instructions file. One managed block per engine template
// (templates/main-workspace: memory, system base, task board) in the main workspace AGENTS.md, each as the template
// says (a placeholder such as the owner's name matches any text). Read by the engine's own command, read only
// (server/lib/instructions.mjs, `alta-instructions check`): the same plan as the install's step M1 and the repair
// `instructions.restore`.
//
// `pass` every block is there and current; `fail` a block is missing, differs from its template, sits in an older
// hand-written section (unmarked) or has broken markers, or the file is absent (the detail names each module and its
// state, never a path); `unverifiable` the install has not applied its agents part yet (the step M1 writes the blocks
// then: nothing is owed before), or the engine's command is not there or did not answer.

import part from "./part.mjs";
import { patience } from "./run.mjs";
import { instructions, notOk } from "../lib/instructions.mjs";

export default async function check(_k, env, via = "") {
  if ((await part({ id: "agents" }, env)).status !== "pass") return { status: "unverifiable", detail: `the agents part of the install is not applied yet: the agent's instructions come with it${via}` };
  const j = await instructions("check", { patience: patience() });
  if (j.status === "error") return { status: "unverifiable", detail: `the agent's instructions cannot be read: ${j.error}${via}` };
  const bad = notOk(j);
  if (j.status === "ok") return { status: "pass", detail: `the engine's rules are in the main agent's instructions (${j.blocks.length} blocks)${via}` };
  return { status: "fail", detail: `the main agent's instructions ${j.state === "absent" ? "file is absent" : "lack the engine's rules"}: ${bad.join(", ")}${via}` };
}
