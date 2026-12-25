// automations { state }: the engine's own automations against its templates (RFC 0078), read by the engine's command
// (server/lib/automations-follow.mjs), read only.
//
//   current   each automation nobody changed has the text of the engine's template. One changed by hand, or that says
//             nothing of what the engine wrote, is its owner's: it never fails the check. One held back until its agent
//             is allowed a command is the other state's. And none is still paused for a slow AI of this machine once
//             the AI is another one.
//   allowed   each of the engine's agents may run the commands its chart names
//
// A failure is `outdated`: what is there works, an update is due. `unverifiable`: the agents part is not applied yet, or
// the engine or the runtime did not answer.

import part from "./part.mjs";
import { patience } from "./run.mjs";
import { read } from "../lib/automations-follow.mjs";

const word = s => String(s ?? "").replace(/[^a-z0-9:-]/g, "").slice(0, 80);

export default async function automations(k, env, via = "") {
  if ((await part({ id: "agents" }, env)).status !== "pass") return { status: "unverifiable", detail: `the agents part of the install is not applied yet: the automations come with it${via}` };
  const j = await read(k.state === "allowed" ? "allowed" : "check", patience());
  if (j.status === "error") return { status: "unverifiable", detail: `the automations cannot be read: ${j.error}${via}` };
  if (k.state === "allowed") {
    const waits = Array.isArray(j.waits) ? j.waits : [];
    if (!waits.length) return { status: "pass", detail: `the agents may run the commands of this version${via}` };
    return { status: "fail", reason: "outdated", detail: `commands to allow: ${waits.map(w => `${word(w?.agent)} ${Number(w?.commands) || 0}`).join(", ")}${via}` };
  }
  const due = Array.isArray(j.due) ? j.due : [];
  const resume = Array.isArray(j.resume) ? j.resume : [];
  if (!due.length && resume.length) return { status: "fail", reason: "outdated", detail: `still paused for an AI this machine no longer uses: ${resume.map(word).join(", ")}${via}` };
  if (!due.length) return { status: "pass", detail: `the automations have the text of this version${via}` };
  return { status: "fail", reason: "outdated", detail: `an older text: ${due.map(word).join(", ")}${via}` };
}
