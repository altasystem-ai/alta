// The activity of a space, and the cap of messages to its agents (docs/standards/alta-activity-0.1.md §5, RFC 0034).
// Behind the server's token and exact Host and Origin checks like every route (http.mjs). The document is the
// engine's (server/activity/activity.mjs over the machine's events); a page shows it and counts nothing.
//
//   GET  /api/activity[?space=<id>][&day=YYYY-MM-DD]   alta.activity/0.1 of a space (absent: the machine scope) on a day
//                                                      of the owner (absent: today); 404 { reason: "NoSpace" } for a
//                                                      space the machine does not have
//   GET  /api/activity/cap                             { cap: { perAgent, perSpace }, problems }
//   POST /api/activity/cap { perAgent?, perSpace? }    writes [activity] of system.toml, nothing else of the file
//
// In demo (`--demo`), the document is built from content/demo/activity.demo.json (the events of the example space
// `bakery` on one day) and writing the cap answers 403.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { ROOT } from "../lib/paths.mjs";
import { listSpaces } from "../spaces/paths.mjs";
import { releaseInstances } from "../threads/index.mjs";
import { A, activityOf, ownerTz, readCap, writeCap } from "../activity/activity.mjs";

export const DEMO_ACTIVITY = join(ROOT, "content/demo/activity.demo.json");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const SPACE = /^[a-z][a-z0-9-]{1,31}$/;

/**
 * The demo's document: the events of the demo file, on its day, its team shown.
 * @param {{ space?: string, day?: string }} [q]
 * @param {string} [file]
 */
export function demoActivity({ space, day } = {}, file = DEMO_ACTIVITY) {
  let d;
  try { d = JSON.parse(readFileSync(file, "utf8")); } catch { d = { day: "2026-01-01", tz: "UTC", teams: {}, events: [] }; }
  return A.buildActivity(d.events ?? [], { space, day: day ?? d.day, tz: d.tz ?? "UTC", at: `${d.day}T18:00:00.000Z`, team: space ? d.teams?.[space] ?? [] : [] });
}

export default [
  { method: "GET", path: "/api/activity", handler: (req, res, url) => {
    const space = url.searchParams.get("space") || undefined;
    const day = url.searchParams.get("day") || undefined;
    if (space !== undefined && !SPACE.test(space)) return send(res, 400, { error: "space: a space id" });
    if (day !== undefined && (!DAY.test(day) || !Number.isFinite(Date.parse(`${day}T00:00:00Z`)))) return send(res, 400, { error: "day: YYYY-MM-DD" });
    if (DEMO) return send(res, 200, demoActivity({ space, day }));
    if (space !== undefined && !listSpaces().some(s => s.id === space)) return send(res, 404, { error: `no space ${space}`, reason: "NoSpace" });
    const team = space ? releaseInstances()(space).flatMap(i => i.agents.map(a => `${i.chart}/${a.id}`)) : [];
    return send(res, 200, activityOf({ space, day, tz: ownerTz(), team }));
  } },
  { method: "GET", path: "/api/activity/cap", handler: (req, res) => {
    const { settings, problems } = DEMO ? { settings: A.capSettings(), problems: [] } : readCap();
    return send(res, 200, { cap: settings, problems });
  } },
  { method: "POST", path: "/api/activity/cap", handler: async (req, res) => {
    if (DEMO) return send(res, 403, { error: "turned off", demo: true });
    const b = await readBody(req, 4 * 1024);
    const r = writeCap(b && typeof b === "object" && !Array.isArray(b) ? b : null);
    if (r.problems) return send(res, 400, { error: "bad input", problems: r.problems });
    return send(res, 200, { cap: r.settings });
  } },
];
