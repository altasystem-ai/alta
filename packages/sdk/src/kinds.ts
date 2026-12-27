// What a document is (its kind, from its `schema`), and one entry point that validates any of them with the validators
// of core/. The environment (the other charts, a chart's folder, the owner's private keywords) is given by the
// caller: the SDK reads no disk and no network.
//
// This file knows the protocol's documents. An app adds its own kinds with `registerKind` (the World app's
// kinds: world/kinds.ts, registered by "@altasystem/sdk/world"), and the environment of
// its extension of a chart with `registerChartApp`.

import { checkCatalog, checkLicense } from "../../../core/charts/catalog";
import { checkIndex } from "../../../core/charts/index-format";
import { checkRepos } from "../../../core/charts/repos";
import { checkSystem } from "../../../core/system/document";
import { checkSpaces } from "../../../core/spaces/spaces";
import { checkChart, chartWarnings, type Chart, type ChartFile } from "../../../core/charts/chart";
import { checkFlow, flowWarnings, type Flow } from "../../../core/flows/flow";
import { checkApp } from "../../../core/apps/app";
import { checkProfile } from "../../../core/knowledge/profile";
import { bodyProblems, checkDocumentHeader } from "../../../core/knowledge/document";
import { checkDecisions } from "../../../core/decisions/queue";
import { checkAgreements } from "../../../core/decisions/agreements";
import { checkThread } from "../../../core/threads/thread";
import { checkDashboard } from "../../../core/dashboards/dashboard";
import { checkMemory } from "../../../core/memory/memory";
import { CHART_SCHEMA, fromShort, shortFolderOf, shortOf, writtenField } from "../../../core/charts/short";
import { explain, type Problem } from "./explain";
import type { Space } from "./rules";

/** The kind of a document: `chart`, `index`, `system`…, or a kind an app registered. */
export type Kind = string;

/** `key`: the field that names the standard, `schema` unless said (`alta.system/1` says it in `format`). `space`: the
 *  space of the docs that describes it. */
export interface KindInfo { kind: Kind; schemas: string[]; title: string; guide: string; key?: "schema" | "format"; space?: Space }
/** Every kind the SDK validates, with the page of docs/standards that describes it: the protocol's, then the ones an app registered. */
export const KINDS: KindInfo[] = [
  { kind: "chart", schemas: ["alta.chart/0.2"], title: "Agent Chart (chart.json of a chart folder)", guide: "docs/standards/alta-chart-0.2.md", space: "protocol" },
  { kind: "catalog", schemas: ["alta.catalog/0.2"], title: "chart catalog", guide: "docs/standards/alta-chart-extensions-0.2.md", space: "protocol" },
  { kind: "license", schemas: ["alta.license/0.2"], title: "right of use of a paid chart", guide: "docs/standards/alta-chart-extensions-0.2.md", space: "protocol" },
  { kind: "index", schemas: ["alta.index/0.1"], title: "index of a charts repository (index.json)", guide: "docs/standards/alta-index-0.1.md", space: "protocol" },
  { kind: "repos", schemas: ["alta.repos/0.1"], title: "the repositories a machine reads charts from (repos.json)", guide: "docs/standards/alta-index-0.1.md", space: "protocol" },
  { kind: "system", schemas: ["alta.system/1"], key: "format", title: "the state of a machine (system.json)", guide: "docs/standards/alta-system-1.md", space: "protocol" },
  { kind: "flow", schemas: ["alta.flow/0.1"], title: "flow of work (flow.json of a flow folder)", guide: "docs/standards/alta-flow-0.1.md", space: "protocol" },
  { kind: "spaces", schemas: ["alta.spaces/0.1"], key: "format", title: "the spaces of a machine (spaces.json)", guide: "docs/standards/alta-spaces-0.1.md", space: "protocol" },
  { kind: "thread", schemas: ["alta.thread/0.1"], title: "a thread between two agents of a space (thread.json, written by the engine)", guide: "docs/standards/alta-thread-0.1.md", space: "protocol" },
  { kind: "dashboard", schemas: ["alta.dashboard/0.1"], title: "the manifest of a dashboard an agent made (dashboards/<name>.json, beside its page)", guide: "docs/standards/alta-dashboard-0.1.md", space: "protocol" },
  { kind: "memory", schemas: ["alta.memory/0.2"], title: "the state of the memory a chart keeps in GBrain (memory/state.json, in the folder of its instance)", guide: "docs/standards/alta-memory-0.2.md", space: "protocol" },
  { kind: "app", schemas: ["alta.app/0.1"], title: "app for Alta OS (alta-app.json of an app folder)", guide: "docs/standards/alta-app-0.1.md", space: "protocol" },
  { kind: "profile", schemas: ["alta.profile/0.1"], title: "the profile of a space (knowledge/profile.json)", guide: "docs/standards/alta-knowledge-0.1.md", space: "protocol" },
  { kind: "document", schemas: ["alta.document/0.1"], title: "a document of a space (its header, knowledge/documents/<yyyy>/<id>.md)", guide: "docs/standards/alta-knowledge-0.1.md", space: "protocol" },
  { kind: "decisions", schemas: ["alta.decisions/0.1"], key: "format", title: "the owner's queue of decisions (decisions.json)", guide: "docs/standards/alta-decisions-0.1.md", space: "protocol" },
  { kind: "agreements", schemas: ["alta.agreements/0.1"], title: "the owner's standing agreements (agreements.json)", guide: "docs/standards/alta-decisions-0.1.md", space: "protocol" },
];
export const kindInfo = (k: Kind) => KINDS.find(x => x.kind === k)!;

/** The kind of a parsed JSON document, from its `schema` field (or `format`, for a kind that says so); undefined when it is not a content file. */
export function detect(doc: unknown): Kind | undefined {
  if (!doc || typeof doc !== "object") return undefined;
  const d = doc as Record<string, unknown>;
  // A chart of another version is a chart too: it is refused with what to write, never passed over.
  if (typeof d.schema === "string" && d.schema.startsWith("alta.chart/")) return "chart";
  return KINDS.find(k => { const s = d[k.key ?? "schema"]; return typeof s === "string" && k.schemas.includes(s); })?.kind;
}

/** What a document is checked against. Everything is optional: what is missing is reported as a warning. An app adds
 *  the fields its own kinds read (the World app: its content, the neutral words…). */
export interface Env {
  /** Executors this build knows (default: the closed list of core/runs/executors.ts). */
  executors?: Set<string>;
  /** A chart: the files of its folder (paths relative to it), and the folder's name. Absent: files are not checked. */
  chartFiles?: Record<string, ChartFile>;
  chartFolder?: string;
  /** Other charts known (same repository or catalog): cycles of requires, services owned twice. */
  charts?: readonly Pick<Chart, "id" | "requires" | "services">[];
  /** A flow: the files of its folder (paths relative to it). Absent: briefs and scripts are not checked. */
  flowFiles?: readonly string[];
  /** A flow: the agents of its chart. Absent: the agents of its steps are not checked. */
  flowAgents?: readonly string[];
  /** A flow: the blocks its chart declares or reads (`requirableBlocks`). Absent: the blocks of `requires` are not checked. */
  flowBlocks?: readonly string[];
  /** A document: its text, after the header (its size and what it holds are checked). */
  documentBody?: string;
  /** A profile: the `max` of each block's declaration, by key. */
  profileMax?: Readonly<Record<string, number>>;
  /** An app for Alta OS: the files of its folder (paths relative to it) and their sizes. Absent: its view and icon are
   *  not looked for. */
  appFiles?: Readonly<Record<string, number>>;
  /** The digest (alta.tree/1) of the folder of each plugin of the chart, by name. */
  pluginDigests?: Readonly<Record<string, string>>;
  /** A shareable chart: the owner's private keyword list (read by the command line from their local file). */
  privacyKeywords?: readonly RegExp[];
}

export interface Result { kind: Kind | undefined; ok: boolean; problems: Problem[]; warnings: Problem[] }
type Raw = { problems: string[]; warnings: string[] };
type Checker = (doc: any, env: Env) => Raw;

/** An app's part in checking a chart: the environment its extension's validator reads (`checkChart`'s `apps`), and its
 *  own rules (`check`) and warnings (`warn`) on what its extension carries. */
export interface ChartApp { id: string; env?: (env: Env) => unknown; check?: (doc: any, env: Env) => string[]; warn?: (doc: any, env: Env) => string[] }
const CHART_APPS: ChartApp[] = [];
/** Registers an app's part in checking a chart (its extension's environment and rules). */
export function registerChartApp(app: ChartApp): void { if (!CHART_APPS.some(a => a.id === app.id)) CHART_APPS.push(app); }

const CHECKERS: Record<string, Checker> = {
  chart: (doc, env) => {
    const warnings: string[] = [];
    if (!env.chartFiles) warnings.push("no folder given: the chart's files are not checked");
    const apps = Object.fromEntries(CHART_APPS.filter(a => a.env).map(a => [a.id, a.env!(env)]));
    const cenv = { files: env.chartFiles, folder: env.chartFolder, others: env.charts, privacyKeywords: env.privacyKeywords, apps };
    const problems = checkChart(doc, cenv);
    warnings.push(...chartWarnings(doc, cenv));
    for (const a of CHART_APPS) if (a.check) for (const x of a.check(doc, env)) if (!problems.includes(x)) problems.push(x);
    for (const a of CHART_APPS) warnings.push(...(a.warn?.(doc, env) ?? []));
    // A plugin taken from elsewhere is the one its digest says (alta-chart §10b).
    for (const [id, p] of Object.entries((doc?.plugins ?? {}) as Record<string, { from?: { sha256?: unknown } }>)) {
      const is = env.pluginDigests?.[id];
      if (is && p?.from?.sha256 && p.from.sha256 !== is) problems.push(`plugins.${id}.from.sha256: the files of plugins/${id}/ have the digest ${is}: they are not the plugin as it was taken (chart.plugin-from)`);
    }
    return { problems, warnings };
  },
  catalog: doc => ({ problems: checkCatalog(doc), warnings: [] }),
  license: doc => ({ problems: checkLicense(doc), warnings: [] }),
  // A file on disk: its addresses are checked as a remote index's are (https only, no credentials).
  index: doc => ({ problems: checkIndex(doc), warnings: [] }),
  repos: doc => ({ problems: checkRepos(doc), warnings: [] }),
  // The state of a machine, as the server writes it: its own check, the one the server runs before serving it.
  system: doc => ({ problems: checkSystem(doc), warnings: [] }),
  // The spaces of a machine, as the server writes them (RFC 0020).
  spaces: doc => ({ problems: checkSpaces(doc), warnings: [] }),
  // The owner's queue of decisions and standing agreements, as the server writes them: the checks the server runs.
  // On their own, an agreement's instance, flow and approval are not known here: the server checks them.
  decisions: doc => ({ problems: checkDecisions(doc), warnings: [] }),
  agreements: doc => ({ problems: checkAgreements(doc), warnings: [] }),
  // A thread between two agents, as the engine writes it (RFC 0023): its own check, the one the engine runs before it writes.
  thread: doc => ({ problems: checkThread(doc), warnings: [] }),
  // The manifest of a dashboard an agent writes beside its page (RFC 0043): an author checks it with `alta lint`.
  dashboard: doc => ({ problems: checkDashboard(doc), warnings: [] }),
  // The memory a chart keeps for its owner (RFC 0084).
  memory: doc => ({ problems: checkMemory(doc), warnings: [] }),
  flow: (doc, env) => {
    const fenv = { files: env.flowFiles, agents: env.flowAgents, blocks: env.flowBlocks };
    const problems = checkFlow(doc, fenv);
    return { problems, warnings: problems.length ? [] : flowWarnings(doc as Flow, fenv) };
  },
  // The knowledge of a space, as the owner's server writes it (alta-knowledge-0.1): a profile, a document's header.
  profile: (doc, env) => ({ problems: checkProfile(doc, { max: env.profileMax }), warnings: [] }),
  document: (doc, env) => ({ problems: [...checkDocumentHeader(doc), ...(env.documentBody !== undefined ? bodyProblems(env.documentBody) : [])], warnings: [] }),
  // An app's page is a build output: `alta lint` on a checkout warns when it is not built yet; the server and the Mac
  // app's build refuse an app without it (they call checkApp themselves).
  app: (doc, env) => {
    const all = checkApp(doc, { files: env.appFiles });
    const unbuilt = (x: string) => /^view: .* is not in the folder \(app\.view\)$/.test(x);
    const warnings = all.filter(unbuilt).map(x => x.replace("is not in the folder", "is not built yet"));
    if (!env.appFiles) warnings.push("no folder given: the app's page and icon are not looked for (app.view)");
    return { problems: all.filter(x => !unbuilt(x)), warnings };
  },
};

/** Registers an app's kind of document: what it is and how it is checked. A kind already there is kept. */
export function registerKind(info: KindInfo, check: Checker): void {
  if (KINDS.some(k => k.kind === info.kind)) return;
  KINDS.push(info);
  CHECKERS[info.kind] = check;
}

/** Messages of the core validators for a document of a known kind. */
export function rawProblems(kind: Kind, doc: any, env: Env = {}): Raw {
  const c = CHECKERS[kind];
  if (!c) throw new Error(`unknown kind ${kind}`);
  return c(doc, env);
}

/** A chart's problem with the field where its author wrote it, wherever the engine keeps it. */
function asWritten(p: Problem, chart: unknown): Problem {
  const field = p.rule === "chart.core" ? p.field : writtenField(chart, p.field), say = (s: string) => (s.startsWith(p.field) ? field + s.slice(p.field.length) : s)
    .replace(/\bagents\[\d+\](?:\.\w+)*/g, at => writtenField(chart, at));
  return field === p.field && !/\bagents\[\d+\]/.test(p.message) ? p : { ...p, field, message: say(p.message), ...(p.context?.detail ? { context: { ...p.context, detail: say(p.context.detail) } } : {}) };
}

/** Validates a document: its kind (detected unless given), its problems explained (field, rule, guide). */
export function validate(doc: unknown, env: Env = {}, kind: Kind | undefined = detect(doc) ?? (shortOf(doc) ? "chart" : undefined)): Result {
  if (!kind) {
    const s = (doc as { schema?: unknown })?.schema;
    const problems = explain("unknown", [typeof s === "string" ? `schema: unknown schema ${s}` : "schema: no schema field"], doc);
    return { kind, ok: false, problems, warnings: [] };
  }
  if (kind === "chart" && (doc as { schema?: unknown }).schema === CHART_SCHEMA) doc = fromShort(doc as Record<string, unknown>, env.chartFiles && shortFolderOf(env.chartFiles));
  const { problems, warnings } = rawProblems(kind, doc, env);
  const said = (list: Problem[]) => (kind === "chart" ? list.map(p => asWritten(p, doc)) : list);
  return { kind, ok: problems.length === 0, problems: said(explain(kind, problems, doc)), warnings: said(explain(kind, warnings, doc, "warning")) };
}
