// Step browser.signin { site } (verb `bind { kind: "browser", provider: "agent-chrome", args: { site } }`, RFC 0038 §2):
// the owner signs in to a site in the agent's own browser, OpenClaw's managed profile `openclaw` (lib/browser.mjs).
// OpenClaw launches that profile headless; a sign-in needs a window. So the run:
//
//   probe   openclaw browser --json status                          running or not, the browser program (read only)
//   run     openclaw browser --browser-profile openclaw start --headless, then stop   only for a profile never launched:
//                                                                   OpenClaw makes it (its keychain mark, its colours)
//           openclaw browser --browser-profile openclaw stop        when it runs (the profile is one browser at a time)
//           <Chrome> --user-data-dir=<profile> … https://<site>/    a window of the same profile, with OpenClaw's own
//                                                                   flags for its data; the run waits until the owner
//                                                                   quits it (15 minutes at most)
//           then reads the session the profile keeps for the site   (lib/browser.mjs sessionOf: the expiry only)
//
// The password, a code, a passkey go to the site only: the run reads nothing typed and nothing shown. The agent's
// browser starts again by itself, headless, at its next use. No undo: signing out is done on the site. macOS only.

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { platform } from "node:os";
import { join } from "node:path";
import { childEnv } from "../../../server/lib/bins.mjs";
import { stopChild } from "../../../server/lib/child.mjs";
import { browserProgram, chromeArgv, mockKeychain, PROFILE, sessionOf, SITE, userDataDir } from "../lib/browser.mjs";
import { oc, ocJson, say, shown, why } from "../lib/oc.mjs";

const WAIT_MS = 15 * 60 * 1000;
const STATUS = ["browser", "--json", "status"];
const START = ["browser", "--browser-profile", PROFILE, "start", "--headless"];
const STOP = ["browser", "--browser-profile", PROFILE, "stop"];

/** What OpenClaw says of its browser: { running, program, dir } (read only); program null when none is found. */
async function state(signal) {
  const r = await ocJson(STATUS, { signal, timeout: 20000 });
  const s = r.json && typeof r.json === "object" ? r.json : {};
  const dir = typeof s.userDataDir === "string" && s.userDataDir.startsWith("/") ? s.userDataDir : userDataDir();
  return { answered: !!r.json, running: s.running === true, program: browserProgram(s), dir };
}

/**
 * Runs the window and waits until it is quit, the wait is over, or the run is cancelled. Resolves { code, timedOut, aborted }.
 * @param {string} program
 * @param {string[]} argv
 * @param {{ signal?: AbortSignal, waitMs?: number }} [opts]
 * @returns {Promise<{ code: number, timedOut?: boolean, aborted?: boolean, error?: string }>}
 */
function windowOf(program, argv, { signal, waitMs = WAIT_MS } = {}) {
  return new Promise(resolve => {
    let child;
    try { child = spawn(program, argv, { env: childEnv({}), stdio: "ignore", signal }); } catch (e) { resolve({ code: 1, error: String(e?.message ?? e) }); return; }
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; stopChild(child); }, waitMs);
    child.on("error", e => { clearTimeout(timer); resolve({ code: 1, aborted: e?.name === "AbortError", error: e?.name === "AbortError" ? "cancelled" : String(e?.message ?? e) }); });
    child.on("exit", code => { clearTimeout(timer); resolve({ code: code ?? 0, timedOut }); });
  });
}

export default {
  id: "browser.signin",
  validate(a) {
    const p = [];
    for (const k of Object.keys(a ?? {})) if (k !== "site") p.push(`unknown argument ${k}`);
    if (typeof a?.site !== "string" || !SITE.test(a.site)) p.push("site must be one host name, such as www.instagram.com");
    return p;
  },
  async probe(a) {
    if (platform() !== "darwin") return { mac: false };
    const s = await state();
    const session = SITE.test(String(a?.site)) ? await sessionOf(a.site) : null;
    return { mac: true, answered: s.answered, running: s.running, program: !!s.program, kept: session?.kept ?? 0, ...(session?.expires ? { expires: session.expires } : {}) };
  },
  plan(a, probe) {
    const site = String(a?.site ?? "");
    const card = {
      summary: `Sign in to ${site} in the agent's own browser`,
      title: say(`Sign in to ${site}`, `Se connecter à ${site}`),
      body: say(
        `A window of the agent's own browser opens on ${site} (a Chrome profile of its own, apart from the owner's). Sign in there as usual, then quit that window (⌘Q): the password, a code or a passkey go to the site only. The agent's browser is closed meanwhile and starts again by itself.`,
        `Une fenêtre du navigateur de l'agent s'ouvre sur ${site} (un profil Chrome à lui, à part de celui du propriétaire). S'y connecter comme d'habitude, puis quitter cette fenêtre (⌘Q) : le mot de passe, un code ou une clé d'accès vont au site seulement. Le navigateur de l'agent est fermé pendant ce temps et redémarre tout seul.`),
      command: `${shown(STOP)}; Chrome --user-data-dir=<agent's profile> https://${site}/`,
      writes: [`the session of ${site} in the agent's browser profile`],
      items: [{ name: say(site, site), what: say("a session in the agent's browser", "une session dans le navigateur de l'agent") }],
      duration: say("about 2 min", "environ 2 min"),
      reversible: false,
      undo: { how: "none", text: say(`Sign out on ${site} itself, in the same window.`, `Se déconnecter sur ${site}, dans la même fenêtre.`) },
    };
    if (probe?.kept) card.already = say(`The agent's browser already keeps a session for ${site}${probe.expires ? ` until ${probe.expires.slice(0, 10)}` : ""}: signing in again renews it.`,
      `Le navigateur de l'agent garde déjà une session pour ${site}${probe.expires ? ` jusqu'au ${probe.expires.slice(0, 10)}` : ""} : se reconnecter la renouvelle.`);
    if (probe && probe.mac === false) card.blocked = say("Only on a Mac in this version.", "Seulement sur un Mac dans cette version.");
    else if (probe && !probe.program) card.blocked = say("No Chrome, Brave, Edge or Chromium on this Mac: install Google Chrome first.", "Aucun Chrome, Brave, Edge ou Chromium sur ce Mac : installer d'abord Google Chrome.");
    return card;
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    if (platform() !== "darwin") return { ok: false, error: "only on a Mac in this version" };
    if (!SITE.test(String(a?.site))) return { ok: false, error: "not a site" };
    const s = await state(signal);
    if (!s.program) return { ok: false, error: "no Chrome-family browser on this Mac" };
    // A profile OpenClaw never launched: it makes it first, so that the window and the agent read the same cookies.
    if (!existsSync(join(s.dir, "Local State"))) {
      const st = await oc(START, { signal, timeout: 90000 });
      if (!st.ok) return { ok: false, error: why(st, "OpenClaw's browser did not start") };
      const sp = await oc(STOP, { signal, timeout: 60000 });
      if (!sp.ok) return { ok: false, error: why(sp, "OpenClaw's browser did not stop") };
    } else if (s.running) {
      const sp = await oc(STOP, { signal, timeout: 60000 });
      if (!sp.ok) return { ok: false, error: why(sp, "OpenClaw's browser did not stop") };
    }
    log?.(`the agent's browser is open on ${a.site}: sign in, then quit the window`);
    const w = await windowOf(s.program, chromeArgv(s.dir, a.site, mockKeychain(s.dir)), { signal });
    if (w.aborted) return { ok: false, error: "cancelled" };
    if (w.error) return { ok: false, error: `the browser did not open: ${w.error}`.slice(0, 200) };
    const session = await sessionOf(a.site);
    if (!session) return { ok: false, error: "the agent's browser could not be read" };
    if (!session.kept) return { ok: false, error: w.timedOut ? "the window was not quit in time, and no session is kept" : `no session is kept for ${a.site}: sign in, and choose to stay signed in when the site offers it` };
    log?.(`a session is kept for ${a.site}`);
    return { ok: true, site: a.site, ...(session.expires ? { expires: session.expires } : {}) };
  },
  async verify(a) {
    const s = SITE.test(String(a?.site)) ? await sessionOf(a.site) : null;
    return { ok: !!s?.kept };
  },
};
