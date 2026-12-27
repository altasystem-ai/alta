// Executor mac.updates { versions }: whether macOS installs its new versions by itself (RFC 0088).
//
//   held   a new version waits for a person: the Mac no longer restarts alone for it
//   auto   macOS fetches and installs its new versions by itself, as it can on a new Mac
//
// Both keep on looking for updates, the security fixes and the system files. macOS keeps these values for an
// administrator: the command runs through macOS's own window (`with administrator privileges`), where the password is
// typed. It goes to macOS only, never to this process. The argv is one of two constants. The window is told to the app,
// which steps aside (server/lib/sysdialog.mjs). The proof is what macOS says afterwards, read again.

import { bin } from "../lib/bins.mjs";
import { DOMAIN, readUpdates, SECURITY_KEYS, VERSION_KEYS } from "../lib/mac-updates.mjs";
import { setWaiting } from "../lib/sysdialog.mjs";
import { runProgram } from "./proc.mjs";

const ID = "mac.updates";
const say = (en, fr) => ({ en, fr });
const VERSIONS = ["auto", "held"];
const writes = versions => [...VERSION_KEYS.map(k => [k, versions === "auto"]), ...SECURITY_KEYS.map(k => [k, true])];

/** The shell line macOS runs as the administrator: `/usr/bin/defaults write` of the five values, nothing else. */
export const script = versions => writes(versions).map(([k, on]) => `/usr/bin/defaults write ${DOMAIN} ${k} -bool ${on}`).join(" && ");
export const argv = versions => ["-e", `do shell script "${script(versions)}" with administrator privileges`];

export default {
  id: ID,
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => k !== "versions").map(k => `unknown argument ${k}`);
    if (!VERSIONS.includes(a?.versions)) p.push(`versions must be one of ${VERSIONS.join(", ")}`);
    return p;
  },
  probe: () => readUpdates(),
  plan(a, now) {
    const held = a.versions === "held";
    return {
      summary: held ? "Stop macOS from installing its new versions by itself" : "Let macOS install its new versions by itself",
      title: held ? say("Hold the new versions of macOS", "Retenir les nouvelles versions de macOS") : say("Let macOS update by itself", "Laisser macOS se mettre à jour seul"),
      lead: held
        ? say("A new version of macOS then waits for a person, and no longer restarts the Mac by itself. To go back: “Leave it to macOS”, in the same place. macOS asks for the password of an administrator, in its own window.",
          "Une nouvelle version de macOS attend alors une personne, et ne redémarre plus le Mac toute seule. Pour revenir en arrière : « Laisser faire macOS », au même endroit. macOS demande le mot de passe d'un administrateur, dans sa propre fenêtre.")
        : say("macOS then installs its new versions by itself, and restarts the Mac when one needs it. To go back: “Hold them”, in the same place. It asks for the password of an administrator, in its own window.",
          "macOS installe alors ses nouvelles versions tout seul, et redémarre le Mac quand l'une d'elles le demande. Pour revenir en arrière : « Les retenir », au même endroit. Il demande le mot de passe d'un administrateur, dans sa propre fenêtre."),
      body: held
        ? say("macOS no longer downloads nor installs a new version by itself, so it no longer restarts the Mac for it. The security fixes and the system files stay automatic. A new version is then installed by hand, in System Settings. macOS asks for the password of an administrator in its own window.",
          "macOS ne télécharge et n'installe plus une nouvelle version tout seul, et ne redémarre donc plus le Mac pour elle. Les correctifs de sécurité et les fichiers système restent automatiques. Une nouvelle version s'installe alors à la main, dans les Réglages Système. macOS demande le mot de passe d'un administrateur dans sa propre fenêtre.")
        : say("macOS downloads and installs its new versions by itself, and restarts the Mac when one needs it. The security fixes and the system files stay automatic. macOS asks for the password of an administrator in its own window.",
          "macOS télécharge et installe ses nouvelles versions tout seul, et redémarre le Mac quand l'une d'elles le demande. Les correctifs de sécurité et les fichiers système restent automatiques. macOS demande le mot de passe d'un administrateur dans sa propre fenêtre."),
      undo: { how: "command", text: held
        ? say("To go back: Leave it to macOS, in the same place.", "Pour revenir en arrière : Laisser faire macOS, au même endroit.")
        : say("To go back: Hold them, in the same place.", "Pour revenir en arrière : Les retenir, au même endroit.") },
      command: script(a.versions),
      writes: [say("the software update settings of this Mac", "les réglages de mise à jour de ce Mac")],
      ...(now?.versions === a.versions && now?.security === "on" ? { already: true } : {}),
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { signal, log } = {}) {
    setWaiting({ what: "password", executor: ID });
    let r;
    try { r = await runProgram(bin("osascript"), argv(a.versions), { signal, timeoutMs: 5 * 60 * 1000 }); } finally { setWaiting(null); }
    if (r.code !== 0) {
      const cancelled = r.stderrTail.some(l => l.includes("(-128)"));
      log?.(cancelled ? "macOS's window was closed: nothing changed" : "macOS refused the change");
      return { ok: false, ...(cancelled || r.timedOut ? { changed: false } : {}), error: cancelled ? "macOS's window was closed: nothing changed" : r.timedOut ? "macOS's window got no answer: nothing changed" : r.stderrTail.at(-1) ?? "macOS refused the change" };
    }
    const now = await readUpdates();
    if (now.versions !== a.versions || now.security !== "on") return { ok: false, error: "macOS took the change but does not show it" };
    return { ok: true, versions: now.versions, said: a.versions === "held" ? say("New versions of macOS wait for a person", "Les nouvelles versions de macOS attendent une personne") : say("macOS installs its new versions by itself", "macOS installe ses nouvelles versions tout seul") };
  },
};
