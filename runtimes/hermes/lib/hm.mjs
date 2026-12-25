// The one way the adapter hermes runs Hermes Agent (`hm`): execFile with a constant argv, never a shell, the program
// found by `program()` (the fake one under ALTA_SANDBOX=1: ALTA_HERMES names it, else the server's search,
// server/lib/bins.mjs, which also looks in ~/.local/bin where Hermes' installer publishes its command), a timeout, an
// AbortSignal and an optional standard input. A text a player typed reaches Hermes on its standard input, never in argv.

import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { bin, childEnv } from "../../../server/lib/bins.mjs";
import { HOME } from "../../../server/lib/paths.mjs";
import { assertSandbox } from "../../../server/lib/sandbox.mjs";
import { runtimeHome } from "../../lib/home.mjs";

const manifest = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "runtime.json"), "utf8"));

/** The hermes program: ALTA_HERMES (tests: checked against the sandbox), else found on the server's PATH. */
export function program() {
  if (process.env.ALTA_HERMES) { assertSandbox({ home: HOME, programs: [process.env.ALTA_HERMES] }); return process.env.ALTA_HERMES; }
  return bin("hermes");
}

/** Hermes' home (HERMES_HOME), where its profiles live: the manifest's `home` (alta-runtime §2.3), ~/.hermes. */
export const hermesHome = () => runtimeHome(manifest).home;
/** The home of one profile (an Alta agent is a Hermes profile). */
export const profileHome = id => join(hermesHome(), "profiles", id);

/** The words of a command as the player reads them. */
export const shown = args => ["hermes", ...args].join(" ");

/**
 * Runs `hermes <args>`. `stdin`: written then closed (none: closed at once, so nothing waits on a prompt). Resolves
 * { ok, code, out, err, aborted }; never throws. HERMES_HOME is set to the home the server runs in, so a test home and
 * the player's home are never mixed; NO_COLOR and HERMES_ACCEPT_HOOKS=0 keep the output plain and never approve a hook.
 * @param {string[]} args
 * @param {{ stdin?: string | Buffer | null, signal?: AbortSignal, timeout?: number, quiet?: boolean }} [opts]
 * @returns {Promise<{ ok: boolean, code: number, out: string, err: string, aborted: boolean }>}
 */
export function hm(args, { stdin, signal, timeout = 60000, quiet = false } = {}) {
  return new Promise(resolve => {
    let child;
    try {
      child = execFile(program(), args, {
        env: hermesEnv(), timeout, maxBuffer: 8 * 1024 * 1024, signal, encoding: "utf8",
      }, (e, stdout, stderr) => resolve({
        ok: !e, code: e ? (typeof e.code === "number" ? e.code : 1) : 0, aborted: e?.name === "AbortError",
        out: quiet ? "" : String(stdout ?? ""), err: quiet ? "" : String(stderr ?? "").slice(0, 2000),
      }));
    } catch (e) { resolve({ ok: false, code: 1, out: "", err: quiet ? "" : String(e?.message ?? e), aborted: false }); return; }
    child.stdin?.on("error", () => {});
    child.stdin?.end(stdin ?? undefined);
  });
}

/** `hermes <args>` whose output is JSON: the parsed value, or null. */
export async function hmJson(args, opts) {
  const r = await hm(args, opts);
  try { return { ...r, json: JSON.parse(r.out) }; } catch { return { ...r, json: null }; }
}

/** The first line of an error, for the run's result. */
export const why = (r, fallback) => (r.aborted ? "cancelled" : (r.err.trim().split("\n").find(Boolean) ?? "").slice(0, 200) || fallback);

/** A card's words in both languages. */
export const say = (en, fr) => ({ en, fr });

/**
 * Sets keys in a profile's `.env` (Hermes' own secret store: it loads the profile's .env at start), mode 0600, written
 * to a temporary file then renamed. A value never passes through argv or a log; a line of another key is kept as is; a
 * key given `null` is taken away.
 */
export async function setEnv(dir, values) {
  const { readFile, writeFile, rename, mkdir, chmod } = await import("node:fs/promises");
  for (const [k, v] of Object.entries(values)) {
    if (!/^[A-Z][A-Z0-9_]*$/.test(k)) throw new Error(`not an environment name: ${k}`);
    if (v === null) continue;
    if (typeof v !== "string" || /[\r\n]/.test(v)) throw new Error(`${k}: one line of text`);
  }
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const file = join(dir, ".env");
  let lines = [];
  try { lines = (await readFile(file, "utf8")).split("\n"); } catch (e) {
    // Only a file that is not there starts empty: one that could not be read holds keys that would be lost.
    if (e?.code !== "ENOENT") throw new Error(`${file} could not be read (${e?.code ?? "unknown"}): nothing was written`, { cause: e });
  }
  const left = new Set(Object.keys(values));
  lines = lines.map(l => { const k = /^([A-Z][A-Z0-9_]*)=/.exec(l)?.[1]; if (k && left.has(k)) { left.delete(k); return values[k] === null ? null : `${k}=${values[k]}`; } return l; }).filter(l => l !== null);
  if (lines.length && lines.at(-1) === "") lines.pop();
  for (const k of left) if (values[k] !== null) lines.push(`${k}=${values[k]}`);
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, lines.join("\n") + "\n", { mode: 0o600 });
  await chmod(tmp, 0o600);
  await rename(tmp, file);
}

/** Which of these keys a profile's `.env` sets (to a non-empty value). Reads names only; never returns a value. */
export async function envHas(dir, keys) {
  const { readFile } = await import("node:fs/promises");
  let text = "";
  try { text = await readFile(join(dir, ".env"), "utf8"); } catch { /* no .env: nothing set */ }
  const set = new Set(text.split("\n").map(l => /^([A-Z][A-Z0-9_]*)=(.+)$/.exec(l.trim())).filter(Boolean).map(m => m[1]));
  return keys.filter(k => set.has(k));
}

/** The values of these keys in a profile's `.env`, to give another profile the same: never logged, never answered. */
export async function envOf(dir, keys) {
  const { readFile } = await import("node:fs/promises");
  let text = "";
  try { text = await readFile(join(dir, ".env"), "utf8"); } catch { /* no .env: nothing set */ }
  return Object.fromEntries(text.split("\n").map(l => /^([A-Z][A-Z0-9_]*)=(.+)$/.exec(l.trim())).filter(m => m && keys.includes(m[1])).map(m => [m[1], m[2]]));
}

/** The home of an agent: `main` is Hermes' default profile (~/.hermes), any other agent its own profile. */
export const agentHome = id => (id === "main" ? hermesHome() : profileHome(id));
/** `-p <agent>` before a command, none for `main` (the default profile). */
export const pflag = id => (id === "main" ? [] : ["-p", id]);

/** The environment every run of Hermes gets: the home the server runs in, plain output. */
export const hermesEnv = () => childEnv({ NO_COLOR: "1", HERMES_HOME: hermesHome(), HOME });
