// Alta OS carried by the Mac app. A blank Mac cannot download Alta OS (its repository is private), so the app carries
// engine/, modules/ and agents/ (and what the flows' worker runs: runners/, server/, core/, runtimes/). They are not run from inside the app (read only, moved around by the Finder, replaced
// by an update): on the first start of the app the server copies them to ~/alta_system/alta-os (ALTA_OS_DIR), a
// folder of its own, and every Alta OS command (engine/install-alta-os.sh, alta-step) runs from that copy.
//
// The copy is ours only when it carries our marker (.alta-copy.json). A folder there without it (an Alta OS checkout
// made by hand, or by the Terminal installer) is never touched: it is used as it is. The marker names the version of
// the ENGINE it holds (engine/chart.json `version`), never the app's, and a fingerprint of the carried files: two apps
// (World, Company) of different versions that carry the same files share one copy and never re-copy it in turn, and a
// rebuilt app with the same engine version still brings its fixes. A copy of another engine or other files is
// refreshed file by file (nothing is deleted: the engine may have written next to its files).

import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { HOME, ROOT } from "./paths.mjs";

export const PARTS = ["engine", "modules", "agents"];
// What the worker of the flows needs to run outside the app (modules/flows-inngest starts runners/inngest/worker.mjs,
// which loads server/flows and the core's rules): copied too when the app carries them, without their node_modules
// (the module installs the worker's packages in the copy).
export const WORKER_PARTS = ["runners", "server", "core", "runtimes"];
const partsOf = root => [...PARTS, ...WORKER_PARTS.filter(p => existsSync(join(root, p)))];
export const MARKER = ".alta-copy.json";
// The name the marker had before: a copy that carries it is ours too (made by an earlier app). It is refreshed like any
// copy of another engine and gets today's marker; without this, such a machine would keep its old engine for ever.
export const OLD_MARKER = ".world-copy.json";

/** Where Alta OS lives on this machine. ALTA_OS_DIR (an absolute path) overrides it. */
export function altaOsDir(env = process.env, home = HOME) {
  const d = env.ALTA_OS_DIR;
  return d && d.startsWith("/") ? d : join(home, "alta_system", "alta-os");
}

/**
 * The environment every engine program is started with (alta-runtime §2.3): where the machine's runtime keeps its state,
 * from its adapter's `locate` (ALTA_RUNTIME, ALTA_RUNTIME_HOME, ALTA_RUNTIME_PROFILE). The engine never assumes it.
 * Imported when called: the dispatcher loads the adapters, which load executors that call this.
 */
export async function engineEnv() {
  try { return (await import("../runtimes/index.mjs")).runtimeEnv(); } catch { return {}; }
}

/** Does the app carry Alta OS? (a checkout of the game does too: the same three folders). */
export const carried = (root = ROOT) => PARTS.every(p => existsSync(join(root, p)));

/** The version of the engine a folder carries: engine/chart.json `version` (the chart alta-os), "0" when unreadable. */
export const engineVersion = root => { try { return String(JSON.parse(readFileSync(join(root, "engine", "chart.json"), "utf8")).version ?? "0"); } catch { return "0"; } };
const skip = src => !/(^|\/)(__pycache__|\.pytest_cache|\.DS_Store|node_modules)$/.test(src) && basename(src) !== ".git";

/** A fingerprint of the carried files (paths and contents, in a fixed order). */
export function fingerprint(root = ROOT) {
  const h = createHash("sha256");
  const walk = rel => {
    for (const e of readdirSync(join(root, rel), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
      const r = join(rel, e.name);
      if (!skip(join(root, r))) continue;
      if (e.isDirectory()) walk(r);
      else if (e.isFile()) { h.update(r + "\0"); h.update(readFileSync(join(root, r))); h.update("\0"); }
    }
  };
  for (const p of partsOf(root)) walk(p);
  return h.digest("hex").slice(0, 16);
}

/**
 * Makes sure Alta OS is at `dir`: copies it from the app when the folder is absent, refreshes our own copy when it holds
 * another engine version or other files, and leaves anyone else's folder alone. Returns { dir, state: "copied" | "updated" | "ours" | "theirs" | "none" }.
 */
export function ensureAltaOs({ root = ROOT, dir = altaOsDir(), now = () => new Date() } = {}) {
  if (!carried(root)) return { dir, state: "none" };
  const marker = join(dir, MARKER);
  const engine = engineVersion(root);
  const files = fingerprint(root);
  const old = join(dir, OLD_MARKER);
  if (existsSync(dir) && !existsSync(marker) && !existsSync(old)) return { dir, state: "theirs" };
  let state = "copied";
  if (existsSync(old) && !existsSync(marker)) state = "updated";
  else if (existsSync(marker)) {
    try {
      const m = JSON.parse(readFileSync(marker, "utf8"));
      if (m.engine === engine && m.files === files) return { dir, state: "ours" };
    } catch {}
    state = "updated";
  }
  mkdirSync(dir, { recursive: true, mode: 0o755 });
  // dereference: a link the app carries (agents/automations/*) is copied as its file, never as a link into the app.
  for (const p of partsOf(root)) cpSync(join(root, p), join(dir, p), { recursive: true, force: true, dereference: true, filter: skip, preserveTimestamps: true });
  writeFileSync(marker, JSON.stringify({ from: "alta-app", engine, files, at: now().toISOString() }, null, 2) + "\n", { mode: 0o644 });
  rmSync(old, { force: true });
  return { dir, state };
}
