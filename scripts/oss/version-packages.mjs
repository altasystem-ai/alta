#!/usr/bin/env node
// scripts/oss/version-packages.mjs: `changeset version`, then the version constants the sources carry.
//
// usage: node scripts/oss/version-packages.mjs     (the "version" command of .github/workflows/release.yml)
// Changesets bumps package.json and CHANGELOG.md; the sources name their version too (SDK_VERSION, VERSION), and
// tests/packages-publish.test.ts requires both to agree. This keeps the "Version packages" pull request green.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "..", "..", "..");
export const CONSTANTS = [
  { pkg: "packages/sdk/package.json", file: "packages/sdk/src/index.ts", name: "SDK_VERSION" },
  { pkg: "packages/ui-core/package.json", file: "packages/ui-core/src/index.ts", name: "VERSION" },
];

/** Writes each package's version into its constant; returns the files it changed. */
export function syncConstants(root = ROOT) {
  const changed = [];
  for (const { pkg, file, name } of CONSTANTS) {
    const { version } = JSON.parse(readFileSync(join(root, pkg), "utf8"));
    const path = join(root, file);
    const src = readFileSync(path, "utf8");
    const re = new RegExp(`(export const ${name} = )"[^"]*";`);
    if (!re.test(src)) throw new Error(`${file}: no \`export const ${name} = "…";\``);
    const next = src.replace(re, `$1${JSON.stringify(version)};`);
    if (next !== src) { writeFileSync(path, next); changed.push(file); }
  }
  return changed;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  execFileSync("npx", ["changeset", "version"], { cwd: ROOT, stdio: "inherit" });
  for (const f of syncConstants()) console.log(`version constant updated: ${f}`);
}
