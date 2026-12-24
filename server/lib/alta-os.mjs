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
import { accessSync, constants, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { PACKAGED } from "./args.mjs";
import { HOSTED } from "./mode.mjs";
import { HOME, ROOT } from "./paths.mjs";
import { SANDBOX, assertSandbox } from "./sandbox.mjs";
import { parseTopString, systemTomlPath, withTop, writeToml } from "./target.mjs";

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

/** Does this server run from inside the Mac app (`--packaged`, not hosted), which carries Alta OS? */
export const fromApp = (root = ROOT) => PACKAGED && !HOSTED && carried(root);

/**
 * The folder of Alta OS every engine command runs from (alta-step, install-alta-os.sh, alta-fresh-start, the askpass
 * helper): the copy (altaOsDir) when this server runs from the Mac app, never the app itself (signed and read only: a
 * module installs its own packages next to its files); else the checkout this server runs from.
 */
export const engineRoot = ({ root = ROOT, app = fromApp(root), env = process.env, home = HOME } = {}) => (app ? altaOsDir(env, home) : root);

/** The folders an engine command is looked for in, in order: the one engine commands run from, then the base's clone. */
export const engineRoots = () => [...new Set([engineRoot(), altaOsDir()])];

/** Can a module be put in the folder the engine runs from? Only in the app's own copy: a checkout is its author's. */
export const layable = () => fromApp() && existsSync(join(engineRoot(), MARKER));

const real = p => { try { return realpathSync(p); } catch { return p; } };
/** Is this path (a program found on the search path) inside the Mac app's own folder, when this server runs from it? */
export const insideApp = (p, root = ROOT) => fromApp(root) && [...new Set([root, real(root)])].some(r => real(p).startsWith(r.replace(/\/+$/, "") + "/"));

/**
 * The environment every engine program is started with (alta-runtime §2.3): where the machine's runtime keeps its state,
 * from its adapter's `locate` (ALTA_RUNTIME, ALTA_RUNTIME_HOME, ALTA_RUNTIME_PROFILE). The engine never assumes it.
 * From the Mac app, also the copy of Alta OS (ALTA_OS_DIR) and its engine (ALTA_ENGINE), never the app's own folder.
 * Imported when called: the dispatcher loads the adapters, which load executors that call this.
 */
export async function engineEnv() {
  const own = fromApp() ? { ALTA_OS_DIR: engineRoot(), ALTA_ENGINE: join(engineRoot(), "engine") } : {};
  try { return { ...(await import("../runtimes/index.mjs")).runtimeEnv(), ...own }; } catch { return own; }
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
  // The modules laid over the carried ones (server/lib/module-files.mjs) stay as they are: an app update never puts
  // back an older module than the one installed.
  let laid = {};
  try { laid = JSON.parse(readFileSync(marker, "utf8")).laid ?? {}; } catch { /* no marker yet: nothing laid */ }
  let state = "copied";
  if (existsSync(old) && !existsSync(marker)) state = "updated";
  else if (existsSync(marker)) {
    try {
      const m = JSON.parse(readFileSync(marker, "utf8"));
      if (m.engine === engine && m.files === files) return { dir, state: "ours" };
    } catch { /* an unreadable marker: the copy is made again */ }
    state = "updated";
  }
  mkdirSync(dir, { recursive: true, mode: 0o755 });
  const mark = (engine, files) => writeFileSync(marker, JSON.stringify({ from: "alta-app", engine, files, at: now().toISOString(), ...(Object.keys(laid).length ? { laid } : {}) }, null, 2) + "\n", { mode: 0o644 });
  // Marked ours before the first file, with no fingerprint: a copy cut short (the app quit, the disk full) is made again
  // at the next start, never taken for a folder of the owner's.
  if (!existsSync(marker)) mark(null, null);
  // dereference: a link the app carries (agents/automations/*) is copied as its file, never as a link into the app.
  const kept = new Set(Object.keys(laid).map(id => join(root, "modules", id)));
  for (const p of partsOf(root)) cpSync(join(root, p), join(dir, p), { recursive: true, force: true, dereference: true, filter: src => skip(src) && !kept.has(src), preserveTimestamps: true });
  mark(engine, files);
  rmSync(old, { force: true });
  return { dir, state };
}

/**
 * The commands of the engine in the copy `dir`, as engine/lib/alta_owner.py `linked_files` lists them: the executable
 * files of engine/{agents,scripts,tools}/<folder>/, engine/views/ and agents/<id>/. Sorted; of two files with one name,
 * the first is the command.
 */
export function engineCommands(dir) {
  const list = d => { try { return readdirSync(join(dir, d)).filter(n => !n.startsWith(".")).map(n => join(d, n)); } catch { return []; } };
  const runs = p => { try { if (!statSync(join(dir, p)).isFile()) return false; accessSync(join(dir, p), constants.X_OK); return true; } catch { return false; } };
  const files = [...["engine/agents", "engine/scripts", "engine/tools", "agents"].flatMap(d => list(d).flatMap(list)), ...list("engine/views")];
  const out = new Map();
  for (const f of files.filter(runs).sort()) if (!out.has(basename(f))) out.set(basename(f), f);
  return [...out.values()];
}

/**
 * The commands a newer engine brings, linked into ~/.local/bin as its install does (engine/scripts/install/
 * alta-engine-link): an update of the app refreshes the copy and runs no install step, and the automations call these
 * commands by name. Only on a machine whose engine is installed (`alta-step` is linked to the copy); a missing link, or
 * one to nothing, is made; an entry that leads elsewhere is never replaced. Returns the names linked.
 */
export function linkCommands({ dir = altaOsDir(), home = HOME } = {}) {
  if (SANDBOX) { try { assertSandbox({ home }); } catch { return []; } }
  else if (process.env.VITEST) return [];   // a test without the sandbox never writes a home
  const bin = join(home, ".local", "bin"), step = join(dir, "engine", "scripts", "install", "alta-step");
  if (!existsSync(step) || real(join(bin, "alta-step")) !== real(step)) return [];
  const linked = [];
  for (const rel of engineCommands(dir)) {
    const link = join(bin, basename(rel));
    if (existsSync(link)) continue;
    try { rmSync(link, { force: true }); symlinkSync(join(dir, rel), link); linked.push(basename(rel)); } catch { /* best effort: only what changed is reported */ }
  }
  return linked;
}

const withHome = (p, home) => (p === "~" ? home : p.startsWith("~/") ? join(home, p.slice(2)) : p);

/**
 * What still names the app's own folder (`root`) where the copy (`dir`) belongs, as an earlier app or an install run
 * from inside the app left it: every link of ~/.local/bin into the app is pointed at the same file of the copy, and
 * the `engine` line of system.toml at the copy's engine. A link to a file the copy lacks is left as it is. Nothing
 * else is touched. With the test sandbox on, only in a temporary home. Returns the changes, in words (for the log).
 */
export function repointToCopy({ root = ROOT, dir = altaOsDir(), home = HOME } = {}) {
  if (SANDBOX) { try { assertSandbox({ home }); } catch { return []; } }
  else if (process.env.VITEST) return [];   // a test without the sandbox never writes a home
  const prefixes = [...new Set([root, real(root)])].map(r => r.replace(/\/+$/, "") + "/");
  const inApp = p => { const r = prefixes.find(x => p.startsWith(x)); return r ? p.slice(r.length) : null; };
  const short = p => p.replace(home, "~");
  const changed = [];
  const bin = join(home, ".local", "bin");
  let names = [];
  try { names = readdirSync(bin); } catch { /* no ~/.local/bin: no link to repoint */ }
  for (const name of names) {
    const link = join(bin, name);
    let to;
    try { if (!lstatSync(link).isSymbolicLink()) continue; to = resolve(bin, readlinkSync(link)); } catch { continue; }
    const rel = inApp(to);
    if (rel === null || !existsSync(join(dir, rel))) continue;
    try { unlinkSync(link); symlinkSync(join(dir, rel), link); changed.push(`${short(link)} -> ${short(join(dir, rel))}`); } catch { /* best effort: only what changed is reported */ }
  }
  const toml = systemTomlPath(home);
  let text = null;
  try { text = readFileSync(toml, "utf8"); } catch { /* no system.toml: nothing to repoint there */ }
  const engine = text === null ? undefined : parseTopString(text, "engine");
  if (typeof engine === "string" && inApp(withHome(engine, home)) !== null) {
    const want = join(dir, "engine");
    const value = want.startsWith(home + "/") ? "~" + want.slice(home.length) : want;
    if (!/["\\\n]/.test(value) && !writeToml(toml, withTop(text, "engine", value))) changed.push(`engine = "${value}" in ${short(toml)}`);
  }
  return changed;
}
