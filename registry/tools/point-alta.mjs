#!/usr/bin/env node
// tools/point-alta.mjs: points sources/<id>.json at the charts of Alta's own repository (altasystem-ai/alta), at the
// newest commit of its main branch. Run by a moderator before a pull request; nothing of what it reads is run.
//
// usage: node tools/point-alta.mjs --alta <alta program> [--from <checkout of altasystem-ai/alta>] [<id>...]
//   <id>...   point at these charts too (a chart listed the first time); without one, only the charts already listed
//   --from    a clone to read in place of a fresh one; its origin/main is what is read
// A pointer moves only when the chart's version went up: a published version never changes, so files that changed
// under the same version are printed and stop the command (exit 1), as do a new version without its `changes`
// and one this alta program refuses; the other charts are still moved. Exit 0 otherwise.

import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ALTA_GIT, CHART_ID, compareVersions, saysChanges } from "./check-pr.mjs";

const args = process.argv.slice(2), ids = [];
const opt = {};
for (let i = 0; i < args.length; i++) args[i].startsWith("--") ? (opt[args[i].slice(2)] = args[++i]) : ids.push(args[i]);
if (!opt.alta || ids.some((id) => !CHART_ID.test(id))) { console.error("usage: node tools/point-alta.mjs --alta <alta program> [--from <checkout>] [<id>...]"); process.exit(64); }

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), sources = join(root, "sources");
const readJson = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return undefined; } };
const run = (cmd, ...a) => execFileSync(cmd, a, { maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "inherit"] });
const tmp = mkdtempSync(join(tmpdir(), "point-alta-"));
let failed = 0;
try {
  const clone = opt.from ? resolve(opt.from) : join(tmp, "alta");
  if (!opt.from) run("git", "clone", "--quiet", "--depth", "1", "--branch", "main", ALTA_GIT, clone);
  const commit = String(run("git", "-C", clone, "rev-parse", "origin/main")).trim();
  const listed = readdirSync(sources).filter((f) => f.endsWith(".json") && readJson(join(sources, f))?.git === ALTA_GIT).map((f) => f.slice(0, -5));
  for (const id of [...new Set([...listed, ...ids])].sort()) {
    const file = join(sources, `${id}.json`), path = `modules/${id}`, was = readJson(file);
    const at = join(tmp, id);
    let tar;
    try { tar = run("git", "-C", clone, "archive", "--format=tar", `--prefix=${id}/`, `${commit}:${path}`); }
    catch { failed++; console.log(`${id}: ${path} is not in ${ALTA_GIT} at ${commit}`); continue; }
    writeFileSync(`${at}.tar`, tar);
    run("tar", "-x", "-f", `${at}.tar`, "-C", tmp);
    const chart = readJson(join(at, "chart.json")), version = chart?.version;
    let sha256;
    try { sha256 = JSON.parse(String(run(opt.alta, "package", at, "--out", `${at}.packed`, "--json"))).tree; }
    catch { failed++; console.log(`${id} ${version}: refused by this alta program (its reasons are above); its pointer stays`); continue; }
    if (was?.sha256 === sha256) { console.log(`${id} ${version}: up to date`); continue; }
    if (was) {
      const before = JSON.parse(String(run("git", "-C", clone, "show", `${was.commit}:${path}/chart.json`))).version;
      if (compareVersions(version, before) <= 0) { failed++; console.log(`${id}: its files changed and its version is still ${before}: raise it in ${ALTA_GIT} first`); continue; }
      if (!saysChanges(chart)) { failed++; console.log(`${id} ${version}: it does not say what changed since ${before} ("changes", en and fr): write it in ${ALTA_GIT} first`); continue; }
    }
    writeFileSync(file, JSON.stringify({ git: ALTA_GIT, commit, path, sha256 }, null, 2) + "\n");
    console.log(`${id} ${version}: ${was ? "moved to" : "listed at"} ${commit.slice(0, 12)}`);
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
process.exit(failed ? 1 : 0);
