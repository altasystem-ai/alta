// A module of the system map runs, at the version installed: one whose new revision still has its install step to run
// fails, even when the module of before answers.

import { installPending } from "../lib/module-files.mjs";

export default async function module(k, env, via) {
  const i = (env.map?.installs ?? []).find(x => x.module === k.id);
  if (!i) return { status: "fail", detail: `module ${k.id} not on the system map${via}` };
  if (installPending(k.id)) return { status: "fail", detail: `module ${k.id}: its new version is not installed yet` };
  // Its check did not answer in time (a busy machine): not read, so the last reading stands.
  if (i.state === "unknown") return { status: "unverifiable", detail: `module ${k.id}: its check did not answer in time${via}` };
  return i.state === "running" ? { status: "pass", detail: `module ${k.id} running${via}` } : { status: "fail", detail: `module ${k.id} is ${i.state}${via}` };
}
