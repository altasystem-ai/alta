// Where things are: the repository, the home folder (WORLD_HOME in tests), the system map, the save, the quests.

import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { PACKAGED, opt } from "./args.mjs";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const HOME = process.env.WORLD_HOME ?? homedir();
export const MAP = opt("--map", process.env.WORLD_MAP ?? join(HOME, ".local/share/galaxy/system-map.json"));
export const DIST = join(ROOT, "dist");
// WORLD_SAVE_DIR keeps the save elsewhere: to replay the guide on the real machine without touching the real save.
export const SAVE_DIR = process.env.WORLD_SAVE_DIR ?? join(HOME, ".local/share/world-of-claw");
export const SAVE = join(SAVE_DIR, "save.json");
export const DEMO_MAP = join(ROOT, "content/demo/system-map.demo.json");
// The game's quests are its own (content/branches.json). Another game file is read only when asked for with
// --branches or WORLD_BRANCHES: the old quest prototype in the runtime's workspace (prototypes/quests) is no longer read by
// default (it is an older alta.game/0.1 file and hid every fix of the guide on a real machine).
// The Mac app (--packaged) reads only the quests it carries.
export const BRANCHES_LIVE = PACKAGED ? null : opt("--branches", process.env.WORLD_BRANCHES ?? null);
export const BRANCHES_SNAPSHOT = join(ROOT, "content/branches.json");
export const BRIDGES = join(ROOT, "content/check-bridges.json");
export const QUESTS_DIR = join(ROOT, "content/quests");
