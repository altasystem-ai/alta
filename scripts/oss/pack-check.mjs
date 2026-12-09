#!/usr/bin/env node
// Checks that the four @altasystem packages pack into correct tarballs, without sending anything anywhere.
//   1. per package, its prepack (the build) then `npm pack --dry-run --json` (writes no tarball): the file list has no
//      sources, no tests, no file over 1 MB, a README.md and a LICENSE, and every target of main, types, bin and
//      exports is in it.
//   2. `npm pack` into a temp folder; every file of every tarball is read: no path outside `package/`, no home
//      folder path (/Users/<name>, /home/<name>), no value the SDK's `looksSecret` flags, no source map.
//   3. The four tarballs are installed into a temp project with `npm install --offline --ignore-scripts` (its own
//      npm cache, nothing fetched), then: an import of each entry point, `npx alta version`,
//      `npx alta chart new my-chart`, `npx alta lint my-chart`.
// Never publishes. Usage: node scripts/oss/pack-check.mjs [--keep]   (exit 1 on a problem)
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const PACKAGES = ["packages/sdk", "packages/ui-core", "packages/ui", "tools/cli"];
const MAX_BYTES = 1024 * 1024;
const HOME_PATH = /\/(?:Users|home)\/(?!<)[A-Za-z0-9._-]+\//;
const PRIVATE_KEY = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;
const NOT_SHIPPED = [/^src\//, /(^|\/)tests?\//, /\.test\.[cm]?[jt]s$/, /(^|\/)harness\//, /\.map$/, /(^|\/)\.env/, /(^|\/)node_modules\//];

const problems = [];
const say = (pkg, text) => problems.push(`${pkg}: ${text}`);
const npm = (args, cwd, env = {}) => {
  const r = spawnSync(process.platform === "win32" ? "npm.cmd" : "npm", args, { cwd, encoding: "utf8", env: { ...process.env, npm_config_audit: "false", npm_config_fund: "false", npm_config_update_notifier: "false", ...env }, maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`npm ${args.join(" ")} (in ${relative(ROOT, cwd) || "."}) failed:\n${r.stdout}\n${r.stderr}`);
  return r.stdout;
};

/** Every path a manifest points at: main, types, bin, and the targets of exports (a `*` target is a folder prefix). */
export function targetsOf(pkg) {
  const out = [];
  const add = v => { if (typeof v === "string") out.push(v.replace(/^\.\//, "")); else if (v && typeof v === "object") for (const x of Object.values(v)) add(x); };
  add(pkg.main); add(pkg.types); add(pkg.bin); add(pkg.exports);
  return [...new Set(out)];
}
const listed = (files, target) => target.includes("*") ? files.some(f => f.startsWith(target.slice(0, target.indexOf("*")))) : files.includes(target);

/** The tokens of a text that `looksSecret` would refuse as a value: long enough to be one, no space inside. */
export function secretShaped(text, looksSecret) {
  const hits = [];
  for (const tok of text.split(/[\s"'`,;(){}[\]<>=|\\]+/)) if (tok.length >= 20 && looksSecret(tok)) hits.push(tok.slice(0, 40));
  if (PRIVATE_KEY.test(text)) hits.push("a private key block");
  return hits;
}

function walk(dir, base = dir) {
  return readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p, base) : [relative(base, p).split(sep).join("/")]; });
}

export async function packCheck({ keep = false, log = console.log } = {}) {
  const tmp = mkdtempSync(join(tmpdir(), "alta-pack-check-"));
  const tarballs = [];
  try {
    // 1. the file lists
    for (const dir of PACKAGES) {
      const abs = join(ROOT, dir), pkg = JSON.parse(readFileSync(join(abs, "package.json"), "utf8"));
      npm(["run", "prepack"], abs); // the package's own build, as `npm pack` would run it
      const [info] = JSON.parse(npm(["pack", "--dry-run", "--json", "--ignore-scripts"], abs));
      const files = info.files.map(f => f.path);
      for (const f of info.files) {
        if (NOT_SHIPPED.some(re => re.test(f.path))) say(pkg.name, `${f.path} should not be in the tarball`);
        if (f.size > MAX_BYTES) say(pkg.name, `${f.path} is ${f.size} bytes (over 1 MB)`);
      }
      for (const need of ["package.json", "README.md", "LICENSE"]) if (!files.includes(need)) say(pkg.name, `${need} is missing`);
      for (const t of targetsOf(pkg)) if (!listed(files, t)) say(pkg.name, `${t} (main, types, bin or exports) is not in the tarball`);
      if (pkg.private !== true) say(pkg.name, `"private": true must stay until the repository is public`);
      log(`${pkg.name}@${pkg.version}: ${files.length} files, ${info.size} bytes packed`);
    }
    if (problems.length) return problems;

    // 2. the tarballs and what is inside them
    const { looksSecret } = await import(pathToFileURL(join(ROOT, "packages", "sdk", "dist", "index.js")).href);
    const packs = join(tmp, "packs");
    mkdirSync(packs);
    for (const dir of PACKAGES) {
      const [info] = JSON.parse(npm(["pack", "--json", "--ignore-scripts", "--pack-destination", packs], join(ROOT, dir)));
      const file = join(packs, info.filename);
      tarballs.push(file);
      const out = join(tmp, "open", info.name);
      mkdirSync(out, { recursive: true });
      const names = spawnSync("tar", ["-tzf", file], { encoding: "utf8" }).stdout.split("\n").filter(Boolean);
      for (const n of names) if (!n.startsWith("package/") || n.split("/").includes("..")) say(info.name, `${n} is outside the package`);
      const x = spawnSync("tar", ["-xzf", file, "-C", out], { encoding: "utf8" });
      if (x.status !== 0) { say(info.name, `the tarball does not open: ${x.stderr}`); continue; }
      for (const f of walk(join(out, "package"))) {
        const text = readFileSync(join(out, "package", f), "utf8");
        const home = text.match(HOME_PATH);
        if (home) say(info.name, `${f} holds a home folder path (${home[0]})`);
        for (const s of secretShaped(text, looksSecret)) say(info.name, `${f} holds a secret-shaped value (${s}…)`);
      }
    }
    if (problems.length) return problems;

    // 3. install the four tarballs into an empty project, offline, and use them
    const app = join(tmp, "app");
    mkdirSync(app);
    writeFileSync(join(app, "package.json"), JSON.stringify({ name: "pack-check-app", private: true, type: "module" }, null, 2));
    npm(["install", "--offline", "--ignore-scripts", "--no-package-lock", ...tarballs], app, { npm_config_cache: join(tmp, "cache") });
    writeFileSync(join(app, "entries.mjs"), [
      `globalThis.HTMLElement ??= class {};`,
      `const defined = new Map(); globalThis.customElements ??= { define: (n, c) => defined.set(n, c), get: n => defined.get(n) };`,
      `const sdk = await import("@altasystem/sdk");`,
      `if (typeof sdk.validate !== "function") throw new Error("@altasystem/sdk: no validate");`,
      `const world = await import("@altasystem/sdk/world");`,
      `if (typeof world.scaffold !== "function") throw new Error("@altasystem/sdk/world: no scaffold");`,
      `if (typeof sdk.scaffold === "function") throw new Error("@altasystem/sdk: the World scaffold leaked into the protocol entry");`,
      `const node = await import("@altasystem/sdk/node");`,
      `if (typeof node.readTree !== "function") throw new Error("@altasystem/sdk/node: no readTree");`,
      `const schema = await import("@altasystem/sdk/schemas/alta.chart.schema.json", { with: { type: "json" } });`,
      `if (!schema.default.$schema) throw new Error("@altasystem/sdk/schemas: not a JSON Schema");`,
      `const core = await import("@altasystem/ui-core");`,
      `if (core.CHART_SCHEMA !== "alta.chart/0.1") throw new Error("@altasystem/ui-core: CHART_SCHEMA");`,
      `const testing = await import("@altasystem/ui-core/testing");`,
      `if (typeof testing.createFakeClient !== "function") throw new Error("@altasystem/ui-core/testing");`,
      `const ui = await import("@altasystem/ui");`,
      `if (typeof ui.configure !== "function") throw new Error("@altasystem/ui: no configure");`,
      `await import("@altasystem/ui/register");`,
      `if (!customElements.get("alta-plan-card")) throw new Error("@altasystem/ui/register: alta-plan-card not defined");`,
      `for (const s of ["@altasystem/ui/styles.css", "@altasystem/ui/themes/alta.css", "@altasystem/ui/tailwind.css", "@altasystem/ui/tailwind-preset.cjs", "@altasystem/cli/package.json"]) import.meta.resolve(s);`,
      `console.log("entries ok");`,
    ].join("\n"));
    const run = (cmd, args) => {
      const r = spawnSync(cmd, args, { cwd: app, encoding: "utf8", env: { ...process.env, HOME: app, ALTA_ROOT: "", npm_config_cache: join(tmp, "cache"), npm_config_offline: "true", npm_config_update_notifier: "false" } });
      log(`$ ${[cmd === process.execPath ? "node" : cmd, ...args].join(" ")}\n${(r.stdout + r.stderr).trim()}`);
      if (r.status !== 0) say("install", `${args.join(" ")} exited ${r.status}`);
      return r;
    };
    run(process.execPath, ["entries.mjs"]);
    const v = run("npx", ["--offline", "alta", "version"]);
    const want = JSON.parse(readFileSync(join(ROOT, "tools", "cli", "package.json"), "utf8")).version;
    if (v.stdout.trim() !== want) say("@altasystem/cli", `alta version says ${v.stdout.trim()}, the package is ${want}`);
    run("npx", ["--offline", "alta", "chart", "new", "my-chart"]);
    run("npx", ["--offline", "alta", "lint", "my-chart"]);
    if (existsSync(join(app, "node_modules", "@altasystem", "cli", "src"))) say("@altasystem/cli", "its sources were installed");
    return problems;
  } finally {
    if (keep) log(`kept ${tmp}`); else rmSync(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const found = await packCheck({ keep: process.argv.includes("--keep") });
  if (found.length) { console.error(`\npack-check: ${found.length} problem(s)\n${found.map(p => `  - ${p}`).join("\n")}`); process.exit(1); }
  console.log("\npack-check: the four packages pack, install offline and run");
}
