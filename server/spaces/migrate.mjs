// The machine moved to spaces once (RFC 0020, "Compatibility"), at the first start of a server of this version, and
// again at every start with nothing left to do (idempotent):
//
//   - the spaces file is written with `default` when there is none (server/spaces/store.mjs ensureSpaces);
//   - each release record of a chart of space scope, with its history, moves from ~/.local/state/alta/charts/<chart>/
//     to ~/.local/state/alta/spaces/default/charts/<chart>/ and gains `space: "default"`; a record of the machine
//     scope stays and gains `space: "machine"`;
//   - a grant of a chart moved gains `space: "default"` (alta.grants/0.1);
//   - the guard's object keys written before the scope segment (`<target>/<chart>/<kind>/<local>`) are rewritten to
//     the object ids of alta.system/1 (`<target>/<space or machine>/<chart>/<kind>/<local>`).
//
// Runtime objects are not touched: `default` keeps bare names, so no agent, workspace, session or automation is made
// again. A record whose chart file cannot be read is left where it is. Nothing is deleted.

import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readChart } from "../lib/chart-file.mjs";
import { HOME } from "../lib/paths.mjs";
import { core } from "../lib/core.mjs";
import { DEFAULT_SPACE, spaceState } from "./paths.mjs";
import { ensureSpaces } from "./store.mjs";

const SP = await core("spaces/spaces.ts");
const S = await core("system/document.ts");
const R = await core("charts/repairs.ts");

const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
function writePrivate(file, data) {
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify(data, null, 1) + "\n", { mode: 0o600 });
  renameSync(tmp, file);
}

/** The chart file a release was installed from: its kept copy, else its folder. */
const chartOf = r => [r?.kept, r?.folder].map(f => (typeof f === "string" ? readChart(f) : null)).find(c => c?.id === r?.chart) ?? null;

/** An object id written before the scope segment, rewritten with it; null when it is not one. */
export function scopedObjectId(oid, scopeOf) {
  if (typeof oid !== "string" || S.parseObjectId(oid)) return null;
  const [target, chart, kind, ...rest] = oid.split("/");
  if (!CHART_ID.test(chart ?? "") || !S.OBJECT_KINDS.includes(kind) || !rest.length) return null;
  const scope = scopeOf(chart);
  if (!scope) return null;
  const id = [target, scope, chart, kind, ...rest].join("/");
  return S.parseObjectId(id) ? id : null;
}

/** Runs the migration once more: `{ spaces: wrote?, moved: [chart], marked: [chart], grants, objects }`. */
export function migrateSpaces(home = HOME) {
  const out = { spaces: ensureSpaces(home).wrote, moved: [], marked: [], grants: 0, objects: 0 };
  const machineDir = join(home, ".local/state/alta/charts");
  const defaultDir = join(spaceState(DEFAULT_SPACE, home), "charts");
  const scopes = new Map();
  let ids = [];
  try { ids = readdirSync(machineDir).filter(id => CHART_ID.test(id)); } catch { /* no machine folder: nothing to move */ }
  for (const id of ids) {
    const file = join(machineDir, id, "release.json");
    const r = readJson(file);
    if (r?.chart !== id) continue;
    const c = chartOf(r);
    if (!c) continue;
    if (SP.chartScope(c) === "machine") {
      scopes.set(id, SP.MACHINE_SCOPE);
      if (r.space !== SP.MACHINE_SCOPE) { writePrivate(file, { ...r, space: SP.MACHINE_SCOPE }); out.marked.push(id); }
      continue;
    }
    const to = join(defaultDir, id);
    if (existsSync(to)) continue;   // an instance of `default` already: the older record stays where it is, said by the guard's sync
    mkdirSync(defaultDir, { recursive: true, mode: 0o700 });
    renameSync(join(machineDir, id), to);
    writePrivate(join(to, "release.json"), { ...r, space: DEFAULT_SPACE });
    scopes.set(id, DEFAULT_SPACE);
    out.moved.push(id);
  }
  // The instances of `default` already there count too, for the grants and the guard's keys.
  try { for (const id of readdirSync(defaultDir)) if (!scopes.has(id) && readJson(join(defaultDir, id, "release.json"))?.chart === id) scopes.set(id, DEFAULT_SPACE); } catch { /* no default folder yet */ }

  // The grants of a chart now in `default`.
  const gFile = join(home, ".config/alta/grants.json");
  const g = readJson(gFile);
  if (g && !R.checkGrants(g).length) {
    let n = 0;
    const grants = g.grants.map(x => (x.space === undefined && scopes.get(x.chart) === DEFAULT_SPACE ? (n++, { ...x, space: DEFAULT_SPACE }) : x));
    if (n && !R.checkGrants({ ...g, grants }).length) { writePrivate(gFile, { ...g, grants }); out.grants = n; }
  }

  // The guard's object keys (its last document's states, server/charts/guard.mjs).
  const stFile = join(home, ".local/state/alta/guard/state.json");
  const st = readJson(stFile);
  if (st && st.objects && typeof st.objects === "object") {
    const scopeOf = chart => scopes.get(chart) ?? null;
    let n = 0;
    const rekey = o => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => { const id = scopedObjectId(k, scopeOf); if (id) n++; return [id ?? k, v]; }));
    const next = { ...st, objects: rekey(st.objects), ...(st.sync && typeof st.sync === "object" ? { sync: { ...st.sync, tried: rekey(st.sync.tried), asked: rekey(st.sync.asked) } } : {}) };
    if (n) { writePrivate(stFile, next); out.objects = n; }
  }
  return out;
}
