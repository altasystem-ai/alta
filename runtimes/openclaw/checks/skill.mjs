// A skill is installed (`openclaw skills list --agent <agent> --json`, read only, cached one minute per agent). With
// `agent` (a skill given to an agent of a chart, RFC 0027: its runtime name), that agent's skills, its own folder's
// included; else the main agent's. An agent is always named: with several agents (the team), OpenClaw refuses the
// list without an owner.

import { run } from "../../../server/checks/run.mjs";

const AGENT = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

export default async function skill(k, env) {
  const agent = k.agent === undefined ? undefined : String(k.agent);
  if (agent !== undefined && !AGENT.test(agent)) return { status: "fail", detail: "agent: an agent's name in the runtime" };
  const names = await env.skills(agent);
  if (!names) return { status: "unverifiable", detail: "openclaw skills list did not answer" };
  const of = agent ? ` for the agent ${agent}` : "";
  return names.has(String(k.name)) ? { status: "pass", detail: `skill ${k.name} installed${of}` } : { status: "fail", detail: `skill ${k.name} not installed${of}` };
}

/** `openclaw`: the program, or a function that finds it (lib/bins.mjs). The lister takes the agent (default main). */
export function skillLister(openclaw) {
  const cache = new Map();
  return async (agent = "main") => {
    const id = AGENT.test(String(agent)) ? String(agent) : "main";
    const hit = cache.get(id);
    if (hit && Date.now() - hit.at < 60000) return hit.names;
    const r = await run(typeof openclaw === "function" ? openclaw() : openclaw, ["skills", "list", "--agent", id, "--json"], 15000);
    if (!r.ok) return null;
    try {
      const j = JSON.parse(r.out);
      const arr = Array.isArray(j) ? j : j.skills ?? [];
      const names = new Set(arr.map(s => s.name ?? s.id).filter(Boolean));
      cache.set(id, { names, at: Date.now() });
      return names;
    } catch { return null; }
  };
}
