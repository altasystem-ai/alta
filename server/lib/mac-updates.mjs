// Whether macOS installs its own updates by itself: a new version of macOS restarts the Mac, whoever is there. Read
// only, no administrator's password (server/exec/mac-updates.mjs changes it, through macOS's own window).
//
//   auto      macOS installs its new versions by itself
//   held      it does not: a new version waits for a person
//   unknown   nobody chose on this Mac (macOS then writes no value to read), or it could not be read
//
// `security`: the security fixes and system files macOS installs apart, `on`, `off` or `unknown`.

import { execFile } from "node:child_process";
import { bin, childEnv } from "./bins.mjs";

export const DOMAIN = "/Library/Preferences/com.apple.SoftwareUpdate";
/** The two values that decide a new version of macOS: fetched, and installed, by itself. */
export const VERSION_KEYS = Object.freeze(["AutomaticDownload", "AutomaticallyInstallMacOSUpdates"]);
/** Looking for updates, security fixes, system files: always on, whatever is chosen for the versions. */
export const SECURITY_KEYS = Object.freeze(["AutomaticCheckEnabled", "CriticalUpdateInstall", "ConfigDataInstall"]);

export function updatesOf({ code, out }) {
  if (code !== 0) return { versions: "unknown", security: "unknown" };
  const v = k => { const m = new RegExp(`^\\s*"?${k}"?\\s*=\\s*"?(0|1)"?;`, "m").exec(out); return m ? m[1] === "1" : undefined; };
  const install = v("AutomaticallyInstallMacOSUpdates");
  // macOS 27 takes `AutomaticCheckEnabled` = 1 away each time it looks for updates, and goes on looking: only a 0 is off.
  const all = SECURITY_KEYS.map(k => (k === "AutomaticCheckEnabled" ? v(k) ?? true : v(k)));
  return {
    versions: install === undefined ? "unknown" : install ? "auto" : "held",
    security: all.includes(false) ? "off" : all.every(x => x === true) ? "on" : "unknown",
  };
}

export const readUpdates = () => new Promise(done => {
  try {
    execFile(bin("defaults"), ["read", DOMAIN], { timeout: 8000, maxBuffer: 1024 * 1024, env: childEnv({ LC_ALL: "C" }) }, (e, out) => done(updatesOf({ code: e ? 1 : 0, out: String(out) })));
  } catch { done(updatesOf({ code: 1, out: "" })); }
});
