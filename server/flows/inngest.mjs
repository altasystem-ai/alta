// Talking to an Inngest server from the command line and the API (docs/standards/alta-flow-0.1.md §8.2): the events
// that start, answer and cancel a run, whether the server answers, and the links into its own interface. The run itself
// moves in the worker (runners/inngest/); nothing here moves it.
//
//   INNGEST_BASE_URL     the Inngest server (default http://127.0.0.1:8288, the address of `inngest dev`)
//   INNGEST_EVENT_KEY    the event key (default `dev`)
//   INNGEST_SIGNING_KEY  the signing key, to read Inngest's own id of a run
//   ALTA_INNGEST_TIMEOUT how long a send waits for Inngest's answer, in seconds (default 20)
// On a machine where the module `flows-inngest` is installed, the three are in <flows home>/inngest.env (0600, written
// by its install): the environment wins, then that file, then the defaults of `inngest dev`.

import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { flowsHome } from "./store.mjs";

export const INNGEST_ENV_KEYS = ["INNGEST_BASE_URL", "INNGEST_EVENT_KEY", "INNGEST_SIGNING_KEY"];
export const inngestEnvPath = () => join(flowsHome(), "inngest.env");

let fileSeen = { path: "", mtimeMs: -1, values: {} };
/** The settings the module wrote (`KEY=value` lines, only the three names above); {} when there is no such file. */
export function inngestEnvFile() {
  const path = inngestEnvPath();
  let mtimeMs;
  try { mtimeMs = statSync(path).mtimeMs; } catch { return (fileSeen = { path, mtimeMs: -1, values: {} }).values; }
  if (fileSeen.path === path && fileSeen.mtimeMs === mtimeMs) return fileSeen.values;
  const values = {};
  try {
    for (const line of readFileSync(path, "utf8").split("\n")) {
      const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
      if (m && INNGEST_ENV_KEYS.includes(m[1]) && m[2]) values[m[1]] = m[2];
    }
  } catch { /* unreadable: the settings read so far */ }
  return (fileSeen = { path, mtimeMs, values }).values;
}
const setting = name => process.env[name] || inngestEnvFile()[name];

/** Is Inngest installed on this machine (the module's settings are there)? */
export const inngestInstalled = () => !!inngestEnvFile().INNGEST_EVENT_KEY;

export const inngestBase = () => String(setting("INNGEST_BASE_URL") ?? "http://127.0.0.1:8288").replace(/\/+$/, "");

/**
 * How long a send waits for Inngest's answer, in ms. A busy Inngest can take several seconds to take an event: a wait
 * shorter than its answer leaves the event unsent on our side while Inngest may still have it.
 */
export const sendTimeoutMs = () => {
  const s = Number(process.env.ALTA_INNGEST_TIMEOUT);
  return Math.round(1000 * (Number.isFinite(s) && s > 0 ? Math.min(120, Math.max(0.05, s)) : 20));
};

/**
 * Sends an event; throws with Inngest's answer when it refuses. Returns the ids Inngest gave the event(s).
 * @param {string} name
 * @param {any} data
 * @param {{ id?: string, ts?: number }} [opts]
 * @returns {Promise<string[]>}
 */
export async function sendEvent(name, data, { id, ts } = {}) {
  const key = setting("INNGEST_EVENT_KEY") ?? "dev";
  // `id`: Inngest keeps one event per id (a send tried twice counts once); `ts`: when it happened, in ms.
  const body = { name, data, ...(id ? { id } : {}), ...(Number.isFinite(ts) ? { ts } : {}) };
  let r;
  try { r = await fetch(`${inngestBase()}/e/${encodeURIComponent(key)}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(sendTimeoutMs()) }); }
  catch (e) { throw new Error(`Inngest at ${inngestBase()} does not answer (${String(e?.cause?.code ?? e?.message ?? e)}): start it again (systemctl --user status alta-inngest on a Linux server)`, { cause: e }); }
  // `refused`: this event itself is not one Inngest takes (too big, not of its form); another one may pass.
  if (!r.ok) throw Object.assign(new Error(`Inngest refused the event ${name}: ${r.status} ${(await r.text()).slice(0, 300)}`), { refused: r.status === 400 || r.status === 413 });
  try { return /** @type {any} */ (await r.json())?.ids ?? []; } catch { return []; }
}

/** The worker's own address (runners/inngest/worker.mjs): 127.0.0.1, its port from ALTA_FLOW_WORKER_PORT (3939). */
export const workerBase = () => `http://127.0.0.1:${Number(process.env.ALTA_FLOW_WORKER_PORT ?? 3939)}`;

/**
 * Why a run of this flow cannot start on Inngest now, or null. Inngest starts nothing for an event no function
 * answers, and does not start it later: a flow added or approved a moment ago is served a few seconds after, so this
 * waits for the worker to say it serves it (`waitMs`, ALTA_FLOW_SERVED_WAIT seconds, 15), then says why not. A worker
 * that does not answer is not a reason: Inngest keeps the run for a function it knows and calls the worker again.
 */
export async function notServed(flowId, { waitMs = Math.max(0, Number(process.env.ALTA_FLOW_SERVED_WAIT ?? 15)) * 1000, everyMs = 500, now = Date.now } = {}) {
  const until = now() + waitMs;
  for (;;) {
    let flows;
    try {
      const r = await fetch(`${workerBase()}/health`, { signal: AbortSignal.timeout(1500) });
      const j = r.ok ? /** @type {any} */ (await r.json()) : null;
      if (j?.worker !== "alta-flows" || !Array.isArray(j.flows)) return null;
      flows = j.flows;
    } catch { return null; }
    if (flows.includes(flowId)) return null;
    if (now() >= until) return `the worker does not serve the flow ${flowId}: it serves a flow that is valid and approved as it is now, a few seconds after it is added (alta flow list, alta flow approve ${flowId})`;
    await new Promise(res => setTimeout(res, everyMs));
  }
}

let seen = { at: 0, ok: false, base: "" };
/** Does the Inngest server answer? A short request, remembered 10 s. */
export async function inngestAvailable({ now = Date.now(), timeoutMs = 600 } = {}) {
  const base = inngestBase();
  if (seen.base === base && now - seen.at < 10_000) return seen.ok;
  let ok;
  try { const r = await fetch(`${base}/`, { signal: AbortSignal.timeout(timeoutMs) }); ok = r.status < 500; } catch { ok = false; }
  seen = { at: now, ok, base };
  return ok;
}

/** The engine a run starts on when none is asked: Inngest on a machine where it is installed and answers, else local. */
export async function defaultEngine() {
  return inngestInstalled() && await inngestAvailable() ? "inngest" : "local";
}

/** Inngest's own id of the run an event started (its REST API, `GET /v1/events/<id>/runs`), or null when not known yet. */
export async function inngestRunOf(eventId, { timeoutMs = 1500 } = {}) {
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(String(eventId ?? ""))) return null;
  try {
    const key = setting("INNGEST_SIGNING_KEY");
    const r = await fetch(`${inngestBase()}/v1/events/${eventId}/runs`, { headers: key ? { authorization: `Bearer ${key}` } : {}, signal: AbortSignal.timeout(timeoutMs) });
    if (!r.ok) return null;
    const id = /** @type {any} */ (await r.json())?.data?.[0]?.run_id;
    return typeof id === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(id) ? id : null;
  } catch { return null; }
}

/** The runs an event started, as Inngest says them ({ id, status }: Running, Completed, Failed, Cancelled…), or null
 *  when Inngest does not answer. */
export async function inngestRunsOf(eventId, { timeoutMs = 3000 } = {}) {
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(String(eventId ?? ""))) return null;
  try {
    const key = setting("INNGEST_SIGNING_KEY");
    const r = await fetch(`${inngestBase()}/v1/events/${eventId}/runs`, { headers: key ? { authorization: `Bearer ${key}` } : {}, signal: AbortSignal.timeout(timeoutMs) });
    if (!r.ok) return null;
    const data = /** @type {any} */ (await r.json())?.data;
    if (!Array.isArray(data)) return null;
    const runs = data.map(x => ({ id: String(x?.run_id ?? ""), status: String(x?.status ?? ""), endedAt: x?.ended_at ?? null }));
    // `inngest start` 1.53 lists a run that still goes on as "Completed" here, with no end: the run itself says.
    for (const x of runs) {
      if (x.endedAt) continue;
      if (!/^[A-Za-z0-9_-]{6,64}$/.test(x.id)) { x.status = "Running"; continue; }
      const one = await fetch(`${inngestBase()}/v1/runs/${x.id}`, { headers: key ? { authorization: `Bearer ${key}` } : {}, signal: AbortSignal.timeout(timeoutMs) });
      if (!one.ok) return null;
      const d = /** @type {any} */ (await one.json())?.data;
      x.endedAt = d?.ended_at ?? null;
      x.status = String(d?.status ?? "Running");
      if (!x.endedAt && x.status === "Completed") x.status = "Running";   // completed with no end: not ended
    }
    return runs;
  } catch { return null; }
}

// Inngest's own interface (checked on `inngest dev` 1.53): `/runs?showAllRuns=true` lists every run (plain `/runs`
// shows a start page while no function was invoked from it), `last=30d` widens its default window of one day,
// `search` takes an expression on the start event, `/run?runID=<id>` shows one run with its trace.

/** The base of Inngest's own interface: its runs, newest first. */
export const inngestDashboard = () => `${inngestBase()}/runs?showAllRuns=true`;

/**
 * The page of Inngest's own interface for a run: the run itself (`/run?runID=<Inngest's id>`) when its id is known,
 * else the runs of the last 30 days whose start event names this run (`event.data.run == "<run id>"`).
 */
export function inngestRunPage(runId, inngestRunId) {
  if (inngestRunId) return `${inngestBase()}/run?runID=${encodeURIComponent(inngestRunId)}`;
  return `${inngestBase()}/runs?showAllRuns=true&last=30d&search=${encodeURIComponent(`event.data.run == "${runId}"`)}`;
}
