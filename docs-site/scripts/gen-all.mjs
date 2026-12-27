#!/usr/bin/env node
// Runs every generator of the docs, in order (`npm run docs:gen`); with --check, fails if any generated page is stale
// (`npm run docs:build` runs it so before building).
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { SITE } from "./lib.mjs";

export const GENERATORS = ["gen-reference", "gen-quickstart", "gen-chart-quickstart", "gen-tour", "gen-skill", "gen-signin", "gen-cli", "gen-sdk", "gen-mcp", "gen-errors", "gen-fields", "gen-lists", "gen-do-it", "gen-services", "gen-bundle", "gen-browser", "gen-runtimes", "gen-marketplace", "gen-troubleshooting", "gen-ui", "gen-changelog"];

const args = process.argv.includes("--check") ? ["--check"] : [];
for (const g of GENERATORS) {
  try { execFileSync(process.execPath, [join(SITE, "scripts", `${g}.mjs`), ...args], { stdio: "inherit" }); }
  catch { process.exit(1); }
}
