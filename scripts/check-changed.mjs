#!/usr/bin/env node
// scripts/check-changed.mjs: the checks a change needs, run locally before a push, on the files it touches only.
//
// usage: npm run check:changed [-- options]
//   --base REF      compare with REF (default: the merge base with origin/main)
//   --dry-run       print the plan, run nothing
//   --keep-going    run every step even after one fails
//   --no-e2e        skip the browser tests
//   --e2e-all       run every e2e spec of the demo and write servers and of the components instead of the matched ones
//   --engine        also run the quick engine suite (zsh engine/tests/run.sh --quick) when engine files changed
//
// The changed files: committed since the base, staged, unstaged and untracked. The lanes are CI's
// (scripts/ci/changed-lanes.mjs), so what CI would run is what this narrows:
//   code      npm run typecheck (both tsconfigs), eslint on the changed server/ and runtimes/ files, then
//             `vitest related` on the changed sources plus the changed test files
//   content   npm run check:content when a game file changed
//   docs      npm run docs:build when the docs lane is on (a page of any space of the docs, a standard, a generated
//             reference, README.md), then tests/docs-no-game.test.ts (no game word in the global and Company spaces)
//   workflows node scripts/ci/check-workflows.mjs and tests/ci-workflows.test.ts
//   e2e       npm run build, then the e2e specs that name a changed file (its base name or its folder), on their own
//             ports (ALTA_E2E_PORTS, random unless set), so a second checkout can run its tests at the same time
//   engine    named only, unless --engine: the full suite stays on CI (it is long, and heavy on a laptop)
// CI still runs everything: this is the short loop, not the gate.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { lanesFor } from "./ci/changed-lanes.mjs";

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const opt = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const known = new Set(["--base", "--dry-run", "--keep-going", "--no-e2e", "--e2e-all", "--engine", "-h", "--help"]);
for (const a of args) if (a.startsWith("-") && !known.has(a)) { console.error(`unknown option ${a} (see --help)`); process.exit(64); }
if (flag("-h") || flag("--help")) {
  console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).map((l) => l.slice(3)).join("\n"));
  process.exit(0);
}

const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const lines = (s) => s.split("\n").map((x) => x.trim()).filter(Boolean);

const base = opt("--base") ?? (() => {
  try { return git("merge-base", "HEAD", "origin/main"); } catch { return "HEAD"; }
})();
const files = [...new Set([
  ...lines(git("diff", "--name-only", base, "HEAD")),
  ...lines(git("diff", "--name-only", "--cached")),
  ...lines(git("diff", "--name-only")),
  ...lines(git("ls-files", "--others", "--exclude-standard")),
])].sort();

if (!files.length) { console.log(`Nothing changed since ${base.slice(0, 12)}.`); process.exit(0); }
const lanes = lanesFor(files);
const present = files.filter((f) => existsSync(f));

// ---- the plan
const steps = [];
const add = (label, cmd, argv, env) => steps.push({ label, cmd, argv, env });

if (lanes.code) {
  add("types", "npm", ["run", "typecheck"]);
  const linted = present.filter((f) => /^(server|runtimes)\/.*\.mjs$/.test(f));
  if (linted.length || present.some((f) => f === "eslint.config.mjs")) add("lint", "npx", ["eslint", ...(linted.length ? linted : ["server", "runtimes"])]);
  const tests = present.filter((f) => /^tests\/.*\.test\.ts$/.test(f));
  const sources = present.filter((f) => /\.(m?[jt]sx?|json)$/.test(f) && !/^tests\/(e2e|ui)\//.test(f) && !tests.includes(f));
  // `vitest related` runs the tests that import a changed source, directly or not; a changed test file runs itself.
  if (sources.length || tests.length) add("unit (related)", "npx", ["vitest", "related", "--run", "--passWithNoTests", ...sources, ...tests]);
  if (present.some((f) => /^(content|universes|examples|core)\//.test(f))) add("content", "npm", ["run", "check:content"]);
}
if (lanes.workflows) {
  add("workflows", "node", ["scripts/ci/check-workflows.mjs"]);
  add("workflow tests", "npx", ["vitest", "run", "tests/ci-workflows.test.ts"]);
}
if (lanes.docs) {
  add("docs", "npm", ["run", "docs:build"]);
  // Reads Markdown, imports none of it: `vitest related` never picks it, so it runs by name.
  add("docs vocabulary", "npx", ["vitest", "run", "tests/docs-no-game.test.ts"]);
}

let specs = [];
if (lanes.e2e && !flag("--no-e2e")) {
  specs = flag("--e2e-all") ? ["(all)"] : matchSpecs(files);
  if (specs.length) {
    add("build", "npm", ["run", "build"]);
    const ports = process.env.ALTA_E2E_PORTS ?? (() => { const p = 20000 + Math.floor(Math.random() * 20000); return `${p},${p + 1}`; })();
    // The spec paths first: `--project` takes every word after it as a project name.
    add("e2e", "npx", ["playwright", "test", ...(specs[0] === "(all)" ? [] : specs), "--trace", "off", "--ignore-snapshots", "--project", "demo", "--project", "write", "--project", "ui"],
      { ALTA_E2E_PORTS: ports });
  }
}
if (lanes.engine && flag("--engine")) add("engine (quick)", "zsh", ["engine/tests/run.sh", "--quick"]);

console.log(`Changed since ${base.slice(0, 12)}: ${files.length} file(s). Lanes: ${Object.entries(lanes).filter(([, v]) => v).map(([k]) => k).join(", ") || "none"}.`);
if (lanes.e2e && !flag("--no-e2e") && !specs.length) console.log("e2e: no spec names a changed file; run `npm run check:changed -- --e2e-all` for all of them.");
if (lanes.engine && !flag("--engine")) console.log("engine: changed; CI runs it. Locally: `zsh engine/tests/run.sh --quick` (or this script with --engine).");
for (const s of steps) console.log(`  - ${s.label}: ${[s.cmd, ...s.argv].join(" ")}`);
if (flag("--dry-run") || !steps.length) process.exit(0);

// ---- the run
const results = [];
for (const s of steps) {
  const t0 = Date.now();
  console.log(`\n== ${s.label}`);
  const r = spawnSync(s.cmd, s.argv, { stdio: "inherit", env: { ...process.env, ...(s.env ?? {}) } });
  const ok = r.status === 0;
  results.push({ label: s.label, ok, secs: Math.round((Date.now() - t0) / 1000) });
  if (!ok && !flag("--keep-going")) break;
}
console.log("\n== summary");
for (const r of results) console.log(`  ${r.ok ? "PASS" : "FAIL"} ${r.label} (${r.secs}s)`);
for (const s of steps.slice(results.length)) console.log(`  skip ${s.label}`);
process.exit(results.every((r) => r.ok) && results.length === steps.length ? 0 : 1);

// The e2e specs a change reaches: the changed specs, and the specs whose text names a changed file's base name or its
// folder (client/guide/panel.ts: "panel", "guide"). Generic names (index, main, lib...) name nothing.
function matchSpecs(changed) {
  const all = ["tests/e2e", "tests/ui"].flatMap((dir) => readdirSync(dir).filter((f) => f.endsWith(".spec.ts")).map((f) => join(dir, f)));
  const picked = new Set(changed.filter((f) => all.includes(f)));
  // A change to what every spec shares runs them all.
  if (changed.some((f) => ["tests/e2e/fixtures.ts", "playwright.config.ts"].includes(f))) return all;
  const generic = new Set(["index", "main", "lib", "app", "util", "utils", "types", "style", "styles", "http", "server", "client",
    "content", "copy", "en", "fr", "src", "core", "ui", "data", "json", "test", "tests", "fixtures", "fakes", "readme", "license"]);
  const words = new Set();
  for (const f of changed) {
    if (!/^(client|server|content|universes|examples|packages\/ui|packages\/ui-core|tests\/fakes|tests\/fixtures)\//.test(f)) continue;
    for (const w of [basename(f, extname(f)), basename(dirname(f))]) {
      const k = w.replace(/\.(write|spec|test|d)$/, "").toLowerCase();
      if (k.length >= 4 && !generic.has(k)) words.add(k);
    }
  }
  if (!words.size) return [...picked];
  const text = Object.fromEntries(all.map((f) => [f, readFileSync(f, "utf8").toLowerCase()]));
  for (const f of all) {
    const name = basename(f).replace(/\.(write\.)?spec\.ts$/, "");
    for (const w of words) if (name.includes(w) || new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text[f])) { picked.add(f); break; }
  }
  return [...picked].sort();
}
