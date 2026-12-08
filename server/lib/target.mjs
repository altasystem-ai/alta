// The machine's name (RFC 0004 §8; alta-runtime §3.1): `target = "…"` in ~/.config/alta/system.toml. The server
// writes it when it is absent (ensureTarget: at its start and at the start of a guard round): `m-` and six random
// lower-case letters or digits, on the owner's Mac and in a hosted world alike, with or without an install. The owner
// may rename it; a name that is there, valid or not, is never rewritten (an invalid one is reported by readTarget).
// Never a serial number or a user name. The word `local` stays "this machine" in a verb's context (ctx.target), so it
// is never a machine's name. A system.toml that holds nothing but the name is no install (onlyTarget): the fresh
// start and the installer read it as no system.toml. `repair`, the machine's repair policy, and `allow_repair`, its
// switch, are read by server/charts/grants.mjs with parseTopString and parseTopBool. The server writes one other line
// of system.toml: `repair`, when the owner sets the policy (grants.mjs `setPolicy`).

import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { randomInt } from "node:crypto";
import { dirname, join } from "node:path";
import { DEMO } from "./args.mjs";
import { HOME } from "./paths.mjs";
import { SANDBOX, assertSandbox } from "./sandbox.mjs";

export const TARGET_RE = /^[a-z][a-z0-9-]{0,31}$/;

/** Why a value cannot be a machine's name (null: it can). */
export function targetProblem(name) {
  if (typeof name !== "string" || !TARGET_RE.test(name))
    return `${JSON.stringify(name ?? null)} is not a machine name: a lower-case letter, then up to 31 lower-case letters, digits or dashes`;
  if (name === "local") return `"local" is not a machine name: it stays the word for "this machine" in a verb's context`;
  return null;
}

/** A top-level key of a system.toml text: its string, null when it is not a double-quoted string, undefined when
 *  absent. Keys under a [table] are not top-level. The machine's repair policy (`repair`) is read with it too. */
export function parseTopString(text, key) {
  const raw = topValue(text, key);
  if (raw === undefined) return undefined;
  const v = /^"([^"\\]*)"\s*(#.*)?$/.exec(raw);
  return v ? v[1] : null;
}

/** A top-level boolean of a system.toml text (the machine switch `allow_repair`): true or false, null when it is
 *  neither, undefined when absent. */
export function parseTopBool(text, key) {
  const raw = topValue(text, key);
  if (raw === undefined) return undefined;
  const v = /^(true|false)\s*(#.*)?$/.exec(raw);
  return v ? v[1] === "true" : null;
}

/** What follows `key =` on the first top-level line that sets it, undefined when no top-level line does. */
function topValue(text, key) {
  const re = new RegExp(`^\\s*${key}\\s*=\\s*(.*)$`);
  for (const line of String(text).split(/\r?\n/)) {
    if (/^\s*\[/.test(line)) return undefined;
    const m = re.exec(line);
    if (m) return m[1];
  }
  return undefined;
}

/** The top-level `target` of a system.toml text (parseTopString). */
export const parseTarget = text => parseTopString(text, "target");

/** The path of a home's system.toml. */
export const systemTomlPath = (home = HOME) => join(home, ".config", "alta", "system.toml");

/** This machine's name from `<home>/.config/alta/system.toml`: `{ target, problem }`, target null with the reason. */
export function readTarget(home = HOME) {
  const p = systemTomlPath(home);
  if (!existsSync(p)) return { target: null, problem: "no system.toml: the server has not named this machine yet" };
  let text;
  try { text = readFileSync(p, "utf8"); } catch { return { target: null, problem: "system.toml cannot be read" }; }
  const t = parseTarget(text);
  if (t === undefined) return { target: null, problem: "no target in system.toml: the server has not named this machine yet" };
  if (t === null) return { target: null, problem: "target in system.toml must be a string in double quotes" };
  const problem = targetProblem(t);
  return problem ? { target: null, problem: `target in system.toml: ${problem}` } : { target: t, problem: null };
}

const NAME_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";

/** A new machine name: `m-` and six random lower-case letters or digits. */
export const newTarget = () => "m-" + Array.from({ length: 6 }, () => NAME_CHARS[randomInt(NAME_CHARS.length)]).join("");

/** True when a system.toml text sets nothing but `target` (comments and blank lines aside): the name the server
 *  wrote, no install. The fresh start and the installer read such a file as no system.toml. */
export const onlyTarget = text =>
  String(text).split(/\r?\n/).every(l => /^\s*(#.*)?$/.test(l) || /^\s*target\s*=/.test(l));

/** A system.toml text with a top-level `target = "<name>"` added before its first [table], the rest kept as is. */
export function withTarget(text, name) {
  const lines = String(text).split(/(?<=\n)/).filter(l => l !== "");
  const at = lines.findIndex(l => /^\s*\[/.test(l));
  const i = at < 0 ? lines.length : at;
  if (i > 0 && !lines[i - 1].endsWith("\n")) lines[i - 1] += "\n";
  lines.splice(i, 0, `target = "${name}"\n`);
  return lines.join("");
}

const HEAD = "# ~/.config/alta/system.toml: machine config. No secrets. Top-level keys before any [table].\n" +
  "# target: this machine's name, written by the game server; you may rename it (a lower-case letter, then up to 31\n" +
  "# lower-case letters, digits or dashes).\n";

/**
 * Names this machine when it has no name: `target = "m-xxxxxx"` in `<home>/.config/alta/system.toml` (mode 600, the
 * folder 700 when created), the rest of the file kept, written to a temporary file then renamed. A file with no
 * system.toml gets one holding only the name. A `target` already there, valid or not, is never rewritten; a file that
 * cannot be read is left alone. Never in --demo; with the test sandbox on, only in a temporary home (never the real
 * one). Returns `{ target, problem, wrote }` (readTarget's answer after it, and whether it wrote).
 */
export function ensureTarget({ home = HOME, demo = DEMO } = {}) {
  const now = () => ({ ...readTarget(home), wrote: false });
  if (demo) return now();
  if (SANDBOX) { try { assertSandbox({ home }); } catch { return now(); } }
  else if (process.env.VITEST) return now();   // a test without the sandbox never writes a home
  const p = systemTomlPath(home);
  let text = null;
  if (existsSync(p)) {
    try { text = readFileSync(p, "utf8"); } catch { return now(); }
    if (parseTarget(text) !== undefined) return now();
  }
  const name = newTarget();
  const tmp = `${p}.${process.pid}.${randomInt(1e9)}.tmp`;
  try {
    mkdirSync(dirname(p), { recursive: true, mode: 0o700 });
    writeFileSync(tmp, text === null ? HEAD + `target = "${name}"\n` : withTarget(text, name), { mode: 0o600, flag: "wx" });
    chmodSync(tmp, 0o600);
    renameSync(tmp, p);
  } catch (e) {
    rmSync(tmp, { force: true });
    return { target: null, problem: `system.toml could not be written: ${e?.code ?? e?.message ?? e}`, wrote: false };
  }
  return { ...readTarget(home), wrote: true };
}
