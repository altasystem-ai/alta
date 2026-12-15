// The server's error journal (runs-routes-checks.md, "The error journal"): every answer 500 and every failed run of an
// executor, one JSON line each, in `<save dir>/logs/errors.jsonl` (mode 600; at 1 MB the file becomes errors.1.jsonl
// and a new one starts). What `alta diagnose` reads, even when the server is stopped.
//
// A line holds only what helps to find the fault: when, what kind (`http`, `run`, `process`), the route's pattern (never
// the address as typed: no query, no id), the method and status, the executor and the run's id, the error's name, its
// message and the first lines of its stack. Never a request's body, a header, an argument of a run or its log. Every
// text passes through the secret filter (the values of the server's secret-named variables, the well-known shapes of a
// key or a token: lib/mcp.mjs `redactor`), then a run's own secrets (`hide`), then the home folder becomes `~`.
// A demo server writes no line (a demo reaches nothing of the owner's); it says the error on its standard error.

import { AsyncLocalStorage } from "node:async_hooks";
import { appendFileSync, mkdirSync, renameSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { redactor } from "./mcp.mjs";

/** The largest journal before it becomes errors.1.jsonl (the one before is dropped). */
export const ERRORS_MAX_BYTES = 1024 * 1024;
const KINDS = new Set(["http", "run", "process"]);
const CTRL = /[\u0000-\u0008\u000b-\u001f\u007f]/g;

/**
 * A journal writing to `file` (null: none). `home`: the folder written `~`; `env`: whose secret-named values are
 * filtered; `echo`: where a demo says the error instead (null: nowhere).
 */
export function createErrorLog({ file, home = "", env = process.env, now = () => new Date(), echo = null } = {}) {
  const redact = redactor(env);
  const clean = (s, hide = [], max = 500) => {
    let out = redact(String(s ?? "")).replace(CTRL, " ");
    for (const h of hide) if (typeof h === "string" && h.length >= 4) out = out.split(h).join("•••");
    if (home && home.length > 1) out = out.split(home).join("~");
    return out.trim().slice(0, max);
  };
  /** The first lines of a stack below its message, each cleaned: where it broke, never what it held. */
  const stackOf = (e, hide) => typeof e?.stack !== "string" ? undefined
    : e.stack.split("\n").slice(1).map(l => clean(l, hide, 200)).filter(Boolean).slice(0, 12);

  function write(line) {
    if (!file) { echo?.(`[alta] ${line.kind} error: ${line.route ?? line.executor ?? ""} ${line.message}`.trim()); return; }
    try {
      mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
      try { if (statSync(file).size > ERRORS_MAX_BYTES) renameSync(file, file.replace(/\.jsonl$/, ".1.jsonl")); } catch {}
      appendFileSync(file, JSON.stringify(line) + "\n", { mode: 0o600 });
    } catch {}
  }

  /**
   * One error. `kind`: http | run | process; `error`: what was thrown (or a text); `where`: { method, route, status }
   * or { executor, run, state }; `hide`: a run's own secrets, never written.
   */
  function record(kind, error, where = {}, hide = []) {
    if (!KINDS.has(kind)) return;
    const e = error instanceof Error ? error : null;
    const at = now().toISOString();
    const pick = Object.fromEntries(["method", "route", "status", "executor", "run", "state"]
      .filter(k => where[k] !== undefined && where[k] !== null).map(k => [k, typeof where[k] === "number" ? where[k] : clean(where[k], hide, 120)]));
    const stack = stackOf(e, hide);
    write({ at, kind, ...pick,
      name: clean(e?.name ?? (error === undefined ? "none" : typeof error), hide, 60),
      message: clean(e ? e.message : error === undefined ? "answered without an error" : typeof error === "string" ? error : JSON.stringify(error), hide),
      ...(e?.code !== undefined ? { code: clean(e.code, hide, 60) } : {}),
      ...(stack?.length ? { stack } : {}) });
  }
  return { file, record };
}

// ---------------------------------------------------------------- the server's own journal

let log = createErrorLog({ file: null });
/** Sets the server's journal (server.mjs, when it starts; a test gives its own). */
export function setErrorLog(l) { log = l ?? createErrorLog({ file: null }); }
/** The file of the server's journal, or null. */
export const errorLogFile = () => log.file;
/** The journal's path for a save folder. */
export const errorsFileOf = saveDir => join(saveDir, "logs", "errors.jsonl");

// The request being answered (http.mjs, around a route): its method and route pattern, and whether its error was
// already written, so an answer 500 written by a route's own catch is journaled once, with its error.
const request = new AsyncLocalStorage();
export const withRequest = (info, fn) => request.run({ ...info, logged: false }, fn);

/** An error of the request being answered, answered with `status` (written only from 500 on). */
export function httpError(e, status = 500) {
  const r = request.getStore();
  if (status < 500) return;
  if (r) r.logged = true;
  log.record("http", e, { method: r?.method, route: r?.route ?? "(outside a route)", status });
}
/** An answer 500 that no error was written for (http.mjs `send`): the route and the status, no error. */
export function httpAnswered(status) {
  const r = request.getStore();
  if (status < 500 || r?.logged) return;
  if (r) r.logged = true;
  log.record("http", undefined, { method: r?.method, route: r?.route ?? "(outside a route)", status });
}
/** A run of an executor that failed: thrown (`error`) or its result's `error`. */
export const runError = (error, where, hide) => log.record("run", error, where, hide);
/** An error nothing caught (server.mjs). */
export const processError = e => log.record("process", e);
