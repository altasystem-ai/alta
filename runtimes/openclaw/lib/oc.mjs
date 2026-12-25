// The one way the adapter runs OpenClaw (`oc`): execFile with a constant argv, never a shell, the program found by
// `program()` (the fake one under ALTA_SANDBOX=1: ALTA_OPENCLAW names it, else the server's search, lib/bins.mjs), a
// timeout, an AbortSignal, and an optional standard input. A secret only ever reaches a program through that standard
// input (`stdin`), and the output of such a command is never kept (`quiet`), so a program that prints what it read
// cannot leak it.

import { execFile } from "node:child_process";
import { lane, run } from "../../../server/checks/run.mjs";
import { bin, childEnv } from "../../../server/lib/bins.mjs";
import { HOME } from "../../../server/lib/paths.mjs";
import { assertSandbox } from "../../../server/lib/sandbox.mjs";

/** The openclaw program: ALTA_OPENCLAW (tests: checked against the sandbox), else found on the server's PATH. */
export function program() {
  if (process.env.ALTA_OPENCLAW) { assertSandbox({ home: HOME, programs: [process.env.ALTA_OPENCLAW] }); return process.env.ALTA_OPENCLAW; }
  return bin("openclaw");
}
/** Old name, kept for the files moved here from the server. */
export const openclaw = program;
export { childEnv };

/** The words of a command as the player reads them. */
export const shown = args => ["openclaw", ...args].join(" ");

/**
 * OpenClaw's words when its state is locked: by its own maintenance (a migration, Doctor), or for a moment by another
 * `openclaw` command that is starting. The command can be run again once the lock opens.
 */
export const BUSY = /schema lock held|offline maintenance|retry when it finishes|state database is busy|gateway state ownership/i;
/** How many times a command met by that maintenance is run again, and how long it waits before each. */
export const BUSY_TRIES = 5, BUSY_WAIT_MS = 2000;

/**
 * The commands of OpenClaw lock its state against each other while they start: several at once, and one in four is
 * refused (2026.12.18). Two at a time, a refused one run again, read a round as fast as all at once and lose none.
 */
export const LOCKS = { lane: lane(2), busy: BUSY, tries: 8, waitMs: 700 };
/**
 * A read of a check: `openclaw <args>`, `{ ok, out, busy? }` (server/checks/run.mjs). `busy`: its state stayed locked,
 * which says nothing of what was asked: the check is unverifiable, never failed nor passed.
 * @param {string} openclaw @param {string[]} args @param {number} [timeout]
 * @returns {Promise<{ ok: boolean, out: string, busy?: boolean }>}
 */
export const ask = (openclaw, args, timeout) => run(openclaw, args, timeout, LOCKS);

/**
 * Runs `openclaw <args>`. `stdin`: a Buffer or string written then closed (none: closed at once, so nothing waits on a
 * prompt). `quiet`: the output is dropped. A command refused because OpenClaw's state is under its own maintenance
 * is run again, a few times, once it may be over. Resolves { ok, code, out, err, aborted }; never throws.
 * @param {string[]} args
 * `env`: variables added to the program's (OPENCLAW_CONFIG_PATH: another settings file to read).
 * @param {{ stdin?: string | Buffer | null, signal?: AbortSignal, timeout?: number, quiet?: boolean, wait?: number, env?: Record<string, string> }} [opts]
 * @returns {Promise<{ ok: boolean, code: number, out: string, err: string, aborted: boolean }>}
 */
export async function oc(args, { stdin, signal, timeout = 60000, quiet = false, wait = BUSY_WAIT_MS, env } = {}) {
  for (let i = 1; ; i++) {
    const r = await once(args, stdin, signal, timeout, env);
    if (r.ok || r.aborted || i >= BUSY_TRIES || !BUSY.test(r.err + "\n" + r.out) || signal?.aborted) {
      return quiet ? { ...r, out: "", err: "" } : { ...r, err: r.err.slice(0, 2000) };
    }
    await new Promise(res => setTimeout(res, wait));
  }
}

/** One run of the command, its whole output kept (oc drops it when quiet). */
function once(args, stdin, signal, timeout, env) {
  return new Promise(resolve => {
    let child;
    try {
      child = execFile(program(), args, { env: childEnv({ NO_COLOR: "1", ...env }), timeout, maxBuffer: 8 * 1024 * 1024, signal, encoding: "utf8" },
        (e, stdout, stderr) => resolve({
          ok: !e, code: e ? (typeof e.code === "number" ? e.code : 1) : 0, aborted: e?.name === "AbortError",
          out: String(stdout ?? ""), err: String(stderr ?? ""),
        }));
    } catch (e) { resolve({ ok: false, code: 1, out: "", err: String(e?.message ?? e), aborted: false }); return; }
    child.stdin?.on("error", () => {});
    child.stdin?.end(stdin ?? undefined);
  });
}

/** `openclaw <args>` whose output is JSON: the parsed value, or null. */
export async function ocJson(args, opts) {
  const r = await oc(args, opts);
  try { return { ...r, json: JSON.parse(r.out) }; } catch { return { ...r, json: null }; }
}

/**
 * What OpenClaw holds, asked with a command that ends in `--json` (`config get <path>`, `mcp show <name>`): `{ set: true,
 * value }`, `{ set: false }`, or null when it did not say. Never set is an answer of its own, `{ ok: false }` on
 * standard output with exit 1. A state that stayed locked, a command cut short or one that printed nothing is null: a
 * caller that writes from what it read stops there, or it would write over values the owner has.
 * @param {string[]} args @param {AbortSignal} [signal]
 * @returns {Promise<{ set: true, value: any } | { set: false, value?: undefined } | null>}
 */
export async function held(args, signal) {
  const r = await ocJson(args, { signal, timeout: 20000 });
  if (r.aborted || r.json === null) return null;
  const no = typeof r.json === "object" && r.json.ok === false;
  if (r.ok) return no ? { set: false } : { set: true, value: r.json };
  return no && !BUSY.test(`${r.err}\n${r.out}`) ? { set: false } : null;
}
/** A config value (`held`). @param {string} path @param {AbortSignal} [signal] */
export const setting = (path, signal) => held(["config", "get", path, "--json"], signal);

/**
 * The line of a program's error output that says what went wrong, for the run's result (never used on a command that
 * was given a secret): a line naming an error first ("Error: node:sqlite is unavailable"), else the first line that is
 * not Node's own noise (a "(node:123) …Warning", a stack frame, the file and caret of a thrown error).
 */
export function errorLine(err) {
  const lines = String(err ?? "").split("\n").map(l => l.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").trim()).filter(Boolean);
  const noise = l => /^\(node:\d+\)|^at\s|^\^+$|^(?:file|node):\S*$|^(?:file|node):\S+:\d+$|^Node\.js v\d/.test(l);
  const said = lines.filter(l => !noise(l));
  return (said.find(l => /\b[A-Za-z]*Error\b|\berror:|\bunavailable\b|\brequires?\b/i.test(l)) ?? said[0] ?? "").slice(0, 200);
}
export const why = (r, fallback) => (r.aborted ? "cancelled" : errorLine(r.err) || fallback);

/** A card's words in both languages. */
export const say = (en, fr) => ({ en, fr });


/**
 * The address of OpenClaw's own Control UI (served by its Gateway on the loopback): `openclaw config get gateway.port`
 * (read only), else the default port. The game only links to it; no Gateway token passes through the game.
 */
export async function controlUi() {
  let port = 18789;
  try {
    const r = await oc(["config", "get", "gateway.port"], { timeout: 8000 });
    const n = Number(r.out.trim().replace(/^"|"$/g, ""));
    if (r.ok && Number.isInteger(n) && n > 0 && n < 65536) port = n;
  } catch { /* not answered: the default port */ }
  return `http://127.0.0.1:${port}`;
}
