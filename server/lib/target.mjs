// The machine's name (RFC 0004 §8; alta-runtime §3.1): `target = "…"` in ~/.config/alta/system.toml. The server
// writes it when it is absent (ensureTarget: at its start and at the start of a guard round): `m-` and six random
// lower-case letters or digits, on the owner's Mac and in a hosted world alike, with or without an install. The owner
// may rename it; a name that is there, valid or not, is never rewritten (an invalid one is reported by readTarget).
// Never a serial number or a user name. The word `local` stays "this machine" in a verb's context (ctx.target), so it
// is never a machine's name. A system.toml that holds nothing but the name is no install (onlyTarget): the fresh
// start and the installer read it as no system.toml. `repair`, the machine's repair policy, and `allow_repair`, its
// switch, are read by server/charts/grants.mjs with parseTopString and parseTopBool. The server writes two other lines
// of system.toml: `world`, the folder of the game it runs from, where the guard job finds the game (ensureWorld, at its
// start: alta-chart §13, "The guard loop"), and `repair`, when the owner sets the policy (grants.mjs `setPolicy`).
// `target` and `world` are the server's own keys (SERVER_KEYS): a system.toml with nothing else is no install.

import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { randomInt } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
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

/** The top-level keys of system.toml the server writes with or without an install. */
export const SERVER_KEYS = Object.freeze(["target", "world"]);

/** True when a system.toml text sets nothing but the server's own keys (`target`, `world`; comments and blank lines
 *  aside): no install. The fresh start and the installer read such a file as no system.toml. */
export const onlyTarget = text =>
  String(text).split(/\r?\n/).every(l => /^\s*(#.*)?$/.test(l) || /^\s*(target|world)\s*=/.test(l));

/** A system.toml text with a top-level `<key> = "<value>"` set: the first top-level line of that key replaced, else
 *  one added before its first [table]; the rest kept as is. */
export function withTop(text, key, value) {
  const lines = String(text).split(/(?<=\n)/).filter(l => l !== "");
  const at = lines.findIndex(l => /^\s*\[/.test(l));
  const end = at < 0 ? lines.length : at;
  const re = new RegExp(`^\\s*${key}\\s*=`);
  const has = lines.slice(0, end).findIndex(l => re.test(l));
  if (has >= 0) { lines[has] = `${key} = "${value}"\n`; return lines.join(""); }
  if (end > 0 && !lines[end - 1].endsWith("\n")) lines[end - 1] += "\n";
  lines.splice(end, 0, `${key} = "${value}"\n`);
  return lines.join("");
}

/** A system.toml text with a top-level `target = "<name>"` added before its first [table], the rest kept as is. */
export const withTarget = (text, name) => withTop(text, "target", name);

const HEAD = "# ~/.config/alta/system.toml: machine config. No secrets. Top-level keys before any [table].\n" +
  "# target: this machine's name, written by the game server; you may rename it (a lower-case letter, then up to 31\n" +
  "# lower-case letters, digits or dashes). world: the folder of the game the guard job runs, written by the server.\n";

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
  const problem = writeToml(p, text === null ? HEAD + `target = "${name}"\n` : withTarget(text, name));
  if (problem) return { target: null, problem, wrote: false };
  return { ...readTarget(home), wrote: true };
}

/** Writes a system.toml text (mode 600, its folder 700 when created): a temporary file, then renamed. A problem, or null. */
function writeToml(p, text) {
  const tmp = `${p}.${process.pid}.${randomInt(1e9)}.tmp`;
  try {
    mkdirSync(dirname(p), { recursive: true, mode: 0o700 });
    writeFileSync(tmp, text, { mode: 0o600, flag: "wx" });
    chmodSync(tmp, 0o600);
    renameSync(tmp, p);
    return null;
  } catch (e) {
    rmSync(tmp, { force: true });
    return `system.toml could not be written: ${e?.code ?? e?.message ?? e}`;
  }
}

/** The folder of the game this server runs from (the one that holds server/server.mjs). */
export const GAME_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Whether a folder holds a game the guard can run: its server/server.mjs. `~/` is the home. */
const holdsGame = (folder, home) => {
  const f = folder.startsWith("~/") ? join(home, folder.slice(2)) : folder;
  return existsSync(join(f, "server", "server.mjs"));
};

/**
 * Says where the guard job finds the game (alta-chart §13, "The guard loop"): `world = "<folder>"` in system.toml, the
 * folder of the game this server runs from. Written when absent, or when the folder it names holds no game any more
 * (an app moved or removed); a `world` that holds a game is never rewritten (another app of the owner's, or the
 * owner's own choice). Not when this server's own folder holds no server/server.mjs, nor a folder a TOML string cannot
 * hold. The same guards as ensureTarget (demo, sandbox, tests). Returns `{ world, wrote, problem }`.
 */
export function ensureWorld({ home = HOME, demo = DEMO, root = GAME_ROOT } = {}) {
  const p = systemTomlPath(home);
  let text = null;
  if (existsSync(p)) { try { text = readFileSync(p, "utf8"); } catch { return { world: null, wrote: false, problem: "system.toml cannot be read" }; } }
  const now = text === null ? undefined : parseTopString(text, "world");
  if (typeof now === "string" && holdsGame(now, home)) return { world: now, wrote: false, problem: null };
  if (demo) return { world: now ?? null, wrote: false, problem: null };
  if (SANDBOX) { try { assertSandbox({ home }); } catch { return { world: now ?? null, wrote: false, problem: null }; } }
  else if (process.env.VITEST) return { world: now ?? null, wrote: false, problem: null };
  if (!holdsGame(root, home)) return { world: now ?? null, wrote: false, problem: `${root} holds no server/server.mjs: world not written` };
  if (/["\\\n]/.test(root)) return { world: now ?? null, wrote: false, problem: "the game's folder cannot be written in system.toml" };
  const problem = writeToml(p, text === null ? HEAD + `world = "${root}"\n` : withTop(text, "world", root));
  return problem ? { world: now ?? null, wrote: false, problem } : { world: root, wrote: true, problem: null };
}
