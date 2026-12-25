// The catalogue's logic, without the page: the query sent to GET /api/market, the version a chart page acts on, whether
// "Install" can run and the sentence when it cannot, the risk reasons, the files a chart names, the pull command.
// Pure: no DOM, no fetch (tests/market-window.test.ts).

import { installable as installableOf, LOCALITIES, TIERS, type IndexPlugin, type Locality, type Tier } from "../../../core/charts/index-format";
import { riskOf, type RiskReason } from "../../../core/charts/risk";
import { agentDir } from "../../../core/charts/chart";

type Text = { en: string; fr: string };

/** A version as GET /api/market gives it (server/lib/market.mjs, versionsOf). */
export interface MarketService { id: string; name: string; hosts: string[]; phase: ("install" | "run")[]; required: boolean; account: "none" | "free" | "paid" }
export interface MarketVersion {
  version: string; created: string;
  locality?: Locality; localityRange?: { best: Locality; worst: Locality }; localityCheck?: "declared" | "linted" | "tested";
  services: MarketService[]; plugin?: IndexPlugin; capabilities: string[]; risk?: "low" | "medium" | "high" | "critical";
  audit: { status: string; at?: string; by?: string };
  changes?: Text; withdrawn?: { at: string; reason: Text };
  installable: boolean; note?: string; why?: string;
  pulled: boolean; installed: boolean;
}
export interface MarketChart {
  repo: string; id: string; kind: string; title: Text; summary: Text; publisher: string; tier: Tier;
  version: string; installableVersion?: string; locality?: Locality; localityNote?: string; price: "free" | "paid";
  deprecated?: boolean; replacedBy?: string; plugin?: true;
  versions: MarketVersion[];
}
export interface MarketRepo { name: string; url: string; updated?: string; title?: Text; tier?: Tier; charts: number; invalid?: boolean }
/** GET /api/market/chart: one chart, with its repository's report link and its publisher's name. */
export interface MarketDetail extends Omit<MarketChart, "repo" | "version" | "installableVersion" | "price" | "localityNote" | "plugin"> {
  repo: { name: string; url: string; title?: Text; tier?: Tier; report?: string };
  publisherName: string;
}

/** The filters of the window. */
export interface Filters { words: string; fits: boolean; locality: "" | Locality; tier: "" | Tier; type: "" | "chart" | "plugin"; free: boolean }
export const NO_FILTERS: Filters = { words: "", fits: false, locality: "", tier: "", type: "", free: false };
export { LOCALITIES, TIERS };

/** The query string of GET /api/market for these filters (empty values left out). */
export function queryOf(f: Filters): string {
  const p = new URLSearchParams();
  const words = f.words.trim().split(/\s+/).filter(Boolean).slice(0, 8).join(" ");
  if (words) p.set("words", words);
  if (f.locality && LOCALITIES.includes(f.locality)) p.set("locality", f.locality);
  if (f.tier && (TIERS as readonly string[]).includes(f.tier)) p.set("tier", f.tier);
  if (f.type) p.set("plugin", f.type === "plugin" ? "1" : "0");
  if (f.free) p.set("free", "1");
  if (f.fits) p.set("fits", "1");
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** The version a chart page acts on: the one pulled on this machine, else the newest installable one, else the newest. */
export function targetVersion(c: { versions: MarketVersion[]; installableVersion?: string }): MarketVersion | undefined {
  return c.versions.find(v => v.installed) ?? c.versions.find(v => v.pulled) ?? c.versions.find(v => v.version === c.installableVersion) ?? c.versions.find(v => v.installable) ?? c.versions[0];
}

/** Why "Install" cannot run, as a copy key and its values; "ready" when it can, "installed" when it is. */
export type InstallState =
  | { state: "installed"; version: string }
  | { state: "ready"; version: string; note?: string }
  | { state: "blocked"; key: string; vars?: Record<string, string> }
  | { state: "pull"; version: string };

export interface InstallContext {
  /** The server was started with --allow-install. */
  canInstall: boolean;
  /** What POST /api/charts/template said of this machine (pulled charts only); undefined while unknown. */
  fits?: { ok: true } | { ok: false; reason: string; detail?: string };
  /** The pulled chart does not pass the check of this build (POST /api/charts/template answered 422). */
  invalid?: boolean;
}

/** What the "Install" control shows for a chart and its target version (the order is the order of the checks). */
export function installState(c: Pick<MarketChart, "deprecated" | "replacedBy" | "versions" | "installableVersion"> & { id: string }, ctx: InstallContext): InstallState {
  const v = targetVersion(c);
  if (!v) return { state: "blocked", key: "market.why.noVersion" };
  if (v.installed) return { state: "installed", version: v.version };
  // The audit and the repository's word first: nothing is installable while a review is pending (alta-index-0.1 §4).
  const can = installableOf({ deprecated: c.deprecated, replacedBy: c.replacedBy }, { withdrawn: v.withdrawn, audit: v.audit as never });
  if (!can.ok) return { state: "blocked", key: `market.why.${can.reason}`, vars: can.reason === "withdrawn" ? { date: v.withdrawn!.at.slice(0, 10) } : {} };
  if (!v.pulled) return { state: "pull", version: v.version };
  if (ctx.invalid) return { state: "blocked", key: "market.why.invalid" };
  if (ctx.fits && !ctx.fits.ok) return { state: "blocked", key: "market.why.machine", vars: { detail: ctx.fits.detail ?? ctx.fits.reason } };
  if (!ctx.canInstall) return { state: "blocked", key: "market.why.capOff" };
  return { state: "ready", version: v.version, ...(can.note ? { note: can.note === "the review left a warning" ? "market.note.warn" : "market.note.review" } : {}) };
}

/** The command that downloads a chart, to copy: `alta pull <id>@<version> --repo <name>`. */
export const pullCommand = (id: string, version: string, repo: string) => `alta pull ${id}@${version} --repo ${repo}`;

/**
 * The reasons for the risk level. From the whole chart once it is pulled (every rule); before that, from what the
 * index lists (kind, capabilities, services), which may find fewer reasons than the level the index gives. The index
 * level was computed from the whole chart: a reason found from the list alone that is above it (a `setup` the chart's
 * sign-ins explain, say) is left out rather than shown wrong.
 */
export function riskReasons(v: Pick<MarketVersion, "capabilities" | "services" | "risk">, kind: string, chart?: unknown): { reasons: RiskReason[]; complete: boolean } {
  if (chart && typeof chart === "object") return { reasons: riskOf(chart as never).reasons, complete: true };
  const rank = (l: string) => ["low", "medium", "high", "critical"].indexOf(l);
  const max = rank(v.risk ?? "high");
  const reasons = riskOf({ kind, capabilities: v.capabilities, external: { services: v.services } } as never).reasons.filter(r => rank(r.level) <= max);
  return { reasons, complete: false };
}

/** Every file a pulled chart names, with the field that names it (chart.json first). Paths only, never contents. */
export function filesOf(chart: any): { path: string; field: string }[] {
  if (!chart || typeof chart !== "object") return [];
  const out: { path: string; field: string }[] = [{ path: "chart.json", field: "" }];
  const add = (path: unknown, field: string) => { if (typeof path === "string" && path && !out.some(x => x.path === path)) out.push({ path, field }); };
  const agents = Array.isArray(chart.agents) ? chart.agents : [];
  agents.forEach((a: any, i: number) => {
    for (const [j, f] of (Array.isArray(a?.files) ? a.files : []).entries()) add(`${agentDir(chart, String(a?.id))}${f}`, `agents[${i}].files[${j}]`);
    for (const [j, x] of (Array.isArray(a?.permissions?.exec?.allow) ? a.permissions.exec.allow : []).entries()) add(`${agentDir(chart, String(a?.id))}${x?.bin}`, `agents[${i}].permissions.exec.allow[${j}]`);
  });
  (Array.isArray(chart.skills) ? chart.skills : []).forEach((s: any, i: number) => { if (s && typeof s === "object" && "path" in s) add(s.path, `skills[${i}].path`); });
  (Array.isArray(chart.automations) ? chart.automations : []).forEach((a: any, i: number) => add(a?.message, `automations[${i}].message`));
  if (typeof chart.icon === "string") add(chart.icon, "icon");
  return out;
}

/** Only an https address is shown as a link (a report page, a publisher's page). */
export const safeLink = (u: unknown): string | null => {
  if (typeof u !== "string") return null;
  try { const x = new URL(u); return x.protocol === "https:" ? x.href : null; } catch { return null; }
};
