#!/usr/bin/env node
// scripts/ci/check-chart-versions.mjs: a chart of modules/ whose files change carries a new version.
//
// usage: node scripts/ci/check-chart-versions.mjs <base> <head>
// A machine updates an installed chart only when the catalog has it in a newer version (alta-chart-extensions-0.2 §14): a chart
// changed without a new version never reaches the machines that have it. For each modules/<id>/ with a changed file,
// the `version` of its chart.json must differ between base and head (a new chart, or a removed one, passes). Exit 0
// when every changed chart has a new version, 1 otherwise, with the list and the fix.

import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/** changed: paths; versionAt(rev, id) -> string | undefined. Returns the charts changed without a new version. */
export function staleCharts(changed, versionAt, base, head) {
  const ids = [...new Set(changed.map(p => /^modules\/([^/]+)\//.exec(p)?.[1]).filter(Boolean))].sort();
  return ids.filter(id => {
    const was = versionAt(base, id), now = versionAt(head, id);
    return was !== undefined && now !== undefined && was === now;
  }).map(id => ({ id, version: versionAt(head, id) }));
}

function git(args) { return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] }); }
function versionAt(rev, id) {
  try { return JSON.parse(git(["show", `${rev}:modules/${id}/chart.json`])).version; } catch { return undefined; }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [base, head] = process.argv.slice(2);
  if (!base || !head) { console.error("usage: node scripts/ci/check-chart-versions.mjs <base> <head>"); process.exit(2); }
  const changed = git(["diff", "--name-only", base, head]).split("\n").filter(Boolean);
  const stale = staleCharts(changed, versionAt, base, head);
  if (!stale.length) { console.log("Every chart of modules/ that changed has a new version."); process.exit(0); }
  for (const s of stale) console.log(`::error title=Chart version::modules/${s.id} changed but its chart.json keeps version ${s.version}: raise it, or the machines that have the chart never update it.`);
  process.exit(1);
}
