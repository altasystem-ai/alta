// The Mac app's own updates. The app is published as a DMG on the GitHub Releases of the public repository
// (docs/oss/RELEASE-PROCESS.md: a release tagged v<version> with the asset Alta-OS-<version>-arm64.dmg, published by
// the owner). This module reads that list, says when a newer version is out, downloads its DMG after the person asks
// for it, checks it, and replaces the app after the person asks again; the app then opens again on the new version.
//
//   check      GET the releases (no token: the repository is public), keep the published ones (no draft, no
//              prerelease) whose tag is v<x.y.z> and that carry the DMG, and take the highest version
//   download   the DMG, into ~/Library/Caches/Alta OS/updates/<version>/, refused unless its size and its sha256 are
//              the ones the release announces (GitHub's `digest` of the asset)
//   prepare    the DMG is opened read only (hdiutil), its Alta OS.app copied next to it (ditto), the DMG closed; the
//              copy must say ai.altasystem.os and the announced version, pass `codesign --verify`, and carry the same
//              Developer ID team as the running app when the running app has one
//   install    a small program of its own (sh, its own session, so quitting the app does not stop it) waits for the app
//              to quit, moves the old app aside, puts the new one in its place (and the old one back if that fails),
//              and opens the app again; the server asks the Mac app to quit (IPC { type: "update-quit" })
//
// Nothing is downloaded or replaced without a press in the page. The checks run only in the built app (--packaged,
// never hosted, never the demo or a test sandbox), or with ALTA_UPDATE_FEED (an address that answers like GitHub's
// list, for tests). ALTA_UPDATES=off turns them off. Each new start copies the carried Alta OS again when its files
// changed (lib/alta-os.mjs), so the engine follows the app.

import { createHash } from "node:crypto";
import { execFile, spawn } from "node:child_process";
import { accessSync, constants, createWriteStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

export const REPO = "altasystem-ai/alta";
export const FEED = `https://api.github.com/repos/${REPO}/releases?per_page=30`;
export const RELEASES_PAGE = `https://github.com/${REPO}/releases`;
export const BUNDLE_ID = "ai.altasystem.os";
export const APP_NAME = "Alta OS.app";
export const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
/** How long the app may take to quit for the swap. The swap program (SWAP) gives up before: about 60 s. */
export const QUIT_WITHIN_MS = 90_000;
const VERSION = /^(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/;

/** a < b: -1, a = b: 0, a > b: 1 (x.y.z only). */
export function compareVersions(a, b) {
  const x = VERSION.exec(a), y = VERSION.exec(b);
  if (!x || !y) throw new Error(`not a version: ${!x ? a : b}`);
  for (let i = 1; i <= 3; i++) if (Number(x[i]) !== Number(y[i])) return Number(x[i]) < Number(y[i]) ? -1 : 1;
  return 0;
}

export const assetName = version => `Alta-OS-${version}-arm64.dmg`;

/**
 * The newest release of the app in GitHub's list (`GET /repos/{repo}/releases`), or null. Kept: published (not a
 * draft, not a prerelease), tagged v<x.y.z>, with the DMG of that version and its sha256. The other releases of the
 * repository (the npm packages', tagged @altasystem/…) are left out.
 */
export function latestRelease(list) {
  let best = null;
  for (const r of Array.isArray(list) ? list : []) {
    if (!r || r.draft || r.prerelease) continue;
    const m = /^v(\d{1,4}\.\d{1,4}\.\d{1,4})$/.exec(String(r.tag_name ?? ""));
    if (!m) continue;
    const version = m[1];
    const a = (r.assets ?? []).find(x => x?.name === assetName(version));
    const sha = /^sha256:([0-9a-f]{64})$/.exec(String(a?.digest ?? ""));
    if (!a || !sha || !Number.isSafeInteger(a.size) || a.size <= 0 || !/^https:\/\//.test(String(a.browser_download_url ?? ""))) continue;
    if (best && compareVersions(version, best.version) <= 0) continue;
    const page = String(r.html_url ?? "");
    best = {
      version, sha256: sha[1], size: a.size, download: a.browser_download_url,
      url: page.startsWith(`${RELEASES_PAGE}/`) ? page : `${RELEASES_PAGE}/tag/v${version}`,
      publishedAt: typeof r.published_at === "string" ? r.published_at : null,
    };
  }
  return best;
}

/**
 * The .app the server runs from, when it runs from the Mac app (ROOT is <bundle>/Contents/Resources/app), else null;
 * and why it cannot be replaced in place, if it cannot.
 */
export function appBundle(root) {
  const m = /^(\/.+\.app)\/Contents\/Resources\/app\/?$/.exec(root);
  if (!m) return { bundle: null, problem: "not-in-app" };
  const bundle = m[1];
  // Opened from the DMG, or moved by macOS to a random read-only place because it was never moved out of Downloads.
  if (bundle.startsWith("/Volumes/")) return { bundle, problem: "read-only" };
  if (bundle.includes("/AppTranslocation/")) return { bundle, problem: "translocated" };
  try { accessSync(dirname(bundle), constants.W_OK); accessSync(bundle, constants.W_OK); } catch { return { bundle, problem: "read-only" }; }
  return { bundle, problem: null };
}

// The program that swaps the app once it has quit: `sh -c SWAP alta-update <pid> <app> <new app> <log> <open> <ditto>`.
// Constant text; the paths come as arguments, never inside the script.
export const SWAP = `
pid="$1"; target="$2"; new="$3"; log="$4"; open="$5"; ditto="$6"
exec >>"$log" 2>&1
echo "$(date -u +%FT%TZ) waiting for the app ($pid) to quit"
i=0
while kill -0 "$pid" 2>/dev/null; do
  i=$((i + 1))
  if [ "$i" -gt 600 ]; then echo "the app did not quit: nothing changed"; exit 1; fi
  sleep 0.1
done
old="$target.update-old"
rm -rf "$old"
if ! mv "$target" "$old"; then echo "the app could not be moved aside: nothing changed"; "$open" "$target"; exit 1; fi
if "$ditto" "$new" "$target"; then
  rm -rf "$old" "$new"
  echo "$(date -u +%FT%TZ) the app is replaced"
else
  echo "the new app could not be put in place: the old one is back"
  rm -rf "$target"
  mv "$old" "$target"
fi
"$open" "$target"
`;

const run = (file, args) => new Promise((resolve, reject) =>
  execFile(file, args, { timeout: 5 * 60 * 1000, maxBuffer: 4 << 20 }, (e, stdout, stderr) =>
    e ? reject(Object.assign(new Error(`${file.split("/").pop()} failed: ${String(stderr || e.message).trim().slice(0, 400)}`), { stderr })) : resolve({ stdout, stderr })));

/** The Developer ID team of a signed app, or null (ad hoc or unsigned). */
async function teamOf(app, exec) {
  try {
    const { stderr } = await exec("/usr/bin/codesign", ["-dv", "--verbose=2", app]);
    const m = /^TeamIdentifier=([A-Z0-9]{10})$/m.exec(String(stderr));
    return m ? m[1] : null;
  } catch { return null; }
}

/** macOS: opens the DMG read only, copies its app to `dest`, closes it. */
export async function unpackDmg({ dmg, dest, exec = run }) {
  const mount = mkdtempSync(join(dirname(dest), "mount-"));
  try {
    await exec("/usr/bin/hdiutil", ["attach", "-nobrowse", "-readonly", "-noautoopen", "-mountpoint", mount, dmg]);
    try {
      const app = join(mount, APP_NAME);
      if (!existsSync(join(app, "Contents", "Info.plist"))) throw Object.assign(new Error(`no ${APP_NAME} in the DMG`), { code: "unpack" });
      await exec("/usr/bin/ditto", [app, dest]);
    } finally {
      await exec("/usr/bin/hdiutil", ["detach", mount, "-force"]).catch(() => {});
    }
  } finally {
    rmSync(mount, { recursive: true, force: true });
  }
}

/** macOS: the new app is Alta OS, of the announced version, validly signed, by the running app's team if it has one. */
export async function verifyApp({ app, version, current, exec = run }) {
  const plist = join(app, "Contents", "Info.plist");
  const read = async key => String((await exec("/usr/bin/plutil", ["-extract", key, "raw", "-o", "-", plist])).stdout).trim();
  const fail = why => Object.assign(new Error(why), { code: "verify" });
  if ((await read("CFBundleIdentifier")) !== BUNDLE_ID) throw fail("the downloaded app is not Alta OS");
  if ((await read("CFBundleShortVersionString")) !== version) throw fail(`the downloaded app is not version ${version}`);
  try { await exec("/usr/bin/codesign", ["--verify", "--deep", "--strict", app]); } catch (e) { throw fail(`the downloaded app's signature is not valid: ${e.message}`); }
  const want = current ? await teamOf(current, exec) : null;
  if (want && (await teamOf(app, exec)) !== want) throw fail("the downloaded app is not signed by the same developer");
}

/**
 * An updater. Everything it touches comes in: the running version, the feed, where it keeps downloads, the app it
 * replaces, and the programs (tests give their own). `state()` is what GET /api/update answers.
 */
export function createUpdater({
  version, feed = FEED, cacheDir, root, enabled = true, fetchFn = globalThis.fetch,
  unpack = unpackDmg, verify = verifyApp, spawnFn = spawn, quit = null, canQuit = () => !!quit, openBin = "/usr/bin/open", dittoBin = "/usr/bin/ditto",
  appPid = process.ppid, now = () => new Date(), quitWithinMs = QUIT_WITHIN_MS,
}) {
  let s = { state: enabled ? "idle" : "off", latest: null, progress: null, error: null, checkedAt: null };
  let busy = null;
  const set = patch => { s = { ...s, ...patch }; };
  const dirOf = v => join(cacheDir, v);
  const stagedApp = v => join(dirOf(v), APP_NAME);
  const readyFile = v => join(dirOf(v), "ready.json");
  const fail = (code, message) => set({ state: "error", error: { code, message: String(message).slice(0, 400) }, progress: null });

  /** Downloads of versions not newer than the running one are left over from earlier updates: removed. */
  function tidy() {
    if (!existsSync(cacheDir)) return;
    for (const n of readdirSync(cacheDir)) {
      const d = join(cacheDir, n);
      if (!VERSION.test(n) || compareVersions(n, version) <= 0 || !existsSync(readyFile(n))) rmSync(d, { recursive: true, force: true });
    }
  }

  const isReady = r => {
    try { const j = JSON.parse(readFileSync(readyFile(r.version), "utf8")); return j.version === r.version && j.sha256 === r.sha256 && existsSync(stagedApp(r.version)); } catch { return false; }
  };

  function state() {
    const where = appBundle(root);
    return {
      ...s, current: version, releases: RELEASES_PAGE,
      canInstall: s.state === "ready" && !where.problem && canQuit(), installProblem: where.problem ?? (canQuit() ? null : "no-app"),
    };
  }

  let checking = null, asked = false;
  /**
   * Asks the releases for a newer version. `own`: the server's own check (after its start, then every few hours), whose
   * failure is not said; a person's is, also when it joins the check going.
   * @param {{ own?: boolean }} [o]
   */
  async function check({ own = false } = {}) {
    if (checking) { asked ||= !own; await checking; return state(); }
    if (s.state === "off" || busy || ["downloading", "installing"].includes(s.state)) return state();
    asked = !own;
    checking = lookUp().finally(() => { checking = null; });
    await checking;
    return state();
  }
  async function lookUp() {
    const { state: before, error } = s;
    set({ state: "checking", error: null });
    try {
      const r = await fetchFn(feed, { headers: { Accept: "application/vnd.github+json", "User-Agent": `Alta-OS/${version}`, "X-GitHub-Api-Version": "2022-11-28" }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw Object.assign(new Error(`the releases answered ${r.status}`), { code: r.status === 403 || r.status === 429 ? "rate-limited" : "network" });
      const latest = latestRelease(await r.json());
      const newer = latest && compareVersions(latest.version, version) > 0 ? latest : null;
      set({ checkedAt: now().toISOString(), latest: newer, progress: null });
      if (!newer) set({ state: "idle" });
      else set({ state: isReady(newer) ? "ready" : "available" });
    } catch (e) {
      // A check that fails keeps what was known: a ready download stays ready.
      if (before === "ready" || before === "available") set({ state: before, checkedAt: now().toISOString() });
      else if (asked) fail(e.code ?? "network", e.message);
      else set({ state: before, error });
    }
  }

  async function doDownload(latest) {
    const dir = dirOf(latest.version);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const dmg = join(dir, assetName(latest.version));
    const part = `${dmg}.part`;
    set({ state: "downloading", error: null, progress: { received: 0, total: latest.size } });
    const r = await fetchFn(latest.download, { headers: { "User-Agent": `Alta-OS/${version}` }, redirect: "follow", signal: AbortSignal.timeout(30 * 60 * 1000) });
    if (!r.ok || !r.body) throw Object.assign(new Error(`the download answered ${r.status}`), { code: "network" });
    const hash = createHash("sha256");
    let received = 0;
    const count = new Transform({
      transform(chunk, _enc, cb) {
        received += chunk.length;
        if (received > latest.size) return cb(Object.assign(new Error("the download is larger than announced"), { code: "size" }));
        hash.update(chunk);
        set({ progress: { received, total: latest.size } });
        cb(null, chunk);
      },
    });
    await pipeline(Readable.fromWeb(r.body), count, createWriteStream(part, { mode: 0o600 }));
    if (received !== latest.size) throw Object.assign(new Error(`the download has ${received} bytes, not ${latest.size}`), { code: "size" });
    if (hash.digest("hex") !== latest.sha256) throw Object.assign(new Error("the download is not the published file (sha256)"), { code: "digest" });
    renameSync(part, dmg);
    set({ state: "preparing", progress: null });
    try { await unpack({ dmg, dest: stagedApp(latest.version) }); } catch (e) { throw Object.assign(e, { code: e.code ?? "unpack" }); }
    const where = appBundle(root);
    await verify({ app: stagedApp(latest.version), version: latest.version, current: where.bundle && existsSync(where.bundle) ? where.bundle : null });
    rmSync(dmg, { force: true });
    writeFileSync(readyFile(latest.version), JSON.stringify({ version: latest.version, sha256: latest.sha256, at: now().toISOString() }), { mode: 0o600 });
    set({ state: "ready" });
  }

  /** Starts the download of the newer version; answers at once (the page follows `progress`). */
  function download() {
    if (s.state !== "available" && !(s.state === "error" && s.latest)) return Promise.resolve(state());
    const latest = s.latest;
    busy = doDownload(latest).catch(e => {
      rmSync(dirOf(latest.version), { recursive: true, force: true });
      fail(e.code ?? "network", e.message);
    }).finally(() => { busy = null; });
    return Promise.resolve(state());
  }

  /** Replaces the app with the ready one and has the app quit; it opens again on the new version. */
  function install() {
    const st = state();
    if (s.state !== "ready" || !s.latest) throw Object.assign(new Error("no update is ready"), { status: 409 });
    if (!st.canInstall) throw Object.assign(new Error("the app cannot be replaced here"), { status: 409, problem: st.installProblem });
    const { bundle } = appBundle(root);
    const log = join(cacheDir, "update.log");
    const child = spawnFn("/bin/sh", ["-c", SWAP, "alta-update", String(appPid), bundle, stagedApp(s.latest.version), log, openBin, dittoBin], { detached: true, stdio: "ignore" });
    child.unref?.();
    set({ state: "installing", error: null });
    // Still here once the swap gave up: the app did not quit and nothing changed. The update is ready to be asked again.
    setTimeout(() => {
      if (s.state === "installing") set({ state: "ready", error: { code: "no-quit", message: "the app did not quit: nothing changed" } });
    }, quitWithinMs).unref();
    quit();
    return state();
  }

  return { state, check, download, install, tidy, wait: () => busy ?? Promise.resolve() };
}
