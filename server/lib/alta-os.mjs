// Alta OS carried by the Mac app. A blank Mac cannot download Alta OS (its repository is private), so the app carries
// engine/, modules/ and agents/. They are not run from inside the app (read only, moved around by the Finder, replaced
// by an update): on the first start of the app the server copies them to ~/alta_system/alta-os (ALTA_OS_DIR), a
// folder of its own, and every Alta OS command (engine/install-alta-os.sh, alta-step) runs from that copy.
//
// The copy is ours only when it carries our marker (.world-copy.json). A folder there without it (an Alta OS checkout
// made by hand, or by the Terminal installer) is never touched: it is used as it is. A copy made by an older app is
// refreshed file by file (nothing is deleted: the engine may have written next to its files).

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { HOME, ROOT } from "./paths.mjs";

export const PARTS = ["engine", "modules", "agents"];
export const MARKER = ".world-copy.json";

/** Where Alta OS lives on this machine. ALTA_OS_DIR (an absolute path) overrides it. */
export function altaOsDir(env = process.env, home = HOME) {
  const d = env.ALTA_OS_DIR;
  return d && d.startsWith("/") ? d : join(home, "alta_system", "alta-os");
}

/** Does the app carry Alta OS? (a checkout of the game does too: the same three folders). */
export const carried = (root = ROOT) => PARTS.every(p => existsSync(join(root, p)));

const version = root => { try { return JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version ?? "0"; } catch { return "0"; } };
const skip = src => !/(^|\/)(__pycache__|\.pytest_cache|\.DS_Store)$/.test(src) && basename(src) !== ".git";

/**
 * Makes sure Alta OS is at `dir`: copies it from the app when the folder is absent, refreshes our own copy when the app
 * is newer, and leaves anyone else's folder alone. Returns { dir, state: "copied" | "updated" | "ours" | "theirs" | "none" }.
 */
export function ensureAltaOs({ root = ROOT, dir = altaOsDir(), now = () => new Date() } = {}) {
  if (!carried(root)) return { dir, state: "none" };
  const marker = join(dir, MARKER);
  const app = version(root);
  if (existsSync(dir) && !existsSync(marker)) return { dir, state: "theirs" };
  let state = "copied";
  if (existsSync(marker)) {
    try { if (JSON.parse(readFileSync(marker, "utf8")).app === app) return { dir, state: "ours" }; } catch {}
    state = "updated";
  }
  mkdirSync(dir, { recursive: true, mode: 0o755 });
  for (const p of PARTS) cpSync(join(root, p), join(dir, p), { recursive: true, force: true, filter: skip, preserveTimestamps: true });
  writeFileSync(marker, JSON.stringify({ from: "world-of-claw", app, at: now().toISOString() }, null, 2) + "\n", { mode: 0o644 });
  return { dir, state };
}
