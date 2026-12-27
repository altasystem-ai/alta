// `alta lint [paths…]`: finds the documents (by their `schema`, or a folder an app recognises), validates each with
// the SDK, and explains every problem (field, rule, guide). This file knows the protocol's documents (a chart and its
// folder, a flow, an index…). An app adds its own with `registerLintScope`: the folders it recognises, the
// environment its documents are checked against, what it adds after; the World app's scope is tools/cli/src/world/lint.ts.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { validate, explain, detect, formatProblem, ruleInfo, ruleUrl, type Env, type Kind, type Problem } from "../../../packages/sdk/src/index";
import { CHART_SCHEMA, fromShort, shortFolderOf, shortOf } from "../../../core/charts/short";
import { enter, pluginDigests, readChartFolder, statOf } from "../../../packages/sdk/src/node";
import { jsonFiles, readJson, real, repoCharts, repoRoot } from "./repo";
import { runsOn } from "./runtime";
import { parseDocument, DOCUMENT_SCHEMA } from "../../../core/knowledge/document";
import { requirableBlocks } from "../../../core/charts/knowledge";

/**
 * The documents of a space's knowledge under a path (alta-knowledge-0.1 §2): a Markdown file named explicitly, or the
 * `.md` files of a folder `knowledge/` (its `documents/`), which start with a header.
 */
function documentFiles(path: string): string[] {
  const st = statOf(path);
  if (!st) return [];
  if (st.isFile()) return path.endsWith(".md") ? [path] : [];
  const out: string[] = [];
  const walk = (d: string, inside: boolean, before: readonly string[] = []) => {
    const open = enter(d, before);
    if (!open) return;
    for (const name of readdirSync(d).sort()) {
      if (name === "node_modules" || name === "dist" || name.startsWith(".") || name.startsWith("_")) continue;
      const p = join(d, name);
      const s = statOf(p);
      if (s?.isDirectory()) walk(p, inside || name === "knowledge", open);
      else if (inside && s?.isFile() && name.endsWith(".md")) out.push(p);
    }
  };
  walk(path, basename(path) === "knowledge" || path.split(/[\\/]/).includes("knowledge"));
  return out;
}

export interface FileReport {
  path: string; kind?: Kind; ok: boolean; problems: Problem[]; warnings: Problem[];
  /** A chart: the runtimes of the registry it runs on, in one line ("runs on: <id>", or "runs on: none — <why>"). */
  runsOn?: string;
}
export interface CheckReport { schema: "alta.check/1"; ok: boolean; files: FileReport[]; skipped: string[] }
export interface CheckOptions {
  cwd?: string; strict?: boolean; privacyKeywords?: readonly RegExp[];
  /** Options an app's scope reads (`alta lint --<name> <value>` of an option it added). */
  options?: Record<string, string | undefined>;
}

/**
 * The owner's private keyword list, applied to a shareable chart: $ALTA_PRIVACY_KEYWORDS, else
 * ~/.config/alta/privacy-keywords.txt; one expression per line (# starts a comment), case-insensitive. Read only, never
 * printed; a line that is not a valid expression is skipped. No file: an empty list.
 */
export function privacyKeywords(env: Record<string, string | undefined> = process.env): RegExp[] {
  const file = env.ALTA_PRIVACY_KEYWORDS || join(env.HOME || homedir(), ".config", "alta", "privacy-keywords.txt");
  let text = "";
  try { text = readFileSync(file, "utf8"); } catch { return []; }
  const out: RegExp[] = [];
  for (const line of text.split("\n").map(l => l.trim())) {
    if (!line || line.startsWith("#")) continue;
    try { out.push(new RegExp(line, "i")); } catch { /* not an expression: skipped */ }
  }
  return out;
}

/** A document found by `alta lint`: its path, its parsed content, its kind. `folder`: an app recognised it by its
 *  folder (it is printed as the folder); `meta`: what that app keeps about it for its `after`. */
export interface LintDoc { path: string; doc: any; kind?: Kind; problems?: Problem[]; folder?: boolean; meta?: unknown }

/** What `alta lint` knows of a run, for an app's scope. */
export interface LintRun {
  docs: LintDoc[]; cwd: string; root?: string; options: Record<string, string | undefined>;
  /** The charts of this repository's catalog (modules/, agents/, engine/). */
  catalogCharts: { id: string }[];
}
/** An app's part in `alta lint`. */
export interface LintScope {
  /** A JSON file without a schema that the app recognises by its folder: its kind, its document, the member files
   *  checked with it (left out of the run), and what to keep for `after`. */
  folder?: (path: string) => { kind: Kind; doc: unknown; members: string[]; meta?: unknown } | undefined;
  /** Once per run: reads what the app's documents are checked against; returns what to add to one document's env. */
  prepare?: (run: LintRun) => Promise<(d: LintDoc, env: Env) => void> | ((d: LintDoc, env: Env) => void);
  /** After a document is validated: problems the app adds (to `problems`, `warnings`), or a file each problem is in. */
  after?: (d: LintDoc, problems: Problem[], warnings: Problem[]) => void;
}
const SCOPES: LintScope[] = [];
/** Adds an app's part to `alta lint`. */
export function registerLintScope(scope: LintScope): void { if (!SCOPES.includes(scope)) SCOPES.push(scope); }

export async function check(paths: string[], opts: CheckOptions = {}): Promise<CheckReport> {
  const cwd = opts.cwd ?? process.cwd();
  const show = (p: string) => { const r = relative(cwd, p); return r.startsWith("..") ? p : r || "."; };
  const files: FileReport[] = [];
  const skipped: string[] = [];
  const docs: LintDoc[] = [];
  const explicit = new Set<string>();
  const seen = new Set<string>();
  for (const p0 of paths.length ? paths : ["."]) {
    const p = resolve(cwd, p0);
    if (!existsSync(p)) { files.push({ path: show(p), ok: false, problems: explain("unknown", [`not found: ${p0}`], undefined), warnings: [] }); continue; }
    const list = jsonFiles(p).filter(f => !(f === p && p.endsWith(".md")));
    if ((list.length === 1 && list[0] === p) || (p.endsWith(".md") && statSync(p).isFile())) explicit.add(real(p));
    for (const f of list) {
      const r = real(f);
      if (seen.has(r)) continue;
      seen.add(r);
      try { docs.push({ path: f, doc: readJson(f) }); }
      catch (e) { docs.push({ path: f, doc: undefined, problems: explain("unknown", [`not JSON: ${(e as Error).message}`], undefined) }); }
    }
    // A document of a space's knowledge: its header is the document checked, its text goes with it.
    for (const f of documentFiles(p)) {
      const r = real(f);
      if (seen.has(r)) continue;
      seen.add(r);
      const d = parseDocument(readFileSync(f, "utf8"));
      if (d.header?.schema === DOCUMENT_SCHEMA || explicit.has(r)) {
        if (!d.header || d.problems.length) docs.push({ path: f, doc: d.header, problems: explain("document", d.problems, d.header) });
        else docs.push({ path: f, doc: d.header, kind: "document", meta: { body: d.body } });
      }
    }
  }
  // Kinds; a folder an app recognises takes its member files.
  const members = new Set<string>();
  for (const d of docs) {
    if (d.problems || d.kind === "document") continue;
    d.kind = detect(d.doc);
    // The other charts are checked against what this one becomes.
    if (d.kind === "chart" && d.doc?.schema === CHART_SCHEMA) d.doc = fromShort(d.doc, shortFolderOf(readChartFolder(dirname(d.path))));
    if (!d.kind && d.doc && typeof d.doc === "object" && !("schema" in d.doc)) {
      try {
        for (const sc of SCOPES) {
          const u = sc.folder?.(d.path);
          if (!u) continue;
          Object.assign(d, { kind: u.kind, doc: u.doc, folder: true, meta: u.meta });
          u.members.forEach(m => members.add(m));
          break;
        }
      } catch (e) { d.problems = explain("unknown", [`not JSON: ${(e as Error).message}`], undefined); }
    }
  }

  // The environment: the charts checked together and the catalog's; what each app's scope reads for its documents.
  const root = repoRoot();
  const catalogCharts = root ? repoCharts(root) : [];
  const run: LintRun = { docs, cwd, root, options: opts.options ?? {}, catalogCharts };
  const adders = await Promise.all(SCOPES.filter(sc => sc.prepare).map(sc => sc.prepare!(run)));

  for (const d of docs) {
    // The member files of a folder are checked with it.
    if (members.has(real(d.path))) continue;
    if (d.problems) { files.push({ path: show(d.path), ok: false, problems: d.problems, warnings: [] }); continue; }
    if (!d.kind) {
      if (explicit.has(real(d.path))) files.push({ path: show(d.path), ok: false, problems: explain("unknown", [typeof d.doc?.schema === "string" ? `schema: unknown schema ${d.doc.schema}` : "schema: no schema field"], d.doc), warnings: [] });
      else skipped.push(show(d.path));
      continue;
    }
    const env: Env = {};
    if (d.kind === "chart") {
      // A chart is its folder: the files it names, the folder's name, the other charts checked with it.
      env.chartFiles = readChartFolder(dirname(d.path));
      env.chartFolder = basename(dirname(d.path));
      env.pluginDigests = pluginDigests(dirname(d.path));
      env.charts = docs.filter(x => x.kind === "chart" && x !== d && x.doc && typeof x.doc === "object").map(x => x.doc);
      if (d.doc?.privacy === "shareable") env.privacyKeywords = opts.privacyKeywords ?? privacyKeywords();
    }
    if (d.kind === "flow") {
      // A flow is its folder: its briefs and scripts; its agents, when its chart is checked with it or in the catalog.
      env.flowFiles = Object.keys(readChartFolder(dirname(d.path)));
      // The chart whose folder holds the flow (<chart>/flows/<id>/) first: an example elsewhere may share its id.
      const own = docs.find(x => x.kind === "chart" && dirname(x.path) === dirname(dirname(dirname(d.path))) && x.doc?.id === d.doc?.chart)?.doc;
      const chart = (own ?? [...docs.filter(x => x.kind === "chart").map(x => x.doc), ...catalogCharts].find((c: any) => c?.id === d.doc?.chart)) as any;
      // A chart with a mistake has no agents to read yet: the names its author wrote are enough here.
      const wrote = shortOf(chart)?.written as { agents?: unknown } | undefined;
      if (chart && Array.isArray(chart.agents)) env.flowAgents = chart.agents.map((a: any) => a?.id).filter((x: unknown) => typeof x === "string");
      else if (wrote?.agents && typeof wrote.agents === "object") env.flowAgents = Object.keys(wrote.agents);
      if (chart && typeof chart.id === "string") env.flowBlocks = requirableBlocks(chart);
    }
    if (d.kind === "app") {
      // An app is its folder: the page and the icon its manifest names (links followed, as the server reads them).
      const dir = dirname(d.path), sizes: Record<string, number> = {};
      const walk = (x: string, before: readonly string[] = []) => {
        const open = enter(x, before);
        if (open) for (const e of readdirSync(x)) {
          if (e === "node_modules" || e === ".git") continue;
          const a = join(x, e), st = statOf(a);
          if (st?.isDirectory()) walk(a, open);
          else if (st?.isFile()) sizes[relative(dir, a).split("\\").join("/")] = st.size;
        }
      };
      walk(dir);
      env.appFiles = sizes;
    }
    if (d.kind === "document") env.documentBody = (d.meta as { body: string }).body;
    for (const add of adders) add(d, env);
    let r;
    try { r = validate(d.doc, env, d.kind); }
    catch (e) { r = { kind: d.kind, ok: false, problems: explain(d.kind, [`not readable as ${d.kind}: ${(e as Error).message}`], d.doc), warnings: [] }; }
    const problems = [...r.problems];
    const warnings = r.warnings;
    for (const sc of SCOPES) sc.after?.(d, problems, warnings);
    // A chart: the runtimes it runs on (alta-runtime §10), from the registry's manifests.
    let on: string | undefined;
    // A content chart is data for an app, not on a runtime.
    if (d.kind === "chart" && d.doc && typeof d.doc === "object" && d.doc.kind !== "content") { try { on = runsOn(d.doc).line; } catch { on = undefined; } }
    files.push({ path: show(d.folder || d.kind === "chart" ? dirname(d.path) : d.path), kind: d.kind, ok: !problems.length && !(opts.strict && warnings.length), problems, warnings, ...(on ? { runsOn: on } : {}) });
  }
  return { schema: "alta.check/1", ok: files.every(f => f.ok), files, skipped };
}

/** The report for a terminal. */
export function formatCheck(r: CheckReport): string {
  const lines: string[] = [];
  for (const f of r.files) {
    lines.push(`${f.ok ? "ok  " : "FAIL"} ${f.path}${f.kind ? ` (${f.kind})` : ""}`);
    if (f.runsOn) lines.push(`     ${f.runsOn}`);
    for (const p of [...f.problems, ...f.warnings]) {
      // A known rule is said in its own words, with how to fix it and its page; the validator's raw message stays in
      // --json. An unknown one keeps the raw line and its standard.
      const r = ruleInfo(p.rule);
      if (r && r.id !== "core") {
        const where = [p.file, p.field].filter(Boolean).join(" › ");
        // The rule in words; then what this case is (the validator's words: which input, which bound), where it is in
        // the author's terms, and a hint read from the file (the inputs the step has, what its executor takes).
        const c = p.context ?? {};
        lines.push(`     ${p.level === "warning" ? "warning" : "error"}: ${where ? `${where}: ` : ""}${r.summary.replace(/`/g, "")} [${r.id}]`,
          ...(c.where ? [`       in: ${c.where}`] : []),
          ...(c.detail ? [`       detail: ${(where && c.detail.startsWith(`${where}: `) ? c.detail.slice(where.length + 2) : c.detail).replace(` (${r.id})`, "")}`] : []),
          ...(c.hint ? [`       hint: ${c.hint}`] : []),
          `       fix: ${r.fix.replace(/`/g, "")}`, `       docs: ${ruleUrl(r.id)}`);
      } else lines.push(`     ${formatProblem(p)}`);
    }
  }
  const errors = r.files.reduce((n, f) => n + f.problems.length, 0), warnings = r.files.reduce((n, f) => n + f.warnings.length, 0);
  if (!r.files.length) lines.push("no content file found (a content file is a .json with a `schema` field, or a folder an app recognises)");
  lines.push(`${r.files.length} checked, ${errors} error${errors === 1 ? "" : "s"}, ${warnings} warning${warnings === 1 ? "" : "s"}${r.skipped.length ? `, ${r.skipped.length} skipped (no schema)` : ""}`);
  return lines.join("\n");
}
