// The owner's queue of decisions and the standing agreements (docs/standards/alta-decisions-0.1.md §7; RFC 0022 §7).
// Behind the server's token and exact Host and Origin checks like every route (http.mjs).
//
//   GET  /api/decisions[?space=<id>]           the queue as last written (server/decisions/build.mjs), filtered by
//                                              space by the server; 404 { reason: "NoQueue" } before the first build.
//                                              A file that fails the standard (written by an earlier version, or
//                                              damaged) is never served: the queue is built again now and that build
//                                              served; 503 { reason: "QueueInvalid", problems } when no build makes one
//   POST /api/decisions/later { id, until }    puts an open item aside, 7 days at most; 404 for an item not open
//   POST /api/decisions/notify { perDay?, quiet?, gap? }   writes [notify] of system.toml, nothing else of the file
//   GET  /api/agreements                       { paused, agreements: [{ …Agreement, used, void?, ended? }], problems? }
//   GET  /api/agreements/offer?chart=&flow=&step=[&space=]   { digest?, problems }: what a give sends back, and why not
//   POST /api/agreements/give { space?, chart, flow, step, limits, until, digest }   capability flows
//   POST /api/agreements/revoke { id }, /pause, /resume                              never a capability
//
// Answers keep their own routes (the flows API, the runs' plan cards, the profile of a space). In demo (`--demo`), the
// queue is content/demo/decisions.demo.json and every action is turned off.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { ROOT } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";
import { buildNow, exclusive, queueSoon, readQueue, Q } from "../decisions/build.mjs";
import { agreementsView, give, offerOf, revoke, setPaused } from "../decisions/agreements.mjs";
import { writeNotify } from "../decisions/notify.mjs";
import { queuePath, writePrivate } from "../decisions/store.mjs";

const SID = await core("spaces/space-id.ts");
export const DEMO_DECISIONS = join(ROOT, "content/demo/decisions.demo.json");

const off = res => send(res, 403, { error: "turned off", demo: true });
const bad = (res, problems) => send(res, 400, { error: "bad input", problems });
const demoQueue = () => { try { return JSON.parse(readFileSync(DEMO_DECISIONS, "utf8")); } catch { return null; } };

/**
 * The queue to serve: the file as written when it passes the standard (alta-decisions-0.1 §8). One that does not (a
 * queue an earlier version wrote, without `waiting`; a damaged file) is built again now, once per 10 seconds at most.
 * Returns { q } (null before the first build) or { problems } when no valid queue can be served.
 */
let rebuiltAt = 0;
async function servedQueue() {
  if (DEMO) return { q: demoQueue() };
  let q = readQueue();
  if (!q) return { q: null };
  let problems = Q.checkDecisions(q);
  if (problems.length && Date.now() - rebuiltAt > 10_000) {
    rebuiltAt = Date.now();
    const built = await buildNow();
    if (built) { q = built; problems = Q.checkDecisions(q); }
  }
  return problems.length ? { problems: problems.slice(0, 5) } : { q };
}

async function decisions(res, url) {
  const space = url.searchParams.get("space");
  if (space !== null && !SID.isSpaceId(space)) return bad(res, ["space: a space id"]);
  const { q, problems } = await servedQueue();
  if (problems) return send(res, 503, { error: "the queue of decisions could not be built", reason: "QueueInvalid", problems });
  if (!q) return send(res, 404, { error: "no queue yet", reason: "NoQueue" });
  return send(res, 200, space === null ? q : Q.queueOfSpace(q, space));
}

async function later(req, res) {
  const body = await readBody(req);
  if (typeof body.id !== "string" || typeof body.until !== "string") return bad(res, ["{ id, until }: an open item's id and an ISO date, 7 days ahead at most"]);
  return exclusive(() => {
    const q = readQueue();
    const r = q ? Q.putAside(q, body.id, body.until, new Date().toISOString()) : { error: "not-open" };
    if (r.error === "not-open") return send(res, 404, { error: `${body.id} is not open` });
    if (r.error) return bad(res, ["until: after now, 7 days ahead at most"]);
    writePrivate(queuePath(), r.queue);
    return send(res, 200, { id: body.id, later: r.queue.open.find(d => d.id === body.id).later });
  });
}

async function notify(req, res) {
  const body = await readBody(req);
  const r = writeNotify(body);
  if (r.problems) return bad(res, r.problems);
  queueSoon(0);
  return send(res, 200, { notify: r.settings });
}

const answer = (res, r) => { if (r.status === 200) queueSoon(0); return send(res, r.status, r.body); };

export default [
  { method: "GET", path: "/api/decisions", handler: async (req, res, url) => decisions(res, url) },
  { method: "POST", path: "/api/decisions/later", handler: async (req, res) => (DEMO ? off(res) : later(req, res)) },
  { method: "POST", path: "/api/decisions/notify", handler: async (req, res) => (DEMO ? off(res) : notify(req, res)) },
  { method: "GET", path: "/api/agreements", handler: async (req, res) => send(res, 200, DEMO ? { paused: false, agreements: [] } : agreementsView()) },
  { method: "GET", path: "/api/agreements/offer", handler: async (req, res, url) => {
    if (DEMO) return off(res);
    const param = k => url.searchParams.get(k) ?? undefined;
    const q = { space: param("space"), chart: param("chart"), flow: param("flow"), step: param("step") };
    if (!q.chart || !q.flow || !q.step || (q.space !== undefined && !SID.isSpaceId(q.space))) return bad(res, ["chart, flow and step (and space, for an instance of a space)"]);
    return send(res, 200, offerOf(q));
  } },
  { method: "POST", path: "/api/agreements/give", cap: "flows", handler: async (req, res) => (DEMO ? off(res) : answer(res, give(await readBody(req)))) },
  { method: "POST", path: "/api/agreements/revoke", handler: async (req, res) => {
    if (DEMO) return off(res);
    const body = await readBody(req);
    if (typeof body.id !== "string") return bad(res, ["id: the agreement's id"]);
    return answer(res, revoke(body.id));
  } },
  { method: "POST", path: "/api/agreements/pause", handler: async (req, res) => (DEMO ? off(res) : answer(res, setPaused(true))) },
  { method: "POST", path: "/api/agreements/resume", handler: async (req, res) => (DEMO ? off(res) : answer(res, setPaused(false))) },
];
