// The events of this machine over HTTP (docs/standards/alta-event-0.1.md §6): what a program of a chart or of the
// owner calls to say an event without a command line, and what the SDK's `emit` calls. Behind the server's token and
// exact Host and Origin checks like every route (http.mjs).
//
//   GET  /api/events?name=<name or start>&n=<1..200>&space=<id>   { events: AltaEvent[] }, oldest first, 50 by default
//   GET  /api/events/names                             { events: { <name>: { title, needs, may, chart? } } }
//   POST /api/events    { name, data?, id?, source?, space? }  → 201 { event, sent: boolean | null }
//
// `space` (RFC 0020 §7): the space the event happened in, a field of the envelope; a space no longer in the spaces file
// is refused, and a chart's event of a space only when that chart has an instance there.
//
// A caller says a chart's event, a `custom.` one, or one of the catalog that a program says (`audio.…`). The events
// the engine computes itself (a run's, an agent's, a person's) are never said from outside: 403. The emitter checks
// the rest (an installed chart declares the name, with the facts it lists). `sent` is null where no Inngest is known,
// false when it did not answer now (the event is kept and goes later). A demo keeps nothing and says so: 403.

import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { declaredEvents, E, emit, flush, recent, toInngest } from "../events/emit.mjs";

const NAME = /^[a-z][a-z0-9.-]{0,120}$/;

export default [
  { method: "GET", path: "/api/events", handler: (req, res, url) => {
    const name = url.searchParams.get("name") ?? undefined;
    if (name !== undefined && !NAME.test(name)) return send(res, 400, { error: "name malformed" });
    const space = url.searchParams.get("space") || undefined;
    if (space !== undefined && !/^[a-z][a-z0-9-]{1,31}$/.test(space)) return send(res, 400, { error: "space: a space id" });
    const n = Number(url.searchParams.get("n") ?? 50);
    return send(res, 200, { events: DEMO ? [] : recent({ name, space, limit: Number.isInteger(n) ? Math.max(1, Math.min(200, n)) : 50 }) });
  } },
  { method: "GET", path: "/api/events/names", handler: (req, res) => send(res, 200, { events: { ...E.EVENTS, ...(DEMO ? {} : declaredEvents()) } }) },
  { method: "POST", path: "/api/events", handler: async (req, res) => {
    if (DEMO) return send(res, 403, { error: "a demo says no event" });
    const b = await readBody(req, 32 * 1024);
    if (!b || typeof b !== "object" || Array.isArray(b)) return send(res, 400, { error: "an object: { name, data?, id?, source?, space? }" });
    const extra = Object.keys(b).filter(k => !["name", "data", "id", "source", "space"].includes(k));
    if (extra.length) return send(res, 400, { error: `unknown key: ${extra.join(", ")}` });
    if (E.saidByEngine(b.name)) return send(res, 403, { error: `${b.name} is said by the engine only` });
    const r = emit(b.name, b.data ?? {}, { source: b.source ?? E.chartOfEvent(b.name) ?? "api", ...(b.id !== undefined ? { id: b.id } : {}), ...(b.space !== undefined ? { space: b.space } : {}) });
    if (!r.ok) return send(res, 400, { error: "not an event", problems: r.problems });
    let sent = null;
    if (toInngest()) { try { sent = (await flush()).left === 0; } catch { sent = false; } }
    return send(res, 201, { event: r.event, sent });
  } },
];
