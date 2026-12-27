// Runs one program for an executor: constant argv (never a shell string), the PATH of lib/bins.mjs, an optional value
// on standard input (a secret goes there, never in argv or the environment), a timeout, cancel through the run's
// AbortSignal. Standard error is read line by line as it comes (`onLine`), so a long install shows its progress;
// standard output is kept whole (the program's JSON answer), and also read line by line when `lines: "both"` (a
// program that reports on standard output, such as engine/install-alta-os.sh).
//
// Every line is cleaned before anyone sees it: control characters out, 300 characters at most, any line that looks
// like a credential dropped, and every occurrence of the run's own secret (when there is one) becomes •••.
//
// `runInPty` runs a program the same way under a pseudo-terminal (macOS `script -q /dev/null <path> <args…>`), for a
// program that refuses to run without a terminal although it asks nothing (a runtime's own login that reuses
// a local sign-in). Standard input is /dev/null: nobody answers, and a question ends the program instead of waiting.
//
// Not an executor: the engine only loads the files its table names.

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { bin, childEnv } from "../lib/bins.mjs";
import { onEnded, stopChild } from "../lib/child.mjs";
import { PLATFORM, SANDBOX } from "../lib/sandbox.mjs";
import { SECRETISH } from "./args.mjs";

/**
 * What the engine gives an executor's `run(args, ctx)` and `undo(args, ctx)` (server/runs/engine.mjs): the run's
 * AbortSignal and id, its log, live progress, what the undo needs (`keep`, back as `state`), the secrets typed in the
 * card, the recording, the card agreed to. Every field is optional: a caller such as the guard passes only some.
 * @typedef {object} RunCtx
 * @property {AbortSignal} [signal]
 * @property {string} [run]
 * @property {(msg: string, data?: any) => void} [log]
 * @property {(phase: string, within?: number) => void} [progress]
 * @property {(state: any) => void} [keep]
 * @property {any} [state]
 * @property {any} [result]
 * @property {any} [env]
 * @property {(name: string) => Buffer | null} [secret]
 * @property {{ file: string, bytes: number, seconds: number } | null} [capture]
 * @property {any} [card]
 * @property {(state: any) => void} [live]
 * @property {<T>(fn: () => Promise<T>) => Promise<T>} [person] waits for a person inside `fn`, holding no target meanwhile
 * @property {(fn: ((input: Buffer) => any) | null) => void} [onInput]
 * @property {string} [way]
 */

/**
 * A plan card an executor's `plan()` builds (core/runs/card.ts): open data, with the fields set after the literal.
 * @typedef {{ blocked?: { en: string, fr: string } | null, [field: string]: any }} PlanCard
 */

const CTRL = /\u001b\[[0-9;]*[A-Za-z]|[\u0000-\u0008\u000b-\u001f\u007f]/g;

/** A line fit for the run's journal and the page, or null when it must not be shown. */
export function cleanLine(line, hide = []) {
  let s = String(line).replace(CTRL, "").trim();
  for (const h of hide) if (h && h.length >= 4) s = s.split(h).join("•••");
  if (!s) return null;
  if (SECRETISH.test(s)) return null;
  return s.slice(0, 300);
}

/** The environment without the variables whose names `unset` (a RegExp) matches: what a parent session must not pass on. */
const unsetEnv = (env, unset) => (unset instanceof RegExp ? Object.fromEntries(Object.entries(env).filter(([k]) => !unset.test(k))) : env);

/**
 * Runs `path` with `args`. Resolves { code, stdout, stderrTail[], timedOut, aborted } and never rejects. A run already
 * cancelled starts nothing.
 * `stdin`: a Buffer or a string written once, then closed (the caller zeroes its Buffer afterwards). `cwd`: the folder
 * it runs in (a project's folder, for a kit's installer), else the server's.
 * @param {string} path
 * @param {string[]} args
 * @param {{ stdin?: string | Buffer | null, noStdin?: boolean, timeoutMs?: number, signal?: AbortSignal,
 *   onLine?: (line: string) => void, hide?: string[], env?: Record<string, string | undefined>, maxOut?: number,
 *   lines?: string, cwd?: string, unset?: RegExp }} [opts]
 * @returns {Promise<{ code: number, stdout: string, stderrTail: string[], timedOut: boolean, aborted: boolean }>}
 */
export function runProgram(path, args, { stdin = null, noStdin = false, timeoutMs = 30 * 60 * 1000, signal, onLine, hide = [], env = {}, maxOut = 8 * 1024 * 1024, lines = "stderr", cwd, unset } = {}) {
  return new Promise(resolve => {
    let out = "", size = 0, buf = "", obuf = "", settled = false, timedOut = false;
    const tail = [];
    // `script` echoes the end of its (empty) input as "^D" before the program's first line.
    const line = l => { const c = cleanLine(noStdin ? String(l).replace(/^(\^D)+/, "") : l, hide); if (c === null) return; tail.push(c); if (tail.length > 20) tail.shift(); onLine?.(c); };
    if (signal?.aborted) { resolve({ code: -1, stdout: "", stderrTail: [], timedOut: false, aborted: true }); return; }
    let child;
    try {
      // noStdin: /dev/null on standard input (macOS `script` refuses a pipe there: "tcgetattr/ioctl").
      child = spawn(path, args, { env: unsetEnv(childEnv(env), unset), stdio: [noStdin ? "ignore" : "pipe", "pipe", "pipe"], detached: false, ...(cwd ? { cwd } : {}) });
    } catch (e) {
      resolve({ code: -1, stdout: "", stderrTail: [cleanLine(String(e?.message ?? e)) ?? "could not start"], timedOut: false, aborted: false });
      return;
    }
    const end = code => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener?.("abort", onAbort);
      if (buf) line(buf);
      if (obuf) line(obuf);
      resolve({ code, stdout: out, stderrTail: tail, timedOut, aborted: !!signal?.aborted });
    };
    const onAbort = () => stopChild(child);
    signal?.addEventListener?.("abort", onAbort, { once: true });
    const timer = setTimeout(() => { timedOut = true; stopChild(child); }, timeoutMs);
    // Whole characters: an accent cut between two reads stays one.
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", c => {
      size += Buffer.byteLength(c);
      if (size <= maxOut) out += c;
      if (lines !== "both") return;
      obuf += c;
      const parts = obuf.split(/\r?\n|\r/);
      obuf = parts.pop() ?? "";
      for (const p of parts) line(p);
    });
    child.stderr.on("data", c => {
      buf += c;
      const parts = buf.split(/\r?\n|\r/);
      buf = parts.pop() ?? "";
      for (const p of parts) line(p);
    });
    child.on("error", e => { tail.push(cleanLine(String(e?.message ?? e)) ?? "could not start"); end(-1); });
    onEnded(child, end);
    if (noStdin) return;
    child.stdin.on("error", () => {});
    if (stdin != null) child.stdin.end(stdin); else child.stdin.end();
  });
}

/**
 * The program that gives another one a pseudo-terminal: macOS's /usr/bin/script (a constant path), or null (Linux,
 * where `script` takes a shell string, which an executor never builds). In the test sandbox, the fake one of
 * tests/fakes/bin.
 */
export function ptyProgram(os = PLATFORM) {
  if (os !== "darwin") return null;
  if (SANDBOX) { const p = bin("script"); return p.includes("/") ? p : null; }
  return existsSync("/usr/bin/script") ? "/usr/bin/script" : null;
}

/**
 * Runs `path` with `args` under a pseudo-terminal (`script -q /dev/null <path> <args…>`), standard input /dev/null,
 * every output line cleaned as by runProgram. Resolves as runProgram does, or null when no pseudo-terminal is at hand.
 * @param {string} path
 * @param {string[]} args
 * @param {{ os?: string, timeoutMs?: number, signal?: AbortSignal, onLine?: (line: string) => void, hide?: string[],
 *   env?: Record<string, string | undefined>, maxOut?: number, cwd?: string, unset?: RegExp }} [opts]
 */
export async function runInPty(path, args, { os, ...opts } = {}) {
  const script = ptyProgram(os);
  if (!script) return null;
  return runProgram(script, ["-q", "/dev/null", path, ...args], { ...opts, noStdin: true, lines: "both" });
}

/** The last JSON object a program printed on standard output, or null. */
export function lastJson(stdout) {
  const lines = String(stdout).trim().split("\n").map(l => l.trim()).filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    try { const j = JSON.parse(lines[i]); if (j && typeof j === "object") return j; } catch { /* not JSON: try the line before */ }
  }
  try { const j = JSON.parse(String(stdout)); return j && typeof j === "object" ? j : null; } catch { return null; }
}
