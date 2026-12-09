// A skill is installed (`openclaw skills list --agent main --json`, read only, cached one minute). The main agent is
// named: with several agents (the team), OpenClaw refuses the list without an owner.

import { run } from "../../../server/checks/run.mjs";

export default async function skill(k, env) {
  const names = await env.skills();
  if (!names) return { status: "unverifiable", detail: "openclaw skills list did not answer" };
  return names.has(String(k.name)) ? { status: "pass", detail: `skill ${k.name} installed` } : { status: "fail", detail: `skill ${k.name} not installed` };
}

/** `openclaw`: the program, or a function that finds it (lib/bins.mjs). */
export function skillLister(openclaw) {
  let cache = null, at = 0;
  return async () => {
    if (cache && Date.now() - at < 60000) return cache;
    const r = await run(typeof openclaw === "function" ? openclaw() : openclaw, ["skills", "list", "--agent", "main", "--json"], 15000);
    if (!r.ok) return null;
    try {
      const j = JSON.parse(r.out);
      const arr = Array.isArray(j) ? j : j.skills ?? [];
      cache = new Set(arr.map(s => s.name ?? s.id).filter(Boolean));
      at = Date.now();
      return cache;
    } catch { return null; }
  };
}
