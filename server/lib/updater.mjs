// The updater of this server (lib/update.mjs): on in the built Mac app, off elsewhere. server.mjs starts its checks
// and lends it the Mac app's IPC (to quit for the swap); routes/update.mjs serves it to the page.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DEMO, PACKAGED } from "./args.mjs";
import { HOSTED } from "./mode.mjs";
import { HOME, ROOT } from "./paths.mjs";
import { SANDBOX } from "./sandbox.mjs";
import { CHECK_EVERY_MS, FEED, createUpdater } from "./update.mjs";

const VERSION = (() => { try { return JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version; } catch { return "0.0.0"; } })();
const OVERRIDE = process.env.ALTA_UPDATE_FEED;
const ON = process.env.ALTA_UPDATES !== "off" && (OVERRIDE ? /^https?:\/\//.test(OVERRIDE) : PACKAGED && !HOSTED && !DEMO && !SANDBOX);

let shell = null;
export const updater = createUpdater({
  version: VERSION, feed: OVERRIDE || FEED, enabled: ON, root: ROOT,
  cacheDir: join(HOME, "Library", "Caches", "Alta OS", "updates"),
  quit: () => shell?.({ type: "update-quit" }), canQuit: () => !!shell,
});
/** Starts the checks: one shortly after the start, then every six hours. `send`: the Mac app's IPC, when there is one. */
export function startUpdates(send) {
  shell = send || null;
  if (!ON) return;
  try { updater.tidy(); } catch { /* tidying old downloads is best effort */ }
  setTimeout(() => void updater.check({ own: true }), 15_000).unref();
  setInterval(() => void updater.check({ own: true }), CHECK_EVERY_MS).unref();
}
