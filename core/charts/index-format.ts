// The index of a chart repository (alta.index/0.1, docs/standards/alta-index-0.1.md): every version of every chart,
// with its digest, archive, source, locality and audit status. Pure: no disk, no network. The CLI fetches and caches
// indexes (tools/cli/src/repos.ts), the machine's server lists them (server/lib/market.mjs).

import { CHART_ID, type Catalog, type CatalogEntry } from "./catalog";
import { CHART_KINDS, isContentChart, RESERVED_PREFIXES, reservedPrefix } from "./chart";
import { compare, parseVersion } from "./semver";
import { withAsked } from "./asked";
import { candidates, NEED_KINDS, needsOf, PROVIDER_IDS, sitesOf, type NeedKind } from "./needs";
import { pluginAlone } from "../plugins/expand";
import { PLUGIN_LEFT, type PluginLeft } from "../plugins/plugin";
import { supports, type Host, type Support } from "../platform/platform";

export const INDEX_SCHEMA = "alta.index/0.1";
export const REPO_ID = /^[a-z][a-z0-9-]{1,31}$/;
export const PUBLISHER_ID = /^[a-z0-9][a-z0-9-]{1,38}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const COMMIT = /^[0-9a-f]{40}$/;
const ISO = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/;
const BASE64 = /^[A-Za-z0-9+/]{20,}={0,2}$/;

export type Text = { en: string; fr: string };
export type Locality = "local" | "local-first" | "cloud";
export const LOCALITIES: readonly Locality[] = ["local", "local-first", "cloud"];
export const LOCALITY_CHECKS = ["declared", "linted", "tested"] as const;
export const RISKS = ["low", "medium", "high", "critical"] as const;
export const AUDIT_STATUSES = ["pass", "review", "warn", "malicious", "pending", "error"] as const;
export type AuditStatus = (typeof AUDIT_STATUSES)[number];
/** The statuses that let a version be installed; the others block it. */
export const AUDIT_INSTALLABLE: readonly AuditStatus[] = ["pass", "review", "warn"];
export const TIERS = ["official", "verified", "community"] as const;
export type Tier = (typeof TIERS)[number];
export const SERVICE_PHASES = ["install", "run"] as const;
export const SERVICE_ACCOUNTS = ["none", "free", "paid"] as const;
export const ATTESTATION_TYPES = ["publish", "review", "provenance"] as const;

export interface IndexNeed { id: string; kind: NeedKind; providers: string[]; local: boolean; optional?: boolean; sites?: string[] }
export interface IndexService { id: string; name: string; hosts: string[]; phase: ("install" | "run")[]; required: boolean; account: "none" | "free" | "paid" }
/** What Alta takes of an Agent Plugin, by the names it has there, and what it leaves out, each with its sentence. */
export interface IndexPlugin { skills: string[]; servers: string[]; left: Pick<PluginLeft, "what" | "name" | "msg">[] }
export interface IndexVersion {
  version: string; created: string;
  digest: string;
  archive?: { url: string; sha256: string; size: number };
  source: { git: string; commit: string; ref?: string; path?: string };
  license: string; price: "free" | "paid";
  pricing?: { model: "one-time" | "subscription"; amount: number; currency: string; interval?: "month" | "year" };
  locality?: Locality;
  localityRange?: { best: Locality; worst: Locality };
  localityCheck: (typeof LOCALITY_CHECKS)[number];
  services: IndexService[];
  /** What it needs (a mind, a channel), each with the providers it may be bound to and whether one is local. */
  needs?: IndexNeed[];
  /** Only on a chart that is one Agent Plugin and nothing else. */
  plugin?: IndexPlugin;
  capabilities: string[];
  risk?: (typeof RISKS)[number];
  support: Support;
  resources?: unknown; requires?: unknown;
  audit: { status: AuditStatus; at?: string; by?: string };
  attestations?: { type: (typeof ATTESTATION_TYPES)[number]; url: string; keyid?: string }[];
  changes?: Text;
  withdrawn?: { at: string; reason: Text };
}
export interface IndexChart {
  publisher: string;
  kind: string; title: Text; summary: Text; categories?: string[]; keywords?: string[]; icon?: string; homepage?: string;
  deprecated?: boolean; replacedBy?: string; aliases?: string[];
  versions: IndexVersion[];
}
export interface Publisher { name: string; url?: string; tier: Tier; keys?: { id: string; alg: "ed25519"; public: string; revoked?: string }[] }
export interface Index {
  schema: typeof INDEX_SCHEMA;
  generatedAt: string;
  repo: { id: string; title: Text; url: string; tier: "official" | "community"; report: string };
  publishers: Record<string, Publisher>;
  charts: Record<string, IndexChart>;
}

export interface UrlRules { allowLoopbackHttp?: boolean }

/** Problems of an address an index may name (empty = an https URL without credentials). */
export function urlProblem(u: unknown, rules: UrlRules = {}): string | undefined {
  if (typeof u !== "string") return "must be an address";
  let url: URL;
  try { url = new URL(u); } catch { return "must be an address"; }
  if (url.username || url.password) return "must not carry a user name or a password";
  if (url.protocol === "https:") return undefined;
  if (url.protocol === "http:" && rules.allowLoopbackHttp && url.hostname === "127.0.0.1") return undefined;
  return "must be an https address";
}

const isText = (t: unknown): t is Text => !!t && typeof t === "object" && typeof (t as Text).en === "string" && !!(t as Text).en && typeof (t as Text).fr === "string" && !!(t as Text).fr;
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const oneOf = (xs: readonly string[], v: unknown) => typeof v === "string" && xs.includes(v);

/** Problems of an index (empty = valid). */
export function checkIndex(x: unknown, rules: UrlRules = {}): string[] {
  const p: string[] = [];
  if (!isObj(x)) return ["not an object"];
  const o = x as unknown as Index;
  if (o.schema !== INDEX_SCHEMA) return [`schema must be ${INDEX_SCHEMA}`];
  if (typeof o.generatedAt !== "string" || !ISO.test(o.generatedAt)) p.push("generatedAt must be an ISO date");
  const url = (at: string, u: unknown) => { const w = urlProblem(u, rules); if (w) p.push(`${at} ${w}`); };
  const r = o.repo;
  if (!isObj(r)) p.push("repo missing");
  else {
    if (typeof r.id !== "string" || !REPO_ID.test(r.id)) p.push("repo.id malformed");
    if (!isText(r.title)) p.push("repo.title needs en and fr");
    url("repo.url", r.url);
    url("repo.report", r.report);
    if (!oneOf(["official", "community"], r.tier)) p.push("repo.tier must be official or community");
  }
  const pubs = isObj(o.publishers) ? o.publishers : (p.push("publishers missing"), {} as Record<string, Publisher>);
  for (const [id, pub] of Object.entries(pubs)) {
    const at = `publisher ${id}`;
    if (!PUBLISHER_ID.test(id)) p.push(`${at}: id malformed`);
    if (!isObj(pub)) { p.push(`${at}: not an object`); continue; }
    if (typeof pub.name !== "string" || !pub.name) p.push(`${at}: name needed`);
    if (pub.url !== undefined) url(`${at}: url`, pub.url);
    if (!oneOf(TIERS, pub.tier)) p.push(`${at}: tier must be official, verified or community`);
    if (pub.tier === "official" && r?.tier !== "official") p.push(`${at}: an official publisher only in an official repository`);
    if (pub.keys !== undefined) {
      if (!Array.isArray(pub.keys)) p.push(`${at}: keys must be a list`);
      else for (const k of pub.keys) {
        if (!isObj(k) || typeof k.id !== "string" || !k.id || k.alg !== "ed25519" || typeof k.public !== "string" || !BASE64.test(k.public)) p.push(`${at}: a key is { id, alg: "ed25519", public: base64 }`);
        else if (k.revoked !== undefined && (typeof k.revoked !== "string" || !ISO.test(k.revoked))) p.push(`${at}: key ${k.id}: revoked must be an ISO date`);
      }
    }
  }
  if (!isObj(o.charts)) return [...p, "charts missing"];
  for (const [id, c] of Object.entries(o.charts)) {
    const at = `chart ${id}`;
    if (!CHART_ID.test(id)) p.push(`${at}: id malformed`);
    if (!isObj(c)) { p.push(`${at}: not an object`); continue; }
    if (reservedPrefix(id) && !(isObj(r) && r.tier === "official" && typeof c.publisher === "string" && pubs[c.publisher]?.tier === "official"))
      p.push(`${at}: the prefix ${reservedPrefix(id)} is reserved (${RESERVED_PREFIXES.join(", ")}): only an official publisher in an official repository lists it`);
    if (typeof c.publisher !== "string" || !pubs[c.publisher]) p.push(`${at}: publisher must be one of the publishers listed`);
    if (!oneOf(CHART_KINDS, c.kind)) p.push(`${at}: unknown kind`);
    if (!isText(c.title) || !isText(c.summary)) p.push(`${at}: title and summary need en and fr`);
    if (c.icon !== undefined) url(`${at}: icon`, c.icon);
    if (c.homepage !== undefined) url(`${at}: homepage`, c.homepage);
    for (const k of ["categories", "keywords", "aliases"] as const) if (c[k] !== undefined && (!Array.isArray(c[k]) || !(c[k] as unknown[]).every(s => typeof s === "string" && s))) p.push(`${at}: ${k} must be a list of words`);
    for (const a of (Array.isArray(c.aliases) ? c.aliases : [])) if (!CHART_ID.test(a)) p.push(`${at}: alias ${a} is not a chart id`);
    if (c.deprecated !== undefined && typeof c.deprecated !== "boolean") p.push(`${at}: deprecated must be true or false`);
    if (c.replacedBy !== undefined && (typeof c.replacedBy !== "string" || !CHART_ID.test(c.replacedBy))) p.push(`${at}: replacedBy must be a chart id`);
    if (!Array.isArray(c.versions) || !c.versions.length) { p.push(`${at}: versions needed`); continue; }
    const seen = new Set<string>();
    c.versions.forEach((v, i) => {
      const vat = `${at}@${isObj(v) ? v.version : i}`;
      if (!isObj(v)) { p.push(`${vat}: not an object`); return; }
      if (!parseVersion(v.version)) { p.push(`${vat}: version must be semver`); return; }
      if (seen.has(v.version)) p.push(`${vat}: listed twice`);
      seen.add(v.version);
      const prev = c.versions[i - 1];
      if (i > 0 && parseVersion(prev?.version) && compare(prev.version, v.version) <= 0) p.push(`${vat}: versions must be newest first`);
      if (i < c.versions.length - 1 && !isText(v.changes)) p.push(`${vat}: a version after the first needs changes (en and fr)`);
      if (v.changes !== undefined && !isText(v.changes)) p.push(`${vat}: changes needs en and fr`);
      if (typeof v.created !== "string" || !ISO.test(v.created)) p.push(`${vat}: created must be an ISO date`);
      if (typeof v.digest !== "string" || !SHA256.test(v.digest)) p.push(`${vat}: digest must be a sha256 (64 hex)`);
      if (v.archive !== undefined) {
        if (!isObj(v.archive)) p.push(`${vat}: archive malformed`);
        else {
          url(`${vat}: archive.url`, v.archive.url);
          if (typeof v.archive.sha256 !== "string" || !SHA256.test(v.archive.sha256)) p.push(`${vat}: archive.sha256 must be a sha256 (64 hex)`);
          if (!Number.isInteger(v.archive.size) || v.archive.size <= 0) p.push(`${vat}: archive.size must be a number of bytes`);
        }
      }
      if (!isObj(v.source)) p.push(`${vat}: source needed`);
      else {
        url(`${vat}: source.git`, v.source.git);
        if (typeof v.source.commit !== "string" || !COMMIT.test(v.source.commit)) p.push(`${vat}: source.commit must be a full commit (40 hex)`);
        if (v.source.ref !== undefined && (typeof v.source.ref !== "string" || !/^[A-Za-z0-9._/-]{1,100}$/.test(v.source.ref))) p.push(`${vat}: source.ref malformed`);
        if (v.source.path !== undefined && (typeof v.source.path !== "string" || !/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/.test(v.source.path) || v.source.path.split("/").includes(".."))) p.push(`${vat}: source.path must be a relative folder`);
      }
      if (typeof v.license !== "string" || !v.license) p.push(`${vat}: license needed`);
      if (v.price !== "free" && v.price !== "paid") p.push(`${vat}: price must be free or paid`);
      if ((v.price === "paid" || v.pricing !== undefined) && r?.tier === "community") p.push(`${vat}: paid charts are not open yet (a community repository lists free charts only)`);
      else if (v.price === "paid" && !isObj(v.pricing)) p.push(`${vat}: a paid version has its pricing`);
      if (v.price === "free" && v.pricing !== undefined) p.push(`${vat}: a free version has no pricing`);
      if (isObj(v.pricing)) {
        const pr = v.pricing;
        if (!oneOf(["one-time", "subscription"], pr.model)) p.push(`${vat}: pricing.model must be one-time or subscription`);
        if (typeof pr.amount !== "number" || !(pr.amount > 0)) p.push(`${vat}: pricing.amount must be a positive number`);
        if (typeof pr.currency !== "string" || !/^[A-Z]{3}$/.test(pr.currency)) p.push(`${vat}: pricing.currency must be an ISO 4217 code`);
        if (pr.interval !== undefined && !oneOf(["month", "year"], pr.interval)) p.push(`${vat}: pricing.interval must be month or year`);
        if (pr.model === "subscription" && pr.interval === undefined) p.push(`${vat}: a subscription has an interval`);
      }
      if (v.locality !== undefined && !oneOf(LOCALITIES, v.locality)) p.push(`${vat}: locality must be local, local-first or cloud`);
      if (v.localityRange !== undefined && (!isObj(v.localityRange) || !oneOf(LOCALITIES, v.localityRange.best) || !oneOf(LOCALITIES, v.localityRange.worst))) p.push(`${vat}: localityRange is { best, worst }, each local, local-first or cloud`);
      if (!oneOf(LOCALITY_CHECKS, v.localityCheck)) p.push(`${vat}: localityCheck must be declared, linted or tested`);
      if (!Array.isArray(v.services)) p.push(`${vat}: services must be a list`);
      else for (const s of v.services) {
        if (!isObj(s) || typeof s.id !== "string" || !s.id || typeof s.name !== "string" || !s.name) { p.push(`${vat}: a service has an id and a name`); continue; }
        if (!Array.isArray(s.hosts) || !s.hosts.every(h => typeof h === "string" && /^(\*\.)?[a-z0-9.-]+$/.test(h))) p.push(`${vat}: service ${s.id}: hosts must be host names`);
        if (!Array.isArray(s.phase) || !s.phase.length || !s.phase.every(x => oneOf(SERVICE_PHASES, x))) p.push(`${vat}: service ${s.id}: phase is a list of install, run`);
        if (typeof s.required !== "boolean") p.push(`${vat}: service ${s.id}: required must be true or false`);
        if (!oneOf(SERVICE_ACCOUNTS, s.account)) p.push(`${vat}: service ${s.id}: account must be none, free or paid`);
      }
      if (v.needs !== undefined) {
        if (!Array.isArray(v.needs)) p.push(`${vat}: needs must be a list`);
        else for (const n of v.needs) {
          if (!isObj(n) || typeof n.id !== "string" || !oneOf(NEED_KINDS, n.kind) || !Array.isArray(n.providers) || !n.providers.every(x => oneOf(PROVIDER_IDS, x)) || typeof n.local !== "boolean") p.push(`${vat}: a need is { id, kind (${NEED_KINDS.join(", ")}), providers, local }`);
        }
      }
      if (v.plugin !== undefined) {
        const g = v.plugin, names = (x: unknown) => Array.isArray(x) && x.every(n => typeof n === "string" && n);
        if (c.kind !== "skill") p.push(`${vat}: plugin: only a skill chart is an Agent Plugin`);
        if (!isObj(g) || !names(g.skills) || !names(g.servers) || !Array.isArray(g.left) || !g.left.every(l => isObj(l) && oneOf(PLUGIN_LEFT, l.what) && typeof l.name === "string" && isText(l.msg)))
          p.push(`${vat}: plugin is { skills, servers, left: [ { what (${PLUGIN_LEFT.join(", ")}), name, msg: en and fr } ] }`);
      }
      if (!Array.isArray(v.capabilities) || !v.capabilities.every(x => typeof x === "string")) p.push(`${vat}: capabilities must be a list`);
      if (v.risk !== undefined && !oneOf(RISKS, v.risk)) p.push(`${vat}: risk must be low, medium or high`);
      if (!isObj(v.support) || !Array.isArray(v.support.platforms)) p.push(`${vat}: support needed (copied from the chart)`);
      if (!isObj(v.audit) || !oneOf(AUDIT_STATUSES, v.audit.status)) p.push(`${vat}: audit.status must be one of ${AUDIT_STATUSES.join(", ")}`);
      else if (v.audit.at !== undefined && (typeof v.audit.at !== "string" || !ISO.test(v.audit.at))) p.push(`${vat}: audit.at must be an ISO date`);
      if (v.attestations !== undefined) {
        if (!Array.isArray(v.attestations)) p.push(`${vat}: attestations must be a list`);
        else for (const a of v.attestations) {
          if (!isObj(a) || !oneOf(ATTESTATION_TYPES, a.type)) { p.push(`${vat}: an attestation's type is publish, review or provenance`); continue; }
          url(`${vat}: attestation url`, a.url);
        }
      }
      if (v.withdrawn !== undefined && (!isObj(v.withdrawn) || typeof v.withdrawn.at !== "string" || !ISO.test(v.withdrawn.at) || !isText(v.withdrawn.reason))) p.push(`${vat}: withdrawn is { at: ISO date, reason: en and fr }`);
    });
  }
  return p;
}

export type Installable = { ok: true; note?: string } | { ok: false; reason: "withdrawn" | "pending" | "error" | "malicious" | "deprecated"; why: string };

/** May this version be pulled and installed? If not, the sentence that says why (alta-index-0.1 §4). */
export function installable(c: Pick<IndexChart, "deprecated" | "replacedBy">, v: Pick<IndexVersion, "withdrawn" | "audit">): Installable {
  if (v.withdrawn) return { ok: false, reason: "withdrawn", why: `withdrawn by the repository on ${v.withdrawn.at.slice(0, 10)}: ${v.withdrawn.reason.en}` };
  const s = v.audit?.status;
  if (s === "pending" || s === undefined) return { ok: false, reason: "pending", why: "its review is not finished: nothing is installable while a review is pending" };
  if (s === "error") return { ok: false, reason: "error", why: "its review failed to run: it stays blocked until a review passes" };
  if (s === "malicious") return { ok: false, reason: "malicious", why: "the review found it harmful: it is blocked" };
  if (c.deprecated && !c.replacedBy) return { ok: false, reason: "deprecated", why: "deprecated by its publisher, with nothing to replace it" };
  if (s === "review") return { ok: true, note: "a maintainer has yet to read it" };
  if (s === "warn") return { ok: true, note: "the review left a warning" };
  return { ok: true };
}

/** The newest installable version of a chart, if any. */
export function newestInstallable(c: IndexChart): IndexVersion | undefined {
  return c.versions.find(v => installable(c, v).ok);
}

export interface SearchQuery { words?: string[]; locality?: Locality; kind?: string; tier?: Tier; free?: boolean; fits?: Host; /** true: the plugins only; false: the other charts only. */ plugin?: boolean }
export interface SearchHit {
  id: string; kind: string; title: Text; summary: Text; publisher: string; tier: Tier;
  /** The newest version listed, and the newest one that is installable. */
  version: string; installableVersion?: string;
  locality?: Locality; localityNote?: "local possible" | "local-first possible";
  price: "free" | "paid";
  installable: Installable;
  deprecated?: boolean; replacedBy?: string;
  /** It is an Agent Plugin (its newest version has `plugin`). */
  plugin?: true;
}

/** The tier a chart shows: its publisher's. */
export const tierOf = (index: Index, c: IndexChart): Tier => index.publishers?.[c.publisher]?.tier ?? "community";

function localityMatch(v: IndexVersion, want: Locality): "yes" | "possible" | "no" {
  if (v.locality === want) return "yes";
  if (want !== "cloud" && v.localityRange?.best === want) return "possible";
  return "no";
}

/** The charts of an index that match a query (alta-index-0.1 §5), sorted by id. */
export function searchIndex(index: Index, q: SearchQuery = {}): SearchHit[] {
  const words = (q.words ?? []).map(w => w.toLowerCase()).filter(Boolean);
  const out: SearchHit[] = [];
  for (const [id, c] of Object.entries(index.charts ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    const head = c.versions?.[0];
    if (!head) continue;
    const tier = tierOf(index, c);
    if (q.kind && c.kind !== q.kind) continue;
    if (q.plugin !== undefined && q.plugin !== !!head.plugin) continue;
    if (q.tier && tier !== q.tier) continue;
    if (q.free && head.price !== "free") continue;
    let note: SearchHit["localityNote"];
    if (q.locality) {
      const m = localityMatch(head, q.locality);
      if (m === "no") continue;
      if (m === "possible") note = q.locality === "local" ? "local possible" : "local-first possible";
    } else if (head.locality !== "local" && head.localityRange?.best === "local") note = "local possible";
    if (q.fits && !supports(head.support, q.fits).ok) continue;
    if (words.length) {
      const hay = [id, c.title?.en, c.title?.fr, c.summary?.en, c.summary?.fr, ...(c.keywords ?? [])].join(" ").toLowerCase();
      if (!words.every(w => hay.includes(w))) continue;
    }
    const good = newestInstallable(c);
    out.push({
      id, kind: c.kind, title: c.title, summary: c.summary, publisher: c.publisher, tier,
      version: head.version, ...(good ? { installableVersion: good.version } : {}),
      ...(head.locality ? { locality: head.locality } : {}), ...(note ? { localityNote: note } : {}),
      price: head.price, installable: installable(c, good ?? head),
      ...(c.deprecated ? { deprecated: true } : {}), ...(c.replacedBy ? { replacedBy: c.replacedBy } : {}),
      ...(head.plugin ? { plugin: true as const } : {}),
    });
  }
  return out;
}

/** A catalog (alta.catalog/0.2) from an index: per chart the pinned version, else the newest installable one. */
export function catalogOf(index: Index, pins: Record<string, string> = {}): Catalog {
  const charts: CatalogEntry[] = [];
  for (const [id, c] of Object.entries(index.charts ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    const v = pins[id] ? c.versions.find(x => x.version === pins[id] && installable(c, x).ok) : newestInstallable(c);
    if (!v) continue;
    const official = index.repo?.tier === "official" && tierOf(index, c) === "official";
    charts.push({
      id, version: v.version, kind: c.kind, price: v.price,
      ...(v.price === "paid" && v.pricing ? { amount: v.pricing.amount, currency: v.pricing.currency } : {}),
      sha256: v.digest, path: id,
      origin: official ? "alta" : "community",
      ...(official ? {} : { source: { git: v.source.git, ...(v.source.ref ? { ref: v.source.ref } : {}), commit: v.source.commit, sha256: v.digest } }),
    });
  }
  return { schema: "alta.catalog/0.2", generatedAt: index.generatedAt, charts };
}

// ---------------------------------------------------------------- from a chart

type Json = Record<string, any>;

/**
 * The services of a chart's `external` block, as the index lists them. Read defensively: a chart written before the
 * field existed has none, and a malformed entry is left out (the chart's own lint reports it).
 */
export function servicesOf(chart: Json): IndexService[] {
  const list = withAsked(chart)?.external?.services;
  if (!Array.isArray(list)) return [];
  return list.filter(isObj).filter(s => typeof s.id === "string" && typeof s.name === "string").map((s: Json): IndexService => ({
    id: s.id, name: s.name,
    hosts: Array.isArray(s.hosts) ? s.hosts.filter((h: unknown) => typeof h === "string") : [],
    phase: Array.isArray(s.phase) ? s.phase.filter((x: unknown) => oneOf(SERVICE_PHASES, x)) : [],
    required: s.required !== false,
    account: oneOf(SERVICE_ACCOUNTS, s.account) ? s.account : "none",
  }));
}

/** The needs of a chart as the index lists them: the providers each may be bound to, and whether one is local. */
export function needsListOf(chart: Json): IndexNeed[] {
  return Object.values(needsOf(chart ?? {})).map(n => {
    const ps = candidates(n);
    const sites = sitesOf(n);
    // A browser runs on the host, but its sites are online: such a need is never local.
    return { id: n.id, kind: n.kind, providers: ps.map(p => p.id), local: ps.some(p => p.local) && !sites.length, ...(n.optional ? { optional: true } : {}), ...(sites.length ? { sites } : {}) };
  });
}

/** The chart-level fields of an index entry, from a chart.json. */
export function chartEntryOf(chart: Json, publisher: string): Omit<IndexChart, "versions"> {
  const meta = chart ?? {};
  return {
    publisher, kind: meta.kind, title: meta.title, summary: meta.summary,
    ...(Array.isArray(meta.categories) ? { categories: meta.categories } : {}),
    ...(Array.isArray(meta.keywords) ? { keywords: meta.keywords } : {}),
    ...(typeof meta.homepage === "string" ? { homepage: meta.homepage } : {}),
  };
}

/** One version of an index entry, from a chart (its plugins expanded, core/plugins/expand.ts) and what the builder knows about it. */
export function versionOf(chart: Json, o: { digest: string; created: string; source: IndexVersion["source"]; archive?: IndexVersion["archive"]; audit?: IndexVersion["audit"] }): IndexVersion {
  const c = chart ?? {};
  const plugin = pluginAlone(c);
  return {
    version: c.version, created: o.created, digest: o.digest,
    ...(o.archive ? { archive: o.archive } : {}),
    source: o.source,
    license: c.license, price: c.price === "paid" ? "paid" : "free",
    // A content chart is local by construction and may not say it.
    ...(oneOf(LOCALITIES, c.locality) ? { locality: c.locality } : isContentChart(c) ? { locality: "local" as const } : {}),
    localityCheck: "declared",
    services: servicesOf(c),
    ...(needsListOf(c).length ? { needs: needsListOf(c) } : {}),
    ...(plugin ? { plugin: { skills: Object.keys(plugin.skills), servers: Object.keys(plugin.servers), left: plugin.left.map(({ what, name, msg }) => ({ what, name, msg })) } } : {}),
    capabilities: Array.isArray(c.capabilities) ? c.capabilities.filter((x: unknown) => typeof x === "string") : [],
    support: c.support,
    ...(c.resources !== undefined ? { resources: c.resources } : {}),
    ...(c.requires !== undefined ? { requires: c.requires } : {}),
    audit: o.audit ?? { status: "pending" },
    ...(isText(c.changes) ? { changes: c.changes } : {}),
  };
}
