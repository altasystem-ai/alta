// The catalog a reader offers (alta.catalog/0.2), the right of use of a paid chart (alta.license/0.2) and the pinned
// git source of a community chart (docs/standards/alta-chart-extensions-0.2.md §16). Pure: the signatures themselves are checked
// by the store with the embedded public key. Also the history of a release on a machine (§14): its records, the
// refusals of a new revision (pinned, lower version) and the revision a rollback goes back to.

import { compare as compareVersions, parseVersion } from "./semver";

export const CHART_ID = /^[a-z][a-z0-9-]{1,40}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const COMMIT = /^[0-9a-f]{40}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

/** The folders of this repository a machine installs charts from (each holds chart folders, or is one). The server and `alta repo list` read the same list. `announced` holds the
 *  charts that are soon: listed with their card, never installed. */
export const LOCAL_REPO_FOLDERS = ["modules", "agents", "engine", "announced"] as const;

/** Where a community chart comes from: a git repository pinned on a full commit, with the digest of the chart tree. */
export interface ChartSource { git: string; ref?: string; commit: string; sha256: string }

export interface CatalogEntry {
  id: string; version: string; kind: string; price: "free" | "paid"; amount?: number; currency?: string;
  /** The digest of the chart tree (file paths and contents, sorted): `alta package`. */
  sha256: string;
  /** The chart folder, relative to the catalog. */
  path: string;
  default?: boolean; origin?: "alta" | "community"; source?: ChartSource;
}
export interface Catalog { schema: "alta.catalog/0.2"; generatedAt: string; charts: CatalogEntry[]; signature?: string }
/** Right of use of a paid chart, verifiable offline. */
export interface License { schema: "alta.license/0.2"; chart: string; version: string; holder: string; issuedAt: string; signature: string }

/** Problems of a git source (empty = pinned and well formed). */
export function checkSource(s: unknown): string[] {
  const o = s as ChartSource;
  if (!o || typeof o !== "object") return ["source missing"];
  const p: string[] = [];
  if (typeof o.git !== "string" || !/^https:\/\/[a-z0-9.-]+(:\d+)?\/[^\s]+$/i.test(o.git) || /@/.test(o.git.split("/")[2] ?? "")) p.push("source.git must be an https address without credentials");
  if (typeof o.commit !== "string" || !COMMIT.test(o.commit)) p.push("source.commit must be a full commit sha (40 hex characters)");
  if (typeof o.sha256 !== "string" || !SHA256.test(o.sha256)) p.push("source.sha256 must be a sha256 digest");
  if (o.ref !== undefined && (typeof o.ref !== "string" || !/^[A-Za-z0-9._/-]{1,100}$/.test(o.ref))) p.push("source.ref malformed");
  for (const k of Object.keys(o)) if (!["git", "ref", "commit", "sha256"].includes(k)) p.push(`source.${k}: unknown key (git, ref, commit, sha256)`);
  return p;
}

/** Problems of a catalog (empty = valid). */
export function checkCatalog(c: unknown, opts: { remote?: boolean; kinds?: readonly string[] } = {}): string[] {
  const o = c as Catalog;
  const p: string[] = [];
  if (!o || typeof o !== "object") return ["not an object"];
  if (o.schema !== "alta.catalog/0.2") return ["schema must be alta.catalog/0.2"];
  if (typeof o.generatedAt !== "string" || !ISO.test(o.generatedAt)) p.push("generatedAt must be an ISO date");
  if (!Array.isArray(o.charts)) return [...p, "charts missing"];
  const ids = new Set<string>();
  for (const e of o.charts) {
    if (!e || typeof e !== "object") { p.push("charts: each chart is an object"); continue; }
    const at = `chart ${e.id}`;
    if (typeof e.id !== "string" || !CHART_ID.test(e.id)) p.push(`${at}: id malformed`);
    if (ids.has(e.id)) p.push(`${at}: listed twice`);
    ids.add(e.id);
    if (!parseVersion(e.version)) p.push(`${at}: version must be semver`);
    if (opts.kinds && !opts.kinds.includes(e.kind)) p.push(`${at}: unknown kind`);
    if (!SHA256.test(e.sha256 ?? "")) p.push(`${at}: sha256 needed`);
    if (typeof e.path !== "string" || !/^[a-z0-9][a-z0-9/._-]*$/.test(e.path) || e.path.includes("..") || e.path.endsWith(".json")) p.push(`${at}: path must be the relative path of the chart folder`);
    if (e.price === "paid" && (typeof e.amount !== "number" || e.amount <= 0 || !/^[A-Z]{3}$/.test(e.currency ?? ""))) p.push(`${at}: a paid chart has an amount and a currency`);
    if (e.price !== "free" && e.price !== "paid") p.push(`${at}: price must be free or paid`);
    if (e.price === "free" && e.amount !== undefined) p.push(`${at}: a free chart has no amount`);
    if (e.default !== undefined && typeof e.default !== "boolean") p.push(`${at}: default must be true or false`);
    if (e.origin === "community" && e.default) p.push(`${at}: a community chart is never installed by default`);
    if (e.origin === "community" && !e.source) p.push(`${at}: a community chart has its pinned source`);
    if (e.source !== undefined) for (const x of checkSource(e.source)) p.push(`${at}: ${x}`);
  }
  if (opts.remote && typeof o.signature !== "string") p.push("a remote catalog must be signed");
  return p;
}

/** Problems of a right of use, by its form. */
export function checkLicense(l: unknown, chart?: { id: string; version: string }): string[] {
  const o = l as License;
  const p: string[] = [];
  if (!o || typeof o !== "object") return ["not an object"];
  if (o.schema !== "alta.license/0.2") return ["schema must be alta.license/0.2"];
  if (typeof o.chart !== "string" || !CHART_ID.test(o.chart)) p.push("chart malformed");
  if (typeof o.version !== "string" || !o.version) p.push("version needed");
  if (typeof o.holder !== "string" || !/^[A-Za-z0-9_-]{8,128}$/.test(o.holder)) p.push("holder must be an opaque id");
  if (typeof o.issuedAt !== "string" || !ISO.test(o.issuedAt)) p.push("issuedAt must be an ISO date");
  if (typeof o.signature !== "string" || !/^[A-Za-z0-9_-]{40,200}={0,2}$/.test(o.signature)) p.push("signature malformed");
  if (chart && o.chart !== chart.id) p.push("the right is for another chart");
  if (chart && o.version && o.version !== chart.version && o.version.split(".")[0] !== chart.version.split(".")[0]) p.push("the right is for another major version");
  return p;
}

// ---------------------------------------------------------------- which folder a chart is read from (§16)

/**
 * One folder of this machine that holds a chart. `by`: `developer` (a folder the owner named: the copy of `alta
 * install <folder>`, or ALTA_CHARTS), `shipped` (carried by Alta OS), `alta` (pulled, listed under an official
 * publisher in an index signed with Alta's key, its files the ones that index lists), `other` (any other pulled chart).
 * `off`: why this pulled copy is not installed (its repository withdrew or blocked the version, or it says it is Alta's).
 */
export interface ChartPlace { folder: string; from: string; version: string; by: "developer" | "shipped" | "alta" | "other"; soon?: boolean; off?: string }

/**
 * The folder a chart id is read from, among those that hold it (in the order they were found). The developer's folder
 * first; then Alta's own chart, the higher version of the one Alta OS carries and the one its registry signed (the
 * carried one at the same version; one only announced gives way to any). An id of Alta's (`altaId`) is never read from
 * another author's repository. `fixed`: the chart comes with Alta OS and only with it: nothing replaces it.
 * `repos`: the repositories the chart is installed from here: another author's chart is then read from these only, so
 * that a repository added later never takes over its updates.
 */
export function pickPlace(places: readonly ChartPlace[], { altaId = false, fixed = false, repos = [] as readonly string[] } = {}): ChartPlace | undefined {
  const shipped = places.find(p => p.by === "shipped");
  if (fixed && shipped) return shipped;
  const mine = places.find(p => p.by === "developer");
  if (mine) return mine;
  const signed = places.filter(p => p.by === "alta").reduce<ChartPlace | undefined>((a, b) => (a && compareVersions(a.version, b.version) >= 0 ? a : b), undefined);
  if (shipped && signed) return shipped.soon || compareVersions(signed.version, shipped.version) > 0 ? signed : shipped;
  if (shipped || signed || altaId) return shipped ?? signed;
  const others = places.filter(p => p.by === "other" && (!repos.length || repos.includes(p.from)));
  return others.find(p => !p.off) ?? others[0];
}

// ---------------------------------------------------------------- release history (docs/standards/alta-chart-extensions-0.2.md §14)

/** Why a revision of a release was made: `change` binds a need to another provider after the release is Ready. */
export const RELEASE_REASONS = ["install", "upgrade", "rollback", "change"] as const;
export type ReleaseReason = (typeof RELEASE_REASONS)[number];

/**
 * One revision of a release, as `~/.local/state/alta/charts/<id>/releases/<revision>.json` keeps it (mode 600). The
 * current revision is the one of `release.json`. `values` are the owner's choices (never a secret: a chart cannot
 * declare one); `valuesDigest` lets two revisions be compared without reading them; `kept` is the copy of the chart
 * folder this revision was installed from (~/.local/share/alta/charts/.versions/<id>/<version>/), what a rollback
 * installs again. `bindings`: the provider bound to each need in this revision (need id → provider id), absent for a
 * chart with no need or a record written before they were kept. `migrated`: read from an older record (release.json or
 * the archive), never written.
 */
export interface ReleaseRecord {
  chart: string; revision: number; version: string; digest: string; valuesDigest: string; values?: Record<string, unknown>;
  bindings?: Record<string, string>; date: string; reason: ReleaseReason; from?: number; kept?: string; migrated?: true;
  /** An upgrade the automatic updates made, not the owner. */
  auto?: true;
}

/** JSON with sorted keys: one text per value, whatever the order it was written in. */
export function canonicalJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v as object).sort().map(k => `${JSON.stringify(k)}:${canonicalJson((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v ?? null);
}

function asRecord(x: unknown, migrated: boolean): ReleaseRecord | null {
  const o = x as Record<string, unknown>;
  if (!o || typeof o !== "object" || typeof o.chart !== "string" || !CHART_ID.test(o.chart) || !parseVersion(o.version)) return null;
  const revision = Number(o.revision ?? 1);
  if (!Number.isInteger(revision) || revision < 1) return null;
  const reason = (RELEASE_REASONS as readonly unknown[]).includes(o.reason) ? (o.reason as ReleaseReason) : revision === 1 ? "install" : "upgrade";
  return {
    chart: o.chart, revision, version: String(o.version), digest: typeof o.digest === "string" ? o.digest : "",
    valuesDigest: typeof o.valuesDigest === "string" ? o.valuesDigest : "",
    ...(o.values && typeof o.values === "object" && !Array.isArray(o.values) ? { values: o.values as Record<string, unknown> } : {}),
    ...(o.bindings && typeof o.bindings === "object" && !Array.isArray(o.bindings) ? { bindings: Object.fromEntries(Object.entries(o.bindings).filter(([, v]) => typeof v === "string")) as Record<string, string> } : {}),
    date: String(o.date ?? o.installedAt ?? ""), reason,
    ...(Number.isInteger(o.from) ? { from: o.from as number } : {}), ...(typeof o.kept === "string" ? { kept: o.kept } : {}),
    ...(o.auto === true && reason === "upgrade" ? { auto: true as const } : {}),
    ...(migrated ? { migrated: true as const } : {}),
  };
}

/**
 * The history of one release, oldest first, one record per revision. `records` are the files of releases/; a revision
 * missing there is read from the current release.json or from the archived release records (releases installed
 * before the history existed): migrated by reading, nothing is written or deleted.
 */
export function releaseHistory(id: string, records: unknown[], current?: unknown, archived: unknown[] = []): ReleaseRecord[] {
  const by = new Map<number, ReleaseRecord>();
  for (const x of records) { const r = asRecord(x, false); if (r && r.chart === id && !by.has(r.revision)) by.set(r.revision, r); }
  const cur = asRecord(current, true);
  if (cur && cur.chart === id && !by.has(cur.revision)) by.set(cur.revision, cur);
  // Archived records only fill the revisions older than every record kept (an install from before the history), never
  // above the current one: an earlier install, uninstalled since, does not mix into this one.
  const floor = Math.min(...[...by.keys()], cur?.revision ?? Infinity);
  for (const x of archived) { const r = asRecord(x, true); if (r && r.chart === id && r.revision < floor && !by.has(r.revision)) by.set(r.revision, r); }
  return [...by.values()].sort((a, b) => a.revision - b.revision);
}

/** Why a new revision is refused before anything is written: a pinned release, or a lower version outside a rollback. */
export const UPGRADE_REFUSALS = ["Pinned", "Downgrade", "FilesEdited"] as const;
export type UpgradeRefusal = (typeof UPGRADE_REFUSALS)[number];

/** The longest reason a pin keeps. */
export const PIN_REASON_MAX = 200;

/** The problem of a pin reason, or undefined: one line of plain words, 1 to PIN_REASON_MAX characters. */
export function pinReasonProblem(s: unknown): string | undefined {
  if (typeof s !== "string" || !s.trim()) return "a reason is needed: why this version stays (one line)";
  if (s.length > PIN_REASON_MAX) return `the reason is longer than ${PIN_REASON_MAX} characters`;
  if (/[\u0000-\u001f]/.test(s)) return "the reason is one line of text";
  return undefined;
}

/**
 * Can a release go from `installed` to `target`: null, or the refusal and one line. A pinned release never changes,
 * not even forced (unpin it first); a lower version is refused outside a rollback (`alta rollback`); the same version
 * again is allowed (new values, or the files written again).
 */
export function revisionRefusal(installed: { version: string; pinned?: boolean; pinReason?: string } | null | undefined, target: string, reason: ReleaseReason): { refusal: UpgradeRefusal; detail: string } | null {
  if (!installed) return null;
  if (installed.pinned) return { refusal: "Pinned", detail: `pinned at ${installed.version}${installed.pinReason ? `: ${installed.pinReason}` : ""}` };
  if (reason !== "rollback" && parseVersion(installed.version) && parseVersion(target) && compareVersions(target, installed.version) < 0)
    return { refusal: "Downgrade", detail: `${target} is lower than the installed ${installed.version}: going back is a rollback (alta rollback)` };
  return null;
}

/**
 * Whether automatic updates take this release to the catalog's version: a newer version, a release neither pinned
 * (updates turned off) nor being removed, and a version above the one the owner went back from (`left`). The upgrade
 * keeps the release's values and bindings.
 */
export function updateDue(installed: { version: string; pinned?: boolean; removing?: boolean; left?: string } | null | undefined, offered: unknown): boolean {
  if (!installed || installed.pinned || installed.removing || typeof offered !== "string" || wasLeft(installed, offered)) return false;
  return !!parseVersion(installed.version) && !!parseVersion(offered) && compareVersions(offered, installed.version) > 0;
}

/** Whether the owner went back from this version, or from one above it (RFC 0090): only their own update installs it. */
export function wasLeft(installed: { left?: string } | null | undefined, offered: string): boolean {
  return !!parseVersion(installed?.left) && !!parseVersion(offered) && compareVersions(offered, installed!.left!) <= 0;
}

/**
 * The `left` of a new revision (RFC 0090): the highest version the owner went back from, while it is above the
 * revision's own; undefined once that version, or a newer one, is installed again.
 */
export function leftVersion(before: { version: string; left?: string } | null | undefined, version: string, reason: ReleaseReason): string | undefined {
  const all = [before?.left, reason === "rollback" ? before?.version : undefined].filter((v): v is string => !!parseVersion(v) && compareVersions(v!, version) > 0);
  return all.sort(compareVersions).at(-1);
}

/** The revision a rollback goes back to: the one asked, or the one before the current. */
export function rollbackTarget(history: readonly ReleaseRecord[], current: number, wanted?: number): { record: ReleaseRecord } | { error: string } {
  const want = wanted ?? current - 1;
  if (!Number.isInteger(want) || want < 1) return { error: current <= 1 && wanted === undefined ? "this release has only one revision: nothing to go back to" : "the revision is a whole number from 1" };
  if (want === current) return { error: `revision ${want} is the current one` };
  const record = history.find(r => r.revision === want);
  if (!record) return { error: `no revision ${want} in this release's history (alta status --history)` };
  return { record };
}
