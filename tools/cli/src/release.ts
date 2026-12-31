// The chart commands of `alta`, in a package manager's words (docs/standards/alta-chart-extensions-0.2.md): a chart, its values, a release
// and its revision, a repo.
//
//   alta template <dir>        what installing the chart does here: its install plan (read only; --consent: only
//                              its consent step; an app renders the same plan its own way through a renderer)
//   alta status [<chart>]      this machine's state document, alta.system/1, from its server (read only)
//   alta repo list|search|add|remove|update|index   where this machine installs charts from (repos.ts, search.ts)
//   alta install <chart>       asks the machine's server: prints the plan, then, with --yes, runs each change; a
//                              chart folder (./my-agent) is linted and copied into the catalog first (local.ts)
//   alta upgrade <chart>       the same for a new revision of an installed release (its values kept)
//   alta uninstall <chart>     the same for its undo
//
// install and uninstall change nothing themselves: they go through the server the owner started (its capabilities,
// its plan cards, its run journal). Its token comes from ALTA_TOKEN, never from an argument.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { chartProblems, formatChartProblem, type Chart } from "../../../core/charts/chart";
import { CHART_SCHEMA } from "../../../core/charts/short";
import { CHART_ID, LOCAL_REPO_FOLDERS, releaseHistory, type ReleaseRecord } from "../../../core/charts/catalog";
import { compare as compareVersions } from "../../../core/charts/semver";
import { installability, installPlan, networkLines, planConsent, type InstallPlan, type PlanConsent } from "../../../core/charts/plan";
import { threadsTemplate } from "../../../core/charts/threads";
import { bind, bindingLines, type Binding } from "../../../core/charts/needs";
import { bindingIds, expandChart, withBindings } from "../../../core/charts/bindings";
import { riskLines, riskOf } from "../../../core/charts/risk";
import { repairLines, repairPlan } from "../../../core/charts/repairs";
import { chosenProblems, withDefaults } from "../../../core/charts/values";
import { REF_HOSTS, REF_HOST_IDS, type RefHostId } from "../../../core/platform/platform";
import { readChart, readChartFolder } from "../../../packages/sdk/src/node";
import { repoRoot } from "./repo";
import { server, type Server } from "./net";
import { addPlugin, copyLocal, copyProblem, folderHint, isFolderArg, LOCAL_REPO, pluginArg, readFolderArg } from "./local";
import { machinePaths, remoteRows, repoAdd, repoRemove, reposProblem, repoUpdate } from "./repos";
import { repoIndex } from "./index-build";
import { search } from "./search";
import { planRuntime, runtimeJson, runtimeLines } from "./runtime";
import { GUEST_VALUE } from "../../../core/plugins/expand";
import { RUNTIME_IDS } from "../../../core/runtimes/registry";
import { reasonWords, statusWords } from "../../../core/system/titles";
import type { HealthStatus, Reason, SyncStatus } from "../../../core/system/document";
import systemEn from "../../../content/copy/en/system.json";
import conditionsEn from "../../../content/copy/en/conditions.json";

export interface ChartIO { out: (s: string) => void; err: (s: string) => void; cwd: string }
type Json = Record<string, any>;

function load(dir: string): { chart?: Chart; error?: string } {
  const f = join(dir, "chart.json");
  if (!existsSync(f)) return { error: `no chart.json in ${dir}` };
  const chart = readChart(dir) as Chart | undefined;
  return chart ? { chart } : { error: `${f} is not JSON` };
}

function readValues(file: string | undefined, io: ChartIO): { values?: Json; error?: string } {
  if (!file) return { values: {} };
  try {
    const v = JSON.parse(readFileSync(resolve(io.cwd, file), "utf8"));
    if (!v || typeof v !== "object" || Array.isArray(v)) return { error: `--values: ${file} must hold a JSON object` };
    return { values: v };
  } catch { return { error: `--values: ${file} is not a JSON file` }; }
}

/** The steps of a section of an install plan (install, or rollback) and its undo steps, as `planLines` reads them. */
const sectionOf = (plan: InstallPlan | undefined, section: "install" | "rollback" = "install") => ({ steps: plan?.[section]?.steps ?? [], undo: plan?.remove?.steps ?? [] });
const en = (x: unknown) => (x && typeof x === "object" ? String((x as Json).en ?? "") : String(x ?? ""));
const argsText = (a: unknown) => (a && typeof a === "object" && Object.keys(a).length ? " " + JSON.stringify(a) : "");
// A need's check (`chart <id>` with `need`) says which need it proves: else it reads as the chart's own check twice.
const checkText = (c: Json | undefined) => (c ? `${c.type}${c.id ? ` ${c.id}` : c.key ? ` ${c.key}` : c.channel ? ` ${c.channel}` : ""}${c.need ? `: need ${c.need}` : ""}` : "");

/**
 * A release plan in chart words: the charts it requires, its sign-ins, its parts (with their undo), its proofs. `plan`:
 * the steps of a section of the install plan (install, or rollback) and the undo steps of its `remove` section.
 */
export function planLines(c: Chart, values: Json, plan: { steps: unknown[]; undo: unknown[] }, can: { ok: boolean; reason?: string; detail?: string }, where: string, bindings: Record<string, Binding> = {}): string[] {
  const steps = plan.steps as Json[];
  const undo = new Map((plan.undo as Json[]).map(s => [String(s.id).replace(/^undo-/, ""), s]));
  const of = (p: string) => steps.filter(s => String(s.id).startsWith(p));
  const lines = [`${c.id} ${c.version} (${c.kind}) on ${where}: ${can.ok ? "installable" : `not installable: ${can.detail} (${can.reason})`}`];
  // What the consent step says first: the risk level and its reasons, then what the chart needs of the network.
  // Each need and the provider it goes with: reuse is never invisible.
  const needs = bindingLines(bindings).en;
  if (needs.length) lines.push("needs:", ...needs.map(x => `  ${x.replace(/^- /, "")}`));
  const risk = riskLines(riskOf(c, {}, Object.keys(bindings).length ? bindingIds(bindings) : undefined)).en;
  lines.push("risk:", ...risk.map(x => `  ${x}`));
  const net = networkLines(c, withBindings(values, bindings)).en;
  if (net.length) lines.push("network:", ...net.map(x => `  ${x}`));
  const vals = Object.entries(values);
  if (vals.length) lines.push("values:", ...vals.map(([k, v]) => `  ${k} = ${JSON.stringify(v)}`));
  const req = of("requires-");
  if (req.length) lines.push("requires:", ...req.map(s => `  ${String(s.id).slice(9)}${s.check?.range ? ` ${s.check.range}` : ""}`));
  const si = of("signin-");
  if (si.length) lines.push("sign-ins:", ...si.map(s => `  ${String(s.id).slice(7).padEnd(20)} ${s.run?.do ?? (s.kind === "manual" ? `by you: ${(s.title as Json)?.en ?? ""}` : "")}${(s.inputs ?? []).length ? `  (asks: ${(s.inputs as Json[]).map(i => i.id).join(", ")})` : ""}`));
  const parts = of("part-");
  if (parts.length) lines.push("parts:", ...parts.map(s => {
    const id = String(s.id).slice(5), u = undo.get(id);
    return `  ${id.padEnd(20)} ${s.run?.do ?? ""}${argsText(s.run?.args)}${u ? `   undo: ${u.run?.do}` : "   no undo"}`;
  }));
  // What an upgrade takes away: a part of the installed revision this version no longer has (its inverse runs).
  const retire = of("retire-");
  if (retire.length) lines.push("taken away:", ...retire.map(s => `  ${String(s.id).padEnd(20)} ${s.run?.do ?? ""}${argsText(s.run?.args)}`));
  const proofs = steps.filter(s => s.check && (String(s.id).startsWith("part-") || String(s.id).startsWith("ready-")));
  if (proofs.length) lines.push("proofs:", ...[...new Set(proofs.map(s => checkText(s.check)))].map(x => `  ${x}`));
  // What the consent step says of repairs (RFC 0004 section 5c): what runs by itself and is reported, what is always
  // asked. A chart is read here with no machine: under the policy auto, the default on every machine.
  const fix = repairLines(repairPlan(expandChart(c, bindings), "auto", values)).en;
  if (fix.length) lines.push("repairs (policy auto, the default):", ...fix.map(x => `  ${x}`));
  return lines;
}

/** The consent step for a script (`alta template --json`, `consent`): its words in both languages, the risk level and
 *  its reasons, each need with its provider, what is used online, what repairs itself. */
export function consentJson(c: PlanConsent) {
  return {
    title: c.title, text: c.text,
    risk: { level: c.risk.level, reasons: c.risk.reasons.map(r => ({ rule: r.rule, level: r.level, en: r.en, fr: r.fr })) },
    needs: c.needs, asks: c.asks, online: c.online, repairs: c.repairs, ...(c.threads.en.length ? { threads: c.threads } : {}),
  };
}

/** The consent step as text (`alta template --consent`): its title, then its words, in English like the rest of the CLI. */
export function consentLines(c: PlanConsent): string[] {
  return [`${c.title.en}`, "", ...c.text.en.split("\n")];
}

/** `--bind need=provider` (repeatable, or comma separated): the owner's own pick per need. */
export function parseBinds(xs: string[] | string | undefined): { picked?: Record<string, string>; error?: string } {
  const list = (Array.isArray(xs) ? xs : xs ? [xs] : []).flatMap(x => x.split(",")).map(x => x.trim()).filter(Boolean);
  const picked: Record<string, string> = {};
  for (const x of list) {
    const m = /^([a-z][a-z0-9-]{0,31})=([a-z][a-z0-9-]{0,31})$/.exec(x);
    if (!m) return { error: `--bind ${x}: need=provider, such as mind=local` };
    picked[m[1]] = m[2];
  }
  return list.length ? { picked } : {};
}

/** How an app shows a chart's install plan in its own words (`alta world template`): its lines, and the part of the
 *  JSON result it adds under `key`. */
export interface PlanRenderer { key: string; json: (plan: InstallPlan, chart: Chart) => unknown; lines: (plan: InstallPlan, chart: Chart) => string[] }

/** `alta template <dir> [--host] [--values FILE] [--json]` (read only); with a renderer, the plan as that app shows it. */
export function template(dir: string, o: { host?: string; values?: string; json?: boolean; bind?: string[] | string; localOnly?: boolean; runtime?: string; consent?: boolean }, io: ChartIO, renderer?: PlanRenderer): number {
  const at = resolve(io.cwd, dir);
  const { chart, error } = load(at);
  if (!chart) { io.err(error!); return 2; }
  const errors = chartProblems(chart, { files: readChartFolder(at) }).filter(p => p.level !== "warning");
  if (errors.length) { io.err(`${dir} does not pass alta lint:\n${errors.map(p => `  ${formatChartProblem(p)}`).join("\n")}`); return 1; }
  const host = (o.host ?? "local") as RefHostId;
  if (!REF_HOST_IDS.includes(host)) { io.err(`--host: one of ${REF_HOST_IDS.join(", ")}`); return 2; }
  if (o.runtime !== undefined && !RUNTIME_IDS.includes(o.runtime)) { io.err(`--runtime: one of ${RUNTIME_IDS.join(", ")} (alta runtime list)`); return 2; }
  const v = readValues(o.values, io);
  if (!v.values) { io.err(v.error!); return 2; }
  const vp = chosenProblems(chart.values as never, v.values);
  if (vp.length) { io.err(`--values:\n${vp.map(x => `  ${x}`).join("\n")}`); return 1; }
  const values = withDefaults(chart.values as never, v.values) as Json;
  const b = parseBinds(o.bind);
  if (b.error) { io.err(b.error); return 2; }
  const setup = { ...(b.picked ? { picked: b.picked } : {}), ...(o.localOnly ? { localOnly: true } : {}) };
  const bindings = bind(chart, setup, REF_HOSTS[host]);
  for (const [need, p] of Object.entries(b.picked ?? {})) {
    if (!bindings[need]) { io.err(`--bind ${need}: not a need of ${chart.id}`); return 2; }
    if (!bindings[need].candidates.includes(p)) { io.err(`--bind ${need}=${p}: ${need} may be ${bindings[need].candidates.join(", ") || "nothing here"}`); return 2; }
  }
  const can = installability(chart, REF_HOSTS[host], setup);
  const plan = installPlan(chart, { values, bindings });
  // The consent step, as data (the same words as the plan's step `consent`).
  const consent = planConsent(chart, { values, bindings });
  // The runtime it installs on (alta-runtime §5): the one picked with --runtime, else the one the rules choose. The
  // runtime chart itself installs its own runtime, and a content chart runs on none: no runtime block.
  const rt = chart.kind === "runtime" || chart.kind === "content" ? undefined
    : planRuntime(chart, { runtime: o.runtime, host: REF_HOSTS[host], bindings: Object.keys(bindings).length ? bindingIds(bindings) : undefined });
  if (o.json) { io.out(JSON.stringify({ schema: "alta.template/1", chart: chart.id, version: chart.version, host, values, ...(Object.keys(bindings).length ? { bindings: bindingIds(bindings) } : {}), installable: can, repairPolicy: "auto", repairs: repairPlan(expandChart(chart, bindings), "auto", values), ...(rt ? { runtime: runtimeJson(rt) } : {}), consent: consentJson(consent), ...(renderer ? { [renderer.key]: renderer.json(plan, chart) } : {}) }, null, 2)); return 0; }
  if (o.consent && !renderer) { io.out(consentLines(consent).join("\n")); return 0; }
  const lines = renderer ? renderer.lines(plan, chart) : planLines(chart, values, sectionOf(plan), can, host, bindings);
  if (rt && !renderer) lines.splice(1, 0, ...runtimeLines(chart as never, rt));
  // A `threads` block commented out for each agent that holds a role in its space and declares none (RFC 0023).
  const talk = renderer ? [] : threadsTemplate(chart as never);
  if (talk.length) lines.push("", ...talk);
  io.out(lines.join("\n").replace(/\n+$/, ""));
  return 0;
}

/**
 * The folder of a chart's release records (RFC 0020 §2): the machine scope's when it holds one, else the space's
 * (`default` when none is named).
 */
const releaseDir = (id: string, space?: string): string => {
  const state = join(process.env.ALTA_USER_HOME ?? homedir(), ".local/state/alta");
  const machine = join(state, "charts", id);
  if (space === "machine" || (!space && existsSync(join(machine, "release.json")))) return machine;
  return join(state, "spaces", space || "default", "charts", id);
};

const readJson = (f: string): unknown => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

/** The revisions of a release, read from its records (older installs from release.json and the archive). */
export function releaseRecords(id: string, space?: string): { current: Json | null; releases: ReleaseRecord[] } {
  const dir = releaseDir(id, space), recs = join(dir, "releases");
  const records = existsSync(recs) ? (readdirSync(recs) as string[]).filter(f => /^\d+\.json$/.test(f)).map(f => readJson(join(recs, f))) : [];
  const archived: unknown[] = [];
  const arch = join(process.env.ALTA_USER_HOME ?? homedir(), ".local/share/archive");
  if (existsSync(arch)) for (const day of readdirSync(arch) as string[]) {
    const d = join(arch, day, ...(space && space !== "machine" && space !== "default" ? ["spaces", space] : []), "alta-charts", id);
    if (existsSync(d)) for (const f of readdirSync(d) as string[]) if (/^release\..*\.json$/.test(f)) archived.push(readJson(join(d, f)));
  }
  const current = readJson(join(dir, "release.json")) as Json | null;
  return { current: current?.chart === id ? current : null, releases: releaseHistory(id, records, current, archived) };
}

/** `alta status --history <chart> [--json]`: each revision of a release, the current one marked. */
function statusHistory(id: string, o: { json?: boolean; space?: string }, io: ChartIO): number {
  if (!CHART_ID.test(id)) { io.err("--history: a chart id"); return 2; }
  const { current, releases } = releaseRecords(id, o.space);
  if (!releases.length) { io.err(`no release of ${id} on this machine`); return 1; }
  const cur = Number(current?.revision ?? 0);
  if (o.json) {
    io.out(JSON.stringify({ schema: "alta.history/1", chart: id, current: current ? cur : null, ...(current?.pinned ? { pinned: true, pinReason: current.pinReason ?? "" } : {}),
      releases: releases.map(r => { const { values, kept, ...pub } = r; return { ...pub, kept: !!kept && existsSync(join(kept, "chart.json")) }; }) }, null, 2));
    return 0;
  }
  const lines = [`${"REVISION".padEnd(9)} ${"VERSION".padEnd(10)} ${"DATE".padEnd(17)} ${"REASON".padEnd(14)} ${"DIGEST".padEnd(13)} KEPT`];
  for (const r of releases) {
    const reason = r.reason === "rollback" && r.from ? `rollback to ${r.from}` : r.reason;
    lines.push(`${(String(r.revision) + (r.revision === cur ? " *" : "")).padEnd(9)} ${r.version.padEnd(10)} ${r.date.slice(0, 16).replace("T", " ").padEnd(17)} ${reason.padEnd(14)} ${(r.digest ? r.digest.slice(0, 12) : "-").padEnd(13)} ${r.kept && existsSync(join(r.kept, "chart.json")) ? "yes" : "no"}${r.migrated ? "  (read from an older record)" : ""}`);
  }
  lines.push(current ? `* current revision${current.pinned ? `; pinned: ${current.pinReason ?? ""}` : ""}${current.removing ? "; being uninstalled" : ""}` : `${id} is not installed now`);
  io.out(lines.join("\n"));
  return 0;
}

// ------------------------------------------------------------------ alta status: the machine's alta.system/1 document

/**
 * The words of a status, a reason and a todo's need, in English like the rest of the command line: those of
 * core/system/titles.ts, from content/copy (system.json, and conditions.json for a condition's reason). A reason is
 * a sentence; inside a line it loses its final full stop.
 */
const COPY = { en: { ...conditionsEn, ...systemEn } as Record<string, string> };
export const statusWord = (type: "sync" | "health", status: string) => statusWords(type, status as SyncStatus & HealthStatus, COPY)?.en ?? status;
const reasonWord = (reason: string) => (reasonWords(reason as Reason, COPY)?.en ?? reason).replace(/\.$/, "");
const NEEDS_WORDS: Readonly<Record<string, string>> = { person: "a person must act", money: "it costs money", data: "it touches data" };

const utc = (iso: string) => `${iso.slice(0, 16).replace("T", " ")} UTC`;
/** How old the document is, in words: an old document is never shown as fresh. */
export function ageWords(at: string, now = Date.now()): string {
  const ms = now - Date.parse(at);
  if (!Number.isFinite(ms)) return "at an unknown time";
  if (ms < -60_000) return "in the future: this machine's clock differs";
  const min = Math.floor(ms / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.floor(h / 24)} days ago`;
}

/** Lines in columns, each as wide as its longest cell; the last column is not padded. */
function columns(rows: string[][]): string[] {
  const w = rows[0].map((_, i) => Math.max(...rows.map(r => (r[i] ?? "").length)));
  return rows.map(r => r.map((c, i) => (i === r.length - 1 ? c : c.padEnd(w[i]))).join("  ").trimEnd());
}

/** What differs on an object, in one line: its reason, the compared field wanted and seen, its message. */
function differs(o: Json): string {
  const parts: string[] = [];
  if (o.reason) parts.push(reasonWord(String(o.reason)));
  if (o.wanted !== undefined || o.seen !== undefined) parts.push(`wanted ${o.wanted ?? "-"}, seen ${o.seen ?? "-"}`);
  if (o.message) parts.push(String(o.message));
  return parts.join("; ");
}

/** The lines of a document: one per release, or one per object of one release, or the todos. */
/** The lead of a space in `alta status`: the chart that holds it, or the machine's main agent and its directing (RFC 0032). */
const leadWords = (h: Json | undefined): string =>
  !h ? "" : h.agent === "main" ? `; lead the main agent (${h.chart}), directing ${h.through ? `on (${h.through})` : "off"}` : `; lead ${h.chart}`;

export function systemLines(doc: Json, o: { chart?: string; todo?: boolean; space?: string }, now = Date.now()): string[] {
  const inSpace = (x: Json) => !o.space || x.space === o.space;
  const releases = ((doc.releases ?? []) as Json[]).filter(inSpace), todo = ((doc.todo ?? []) as Json[]).filter(inSpace), outside = (doc.outside ?? []) as Json[];
  const head = `${doc.target}: read at ${utc(String(doc.at))} (${ageWords(String(doc.at), now)}); repairs: ${doc.repair}`;
  if (o.todo) {
    const list = todo.filter(t => !o.chart || t.chart === o.chart);
    // What each todo is about: the titles of the objects that make it one (the document's words).
    const titles = new Map(((doc.releases ?? []) as Json[]).flatMap(r => ((r.objects ?? []) as Json[]).map(x => [String(x.id), en(x.title)] as const)));
    const about = (t: Json) => ((t.objects ?? []) as string[]).map(id => titles.get(id) ?? id.split("/").pop()).join(", ");
    const where = (t: Json) => { const c = t.project ? `${t.chart}@${t.project}` : String(t.chart); return t.space && t.space !== "machine" && t.space !== "default" ? `${c} (${t.space})` : c; };
    const withAbout = list.some(t => about(t));
    return [head, ...(list.length ? columns([["CHART", "TO DO", "WHY", ...(withAbout ? ["ABOUT"] : [])],
      ...list.map(t => [where(t), en(t.title), `${reasonWord(String(t.why))} (${NEEDS_WORDS[t.needs] ?? t.needs})`, ...(withAbout ? [about(t) || "-"] : [])])]) : ["nothing to do"])];
  }
  const rev = (r: Json) => `${r.revision}${r.observedRevision ? ` (objects at ${r.observedRevision})` : ""}`;
  if (o.chart) {
    const r = releases.find(x => x.chart === o.chart)!;
    const objects = (r.objects ?? []) as Json[];
    return [head,
      `${r.chart} ${r.version}, revision ${rev(r)}: ${statusWord("sync", r.sync)}, ${statusWord("health", r.health)}${r.pinned ? "; pinned" : ""}`,
      ...(objects.length ? columns([["KIND", "OBJECT", "SYNC", "HEALTH", "SINCE", "WHAT DIFFERS"],
        ...objects.map(x => [String(x.kind), en(x.title), x.sync ? statusWord("sync", x.sync) : "-", statusWord("health", x.health), utc(String(x.since)), differs(x)])]) : ["no object read yet"]),
      ...(todo.some(t => t.chart === o.chart) ? [`${todo.filter(t => t.chart === o.chart).length} to do: alta status ${o.chart} --todo`] : [])];
  }
  // A project instance says its project (RFC 0029 §3): `<chart>@<project>`.
  const row = (r: Json) => [r.project ? `${r.chart}@${r.project}` : String(r.chart), String(r.version), rev(r), statusWord("sync", r.sync), statusWord("health", r.health), r.pinned ? "pinned" : ""];
  // Grouped by space (RFC 0020 §11, "How it is shown"): with `default` alone, nothing says "space".
  const spaces = (doc.spaces ?? []) as Json[];
  if (spaces.length > 1 || o.space) {
    // The space rows are named by their `id` (a release and a todo by their `space`).
    const groups = [...spaces.filter(x => !o.space || x.id === o.space).map(x => ({ id: String(x.id), head: `${x.title} (${x.id}): ${statusWord("sync", x.sync)}, ${statusWord("health", x.health)}${leadWords(x.roles?.lead)}${(x.missing ?? []).length ? `; missing ${(x.missing as Json[]).map(m => `${m.role} (${m.chart})`).join(", ")}` : ""}${(x.idle ?? []).length ? `; directing off, needed by ${(x.idle as Json[]).map(m => String(m.chart)).join(", ")}` : ""}` })),
      ...(o.space && o.space !== "machine" ? [] : [{ id: "machine", head: "machine" }])];
    const lines = [head];
    for (const g of groups) {
      const mine = releases.filter(r => r.space === g.id);
      if (g.id === "machine" && !mine.length) continue;
      lines.push("", g.head, ...(mine.length ? columns([["CHART", "VERSION", "REV", "SYNC", "HEALTH", ""], ...mine.map(row)]).map(l => `  ${l}`) : ["  no chart in this space"]));
    }
    return [...lines, ...(outside.length ? [`outside any chart: ${outside.map(x => `${x.name ?? x.id} (${x.kind})`).join(", ")}`] : []), ...(todo.length ? [`${todo.length} to do: alta status --todo`] : [])];
  }
  return [head,
    ...(releases.length ? columns([["CHART", "VERSION", "REV", "SYNC", "HEALTH", ""],
      ...releases.map(row)]) : ["no release on this machine"]),
    ...(outside.length ? [`outside any chart: ${outside.map(x => `${x.name ?? x.id} (${x.kind})`).join(", ")}`] : []),
    ...(todo.length ? [`${todo.length} to do: alta status --todo`] : [])];
}

/**
 * `alta status [<chart>] [--todo] [--json] [--server <url>]`: this machine's alta.system/1 document, read from its
 * server (GET /api/system), with the time it was computed. `--history <chart>`: each revision of a release, read from
 * its records on this machine.
 */
/** A chart id, from an id or from a chart folder (its chart.json); undefined after saying what is wrong. */
function chartIdOf(arg: string, io: ChartIO): string | undefined {
  if (!isFolderArg(arg, io.cwd)) return arg;
  const f = readFolderArg(arg, io.cwd);
  if (typeof f === "string") { io.err(f); return undefined; }
  return f.id;
}

export async function status(arg: string | undefined, o: { json?: boolean; history?: string; todo?: boolean; server?: string; space?: string }, io: ChartIO): Promise<number> {
  const id = arg === undefined ? undefined : chartIdOf(arg, io);
  if (arg !== undefined && !id) return 2;
  if (o.space !== undefined && !/^[a-z][a-z0-9-]{1,31}$/.test(o.space)) { io.err(`--space ${o.space}: a space id, or machine`); return 2; }
  if (o.history !== undefined) {
    const h = chartIdOf(o.history, io);
    if (!h) return 2;
    if ((id && id !== h) || o.todo || o.server !== undefined) { io.err("usage: alta status --history <chart> [--json]"); return 2; }
    return statusHistory(h, o, io);
  }
  if (id !== undefined && !CHART_ID.test(id)) { io.err(`${id}: not a chart id`); return 2; }
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  let r: { status: number; body: Json };
  try { r = await s.get("/api/system"); } catch { io.err(`no server answers at ${s.base}: start it, or pass --server`); return 1; }
  if (r.status === 404 && r.body?.reason === "NoTarget") { io.err(`this machine has no name yet, so it has no state document: ${r.body.problem ?? "see ~/.config/alta/system.toml"}`); return 1; }
  if (r.status === 404 && r.body?.reason === "NoDocument") { io.err("no state document for this machine yet: the next guard round writes it"); return 1; }
  if (r.status !== 200) { io.err(`${s.base}: ${why(r.body)}`); return 1; }
  const doc = r.body;
  if (o.space && o.space !== "machine" && !((doc.spaces ?? []) as Json[]).some(x => x.id === o.space)) { io.err(`no space ${o.space} on this machine`); return 1; }
  if (id && !((doc.releases ?? []) as Json[]).some(x => x.chart === id && (!o.space || x.space === o.space))) { io.err(`no release of ${id} ${o.space ? `in ${o.space}` : "on this machine"}`); return 1; }
  if (o.json) { io.out(JSON.stringify(doc, null, 2)); return 0; }
  io.out(systemLines(doc, { chart: id, todo: o.todo, space: o.space }).join("\n"));
  return 0;
}

/** The chart folders this machine installs from, in the order the server's catalog reads them: `local` (the copies
 *  `alta install <folder>` made), ALTA_CHARTS, then this repository's. */
export function repoFolders(): { name: string; path: string }[] {
  const root = repoRoot();
  return [{ name: LOCAL_REPO, path: join(machinePaths().pulled, LOCAL_REPO) },
    ...String(process.env.ALTA_CHARTS ?? "").split(":").filter(Boolean).map(p => ({ name: "ALTA_CHARTS", path: p })),
    ...(root ? LOCAL_REPO_FOLDERS.map(f => ({ name: f, path: join(root, f) })) : [])].filter(r => existsSync(r.path));
}

export function chartsIn(path: string): { chart: Chart; folder: string }[] {
  const out: { chart: Chart; folder: string }[] = [];
  const take = (d: string) => { const { chart } = load(d); if (chart && typeof chart.id === "string") out.push({ chart, folder: d }); };
  if (existsSync(join(path, "chart.json"))) take(path);
  for (const n of readdirSync(path) as string[]) { const d = join(path, n); try { if (statSync(d).isDirectory() && existsSync(join(d, "chart.json"))) take(d); } catch { /* unreadable */ } }
  return out;
}

export interface RepoOptions {
  json?: boolean; key?: string; insecureUnsigned?: boolean;
  out?: string; archives?: string; checkouts?: string; commit?: string; previous?: string;
  locality?: string; kind?: string; tier?: string; free?: boolean; fits?: boolean; repo?: string;
}

/**
 * `alta repo list|search|add|remove|update|index`: list and search read this machine only; add and remove change
 * ~/.config/alta/repos.json; update is the only one that reaches the network (the repositories' own addresses).
 */
export async function repo(sub: string | undefined, words: string[], o: RepoOptions, io: ChartIO): Promise<number> {
  if (sub === "list") {
    const unread = reposProblem();
    if (unread) { io.err(unread); return 1; }
    const rows = repoFolders().map(r => ({ ...r, charts: chartsIn(r.path).length }));
    const remote = remoteRows();
    if (o.json) { io.out(JSON.stringify({ schema: "alta.repos/1", repos: rows, remote }, null, 2)); return 0; }
    const lines = rows.map(r => `${r.name.padEnd(14)} ${String(r.charts).padStart(3)} charts  ${r.name === "ALTA_CHARTS" ? r.path : r.name === LOCAL_REPO ? `${r.path}  (copies made by alta install <folder>)` : `this repository: ${r.name}/`}`);
    lines.push(...remote.map(r => `${r.name.padEnd(14)} ${r.charts === undefined ? "  -" : String(r.charts).padStart(3)} charts  ${r.url}  ${r.updated ? `updated ${r.updated.slice(0, 16).replace("T", " ")}` : "never updated (alta repo update)"}${r.signature === "unsigned accepted" ? "  (unsigned accepted)" : ""}`));
    io.out(lines.length ? lines.join("\n") : "no chart repository here (alta repo add <name> <url>; or set ALTA_CHARTS, or run inside the Alta OS repository)");
    return 0;
  }
  if (sub === "search") return search(words, o, io);
  if (sub === "add") { if (words.length > 2) { io.err("usage: alta repo add <name> <url> [--key <public key file>] [--insecure-unsigned]"); return 2; } return repoAdd(words[0], words[1], { key: o.key, insecureUnsigned: o.insecureUnsigned }, io); }
  if (sub === "remove") { if (words.length > 1) { io.err("usage: alta repo remove <name>"); return 2; } return repoRemove(words[0], io); }
  if (sub === "update") { if (words.length > 1) { io.err("usage: alta repo update [<name>]"); return 2; } return repoUpdate(words[0], io); }
  if (sub === "index") { if (words.length > 1) { io.err("usage: alta repo index <folder>"); return 2; } return repoIndex(words[0], o, io); }
  io.err("usage: alta repo list | search [<words>] | add <name> <url> | remove <name> | update [<name>] | index <folder>");
  return 2;
}

// ------------------------------------------------------------------ install and uninstall, through the server

// The client of the machine's server lives in net.ts, with the rest of the network code of `alta`.
export { server, type Server } from "./net";

const checkKey = (c: Json) => JSON.stringify(Object.keys(c).sort().reduce((o: Json, k) => ({ ...o, [k]: c[k] }), {}));
export const why = (b: Json) => String(b?.error ?? b?.message ?? "refused") + (Array.isArray(b?.problems) ? `\n  ${b.problems.map((p: unknown) => (typeof p === "string" ? p : JSON.stringify(p))).join("\n  ")}` : "");
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));

/** The instance whose generated install quest a uid names (`core.<chart>.install`, or `core.<space>.<chart>.install` in
 *  a space other than default, as `<space>/<chart>`): the server serves it when asked. */
const askedChart = (uid: string) => { const m = /^core\.(?:([a-z][a-z0-9-]{1,31})\.)?([a-z0-9][a-z0-9-]{0,63})(?:@([a-z][a-z0-9-]{1,31}))?\.install$/.exec(uid); return m ? (m[3] && m[1] ? `${m[1]}/${m[2]}@${m[3]}` : m[1] ? `${m[1]}/${m[2]}` : m[2]) : undefined; };
const SPACE_ID = /^[a-z][a-z0-9-]{1,31}$/;
/** `--space <id>` and `--project <id>`: the body fields every chart route takes (RFC 0020 §3, RFC 0029 §3), or a usage problem. */
function spaceField(space: string | undefined, io: ChartIO, project?: string): { space?: string; project?: string } | null {
  if (project !== undefined && !SPACE_ID.test(project)) { io.err(`--project ${project}: a project id (alta project list --space <id>)`); return null; }
  if (space === undefined) return project !== undefined ? { project } : {};
  if (!SPACE_ID.test(space)) { io.err(`--space ${space}: a space id, or machine`); return null; }
  return { space, ...(project !== undefined ? { project } : {}) };
}
const inSpace = (sp: { space?: string; project?: string }) => (sp.space ? ` --space ${sp.space}` : "") + (sp.project ? ` --project ${sp.project}` : "");
/** Where an instance is, in words: ` in <space>`, ` in <space>, project <project>`, or nothing for default or the machine. */
const whereOf = (b: Json, word = "in") => (b.project ? ` ${word} ${b.space ?? "default"}, project ${b.project}` : b.space && b.space !== "machine" && b.space !== "default" ? ` ${word} ${b.space}` : "");

/** The served game, its checks read again; `uid`: the quest to drive, asked by its chart when it is an install quest
 *  (a chart a `from` quest plays, such as one the setup installed, has it served only when asked). */
async function freshGame(s: Server, last: { at: number }, uid = ""): Promise<Json> {
  // The server checks again at most once every 2 s.
  const wait = last.at + 2100 - Date.now();
  if (wait > 0) await pause(wait);
  last.at = Date.now();
  const chart = askedChart(uid);
  return (await s.get(`/api/game?fresh=1${chart ? `&install=${encodeURIComponent(chart)}` : ""}`)).body;
}
const questOf = (g: Json, uid: string): Json | undefined => (g.game?.branches ?? []).flatMap((b: Json) => b.quests ?? []).find((x: Json) => x.uid === uid);

/** The words of a step's plan card the owner reads before it (its hint), on their own line; "" when it has none. */
const notice = (step: Json) => (en(step?.hint).trim() ? `\n      ${en(step.hint).trim()}` : "");

/**
 * Plans one step, runs it with the owner's yes, waits for its end: the run's, then the end of what it left going (a job,
 * or the Terminal window a person finishes it in). `holds`: whether the step's proof holds, read now. `left`: nothing
 * failed, and the step is not done.
 */
async function runStep(s: Server, quest: string, step: Json, io: ChartIO, timeoutMs: number, holds: () => Promise<boolean> = async () => false): Promise<"done" | "left" | "failed"> {
  const p = await s.post("/api/runs/plan", { quest, step: step.id, values: {} });
  if (p.status !== 200) { io.err(`  ${step.id}: ${why(p.body)}`); return "failed"; }
  const card = p.body.card ?? {};
  io.out(`  ${step.id}: ${card.summary ?? (en(card.title) || step.run?.do)}${notice(step)}${card.command ? `\n      ${card.command}` : ""}`);
  const r = await s.post("/api/runs/run", { planId: p.body.planId, agree: true });
  if (r.status !== 200) { io.err(`  ${step.id}: ${why(r.body)}`); return "failed"; }
  const left = (what: string) => { io.err(`      not done: ${what}`); return "left" as const; };
  let going: Json | undefined;
  for (const end = Date.now() + timeoutMs; Date.now() < end;) {
    const v = (await s.get(`/api/runs/${r.body.id}`)).body;
    if (v.state && v.state !== "running") {
      if (v.state !== "ok") {
        // A failed run says why in its result (`error`; the executor's own words in `message` when it gives them).
        const reason = en(v.result?.message).trim() || (typeof v.result?.error === "string" ? v.result.error : "") || (typeof v.error === "string" ? v.error : "");
        io.err(`      ${v.state}: ${reason || "see the run journal"}`);
        return "failed";
      }
      if (v.result?.windowOpen === true || v.result?.running === true) {
        if (!going && v.result.windowOpen) io.out("      to finish in the Terminal window that opened: waiting for it");
        going = v.result;
        await pause(1000);
        continue;
      }
      // No window can open here: nothing ran, the command is the owner's to type.
      const typed = v.result?.opened === false;
      if ((typed || v.result?.opened) && !(step.check ? await holds() : v.result.window))
        return left(typed ? `no window can open here, ${v.result.command ? `run \`${v.result.command}\` in a terminal` : "do it in a terminal"}, or do it in the app` : v.result.window ? "the Terminal window is closed, and the check of this step does not pass" : "finish it in the Terminal window that opened");
      io.out("      done");
      return "done";
    }
    await pause(250);
  }
  if (going) return left(going.windowOpen ? `the Terminal window is still open after ${Math.round(timeoutMs / 1000)} s, finish it there` : `still going after ${Math.round(timeoutMs / 1000)} s`);
  io.err(`      still running after ${Math.round(timeoutMs / 1000)} s: see \`alta status\``);
  return "failed";
}

/**
 * Runs the steps of the install plan of a release, in order: what the owner's --yes agreed to. `rewrite`: the steps
 * that run again even though their proof holds (an agent whose files the new revision changes).
 */
export async function drive(s: Server, uid: string, io: ChartIO, timeoutMs: number, rewrite: readonly string[] = []): Promise<number> {
  const last = { at: 0 };
  let g = await freshGame(s, last, uid);
  const q = questOf(g, uid), left: Json[] = [];
  if (!q) { io.err(`the server does not hold the release plan ${uid}`); return 1; }
  const passes = (c: Json | undefined) => !!c && g.checks?.[checkKey(c)]?.status === "pass";
  for (const step of q.steps as Json[]) {
    if (step.kind === "choice") continue; // the owner's yes: --yes
    if (!step.run) {
      if (String(step.id).startsWith("requires-") && !passes(step.check)) { io.err(`  ${step.id}: install ${step.check?.id ?? "it"} first`); return 1; }
      continue;
    }
    // A step's notice (its hint, the words its card has the owner read before it) is printed even when the step is
    // already there: what it says still holds.
    if (passes(step.check) && !rewrite.includes(String(step.id))) { io.out(`  ${step.id}: already there${notice(step)}`); continue; }
    // An optional sign-in is offered, never waited for (alta-chart §5): this command has no field for a key, so it goes on.
    if (step.optional) { io.out(`  ${step.id}: left out, it is optional; the app offers it${notice(step)}`); continue; }
    if ((step.inputs ?? []).some((i: Json) => i.required !== false)) {
      io.err(`  ${step.id}: it asks ${(step.inputs as Json[]).map(i => i.id).join(", ")}, which this command does not take in this version: give it in the app`);
      return 1;
    }
    const end = await runStep(s, uid, step, io, timeoutMs, async () => { g = await freshGame(s, last, uid); return passes(step.check); });
    if (end === "failed") return 1;
    // Not done, not failed either (a sign-in, a model to download): the steps after it go on, and the end says it.
    if (end === "left") left.push(step);
    g = await freshGame(s, last, uid);
  }
  g = await freshGame(s, last, uid);
  const proofs = (q.steps as Json[]).filter(x => x.check && !String(x.id).startsWith("requires-"));
  const ok = proofs.every(x => x.optional || passes(x.check));
  if (proofs.length) io.out(["proofs:", ...[...new Map(proofs.map(x => [checkKey(x.check), x])).values()].map(x => `  ${passes(x.check) ? "ok     " : x.optional ? "left out" : "not yet"} ${checkText(x.check)}`)].join("\n"));
  const waiting = left.filter(x => !passes(x.check));
  if (waiting.length) { io.err(`not finished: ${waiting.map(x => x.id).join(", ")}`); return 1; }
  // Every change ran: the release is installed. A proof that does not hold yet is its state (`alta status`), not a failure.
  if (!ok) io.out("some proofs do not hold yet: `alta status` follows them");
  return 0;
}

/**
 * What an upgrade changes against the installed revision, part by part (the template's `changes`): kept, changed, new,
 * removed. A removed part's objects stay on the machine: this version of the command does not undo them.
 */
export function changeLines(ch: Json | null | undefined, rel: Json, id: string): string[] {
  if (!ch) return [`against revision ${rel.revision}: not compared (the files of the installed version are not kept here)`];
  const row = (word: string, ids: string[]) => (ids.length ? [`  ${word.padEnd(8)} ${ids.join(", ")}`] : []);
  const removed = (ch.removed ?? []) as Json[];
  const lines = [`against revision ${rel.revision} (${rel.version}), part by part:`, ...row("kept", ch.kept ?? []), ...row("changed", ch.changed ?? []), ...row("new", ch.added ?? []),
    ...row("removed", removed.map(p => `${p.id} (${p.do}${p.agent ? ` ${p.agent}` : ""})`))];
  const retired = new Set(((ch.retired ?? []) as string[]));
  const stays = removed.filter(p => !retired.has(String(p.id)));
  if (retired.size) lines.push(`  taken away by the upgrade, each with its own step: ${[...retired].join(", ")}`);
  if (stays.length) lines.push(`  what ${stays.map(p => p.id).join(", ")} made stays on this machine (\`alta status\` lists it as no longer wanted): the upgrade has no step to undo it; \`alta uninstall ${id} --yes\` then \`alta install ${id} --yes\` undoes every part, then installs this version`);
  return lines;
}

/** The agent files edited by hand since they were installed, as lines; the hint says how to go on. */
function editedLines(e: Json | undefined, verb: string, id: string, replace: boolean): { lines: string[]; stop: boolean } {
  if (!e || e.state !== "edited") return { lines: e?.state === "unknown" ? ["installed files: not compared (the files of the installed version were not kept here)"] : [], stop: false };
  const lines = ["agent files changed since they were installed:", ...(e.files as Json[]).map(f => `  ${String(f.state).padEnd(8)} ${f.agent}/${f.file}`)];
  if (replace) return { lines: [...lines, "  --replace-edited: they go to the archive, then the files of this version are written"], stop: false };
  return { lines: [...lines, `  nothing changed: keep a copy of your changes, then \`alta ${verb} ${id} --replace-edited\` (what it replaces goes to the archive)`], stop: true };
}

/** `alta install|upgrade <chart | folder> [--values FILE] [--yes] [--replace-edited] [--server URL] [--timeout S]`.
 *  A folder is linted and copied to ~/.local/share/alta/charts/local/<id>/ first (local.ts). */
export async function install(arg: string, o: { values?: string; yes?: boolean; server?: string; timeout?: number; upgrade?: boolean; replaceEdited?: boolean; bind?: string[] | string; localOnly?: boolean; space?: string; project?: string; agent?: string }, io: ChartIO): Promise<number> {
  const sp = spaceField(o.space, io, o.project);
  if (!sp) return 2;
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  const v = readValues(o.values, io);
  if (!v.values) { io.err(v.error!); return 2; }
  if (o.agent !== undefined) v.values[GUEST_VALUE] = o.agent;
  const verb = o.upgrade ? "upgrade" : "install";
  const plugin = pluginArg(arg, io.cwd);
  const c = plugin ? await addPlugin(plugin, s, io) : isFolderArg(arg, io.cwd) ? await copyLocal(arg, s, io) : undefined;
  if (typeof c === "number") return c;
  // Refused before anything is recorded, or an upgrade only looked at: the copy just made is taken back, so that the
  // chart is read as before (left there, its higher version would be taken by the automatic updates of the server).
  const at = { recorded: false };
  let code = 1;
  try { code = await installRead(arg, c?.id ?? arg, c?.digest, { ...o, verb, values: v.values }, s, sp, at, io); } finally { if (!at.recorded && (code !== 0 || (o.upgrade && !o.yes))) c?.undo(); }
  return code;
}

/** What to say of a chart this command copied and the server does not see: the app is older than the format. */
async function unreadBy(s: Server, id: string, verb: string, arg: string): Promise<string> {
  let version = "";
  try { const u = await s.get("/api/update"); if (u.status === 200 && typeof u.body.current === "string") version = ` (${u.body.current})`; } catch { /* its version is not known */ }
  return `${id}: the app of this machine${version} does not read this chart, written in ${CHART_SCHEMA}: it is probably older than this command. Update the app (Settings › This Mac), then run \`alta ${verb} ${arg}\` again`;
}

type InstallOptions = Omit<Parameters<typeof install>[1], "values"> & { verb: "install" | "upgrade"; values: Json };
/** The install or the upgrade of a chart the server reads; `at.recorded` once the server was asked to record it. `arg`: what the owner typed. */
async function installRead(arg: string, id: string, copied: string | undefined, o: InstallOptions, s: Server, sp: { space?: string; project?: string }, at: { recorded: boolean }, io: ChartIO): Promise<number> {
  const { verb } = o, v = { values: o.values }, named = copied ? arg : id;
  let t;
  // The first read only asks what is installed: a value still unanswered is not a problem yet (partial).
  try { t = await s.post("/api/charts/template", { id, partial: true, ...sp }); } catch { io.err(`no server answers at ${s.base}: start it, or give --server`); return 2; }
  // Copied and checked by this command, yet no chart for the server: it does not read what this command writes.
  if (t.status === 404 && copied) { io.err(await unreadBy(s, id, verb, arg)); return 1; }
  if (t.status !== 200) { io.err(`${id}: ${why(t.body)}${t.status === 404 ? folderHint(id, io.cwd, verb) : ""}`); return 1; }
  if (copied) { const w = copyProblem(id, copied, t.body); if (w) { io.err(w); return 1; } }
  if (o.agent !== undefined && !Object.hasOwn(t.body.values ?? {}, GUEST_VALUE)) { io.err(`${id}: --agent is for a plugin installed alone; this chart brings its own agents, or gives its plugins to the main one`); return 2; }
  const rel = t.body.release as Json | undefined;
  const where = whereOf(t.body);
  if (rel?.removing) { io.err(`${id} is being uninstalled${where}: finish with \`alta uninstall ${id}${inSpace(sp)} --yes\``); return 1; }
  if (!o.upgrade && rel) {
    // A release is recorded at its consent, before its steps run: one whose steps did not all end well is recorded,
    // not installed. The machine's document says which (its health), never this command.
    const health = await releaseHealth(s, id, t.body);
    if (health === "degraded" || health === "missing" || health === "progressing") { io.err(`${id} ${rel.version} is recorded${where || " here"} (revision ${rel.revision}) but does not work yet (health: ${health})\n${resumeHint(id, sp)}`); return 1; }
    io.err(`${id} ${rel.version} is installed${where || " here"} (revision ${rel.revision}): \`alta upgrade ${named}${inSpace(sp)}\` makes a new revision`);
    return 1;
  }
  if (o.upgrade && !rel) { io.err(`${id} is not installed${where || " here"}: \`alta install ${named}${inSpace(sp)}\``); return 1; }
  // A pinned release is never upgraded, not even with --yes: it is skipped with its reason.
  if (rel?.pinned) { io.err(`${id} skipped: pinned at ${rel.version}${rel.pinReason ? ` (${rel.pinReason})` : ""}; \`alta chart unpin ${id}\` first`); return 1; }
  // An upgrade keeps the release's values; --values changes some of them.
  const values = { ...(o.upgrade ? rel?.values ?? {} : {}), ...v.values };
  const b = parseBinds(o.bind);
  if (b.error) { io.err(b.error); return 2; }
  const need = { ...(b.picked ? { bindings: b.picked } : {}), ...(o.localOnly ? { localOnly: true } : {}) };
  t = await s.post("/api/charts/template", { id, values, ...need, ...sp });
  if (t.status !== 200) { io.err(`${id}: ${why(t.body)}`); return 1; }
  if (t.body.refused) { io.err(`${id}: ${t.body.refused.detail}`); return 1; }
  if (o.upgrade) io.out(`upgrade ${id}: revision ${rel!.revision} (${rel!.version}) → revision ${Number(rel!.revision) + 1} (${t.body.chart.version})`);
  io.out(planLines(t.body.chart, t.body.values, sectionOf(t.body.plan), t.body.installable, s.base, t.body.bindings ?? {}).join("\n"));
  // Which repository its files come from, and who says they wrote it: two repositories may list one id.
  if (typeof t.body.from === "string" && !([...LOCAL_REPO_FOLDERS, LOCAL_REPO, "ALTA_CHARTS"] as string[]).includes(t.body.from)) io.out(`from: the repository ${t.body.from}, author ${t.body.chart.author}`);
  // A bundle (RFC 0037): its members, each with its state here, then the one consent that sums theirs.
  const members = (Array.isArray(t.body.members) ? t.body.members : []) as Json[];
  if (members.length) {
    io.out(["members:", ...members.map(m => `  ${String(m.chart).padEnd(24)} ${m.state === "here" ? `already here (${m.installed})` : m.state === "install" ? "installed by this bundle" : `blocked (${m.reason})`}${m.optional ? ", optional" : ""}`)].join("\n"));
    const hint = ((t.body.plan?.install?.steps ?? []) as Json[]).find(x => x.id === "consent")?.hint?.en;
    if (typeof hint === "string") io.out(`consent:\n${hint.split("\n").map(l => `  ${l}`).join("\n")}`);
  }
  const rewrite = (t.body.rewrite ?? []) as string[];
  if (rewrite.length) io.out(`written again (the new version changes their files): ${rewrite.map(x => x.replace(/^part-/, "")).join(", ")}`);
  if (o.upgrade) io.out(changeLines(t.body.changes, rel!, id).join("\n"));
  const ed = editedLines(t.body.edited, o.upgrade ? "upgrade" : "install", named, !!o.replaceEdited);
  if (ed.lines.length) (ed.stop ? io.err : io.out)(ed.lines.join("\n"));
  if (ed.stop) return 1;
  if (!t.body.installable?.ok) return 1;
  const missing = ((t.body.plan?.install?.steps ?? []) as Json[]).filter(x => String(x.id).startsWith("requires-")).map(x => x.check as Json);
  if (missing.length) { io.err(`\n${id} requires ${await requiredFirst(s, missing, sp)}, first`); return 1; }
  if (!o.yes) { io.out(`\n${copied && !o.upgrade ? "Nothing installed (only the copy above was made)" : "Nothing changed"}. Run it again with --yes to ${o.upgrade ? "upgrade" : "install"}: each part runs as planned above, nothing else.`); return 0; }
  at.recorded = true;   // no answer: it may be
  const a = await s.post("/api/charts/install", { id, values, ...need, ...sp, ...(o.replaceEdited ? { replaceEdited: true } : {}) });
  at.recorded = a.status === 200;
  if (a.status !== 200) { io.err(`${id}: ${why(a.body)}`); return 1; }
  io.out(`\nrelease ${id} ${a.body.version}, revision ${a.body.revision}${whereOf(a.body)}: recorded`);
  // A bundle (RFC 0037): each member recorded with this one yes goes on with its own install on the server; what it
  // asks waits for the owner (`alta install <member>` resumes it).
  const recorded = (Array.isArray(a.body.members) ? a.body.members : []) as { chart: string; written?: boolean; error?: string }[];
  for (const m of recorded)
    io.out(m.error ? `  ${m.chart}: not recorded (${m.error})` : `  ${m.chart}: ${m.written ? "recorded, its install goes on" : "already here"}`);
  // A member not recorded leaves the bundle not ready: said, and the command fails.
  const lost = recorded.filter(m => m.error);
  if (lost.length) { io.err(`${id}: ${lost.length} member(s) not recorded (${lost.map(m => m.chart).join(", ")}): the bundle is not ready`); return 1; }
  const code = await drive(s, a.body.quest, io, (o.timeout ?? 600) * 1000, rewrite);
  // A step that did not end well leaves the release recorded, not installed: say so, and how to go on.
  if (code !== 0) io.err(`release ${id} ${a.body.version}, revision ${a.body.revision}${whereOf(a.body)}: recorded, not installed\n${resumeHint(id, sp)}`);
  return code;
}

/** The charts one requires and does not find, and the command of each: one that is installed is too old, it is upgraded. */
async function requiredFirst(s: Server, checks: Json[], sp: { space?: string; project?: string }): Promise<string> {
  const absent: string[] = [], old: string[] = [], todo: string[] = [];
  for (const { id, version } of checks) {
    const t = await s.post("/api/charts/template", { id, partial: true, ...sp }).catch(() => null);
    const here = t?.status === 200 ? (t.body.release as Json | undefined)?.version : undefined;
    if (here === undefined) { absent.push(String(id)); todo.push(`alta install ${id}`); }
    else { old.push(`${id} ${version ?? ""}`.trim() + `, and ${here} is installed here`); todo.push(`alta upgrade ${id}`); }
  }
  return [...(absent.length ? [`${absent.join(", ")}, not installed here`] : []), ...old].join("; ") + `: ${todo.join(", then ")}`;
}

/** How to go on with a release whose steps did not all end well. */
const resumeHint = (id: string, sp: { space?: string; project?: string }) =>
  `  \`alta status --todo\` says what is left; once it is fixed, \`alta upgrade ${id}${inSpace(sp)} --yes\` runs its steps again (the ones already there are kept)`;

/** The health of one release in the machine's document (GET /api/system, alta.system/1), or undefined when unread. */
async function releaseHealth(s: Server, id: string, b: Json): Promise<string | undefined> {
  const space = typeof b.space === "string" ? b.space.split("@")[0] : undefined;
  // The server writes the document again just after it records a release, without waiting: a release it answers for
  // that the document does not name yet is waited for a few seconds, never read as installed meanwhile.
  for (let i = 0; i < 20; i++) {
    try {
      const r = await s.get("/api/system");
      if (r.status === 200) {
        const row = ((r.body?.releases ?? []) as Json[]).find(x => x.chart === id && (b.project ? x.project === b.project : !x.project) && (!space || space === "default" || x.space === space));
        if (typeof row?.health === "string") return row.health;
      }
    } catch { return undefined; }
    await new Promise(res => setTimeout(res, 250));
  }
  return undefined;
}

/** `alta rollback <chart> [<revision>] [--yes] [--replace-edited]`: a new revision with an earlier one's version, values and files. */
export async function rollback(id: string, revision: number | undefined, o: { yes?: boolean; server?: string; timeout?: number; replaceEdited?: boolean; space?: string; project?: string }, io: ChartIO): Promise<number> {
  const sp = spaceField(o.space, io, o.project);
  if (!sp) return 2;
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  let p;
  try { p = await s.post("/api/charts/rollback/plan", { id, ...sp, ...(revision !== undefined ? { revision } : {}) }); } catch { io.err(`no server answers at ${s.base}: start it, or give --server`); return 2; }
  if (p.status !== 200) { io.err(`${id}: ${why(p.body)}`); return 1; }
  const b = p.body;
  if (b.refused) { io.err(`${id} skipped: ${b.refused.detail}${b.refused.reason === "Pinned" ? `; \`alta chart unpin ${id}\` first` : ""}`); return 1; }
  io.out(`rollback ${id}: revision ${b.from.revision} (${b.from.version}) → revision ${Number(b.from.revision) + 1}, the version and values of revision ${b.to.revision} (${b.to.version})`);
  io.out(planLines(b.chart, b.values, sectionOf(b.plan, "rollback"), b.installable, s.base, b.bindings ?? {}).join("\n"));
  const rewrite = (b.rewrite ?? []) as string[];
  if (rewrite.length) io.out(`written again (this version has other files): ${rewrite.map(x => x.replace(/^part-/, "")).join(", ")}`);
  const ed = editedLines(b.edited, "rollback", id, !!o.replaceEdited);
  if (ed.lines.length) (ed.stop ? io.err : io.out)(ed.lines.join("\n"));
  if (ed.stop) return 1;
  if (!b.installable?.ok) return 1;
  if (compareVersions(b.from.version, b.to.version) > 0) io.out(`${b.from.version} does not come back by itself: a newer version will, or \`alta upgrade ${id}\` installs it again`);
  if (!o.yes) { io.out("\nNothing changed. Run it again with --yes to go back: each part runs as planned above, nothing else; nothing is deleted."); return 0; }
  const a = await s.post("/api/charts/rollback", { id, ...sp, ...(revision !== undefined ? { revision } : {}), ...(o.replaceEdited ? { replaceEdited: true } : {}) });
  if (a.status !== 200) { io.err(`${id}: ${why(a.body)}`); return 1; }
  io.out(`\nrelease ${id} ${a.body.version}, revision ${a.body.revision}${whereOf(a.body)} (back to revision ${a.body.from}): recorded`);
  return drive(s, a.body.quest, io, (o.timeout ?? 600) * 1000, rewrite);
}

/** `alta chart pin <chart> --reason <text>` and `alta chart unpin <chart>`: through the machine's server. */
export async function pinRelease(id: string, o: { pin: boolean; reason?: string; server?: string; json?: boolean }, io: ChartIO): Promise<number> {
  if (o.pin && !o.reason) { io.err("--reason: why this version stays, in one line (it is shown each time an upgrade is skipped)"); return 2; }
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  let r;
  try { r = await s.post(o.pin ? "/api/charts/pin" : "/api/charts/unpin", o.pin ? { id, reason: o.reason } : { id }); } catch { io.err(`no server answers at ${s.base}: start it, or give --server`); return 2; }
  if (r.status !== 200) { io.err(`${id}: ${why(r.body)}`); return 1; }
  if (o.json) { io.out(JSON.stringify(r.body, null, 2)); return 0; }
  io.out(o.pin ? `${id} pinned at ${r.body.version}: ${r.body.pinReason}\nupgrades and rollbacks are skipped until \`alta chart unpin ${id}\`` : `${id} unpinned: \`alta upgrade ${id}\` works again`);
  return 0;
}

/** `alta uninstall <chart | folder> [--yes] [--server URL]`: each part's undo, then the release goes to the archive.
 *  A folder gives the id its chart.json says; nothing is copied. */
export async function uninstall(arg: string, o: { yes?: boolean; server?: string; timeout?: number; space?: string; project?: string }, io: ChartIO): Promise<number> {
  const id = chartIdOf(arg, io);
  if (!id) return 2;
  const sp = spaceField(o.space, io, o.project);
  if (!sp) return 2;
  const s = server(o.server);
  if (typeof s === "string") { io.err(s); return 2; }
  let t;
  // The first read only asks what is installed: a value still unanswered is not a problem yet (partial).
  try { t = await s.post("/api/charts/template", { id, partial: true, ...sp }); } catch { io.err(`no server answers at ${s.base}: start it, or give --server`); return 2; }
  if (t.status !== 200) { io.err(`${id}: ${why(t.body)}`); return 1; }
  if (!t.body.release) { io.err(`${id} is not installed${sp.space || sp.project ? whereOf({ space: sp.space, project: sp.project }) || ` in ${sp.space}` : " here"}`); return 1; }
  const undo = ((t.body.plan?.remove?.steps ?? []) as Json[]);
  // What another installed chart declares too stays in place: the plan leaves its undo out (core/charts/owners.ts).
  const kept = ((t.body.kept ?? []) as Json[]).map(k => `  kept: the ${k.kind === "mcp" ? "MCP server" : k.kind} ${k.id}, the chart ${k.owner} declares it too`);
  io.out([`uninstall ${id}${whereOf(t.body, "from")}:`, ...(undo.length ? undo.map(u => `  ${String(u.id).slice(5).padEnd(20)} ${u.run?.do}${argsText(u.run?.args)}`) : ["  nothing to undo"]), ...kept, `  ${en(t.body.plan?.remove?.summary) || "Each change is undone, the newest first."} Then the release record goes to the archive.`].join("\n"));
  if (!o.yes) { io.out("\nNothing changed. Run it again with --yes to uninstall."); return 0; }
  const m = await s.post("/api/charts/remove", { id, ...sp });
  if (m.status !== 200) { io.err(`${id}: ${why(m.body)}`); return 1; }
  const q = questOf(await freshGame(s, { at: 0 }, m.body.quest), m.body.quest);
  // Never archive a record whose undo did not run.
  if (!q && undo.length) { io.err(`the server does not hold the removal plan ${m.body.quest}: nothing undone, the release stays (\`alta status\`)`); return 1; }
  for (const step of (q?.steps ?? []) as Json[]) if (step.run && (await runStep(s, m.body.quest, step, io, (o.timeout ?? 600) * 1000)) !== "done") return 1;
  const f = await s.post("/api/charts/forget", { id, ...sp });
  if (f.status !== 200) { io.err(`${id}: ${why(f.body)}`); return 1; }
  io.out(`release ${id}: uninstalled, its record archived`);
  return 0;
}
