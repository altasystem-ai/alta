// `alta chart inspect <id | folder> [--files] [--file <path>] [--versions] [--json]`: reads a chart without installing
// it: what it asks for, its risk level, its files, its versions. It reads a chart folder, the folders this machine
// installs from, the charts `alta pull` kept, and the cached indexes of the repositories added. Read only, no network.
// A chart Alta OS carries is read where the server reads it (docs/standards/alta-chart-extensions-0.2.md §16): the newer
// version Alta's registry signed, when it was pulled.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { CHART_ID, LOCAL_REPO_FOLDERS, pickPlace, type ChartPlace } from "../../../core/charts/catalog";
import type { Chart } from "../../../core/charts/chart";
import { riskOf } from "../../../core/charts/risk";
import { installable, tierOf, type IndexChart } from "../../../core/charts/index-format";
import { treeDigest } from "../../../packages/sdk/src/index";
import { packDir, readChart, readTree } from "../../../packages/sdk/src/node";
import { chartsIn, releaseRecords, repoFolders, type ChartIO } from "./release";
import { altaHome, cachedIndexes, machinePaths, signedByAlta } from "./repos";

type Json = Record<string, any>;
const en = (x: unknown) => (x && typeof x === "object" ? String((x as Json).en ?? "") : String(x ?? ""));
const readJson = (f: string): Json | null => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
const TEXT = /\.(md|json|txt|toml|ya?ml|sh|py|js|mjs|ts)$/i;

export interface InspectOptions { files?: boolean; file?: string; versions?: boolean; json?: boolean }

/** Where a chart is read from: a folder (yours, a repository folder of this machine, a pulled chart) or an index only. */
interface Found { chart?: Chart; folder?: string; from: string; index?: { repo: string; entry: IndexChart } }

/** Where the Mac app keeps the copy of Alta OS its engine runs from: with it, a carried module can be replaced. */
const APP_COPY = ["alta_system", "alta-os", ".alta-copy.json"];

/** The newer version of a carried chart that the server reads in its place: pulled, with the files Alta's index lists. */
function newerSigned(shipped: Chart, folder: string, from: string): { chart: Chart; folder: string; repo: string } | undefined {
  const id = shipped.id;
  const byEngine = shipped.kind === "package" || (shipped.parts ?? []).some(p => p.do === "workflow.install");
  const fixed = from === "engine" || from === "agents" || (byEngine && !existsSync(join(altaHome(), ...APP_COPY)));
  const places: ChartPlace[] = [{ folder, from, version: shipped.version, by: "shipped", ...(shipped.status === "soon" ? { soon: true } : {}) }];
  const charts = new Map<string, Chart>();
  for (const { name, index } of cachedIndexes()) {
    const entry = index.charts?.[id], at = join(machinePaths().pulled, name, id);
    const chart = entry && tierOf(index, entry) === "official" && signedByAlta(name) ? readChart(at) as Chart | undefined : undefined;
    const v = chart && entry.versions.find(x => x.version === chart.version);
    if (!chart || !v || !installable(entry, v).ok || treeDigest(readTree(at)) !== v.digest) continue;
    charts.set(at, chart);
    places.push({ folder: at, from: name, version: chart.version, by: "alta" });
  }
  const p = pickPlace(places, { altaId: true, fixed }), chart = p && charts.get(p.folder);
  return p && chart ? { chart, folder: p.folder, repo: p.from } : undefined;
}

function find(what: string, io: ChartIO): Found | string {
  const at = resolve(io.cwd, what);
  if (existsSync(join(at, "chart.json"))) {
    const c = readChart(at) as Chart | undefined;
    return c ? { chart: c, folder: at, from: "this folder" } : `${join(at, "chart.json")} is not JSON`;
  }
  if (!CHART_ID.test(what)) return `${what}: neither a chart folder nor a chart id`;
  const indexed = cachedIndexes().flatMap(c => (c.index.charts?.[what] ? [{ repo: c.name, entry: c.index.charts[what] }] : []))[0];
  for (const r of repoFolders()) {
    const hit = chartsIn(r.path).find(x => x.chart.id === what);
    const newer = hit && (LOCAL_REPO_FOLDERS as readonly string[]).includes(r.name) ? newerSigned((readChart(hit.folder) ?? hit.chart) as Chart, hit.folder, r.name) : undefined;
    if (newer) return { chart: newer.chart, folder: newer.folder, from: `pulled from ${newer.repo}`, ...(indexed ? { index: indexed } : {}) };
    if (hit) return { chart: (readChart(hit.folder) ?? hit.chart) as Chart, folder: hit.folder, from: r.name === "ALTA_CHARTS" ? "a folder of ALTA_CHARTS" : r.name === "local" ? "a copy made by alta install <folder>" : `this repository's ${r.name}/`, ...(indexed ? { index: indexed } : {}) };
  }
  const pulled = machinePaths().pulled;
  // The copies `alta install <folder>` made come first, as the server's catalog reads them.
  if (existsSync(pulled)) for (const repo of ["local", ...(readdirSync(pulled) as string[]).filter(n => !n.startsWith(".") && n !== "local").sort()]) {
    const d = join(pulled, repo, what);
    const c = readChart(d) as Chart | undefined;
    if (c?.id === what) return { chart: c, folder: d, from: repo === "local" ? "a copy made by alta install <folder>" : `pulled from ${repo}`, ...(indexed ? { index: indexed } : {}) };
  }
  if (indexed) return { from: `the index of ${indexed.repo} (not pulled: alta pull ${what})`, index: indexed };
  return `no chart ${what} here: not a folder, not in this machine's folders, not pulled, not in a cached index (alta search)`;
}

/** The versions known here: the indexes' (newest first), the copies kept for a rollback, the release's revisions. */
function versionsOf(id: string, f: Found): Json {
  const index = f.index ? f.index.entry.versions.map(v => ({
    version: v.version, created: v.created, digest: v.digest, audit: v.audit?.status, ...(v.risk ? { risk: v.risk } : {}),
    ...(v.withdrawn ? { withdrawn: en(v.withdrawn.reason) } : {}), ...(v.changes ? { changes: en(v.changes) } : {}),
  })) : [];
  const keptDir = join(machinePaths().pulled, ".versions", id);
  const kept = existsSync(keptDir) ? (readdirSync(keptDir) as string[]).filter(v => existsSync(join(keptDir, v, "chart.json"))).sort() : [];
  const { current, releases } = releaseRecords(id);
  return { ...(f.index ? { repo: f.index.repo } : {}), index, kept, installed: current ? { version: current.version, revision: current.revision ?? 1, ...(current.pinned ? { pinned: current.pinReason ?? "" } : {}) } : null,
    revisions: releases.map(r => ({ revision: r.revision, version: r.version, reason: r.reason, date: r.date })) };
}

/** The files an agent is written from, as the author names them. */
const filesOf = (a: Json): string[] => ((a.files ?? []) as (string | { from: string[] })[]).flatMap(f => (typeof f === "string" ? [f] : f.from));

/** The chart in a few lines: what it is, what it asks for, how risky. */
function summaryLines(c: Chart): string[] {
  const x = c as unknown as Json;
  const risk = riskOf(c);
  const lines = [`${c.id} ${c.version} (${c.kind})  ${en(c.title)}`, `  ${en(c.summary)}`];
  const who = x.author;
  const row = (k: string, v: unknown) => { if (v !== undefined && v !== "" && !(Array.isArray(v) && !v.length)) lines.push(`${k.padEnd(13)} ${Array.isArray(v) ? v.join(", ") : String(v)}`); };
  row("publisher:", who);
  row("license:", x.license);
  row("price:", x.price);
  row("privacy:", x.privacy ?? "personal");
  row("locality:", x.locality ?? "not declared");
  lines.push(`${"risk:".padEnd(13)} ${risk.level}`, ...risk.reasons.map(r => `  - ${r.en}`));
  row("capabilities:", x.capabilities);
  for (const a of (x.agents ?? []) as Json[]) {
    const t = a.permissions?.tools ?? {};
    lines.push(`${"agent:".padEnd(13)} ${a.id} (${en(a.name)}): files ${filesOf(a).join(", ") || "none"}; tools ${(t.allow ?? []).join(", ") || "none"}`);
  }
  row("requires:", ((x.requires?.charts ?? []) as Json[]).map(r => `${r.id}${r.version ? ` ${r.version}` : ""}${r.optional ? " (optional)" : ""}${r.when ? ` (when ${r.when.value} is ${r.when.is.join(" or ")})` : ""}`));
  row("values:", Object.entries((x.values ?? {}) as Json).map(([k, v]) => `${k}${v?.default !== undefined ? ` = ${JSON.stringify(v.default)}` : ""}`));
  row("sign-ins:", Object.entries((x.signins ?? {}) as Json).map(([k, s]) => `${k} (${s.use})`));
  row("parts:", ((x.parts ?? []) as Json[]).map(p => `${p.id} (${p.do})`));
  row("services:", ((x.external?.services ?? []) as Json[]).map(s => s.name));
  row("ready when:", ((x.proofs?.ready ?? []) as Json[]).map(p => `${p.type}${p.id ? ` ${p.id}` : ""}`));
  return lines;
}

export function inspect(what: string | undefined, o: InspectOptions, io: ChartIO): number {
  if (!what) { io.err("usage: alta chart inspect <id | folder> [--files] [--file <path>] [--versions] [--json]"); return 2; }
  const f = find(what, io);
  if (typeof f === "string") { io.err(f); return 1; }
  const id = f.chart?.id ?? what;

  if (o.file !== undefined) {
    if (!f.folder) { io.err(`${id} is only in an index here: alta pull ${id}, then inspect its files`); return 1; }
    const p = resolve(f.folder, o.file);
    if (!(p.startsWith(f.folder + sep)) || relative(f.folder, p).split(sep).includes("..")) { io.err(`--file: a path inside the chart (${o.file} is not)`); return 2; }
    if (!existsSync(p) || !statSync(p).isFile()) { io.err(`--file: ${o.file} is not a file of ${id} (alta chart inspect ${what} --files)`); return 1; }
    if (!TEXT.test(p) || statSync(p).size > 1 << 20) { io.err(`--file: ${o.file} is not a text file this command prints`); return 1; }
    const text = readFileSync(p, "utf8");
    io.out(o.json ? JSON.stringify({ schema: "alta.inspect/1", chart: id, file: o.file, text }, null, 2) : text.replace(/\n$/, ""));
    return 0;
  }

  let packed: ReturnType<typeof packDir> | undefined;
  if (f.folder && (o.files || o.json)) { try { packed = packDir(f.folder); } catch (e) { io.err((e as Error).message); return 1; } }
  const versions = o.versions || o.json ? versionsOf(id, f) : undefined;
  const indexHead = f.index?.entry;
  if (o.json) {
    io.out(JSON.stringify({
      schema: "alta.inspect/1", chart: id, from: f.from,
      ...(f.chart ? { version: f.chart.version, kind: f.chart.kind, title: f.chart.title, summary: f.chart.summary, risk: riskOf(f.chart), definition: f.chart } : { kind: indexHead?.kind, title: indexHead?.title, summary: indexHead?.summary }),
      ...(packed ? { tree: packed.tree, files: packed.files } : {}), versions,
    }, null, 2));
    return 0;
  }
  const lines = f.chart ? summaryLines(f.chart) : [`${id} (${indexHead?.kind})  ${en(indexHead?.title)}`, `  ${en(indexHead?.summary)}`, `${"risk:".padEnd(13)} ${indexHead?.versions[0]?.risk ?? "not computed by the index"}`];
  lines.splice(2, 0, `${"read from:".padEnd(13)} ${f.from}`);
  if (o.files) {
    if (!packed) lines.push("", "files: not here (alta pull it first)");
    else lines.push("", `files (${packed.files.length}, tree digest ${packed.tree}):`, ...packed.files.map(x => `  ${x.path.padEnd(40)} ${String(x.size).padStart(7)}  ${x.sha256.slice(0, 12)}`));
  }
  if (versions) {
    lines.push("", "versions:");
    if (versions.index.length) lines.push(`  in the index of ${versions.repo}:`, ...versions.index.map((v: Json) => `    ${String(v.version).padEnd(10)} ${String(v.created).slice(0, 10)}  audit ${v.audit}${v.withdrawn ? `  withdrawn: ${v.withdrawn}` : ""}`));
    else lines.push("  in an index: none (alta repo update, then alta search)");
    lines.push(`  kept on this machine for a rollback: ${versions.kept.length ? versions.kept.join(", ") : "none"}`);
    lines.push(versions.installed ? `  installed: ${versions.installed.version}, revision ${versions.installed.revision}${versions.installed.pinned !== undefined ? `, pinned: ${versions.installed.pinned}` : ""} (alta status --history ${id})` : "  installed: no");
  }
  if (!o.files && !o.versions) lines.push("", `more: --files, --file <path>, --versions, --json`);
  io.out(lines.join("\n"));
  return 0;
}
