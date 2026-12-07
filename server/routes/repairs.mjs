// The owner's standing grants (docs/standards/alta-chart-0.1.md §13): what each installed chart may repair, what the
// owner allowed, and the guard loop's ledger. Only the owner (the page or `alta repairs`, with the server's token)
// writes a grant; a chart never does. Running a granted repair also needs the machine switch --allow-repair.
//
//   GET  /api/repairs                    { capOn, paused, broken?, policy: { value, problem? }, charts: [{ chart, repairs: [...] }],
//                                        ledger: [...] }   policy: the machine's repair policy (system.toml `repair`)
//   POST /api/repairs/grant  { chart, repair } → { ok, grant }     only a kind that can be granted, of an installed chart
//   POST /api/repairs/revoke { chart, repair } → { ok }
//   POST /api/repairs/pause  {} → { ok, paused: true }              "Pause automatic repairs"
//   POST /api/repairs/resume {} → { ok, paused: false }

import { readBody, send } from "../http.mjs";
import { CAPS } from "../lib/caps.mjs";
import { installed } from "../lib/releases.mjs";
import { grantRepair, readGrants, readPolicy, repairsOf, revokeRepair, setPaused } from "../charts/grants.mjs";
import { ledgerLines } from "../charts/guard.mjs";

const reply = async (res, fn) => {
  try { return send(res, 200, await fn()); } catch (e) { return send(res, e.status ?? 500, e.body ?? { error: e.status ? e.message : "server error" }); }
};
const ID = /^[a-z][a-z0-9-]{0,40}$/;
const bad = (status, error) => Object.assign(new Error(error), { status, body: { error } });
const pair = b => {
  const chart = String(b?.chart ?? ""), repair = String(b?.repair ?? "");
  if (!ID.test(chart) || !ID.test(repair)) throw bad(400, "chart and repair: ids");
  return { chart, repair };
};

export function view() {
  const g = readGrants();
  const p = readPolicy();
  return {
    capOn: !!CAPS.repair, paused: !!g.paused, ...(g.broken ? { broken: true } : {}),
    policy: { value: p.policy, ...(p.problem ? { problem: p.problem } : {}) },
    charts: Object.keys(installed()).sort().map(chart => ({ chart, repairs: repairsOf(chart, g) })).filter(c => c.repairs.length),
    ledger: ledgerLines(50),
  };
}

export default [
  { method: "GET", path: "/api/repairs", handler: (req, res) => reply(res, () => view()) },
  { method: "POST", path: "/api/repairs/grant", handler: (req, res) => reply(res, async () => { const { chart, repair } = pair(await readBody(req)); return { ...grantRepair(chart, repair), capOn: !!CAPS.repair }; }) },
  { method: "POST", path: "/api/repairs/revoke", handler: (req, res) => reply(res, async () => { const { chart, repair } = pair(await readBody(req)); return revokeRepair(chart, repair); }) },
  { method: "POST", path: "/api/repairs/pause", handler: (req, res) => reply(res, async () => { await readBody(req); return setPaused(true); }) },
  { method: "POST", path: "/api/repairs/resume", handler: (req, res) => reply(res, async () => { await readBody(req); return setPaused(false); }) },
];
