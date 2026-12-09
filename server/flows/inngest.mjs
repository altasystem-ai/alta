// Talking to an Inngest server from the command line and the API (docs/standards/alta-flow-0.1.md §8.2): the events
// that start, answer and cancel a run, whether the server answers, and the links into its own interface. The run itself
// moves in the worker (runners/inngest/); nothing here moves it.
//
//   INNGEST_BASE_URL   the Inngest server (default http://127.0.0.1:8288, the address of `inngest dev`)
//   INNGEST_EVENT_KEY  the event key (default `dev`)

export const inngestBase = () => String(process.env.INNGEST_BASE_URL ?? "http://127.0.0.1:8288").replace(/\/+$/, "");

/** Sends an event; throws with Inngest's answer when it refuses. Returns the ids Inngest gave the event(s). */
export async function sendEvent(name, data) {
  const key = process.env.INNGEST_EVENT_KEY ?? "dev";
  const r = await fetch(`${inngestBase()}/e/${encodeURIComponent(key)}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, data }), signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error(`Inngest refused the event ${name}: ${r.status} ${(await r.text()).slice(0, 300)}`);
  try { return (await r.json())?.ids ?? []; } catch { return []; }
}

let seen = { at: 0, ok: false };
/** Does the Inngest server answer? A short request, remembered 10 s. */
export async function inngestAvailable({ now = Date.now(), timeoutMs = 600 } = {}) {
  if (now - seen.at < 10_000) return seen.ok;
  let ok = false;
  try { const r = await fetch(`${inngestBase()}/`, { signal: AbortSignal.timeout(timeoutMs) }); ok = r.status < 500; } catch { ok = false; }
  seen = { at: now, ok };
  return ok;
}

/** Inngest's own id of the run an event started (its REST API, `GET /v1/events/<id>/runs`), or null when not known yet. */
export async function inngestRunOf(eventId, { timeoutMs = 1500 } = {}) {
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(String(eventId ?? ""))) return null;
  try {
    const key = process.env.INNGEST_SIGNING_KEY;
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
