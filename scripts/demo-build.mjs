#!/usr/bin/env node
// The static demo (lot DM, PLAN-V4 §6.3): the game in demo, with no server, as a folder to put on any static host
// (axis 4 "online demo without sign-up", the secondary button of axis 6).
//
//   node scripts/demo-build.mjs [--out DIR]      (default dist/static-demo)
//
// 1. vite builds the client in mode "static-demo": client/features/static-demo answers the client's /api/* calls in
//    the page, from the demo's own files; the save stays in the browser; every write is refused.
// 2. The answers of /api/world, /api/game and /api/system are written once, here, from the demo state (content/), as the demo
//    server would give them, with every capability off. Nothing is read from this machine: the checks that read the
//    map (module, automation) run on the demo map; the others (a program, a file, a local service) say so and fail.
//    No program is run, no request is made.
// 3. A Content-Security-Policy in index.html keeps every request on the demo's own origin.
//
// The output is the same for the same sources (no date, no machine value).

import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_OUT = join(ROOT, "dist", "static-demo");
export const MODE = "static-demo";
/** Check types the static demo resolves from the demo map alone. */
export const MAP_CHECKS = new Set(["module", "automation"]);
// Checks the demo answers with a fixed result, without reading anything: its machine never had a previous install.
export const FIXED_CHECKS = { fresh: { status: "pass", detail: "the online demo's machine has no previous install" } };
/** The host the demo shows: fixed, so the output does not depend on the machine that builds it. */
export const HOST = Object.freeze({ os: "macos", arch: "arm64", mode: "local", has: ["gui", "audio", "keychain", "terminal", "local-device", "sudo"] });
export const CAPS = Object.freeze({ ask: false, setup: false, install: false, forge: false, pay: false, repair: false });
export const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self'; font-src 'self'; connect-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'";

const readJson = p => JSON.parse(readFileSync(p, "utf8"));
const sortKeys = o => Object.keys(o).sort().reduce((x, k) => ({ ...x, [k]: o[k] }), {});

/** The answer of /api/world in the static demo. */
export function worldData(root = ROOT) {
  return { map: readJson(join(root, "content/demo/system-map.demo.json")), demo: true, source: "content/demo/system-map.demo.json", staticDemo: true };
}

/** The answer of /api/game in the static demo: the snapshot of the quests, their fragments, the checks on the demo map. */
export async function gameData(root = ROOT) {
  // The server's own pure parts (no program is run by them): fragments of content/quests, the map checks, proven quests.
  const { fragments, mergeFragments } = await import(pathToFileURL(join(root, "server/game.mjs")).href);
  const { runCheck, provenQuests } = await import(pathToFileURL(join(root, "server/checks/index.mjs")).href);
  // The checks the page answers itself (the protocol's `answer`, and the types World registers for its client).
  const { core } = await import(pathToFileURL(join(root, "server/lib/core.mjs")).href);
  const { answeredBy } = await core("steps/checks.ts");
  await core("world/checks.ts");
  let game = readJson(join(root, "content/branches.json"));
  const frags = await fragments(join(root, "content/quests"));
  if (frags.list.length) game = mergeFragments(game, frags.list);
  const bridges = readJson(join(root, "content/check-bridges.json"));
  const world = worldData(root);
  const checks = {};
  for (const b of game.branches ?? []) for (const q of b.quests ?? []) for (const st of q.steps ?? []) {
    const c = st.check;
    if (!c || answeredBy(c.type) === "renderer") continue;
    const key = JSON.stringify(sortKeys(c));
    if (key in checks) continue;
    const real = c.type === "script" ? bridges.script?.[c.name] : c;
    // A script with no bridge answers "unverifiable" without reading anything; a map check reads the demo map only.
    if (!real || MAP_CHECKS.has(real.type)) checks[key] = await runCheck(c, { map: world.map, bridges, home: null, openclaw: null, skills: async () => null });
    // The demo's machine is a fresh one: a fixed answer, nothing read.
    else if (FIXED_CHECKS[real.type]) checks[key] = FIXED_CHECKS[real.type];
    else checks[key] = { status: "fail", detail: `the online demo reads no machine (${real.type})` };
  }
  return {
    game, gameSource: "content/branches.json (static demo)", checks, proven: provenQuests(bridges, world.map, true),
    identity: { name: null }, allowAsk: false, controlUi: null, controlUiEmbed: false,
    os: HOST.os, caps: { ...CAPS }, host: { ...HOST, has: [...HOST.has] }, mode: "local",
    sources: {}, installed: {}, staticDemo: true,
    ...(frags.problems.length ? { fragmentProblems: frags.problems } : {}),
  };
}

/** index.html with the demo's Content-Security-Policy (and a title) in its head. */
export function withPolicy(html) {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${CSP}">`;
  if (html.includes('http-equiv="Content-Security-Policy"')) return html;
  return html.replace(/<head>/i, `<head>\n  ${meta}`);
}

/** Builds the static demo into `out`. Returns the files it wrote besides the client. */
export async function buildDemo({ out = DEFAULT_OUT, root = ROOT, quiet = false } = {}) {
  out = resolve(out);
  const { build } = await import("vite");
  // vite reads tsconfig and caches next to the sources; its own config (vite.config.ts) gives root "client" and base "./".
  await build({ root: join(root, "client"), configFile: join(root, "vite.config.ts"), mode: MODE, logLevel: quiet ? "warn" : "info",
    build: { outDir: out, emptyOutDir: true } });
  const data = join(out, "demo-data");
  mkdirSync(data, { recursive: true });
  writeFileSync(join(data, "world.json"), JSON.stringify(worldData(root)) + "\n");
  writeFileSync(join(data, "game.json"), JSON.stringify(await gameData(root)) + "\n");
  // /api/system: the demo document the server serves in demo (its `at` stays the file's: the output has no date).
  writeFileSync(join(data, "system.json"), readFileSync(join(root, "content/demo/system.demo.json"), "utf8"));
  const index = join(out, "index.html");
  writeFileSync(index, withPolicy(readFileSync(index, "utf8")));
  writeFileSync(join(out, "README.txt"), [
    "Alta OS: online demo (static build, lot DM).",
    "Put this folder on any static host. It makes no request outside its own files and writes nothing:",
    "the save stays in the visitor's browser (localStorage). Rebuild: node scripts/demo-build.mjs --out DIR",
    "",
  ].join("\n"));
  return { out, files: ["demo-data/world.json", "demo-data/game.json", "demo-data/system.json", "README.txt"] };
}

/** A throwaway build, for tests and captures. */
export async function buildTemp(opts = {}) {
  const dir = mkdtempSync(join(tmpdir(), "alta-static-demo-"));
  const r = await buildDemo({ ...opts, out: dir });
  return { ...r, dispose: () => rmSync(dir, { recursive: true, force: true }) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const i = process.argv.indexOf("--out");
  const out = i > 0 && process.argv[i + 1] ? process.argv[i + 1] : DEFAULT_OUT;
  const r = await buildDemo({ out });
  console.log(`static demo: ${r.out}`);
}
