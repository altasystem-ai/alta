// Executor mac.open-pane { pane }: opens one pane of System Settings on the player's Mac, at the switch the player
// turns on themselves (a permission is the player's to give). It changes nothing: no capability, no plan card
// (`card: "none"`), one click. The address is a value of the closed table below, never one from the page or a quest
// file; the argv is `open <address>` (execFile, no shell). The proof is the step's own check (`permission { name }`).
//
// The anchors were read, without opening anything, in the System Settings of macOS 27.2.1 (build 26B131):
// SecurityPrivacyExtension.appex declares the legacy identifier `com.apple.preference.security` and holds the
// anchors `Privacy_Microphone`, `Privacy_Accessibility`, `Privacy_ScreenCapture` (strings of its binary),
// `Privacy_SpeechRecognition` and `Privacy_AllFiles` (its TCCServiceList.plist); NotificationsSettings.appex declares
// `com.apple.preference.notifications`. Opening each address is still to be seen once with the owner (DO-IT §7,
// line 2): until then the table is "read in the system, not opened". `filevault`, `users`, `energy` and `login-items` (the
// settings of a Mac that comes back by itself after a power cut) are the addresses published for System Settings.

import { execFile } from "node:child_process";
import { childEnv } from "../lib/bins.mjs";
import { programPath } from "./terminal.mjs";

const SECURITY = "x-apple.systempreferences:com.apple.preference.security";

/** pane → address and the words of the pane. The keys are the `pane` values of the executor table. */
export const PANES = {
  microphone: { url: `${SECURITY}?Privacy_Microphone`, en: "Privacy & Security › Microphone", fr: "Confidentialité et sécurité › Micro" },
  speech: { url: `${SECURITY}?Privacy_SpeechRecognition`, en: "Privacy & Security › Speech Recognition", fr: "Confidentialité et sécurité › Reconnaissance vocale" },
  accessibility: { url: `${SECURITY}?Privacy_Accessibility`, en: "Privacy & Security › Accessibility", fr: "Confidentialité et sécurité › Accessibilité" },
  screen: { url: `${SECURITY}?Privacy_ScreenCapture`, en: "Privacy & Security › Screen & System Audio Recording", fr: "Confidentialité et sécurité › Enregistrement de l'écran et de l'audio du système" },
  notifications: { url: "x-apple.systempreferences:com.apple.preference.notifications", en: "Notifications", fr: "Notifications" },
  "full-disk": { url: `${SECURITY}?Privacy_AllFiles`, en: "Privacy & Security › Full Disk Access", fr: "Confidentialité et sécurité › Accès complet au disque" },
  filevault: { url: `${SECURITY}?FileVault`, en: "Privacy & Security › FileVault", fr: "Confidentialité et sécurité › FileVault" },
  users: { url: "x-apple.systempreferences:com.apple.Users-Groups-Settings.extension", en: "Users & Groups", fr: "Utilisateurs et groupes" },
  energy: { url: "x-apple.systempreferences:com.apple.preferences.EnergySaverPrefPane", en: "Energy", fr: "Énergie" },
  "login-items": { url: "x-apple.systempreferences:com.apple.LoginItems-Settings.extension", en: "General › Login Items & Extensions", fr: "Général › Ouverture et extensions" },
};
/** Every address of the table has this shape (tested): nothing else is ever given to `open`. */
export const URL_OK = /^x-apple\.systempreferences:com\.apple\.(preference\.[a-z]+(\?(Privacy_[A-Za-z]+|FileVault))?|preferences\.[A-Za-z]+|[A-Za-z-]+-Settings\.extension)$/;

export default {
  id: "mac.open-pane",
  validate(a) {
    const keys = Object.keys(a ?? {});
    if (keys.length !== 1 || keys[0] !== "pane") return ["pane is the only argument"];
    return Object.hasOwn(PANES, a.pane) ? [] : [`pane must be one of ${Object.keys(PANES).join(", ")}`];
  },
  plan(a) {
    const p = PANES[a.pane];
    return {
      summary: `Open System Settings at ${p.en}`,
      title: { en: `Open ${p.en}`, fr: `Ouvrir ${p.fr}` },
      body: { en: `System Settings opens at ${p.en}. The setting is changed there by hand: Alta changes nothing.`,
        fr: `Les Réglages Système s'ouvrent sur ${p.fr}. Le réglage s'y change à la main : Alta n'y change rien.` },
      command: `open ${p.url}`,
      writes: [],
    };
  },
  async run(a, { log }) {
    const p = PANES[a.pane];
    if (!URL_OK.test(p.url)) return { ok: false, error: "not an address of the table" };
    const open = programPath("open");
    if (!open) return { ok: false, opened: false, error: "the open command was not found" };
    const ok = await new Promise(resolve => execFile(open, [p.url], { timeout: 15000, env: childEnv() }, e => resolve(!e)));
    log(ok ? "settings opened" : "settings did not open", { pane: a.pane });
    return ok
      ? { ok: true, opened: true, pane: a.pane, said: { en: `Opened ${p.en}`, fr: `Ouvert : ${p.fr}` } }
      : { ok: false, opened: false, error: "System Settings did not open" };
  },
};
