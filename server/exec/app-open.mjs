// Executor app.open { app }: brings one app of the closed table below to the front on the player's Mac. It changes
// nothing: no capability, no plan card (`card: "none"`), one click. The argv is `open -b <bundle id>` (execFile, no
// shell), the bundle id taken from the table only, so no other app of the same name can answer. The proof is the
// step's own check.
//
// Read on this Mac (macOS 27.2.1, December 2026), in each app's Info.plist:
//   openclaw  /Applications/OpenClaw.app  ai.openclaw.mac
//   alta      /Applications/Alta.app      ai.altasystem.onboarding
// OpenClaw's app has no link to its Talk mode (`openclaw talk` does not exist; its `openclaw://` scheme only shows
// `agent?message=`), so the app opens on its own window.
//
// Whether the app is installed is read from its folder: /Applications and ~/Applications, or the folders of
// WORLD_APP_DIRS (a list separated by ":", for the tests).

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { childEnv } from "../lib/bins.mjs";
import { HOME } from "../lib/paths.mjs";
import { programPath } from "./terminal.mjs";

/** app → its bundle. The keys are the `app` values of the executor table. */
export const APPS = {
  openclaw: { name: "OpenClaw", bundle: "OpenClaw.app", id: "ai.openclaw.mac" },
  alta: { name: "Alta", bundle: "Alta.app", id: "ai.altasystem.onboarding" },
};
/** Every bundle id of the table has this shape (tested). */
export const ID_OK = /^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$/;

const appDirs = () => (process.env.WORLD_APP_DIRS !== undefined
  ? process.env.WORLD_APP_DIRS.split(":").filter(Boolean)
  : ["/Applications", join(HOME, "Applications")]);
export const installed = app => appDirs().some(d => existsSync(join(d, APPS[app].bundle)));

const notThere = a => ({
  en: `${a.name} is not installed on this Mac (no ${a.bundle} in Applications).`,
  fr: `${a.name} n'est pas installé sur ce Mac (pas de ${a.bundle} dans Applications).`,
});

export default {
  id: "app.open",
  validate(a) {
    const keys = Object.keys(a ?? {});
    if (keys.length !== 1 || keys[0] !== "app") return ["app is the only argument"];
    return Object.hasOwn(APPS, a.app) ? [] : [`app must be one of ${Object.keys(APPS).join(", ")}`];
  },
  probe(a) { return { installed: installed(a.app) }; },
  plan(a, probe) {
    const x = APPS[a.app];
    return {
      summary: `Open ${x.name}`,
      title: { en: `Open ${x.name}`, fr: `Ouvrir ${x.name}` },
      body: { en: `${x.name} opens on this Mac.`, fr: `${x.name} s'ouvre sur ce Mac.` },
      command: `open -b ${x.id}`,
      writes: [],
      ...(probe && !probe.installed ? { blocked: notThere(x) } : {}),
    };
  },
  async run(a, { log }) {
    const x = APPS[a.app];
    if (!ID_OK.test(x.id)) return { ok: false, error: "not an app of the table" };
    if (!installed(a.app)) return { ok: false, opened: false, error: notThere(x).en };
    const open = programPath("open");
    if (!open) return { ok: false, opened: false, error: "the open command was not found" };
    const ok = await new Promise(resolve => execFile(open, ["-b", x.id], { timeout: 15000, env: childEnv() }, e => resolve(!e)));
    log(ok ? "app opened" : "app did not open", { app: a.app });
    return ok
      ? { ok: true, opened: true, app: a.app, said: { en: `Opened ${x.name}`, fr: `Ouvert : ${x.name}` } }
      : { ok: false, opened: false, error: `${x.name} did not open` };
  },
};
