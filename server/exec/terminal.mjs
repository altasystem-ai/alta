// Opens a Terminal window on the player's Mac that runs one constant command (a sign-in that needs a terminal and a
// browser). The player types and approves everything in their own window: no token, code or answer passes through
// the game, and nothing of that window is read back. Used by the llm.signin and setup.*-signin executors.
//
// How: a small `.command` file in a private temporary folder (0700, file 0700), made from a fixed template: a line
// that says what runs, then `exec` of the program's full path with constant arguments. Then
// `open -a Terminal <file>` (execFile, constant argv, never a shell string). The program path is the one the server
// found (lib/bins.mjs) and must be a plain path. On Linux, or when `open` is missing, nothing opens: the result gives
// the command, and the game shows it to copy. In the test sandbox (ALTA_SANDBOX=1) `open` is the fake one of
// tests/fakes/bin, a real program throws before running, and ALTA_HOST_OS=macos lets a Linux machine follow the Mac
// path with that fake (lib/sandbox.mjs).

//
// Is the window still going? The template writes the shell's pid in a file of that private folder before `exec`
// (exec keeps the pid: it is the program's). The run's result names the window by a random id (`window`), never a
// path; `windowOpen(id)` says whether that program still runs (signal 0), so the page never claims "a Terminal
// window is open" once the player closed it or the program ended.

import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdtemp, writeFile, chmod } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PROFILE_ENV, bin, childEnv } from "../lib/bins.mjs";
import { PLATFORM } from "../lib/sandbox.mjs";

/** Can a Terminal window open here? A local machine with a terminal and a screen. */
export const terminalHere = env => env?.host?.mode !== "hosted" && ["terminal", "gui"].every(n => (env?.host?.has ?? []).includes(n));

/** The windows this server opened: id → its pid file and when it opened. In memory only. */
const WINDOWS = new Map();
const MAX_WINDOWS = 20;
/** A window whose program never wrote its pid within this time never ran (Terminal did not run the file). */
const START_MS = 20_000;

/**
 * Whether the program of a window opened by this server still runs: true, false, or undefined for a window this
 * server does not know (another server's run, or one forgotten).
 */
export function windowOpen(id, now = Date.now()) {
  const w = WINDOWS.get(String(id ?? ""));
  if (!w) return undefined;
  let pid;
  try { pid = Number(readFileSync(w.pidFile, "utf8").trim()); } catch { return now - w.at < START_MS; }
  if (!Number.isInteger(pid) || pid <= 1) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e?.code === "EPERM"; }
}

const PLAIN_PATH = /^\/[A-Za-z0-9._/ -]{1,300}$/;
const PLAIN_ARG = /^[A-Za-z0-9._/=:-]{1,80}$/;

/** The words of a command, as the player reads them ("claude auth login"). */
export const shown = (name, args) => [name, ...args].join(" ");

/** Is the program installed? Its full path, or null. */
export function programPath(name) {
  const p = bin(name);
  return p.includes("/") ? p : null;
}

/**
 * The text of the .command file: fixed, with the program's full path and constant arguments only.
 * @param {string} path @param {string[]} args @param {string} banner @param {string} [pidFile]
 * @param {{ before?: string[][], after?: string[][], first?: { path: string, args: string[] }, secret?: string }} [more]
 */
export function script(path, args, banner, pidFile, { before = [], after = [], first, secret } = {}) {
  if (!PLAIN_PATH.test(path)) throw new Error("program path is not a plain path");
  if (first && !PLAIN_PATH.test(first.path)) throw new Error("program path is not a plain path");
  if (![args, ...before, ...after, ...(first ? [first.args] : [])].every(l => l.every(a => PLAIN_ARG.test(a)))) throw new Error("argument is not constant");
  if (pidFile !== undefined && !PLAIN_PATH.test(pidFile)) throw new Error("pid file is not a plain path");
  // The banner keeps letters, digits and plain punctuation only: no quote, no $, no backslash can reach the shell.
  const plain = t => String(t).replace(/[^A-Za-z0-9 .,:;()«»àâçéèêëîïôûùüœÀÉ-]/g, " ").slice(0, 200);
  const line = plain(banner);
  // `secret`: what to paste, asked by the window itself before anything stops (typed hidden, kept in the window's own
  // shell only), then given to the command on its standard input: a Gateway stopped by `before` is stopped only for the
  // seconds of the write, never while the owner looks for the token. Nothing typed: the window ends, nothing stopped.
  const ask = secret ? `printf '\\n%s\\n> ' '${plain(secret)}'\nstty -echo 2>/dev/null; IFS= read -r ALTA_SECRET; stty echo 2>/dev/null; printf '\\n'\n[ -n "$ALTA_SECRET" ] || exit 1\n` : "";
  const feed = secret ? `printf '%s\\n' "$ALTA_SECRET" | ` : "";
  const pid = pidFile ? `echo $$ > '${pidFile}'\n` : "";
  // The runtime's profile (alta-runtime §2.3): a Terminal window does not inherit the server's environment.
  const vars = Object.entries(PROFILE_ENV).filter(([k, v]) => /^[A-Z][A-Z0-9_]{1,63}$/.test(k) && /^[a-z][a-z0-9-]{0,31}$/.test(v)).map(([k, v]) => `export ${k}='${v}'\n`).join("");
  const call = l => `'${path}' ${l.map(a => `'${a}'`).join(" ")}`;
  // `before` / `after`: the same program, best effort (an error there never stops the main command or hides its code).
  const pre = before.map(l => `${call(l)} || true\n`).join("");
  // `first`: another program run before everything else, in the same window (Claude Code's `setup-token` prints the
  // token the command then asks for). It runs before `before`, so a Gateway stopped there stays stopped only while
  // the command itself waits, not while the owner signs in; when it fails or is cancelled the window ends there,
  // nothing stopped.
  // A program interrupted with Ctrl-C may still end with code 0 (`claude setup-token` does): the window's shell gets
  // the same signal, so a trap set before it ends the window there, and the hidden question is never asked. The trap
  // stays while the token is asked (a Ctrl-C there ends the window too, echo restored), and is replaced before anything
  // stops.
  const stop = first || secret ? `trap '${secret ? "stty echo 2>/dev/null; " : ""}exit 130' INT HUP TERM\n` : "";
  const one = first ? `'${first.path}' ${first.args.map(a => `'${a}'`).join(" ")} || exit $?\n` : "";
  const clear = stop ? "trap - INT HUP TERM\n" : "";
  if (!after.length) return `#!/bin/sh\nclear\nprintf '%s\\n\\n' '${line}'\n${vars}${pid}${stop}${one}${ask}${clear}${pre}${secret ? `${feed}${call(args)}\n` : `exec ${call(args)}\n`}`;
  // What runs after runs also when the window is closed or the command interrupted (a Gateway stopped before is
  // started again).
  const post = after.map(l => `${call(l)} || true`).join("; ");
  return `#!/bin/sh\nclear\nprintf '%s\\n\\n' '${line}'\n${vars}${pid}${stop}${one}${ask}trap '${post.replace(/'/g, "'\\''")}; exit 130' INT HUP TERM\n${pre}${feed}${call(args)}\nrc=$?\n${secret ? "ALTA_SECRET=\n" : ""}trap - INT HUP TERM\n${post}\nexit $rc\n`;
}

/**
 * Opens the command in a new Terminal window (macOS). Returns { ok, opened, command } where command is what the
 * player can type themselves when nothing opened.
 * @param {{ name: string, path?: string, args: string[], before?: string[][], after?: string[][], first?: { path: string, args: string[] }, secret?: string, banner: string,
 *   os?: string, log?: (msg: string, data?: any) => void }} opts
 */
export async function openInTerminal({ name, path: given, args, before, after, first, secret, banner, os = PLATFORM, log }) {
  const command = shown(name, args);
  // `path`: a program the server found itself (the engine's base script shipped with the game), else by its name.
  const path = given ?? programPath(name);
  if (!path) return { ok: false, opened: false, command, error: `${name} is not installed on this machine` };
  if (os !== "darwin") return { ok: true, opened: false, command };
  const openBin = programPath("open");
  if (!openBin) return { ok: true, opened: false, command };
  const dir = await mkdtemp(join(tmpdir(), "alta-signin-"));
  await chmod(dir, 0o700);
  // A temporary folder with an unusual name (not a plain path) still opens the window, untracked.
  const file = join(dir, `${name}-signin.command`), pid = join(dir, "pid"), pidFile = PLAIN_PATH.test(pid) ? pid : undefined;
  await writeFile(file, script(path, args, banner, pidFile, { before, after, first, secret }), { mode: 0o700 });
  await chmod(file, 0o700);
  const ok = await new Promise(resolve => execFile(openBin, ["-a", "Terminal", file], { timeout: 15000, env: childEnv() }, err => resolve(!err)));
  log?.(ok ? "terminal opened" : "terminal did not open", { program: name });
  if (!ok) return { ok: false, opened: false, command, error: "the Terminal window did not open" };
  if (!pidFile) return { ok: true, opened: true, command };
  const window = randomBytes(9).toString("base64url");
  WINDOWS.set(window, { pidFile, at: Date.now() });
  for (const k of [...WINDOWS.keys()].slice(0, Math.max(0, WINDOWS.size - MAX_WINDOWS))) WINDOWS.delete(k);
  return { ok: true, opened: true, command, window };
}
