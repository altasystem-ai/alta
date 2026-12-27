// The owner's standing grants (docs/standards/alta-chart-extensions-0.2.md §13): what each installed chart may repair, what the
// owner allowed, and the guard loop's ledger. Only the owner (the page or `alta repairs`, with the server's token)
// writes a grant; a chart never does. A repair runs by itself only when the machine switch is on: `allow_repair = true`
// in system.toml (what the guard job obeys), never the flags of the server that answers here.
//
//   GET  /api/repairs                    { allowRepair: { value, problem? }, paused, broken?, policy: { value, problem? }, charts: [{ chart, repairs: [...] }],
//                                        ledger: [...], inbox: [...] }   policy: the machine's repair policy (system.toml `repair`);
//                                        allowRepair: the machine switch (system.toml `allow_repair`);
//                                        inbox: the guard's lines in words, newest first (server/charts/tell.mjs `inbox`):
//                                        [{ at, kind: "repair"|"todo"|"stop", chart, proof?, object?, result, text: { en, fr }, new }]
//                                        each repair: { repair, kind, class, policy, ... } (grants.mjs repairsOf)
//   POST /api/repairs/policy { value: "auto"|"ask" } → { ok, policy: { value, problem? }, allowRepair }   `repair` in system.toml
//   POST /api/repairs/grant  { chart, repair, space? } → { ok, grant, allowRepair } only a kind that can be granted, of an
//                                        installed instance (`space`: its space, RFC 0020 §11; as the release is found when absent;
//                                        `project`: a project instance's, RFC 0029 §3; the same for revoke and again)
//   POST /api/repairs/revoke { chart, repair, space? } → { ok }
//   POST /api/repairs/again  { chart, repair, space? } → { ok }   a repair the guard stopped (given up, flapping) is tried
//                                        again at its next round: what came before counts no more
//   POST /api/repairs/pause  {} → { ok, paused: true }              "Pause automatic repairs"
//   POST /api/repairs/resume {} → { ok, paused: false }
//   POST /api/repairs/seen   {} → { ok, upTo? }                   the owner saw the inbox: one `told` line, where "inbox"
//
// In demo (`--demo`), every route answers 403 { error: "turned off", demo: true }: these are the real machine's.

import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { instances } from "../lib/charts.mjs";
import { grantRepair, readGrants, readPolicy, repairsOf, revokeRepair, setPaused, setPolicy, switchView } from "../charts/grants.mjs";
import { projectScope, scopeFields } from "../spaces/paths.mjs";
import { scopeWhere } from "../projects/scope.mjs";
import { ledger, ledgerLines } from "../charts/guard.mjs";
import { inbox, markSeen } from "../charts/tell.mjs";

const reply = async (res, fn) => {
  if (DEMO) return send(res, 403, { error: "turned off", demo: true });
  try { return send(res, 200, await fn()); } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: e.status ? e.message : "server error" }); }
};
const ID = /^[a-z][a-z0-9-]{0,40}$/;
const bad = (status, error) => Object.assign(new Error(error), { status, body: { error } });
const pair = b => {
  const chart = String(b?.chart ?? ""), repair = String(b?.repair ?? "");
  if (!ID.test(chart) || !ID.test(repair)) throw bad(400, "chart and repair: ids");
  const space = b?.space === undefined || b?.space === null || b?.space === "" ? undefined : String(b.space);
  if (space !== undefined && !/^[a-z][a-z0-9-]{1,31}$/.test(space)) throw bad(400, "space: a space id, or machine");
  const project = b?.project === undefined || b?.project === null || b?.project === "" ? undefined : String(b.project);
  if (project !== undefined && !/^[a-z][a-z0-9-]{1,31}$/.test(project)) throw bad(400, "project: a project id");
  return { chart, repair, space: project ? projectScope(space ?? "default", project) : space };
};

export function view() {
  const g = readGrants();
  const p = readPolicy();
  return {
    allowRepair: switchView(), paused: !!g.paused, ...(g.broken ? { broken: true } : {}),
    policy: { value: p.policy, ...(p.problem ? { problem: p.problem } : {}) },
    charts: instances().map(x => ({ chart: x.id, ...(x.scope !== "machine" ? scopeFields(x.scope) : {}), repairs: repairsOf(x.id, g, p.policy, x.scope) })).filter(c => c.repairs.length),
    ledger: ledgerLines(50),
    inbox: inbox(ledgerLines(2000)),
  };
}

/** The owner asks for a repair again: a line of the journal, which the guard's next round reads (it runs in its own process). */
function tryAgain({ chart, repair, space }) {
  const at = instances().find(x => x.id === chart && (space === undefined || x.scope === space));
  if (!at || !repairsOf(chart, readGrants(), readPolicy().policy, at.scope).some(r => r.repair === repair)) throw bad(404, "no such repair of an installed chart");
  ledger({ marker: "DONE", chart, repair, result: "again", ...scopeWhere(at.scope) });
  return { ok: true };
}

export default [
  { method: "GET", path: "/api/repairs", handler: (req, res) => reply(res, () => view()) },
  { method: "POST", path: "/api/repairs/policy", handler: (req, res) => reply(res, async () => ({ ...setPolicy((await readBody(req))?.value), allowRepair: switchView() })) },
  { method: "POST", path: "/api/repairs/grant", handler: (req, res) => reply(res, async () => { const { chart, repair, space } = pair(await readBody(req)); return { ...grantRepair(chart, repair, space), allowRepair: switchView() }; }) },
  { method: "POST", path: "/api/repairs/revoke", handler: (req, res) => reply(res, async () => { const { chart, repair, space } = pair(await readBody(req)); return revokeRepair(chart, repair, space); }) },
  { method: "POST", path: "/api/repairs/again", handler: (req, res) => reply(res, async () => tryAgain(pair(await readBody(req)))) },
  { method: "POST", path: "/api/repairs/pause", handler: (req, res) => reply(res, async () => { await readBody(req); return setPaused(true); }) },
  { method: "POST", path: "/api/repairs/seen", handler: (req, res) => reply(res, async () => { await readBody(req); return markSeen(); }) },
  { method: "POST", path: "/api/repairs/resume", handler: (req, res) => reply(res, async () => { await readBody(req); return setPaused(false); }) },
];
