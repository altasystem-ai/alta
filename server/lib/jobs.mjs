// Work a run leaves going in the background (setup.base: the install goes on for up to an hour after its run has
// answered; model.pull: a download). The run's result names the job by a random id (`job`, never a path or a pid);
// every view of the run reads its state here (server/runs/engine.mjs): `running` while it goes, then how it ended. The
// page follows it and checks the step's proof the moment it ends, or shows the failure.
//
// Each job is also kept on disk, ~/.local/state/alta/jobs/<id>.json (mode 600: { id, state, startedAt, endedAt?,
// error?, server }), so a server that restarts knows it: a job that was `running` under another server process is
// `unknown` (the condition Unknown / JobLost of docs/standards/alta-chart-extensions-0.2.md §14), then its proof is read again.
// Never a secret, never an argument. At most MAX_JOBS files are kept (the oldest go to the archive, never deleted),
// and a job of this server that still runs is never one of those that leave.

import { randomBytes } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "./paths.mjs";

const JOBS = new Map();
const MAX_JOBS = 20;
const ID = /^[A-Za-z0-9_-]{12}$/;
/** This server process: a job started by another one was lost at a restart. */
const SERVER = `${process.pid}-${randomBytes(4).toString("hex")}`;
const dir = () => join(HOME, ".local/state/alta/jobs");

function save(id, rec) {
  try {
    mkdirSync(dir(), { recursive: true, mode: 0o700 });
    const tmp = join(dir(), `.${id}.${randomBytes(3).toString("hex")}`);
    writeFileSync(tmp, JSON.stringify(rec), { mode: 0o600 });
    renameSync(tmp, join(dir(), `${id}.json`));
  } catch { /* best effort: the job itself goes on */ }
}

function prune() {
  try {
    const files = readdirSync(dir()).filter(f => f.endsWith(".json")).map(f => ({ f, t: statSync(join(dir(), f)).mtimeMs })).sort((a, b) => a.t - b.t);
    const old = files.filter(({ f }) => !JOBS.get(f.slice(0, -5))?.running).slice(0, Math.max(0, files.length - MAX_JOBS));
    if (!old.length) return;
    const to = join(HOME, ".local/share/archive", new Date().toISOString().slice(0, 10), "alta-jobs");
    mkdirSync(to, { recursive: true, mode: 0o700 });
    for (const { f } of old) renameSync(join(dir(), f), join(to, f));
  } catch { /* best effort: old records are tried again next time */ }
}

/** A new job, running. `end(ok, error?)` says how it ended (once). */
export function startJob() {
  const id = randomBytes(9).toString("base64url");
  const j = { running: true, ok: undefined, error: undefined, waiters: [] };
  const rec = { id, state: "running", startedAt: new Date().toISOString(), server: SERVER };
  JOBS.set(id, j);
  const ended = [...JOBS].filter(([, x]) => !x.running).map(([k]) => k);
  for (const k of ended.slice(0, Math.max(0, JOBS.size - MAX_JOBS))) JOBS.delete(k);
  save(id, rec);
  prune();
  return {
    id,
    end(ok, error) {
      if (!j.running) return;
      j.running = false; j.ok = !!ok;
      if (!ok && error) j.error = String(error).slice(0, 300);
      save(id, { ...rec, state: j.ok ? "done" : "failed", endedAt: new Date().toISOString(), ...(j.error ? { error: j.error } : {}) });
      for (const w of j.waiters.splice(0)) w(jobState(id));
    },
  };
}

/** A job read from disk: { state: running|done|failed|unknown, startedAt, endedAt?, error? }, or undefined. */
export function jobRecord(id) {
  if (!ID.test(String(id ?? ""))) return undefined;
  let r;
  try { r = JSON.parse(readFileSync(join(dir(), `${id}.json`), "utf8")); } catch { return undefined; }
  if (r?.id !== id) return undefined;
  const state = r.state === "running" && r.server !== SERVER ? "unknown" : ["running", "done", "failed"].includes(r.state) ? r.state : "unknown";
  return { state, startedAt: r.startedAt, ...(r.endedAt ? { endedAt: r.endedAt } : {}), ...(r.error ? { error: String(r.error).slice(0, 300) } : {}) };
}

/**
 * `{ running }`, then `{ running: false, ok, error? }`; `{ running: false, lost: true }` for a job a restart lost;
 * undefined for a job this machine does not know.
 */
export function jobState(id) {
  const j = JOBS.get(String(id ?? ""));
  if (j) return j.running ? { running: true } : { running: false, ok: j.ok, ...(j.error ? { error: j.error } : {}) };
  const r = jobRecord(id);
  if (!r) return undefined;
  if (r.state === "unknown") return { running: false, lost: true };
  if (r.state === "running") return { running: true };
  return { running: false, ok: r.state === "done", ...(r.error ? { error: r.error } : {}) };
}

/**
 * Every job this process started is over. A process that is about to exit waits for it: the program of a job is its
 * child, and a download cut there would start from nothing again.
 */
export async function allJobsEnded() { await Promise.all([...JOBS.keys()].map(whenJobEnds)); }

/** Is the server process that wrote this record still there? (A machine that stopped leaves its jobs `running`.) */
export function jobAlive(record) {
  const pid = Number(String(record?.server ?? "").split("-")[0]);
  if (!Number.isInteger(pid) || pid <= 1) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; }
}

/**
 * The end of a job: resolves with its jobState once it is no longer running (at once when it already ended, or was
 * lost); undefined for a job this machine does not know. Only a job of this server process can still be waited for.
 */
export function whenJobEnds(id) {
  const now = jobState(id);
  if (!now || !now.running) return Promise.resolve(now);
  const j = JOBS.get(String(id));
  if (!j) return Promise.resolve({ running: false, lost: true });
  return new Promise(res => j.waiters.push(res));
}
