// The owner's telemetry answer (docs/oss/TELEMETRY.md): off until answered. No capability: the page is the owner's.
//
//   GET  /api/telemetry          { answered, answer: "yes"|"no"|null, enabled, reason }
//   POST /api/telemetry          { answer: "yes"|"no" } → the same
//   POST /api/telemetry/event    { event: "quest.completed" } → { ok, sent, reason }   only the page's own events;
//                                any other field is dropped, never a quest id
//
// In demo (`--demo`), 403 { error: "turned off", demo: true }: the answer is the real machine's, and nothing is counted.

import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { count, PAGE_EVENTS, setTelemetry, telemetryStatus } from "../lib/telemetry.mjs";

const guarded = h => (req, res) => (DEMO ? send(res, 403, { error: "turned off", demo: true }) : h(req, res));

export default [
  { method: "GET", path: "/api/telemetry", handler: guarded((req, res) => send(res, 200, telemetryStatus())) },
  {
    method: "POST", path: "/api/telemetry", handler: guarded(async (req, res) => {
      const b = await readBody(req);
      if (b?.answer !== "yes" && b?.answer !== "no") return send(res, 400, { error: "answer: yes or no" });
      return send(res, 200, setTelemetry(b.answer));
    }),
  },
  {
    method: "POST", path: "/api/telemetry/event", handler: guarded(async (req, res) => {
      const b = await readBody(req);
      if (!PAGE_EVENTS.includes(b?.event)) return send(res, 400, { error: `event: one of ${PAGE_EVENTS.join(", ")}` });
      const r = await count(b.event, {});
      return send(res, 200, { ok: true, sent: r.sent, reason: r.reason });
    }),
  },
];
