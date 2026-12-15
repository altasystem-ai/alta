// What the repositories added on this machine offer (docs/standards/alta-index-0.1.md): the cached indexes that
// `alta repo update` fetched, and the charts `alta pull` downloaded. Read only, no network: an index and an archive
// come through the `alta` command, run by the owner or on the owner's press in the page (lib/catalog-update.mjs).
//
//   ~/.config/alta/repos.json                    the repositories added (alta.repos/0.1)
//   ~/.cache/alta/repos/<name>/index.json        their indexes (alta.index/0.1), and meta.json (date of the update)
//   ~/.local/share/alta/charts/<repo>/<id>/      the pulled charts (the catalog reads them, server/lib/releases.mjs)
//
// ALTA_HOME replaces the home folder, as for `alta`; else the server's own home (ALTA_USER_HOME in tests).

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "./paths.mjs";
import { core } from "./core.mjs";
import { release } from "./charts.mjs";

const IX = await core("charts/index-format.ts");
const RP = await core("charts/repos.ts");
const N = await core("charts/needs.ts");

/** The online services a chart's needs may bring, before the player binds them (the worst case the store lists): one
 *  per remote provider a need may take, named after it; optional when the need is, or when a local provider fits. */
function needCandidateServices(needs) {
  const out = [];
  for (const n of needs ?? []) for (const id of n.providers ?? []) {
    const p = N.provider(id);
    const s = p && N.needService(n.id, p, !!(n.optional || n.local));
    if (s && !out.some(x => x.id === p.id)) out.push({ ...s, id: p.id });
  }
  return out;
}

const err = (status, error) => Object.assign(new Error(error), { status, body: { error } });
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
const base = () => process.env.ALTA_HOME ?? HOME;
const rules = () => ({ allowLoopbackHttp: process.env.ALTA_TEST_HTTP === "1" });

/** The folder of the pulled charts: one folder per repository, each holding chart folders. */
export const pulledRoot = () => join(base(), ".local/share/alta/charts");
/** The folder of the copies `alta install <folder>` makes: a reserved repository name, never one added. */
export const LOCAL_COPIES = "local";
/** The folders the catalog reads after this repository's and ALTA_CHARTS: `local` first (the chart folders installed
 *  from a folder), then one per repository pulled from. */
export function pulledRoots() {
  const r = pulledRoot();
  if (!existsSync(r)) return [];
  const names = readdirSync(r).filter(n => !n.startsWith(".") && RP.repoNameProblem(n) === undefined).sort();
  return [LOCAL_COPIES, ...names].map(n => join(r, n)).filter(d => { try { return statSync(d).isDirectory(); } catch { return false; } });
}

/** The repositories added, with their cached index when it is there and valid. No repos.json yet: the official
 *  catalogue only (`alta`, DEFAULT_REPO), as `alta repo update` reads it, so the index that command fetched shows here. */
export function repositories() {
  const file = join(base(), ".config/alta/repos.json");
  const doc = existsSync(file) ? readJson(file) : RP.defaultRepos();
  if (!doc || RP.checkRepos(doc, rules()).length) return [];
  return doc.repos.map(r => {
    const dir = join(base(), ".cache/alta/repos", r.name);
    const index = readJson(join(dir, "index.json"));
    const meta = readJson(join(dir, "meta.json")) ?? {};
    const ok = index && IX.checkIndex(index, rules()).length === 0;
    return { name: r.name, url: r.url, ...(meta.updatedAt ? { updated: meta.updatedAt } : {}), ...(ok ? { index } : index ? { invalid: true } : {}) };
  });
}

const pulledVersion = (repo, id) => readJson(join(pulledRoot(), repo, id, "chart.json"))?.version ?? null;

/** Each version of a chart with what this machine knows of it: installable (and why not), pulled, installed. */
function versionsOf(repo, id, chart) {
  const pulled = pulledVersion(repo, id);
  const installed = release(id)?.version ?? null;
  return chart.versions.map(v => {
    const can = IX.installable(chart, v);
    return {
      version: v.version, created: v.created, ...(v.locality ? { locality: v.locality } : {}), ...(v.localityRange ? { localityRange: v.localityRange } : {}),
      localityCheck: v.localityCheck, services: [...(v.services ?? []), ...needCandidateServices(v.needs)], ...(v.needs ? { needs: v.needs } : {}), capabilities: v.capabilities, ...(v.risk ? { risk: v.risk } : {}), audit: v.audit,
      ...(v.changes ? { changes: v.changes } : {}), ...(v.withdrawn ? { withdrawn: v.withdrawn } : {}),
      installable: can.ok, ...(can.ok ? (can.note ? { note: can.note } : {}) : { why: can.why }),
      pulled: pulled === v.version, installed: installed === v.version,
    };
  });
}

/** Parses the query of GET /api/market: words, locality, kind, tier, free, fits. */
export function queryOf(params, host) {
  const q = {};
  const words = String(params.get("words") ?? "").trim();
  if (words) q.words = words.split(/\s+/).slice(0, 8);
  const loc = params.get("locality");
  if (loc) { if (!IX.LOCALITIES.includes(loc)) throw err(400, `locality: one of ${IX.LOCALITIES.join(", ")}`); q.locality = loc; }
  const kind = params.get("kind");
  if (kind) q.kind = kind;
  const tier = params.get("tier");
  if (tier) { if (!IX.TIERS.includes(tier)) throw err(400, `tier: one of ${IX.TIERS.join(", ")}`); q.tier = tier; }
  if (params.get("free") === "1" || params.get("free") === "true") q.free = true;
  if (params.get("fits") === "1" || params.get("fits") === "true") q.fits = host;
  return q;
}

/** GET /api/market: the charts of every cached index that match the query. */
export function market(params, host) {
  const q = queryOf(params, host);
  const repos = repositories();
  const charts = [];
  for (const r of repos) {
    if (!r.index) continue;
    for (const h of IX.searchIndex(r.index, q)) charts.push({ repo: r.name, ...h, versions: versionsOf(r.name, h.id, r.index.charts[h.id]) });
  }
  return {
    repos: repos.map(r => ({ name: r.name, url: r.url, ...(r.updated ? { updated: r.updated } : {}), ...(r.index ? { title: r.index.repo.title, tier: r.index.repo.tier, charts: Object.keys(r.index.charts).length } : { charts: 0, ...(r.invalid ? { invalid: true } : {}) }) })),
    charts,
  };
}

/** GET /api/market/chart?id=&repo=: one chart of one repository, every version. */
export function marketChart(params) {
  const id = String(params.get("id") ?? "");
  if (!/^[a-z][a-z0-9-]{1,40}$/.test(id)) throw err(400, "id: a chart id");
  const want = params.get("repo");
  const found = repositories().filter(r => r.index?.charts?.[id] && (!want || r.name === want));
  if (!found.length) throw err(404, `no chart ${id} in the repositories of this machine${want ? ` (repository ${want})` : ""}`);
  if (found.length > 1) throw err(409, `${id} is in ${found.map(r => r.name).join(" and ")}: give repo`);
  const r = found[0], c = r.index.charts[id], pub = r.index.publishers[c.publisher];
  const { versions, ...rest } = c;
  return {
    repo: { name: r.name, url: r.url, title: r.index.repo.title, tier: r.index.repo.tier, report: r.index.repo.report },
    id, ...rest, publisherName: pub?.name ?? c.publisher, tier: IX.tierOf(r.index, c),
    versions: versionsOf(r.name, id, c),
  };
}
