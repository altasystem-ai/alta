#!/usr/bin/env node
// scripts/ci/changed-lanes.mjs: which CI lanes a change needs, from the list of changed files.
//
// usage: git diff --name-only A B | node scripts/ci/changed-lanes.mjs     prints "lane=true|false" lines
//        node scripts/ci/changed-lanes.mjs --all                         every lane on (main, merge queue)
// The lines go to $GITHUB_OUTPUT in .github/workflows/ci.yml. Exit 0 always, unless stdin cannot be read.

import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// A lane runs when one changed file matches one of its patterns. Patterns are prefixes ("core/") or exact names.
export const LANES = {
  // build, unit tests and content lint: anything that is not prose only.
  code: (f) => !isProse(f),
  // The spaces of the docs, what they are generated from, and README.md, which tests/docs-no-game.test.ts watches too.
  docs: (f) => /^(docs-site|docs-world|docs-company|docs|core|packages|tools|examples|content|universes|agents|modules|rfcs)\//.test(f) || f === "README.md",
  engine: (f) => /^(engine|agents|modules|skills)\//.test(f),
  e2e: (f) => /^(client|desktop|server|core|content|universes|examples|packages\/ui|packages\/ui-core|tests\/e2e|tests\/setup-live|tests\/ui|tests\/flows-live|tests\/fakes|tests\/fixtures)\//.test(f) ||
    ["playwright.config.ts", "vite.config.ts", "play.sh"].includes(f),
  // The charts repository template (registry/) carries its own workflows and the tools they run.
  workflows: (f) => /^(\.github|scripts\/ci|registry\/\.github|registry\/tools)\//.test(f) || f === ".gitleaks.toml" || f === ".gitleaksignore",
  deps: (f) => f === "package-lock.json" || /(^|\/)package\.json$/.test(f),
  // Published packages: a changeset reminder.
  packages: (f) => /^(packages\/(sdk|ui|ui-core)|tools\/cli)\//.test(f),
};

// Files that change every lane: the toolchain itself.
const EVERYTHING = new Set(["package.json", "package-lock.json", "tsconfig.json", "tsconfig.server.json", "eslint.config.mjs", ".github/workflows/ci.yml", "scripts/ci/changed-lanes.mjs"]);

function isProse(f) {
  if (/^(docs|rfcs|marketing)\//.test(f) && !/^docs\/standards\//.test(f)) return true;
  if (/^\.github\/(ISSUE_TEMPLATE\/|pull_request_template\.md$|review\/)/.test(f)) return true;
  return /^[^/]+\.md$/.test(f) && f !== "AGENTS.md";
}

export function lanesFor(files, all = false) {
  const out = Object.fromEntries(Object.keys(LANES).map((k) => [k, all]));
  if (all) return out;
  for (const f of files) {
    if (EVERYTHING.has(f)) return Object.fromEntries(Object.keys(LANES).map((k) => [k, true]));
    for (const [k, test] of Object.entries(LANES)) if (test(f)) out[k] = true;
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const all = process.argv.includes("--all");
  const files = all ? [] : readFileSync(0, "utf8").split("\n").map((s) => s.trim()).filter(Boolean);
  for (const [k, v] of Object.entries(lanesFor(files, all))) console.log(`${k}=${v}`);
}
