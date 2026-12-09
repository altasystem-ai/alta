// `alta lint [paths…]`: finds the content files (by their `schema`, and universe folders by their universe.json),
// validates each with the SDK against this repository's game, and explains every problem (field, rule, guide).

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import {
  validate, explain, detect, withFragments, formatProblem, ruleInfo, ruleUrl, assemblePack, packFileOf, PACK_FOLDER_FILES, worldOf,
  type Env, type Game, type Kind, type Problem, type QuestFragment,
} from "../../../packages/sdk/src/index";
import { readChartFolder } from "../../../packages/sdk/src/node";
import { jsonFiles, neutralWords, readJson, real, repoCharts, repoGame, repoRoot, universeNames } from "./repo";
import { runsOn } from "./runtime";

export interface FileReport {
  path: string; kind?: Kind; ok: boolean; problems: Problem[]; warnings: Problem[];
  /** A chart: the runtimes of the registry it runs on, in one line ("runs on: <id>", or "runs on: none — <why>"). */
  runsOn?: string;
}
export interface CheckReport { schema: "alta.check/1"; ok: boolean; files: FileReport[]; skipped: string[] }
export interface CheckOptions { game?: string; cwd?: string; strict?: boolean; privacyKeywords?: readonly RegExp[] }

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

interface Doc { path: string; doc: any; kind?: Kind; problems?: Problem[] }

/**
 * A universe written as a folder (universe.json without a schema, next to vocabulary.json and palette.json):
 * with art.json and no render.ts it is a universe pack (alta.universe/0.1, assembled from its files, GAPS G16);
 * otherwise a hand-written universe of universes/<id>/, drawn by its own render.ts.
 */
export function universeFolder(path: string): { kind: Kind; doc: any; members: string[]; renderer: boolean } | undefined {
  const dir = dirname(path);
  if (basename(path) !== "universe.json" || !existsSync(join(dir, "vocabulary.json")) || !existsSync(join(dir, "palette.json"))) return undefined;
  const renderer = existsSync(join(dir, "render.ts"));
  const read = (name: string) => (existsSync(join(dir, name)) ? readJson(join(dir, name)) : undefined);
  if (!renderer && existsSync(join(dir, "art.json"))) {
    const members = Object.keys(PACK_FOLDER_FILES).filter(f => f !== "universe.json" && existsSync(join(dir, f))).map(f => real(join(dir, f)));
    return { kind: "universe", doc: assemblePack(read), members, renderer };
  }
  const copyDir = join(dir, "copy");
  const copy: Record<string, unknown> = {};
  const members = [join(dir, "vocabulary.json"), join(dir, "palette.json")];
  if (existsSync(copyDir)) for (const f of readdirSync(copyDir).filter((x: string) => x.endsWith(".json"))) {
    copy[f.slice(0, -5)] = readJson(join(copyDir, f));
    members.push(join(copyDir, f));
  }
  return { kind: "universe-folder", doc: { manifest: read("universe.json"), vocabulary: read("vocabulary.json"), palette: read("palette.json"), copy }, members: members.map(real), renderer };
}

export async function check(paths: string[], opts: CheckOptions = {}): Promise<CheckReport> {
  const cwd = opts.cwd ?? process.cwd();
  const show = (p: string) => { const r = relative(cwd, p); return r.startsWith("..") ? p : r || "."; };
  const files: FileReport[] = [];
  const skipped: string[] = [];
  const docs: Doc[] = [];
  const explicit = new Set<string>();
  const seen = new Set<string>();
  for (const p0 of paths.length ? paths : ["."]) {
    const p = resolve(cwd, p0);
    if (!existsSync(p)) { files.push({ path: show(p), ok: false, problems: explain("unknown", [`not found: ${p0}`], undefined), warnings: [] }); continue; }
    const list = jsonFiles(p);
    if (list.length === 1 && list[0] === p) explicit.add(real(p));
    for (const f of list) {
      const r = real(f);
      if (seen.has(r)) continue;
      seen.add(r);
      try { docs.push({ path: f, doc: readJson(f) }); }
      catch (e) { docs.push({ path: f, doc: undefined, problems: explain("unknown", [`not JSON: ${(e as Error).message}`], undefined) }); }
    }
  }
  // Kinds; universe folders take their member files.
  const members = new Set<string>();
  const folders = new Map<string, { renderer: boolean; pack: boolean }>();
  for (const d of docs) {
    if (d.problems) continue;
    d.kind = detect(d.doc);
    if (!d.kind && d.doc && typeof d.doc === "object" && !("schema" in d.doc)) {
      try {
        const u = universeFolder(d.path);
        if (u) { d.kind = u.kind; d.doc = u.doc; folders.set(d.path, { renderer: u.renderer, pack: u.kind === "universe" }); u.members.forEach(m => members.add(m)); }
      } catch (e) { d.problems = explain("unknown", [`not JSON: ${(e as Error).message}`], undefined); }
    }
  }

  // The environment: the game (given, or the one being checked, or the repository's), its fragments, the neutral words.
  const root = repoRoot();
  const checkedReal = new Set(docs.map(d => real(d.path)));
  const setGames = docs.filter(d => d.kind === "game");
  const setFragments = docs.filter(d => d.kind === "quests").map(d => d.doc as QuestFragment);
  let base: Game | undefined;
  let repoFragments: QuestFragment[] = [];
  if (opts.game) base = readJson(resolve(cwd, opts.game)) as Game;
  else if (root) ({ game: base, fragments: repoFragments } = repoGame(root, checkedReal));
  // The branches of the games being checked that the base does not have: a new branch is known to its guide and scenes.
  const extra = setGames.flatMap(d => (Array.isArray(d.doc?.branches) ? d.doc.branches : []));
  if (!base && setGames.length === 1) base = setGames[0].doc as Game;
  else if (base && Array.isArray(base.branches)) {
    const ids = new Set(base.branches.map(b => b.id));
    base = { ...base, branches: [...base.branches, ...extra.filter((b: any) => typeof b?.id === "string" && !ids.has(b.id))] };
  }
  const safe = (f: () => Game | undefined) => { try { return f(); } catch { return undefined; } };
  const game = safe(() => (base ? withFragments(base, repoFragments) : undefined));
  // The quests a chart carries for the game (its World extension) join the game its guides and scenes are checked against.
  const chartQuests = docs.filter(d => d.kind === "chart").map(d => (worldOf(d.doc) as any)?.quests).filter((q: any) => /^alta\.quests\/0\.[23]$/.test(q?.schema ?? ""));
  const gameAll = safe(() => (game ? withFragments(game, [...setFragments, ...chartQuests]) : undefined));
  const needsPurity = docs.some(d => d.kind === "universe" || (d.kind === "chart" && (worldOf(d.doc) as any)?.universe));
  const neutralTokens = needsPurity && root ? await neutralWords(root) : undefined;
  const otherNames = root ? universeNames(root) : [];
  const checkedCharts = docs.filter(d => d.kind === "chart" && d.doc && typeof d.doc === "object" && typeof d.doc.id === "string").map(d => d.doc as { id: string });
  const catalogCharts = root ? repoCharts(root) : [];
  const packNames = (self: any) => docs.filter(d => d.kind === "universe" && d.doc !== self).flatMap(d => [d.doc?.manifest?.id, d.doc?.manifest?.name]).filter(Boolean);

  for (const d of docs) {
    // The files of a universe folder are checked with it.
    if (members.has(real(d.path))) continue;
    if (d.problems) { files.push({ path: show(d.path), ok: false, problems: d.problems, warnings: [] }); continue; }
    if (!d.kind) {
      if (explicit.has(real(d.path))) files.push({ path: show(d.path), ok: false, problems: explain("unknown", [typeof d.doc?.schema === "string" ? `schema: unknown schema ${d.doc.schema}` : "schema: no schema field"], d.doc), warnings: [] });
      else skipped.push(show(d.path));
      continue;
    }
    const env: Env = {};
    if (d.kind === "quests") env.game = game;
    else if (d.kind !== "game") env.game = gameAll;
    // A quest's `from` names a chart of the build's catalog or one checked with it (the chart wins over the catalog's);
    // a guide's selectors (RFC 0003 §6) are checked against the chart its quest renders.
    if ((d.kind === "quests" || d.kind === "game" || d.kind === "onboarding") && (checkedCharts.length || catalogCharts.length)) env.charts = [...checkedCharts, ...catalogCharts.filter(c => !checkedCharts.some(x => x.id === c.id))] as Env["charts"];
    if (d.kind === "onboarding") {
      const scenes = docs.filter(x => x.kind === "cinematics" && dirname(x.path) === dirname(d.path)).flatMap(x => Object.keys(x.doc?.scenes ?? {}));
      if (scenes.length) env.sceneIds = new Set(scenes);
    }
    if (d.kind === "chart") {
      // A chart is its folder: the files it names, the folder's name, the other charts checked with it.
      env.chartFiles = readChartFolder(dirname(d.path));
      env.chartFolder = basename(dirname(d.path));
      env.charts = docs.filter(x => x.kind === "chart" && x !== d && x.doc && typeof x.doc === "object").map(x => x.doc);
      env.game = game;
      if (d.doc?.privacy === "shareable") env.privacyKeywords = opts.privacyKeywords ?? privacyKeywords();
    }
    if (d.kind === "flow") {
      // A flow is its folder: its briefs and scripts; its agents, when its chart is checked with it or in the catalog.
      env.flowFiles = Object.keys(readChartFolder(dirname(d.path)));
      const chart = [...docs.filter(x => x.kind === "chart").map(x => x.doc), ...catalogCharts].find((c: any) => c?.id === d.doc?.chart) as any;
      if (chart && Array.isArray(chart.agents)) env.flowAgents = chart.agents.map((a: any) => a?.id).filter((x: unknown) => typeof x === "string");
    }
    if (d.kind === "universe" || d.kind === "chart") { env.neutralTokens = neutralTokens; env.otherNames = [...otherNames, ...packNames(d.doc)]; env.denylist = []; }
    let r;
    try { r = validate(d.doc, env, d.kind); }
    catch (e) { r = { kind: d.kind, ok: false, problems: explain(d.kind, [`not readable as ${d.kind}: ${(e as Error).message}`], d.doc), warnings: [] }; }
    const problems = [...r.problems];
    if (d.kind === "universe-folder" && !folders.get(d.path)?.renderer) problems.push(...explain("universe-folder", ["render.ts missing: a universe folder draws with its own renderer"], d.doc));
    const warnings = r.warnings;
    const folder = folders.get(d.path);
    // A pack folder: each problem says which file it is in.
    if (folder?.pack) for (const p of [...problems, ...warnings]) Object.assign(p, packFileOf(p.field));
    // A chart: the runtimes it runs on (alta-runtime §10), from the registry's manifests.
    let on: string | undefined;
    // A content chart is data for an app, not on a runtime.
    if (d.kind === "chart" && d.doc && typeof d.doc === "object" && d.doc.kind !== "content") { try { on = runsOn(d.doc).line; } catch { on = undefined; } }
    files.push({ path: show(folder || d.kind === "chart" ? dirname(d.path) : d.path), kind: d.kind, ok: !problems.length && !(opts.strict && warnings.length), problems, warnings, ...(on ? { runsOn: on } : {}) });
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
          ...(c.detail ? [`       detail: ${c.detail}`] : []),
          ...(c.hint ? [`       hint: ${c.hint}`] : []),
          `       fix: ${r.fix.replace(/`/g, "")}`, `       docs: ${ruleUrl(r.id)}`);
      } else lines.push(`     ${formatProblem(p)}`);
    }
  }
  const errors = r.files.reduce((n, f) => n + f.problems.length, 0), warnings = r.files.reduce((n, f) => n + f.warnings.length, 0);
  if (!r.files.length) lines.push("no content file found (a content file is a .json with a `schema` field, or a universe folder)");
  lines.push(`${r.files.length} checked, ${errors} error${errors === 1 ? "" : "s"}, ${warnings} warning${warnings === 1 ? "" : "s"}${r.skipped.length ? `, ${r.skipped.length} skipped (no schema)` : ""}`);
  return lines.join("\n");
}
