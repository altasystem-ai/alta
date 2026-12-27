#!/usr/bin/env node
// tools/point-alta.mjs: points sources/<id>.json at the charts of Alta's own repository (altasystem-ai/alta), at the
// newest commit of its main branch. Run by a moderator before a pull request; nothing of what it reads is run.
//
// usage: node tools/point-alta.mjs --alta <alta program> [--from <checkout of altasystem-ai/alta>] [--en <text> --fr <text>] [<id>...]
//   <id>...   point at these charts too (a chart listed the first time); without one, only the charts already listed
//             (modules/<id>), or at these plugins alone (modules/<chart>/plugins/<id>)
//   --en, --fr   what changed in the plugin named: a plugin alone has no field for it, its pointer says it
//   --from    a clone to read in place of a fresh one; its origin/main is what is read
// A pointer moves only when the chart's version went up: a published version never changes, so files that changed
// under the same version are printed and stop the command (exit 1), as do a new version without its `changes`
// and one this alta program refuses; the other charts are still moved. Exit 0 otherwise.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ALTA_GIT, bothTexts, CHART_ID, compareVersions, listFiles, saysChanges } from "./check-pr.mjs";
import { isPlugin, readChart } from "./read-chart.mjs";

const args = process.argv.slice(2), ids = [];
const opt = {};
for (let i = 0; i < args.length; i++) args[i].startsWith("--") ? (opt[args[i].slice(2)] = args[++i]) : ids.push(args[i]);
if (!opt.alta || ids.some((id) => !CHART_ID.test(id))) { console.error("usage: node tools/point-alta.mjs --alta <alta program> [--from <checkout>] [--en <text> --fr <text>] [<id>...]"); process.exit(64); }

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), sources = join(root, "sources");
const readJson = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return undefined; } };
const run = (cmd, ...a) => execFileSync(cmd, a, { maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "inherit"] });
const sha = (b) => createHash("sha256").update(b).digest("hex");
/** The tree digest (alta.tree/1) of a plugin's folder, as the index build computes it; `alta package` reads charts only. */
const treeOf = (dir) => sha([...listFiles(dir)].sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, b]) => `${sha(b)} ${b.length} ${p}\n`).join(""));
const tmp = mkdtempSync(join(tmpdir(), "point-alta-"));
let failed = 0;
try {
  const clone = opt.from ? resolve(opt.from) : join(tmp, "alta");
  if (!opt.from) run("git", "clone", "--quiet", "--depth", "1", "--branch", "main", ALTA_GIT, clone);
  const commit = String(run("git", "-C", clone, "rev-parse", "origin/main")).trim();
  const listed = readdirSync(sources).filter((f) => f.endsWith(".json") && readJson(join(sources, f))?.git === ALTA_GIT).map((f) => f.slice(0, -5));
  const plugins = String(run("git", "-C", clone, "ls-tree", "-r", "--name-only", commit, "modules")).split("\n").filter((f) => /^modules\/[^/]+\/plugins\/[^/]+\/plugin\.json$/.test(f)).map((f) => dirname(f));
  const folders = new Set(String(run("git", "-C", clone, "ls-tree", "--name-only", commit, "modules/")).split("\n"));
  for (const id of [...new Set([...listed, ...ids])].sort()) {
    const file = join(sources, `${id}.json`), was = readJson(file);
    const path = was?.path ?? (folders.has(`modules/${id}`) ? `modules/${id}` : plugins.find((p) => p.endsWith(`/${id}`)) ?? `modules/${id}`);
    const at = join(tmp, id);
    let tar;
    try { tar = run("git", "-C", clone, "archive", "--format=tar", `--prefix=${id}/`, `${commit}:${path}`); }
    catch { failed++; console.log(`${id}: ${path} is not in ${ALTA_GIT} at ${commit}`); continue; }
    writeFileSync(`${at}.tar`, tar);
    run("tar", "-x", "-f", `${at}.tar`, "-C", tmp);
    const chart = readChart(at), version = chart?.version, plugin = isPlugin(at);
    let sha256;
    try { sha256 = plugin ? treeOf(at) : JSON.parse(String(run(opt.alta, "package", at, "--out", `${at}.packed`, "--json"))).tree; }
    catch { failed++; console.log(`${id} ${version}: refused by this alta program (its reasons are above); its pointer stays`); continue; }
    if (was?.sha256 === sha256) { console.log(`${id} ${version}: up to date`); continue; }
    const changes = plugin && was ? { en: opt.en, fr: opt.fr } : undefined;
    if (was) {
      // The clone holds the newest commit alone: the one the pointer names is fetched too.
      run("git", "-C", clone, "fetch", "--quiet", "--depth", "1", "origin", was.commit);
      const before = JSON.parse(String(run("git", "-C", clone, "show", `${was.commit}:${path}/${plugin ? "plugin" : "chart"}.json`))).version;
      if (compareVersions(version, before) <= 0) { failed++; console.log(`${id}: its files changed and its version is still ${before}: raise it in ${ALTA_GIT} first`); continue; }
      if (plugin && !(ids.length === 1 && ids[0] === id && bothTexts(changes))) { failed++; console.log(`${id} ${version}: a plugin: name it alone, with what changed since ${before} in --en and --fr`); continue; }
      if (!plugin && !saysChanges(chart)) { failed++; console.log(`${id} ${version}: it does not say what changed since ${before} ("changes", en and fr): write it in ${ALTA_GIT} first`); continue; }
    }
    writeFileSync(file, JSON.stringify({ git: ALTA_GIT, commit, path, sha256, ...(plugin && was?.versions ? { versions: was.versions } : {}), ...(changes ? { changes } : {}) }, null, 2) + "\n");
    console.log(`${id} ${version}: ${was ? "moved to" : "listed at"} ${commit.slice(0, 12)}`);
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
process.exit(failed ? 1 : 0);
