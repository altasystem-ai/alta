// Events of the machine (docs/standards/alta-event-0.1.md): said once, kept in a journal, and given to Inngest where
// it is installed, so that a flow may start on them (alta-flow-0.1 §3.1) and Inngest's own interface shows them.
//
//   <events home>/events.jsonl     the journal: one event per line, newest last, 0600; turned over at 4 MB (one
//                                  older file is kept, events.1.jsonl)
//   <events home>/outbox/<id>.json an event Inngest has not taken yet: written before the send, removed after it; what
//                                  is left (Inngest was down, the command ended first) is sent at the next emit and by
//                                  the worker, oldest first. Older than seven days: dropped.
// <events home> is ALTA_EVENTS_HOME, else ~/.local/state/alta/events; with ALTA_FLOWS_HOME set to another place than
// the machine's own flows home (a test, a second set of flows), <ALTA_FLOWS_HOME>/events.
// ALTA_EVENTS=0 turns the whole thing off. Nothing here throws into its caller: an event that cannot be said never
// stops the work it tells of. An event holds no words of a message and no secret (core/events/events.ts checks its
// shape; what it is given is the caller's to keep plain).

import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { core } from "../lib/core.mjs";
import { inngestInstalled, sendEvent } from "../flows/inngest.mjs";
import { instances, MACHINE, release } from "../lib/charts.mjs";
import { listSpaces } from "../spaces/paths.mjs";
import { releaseChart } from "../lib/release-folder.mjs";

const E = await core("events/events.ts");
export { E };

export function eventsHome() {
  if (process.env.ALTA_EVENTS_HOME) return process.env.ALTA_EVENTS_HOME;
  const state = join(process.env.ALTA_USER_HOME ?? homedir(), ".local/state/alta");
  const flows = process.env.ALTA_FLOWS_HOME;
  // The worker names the flows home of the machine in its environment: that is still the machine's one journal.
  return !flows || resolve(flows) === join(state, "flows") ? join(state, "events") : join(flows, "events");
}
export const journalPath = () => join(eventsHome(), "events.jsonl");
const outboxDir = () => join(eventsHome(), "outbox");
const MAX_JOURNAL = 4 * 1024 * 1024;
const MAX_OUTBOX = 2000;
const KEEP_MS = 7 * 24 * 3600 * 1000;
/** The name Inngest knows an event by: `alta/<name>`. */
export const inngestName = name => `alta/${name}`;

const off = () => process.env.ALTA_EVENTS === "0";
/** Are events given to Inngest from this process? Where the module is installed, or the environment names a server. */
export const toInngest = () => !off() && (inngestInstalled() || !!process.env.INNGEST_EVENT_KEY || !!process.env.INNGEST_DEV);

/**
 * The events the charts installed on this machine declare (alta-chart-extensions-0.2 §9, `events`), by full name
 * `chart.<chart id>.<name>`: read from each installed chart's own file. A chart that is not installed declares nothing.
 */
export function declaredEvents() {
  const out = {};
  try {
    for (const { id, scope } of instances()) {
      const r = release(id, scope);
      const chart = releaseChart(r);
      if (chart?.id === id) Object.assign(out, E.declaredBy(chart));
    }
  } catch { /* the instances cannot be read: no chart declares */ }
  return out;
}

export const newEventId = (now = new Date()) => `evt-${now.toISOString().slice(0, 10).replace(/-/g, "")}-${randomBytes(8).toString("hex")}`;
const fileOf = id => join(outboxDir(), `${id.replace(/[^A-Za-z0-9._-]/g, "_")}.json`);

/**
 * Says an event. Returns `{ ok: true, event }`, or `{ ok: false, problems }` when it is not one (nothing is kept).
 * `id`: give one when the same fact may be said twice (a retry), so that it counts once.
 */
/**
 * What the machine holds of its spaces, for the space of an event (RFC 0020 §7): the spaces of the spaces file and the
 * instances `<space>/<chart>`.
 */
export function eventScope() {
  return { spaces: listSpaces().map(x => x.id), instances: instances().filter(x => x.scope !== MACHINE).map(x => `${x.scope}/${x.id}`) };
}

/**
 * @param {string} name
 * @param {object} [data]
 * @param {{ source?: string, id?: string, at?: string, space?: string }} [opts]
 */
export function emit(name, data = {}, { source = "alta", id, at, space } = {}) {
  // `space`: the space it happened in (RFC 0020 §7), set by the emitter from the run, the token or the caller; absent:
  // the machine scope. Never a fact of `data`.
  const event = { schema: E.EVENT_SCHEMA, id: id ?? newEventId(), name, at: at ?? new Date().toISOString(), source, ...(space !== undefined && space !== null ? { space } : {}), data };
  // A chart's event is one an installed chart declares, with the facts it lists; nothing else adds a name.
  const problems = E.checkEvent(event, E.isChartEvent(name) ? declaredEvents() : undefined, event.space !== undefined ? eventScope() : undefined);
  if (problems.length) return { ok: false, problems };
  if (off()) return { ok: true, event, kept: false };
  try {
    mkdirSync(eventsHome(), { recursive: true, mode: 0o700 });
    const journal = journalPath();
    try { if (statSync(journal).size > MAX_JOURNAL) renameSync(journal, join(eventsHome(), "events.1.jsonl")); } catch { /* no journal yet: nothing to rotate */ }
    appendFileSync(journal, JSON.stringify(event) + "\n", { mode: 0o600 });
    if (toInngest()) {
      mkdirSync(outboxDir(), { recursive: true, mode: 0o700 });
      writeFileSync(fileOf(event.id), JSON.stringify(event), { mode: 0o600 });
      flush().catch(() => {});
    }
  } catch (e) { return { ok: true, event, kept: false, error: String(e?.message ?? e) }; }
  return { ok: true, event, kept: true };
}

/**
 * Says several events of one source; never throws (the engine's own events: a run never waits on them).
 * @param {any[]} events
 * @param {string} source
 * @param {{ space?: string }} [opts]
 */
export function emitAll(events, source, { space } = {}) {
  for (const e of events) try { emit(e.name, e.data, { source, id: e.id, at: e.at, space: e.space ?? space }); } catch { /* an event never stops its source */ }
}

let flushing = null;
/**
 * Gives Inngest what the outbox holds, oldest first; stops when it does not answer (tried again later). One event it
 * refuses by itself waits aside, and the next ones go on.
 * Returns how many were sent and how many wait. One at a time per process; two processes may send the same event, and
 * Inngest keeps one (the event's id).
 */
export function flush() {
  if (flushing) return flushing;
  flushing = (async () => {
    let sent = 0, left = 0;
    try {
      const dir = outboxDir();
      if (!existsSync(dir) || !toInngest()) return { sent, left };
      const files = readdirSync(dir).filter(f => f.endsWith(".json")).map(f => { try { return { f, t: statSync(join(dir, f)).mtimeMs }; } catch { return null; } }).filter(Boolean).sort((a, b) => a.t - b.t);
      const now = Date.now();
      let down = false;
      for (const [i, { f, t }] of files.entries()) {
        const path = join(dir, f);
        if (now - t > KEEP_MS || files.length - i > MAX_OUTBOX) { rmSync(path, { force: true }); continue; }
        if (down) { left++; continue; }
        let event;
        try { event = JSON.parse(readFileSync(path, "utf8")); } catch { continue; }   // gone (another process sent it) or being written
        try {
          // Inngest receives `space` beside `source` (a flow of a space hears only its space's events, RFC 0020 §7).
          await sendEvent(inngestName(event.name), { ...event.data, source: event.source, ...(event.space ? { space: event.space } : {}) }, { id: event.id, ts: Date.parse(event.at) });
          rmSync(path, { force: true });
          sent++;
        } catch (e) { if (!e?.refused) down = true; left++; }   // one it refuses never holds the others back
      }
    } catch { /* no outbox yet: nothing to send */ }
    return { sent, left };
  })().finally(() => { flushing = null; });
  return flushing;
}

/**
 * The latest events of the journal, newest last: `{ name?, limit?, space? }` (`space`: of that space only).
 * @param {{ name?: string, limit?: number, space?: string }} [opts]
 */
export function recent({ name, limit = 50, space } = {}) {
  const out = [];
  for (const file of [join(eventsHome(), "events.1.jsonl"), journalPath()]) {
    let text;
    try { text = readFileSync(file, "utf8"); } catch { continue; }
    for (const line of text.split("\n")) {
      if (!line) continue;
      try { const e = JSON.parse(line); if ((!name || e.name === name || e.name.startsWith(`${name}.`)) && (!space || e.space === space)) out.push(e); } catch { /* a line that is not JSON is skipped */ }
    }
  }
  return out.slice(-Math.max(1, Math.min(1000, limit)));
}
