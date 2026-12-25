// The charts of a space and what they declare of its knowledge (alta-knowledge-0.1 §1, §3): read from the release
// records and each installed chart's own file. Read only.
//
// The space of an instance is the scope its release record is kept under (RFC 0020 §2): the release records are read
// through server/lib/charts.mjs (`instances`, `instanceFile`), never by hand.

import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";
import { CHART_ID, instanceFile, instances, MACHINE, releaseScope } from "../lib/charts.mjs";

const K = await core("charts/knowledge.ts");
const P = await core("knowledge/profile.ts");

/**
 * The charts installed in a space, in the order they were installed: `[{ id, chart, record }]`, `chart` the chart's
 * own file (chart.json of the release's kept copy, else its folder). A record being removed is left out.
 */
export function installedInSpace(space, home = HOME) {
  if (!space || space === MACHINE) return [];
  const out = [];
  for (const x of instances(home)) {
    if (x.scope !== space) continue;
    const f = instanceFile(x.id, x.scope, home);
    if (!f || f.record.removing) continue;
    out.push({ id: x.id, chart: f.chart, record: f.record });
  }
  const at = r => (typeof r.record.firstInstalledAt === "string" ? r.record.firstInstalledAt : typeof r.record.installedAt === "string" ? r.record.installedAt : "");
  return out.sort((a, b) => (at(a) < at(b) ? -1 : at(a) > at(b) ? 1 : a.id < b.id ? -1 : 1));
}

/**
 * The space an installed chart is in, or null (not installed, or of the machine scope). `space`: the space a caller
 * knows (a run's, a token's): it is that space when the chart is installed there. Without it, the chart's only
 * instance: null when it is installed in two spaces or more (the caller must say which).
 */
export function spaceOfChart(id, home = HOME, space) {
  if (!CHART_ID.test(String(id ?? ""))) return null;
  if (space) { const s = releaseScope(id, space, home); return s && s !== MACHINE ? s : null; }
  const where = instances(home).filter(x => x.id === id).map(x => x.scope);
  if (where.includes(MACHINE) || where.length !== 1) return null;
  return where[0];
}

/** The chart file of an installed chart (in `space`, else where `releaseScope` finds it), or null. */
export function installedChart(id, home = HOME, space) {
  if (!CHART_ID.test(String(id ?? ""))) return null;
  const scope = releaseScope(id, space, home);
  return scope ? instanceFile(id, scope, home)?.chart ?? null : null;
}

/** The names a chart gives its agents (id → title); one named by a value of the chart (`"$name"`) is left out. */
export const agentNames = c => Object.fromEntries((Array.isArray(c.agents) ? c.agents : [])
  .filter(a => typeof a?.id === "string" && typeof a.name?.en === "string" && !a.name.en.startsWith("$")).map(a => [a.id, a.name]));

/**
 * What the charts of a space declare: `blocks` (Map key → { key, id, scope, title, hint?, ask?, max, declared: [chart
 * ids] }, the title of the first chart installed that declares it), `kinds` (Map `<chart id>.<kind>` → { chart,
 * kind, title, max, freshMs? }), `charts` (the installed charts that declare knowledge, by id → { id, knowledge,
 * title, agents })
 * and `reads` (Map block id → chart ids that read it). `extra`: charts to count beside the installed ones (an install
 * being checked).
 */
export function declarations(space, home = HOME, extra = []) {
  const blocks = new Map(), kinds = new Map(), charts = new Map(), reads = new Map();
  const list = [...installedInSpace(space, home).map(r => r.chart), ...extra.filter(c => c && typeof c.id === "string")];
  for (const c of list) {
    const k = K.knowledgeOf(c);
    if (!k || charts.has(c.id)) continue;
    charts.set(c.id, { id: c.id, knowledge: k, title: c.title, agents: agentNames(c) });
    for (const b of Array.isArray(k.blocks) ? k.blocks : []) {
      if (!b || typeof b.id !== "string") continue;
      const key = P.blockKey(c.id, b);
      const had = blocks.get(key);
      if (had) { had.declared.push(c.id); continue; }
      blocks.set(key, { key, id: b.id, scope: b.scope === "chart" ? "chart" : "space", title: b.title, ...(b.hint ? { hint: b.hint } : {}), ...(b.ask ? { ask: b.ask } : {}),
        max: Number.isInteger(b.max) ? b.max : P.BLOCK_MAX.default, declared: [c.id] });
    }
    for (const w of Array.isArray(k.writes) ? k.writes : []) {
      if (!w || typeof w.kind !== "string") continue;
      const fresh = K.freshMs(w.fresh);
      kinds.set(`${c.id}.${w.kind}`, { chart: c.id, kind: w.kind, title: w.title, max: Number.isInteger(w.max) ? w.max : 64 * 1024, ...(fresh ? { freshMs: fresh } : {}) });
    }
    for (const r of Array.isArray(k.reads) ? k.reads : []) if (typeof r === "string") reads.set(r, [...(reads.get(r) ?? []), c.id]);
  }
  return { blocks, kinds, charts, reads };
}
