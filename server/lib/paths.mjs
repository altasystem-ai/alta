// Where things are: the repository, the home folder (ALTA_USER_HOME in tests), the system map, the save, the quests.

import { existsSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO, PACKAGED, flag, opt } from "./args.mjs";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const HOME = process.env.ALTA_USER_HOME ?? homedir();
export const MAP = opt("--map", process.env.ALTA_MAP ?? join(HOME, ".local/share/galaxy/system-map.json"));
// The game's build (Alta World's page, served under /apps/alta.world/: apps/world/view links to it).
export const DIST = join(ROOT, "dist");
// Alta OS's own page (desktop/, `npm run build`): what the server serves at `/`.
export const DESKTOP_UI = join(ROOT, "desktop", "ui-dist");
// --ui <dir>: the static files of another interface, served instead of Alta OS's page. Everything else (the
// token, the Host and Origin checks, the routes, the IPC message) stays the same. An absolute folder that holds an
// index.html; the server refuses to start otherwise.
export const UI_DIR = flag("--ui") ? opt("--ui", "") : null;
/** Why a folder cannot be served with --ui (null: it can). Pure but for reading the disk. */
export function uiDirProblem(dir) {
  if (typeof dir !== "string" || !dir) return "--ui needs a folder";
  if (!isAbsolute(dir)) return `--ui ${dir}: give an absolute path`;
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return `--ui ${dir}: no such folder`;
  if (!existsSync(join(dir, "index.html"))) return `--ui ${dir}: no index.html in it`;
  return null;
}
/** The folder whose files are served at `/`: the --ui folder, else Alta OS's page. */
export const STATIC = UI_DIR ? resolve(UI_DIR) : DESKTOP_UI;
// --runtime-profile <name> (or ALTA_RUNTIME_PROFILE): the named second install of the runtime this server works with, on
// a runtime whose manifest has a `profile` block (alta-runtime §2.3: its `profile.home`, such as ~/.<runtime>-<name>). Absent: the
// runtime's default home. Lent to every verb as `ctx.profile`; the server refuses to start with a malformed name.
export const RUNTIME_PROFILE = (opt("--runtime-profile", process.env.ALTA_RUNTIME_PROFILE ?? "") || "").trim() || null;
/** Why a runtime profile name cannot be used (null: it can, or none was given). */
export const runtimeProfileProblem = (p = RUNTIME_PROFILE) =>
  p === null || /^[a-z][a-z0-9-]{0,31}$/.test(p) ? null : `--runtime-profile ${p}: 1 to 32 lower-case letters, digits and dashes, starting with a letter`;
// ALTA_SAVE_DIR keeps the save elsewhere: to replay the guide on the real machine without touching the real save.
// A demo keeps its own game (save, missions, worlds, journal of runs) in a folder beside: the owner's is never read there.
export const SAVE_DIR = process.env.ALTA_SAVE_DIR ?? join(HOME, ".local/share/alta", DEMO ? "world-demo" : "world");
export const SAVE = join(SAVE_DIR, "save.json");
export const DEMO_MAP = join(ROOT, "content/demo/system-map.demo.json");
// The game's quests are its own (content/branches.json). Another game file is read only when asked for with
// --branches or ALTA_BRANCHES: the old quest prototype in the runtime's workspace (prototypes/quests) is no longer read by
// default (it is an older alta.game/0.1 file and hid every fix of the guide on a real machine).
// The Mac app (--packaged) reads only the quests it carries.
export const BRANCHES_LIVE = PACKAGED ? null : opt("--branches", process.env.ALTA_BRANCHES ?? null);
export const BRANCHES_SNAPSHOT = join(ROOT, "content/branches.json");
export const BRIDGES = join(ROOT, "content/check-bridges.json");
export const QUESTS_DIR = join(ROOT, "content/quests");
