// Executor openclaw.read: shows the player a short summary read from OpenClaw, in one click (card "none": it changes
// nothing). `what` is a closed list, each a constant argv seen in `--help` of OpenClaw 2026.12.2:
//
//   update   openclaw update status --json                     → { channel, available, latest }
//   memory   openclaw memory search --agent main --json --max-results 3 <fixed query>
//            → three notes of the agent's memory { path (file name only), snippet (240 characters at most) }
//
// `--agent main` is required where several agents are configured (the owner's Mac: without it the search fails with
// "memory search has no explicit owner"). The summary goes to the player's own page and is kept nowhere.
//
// This file also holds the one way the OpenClaw executors run a command (`oc`): execFile with a constant argv, never a
// shell, the program found by lib/bins.mjs (the fake one under WORLD_SANDBOX=1), a timeout, an AbortSignal, and an
// optional standard input. A secret only ever reaches a program through that standard input (`stdin`), and the output
// of such a command is never kept (`quiet`), so a program that prints what it read cannot leak it.

import { execFile } from "node:child_process";
import { basename } from "node:path";
import { childEnv, openclaw } from "../lib/bins.mjs";

/** The words of a command as the player reads them. */
export const shown = args => ["openclaw", ...args].join(" ");

/**
 * Runs `openclaw <args>`. `stdin`: a Buffer or string written then closed (none: closed at once, so nothing waits on a
 * prompt). `quiet`: the output is dropped. Resolves { ok, code, out, err, aborted }; never throws.
 */
export function oc(args, { stdin, signal, timeout = 60000, quiet = false } = {}) {
  return new Promise(resolve => {
    let child;
    try {
      child = execFile(openclaw(), args, { env: childEnv({ NO_COLOR: "1" }), timeout, maxBuffer: 8 * 1024 * 1024, signal, encoding: "utf8" },
        (e, stdout, stderr) => resolve({
          ok: !e, code: e ? (typeof e.code === "number" ? e.code : 1) : 0, aborted: e?.name === "AbortError",
          out: quiet ? "" : String(stdout ?? ""), err: quiet ? "" : String(stderr ?? "").slice(0, 2000),
        }));
    } catch (e) { resolve({ ok: false, code: 1, out: "", err: quiet ? "" : String(e?.message ?? e), aborted: false }); return; }
    child.stdin?.on("error", () => {});
    child.stdin?.end(stdin ?? undefined);
  });
}

/** `openclaw <args>` whose output is JSON: the parsed value, or null. */
export async function ocJson(args, opts) {
  const r = await oc(args, opts);
  try { return { ...r, json: JSON.parse(r.out) }; } catch { return { ...r, json: null }; }
}

/** The first line of an error, for the run's result (never used on a command that was given a secret). */
export const why = (r, fallback) => (r.aborted ? "cancelled" : (r.err.trim().split("\n").find(Boolean) ?? "").slice(0, 200) || fallback);

/** A card's words in both languages. */
export const say = (en, fr) => ({ en, fr });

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
  id: "openclaw.read",
  validate(a) {
    const extra = Object.keys(a ?? {}).filter(k => k !== "what");
    return [...(Object.hasOwn(READS, a?.what) ? [] : ["what must be one of update, memory"]), ...extra.map(k => `unknown argument ${k}`)];
  },
  plan(a) {
    const r = READS[a.what];
    return { summary: r.title.en, title: r.title, command: shown(r.args), writes: [], reversible: true };
  },
  async run(a, { signal, log } = {}) {
    const r = await ocJson(READS[a.what].args, { signal, timeout: 45000 });
    const summary = r.ok ? summaries[a.what](r.json) : null;
    log?.(summary ? "read" : "not read", { what: a.what });
    return summary ? { ok: true, what: a.what, ...summary } : { ok: false, error: `openclaw ${a.what === "update" ? "update status" : "memory search"} did not answer` };
  },
};
