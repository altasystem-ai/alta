// Talking to an Inngest server from the command line and the API (docs/standards/alta-flow-0.1.md §8.2): the events
// that start, answer and cancel a run, whether the server answers, and the links into its own interface. The run itself
// moves in the worker (runners/inngest/); nothing here moves it.
//
//   INNGEST_BASE_URL     the Inngest server (default http://127.0.0.1:8288, the address of `inngest dev`)
//   INNGEST_EVENT_KEY    the event key (default `dev`)
//   INNGEST_SIGNING_KEY  the signing key, to read Inngest's own id of a run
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
  } catch {}
  return (fileSeen = { path, mtimeMs, values }).values;
}
const setting = name => process.env[name] || inngestEnvFile()[name];

/** Is Inngest installed on this machine (the module's settings are there)? */
export const inngestInstalled = () => !!inngestEnvFile().INNGEST_EVENT_KEY;

export const inngestBase = () => String(setting("INNGEST_BASE_URL") ?? "http://127.0.0.1:8288").replace(/\/+$/, "");

/** Sends an event; throws with Inngest's answer when it refuses. Returns the ids Inngest gave the event(s). */
export async function sendEvent(name, data) {
  const key = setting("INNGEST_EVENT_KEY") ?? "dev";
  const r = await fetch(`${inngestBase()}/e/${encodeURIComponent(key)}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, data }), signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error(`Inngest refused the event ${name}: ${r.status} ${(await r.text()).slice(0, 300)}`);
  try { return (await r.json())?.ids ?? []; } catch { return []; }
}

let seen = { at: 0, ok: false, base: "" };
/** Does the Inngest server answer? A short request, remembered 10 s. */
export async function inngestAvailable({ now = Date.now(), timeoutMs = 600 } = {}) {
  const base = inngestBase();
  if (seen.base === base && now - seen.at < 10_000) return seen.ok;
  let ok = false;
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
    const id = (await r.json())?.data?.[0]?.run_id;
    return typeof id === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(id) ? id : null;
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
