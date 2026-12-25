// `alta search [<words>] [--locality …] [--kind …] [--tier …] [--free] [--fits] [--repo <name>] [--json]` (alias:
// `alta repo search`): the charts of this machine's folders and of the cached indexes of the repositories added. It
// reads the caches only, never the network (`alta repo update` refreshes them).

import { hostOf, REF_HOSTS } from "../../../core/platform/platform";
import { LOCALITIES, TIERS, searchIndex, versionOf, chartEntryOf, type Index, type IndexChart, type Locality, type SearchHit, type Tier } from "../../../core/charts/index-format";
import { CHART_KINDS } from "../../../core/charts/chart";
import { chartsIn, repoFolders } from "./release";
import { cachedIndexes, repoNames, reposProblem, type RepoIO } from "./repos";

type Json = Record<string, any>;
export interface SearchRow {
  repo: string; chart: string; version: string; kind: string; summary: string; title: string;
  locality: string; tier: Tier; installable: boolean; installableVersion?: string; why?: string; note?: string;
}

/** The charts of the local folders as an index (they are on this machine: trusted as their owner put them there). */
function localIndex(name: string, path: string, seen: Set<string>): Index {
  const charts: Record<string, IndexChart> = {};
  const publishers: Index["publishers"] = {};
  for (const { chart: c } of chartsIn(path)) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    const raw = c as unknown as Json;
    const pub = typeof raw.publisher?.id === "string" ? raw.publisher.id : String(raw.author ?? "unknown").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+/, "") || "unknown";
    publishers[pub] = { name: String(raw.publisher?.name ?? raw.author ?? pub), tier: raw.origin === "alta" ? "official" : "community" };
    charts[c.id] = { ...chartEntryOf(raw, pub), versions: [versionOf(raw, { digest: "0".repeat(64), created: "", source: { git: "", commit: "" }, audit: { status: "pass", by: "this machine" } })] };
  }
  return { schema: "alta.index/0.1", generatedAt: "", repo: { id: name, title: { en: name, fr: name }, url: "", tier: "community", report: "" }, publishers, charts };
}

const en = (x: unknown) => (x && typeof x === "object" ? String((x as Json).en ?? "") : String(x ?? ""));

export function search(words: string[], o: { locality?: string; kind?: string; tier?: string; free?: boolean; fits?: boolean; repo?: string; json?: boolean }, io: RepoIO): number {
  if (o.locality !== undefined && !(LOCALITIES as readonly string[]).includes(o.locality)) { io.err(`--locality: one of ${LOCALITIES.join(", ")}`); return 2; }
  if (o.kind !== undefined && !(CHART_KINDS as readonly string[]).includes(o.kind)) { io.err(`--kind: one of ${CHART_KINDS.join(", ")}`); return 2; }
  if (o.tier !== undefined && !(TIERS as readonly string[]).includes(o.tier)) { io.err(`--tier: one of ${TIERS.join(", ")}`); return 2; }
  const unread = reposProblem();
  if (unread) { io.err(unread); return 1; }
  const locals = repoFolders();
  const remoteNames = repoNames();
  if (o.repo && !locals.some(r => r.name === o.repo) && !remoteNames.includes(o.repo)) { io.err(`--repo: no repository named ${o.repo} (alta repo list)`); return 2; }
  const fits = o.fits ? (process.platform === "darwin" ? REF_HOSTS.local : hostOf(process.platform, process.arch, "local", ["terminal"])) : undefined;
  const q = { words, locality: o.locality as Locality | undefined, kind: o.kind, tier: o.tier as Tier | undefined, free: o.free, fits };
  const seen = new Set<string>();
  const sources: { name: string; index: Index; local: boolean }[] = [
    ...locals.map(r => ({ name: r.name, index: localIndex(r.name, r.path, seen), local: true })),
    ...cachedIndexes().map(c => ({ name: c.name, index: c.index, local: false })),
  ].filter(s => !o.repo || s.name === o.repo);
  const rows: SearchRow[] = sources.flatMap(s => searchIndex(s.index, q).map((h: SearchHit) => ({
    repo: s.name, chart: h.id, version: h.installableVersion ?? h.version, kind: h.kind, summary: en(h.summary), title: en(h.title),
    locality: h.localityNote ?? h.locality ?? "not declared", tier: s.local ? (h.tier === "official" ? "official" : "community") : h.tier,
    installable: h.installable.ok, ...(h.installableVersion ? { installableVersion: h.installableVersion } : {}),
    ...(!h.installable.ok ? { why: h.installable.why } : h.installable.note ? { note: h.installable.note } : {}),
  })));
  if (o.json) { io.out(JSON.stringify({ schema: "alta.search/1", charts: rows }, null, 2)); return 0; }
  if (!rows.length) {
    io.out(remoteNames.length || locals.length ? "no chart found" : "no chart found (no repository added: alta repo add <name> <url>, then alta repo update)");
    return 0;
  }
  io.out([`${"CHART".padEnd(24)} ${"VERSION".padEnd(10)} ${"KIND".padEnd(11)} ${"LOCALITY".padEnd(15)} ${"REPO".padEnd(14)} SUMMARY`,
    ...rows.flatMap(r => [`${r.chart.padEnd(24)} ${r.version.padEnd(10)} ${r.kind.padEnd(11)} ${r.locality.padEnd(15)} ${r.repo.padEnd(14)} ${r.summary}`,
      ...(r.why ? [`${"".padEnd(25)}not installable: ${r.why}`] : r.note ? [`${"".padEnd(25)}${r.note}`] : [])])].join("\n"));
  return 0;
}
