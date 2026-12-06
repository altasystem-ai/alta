#!/usr/bin/env node
// Runs a command whose file belongs to a later lot (declared ahead in package.json, so no lot edits the root
// package.json). Usage: node scripts/lot.mjs <lot> <file.mjs | dir/package.json:script> [args...]
// While the file is absent it says so and exits 1.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const [lot, target, ...args] = process.argv.slice(2);
const [file, script] = target.split(":");
if (!existsSync(join(ROOT, file))) {
  console.error(`${file}: not in this version (lot ${lot})`);
  process.exit(1);
}
const r = script
  ? spawnSync(process.platform === "win32" ? "npm.cmd" : "npm", ["--prefix", dirname(join(ROOT, file)), "run", script, "--", ...args], { stdio: "inherit" })
  : spawnSync(process.execPath, [join(ROOT, file), ...args], { stdio: "inherit" });
process.exit(r.status ?? 1);
