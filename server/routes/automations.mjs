// The automations of the machine's agents (runs-routes-checks, "Automations"; alta-runtime §3.6): what the agents do
// on their own and when, their runs, and the automations the owner makes, in a space or in one of its projects.
// Behind the server's token and exact Host and Origin checks like every route (http.mjs). A page never talks to the
// runtime: the runtime side is the adapter's automation verbs, held by server/automations/store.mjs.
//
//   GET  /api/automations?space=<id>[&project=<id>][&from=<ISO>&to=<ISO>]
//                                   { automations, support: "full" | "none", zone, times? }; `times`: by id, the times
//                                   each automation that is on runs between `from` and `to` (a month apart at most)
//   POST /api/automations { space, agent: { chart, agent }, project?, title, when, text, deliver? }
//                                                         cap ask   201 { automation }
//   GET  /api/automations/<id>[?n=1..100]                 { automation, text?, runs, zone }; 404 when the runtime has none
//   POST /api/automations/<id>/change { title, when, text, deliver?, agent?, project? }
//                                                         cap ask   200 { automation }; 409 for a chart's
//   POST /api/automations/<id>/state { state: "on" | "off" }        200 { automation }
//   POST /api/automations/<id>/run {}                     cap ask   202 {}   started, not waited for
//   POST /api/automations/<id>/remove {}                            200 {}   409 for a chart's
//
// A text is 16000 characters at most and is never logged. In demo (`--demo`) the reads answer from
// content/demo/automations.demo.json (the example space `bakery`) and every write answers 403.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { CAPS, turnedOff } from "../lib/caps.mjs";
import { ROOT } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";

const A = await core("automations/automation.ts");
const { isSpaceId } = await core("spaces/space-id.ts");

export const DEMO_AUTOMATIONS = join(ROOT, "content/demo/automations.demo.json");
const PROJECT = /^[a-z][a-z0-9-]{1,31}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
const ID = /^\/api\/automations\/([A-Za-z0-9_-]{1,200})(?:\/(change|state|run|remove))?$/;
const BODY = 4 * A.MAX_AUTOMATION_TEXT + 4096;

// The store reads nothing until a route asks; a demo never loads it.
let store;
const automations = async () => (store ??= (await import("../automations/index.mjs")).automations);

/**
 * The demo's automations as the routes answer them at `now`: each row with its next time and its last run, its runs
 * dated by the times it ran before. A file with a problem gives none.
 */
export function demoAutomations(file = DEMO_AUTOMATIONS, now = new Date()) {
  let d;
  try { d = JSON.parse(readFileSync(file, "utf8")); } catch { return { space: "", zone: "UTC", entries: [] }; }
  if (A.checkAutomationsDemo(d).length) return { space: "", zone: "UTC", entries: [] };
  const entries = d.automations.map(e => {
    const on = e.automation.state === "on";
    const past = A.timesBefore(e.automation.when, now, e.runs.length, d.zone);
    const runs = e.runs.slice(0, past.length).map((r, i) => ({ at: past[i], ...r }));
    const next = on ? A.times(e.automation.when, now, new Date(now.getTime() + 32 * 24 * 3600 * 1000), { zone: d.zone, max: 1 })[0] : undefined;
    return {
      when: e.automation.when,
      automation: { ...e.automation, ...(next ? { next } : {}), ...(runs[0] ? { lastRun: { at: runs[0].at, status: runs[0].status, ...(runs[0].ms !== undefined ? { ms: runs[0].ms } : {}) } } : {}) },
      ...(e.text ? { text: e.text } : {}), runs,
    };
  });
  return { space: d.space, zone: d.zone, entries };
}

function listQuery(url) {
  const q = url.searchParams;
  const space = q.get("space") ?? "";
  if (!isSpaceId(space)) return { problem: "space: a space id" };
  const project = q.get("project") || undefined;
  if (project !== undefined && !PROJECT.test(project)) return { problem: "project: a project id" };
  const from = q.get("from") || undefined, to = q.get("to") || undefined;
  if ((from === undefined) !== (to === undefined) || (from !== undefined && (!ISO.test(from) || !ISO.test(to) || !(Date.parse(to) > Date.parse(from)) || Date.parse(to) - Date.parse(from) > 32 * 24 * 3600 * 1000)))
    return { problem: "from, to: two ISO times, a month apart at most" };
  return { space, project, from, to };
}

/** @param {{ space?: string, project?: string, from?: string, to?: string }} q */
function demoList({ space, project, from, to }) {
  const d = demoAutomations();
  const mine = d.entries.filter(e => e.automation.space === space && (!project || e.automation.project?.id === project));
  const times = {};
  if (from) for (const e of mine) if (e.automation.state === "on") times[e.automation.id] = A.times(e.when, new Date(from), new Date(to), { zone: d.zone });
  const rows = mine.map(e => e.automation).sort((x, y) => String(x.next ?? "9").localeCompare(String(y.next ?? "9")) || x.title.localeCompare(y.title));
  return { automations: rows, support: "full", zone: d.zone, ...(from ? { times } : {}) };
}

const guarded = fn => async (req, res, url, params) => {
  try { return await fn(req, res, url, params); } catch (e) {
    if (res.headersSent) { res.end(); return undefined; }
    return send(res, e?.status ?? 500, e?.status ? e.body ?? { error: String(e.message ?? "bad request") } : { error: "server error" });
  }
};
const demoOff = res => send(res, 403, { error: "turned off", demo: true });

export default [
  { method: "GET", path: "/api/automations", handler: guarded(async (req, res, url) => {
    const q = listQuery(url);
    if (q.problem !== undefined) return send(res, 400, { error: q.problem });
    if (DEMO) return send(res, 200, demoList(q));
    return send(res, 200, await (await automations()).list(q));
  }) },
  { method: "POST", path: "/api/automations", cap: "ask", handler: guarded(async (req, res) => {
    if (DEMO) return demoOff(res);
    const b = await readBody(req, BODY);
    if (!isSpaceId(b.space)) return send(res, 400, { error: "space: a space id" });
    return send(res, 201, await (await automations()).create(b));
  }) },
  { method: "GET", path: "/api/automations/", prefix: true, handler: guarded(async (req, res, url) => {
    const m = ID.exec(url.pathname);
    if (!m || m[2] !== undefined) return send(res, 404, { error: "not found" });
    const n = url.searchParams.get("n") === null ? 20 : Number(url.searchParams.get("n"));
    if (!Number.isInteger(n) || n < 1 || n > A.MAX_RUNS) return send(res, 400, { error: `n: 1 to ${A.MAX_RUNS}` });
    if (DEMO) {
      const d = demoAutomations();
      const e = d.entries.find(x => x.automation.id === m[1]);
      if (!e) return send(res, 404, { error: "no such automation" });
      return send(res, 200, { automation: e.automation, ...(e.text ? { text: e.text } : {}), runs: e.runs.slice(0, n), zone: d.zone });
    }
    return send(res, 200, await (await automations()).get(m[1], n));
  }) },
  { method: "POST", path: "/api/automations/", prefix: true, handler: guarded(async (req, res, url) => {
    const m = ID.exec(url.pathname);
    if (!m || m[2] === undefined) return send(res, 404, { error: "not found" });
    // Changing an automation and running it send words to an agent; turning it on or off and removing it send none.
    if ((m[2] === "change" || m[2] === "run") && !CAPS.ask) return send(res, 403, turnedOff("ask"));
    if (DEMO) return demoOff(res);
    const b = await readBody(req, BODY);
    const st = await automations();
    if (m[2] === "change") return send(res, 200, await st.change(m[1], b));
    if (m[2] === "state") return send(res, 200, await st.turn(m[1], b.state));
    if (m[2] === "run") return send(res, 202, await st.run(m[1]));
    return send(res, 200, await st.remove(m[1]));
  }) },
];
