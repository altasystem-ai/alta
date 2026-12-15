// Executor runtime.read (OpenClaw): shows the player a short summary read from OpenClaw, in one click (card "none": it changes
// nothing). `what` is a closed list, each a constant argv seen in `--help` of OpenClaw 2026.12.2:
//
//   update   openclaw update status --json                     → { channel, available, latest }
//   memory   openclaw memory search --agent main --json --max-results 3 <fixed query>
//            → three notes of the agent's memory { path (file name only), snippet (240 characters at most) }
//
// `--agent main` is required where several agents are configured (the owner's Mac: without it the search fails with
// "memory search has no explicit owner"). The summary goes to the player's own page and is kept nowhere.
//

import { basename } from "node:path";
import { ocJson, say, shown } from "../lib/oc.mjs";

export const MEMORY_QUERY = "what matters to me";
export const READS = {
  update: { args: ["update", "status", "--json"], title: say("See OpenClaw's update status", "Voir l'état des mises à jour d'OpenClaw") },
  memory: { args: ["memory", "search", "--agent", "main", "--json", "--max-results", "3", MEMORY_QUERY], title: say("Show three memories", "Montrer trois souvenirs") },
};

const summaries = {
  update(j) {
    if (!j || typeof j !== "object" || !j.channel) return null;
    const a = j.availability ?? {};
    return { channel: String(j.channel.value ?? ""), available: !!a.available, latest: a.available && a.latestVersion ? String(a.latestVersion) : null };
  },
  memory(j) {
    if (!j || !Array.isArray(j.results)) return null;
    return {
      notes: j.results.slice(0, 3).map(r => ({ file: basename(String(r.path ?? "")).slice(0, 80), snippet: String(r.snippet ?? r.text ?? "").replace(/\s+/g, " ").trim().slice(0, 240) })),
      ...(j.stale ? { stale: true } : {}),
    };
  },
};

export default {
  id: "runtime.read",
  validate(a) {
    const extra = Object.keys(a ?? {}).filter(k => k !== "what");
    return [...(Object.hasOwn(READS, a?.what) ? [] : ["what must be one of update, memory"]), ...extra.map(k => `unknown argument ${k}`)];
  },
  plan(a) {
    const r = READS[a.what];
    return { summary: r.title.en, title: r.title, command: shown(r.args), writes: [], reversible: true };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    const r = await ocJson(READS[a.what].args, { signal, timeout: 45000 });
    const summary = r.ok ? summaries[a.what](r.json) : null;
    log?.(summary ? "read" : "not read", { what: a.what });
    return summary ? { ok: true, what: a.what, ...summary } : { ok: false, error: `openclaw ${a.what === "update" ? "update status" : "memory search"} did not answer` };
  },
};
