#!/usr/bin/env node
// Rewrites the "license" fields of the repository's own package.json files and of Alta's own charts, from one
// licence to another (docs/oss/LICENSING.md). A dry run unless --write is given. Only a field whose value equals
// --from (default MIT) changes, so the "Proprietary" examples stay as they are; test fixtures, generated files and
// node_modules are never read. LICENSE and NOTICE files are never touched: they are replaced by hand from the
// official text of the chosen licence.
//
// Usage: node scripts/oss/set-license.mjs --to <SPDX> [--from <SPDX>] [--only <folder,folder>] [--write] [--json]
//        [--root <dir>]
// Exit: 0 done (or nothing to do), 2 bad arguments.

import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT_DEFAULT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
/** Folders searched for package.json and chart.json (the repository's own code and charts). */
export const AREAS = ["packages", "tools", "modules", "engine", "agents", "examples", "shell"];
const SKIP = new Set(["node_modules", "dist", "build", ".generated", "_wanted", ".git"]);
const SPDX = /^(LicenseRef-[A-Za-z0-9.-]+|[A-Za-z0-9][A-Za-z0-9.+-]*)( (AND|OR|WITH) [A-Za-z0-9][A-Za-z0-9.+-]*)*$/;
const FIELD = /("license"\s*:\s*)"([^"]*)"/;

function walk(dir, out) {
  let names;
  try { names = readdirSync(dir); } catch { return out; }
  for (const n of names) {
    if (SKIP.has(n)) continue;
    const p = join(dir, n);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (n === "package.json" || n === "chart.json") out.push(p);
  }
  return out;
}

/** The files to change: [{ file, from, to }]. Pure apart from reading. */
export function plan({ root = ROOT_DEFAULT, from = "MIT", to, only } = {}) {
  const areas = only ?? AREAS;
  const files = [join(root, "package.json"), ...areas.flatMap(a => walk(join(root, a), []))];
  const out = [];
  for (const file of files) {
    let text;
    try { text = readFileSync(file, "utf8"); } catch { continue; }
    const m = text.match(FIELD);
    if (m && m[2] === from) out.push({ file: relative(root, file), from, to });
  }
  return out;
}

export function apply(rows, root = ROOT_DEFAULT) {
  for (const r of rows) {
    const p = join(root, r.file);
    writeFileSync(p, readFileSync(p, "utf8").replace(FIELD, (_, k) => `${k}${JSON.stringify(r.to)}`));
  }
}

function main(argv) {
  const opt = { write: false, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--write") opt.write = true;
    else if (a === "--json") opt.json = true;
    else if (["--to", "--from", "--only", "--root"].includes(a) && argv[i + 1] !== undefined) opt[a.slice(2)] = argv[++i];
    else { console.error(`unknown argument: ${a}`); return 2; }
  }
  if (!opt.to || !SPDX.test(opt.to)) { console.error("--to <SPDX licence identifier or expression> is required, e.g. --to Apache-2.0"); return 2; }
  const only = opt.only ? opt.only.split(",").map(s => s.trim()).filter(Boolean) : undefined;
  if (only?.some(a => !AREAS.includes(a))) { console.error(`--only takes folders among: ${AREAS.join(", ")}`); return 2; }
  const root = opt.root ?? ROOT_DEFAULT;
  const rows = plan({ root, from: opt.from ?? "MIT", to: opt.to, only });
  if (opt.write) apply(rows, root);
  if (opt.json) console.log(JSON.stringify({ write: opt.write, changes: rows }, null, 2));
  else {
    for (const r of rows) console.log(`${opt.write ? "changed" : "would change"}  ${r.file}: ${r.from} -> ${r.to}`);
    console.log(rows.length === 0 ? "nothing to change" : `${rows.length} file(s)${opt.write ? " changed" : "; dry run, add --write to change them"}. LICENSE and NOTICE files are not touched.`);
  }
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main(process.argv.slice(2));
