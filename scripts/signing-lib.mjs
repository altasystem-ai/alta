// Signing and notarization of the Mac app: what this Mac has, and which build `npm run dist` will make.
// Shared by scripts/dist-mac.mjs, scripts/signing-check.mjs and scripts/signing-verify.mjs (docs/SIGNING.md).
//
// Nothing here prints, logs or returns a secret. The App Store Connect key (.p8) is never read: only its path, mode
// and owner are looked at, and the path is given to Apple's notarytool. The ids (key id, issuer, team) are
// identifiers, not secrets, but they are still never printed: reports say "set", "missing" or "bad format".
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SIGNING_DIR = join(homedir(), ".alta-signing");
export const ENV_FILE = join(SIGNING_DIR, "env");

/** The only names the env file may set. Anything else in it is ignored (and reported by signing:check). */
export const KEYS = ["APPLE_API_KEY", "APPLE_API_KEY_ID", "APPLE_API_ISSUER", "APPLE_TEAM_ID", "CSC_NAME"];
const API_KEYS = ["APPLE_API_KEY", "APPLE_API_KEY_ID", "APPLE_API_ISSUER"];

const FORMATS = {
  APPLE_API_KEY_ID: /^[A-Z0-9]{8,12}$/,
  APPLE_API_ISSUER: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  APPLE_TEAM_ID: /^[A-Z0-9]{10}$/,
};

/** Parses KEY=value lines (optional `export `, optional quotes, # comments). Returns { values, ignored }. */
export function parseEnv(text) {
  const values = {};
  const ignored = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!m) { ignored.push("(a line that is not KEY=value)"); continue; }
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (!KEYS.includes(m[1])) { ignored.push(m[1]); continue; }
    values[m[1]] = v;
  }
  return { values, ignored };
}

/** "~/x" → absolute path. */
export function expandHome(p, home = homedir()) {
  return p === "~" ? home : p.startsWith("~/") ? join(home, p.slice(2)) : p;
}

/** Owner-only check of a file or folder: { exists, mode: "600", ownerOk, private }. */
export function fileMode(path, { want = 0o600 } = {}) {
  if (!existsSync(path)) return { exists: false };
  const st = statSync(path);
  const mode = st.mode & 0o777;
  const ownerOk = typeof process.getuid !== "function" || st.uid === process.getuid();
  return { exists: true, mode: mode.toString(8).padStart(3, "0"), ownerOk, private: ownerOk && (mode & 0o077) === 0, exact: mode === want };
}

/**
 * Reads the signing settings: process environment first, then ~/.alta-signing/env for what it does not set.
 * Returns { values, file: { path, exists, mode, private, ignored }, error } — error when the file is not private.
 */
export function loadSigningEnv({ env = process.env, file = ENV_FILE } = {}) {
  const values = {};
  for (const k of KEYS) if (env[k]) values[k] = env[k];
  const info = { path: file, ...fileMode(file), ignored: [] };
  let error = null;
  if (info.exists) {
    if (!info.private) {
      error = `${file} must be readable by you only (it is ${info.mode}${info.ownerOk ? "" : ", and not yours"}): chmod 600 ${file}`;
    } else {
      const { values: fromFile, ignored } = parseEnv(readFileSync(file, "utf8"));
      info.ignored = ignored;
      for (const [k, v] of Object.entries(fromFile)) if (!values[k] && v) values[k] = v;
    }
  }
  if (values.APPLE_API_KEY) values.APPLE_API_KEY = resolve(expandHome(values.APPLE_API_KEY));
  return { values, file: info, error };
}

/** What we know about each setting, without its value: "set", "missing" or "bad format". */
export function describeValues(values) {
  const out = {};
  for (const k of ["APPLE_API_KEY_ID", "APPLE_API_ISSUER", "APPLE_TEAM_ID"]) {
    out[k] = !values[k] ? "missing" : FORMATS[k].test(values[k]) ? "set" : "bad format";
  }
  return out;
}

/** The .p8 key: present, private, outside the repository, named AuthKey_<key id>.p8. No byte of it is read. */
export function describeKeyFile(values, { root = ROOT } = {}) {
  const p = values.APPLE_API_KEY;
  if (!p) return { state: "missing", problems: [] };
  const problems = [];
  const info = fileMode(p);
  if (!info.exists) return { state: "not found", problems: ["APPLE_API_KEY names a file that does not exist"] };
  if (!info.private) problems.push(`the key file must be readable by you only (it is ${info.mode}): chmod 600 <key file>`);
  const rel = relative(root, p);
  if (!rel.startsWith("..") && !isAbsolute(rel)) problems.push("the key file is inside the repository: move it to ~/.alta-signing/");
  if (!/\.p8$/.test(p)) problems.push("the key file should be the AuthKey_<key id>.p8 downloaded from App Store Connect");
  else if (values.APPLE_API_KEY_ID && !p.endsWith(`AuthKey_${values.APPLE_API_KEY_ID}.p8`)) problems.push("the key file name does not match APPLE_API_KEY_ID");
  return { state: problems.length ? "present, with problems" : "ok", mode: info.mode, problems };
}

/** Parses `security find-identity -v -p codesigning` → [{ hash, name, team }] of "Developer ID Application" only. */
export function parseIdentities(text) {
  const out = [];
  for (const line of text.split("\n")) {
    const m = /^\s*\d+\)\s+([0-9A-F]{40})\s+"(Developer ID Application: .*)"\s*$/.exec(line);
    if (!m) continue;
    const team = /\(([A-Z0-9]{10})\)$/.exec(m[2]);
    out.push({ hash: m[1], name: m[2], team: team ? team[1] : null });
  }
  return out;
}

/** The Developer ID Application identities of the login Keychain (valid ones only: certificate + private key). */
export function findIdentities({ run = execFileSync } = {}) {
  try {
    return parseIdentities(run("/usr/bin/security", ["find-identity", "-v", "-p", "codesigning"], { encoding: "utf8" }));
  } catch {
    return [];
  }
}

/**
 * Which build `npm run dist` will make:
 *   { mode: "notarized", identity }   Developer ID + hardened runtime, app and DMG notarized and stapled
 *   { mode: "signed", identity, why } Developer ID + hardened runtime, not notarized (no App Store Connect key)
 *   { mode: "adhoc", why }            as before: ad hoc signature, no notarization
 *   { mode: "error", why }            something is half set up: the build stops rather than guess
 */
export function decide({ values, identities, envError = null, keyFile = describeKeyFile(values), force = process.env.ALTA_SIGNING }) {
  if (force === "off" || force === "adhoc") return { mode: "adhoc", why: "ALTA_SIGNING=off" };
  if (envError) return { mode: "error", why: envError };
  let ids = identities;
  if (values.CSC_NAME) ids = ids.filter(i => i.name.includes(values.CSC_NAME) || i.hash === values.CSC_NAME);
  if (values.APPLE_TEAM_ID) ids = ids.filter(i => i.team === values.APPLE_TEAM_ID);
  const apiSet = API_KEYS.filter(k => values[k]);
  if (!ids.length) {
    if (identities.length && (values.CSC_NAME || values.APPLE_TEAM_ID)) {
      return { mode: "error", why: "a Developer ID Application identity is in the Keychain, but none matches CSC_NAME / APPLE_TEAM_ID" };
    }
    if (apiSet.length) return { mode: "error", why: "App Store Connect key set, but no Developer ID Application identity in the Keychain" };
    return { mode: "adhoc", why: "no Developer ID Application identity in the Keychain" };
  }
  if (ids.length > 1) return { mode: "error", why: `${ids.length} Developer ID Application identities match: set APPLE_TEAM_ID or CSC_NAME in ${ENV_FILE}` };
  const identity = ids[0];
  if (!apiSet.length) return { mode: "signed", identity, why: "no App Store Connect API key set" };
  if (apiSet.length < API_KEYS.length) {
    return { mode: "error", why: `App Store Connect key half set: ${API_KEYS.filter(k => !values[k]).join(", ")} missing` };
  }
  const bad = Object.entries(describeValues(values)).filter(([, s]) => s === "bad format");
  if (bad.length) return { mode: "error", why: `bad format: ${bad.map(([k]) => k).join(", ")}` };
  if (keyFile.state !== "ok") return { mode: "error", why: `App Store Connect key file: ${keyFile.problems.join("; ") || keyFile.state}` };
  return { mode: "notarized", identity };
}

/** The environment for a child that needs the credentials (electron-builder, notarytool): only what it needs. */
export function childEnv(base, values, mode) {
  const env = { ...base };
  // Never let a debug logger print the notarization options.
  delete env.DEBUG;
  for (const k of [...KEYS, "APPLE_ID", "APPLE_APP_SPECIFIC_PASSWORD", "APPLE_KEYCHAIN", "APPLE_KEYCHAIN_PROFILE", "CSC_LINK", "CSC_KEY_PASSWORD"]) delete env[k];
  if (mode === "notarized") for (const k of API_KEYS) env[k] = values[k];
  // The identity is chosen by its hash on the command line; the Keychain is never searched for another one.
  env.CSC_IDENTITY_AUTO_DISCOVERY = "false";
  return env;
}
