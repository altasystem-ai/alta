// Which folder of this machine each chart is read from (docs/standards/alta-chart-0.1.md §16). Read only, no network.
//
//   local         ~/.local/share/alta/charts/local/<id>/   the copies `alta install <folder>` made
//   ALTA_CHARTS   a list separated by ":", each a chart folder or a folder of chart folders (tests and authors)
//   shipped       modules/, agents/, engine/ and announced/ of Alta OS
//   pulled        ~/.local/share/alta/charts/<repo>/<id>/   what `alta pull` downloaded and verified
//
// The rule is core/charts/catalog.ts `pickPlace`: the developer's folder, else Alta's chart (the newer of the one
// carried and the one Alta's registry signed), else another author's. An id of Alta's is never read from another
// author's repository, and a chart installed from a repository is read from that one only.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { ROOT } from "./paths.mjs";
import { core } from "./core.mjs";
import { CHART_ID, instances, release } from "./charts.mjs";
import { layable } from "./alta-os.mjs";
import { altaCharts, pulledRoot, pulledRoots } from "./market.mjs";

const C = await core("charts/chart.ts");
const K = await core("charts/catalog.ts");

/** The folder of the copies `alta install <folder>` makes: a reserved repository name, never one added. */
export const LOCAL_COPIES = "local";
const readJson = f => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };

/** The chart folders in a folder (or the folder itself): [{ folder, chart }]. */
function chartsIn(path) {
  const out = [];
  const take = folder => { const chart = readJson(join(folder, "chart.json")); if (chart?.schema === C.CHART_SCHEMA && CHART_ID.test(String(chart.id))) out.push({ folder, chart }); };
  if (!existsSync(path)) return out;
  if (existsSync(join(path, "chart.json"))) take(path);
  for (const n of readdirSync(path)) { const d = join(path, n); try { if (statSync(d).isDirectory() && existsSync(join(d, "chart.json"))) take(d); } catch { /* unreadable entry: not a chart */ } }
  return out;
}

/** Does the engine run this chart's files from its own modules folder (a package, or a part `workflow.install`)? */
const runByEngine = c => c.kind === "package" || (c.parts ?? []).some(p => p?.do === "workflow.install");
/** Folders whose charts are Alta OS itself: they come with it and change only with it. */
const WITH_THE_APP = ["engine", "agents"];

/** Is the carried chart one that nothing replaces here? Alta OS itself; and a module where the engine runs a checkout. */
const fixedHere = (from, chart) => WITH_THE_APP.includes(from) || (runByEngine(chart) && !layable());

/** Why another author's chart that says it is Alta's is not installed: `origin: "alta"` lifts the rules of the others. */
const NOT_ALTAS = repo => `it says it is Alta's own chart (origin "alta"), and ${repo} is not Alta's repository`;

function read() {
  const places = new Map(), fixed = new Set(), shipped = new Set();
  const add = (chart, place) => { if (!places.has(chart.id)) places.set(chart.id, []); places.get(chart.id).push({ version: String(chart.version), ...place }); };
  for (const from of K.LOCAL_REPO_FOLDERS) for (const { folder, chart } of chartsIn(join(ROOT, from))) {
    shipped.add(chart.id);
    if (fixedHere(from, chart)) fixed.add(chart.id);
    add(chart, { folder, from, by: "shipped", ...(chart.status === "soon" ? { soon: true } : {}) });
  }
  const mine = [{ path: join(pulledRoot(), LOCAL_COPIES), from: LOCAL_COPIES },
    ...String(process.env.ALTA_CHARTS ?? "").split(":").filter(Boolean).map(path => ({ path, from: "ALTA_CHARTS" }))];
  for (const m of mine) for (const { folder, chart } of chartsIn(m.path)) add(chart, { folder, from: m.from, by: "developer" });
  const alta = altaCharts();
  for (const path of pulledRoots()) for (const { folder, chart } of chartsIn(path)) {
    const from = basename(path);
    if (alta.isPulled(from, chart.id, folder)) { add(chart, { folder, from, by: "alta" }); continue; }
    const off = chart.origin === "alta" ? NOT_ALTAS(from) : alta.refused(from, chart.id, String(chart.version));
    add(chart, { folder, from, by: "other", ...(off ? { off } : {}) });
  }
  return { places, fixed, altaIds: new Set([...shipped, ...alta.ids]) };
}

/** The repositories each installed chart comes from: id → names (`repo` of its releases). */
function installedFrom() {
  const out = new Map();
  for (const { id, scope } of instances()) { const r = release(id, scope)?.repo; if (typeof r === "string") out.set(id, [...(out.get(id) ?? []), r]); }
  return out;
}

/** Where each chart of the catalog is read from: id → { folder, from, by, off? }; `off`: listed, and never installed. */
export function catalogPlaces() {
  const { places, fixed, altaIds } = read(), repos = installedFrom();
  const out = new Map();
  for (const [id, list] of places) {
    const p = K.pickPlace(list, { altaId: altaIds.has(id), fixed: fixed.has(id), repos: repos.get(id) });
    if (p) out.set(id, p);
  }
  return out;
}

/** Every chart folder the server can offer: { id → folder }, without those that are `off`. */
export const catalogFolders = () => new Map([...catalogPlaces()].filter(([, e]) => !e.off).map(([id, e]) => [id, e.folder]));

/** Where the catalog reads a chart from (the name of its folder in `alta repo list`), or undefined. */
export const catalogFrom = id => catalogPlaces().get(id)?.from;

/** Why the repository `repo` no longer lets this version of a chart be installed, or undefined. */
export const refusedBy = (repo, id, version) => (typeof repo === "string" ? altaCharts().refused(repo, id, version) : undefined);

/** Would the catalog read a copy made by `alta install <folder>` under this id? */
export const replaceable = id => !read().fixed.has(id);

/** Every id that is Alta's here: carried by Alta OS, or listed as Alta's own in its signed index. */
export const altaIds = () => read().altaIds;
