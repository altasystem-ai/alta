// The charts of a space and what they declare of its knowledge (alta-knowledge-0.1 §1, §3): read from the release
// records and each installed chart's own file. Read only.
//
// The space of an instance is its release record's `space`, else the chart's scope as a record written before spaces
// is read (`releaseScope`, core/system/document.ts). Where the release records are kept is the spaces' business
// (RFC 0020); this file reads them in one place, `installedInSpace`.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { core } from "../lib/core.mjs";
import { HOME } from "../lib/paths.mjs";

const S = await core("system/document.ts");
const K = await core("charts/knowledge.ts");
const P = await core("knowledge/profile.ts");

const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

/**
 * The charts installed in a space, in the order they were installed: `[{ id, chart, record }]`, `chart` the chart's
 * own file (chart.json of the release's folder).
 */
export function installedInSpace(space, home = HOME) {
  const dir = join(home, ".local/state/alta/charts");
  const out = [];
  let ids = [];
  try { ids = readdirSync(dir).filter(id => CHART_ID.test(id)); } catch { return out; }
  for (const id of ids) {
    const record = readJson(join(dir, id, "release.json"));
    if (!record || record.chart !== id || typeof record.folder !== "string" || record.removing) continue;
    const chart = readJson(join(record.folder, "chart.json"));
    if (!chart || chart.id !== id) continue;
    if (S.releaseScope(chart, record) !== space) continue;
    out.push({ id, chart, record });
  }
  const at = r => (typeof r.record.firstInstalledAt === "string" ? r.record.firstInstalledAt : typeof r.record.installedAt === "string" ? r.record.installedAt : "");
  return out.sort((a, b) => (at(a) < at(b) ? -1 : at(a) > at(b) ? 1 : a.id < b.id ? -1 : 1));
}

/** The space a chart is installed in, or null (not installed, or of the machine scope). */
export function spaceOfChart(id, home = HOME) {
  if (!CHART_ID.test(String(id ?? ""))) return null;
  const record = readJson(join(home, ".local/state/alta/charts", id, "release.json"));
  if (!record || record.chart !== id || typeof record.folder !== "string") return null;
  const chart = readJson(join(record.folder, "chart.json"));
  const scope = S.releaseScope(chart, record);
  return scope === "machine" ? null : scope;
}

/** The chart file of an installed chart, or null. */
export function installedChart(id, home = HOME) {
  if (!CHART_ID.test(String(id ?? ""))) return null;
  const record = readJson(join(home, ".local/state/alta/charts", id, "release.json"));
  if (!record || record.chart !== id || typeof record.folder !== "string") return null;
  const chart = readJson(join(record.folder, "chart.json"));
  return chart?.id === id ? chart : null;
}

/**
 * What the charts of a space declare: `blocks` (Map key → { key, id, scope, title, hint?, ask?, max, declared: [chart
 * ids] }, the title of the first chart installed that declares it), `kinds` (Map `<chart id>.<kind>` → { chart,
 * kind, title, max, freshMs? }), `charts` (the installed charts that declare knowledge, by id → { id, knowledge })
 * and `reads` (Map block id → chart ids that read it). `extra`: charts to count beside the installed ones (an install
 * being checked).
 */
export function declarations(space, home = HOME, extra = []) {
  const blocks = new Map(), kinds = new Map(), charts = new Map(), reads = new Map();
  const list = [...installedInSpace(space, home).map(r => r.chart), ...extra.filter(c => c && typeof c.id === "string")];
  for (const c of list) {
    const k = K.knowledgeOf(c);
    if (!k || charts.has(c.id)) continue;
    charts.set(c.id, { id: c.id, knowledge: k });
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
