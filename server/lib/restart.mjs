// What this Mac does by itself after a power cut (GET /api/restart): four settings, each read live and read only, with
// constant argv and without the administrator's password. Two of them (FileVault, automatic login) are the person's
// alone to change; the first is changed in System Settings too; Alta OS opening at login is the app's own
// (server/lib/login-item.mjs). A command that does not answer, or answers something else, is `unknown`: never a guess.
//
//   power       pmset -g custom, the part "AC Power" (the only part of a Mac with no battery): `autorestart`, or
//               `autorestartatconnect` (macOS 26.5, "Start up when power is connected"). `absent`: this Mac has neither
//   filevault   fdesetup status. `changing` while the disk is still being encrypted or decrypted
//   autologin   defaults read …/com.apple.loginwindow autoLoginUser: `on` for the account the server runs as, `other`
//               for another one (its session is not the one the agents run in). The name read never leaves this file
//
// `updates` (server/lib/mac-updates.mjs) is apart: an update of macOS restarts the Mac too, and it is another choice.
//
// What is wanted for a restart with nobody there is power `on`, filevault `off`, autologin `on`, app `on`.

import { execFile } from "node:child_process";
import { userInfo } from "node:os";
import { bin, childEnv } from "./bins.mjs";
import { HOSTED } from "./mode.mjs";
import { PLATFORM } from "./sandbox.mjs";
import { readUpdates } from "./mac-updates.mjs";
import { loginItem } from "./login-item.mjs";

/** What each setting has to be for the Mac to come back by itself. */
export const WANTED = Object.freeze({ power: "on", filevault: "off", autologin: "on", app: "on" });
const LOGINWINDOW = "/Library/Preferences/com.apple.loginwindow";

/** @returns {Promise<{ code: number | null, out: string, err: string }>} `code` null: it did not run or was stopped. */
const read = (name, argv) => new Promise(done => {
  try {
    execFile(bin(name), argv, { timeout: 8000, maxBuffer: 256 * 1024, env: childEnv({ LC_ALL: "C" }) }, (e, out, err) =>
      done({ code: !e ? 0 : typeof e.code === "number" ? e.code : null, out: String(out), err: String(err) }));
  } catch { done({ code: null, out: "", err: "" }); }
});

export function powerOf({ code, out }) {
  if (code !== 0) return "unknown";
  const got = {};
  let ac = false, seen = false;
  for (const line of out.split("\n")) {
    if (/^\S/.test(line)) { ac = /^AC Power:/.test(line); seen ||= ac; }
    else if (ac) { const m = /^\s+(autorestart|autorestartatconnect)\s+(\d+)\s*$/.exec(line); if (m) got[m[1]] = m[2] !== "0"; }
  }
  if (!seen) return "unknown";
  const keys = Object.values(got);
  return !keys.length ? "absent" : keys.some(Boolean) ? "on" : "off";
}

export function filevaultOf({ code, out }) {
  if (code !== 0) return "unknown";
  if (/(Encryption|Decryption) in progress/i.test(out)) return "changing";
  const m = /^FileVault is (On|Off)\b/m.exec(out);
  return m ? (m[1] === "On" ? "on" : "off") : "unknown";
}

export function autologinOf({ code, out, err }, user) {
  if (code === 0) return !out.trim() ? "off" : out.trim() === user ? "on" : "other";
  return code !== null && /does not exist/.test(err) ? "off" : "unknown";
}

/** The four settings and whether the Mac comes back by itself; `{ supported: false }` where there is nothing to set. */
export async function restartState() {
  if (HOSTED || PLATFORM !== "darwin") return { supported: false };
  const [pm, fv, al, app, updates] = await Promise.all([
    read("pmset", ["-g", "custom"]), read("fdesetup", ["status"]), read("defaults", ["read", LOGINWINDOW, "autoLoginUser"]), loginItem(), readUpdates(),
  ]);
  return summed({ power: powerOf(pm), filevault: filevaultOf(fv), autologin: autologinOf(al, userInfo().username), app }, updates);
}

/** @param {Record<string, string>} settings @param {{ versions: string, security: string }} updates */
export function summed(settings, updates) {
  return { supported: true, settings, updates, ready: Object.entries(WANTED).every(([k, v]) => settings[k] === v) };
}
