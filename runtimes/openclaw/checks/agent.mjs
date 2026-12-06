// agent { id }: an agent of an installed chart is in OpenClaw's list (`openclaw agents list --json`). Read only. The
// result names the agent, never its files or its model.

import { run } from "../../../server/checks/run.mjs";

const AGENT = /^[a-z][a-z0-9-]{0,31}$/;

export default async function agent(k, env, via = "") {
  const id = String(k.id ?? "");
  if (!AGENT.test(id)) return { status: "unverifiable", detail: "agent: not an agent id" };
  if (!env.openclaw) return { status: "unverifiable", detail: `OpenClaw is not here${via}` };
  const r = await run(env.openclaw, ["agents", "list", "--json"], 20000);
  let list = null;
  try { const j = JSON.parse(r.out); list = Array.isArray(j) ? j : Array.isArray(j?.agents) ? j.agents : null; } catch {}
  if (!r.ok || !list) return { status: "unverifiable", detail: `openclaw agents list did not answer${via}` };
  return list.some(a => a?.id === id) ? { status: "pass", detail: `agent ${id} is in OpenClaw${via}` } : { status: "fail", detail: `no agent ${id} in OpenClaw${via}` };
}
