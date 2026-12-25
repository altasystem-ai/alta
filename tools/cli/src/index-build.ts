// `alta repo index <folder>`: builds the index (alta.index/0.1) of a charts repository folder
// (docs/standards/alta-index-0.1.md §10). Reads only local files: a chart pointed at by sources/<id>.json is read from
// --checkouts <dir>/<id>/, which the CI cloned beforehand; nothing here clones or downloads.
//
//   repo.json                   { id, title, url, tier, report, git? }
//   charts/<id>/                a chart kept in the repository (its source: repo.json's git at --commit)
//   sources/<id>.json           { git, commit, ref?, path?, sha256, versions?, changes? }: a pointer to the author's
//                               repository; versions and changes, for a plugin only
//
// A folder may hold an Agent Plugin alone (a plugin.json, no chart.json): the chart listed is the one of that plugin
// (core/plugins/chart.ts), with its files in plugins/plugin/.
//   publishers/<id>.json        { id, name, url?, tier, github, keys? }
//   moderation.json             { "<id>@<version>": { audit?, withdrawn? }, "<id>": { deprecated?, replacedBy?, aliases? } }

import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pack, treeDigest, type PackFile } from "../../../packages/sdk/src/index";
import { readChartFolder, readTree } from "../../../packages/sdk/src/node";
import { CHART_ID } from "../../../core/charts/catalog";
import { chartEntryOf, checkIndex, PUBLISHER_ID, REPO_ID, versionOf, type Index, type IndexChart, type IndexVersion, type Publisher } from "../../../core/charts/index-format";
import { compare } from "../../../core/charts/semver";
import { riskOf } from "../../../core/charts/risk";
import { LOCALITIES, localityOf, localityRange, type Locality } from "../../../core/charts/external";
import { isContentChart } from "../../../core/charts/chart";
import { chartOfPlugin, PLUGIN_SELF } from "../../../core/plugins/chart";
import { pluginFolder, withPlugins } from "../../../core/plugins/expand";
import { pluginsIn } from "../../../core/plugins/files";
import { PLUGIN_FILE } from "../../../core/plugins/plugin";
import { check, formatCheck } from "./check";
import { remoteRules } from "./net";
import type { RepoIO } from "./repos";

type Json = Record<string, any>;
const readJson = (f: string): Json | undefined => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return undefined; } };
const dirs = (d: string) => (existsSync(d) ? (readdirSync(d) as string[]).filter(n => !n.startsWith(".") && statSync(join(d, n)).isDirectory()).sort() : []);
const jsons = (d: string) => (existsSync(d) ? (readdirSync(d) as string[]).filter(n => n.endsWith(".json")).sort() : []);

/** The publisher id of a chart: its `publisher.id`, else its author as an id. */
export function publisherOf(chart: Json): string {
  if (typeof chart?.publisher?.id === "string") return chart.publisher.id;
  return String(chart?.author ?? "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
}

/**
 * The locality of a version as the index lists it: recomputed from what the chart names (its locality floor and the
 * services that apply, core/charts/external.ts), never copied from the author. The chart passed `alta lint`, so its
 * declared level is not more local than its floor; when the recomputed level is less local, that one is listed. A
 * chart with needs is listed at the worst case of its providers, its range telling whether it can run 100% local.
 * A content chart is local by construction. A chart that declares nothing stays "not declared".
 */
export function localityFields(chart: Json): { locality?: Locality; localityRange?: { best: Locality; worst: Locality }; localityCheck: "declared" | "linted" } {
  if (isContentChart(chart)) return { locality: "local", localityCheck: "linted" };
  if (!(LOCALITIES as readonly string[]).includes(chart.locality)) return { localityCheck: "declared" };
  const rank = (l: Locality) => LOCALITIES.indexOf(l);
  const range = localityRange(chart as never);
  // With needs, the catalogue lists the worst case among the providers they may take (before the owner binds
  // them); the range's best says "can run 100% local".
  const computed = chart.needs && typeof chart.needs === "object" && Object.keys(chart.needs).length ? range.worst : localityOf(chart as never);
  const locality = rank(computed) > rank(chart.locality) ? computed : (chart.locality as Locality);
  return { locality, localityRange: range, localityCheck: "linted" };
}

/** Does this folder hold an Agent Plugin and no chart? */
const isPluginFolder = (dir: string) => !existsSync(join(dir, "chart.json")) && existsSync(join(dir, PLUGIN_FILE));

/** What the repository says of a plugin its author's files do not: the versions left open, what changed. */
interface PluginSaid { versions?: Record<string, string>; changes?: unknown }

/** Writes the chart of a plugin's folder into `to`: its chart.json and its files. Returns why it cannot, if so. */
function writePluginChart(dir: string, files: PackFile[], source: IndexVersion["source"], said: PluginSaid, to: string): string | undefined {
  const read = readChartFolder(dir);
  // `files` holds what a link points at, wherever it is: a link out of the plugin would publish a file of this machine.
  const out = Object.keys(read).find(p => read[p].escapes);
  if (out) return `a link leaves the plugin's folder: ${out}`;
  const r = pluginsIn(Object.fromEntries(Object.entries(read).map(([p, f]) => [`x/${p}`, f])))("x");
  if (!r) return "the plugin has no file";
  if (!r.ok) return r.problems.map(x => x.en).join(" ");
  const from = { git: source.git, commit: source.commit, ...(source.path ? { path: source.path } : {}), sha256: treeDigest(files) };
  const chart = { ...chartOfPlugin(r.plugin, { from, versions: said.versions }), ...(said.changes !== undefined ? { changes: said.changes } : {}) };
  for (const f of files) { const at = join(to, pluginFolder(PLUGIN_SELF), f.path); mkdirSync(dirname(at), { recursive: true }); writeFileSync(at, f.bytes); }
  writeFileSync(join(to, "chart.json"), JSON.stringify(chart, null, 2) + "\n");
  return undefined;
}

export interface BuildOptions { out?: string; archives?: string; checkouts?: string; commit?: string; previous?: string; now?: string }

/** Builds the index; returns it, or the problems that stop it. Writes the archives when `archives` is given. */
export async function buildIndex(folder: string, o: BuildOptions, cwd: string): Promise<{ index?: Index; problems: string[]; archives: string[] }> {
  // The charts of the plugins, written there for the time of the build.
  const work = mkdtempSync(join(tmpdir(), "alta-index-"));
  try { return await build(folder, o, cwd, work); } finally { rmSync(work, { recursive: true, force: true }); }
}

async function build(folder: string, o: BuildOptions, cwd: string, work: string): Promise<{ index?: Index; problems: string[]; archives: string[] }> {
  const p: string[] = [];
  const wrote: string[] = [];
  const now = o.now ?? new Date().toISOString().replace(/\.\d+Z$/, "Z");
  const repo = readJson(join(folder, "repo.json"));
  if (!repo) return { problems: [`${join(folder, "repo.json")}: missing or not JSON`], archives: [] };
  if (typeof repo.id !== "string" || !REPO_ID.test(repo.id)) p.push("repo.json: id malformed");
  const publishers: Record<string, Publisher> = {};
  for (const f of jsons(join(folder, "publishers"))) {
    const x = readJson(join(folder, "publishers", f));
    const id = f.replace(/\.json$/, "");
    if (!x || x.id !== id || !PUBLISHER_ID.test(id)) { p.push(`publishers/${f}: its id must be its file name`); continue; }
    publishers[id] = { name: x.name, ...(x.url ? { url: x.url } : {}), tier: x.tier ?? "community", ...(Array.isArray(x.keys) ? { keys: x.keys } : {}) };
  }
  const previous = o.previous ? readJson(resolve(cwd, o.previous)) as Index | undefined : undefined;
  if (o.previous && !previous) p.push(`--previous: ${o.previous} is not JSON`);
  const moderation = readJson(join(folder, "moderation.json")) ?? {};
  const outDir = dirname(resolve(cwd, o.out ?? join(folder, "index.json")));

  // Every chart of the folder: in the repository itself, or by pointer.
  const found: { id: string; dir: string; files: PackFile[]; source: IndexVersion["source"]; where: string; said?: PluginSaid }[] = [];
  for (const id of dirs(join(folder, "charts"))) {
    if (!repo.git || !o.commit) { p.push(`charts/${id}: a chart kept in the repository needs repo.json's git and --commit <full commit>`); continue; }
    const dir = join(folder, "charts", id);
    found.push({ id, dir, files: readTree(dir), source: { git: repo.git, commit: o.commit, path: `charts/${id}` }, where: `charts/${id}` });
  }
  for (const f of jsons(join(folder, "sources"))) {
    const id = f.replace(/\.json$/, "");
    const ptr = readJson(join(folder, "sources", f));
    if (!ptr || !CHART_ID.test(id)) { p.push(`sources/${f}: not a pointer`); continue; }
    const dir = o.checkouts ? join(resolve(cwd, o.checkouts), id) : "";
    if (!dir || !(existsSync(join(dir, "chart.json")) || isPluginFolder(dir))) { p.push(`sources/${f}: no checkout of it at ${dir || "--checkouts <dir>/" + id}`); continue; }
    const files = readTree(dir);
    if (treeDigest(files) !== ptr.sha256) { p.push(`sources/${f}: the checkout's tree digest is ${treeDigest(files)}, the pointer says ${ptr.sha256}`); continue; }
    found.push({ id, dir, files, source: { git: ptr.git, commit: ptr.commit, ...(ptr.ref ? { ref: ptr.ref } : {}), ...(ptr.path ? { path: ptr.path } : {}) }, where: `sources/${f}`, said: { versions: ptr.versions, changes: ptr.changes } });
  }
  for (const c of found) {
    if (!isPluginFolder(c.dir)) {
      if (c.said?.versions !== undefined || c.said?.changes !== undefined) p.push(`${c.where}: versions and changes are for a plugin; a chart says them in its chart.json`);
      continue;
    }
    const make = (source: IndexVersion["source"], name: string) => {
      const dir = join(work, name, c.id);
      mkdirSync(dir, { recursive: true });
      const why = writePluginChart(c.dir, c.files, source, c.said ?? {}, dir);
      return why ? { why } : { dir, files: readTree(dir), source };
    };
    let made = make(c.source, "now");
    // The chart of a plugin says its commit. A plugin kept here that did not change keeps the commit it was listed at:
    // its digest is then the one already published, whatever the commit of the repository today.
    const listed = "files" in made && !c.said ? previous?.charts?.[c.id]?.versions.find(v => v.version === readJson(join((made as { dir: string }).dir, "chart.json"))?.version) : undefined;
    if (listed) { const then = make(listed.source, "listed"); if ("files" in then && treeDigest(then.files!) === listed.digest) made = then; }
    if (made.why !== undefined) { p.push(`${c.where}: ${made.why}`); c.dir = ""; continue; }
    Object.assign(c, made);
  }

  const charts: Record<string, IndexChart> = {};
  for (const c of found) {
    if (!c.dir) continue;
    const written = readJson(join(c.dir, "chart.json"));
    // With its plugins: what it may do, its risk and its services are theirs too.
    const chart = written && withPlugins(written, pluginsIn(readChartFolder(c.dir)));
    if (!chart || chart.id !== c.id) { p.push(`${c.where}: its chart.json must have the id ${c.id}${typeof chart?.id === "string" ? `, not ${chart.id}` : ""}`); continue; }
    if (charts[c.id]) { p.push(`${c.where}: ${c.id} is listed twice`); continue; }
    const r = await check([c.dir], { cwd });
    if (!r.ok) { p.push(`${c.where} does not pass alta lint:\n${formatCheck(r)}`); continue; }
    const pub = publisherOf(chart);
    if (!publishers[pub]) { p.push(`${c.where}: its publisher ${pub || "(none)"} has no file publishers/${pub}.json`); continue; }
    // `origin: "alta"` lifts the rules of a community chart (alta-chart-0.1 §16): the author does not decide it.
    if (chart.origin === "alta" && !(repo.tier === "official" && publishers[pub].tier === "official")) { p.push(`${c.where}: origin "alta" is only for an official publisher of an official repository: say "origin": "community"`); continue; }
    const digest = treeDigest(c.files);
    let archive: IndexVersion["archive"];
    // A withdrawn version is no longer served.
    if (o.archives && !moderation[`${c.id}@${chart.version}`]?.withdrawn) {
      const packed = pack(c.files);
      const name = `${c.id}-${chart.version}.alta.tar`;
      mkdirSync(join(outDir, "archives"), { recursive: true });
      writeFileSync(join(outDir, "archives", name), packed.archive);
      wrote.push(join(outDir, "archives", name));
      archive = { url: `${o.archives.replace(/\/+$/, "")}/${name}`, sha256: packed.sha256, size: packed.archive.length };
    }
    const old = previous?.charts?.[c.id];
    const created = old?.versions.find(v => v.version === chart.version)?.created ?? now;
    const head = { ...versionOf(chart, { digest, created, source: c.source, archive }), ...localityFields(chart), risk: riskOf(chart).level };
    const older = (old?.versions ?? []).filter(v => v.version !== chart.version);
    const versions = [head, ...older].sort((a, b) => compare(b.version, a.version));
    for (const v of versions) {
      const m = moderation[`${c.id}@${v.version}`];
      if (m?.audit) v.audit = m.audit;
      // moderation.json decides alone: a withdrawal lifted there is lifted for an older version too.
      if (m?.withdrawn) v.withdrawn = m.withdrawn; else delete v.withdrawn;
      // risk is computed from the chart (core/charts/risk.ts), never taken from moderation.json
    }
    const cm = moderation[c.id] ?? {};
    charts[c.id] = { ...chartEntryOf(chart, pub), ...(cm.deprecated ? { deprecated: true } : {}), ...(cm.replacedBy ? { replacedBy: cm.replacedBy } : {}), ...(cm.aliases ? { aliases: cm.aliases } : {}), versions };
  }
  if (p.length) return { problems: p, archives: wrote };
  const index: Index = {
    schema: "alta.index/0.1", generatedAt: now,
    repo: { id: repo.id, title: repo.title, url: repo.url, tier: repo.tier, report: repo.report },
    publishers, charts,
  };
  const problems = checkIndex(index, remoteRules());
  return problems.length ? { problems, archives: wrote } : { index, problems: [], archives: wrote };
}

/** `alta repo index <folder> [--out <file>] [--archives <url>] [--checkouts <dir>] [--commit <sha>] [--previous <file>]`. */
export async function repoIndex(folder: string | undefined, o: BuildOptions & { json?: boolean }, io: RepoIO): Promise<number> {
  if (!folder) { io.err("usage: alta repo index <folder> [--out <file>] [--archives <url>] [--checkouts <dir>] [--commit <sha>] [--previous <file>]"); return 2; }
  if (o.commit !== undefined && !/^[0-9a-f]{40}$/.test(o.commit)) { io.err("--commit: a full commit (40 hex characters)"); return 2; }
  const at = resolve(io.cwd, folder);
  const r = await buildIndex(at, { ...o, now: process.env.SOURCE_DATE_EPOCH ? new Date(Number(process.env.SOURCE_DATE_EPOCH) * 1000).toISOString().replace(/\.\d+Z$/, "Z") : undefined }, io.cwd);
  if (!r.index) { io.err(`no index written:\n  ${r.problems.join("\n  ")}`); return 1; }
  const out = resolve(io.cwd, o.out ?? join(at, "index.json"));
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(r.index, null, 2) + "\n");
  const n = Object.keys(r.index.charts).length;
  io.out(o.json ? JSON.stringify({ schema: "alta.repo-index/1", out, charts: n, archives: r.archives }, null, 2)
    : `wrote ${out}: ${n} chart${n === 1 ? "" : "s"}${r.archives.length ? `, ${r.archives.length} archive${r.archives.length === 1 ? "" : "s"}` : ""}\n  nothing is installable until a review sets its audit (moderation.json); sign index.json before serving it`);
  return 0;
}
