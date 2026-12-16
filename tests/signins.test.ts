// The sign-ins of a machine (RFC 0038): their state, the connections that list them, the rule that checks them, the
// readings the server keeps, and the agent's browser profile read without a secret (runtimes/openclaw/lib/browser.mjs).
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { BROWSER_SITE } from "../core/steps/checks";
import { EXPIRING_DAYS, signinKey, signinState, signinsProblems, withSignins, type SigninRelease } from "../core/system/signins";
import type { SystemConnection } from "../core/system/connections";

const lib = await import("../runtimes/openclaw/lib/browser.mjs" as any);
const server = await import("../server/system/signins.mjs" as any);

const NOW = "2026-12-16T12:00:00.000Z";
const days = (n: number) => new Date(Date.parse(NOW) + n * 86400000).toISOString();
const tmp: string[] = [];
const dir = () => { const d = mkdtempSync(join(tmpdir(), "alta-signins-")); tmp.push(d); return d; };
afterAll(() => { for (const d of tmp) rmSync(d, { recursive: true, force: true }); });

describe("a sign-in's state", () => {
  it("a passing proof is ok, or expiring/expired by its session's end", () => {
    const pass = { status: "pass" as const, readAt: NOW };
    expect(signinState({ reading: pass, done: true, now: NOW })).toBe("ok");
    expect(signinState({ reading: pass, done: true, expires: days(30), now: NOW })).toBe("ok");
    expect(signinState({ reading: pass, done: true, expires: days(EXPIRING_DAYS - 1), now: NOW })).toBe("expiring");
    expect(signinState({ reading: pass, done: true, expires: days(-1), now: NOW })).toBe("expired");
  });
  it("a failing proof is expired once it was done, else missing; no reading falls back on what is known", () => {
    const fail = { status: "fail" as const, readAt: NOW };
    expect(signinState({ reading: fail, done: true, now: NOW })).toBe("expired");
    expect(signinState({ reading: fail, done: false, now: NOW })).toBe("missing");
    expect(signinState({ done: true, now: NOW })).toBe("unknown");
    expect(signinState({ done: false, now: NOW })).toBe("missing");
    expect(signinState({ done: true, expires: days(2), now: NOW })).toBe("expiring");
  });
  it("the runtime's 'soon' and the site pattern are the core's", () => {
    expect(lib.SOON_DAYS).toBe(EXPIRING_DAYS);
    expect(lib.SITE.source).toBe(BROWSER_SITE.source);
  });
});

const row = (id: string, x: Partial<SystemConnection>): SystemConnection =>
  ({ id, kind: "source", title: { en: id, fr: id }, directions: { can: [], uses: [] }, status: "connected", from: "owner", usedBy: [], ...x }) as SystemConnection;

describe("the connections that list them", () => {
  const google: SigninRelease = { chart: "google", space: "machine", connector: true, title: { en: "Google", fr: "Google" }, bindings: {}, sites: [],
    signins: [{ id: "google", use: "connector.connect", args: { id: "google" }, proof: { type: "account", id: "google" } }] };
  const mm: SigninRelease = { chart: "marketing-machine", space: "bakery", bindings: { mind: "claude", browser: "agent-chrome" },
    signins: [{ id: "search-console", use: "connector.connect", args: { id: "google", services: "search-console-analytics" } }],
    sites: [{ need: "browser", sites: ["www.instagram.com", "www.linkedin.com"] }] };
  const rows = [
    row("provider/claude", { kind: "account", provider: "claude" }), row("chart/google", { chart: "google", title: { en: "Google", fr: "Google" } }),
    row("sites/bakery", { space: "bakery" }), row("provider/openai", { kind: "account", provider: "openai", status: "available" }),
  ];
  const readings = {
    [signinKey(mm, "signin-need-claude")]: { status: "pass" as const, readAt: NOW, since: days(-3) },
    [signinKey(google, "signin-google")]: { status: "fail" as const, readAt: NOW },
    [signinKey(mm, "signin-need-browser-site-1")]: { status: "pass" as const, readAt: NOW, since: days(-10), expires: days(3) },
  };
  const out = withSignins(rows, { releases: [google, mm], readings, now: NOW,
    spaces: [{ id: "bakery", sites: [{ host: "www.linkedin.com", at: days(-60), expires: days(-1) }] }] });
  const by = Object.fromEntries(out.map(r => [r.id, r.signins]));

  it("a provider lists its sign-in through the first instance bound to it", () => {
    expect(by["provider/claude"]).toEqual([{ id: "signin-need-claude", title: { en: "Claude", fr: "Claude" }, state: "ok", at: days(-3), readAt: NOW,
      renew: { chart: "marketing-machine", space: "bakery", step: "signin-need-claude" } }]);
    expect(by["provider/openai"]).toBeUndefined();
  });
  it("a connector lists its own sign-in and the services other charts ask of it", () => {
    expect(by["chart/google"]!.map(s => [s.id, s.title.en, s.state, s.renew!.chart])).toEqual([
      ["signin-google", "Google", "missing", "google"],
      ["signin-search-console", "Google: Search Console and Analytics", "missing", "marketing-machine"],
    ]);
    expect(by["chart/google"]![1].title.fr).toBe("Google : Search Console et Analytics");
  });
  it("a space's sites list one sign-in per site, from the proof or the space's record", () => {
    expect(by["sites/bakery"]!.map(s => [s.title.en, s.state, s.expires])).toEqual([
      ["www.instagram.com", "expiring", days(3)], ["www.linkedin.com", "expired", days(-1)],
    ]);
  });
  it("the rows pass the rule, and a broken list does not", () => {
    const instances = new Set(["machine/google", "bakery/marketing-machine"]);
    for (const r of out) if (r.signins) expect(signinsProblems(r.signins, "c", { instances })).toEqual([]);
    expect(signinsProblems([], "c", { instances })).toHaveLength(1);
    const bad = signinsProblems([{ id: "x", title: { en: "a" }, state: "fine", at: "yesterday", renew: { chart: "nope", space: "bakery", step: "x" }, extra: 1 }], "c", { instances });
    expect(bad.map(p => p.field)).toEqual(["c[0].extra", "c[0].id", "c[0].title", "c[0].state", "c[0].at", "c[0].renew"]);
  });
});

describe("what an instance keeps, wherever it is installed", () => {
  it("a chart of the machine scope keeps its sites in default", () => {
    const digest: SigninRelease = { chart: "people-digest", space: "machine", bindings: { browser: "agent-chrome" }, signins: [], sites: [{ need: "browser", sites: ["www.facebook.com"] }] };
    const [r] = withSignins([row("sites/default", { space: "default" })], { releases: [digest], readings: {}, now: NOW, spaces: [{ id: "default" }] });
    expect(r.signins!.map(s => [s.title.en, s.state, s.renew!.space])).toEqual([["www.facebook.com", "missing", "machine"]]);
  });
  it("a channel that goes to a group of the space lists no DM pairing", () => {
    const lead = (talk?: Record<string, string>): SigninRelease => ({ chart: "team-lead", space: "atelier", bindings: { channel: "telegram" }, ...(talk ? { talk } : {}), signins: [], sites: [] });
    const ids = (r: SigninRelease) => withSignins([row("provider/telegram", { kind: "channel", provider: "telegram" })], { releases: [r], readings: {}, now: NOW, spaces: [] })[0].signins!.map(s => s.id);
    expect(ids(lead())).toEqual(["signin-need-telegram", "signin-need-telegram-pair"]);
    expect(ids(lead({ channel: "main" }))).toEqual(["signin-need-telegram"]);
  });
});

describe("the readings the server keeps", () => {
  const chart = { chart: "social", version: "1.0.0", needs: { browser: { kind: "browser", sites: ["www.instagram.com"] } } };
  const rel = (space: string) => ({ raw: chart, chosen: {}, record: { chart: "social", space, bindings: { browser: "agent-chrome" } } });

  it("reads each check once, keeps the reading 30 minutes, and an unverifiable reading keeps what was known", async () => {
    const home = dir();
    const asked: unknown[] = [];
    let answer: any = { status: "pass", expires: days(20) };
    const check = async (k: unknown, env: any) => { asked.push([k, env.space]); return answer; };
    const t0 = Date.parse(NOW);
    const first = await server.readSignins([rel("bakery")], { now: t0, check, home });
    const key = "bakery/social#signin-need-browser-site-1";
    expect(first[key]).toEqual({ status: "pass", readAt: NOW, since: NOW, expires: days(20) });
    expect(asked).toEqual([[{ type: "browser", site: "www.instagram.com" }, "bakery"]]);
    expect(statSync(server.signinsPath(home)).mode & 0o777).toBe(0o600);
    // Not stale yet: no read.
    await server.readSignins([rel("bakery")], { now: t0 + 60000, check, home });
    expect(asked).toHaveLength(1);
    // Asked by the owner: read again; unverifiable keeps the pass, with its first `since`.
    answer = { status: "unverifiable" };
    const again = await server.readSignins([rel("bakery")], { now: t0 + 120000, force: true, check, home });
    expect(again[key]).toMatchObject({ status: "pass", since: NOW, expires: days(20) });
    expect(asked).toHaveLength(2);
    // A fail is kept with its own `since`; a sign-in no longer on the machine is dropped.
    answer = { status: "fail" };
    const lost = await server.readSignins([rel("bakery")], { now: t0 + 180000, force: true, check, home });
    expect(lost[key]).toMatchObject({ status: "fail", since: new Date(t0 + 180000).toISOString() });
    expect(await server.readSignins([], { now: t0 + 240000, force: true, check, home })).toEqual({});
    expect(JSON.parse(readFileSync(server.signinsPath(home), "utf8"))).toEqual({ readings: {} });
  });
});

describe("the agent's browser profile (OpenClaw)", () => {
  it("Chrome's time, the host keys, the SQL (only three columns, never a name or a value)", () => {
    expect(lib.chromeTimeMs("0")).toBeNull();
    expect(lib.chromeTimeMs(String((Date.parse(NOW) + 11644473600000) * 1000))).toBe(Date.parse(NOW));
    expect(lib.hostKeys("www.instagram.com")).toEqual(["www.instagram.com", ".www.instagram.com", "instagram.com", ".instagram.com"]);
    const sql = lib.sessionSql("www.instagram.com", Date.parse(NOW));
    expect(sql).toMatch(/^select count\(\*\), max\(expires_utc\) from cookies where is_persistent = 1/);
    expect(sql).not.toMatch(/\bname\b|\bvalue\b|encrypted/);
    for (const bad of ["x'; drop table cookies; --", "localhost", "a b.com", "HTTP://x.com"]) expect(() => lib.sessionSql(bad, 0)).toThrow();
  });

  it("the window's argv opens the profile on one site, with the keychain OpenClaw chose, never a debugging port", () => {
    const d = dir();
    expect(lib.mockKeychain(d)).toBe(false);
    writeFileSync(join(d, "Local State"), JSON.stringify({ profile: { info_cache: { Default: { openclaw_mock_keychain: true } } } }));
    expect(lib.mockKeychain(d)).toBe(true);
    const argv = lib.chromeArgv(d, "www.linkedin.com", true);
    expect(argv).toContain("--use-mock-keychain");
    expect(argv.at(-1)).toBe("https://www.linkedin.com/");
    expect(argv.join(" ")).not.toMatch(/remote-debugging/);
    expect(() => lib.chromeArgv(d, "evil.com --remote-debugging-port=1", false)).toThrow();
  });

  it("the program: the one OpenClaw names when present, else the first Chrome-family browser", () => {
    const has = (xs: string[]) => (p: string) => xs.includes(p);
    expect(lib.browserProgram({ executablePath: "/opt/chrome" }, has(["/opt/chrome"]))).toBe("/opt/chrome");
    expect(lib.browserProgram({ executablePath: "/opt/chrome" }, has([lib.MAC_BROWSERS[1]]))).toBe(lib.MAC_BROWSERS[1]);
    expect(lib.browserProgram({}, has([]))).toBeNull();
  });

  it("sessionOf: none without a profile, the count and the latest expiry read by sqlite3, null when it fails", async () => {
    const home = dir();
    expect(await lib.sessionOf("www.instagram.com", { home, now: Date.parse(NOW) })).toEqual({ kept: 0 });
    const cookies = lib.cookiesFile(lib.userDataDir(home));
    mkdirSync(join(cookies, ".."), { recursive: true });
    writeFileSync(cookies, "");
    const fake = join(dir(), "sqlite3");
    const end = (Date.parse(days(20)) + 11644473600000) * 1000;
    writeFileSync(fake, `#!/bin/sh\n[ "$1" = "-readonly" ] || exit 2\necho "2|${end}"\n`);
    chmodSync(fake, 0o755);
    expect(await lib.sessionOf("www.instagram.com", { home, now: Date.parse(NOW), sqlite: fake })).toEqual({ kept: 2, expires: days(20) });
    writeFileSync(fake, "#!/bin/sh\nexit 1\n");
    expect(await lib.sessionOf("www.instagram.com", { home, now: Date.parse(NOW), sqlite: fake })).toBeNull();
  });
});
