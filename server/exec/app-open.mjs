// Executor app.open { app }: brings one app of the closed table below to the front on the player's Mac. It changes
// nothing: no capability, no plan card (`card: "none"`), one click. The argv is `open -b <bundle id>` (execFile, no
// shell), the bundle id taken from the table only, so no other app of the same name can answer. The proof is the
// step's own check.
//
// Read on this Mac (macOS 27.2.1, December 2026), in each app's Info.plist:
//   runtime   the app of the machine's runtime, as its adapter names it (server/runtimes/, helpers().app)
//   alta      /Applications/Alta.app      ai.altasystem.onboarding
//   chat      no app: the runtime's own page to talk to the agent, in the browser. Its adapter gives the constant argv
//             that opens it (helpers().chat); what that program prints is never read, since it may hold a token.
// The runtime's app opens on its own window.
//
// Whether the app is installed is read from its folder: /Applications and ~/Applications, or the folders of
// ALTA_APP_DIRS (a list separated by ":", for the tests).

import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { childEnv } from "../lib/bins.mjs";
import { HOME } from "../lib/paths.mjs";
import { programPath } from "./terminal.mjs";
import { helpers } from "../runtimes/index.mjs";

/** app → its bundle. The keys are the `app` values of the executor table. */
export const APPS = {
  runtime: helpers().app ?? { name: "the runtime", bundle: "-.app", id: "invalid" },
  // Read when asked: the runtime may have been installed since the server started.
  get chat() { const c = helpers().chat; return { name: c?.name ?? "the runtime", argv: c?.argv }; },
  alta: { name: "Alta", bundle: "Alta.app", id: "ai.altasystem.onboarding" },
};
/** Every bundle id of the table has this shape (tested). */
export const ID_OK = /^[a-z][a-z0-9-]*(\.[a-z0-9-]+)+$/;

const appDirs = () => (process.env.ALTA_APP_DIRS !== undefined
  ? process.env.ALTA_APP_DIRS.split(":").filter(Boolean)
  : ["/Applications", join(HOME, "Applications")]);
export const installed = app => (app === "chat" ? !!APPS.chat.argv && helpers().installed?.() === true : appDirs().some(d => existsSync(join(d, APPS[app].bundle))));

const notThere = a => !a.bundle ? { en: `${a.name} is not installed on this machine.`, fr: `${a.name} n'est pas installé sur cette machine.` } : ({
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
      body: a.app === "chat" ? { en: `${x.name} opens in the browser.`, fr: `${x.name} s'ouvre dans le navigateur.` } : { en: `${x.name} opens on this Mac.`, fr: `${x.name} s'ouvre sur ce Mac.` },
      command: a.app === "chat" ? `${x.name.toLowerCase()} ${(x.argv ?? []).join(" ")}` : `open -b ${x.id}`,
      writes: [],
      ...(probe && !probe.installed ? { blocked: notThere(x) } : {}),
    };
  },
  async run(a, { log }) {
    const x = APPS[a.app];
    if (a.app === "chat") {
      if (!installed("chat")) return { ok: false, opened: false, error: notThere(x).en };
      const ok = await new Promise(resolve => execFile(helpers().program(), x.argv, { timeout: 30000, env: childEnv() }, e => resolve(!e)));
      log(ok ? "page opened" : "page did not open", { app: a.app });
      return ok ? { ok: true, opened: true, app: a.app, said: { en: `Opened ${x.name} in the browser`, fr: `${x.name} est ouvert dans le navigateur` } }
        : { ok: false, opened: false, error: `${x.name} did not open` };
    }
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
