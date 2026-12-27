#!/usr/bin/env node
// scripts/oss/version-packages.mjs: `changeset version`, then the version constants the sources carry.
//
// usage: node scripts/oss/version-packages.mjs     (the "version" command of .github/workflows/release.yml)
// Changesets bumps package.json and CHANGELOG.md, then the lock file follows; the sources name their version too (SDK_VERSION, VERSION), and so
// does the docs home page's badge (`<b>CLI</b> alta <major>.<minor>`). tests/packages-publish.test.ts and
// tests/docs-site.test.ts require them to agree. The docs' changelog is read from the packages' (gen-changelog.mjs). This keeps the "Version packages" pull request green.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "..", "..", "..");
export const CONSTANTS = [
  { pkg: "packages/sdk/package.json", file: "packages/sdk/src/index.ts", name: "SDK_VERSION" },
  { pkg: "packages/ui-core/package.json", file: "packages/ui-core/src/index.ts", name: "VERSION" },
];

/** The docs home pages whose badge names the CLI's minor version. */
export const BADGES = ["docs-site/index.md", "docs-site/fr/index.md"];

/** The workflows of the registry's template: they check the charts with the CLI, at this version. An old one knows no chart written today, and passes it unread. */
export const PINS = ["registry/.github/workflows/pr.yml", "registry/.github/workflows/index.yml"];

/** Writes each package's version into its constant and the CLI's into the badges and the registry's workflows; returns the files it changed. */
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
  const cli = JSON.parse(readFileSync(join(root, "tools/cli/package.json"), "utf8")).version, [major, minor] = cli.split(".");
  for (const file of PINS) {
    const path = join(root, file), src = readFileSync(path, "utf8"), re = /(ALTA_CLI_VERSION: )"[^"]*"/;
    if (!re.test(src)) throw new Error(`${file}: no \`ALTA_CLI_VERSION: "…"\``);
    const next = src.replace(re, `$1"${cli}"`);
    if (next !== src) { writeFileSync(path, next); changed.push(file); }
  }
  for (const file of BADGES) {
    const path = join(root, file);
    const src = readFileSync(path, "utf8");
    const re = /(<b>CLI<\/b> alta )\d+\.\d+( ·)/;
    if (!re.test(src)) throw new Error(`${file}: no \`<b>CLI</b> alta <major>.<minor> ·\` badge`);
    const next = src.replace(re, `$1${major}.${minor}$2`);
    if (next !== src) { writeFileSync(path, next); changed.push(file); }
  }
  return changed;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  execFileSync("npx", ["changeset", "version"], { cwd: ROOT, stdio: "inherit" });
  for (const f of syncConstants()) console.log(`version constant updated: ${f}`);
  execFileSync(process.execPath, ["docs-site/scripts/gen-changelog.mjs"], { cwd: ROOT, stdio: "inherit" });
  // the lock file names each workspace's version: a clone's `npm ci` needs it to agree (tests/packages-publish.test.ts)
  execFileSync("npm", ["install", "--package-lock-only", "--ignore-scripts"], { cwd: ROOT, stdio: "inherit" });
}
