// The Mac app's own updates (server/lib/update.mjs): which release is the newest, the download checked against the
// release's size and sha256, the swap program, and the route. A fake releases feed on 127.0.0.1 and a temporary home;
// nothing is fetched from GitHub, no DMG is opened and no app is replaced.
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer, type Server } from "node:http";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { SWAP, appBundle, assetName, compareVersions, createUpdater, latestRelease } from "../server/lib/update.mjs";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";

const DMG = Buffer.from("not a real disk image, only bytes to download");
const sha = (b: Buffer) => createHash("sha256").update(b).digest("hex");

const release = (version: string, more: Record<string, unknown> = {}, asset: Record<string, unknown> = {}) => ({
  tag_name: `v${version}`, draft: false, prerelease: false, html_url: `https://github.com/altasystem-ai/alta/releases/tag/v${version}`,
  published_at: "2026-12-20T10:00:00Z",
  assets: [{ name: assetName(version), size: DMG.length, digest: `sha256:${sha(DMG)}`, browser_download_url: `https://example.invalid/${assetName(version)}`, ...asset }],
  ...more,
});

describe("the newest release of the app", () => {
  it("compares versions by number", () => {
    expect(compareVersions("0.2.10", "0.2.9")).toBe(1);
    expect(compareVersions("0.2.6", "0.2.6")).toBe(0);
    expect(compareVersions("0.9.9", "1.0.0")).toBe(-1);
    expect(() => compareVersions("0.2", "0.2.6")).toThrow();
  });

  it("keeps the published releases tagged v<x.y.z> that carry the DMG and its sha256, and takes the highest", () => {
    const list = [
      { tag_name: "@altasystem/cli@0.9.0", draft: false, prerelease: false, assets: [] },
      release("0.3.1", { draft: true }),
      release("0.3.0", { prerelease: true }),
      release("0.2.9", {}, { digest: null }),
      release("0.2.8", {}, { name: "Alta-OS-0.2.8-x64.dmg" }),
      release("0.2.7"),
      release("0.2.10"),
    ];
    const r = latestRelease(list);
    expect(r?.version).toBe("0.2.10");
    expect(r?.sha256).toBe(sha(DMG));
    expect(r?.url).toBe("https://github.com/altasystem-ai/alta/releases/tag/v0.2.10");
    expect(latestRelease([])).toBeNull();
    expect(latestRelease({ message: "Not Found" })).toBeNull();
  });

  it("links only to the repository's releases page", () => {
    expect(latestRelease([release("0.2.7", { html_url: "https://evil.example/x" })])?.url).toBe("https://github.com/altasystem-ai/alta/releases/tag/v0.2.7");
  });
});

describe("where the app runs from", () => {
  it("replaces only a .app it can write, never from the disk image or a translocated copy", () => {
    expect(appBundle("/Users/x/alta").problem).toBe("not-in-app");
    expect(appBundle("/Volumes/Alta OS/Alta OS.app/Contents/Resources/app")).toEqual({ bundle: "/Volumes/Alta OS/Alta OS.app", problem: "read-only" });
    expect(appBundle("/private/var/folders/x/AppTranslocation/ABC/d/Alta OS.app/Contents/Resources/app").problem).toBe("translocated");
    const dir = mkdtempSync(join(tmpdir(), "alta-update-app-"));
    const app = join(dir, "Alta OS.app");
    mkdirSync(join(app, "Contents", "Resources", "app"), { recursive: true });
    expect(appBundle(join(app, "Contents", "Resources", "app"))).toEqual({ bundle: app, problem: null });
  });
});

// A fake GitHub: the list of releases and the DMG.
let feed: Server;
let base = "";
let releases: unknown[] = [];
let served: Buffer = DMG;
beforeAll(async () => {
  feed = createServer((req, res) => {
    if (req.url === "/releases") return res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(releases));
    if (req.url?.startsWith("/dl/")) return res.writeHead(200, { "Content-Length": served.length }).end(served);
    res.writeHead(404).end();
  });
  await new Promise<void>(r => feed.listen(0, "127.0.0.1", () => r()));
  base = `http://127.0.0.1:${(feed.address() as { port: number }).port}`;
});
afterAll(() => new Promise<void>(r => feed.close(() => r())));

const withDownload = (version: string) => release(version, {}, { browser_download_url: `https://fake/${assetName(version)}` });
// The updater fetches https://… for the DMG: the test's fetch sends it to the fake server instead.
const fakeFetch: typeof fetch = (u, init) => fetch(String(u).replace("https://fake/", `${base}/dl/`), init);

function updater(more: Record<string, unknown> = {}) {
  const home = mkdtempSync(join(tmpdir(), "alta-update-"));
  const app = join(home, "Applications", "Alta OS.app");
  mkdirSync(join(app, "Contents", "Resources", "app"), { recursive: true });
  const calls: { unpack: unknown[]; verify: unknown[]; spawn: unknown[][]; quit: number } = { unpack: [], verify: [], spawn: [], quit: 0 };
  const u = createUpdater({
    version: "0.2.6", feed: `${base}/releases`, cacheDir: join(home, "cache"), root: join(app, "Contents", "Resources", "app"),
    fetchFn: fakeFetch,
    unpack: async (o: { dmg: string; dest: string }) => { calls.unpack.push(o); expect(readFileSync(o.dmg)).toEqual(DMG); mkdirSync(join(o.dest, "Contents"), { recursive: true }); },
    verify: async (o: unknown) => { calls.verify.push(o); },
    spawnFn: ((...a: unknown[]) => { calls.spawn.push(a); return { unref() {} }; }) as never,
    quit: () => { calls.quit++; }, appPid: 4242,
    ...more,
  });
  return { u, home, app, calls };
}

describe("an update, from the check to the swap", () => {
  afterEach(() => { served = DMG; });

  it("says up to date when nothing newer is published", async () => {
    releases = [withDownload("0.2.6"), withDownload("0.2.5")];
    const { u } = updater();
    const s = await u.check();
    expect(s.state).toBe("idle");
    expect(s.latest).toBeNull();
    expect(s.checkedAt).toBeTruthy();
  });

  it("finds the newer version, downloads it, checks it, and swaps the app after the press", async () => {
    releases = [withDownload("0.2.7")];
    const { u, app, home, calls } = updater();
    expect((await u.check()).state).toBe("available");
    expect(u.state().latest?.version).toBe("0.2.7");
    await u.download();
    await u.wait();
    const s = u.state();
    expect(s.state, JSON.stringify(s.error)).toBe("ready");
    expect(s.canInstall).toBe(true);
    expect(calls.unpack).toHaveLength(1);
    expect(calls.verify[0]).toMatchObject({ version: "0.2.7", current: app });
    // the DMG is gone once its app is out; the app waits in the cache with its mark
    const staged = join(home, "cache", "0.2.7", "Alta OS.app");
    expect(existsSync(staged)).toBe(true);
    expect(existsSync(join(home, "cache", "0.2.7", assetName("0.2.7")))).toBe(false);
    // a later check (or a new start) finds it ready
    expect((await u.check()).state).toBe("ready");
    const after = u.install();
    expect(after.state).toBe("installing");
    expect(calls.quit).toBe(1);
    const [file, args, opts] = calls.spawn[0] as [string, string[], { detached: boolean }];
    expect(file).toBe("/bin/sh");
    expect(args.slice(0, 3)).toEqual(["-c", SWAP, "alta-update"]);
    expect(args.slice(3, 6)).toEqual(["4242", app, staged]);
    expect(opts.detached).toBe(true);
  });

  it("an app that did not quit: the update is ready again and says so, and the next press starts the swap again", async () => {
    releases = [withDownload("0.2.7")];
    const { u, calls } = updater({ quitWithinMs: 20 });
    await u.check();
    await u.download();
    await u.wait();
    expect(u.install().state).toBe("installing");
    await expect.poll(() => u.state().state).toBe("ready");
    expect(u.state()).toMatchObject({ canInstall: true, error: { code: "no-quit" } });
    expect(u.install()).toMatchObject({ state: "installing", error: null });
    expect(calls.spawn).toHaveLength(2);
    expect(calls.quit).toBe(2);
  });

  it("refuses a download whose sha256 is not the published one, and keeps nothing of it", async () => {
    releases = [withDownload("0.2.7")];
    served = Buffer.from(DMG.toString().replace("real", "fake"));
    const { u, home, calls } = updater();
    await u.check();
    await u.download();
    await u.wait();
    const s = u.state();
    expect(s.state).toBe("error");
    expect(s.error?.code).toBe("digest");
    expect(calls.unpack).toHaveLength(0);
    expect(existsSync(join(home, "cache", "0.2.7"))).toBe(false);
    expect(() => u.install()).toThrow(/no update is ready/);
  });

  it("refuses a download larger than announced", async () => {
    releases = [withDownload("0.2.7")];
    served = Buffer.concat([DMG, Buffer.from("more")]);
    const { u } = updater();
    await u.check();
    await u.download();
    await u.wait();
    expect(u.state().error?.code).toBe("size");
  });

  it("refuses an app that fails the checks", async () => {
    releases = [withDownload("0.2.7")];
    const { u, home } = updater({ verify: async () => { throw Object.assign(new Error("the downloaded app is not Alta OS"), { code: "verify" }); } });
    await u.check();
    await u.download();
    await u.wait();
    expect(u.state().error).toMatchObject({ code: "verify" });
    expect(existsSync(join(home, "cache", "0.2.7"))).toBe(false);
  });

  it("does not install when the app cannot be replaced, and says why", async () => {
    releases = [withDownload("0.2.7")];
    const { u, calls } = updater({ root: "/Volumes/Alta OS/Alta OS.app/Contents/Resources/app" });
    await u.check();
    await u.download();
    await u.wait();
    const s = u.state();
    expect(s.state).toBe("ready");
    expect(s.canInstall).toBe(false);
    expect(s.installProblem).toBe("read-only");
    expect(() => u.install()).toThrow();
    expect(calls.spawn).toHaveLength(0);
    expect(calls.quit).toBe(0);
  });

  it("says when GitHub cannot be read", async () => {
    const { u } = updater({ feed: `${base}/nothing-here` });
    const s = await u.check();
    expect(s.state).toBe("error");
    expect(s.error?.code).toBe("network");
  });

  it("a check of the server's own that fails says nothing; the one a person asked for says it, joined or not", async () => {
    releases = [withDownload("0.2.7")];
    let down = true;
    const { u } = updater({ fetchFn: (async (x: string, init?: RequestInit) => { if (down) throw new Error("offline"); return fakeFetch(x, init); }) as typeof fetch });
    expect(await u.check({ own: true })).toMatchObject({ state: "idle", error: null, checkedAt: null });
    // A press while the server's own check runs: one check, whose failure is said.
    const [, pressed] = await Promise.all([u.check({ own: true }), u.check()]);
    expect(pressed).toMatchObject({ state: "error", error: { code: "network" } });
    // What a press was told stays until a check succeeds.
    expect(await u.check({ own: true })).toMatchObject({ state: "error", error: { code: "network" } });
    down = false;
    expect(await u.check({ own: true })).toMatchObject({ state: "available", error: null });
    down = true;
    // Two checks at once keep the version already found.
    await Promise.all([u.check(), u.check()]);
    expect(u.state()).toMatchObject({ state: "available", latest: { version: "0.2.7" } });
  });

  it("removes the downloads of versions that are not newer", () => {
    const { u, home } = updater();
    for (const v of ["0.2.5", "0.2.6", "0.2.7"]) { mkdirSync(join(home, "cache", v), { recursive: true }); writeFileSync(join(home, "cache", v, "ready.json"), "{}"); }
    mkdirSync(join(home, "cache", "0.2.8"), { recursive: true }); // never finished
    u.tidy();
    expect(["0.2.5", "0.2.6", "0.2.7", "0.2.8"].filter(v => existsSync(join(home, "cache", v)))).toEqual(["0.2.7"]);
  });

  it("is off when turned off", async () => {
    const { u } = updater({ enabled: false });
    expect((await u.check()).state).toBe("off");
  });
});

describe("the swap program", () => {
  // The app is a folder; `ditto` is a copy (cp -R), or a copy that fails; `open` writes where it was asked to open.
  function stage(dittoOk: boolean) {
    const d = mkdtempSync(join(tmpdir(), "alta-swap-"));
    const target = join(d, "Alta OS.app"), next = join(d, "new", "Alta OS.app");
    mkdirSync(target); writeFileSync(join(target, "version"), "0.2.6");
    mkdirSync(next, { recursive: true }); writeFileSync(join(next, "version"), "0.2.7");
    const ditto = join(d, "ditto"), open = join(d, "open");
    writeFileSync(ditto, dittoOk ? '#!/bin/sh\nexec cp -R "$1" "$2"\n' : "#!/bin/sh\nexit 1\n");
    writeFileSync(open, `#!/bin/sh\necho "$1" > "${join(d, "opened")}"\n`);
    chmodSync(ditto, 0o755); chmodSync(open, 0o755);
    return { d, target, next, ditto, open, log: join(d, "update.log") };
  }
  const swap = (s: ReturnType<typeof stage>, pid: number) => new Promise<number | null>(resolve => {
    const p = spawn("/bin/sh", ["-c", SWAP, "alta-update", String(pid), s.target, s.next, s.log, s.open, s.ditto], { stdio: "ignore" });
    p.on("exit", resolve);
  });
  const quitting = () => spawn("/bin/sh", ["-c", "sleep 0.3"], { stdio: "ignore" });

  it("waits for the app to quit, puts the new app in place and opens it", async () => {
    const s = stage(true);
    const app = quitting();
    expect(await swap(s, app.pid!)).toBe(0);
    expect(app.exitCode).not.toBeNull();
    expect(readFileSync(join(s.target, "version"), "utf8")).toBe("0.2.7");
    expect(existsSync(`${s.target}.update-old`)).toBe(false);
    expect(existsSync(s.next)).toBe(false);
    expect(readFileSync(join(s.d, "opened"), "utf8").trim()).toBe(s.target);
    expect(readFileSync(s.log, "utf8")).toContain("the app is replaced");
  });

  it("puts the old app back when the new one cannot be put in place, and opens it", async () => {
    const s = stage(false);
    expect(await swap(s, quitting().pid!)).toBe(0);
    expect(readFileSync(join(s.target, "version"), "utf8")).toBe("0.2.6");
    expect(existsSync(`${s.target}.update-old`)).toBe(false);
    expect(readFileSync(join(s.d, "opened"), "utf8").trim()).toBe(s.target);
    expect(readFileSync(s.log, "utf8")).toContain("the old one is back");
  });
});

describe("the route", { timeout: 20_000 }, () => {
  let srv: Running | null = null;
  afterEach(() => { srv?.stop(); srv = null; });
  const get = (path: string) => fetch(`${srv!.base}${path}`, { headers: { "X-Alta-Token": "test-token" } }).then(r => r.json());
  const post = (path: string) => fetch(`${srv!.base}${path}`, { method: "POST", headers: { "X-Alta-Token": "test-token", "Content-Type": "application/json", Origin: srv!.base }, body: "{}" });

  it("is off outside the built app", async () => {
    const e = sandboxEnv();
    srv = await launchServer(["--demo"], { env: e, home: e.ALTA_USER_HOME });
    expect(await get("/api/update")).toMatchObject({ state: "off", canInstall: false });
    expect((await (await post("/api/update/check")).json()).state).toBe("off");
  });

  it("checks the feed it is given, and refuses to install without the Mac app", async () => {
    releases = [withDownload("99.0.0")];
    const e = sandboxEnv(undefined, { ALTA_UPDATE_FEED: `${base}/releases` });
    srv = await launchServer(["--demo"], { env: e, home: e.ALTA_USER_HOME });
    const s = await (await post("/api/update/check")).json();
    expect(s).toMatchObject({ state: "available", latest: { version: "99.0.0" }, canInstall: false });
    const r = await post("/api/update/install");
    expect(r.status).toBe(409);
  });
});
