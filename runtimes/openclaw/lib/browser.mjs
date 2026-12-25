// The agent's own browser under OpenClaw (RFC 0038 §2): OpenClaw's managed profile `openclaw`, an isolated Chrome
// profile of its own (docs/tools/browser-login.md of OpenClaw 2026.12): its data under
// `<OpenClaw's home>/browser/openclaw/user-data` (OpenClaw's `resolveOpenClawUserDataDir`), launched headless by
// OpenClaw for the agent's browser tool.
//
//   sessionOf(site)     read only: when the persistent cookies the profile keeps for a site (or a parent domain) expire.
//                       `sqlite3` on the profile's Cookies database, opened read only and immutable (Chrome may hold it),
//                       and only the columns host_key, is_persistent and expires_utc are read. Never a cookie's value;
//                       a name only filters, for a site of SESSION_COOKIES, and is never returned.
//   mockKeychain(dir)   does OpenClaw launch this profile with Chrome's mock keychain (its own mark in `Local State`)?
//                       A window opened on the profile must use the same, or Chrome could not read its own cookies.
//   chromeArgv(...)     the constant argv of a visible window on the profile, as OpenClaw launches it (its flags that
//                       touch the profile's data), on one site.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { bin } from "../../../server/lib/bins.mjs";
import { run } from "../../../server/checks/run.mjs";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "./manifest.mjs";

/** The profile the agent's browser tool uses by default (OpenClaw's `browser.defaultProfile`, untouched by Alta). */
export const PROFILE = "openclaw";
/** One host name, lower case: what a site of a browser need is (core/steps/checks.ts BROWSER_SITE, tested equal). */
export const SITE = /^(?=.{3,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
/** A session that ends within this many days is said to end soon (core/system/signins.ts EXPIRING_DAYS, tested equal). */
export const SOON_DAYS = 7;

/** The profile's data folder: OpenClaw's home (its profile's, when the owner chose one), then browser/openclaw/user-data. */
export const userDataDir = home => join(runtimeHome(manifest, undefined, home).home, "browser", PROFILE, "user-data");
export const cookiesFile = dir => join(dir, "Default", "Cookies");

/** Chrome's time (microseconds since 1601-01-01 UTC) as milliseconds since 1970; null for 0 (no expiry). */
export const chromeTimeMs = us => {
  const n = Number(us);
  return Number.isFinite(n) && n > 0 ? Math.round(n / 1000 - 11644473600000) : null;
};

/** The host and its parent domains a cookie of the site may be kept under: www.instagram.com → instagram.com, … (never a bare TLD). */
export function hostKeys(site) {
  const parts = site.split(".");
  const out = [];
  for (let i = 0; i <= parts.length - 2; i++) {
    const h = parts.slice(i).join(".");
    out.push(h, `.${h}`);
  }
  return out;
}

/**
 * The cookie a site sets only once a person is signed in. A visit alone leaves other persistent cookies (Facebook's
 * `datr`, kept for years), so these sites are judged by this one. Another site is judged by any persistent cookie.
 */
export const SESSION_COOKIES = {
  "facebook.com": ["c_user"], "messenger.com": ["c_user"], "instagram.com": ["sessionid"], "threads.com": ["sessionid"], "threads.net": ["sessionid"],
  "linkedin.com": ["li_at"], "x.com": ["auth_token"], "twitter.com": ["auth_token"], "tiktok.com": ["sessionid"],
  "reddit.com": ["reddit_session"], "google.com": ["SID"], "youtube.com": ["SID"], "pinterest.com": ["_pinterest_sess"],
};
/** The session cookies of a site, by its own host or a parent domain; undefined for a site this table does not know. */
export const sessionCookies = site => Object.entries(SESSION_COOKIES).find(([d]) => site === d || site.endsWith(`.${d}`))?.[1];

/**
 * The SQL that counts the site's persistent cookies not expired at `now` (ms) and reads their latest expiry. The site is
 * a checked host name and `now` a number, so both are written in it safely; the names come from the table above.
 */
export function sessionSql(site, now) {
  if (!SITE.test(site) || !Number.isFinite(now)) throw new Error("not a site");
  const keys = hostKeys(site).map(h => `'${h}'`).join(",");
  const at = Math.round((now + 11644473600000) * 1000);
  const names = sessionCookies(site);
  return `select count(*), max(expires_utc) from cookies where is_persistent = 1 and (expires_utc = 0 or expires_utc > ${at}) and host_key in (${keys})${names ? ` and name in (${names.map(n => `'${n}'`).join(",")})` : ""};`;
}

/**
 * @param {string} site
 * @param {{ home?: string, now?: number, sqlite?: string }} [opts]
 * The session the profile keeps for a site: { kept: number, expires?: ISO } (persistent cookies not yet expired, and the
 * latest expiry), { kept: 0 } when the profile has none, or null when it could not be read. `now` in milliseconds.
 */
export async function sessionOf(site, { home, now = Date.now(), sqlite = bin("sqlite3") } = {}) {
  const file = cookiesFile(userDataDir(home));
  if (!existsSync(file)) return { kept: 0 };
  if (!sqlite.includes("/")) return null;
  const r = await run(sqlite, ["-readonly", "-separator", "|", `file:${file}?mode=ro&immutable=1`, sessionSql(site, now)], 20000);
  if (!r.ok) return null;
  const [count, max] = r.out.trim().split("\n").pop().split("|");
  const kept = Number(count);
  if (!Number.isInteger(kept)) return null;
  const ms = chromeTimeMs(max);
  return { kept, ...(kept && ms ? { expires: new Date(ms).toISOString() } : {}) };
}

/** Does OpenClaw launch the profile with Chrome's mock keychain (its mark, `profile.info_cache.Default.openclaw_mock_keychain`)? */
export function mockKeychain(dir) {
  try { return JSON.parse(readFileSync(join(dir, "Local State"), "utf8"))?.profile?.info_cache?.Default?.openclaw_mock_keychain === true; } catch { return false; }
}

/** A visible window of the profile on one site: the flags OpenClaw launches it with that touch its data, never a debugging port. */
export function chromeArgv(dir, site, mock) {
  if (!SITE.test(site)) throw new Error("not a site");
  return [`--user-data-dir=${dir}`, "--no-first-run", "--no-default-browser-check", "--disable-sync", "--password-store=basic",
    ...(mock ? ["--use-mock-keychain"] : []), "--new-window", `https://${site}/`];
}

/** The Chrome-family programs OpenClaw looks for on macOS, in its order (Chrome first): the first one present. */
export const MAC_BROWSERS = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
];

/** The browser program: the one OpenClaw's status names (an absolute path that is there), else the first of MAC_BROWSERS. */
export function browserProgram(status, exists = existsSync) {
  const said = [status?.executablePath, status?.detectedExecutablePath, status?.detected?.executablePath, status?.detected?.path, status?.browser?.executablePath]
    .find(p => typeof p === "string" && p.startsWith("/") && exists(p));
  return said ?? MAC_BROWSERS.find(p => exists(p)) ?? null;
}
