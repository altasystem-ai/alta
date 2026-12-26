// The sign-ins of a machine (RFC 0038): their state, the connections that list them, the rule that checks them, the
// readings the server keeps, and the agent's browser profile read without a secret (runtimes/openclaw/lib/browser.mjs).
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { BROWSER_SITE } from "../core/steps/checks";
import { EXPIRING_DAYS, accountSigninKey, accountSignedIn, channelHeld, channelSignins, channelToPair, signinKey, signinState, signinsProblems, withSignins, type SigninRelease } from "../core/system/signins";
import { connectionRows, type SystemConnection } from "../core/system/connections";
import { PROVIDERS, providerConnection } from "../core/charts/needs";
import { connectionRow } from "../packages/ui-core/src/flows/connections";

// Loaded by Node itself: the bundler of the tests does not know this built-in module.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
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
    [accountSigninKey("claude", "signin-need-claude")]: { status: "pass" as const, readAt: NOW, since: days(-3) },
    [signinKey(google, "signin-google")]: { status: "fail" as const, readAt: NOW },
    [signinKey(mm, "signin-need-browser-site-1")]: { status: "pass" as const, readAt: NOW, since: days(-10), expires: days(3) },
  };
  const out = withSignins(rows, { releases: [google, mm], readings, now: NOW,
    spaces: [{ id: "bakery", sites: [{ host: "www.linkedin.com", at: days(-60), expires: days(-1) }] }] });
  const by = Object.fromEntries(out.map(r => [r.id, r.signins]));

  it("an account lists its sign-in once for the machine, its action played alone, connected or not", () => {
    expect(by["provider/claude"]).toEqual([{ id: "signin-need-claude", title: { en: "Claude", fr: "Claude" }, state: "ok", at: days(-3), readAt: NOW,
      renew: { use: "signin.cli", args: { tool: "claude", flow: "link-code", hosts: "claude.ai,claude.com,platform.claude.com" } } }]);
    expect(by["provider/openai"]).toEqual([{ id: "signin-need-openai", title: { en: "OpenAI API", fr: "API OpenAI" }, state: "missing",
      renew: { use: "signin.cli", args: { tool: "openai", flow: "secret" } } }]);
  });
  it("a connector lists its own sign-in and the services other charts ask of it, each action played alone", () => {
    expect(by["chart/google"]!.map(s => [s.id, s.title.en, s.state, s.renew])).toEqual([
      ["signin-google", "Google", "missing", { use: "connector.connect", args: { id: "google" } }],
      ["signin-search-console", "Google: Search Console and Analytics", "missing", { use: "connector.connect", args: { id: "google", services: "search-console-analytics" } }],
    ]);
    expect(by["chart/google"]![1].title.fr).toBe("Google : Search Console et Analytics");
  });
  it("a connector is used for what its account allowed, never for all its chart could do", async () => {
    const directions = { can: ["read" as const, "send" as const], uses: ["read" as const, "send" as const] };
    const at = (reading?: object) => withSignins([row("chart/google", { chart: "google", directions })], { releases: [google], readings: reading ? { [signinKey(google, "signin-google")]: { readAt: NOW, ...reading } as never } : {}, now: NOW, spaces: [] })[0];
    expect(at({ status: "pass", grants: ["read"] }).directions).toEqual({ can: ["read", "send"], uses: ["read"] });
    expect(at({ status: "pass", grants: ["read", "send"] }).directions.uses).toEqual(["read", "send"]);
    expect(at({ status: "fail" }).directions.uses).toEqual([]);
    expect(at().directions.uses).toEqual([]);
    // The page shows what it is used for, not what it could be.
    expect(connectionRow({ ...at({ status: "pass", grants: ["read"] }), status: "connected" } as never, { todo: [], releases: [], spaces: [] } as never, [] as never).directions).toEqual([{ dir: "read", used: true }]);
    // A chart whose sign-in is no account's (the tablet's) keeps what it declares.
    const tablet: SigninRelease = { ...google, chart: "remarkable", signins: [{ id: "remarkable", use: "signin.cli", args: { tool: "remarkable" }, proof: { type: "signin", tool: "remarkable" } }] };
    expect(withSignins([row("chart/remarkable", { chart: "remarkable", directions })], { releases: [tablet], readings: {}, now: NOW, spaces: [] })[0].directions.uses).toEqual(["read", "send"]);
    // The reading keeps what the check says, in the closed words only.
    const kept = await server.readSignins([], { now: Date.parse(NOW), home: dir(), carries: () => true, check: async () => ({ status: "pass", grants: ["read", "unknown"] }) });
    expect(Object.values(kept).every((x: any) => JSON.stringify(x.grants) === '["read"]')).toBe(true);
  });
  it("a space's sites list one sign-in per site, from the proof or the space's record, each with its browser.signin", () => {
    expect(by["sites/bakery"]!.map(s => [s.title.en, s.state, s.expires, s.renew])).toEqual([
      ["www.instagram.com", "expiring", days(3), { use: "browser.signin", args: { site: "www.instagram.com", space: "bakery" } }],
      ["www.linkedin.com", "expired", days(-1), { use: "browser.signin", args: { site: "www.linkedin.com", space: "bakery" } }],
    ]);
  });
  it("a chart in two spaces asking the same service of a connector lists it once", () => {
    const mm2: SigninRelease = { ...mm, space: "studio" };
    const [g] = withSignins([row("chart/google", { chart: "google", title: { en: "Google", fr: "Google" } })], { releases: [google, mm, mm2], readings: {}, now: NOW, spaces: [] });
    expect(g.signins!.map(s => s.id)).toEqual(["signin-google", "signin-search-console"]);
  });
  it("the rows pass the rule, and a broken list does not", () => {
    for (const r of out) if (r.signins) expect(signinsProblems(r.signins, "c")).toEqual([]);
    expect(signinsProblems([], "c")).toHaveLength(1);
    const bad = signinsProblems([{ id: "x", title: { en: "a" }, state: "fine", at: "yesterday", renew: { chart: "nope", space: "bakery", step: "x" }, extra: 1 }], "c");
    expect(bad.map(p => p.field)).toEqual(["c[0].extra", "c[0].id", "c[0].title", "c[0].state", "c[0].at", "c[0].renew"]);
  });
});

describe("what an instance keeps, wherever it is installed", () => {
  it("a chart of the machine scope keeps its sites in default", () => {
    const digest: SigninRelease = { chart: "people-digest", space: "machine", bindings: { browser: "agent-chrome" }, signins: [], sites: [{ need: "browser", sites: ["www.facebook.com"] }] };
    const [r] = withSignins([row("sites/default", { space: "default" })], { releases: [digest], readings: {}, now: NOW, spaces: [{ id: "default" }] });
    expect(r.signins!.map(s => [s.title.en, s.state, s.renew])).toEqual([["www.facebook.com", "missing", { use: "browser.signin", args: { site: "www.facebook.com" } }]]);
  });
  it("a channel that goes to a group of the space lists no DM pairing", () => {
    const lead = (talk?: Record<string, string>): SigninRelease => ({ chart: "team-lead", space: "atelier", bindings: { channel: "telegram" }, ...(talk ? { talk } : {}), signins: [], sites: [] });
    const list = (r: SigninRelease) => withSignins([row("provider/telegram", { kind: "channel", provider: "telegram" })], { releases: [r], readings: {}, now: NOW, spaces: [] })[0].signins!;
    expect(list(lead()).map(s => s.id)).toEqual(["signin-need-telegram", "signin-need-telegram-pair"]);
    expect(list(lead({ channel: "main" })).map(s => s.id)).toEqual(["signin-need-telegram"]);
    // A channel is signed in again on its own page: no action here.
    expect(list(lead()).every(s => s.renew === undefined)).toBe(true);
  });
  it("a channel chosen whose sign-in was read and never done is missing, not broken; one that passes keeps its health", () => {
    const lead: SigninRelease = { chart: "team-lead", space: "atelier", bindings: { channel: "telegram" }, signins: [], sites: [] };
    const tg = row("provider/telegram", { kind: "channel", provider: "telegram", health: "degraded", reason: "ProofFails" });
    const read = (status: "pass" | "fail") => withSignins([tg], { releases: [lead], readings: { [signinKey(lead, "signin-need-telegram")]: { status, readAt: NOW } }, now: NOW, spaces: [] })[0];
    expect([read("fail").health, read("fail").reason]).toEqual(["missing", "SigninMissing"]);
    expect([read("pass").health, read("pass").reason]).toEqual(["degraded", "ProofFails"]);
    // Not read yet: nothing is said of it.
    expect(withSignins([tg], { releases: [lead], readings: {}, now: NOW, spaces: [] })[0].health).toBe("degraded");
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
    const none = () => false;
    const first = await server.readSignins([rel("bakery")], { now: t0, check, home, carries: none });
    const key = "bakery/social#signin-need-browser-site-1";
    expect(first[key]).toEqual({ status: "pass", readAt: NOW, since: NOW, expires: days(20) });
    expect(asked).toEqual([[{ type: "browser", site: "www.instagram.com" }, "bakery"]]);
    expect(statSync(server.signinsPath(home)).mode & 0o777).toBe(0o600);
    // Not stale yet: no read.
    await server.readSignins([rel("bakery")], { now: t0 + 60000, check, home, carries: none });
    expect(asked).toHaveLength(1);
    // Asked by the owner: read again; unverifiable keeps the pass, with its first `since`.
    answer = { status: "unverifiable" };
    const again = await server.readSignins([rel("bakery")], { now: t0 + 120000, force: true, check, home, carries: none });
    expect(again[key]).toMatchObject({ status: "pass", since: NOW, expires: days(20) });
    expect(asked).toHaveLength(2);
    // A fail is kept with its own `since`; a sign-in no longer on the machine is dropped.
    answer = { status: "fail" };
    const lost = await server.readSignins([rel("bakery")], { now: t0 + 180000, force: true, check, home, carries: none });
    expect(lost[key]).toMatchObject({ status: "fail", since: new Date(t0 + 180000).toISOString() });
    expect(await server.readSignins([], { now: t0 + 240000, force: true, check, home, carries: none })).toEqual({});
    expect(JSON.parse(readFileSync(server.signinsPath(home), "utf8"))).toEqual({ readings: {} });
  });
});

describe("every account is read once for the machine, used or not", () => {
  it("each account's sign-in proof is a target of its own; a part of the machine has none", async () => {
    const home = dir();
    const asked: string[] = [];
    const got = await server.readSignins([], { now: Date.parse(NOW), home, check: async (k: any) => { asked.push(k.tool); return { status: k.tool === "claude" ? "pass" : "fail" }; } });
    const accounts = PROVIDERS.filter(p => providerConnection(p.id) === "account");
    for (const p of accounts) for (const s of p.signins) expect(got[accountSigninKey(p.id, `signin-${s.id}`)]).toBeDefined();
    expect(Object.keys(got).some(k => k.startsWith("provider/ollama") || k.startsWith("provider/postgres-own"))).toBe(false);
    expect(accountSignedIn("claude", got)).toBe(true);
    expect(accountSignedIn("codex", got)).toBe(false);
    // One check per tool: the OpenAI key is asked once for its three uses.
    expect(asked.filter(x => x === "openai")).toHaveLength(1);
  });
});

describe("a renewal dates the sign-in from when it ended", () => {
  it("two readings that overlap: the slow one, begun before a sign-in, never writes over what was read after it", async () => {
    const home = mkdtempSync(join(tmpdir(), "signins-overlap-")), t0 = Date.parse(NOW);
    let signed = false, go = () => {};
    const held = new Promise<void>(r => { go = r; });
    // The first reading saw Voyage AI not signed in, and still waits for another program.
    const slow = server.readSignins([], { now: t0, home, check: async (k: any) => { const was = signed; await held; return { status: was ? "pass" : "fail" }; } });
    signed = true;
    const after = await server.readSignins([], { now: t0 + 1000, force: true, home, check: async () => ({ status: "pass" }) });
    go();
    expect(await slow).toEqual(after);
    expect(Object.values(server.storedReadings(home)).map((r: any) => r.status)).not.toContain("fail");
  });

  it("a sign-in run that ended well moves `since` of its account, even when it was already signed in", async () => {
    // Seen on a Mac: Claude renewed, its keychain item rewritten, Accounts still said "Connected since Dec 16".
    const home = dir();
    const check = async (k: any) => ({ status: k.tool === "claude" ? "pass" : "fail" });
    const t0 = Date.parse(NOW);
    const key = accountSigninKey("claude", "signin-need-claude");
    const first = await server.readSignins([], { now: t0, home, check });
    expect(first[key]).toMatchObject({ status: "pass", since: NOW });
    // Read again, nothing renewed: the same `since`.
    expect((await server.readSignins([], { now: t0 + 60_000, force: true, home, check }))[key].since).toBe(NOW);
    // Renewed: the run's end is the new `since`; another tool's run says nothing of Claude.
    const renewed = new Date(t0 + 120_000).toISOString();
    server.noteSignedIn("signin.cli", { tool: "claude", flow: "link-code" }, { now: t0 + 120_000, home });
    server.noteSignedIn("signin.cli", { tool: "codex", flow: "device-code" }, { now: t0 + 130_000, home });
    server.noteSignedIn("pkg.install", { pkg: "claude" }, { now: t0 + 140_000, home });
    const after = await server.readSignins([], { now: t0 + 180_000, force: true, home, check });
    expect(after[key]).toMatchObject({ status: "pass", since: renewed });
    expect(after[accountSigninKey("codex", "signin-need-codex")].status).toBe("fail");
    // Read once more: the date stays the renewal's.
    expect((await server.readSignins([], { now: t0 + 240_000, force: true, home, check }))[key].since).toBe(renewed);
    expect(server.signedProofOf("connector.connect", { id: "google" })).toEqual({ type: "account", service: "google" });
    expect(server.signedProofOf("pkg.install", { pkg: "claude" })).toBeNull();
  });
  it("a channel connected is read again at once, not 30 minutes later; a reading going on meanwhile does not hide it", async () => {
    const home = dir(), t0 = Date.parse(NOW);
    const key = accountSigninKey("telegram", "signin-need-telegram");
    let connected = false, reads = 0, during = () => {};
    const check = async (k: any) => { if (k.type !== "channel" || k.id !== "telegram" || k.state === "paired") return { status: "fail" }; reads++; const was = connected; during(); return { status: was ? "pass" : "fail" }; };
    const read = (s: number) => server.readSignins([], { now: t0 + s * 1000, home, check });
    expect((await read(0))[key].status).toBe("fail");
    await read(60);
    expect(reads).toBe(1);
    connected = true;
    server.noteSignedIn("pkg.install", { pkg: "jq" }, { now: t0 + 90_000, home });
    expect((await read(100))[key].status).toBe("fail");
    server.noteSignedIn("channel.connect", { channel: "telegram" }, { now: t0 + 120_000, home });
    expect((await read(121))[key].status).toBe("pass");
    await read(180);
    expect(reads).toBe(2);
    // The run ends while the proofs are read: they are read once more.
    during = () => { during = () => {}; server.noteSignedIn("channel.group", {}, { now: t0 + 4_001_000, home }); };
    await read(4000);
    await read(4002);
    expect(reads).toBe(4);
  });
  it("the runtime linked or changed: every channel is read again at once, and again while it does not answer yet", async () => {
    const home = dir(), t0 = Date.parse(NOW), key = accountSigninKey("whatsapp", "signin-need-whatsapp");
    let now = "fail";
    const check = async (k: any) => ({ status: k.type === "channel" && k.id === "whatsapp" ? now : "fail" });
    const read = (s: number, only?: any) => server.readSignins([], { now: t0 + s * 1000, only, home, check });
    expect((await read(0))[key].status).toBe("fail");
    server.noteSignedIn("runtime.link", {}, { now: t0 + 60_000, home });
    const only = server.signinsOfRun("runtime.link", {});
    expect(only({ key, check: { type: "channel", id: "whatsapp" }, chart: "", space: "machine" })).toBe(true);
    expect(only({ key: "k", check: { type: "signin", tool: "claude" }, chart: "", space: "machine" })).toBe(false);
    now = "unverifiable";   // the Gateway restarts
    expect((await read(61, only))[key].status).toBe("fail");
    now = "pass";
    expect((await read(70))[key].status).toBe("pass");
  });
  it("after a channel connected, only that channel's sign-ins are read at once; every other one is kept for the slower reading", async () => {
    const home = dir(), t0 = Date.parse(NOW);
    const asked: string[] = [];
    let slack = false;
    const check = async (k: any) => { asked.push(k.type === "channel" ? `${k.id}${k.state ? `:${k.state}` : ""}` : `${k.type}:${k.tool ?? k.service ?? ""}`); return { status: k.type === "channel" && k.id === "slack" && slack ? "pass" : "fail" }; };
    await server.readSignins([], { now: t0, home, check });
    slack = true;
    asked.length = 0;
    server.noteSignedIn("channel.connect", { channel: "slack" }, { now: t0 + 60_000, home });
    const only = server.signinsOfRun("channel.connect", { channel: "slack" });
    const got = await server.readSignins([], { now: t0 + 61_000, only, home, check });
    expect(asked.sort()).toEqual(["slack"]);
    expect(accountSignedIn("slack", got)).toBe(true);
    // The others stay as they were, and are still read by the next document (the run made them stale).
    expect(got[accountSigninKey("telegram", "signin-need-telegram")].readAt).toBe(NOW);
    asked.length = 0;
    await server.readSignins([], { now: t0 + 62_000, home, check });
    expect(asked).toContain("telegram");
    expect(asked).not.toContain("slack");
    // An account's sign-in stands for its own proof; a run that signs nothing in stands for none.
    const claude = server.signinsOfRun("signin.cli", { tool: "claude", flow: "link-code" });
    expect(claude({ key: "k", check: { type: "signin", tool: "claude" }, chart: "", space: "machine" })).toBe(true);
    expect(claude({ key: "k", check: { type: "signin", tool: "codex" }, chart: "", space: "machine" })).toBe(false);
    // The sign-in a chart asks for itself (the Google chart's) is read at once too: its page said "missing" until the
    // slow reading of every proof had ended.
    const google = JSON.parse(readFileSync(new URL("../modules/google/chart.json", import.meta.url), "utf8")).extensions["ai.altasystem.engine"].signins.google;
    expect(server.signinsOfRun(google.use, google.args)({ key: "k", check: google.proof, chart: "google", space: "machine" })).toBe(true);
    const site = server.signinsOfRun("browser.signin", { site: "example.com", space: "shop" });
    expect(["shop", "default"].map(space => site({ key: "k", check: { type: "browser", site: "example.com" }, chart: "sales", space }))).toEqual([true, false]);
    expect(server.signinsOfRun("pkg.install", { pkg: "jq" })).toBeNull();
    expect(server.signinsOfRun("channel.group", {})).toBeNull();
  });
});

describe("Accounts lists only what asks a sign-in (RFC 0038 §5)", () => {
  const rows = (signedIn: (id: string) => boolean = () => false, releases: any[] = []) => connectionRows({ releases, catalog: [], spaces: [{ id: "default" }], signedIn });
  it("what runs on this machine is a part of the machine, never an account, even with a password; listed used or not", () => {
    for (const id of ["local", "ollama", "postgres-own", "postgres-existing", "agent-chrome", "whisper", "qwen3-tts"]) expect(providerConnection(id)).toBe("machine");
    for (const id of ["claude", "codex", "gemini", "openai", "voyage", "openai-speech"]) expect(providerConnection(id)).toBe("account");
    const all = rows();
    expect(all.filter(r => r.kind === "account").map(r => r.provider)).not.toContain("postgres-existing");
    expect(all.find(r => r.id === "provider/ollama")).toMatchObject({ kind: "machine", status: "available", usedBy: [] });
    expect(all.find(r => r.id === "provider/agent-chrome")).toMatchObject({ kind: "machine", status: "available" });
    const used = rows(undefined, [{ chart: "brief", space: "default", bindings: { embeddings: "ollama" }, health: "healthy", needs: {} }]);
    expect(used.find(r => r.id === "provider/ollama")).toMatchObject({ kind: "machine", status: "connected", usedBy: ["default/brief"] });
  });
  it("a chart that puts a provider on the machine is on Machine, whatever an older copy of it declared", () => {
    const old = rows(undefined, [{ chart: "local-voice", space: "machine", connects: { kind: "account" }, bindings: {}, health: "healthy", needs: {} }]);
    expect(old.find(r => r.id === "chart/local-voice")).toMatchObject({ kind: "machine", status: "connected" });
    const listed = connectionRows({ releases: [], catalog: [{ id: "local-transcription", title: { en: "T", fr: "T" }, connects: { kind: "account" } } as any], spaces: [{ id: "default" }] });
    expect(listed.find(r => r.id === "chart/local-transcription")).toMatchObject({ kind: "machine", status: "available" });
  });
  it("the Postgres already on the machine keeps its password sign-in, on Machine", () => {
    const withS = withSignins(rows(), { releases: [], readings: {}, now: NOW, spaces: [] });
    const pg = withS.find(r => r.id === "provider/postgres-existing");
    expect(pg).toMatchObject({ kind: "machine" });
    expect(pg?.signins?.[0]).toMatchObject({ id: "signin-need-postgres", renew: { use: "signin.cli", args: { tool: "postgres" } } });
  });
  it("one row per sign-in: the OpenAI key is listed once; a signed-in account used by none is connected", () => {
    const ids = rows().map(r => r.id);
    expect(ids.filter(id => id.startsWith("provider/openai"))).toEqual(["provider/openai"]);
    expect(rows(id => id === "codex").find(r => r.id === "provider/codex")).toMatchObject({ status: "connected", from: "owner", usedBy: [] });
  });
  it("a channel the machine holds that no agent talks on is connected, used by none; not read, it stays available", () => {
    const held = { [accountSigninKey("whatsapp", "signin-need-whatsapp")]: { status: "pass" as const, readAt: NOW } };
    expect(channelSignins().map(x => x.provider)).toContain("whatsapp");
    expect(channelHeld("whatsapp", held)).toBe(true);
    expect(channelHeld("whatsapp", {})).toBe(false);
    expect(channelHeld("claude", { [accountSigninKey("claude", "signin-need-claude")]: { status: "pass", readAt: NOW } })).toBe(false);
    const wa = rows(id => channelHeld(id, held)).find(r => r.id === "provider/whatsapp")!;
    expect(wa).toMatchObject({ kind: "channel", status: "connected", from: "owner", usedBy: [], directions: { uses: [] } });
    expect(rows().find(r => r.id === "provider/whatsapp")).toMatchObject({ status: "available" });
  });
  it("a bot that answers with nobody paired on it says it waits for the pairing, never that it is not connected", () => {
    const pass = { status: "pass" as const, readAt: NOW }, fail = { status: "fail" as const, readAt: NOW };
    const bot = accountSigninKey("telegram", "signin-need-telegram"), pair = accountSigninKey("telegram", "signin-need-telegram-pair");
    expect(channelToPair("telegram", { [bot]: pass, [pair]: fail })).toBe(true);
    // Paired; a pairing not read; no bot; a channel that pairs nobody.
    expect(channelToPair("telegram", { [bot]: pass, [pair]: pass })).toBe(false);
    expect(channelToPair("telegram", { [bot]: pass })).toBe(false);
    expect(channelToPair("telegram", { [bot]: fail, [pair]: fail })).toBe(false);
    expect(channelToPair("whatsapp", { [accountSigninKey("whatsapp", "signin-need-whatsapp")]: pass })).toBe(false);
    const setup = (health: "missing" | "healthy") => ({ chart: "alta-os", space: "machine", system: true, health, bindings: { channel: "telegram" }, needs: { channel: { health } } });
    const of = (releases: ReturnType<typeof setup>[]) => connectionRows({ releases, catalog: [], spaces: [], toPair: id => id === "telegram" }).find(r => r.id === "provider/telegram")!;
    expect(of([])).toMatchObject({ status: "available", waits: "pairing" });
    expect(of([setup("missing")])).toMatchObject({ status: "connected", waits: "pairing" });
    expect(of([setup("healthy")]).waits).toBeUndefined();
    // Not in place yet: its button goes on where it stopped.
    expect(connectionRow(of([setup("missing")]), null, [], ["provider/telegram"])).toMatchObject({ group: "available", waits: "pairing", action: { do: "page", there: false } });
  });
  it("every available account has Connect, every sign-in of a connected one Renew: its own action, never a chart's step", () => {
    const base = rows(id => id === "claude");
    const withS = withSignins(base, { releases: [], readings: { [accountSigninKey("claude", "signin-need-claude")]: { status: "pass", readAt: NOW } }, now: NOW, spaces: [] });
    for (const c of withS.filter(x => x.kind === "account")) {
      const v = connectionRow(c, null);
      if (c.status === "available") expect(v.action, c.id).toMatchObject({ do: "signin", use: "signin.cli" });
      else for (const s of v.signins ?? []) expect(s.action, `${c.id} ${s.id}`).toMatchObject({ do: "signin", use: "signin.cli" });
      expect(JSON.stringify(v)).not.toMatch(/"do":"step"/);
    }
  });
});

describe("the agent's browser profile (OpenClaw)", () => {
  it("Chrome's time, the host keys, the SQL (only three columns, never a name or a value)", () => {
    expect(lib.chromeTimeMs("0")).toBeNull();
    expect(lib.chromeTimeMs(String((Date.parse(NOW) + 11644473600000) * 1000))).toBe(Date.parse(NOW));
    expect(lib.hostKeys("www.instagram.com")).toEqual(["www.instagram.com", ".www.instagram.com", "instagram.com", ".instagram.com"]);
    const sql = lib.sessionSql("www.instagram.com", Date.parse(NOW));
    expect(sql).toMatch(/^select count\(\*\), max\(expires_utc\) from cookies where is_persistent = 1/);
    expect(sql).toMatch(/ and name in \('sessionid'\);$/);
    expect(sql).not.toMatch(/select[^;]*\bname\b[^;]*from|\bvalue\b|encrypted/);
    expect(lib.sessionSql("shop.example.com", 0)).not.toMatch(/\bname\b/);
    expect(lib.sessionCookies("notfacebook.com")).toBeUndefined();
    for (const bad of ["x'; drop table cookies; --", "localhost", "a b.com", "HTTP://x.com"]) expect(() => lib.sessionSql(bad, 0)).toThrow();
  });

  it("a visit is not a sign-in: Facebook's visitor cookies keep no session, its own one does", () => {
    const db = new DatabaseSync(":memory:"), end = (Date.parse(days(400)) + 11644473600000) * 1000;
    db.exec("create table cookies (host_key text, name text, is_persistent integer, expires_utc integer)");
    const add = (name: string) => db.prepare("insert into cookies values ('.facebook.com', ?, 1, ?)").run(name, end);
    const kept = () => {
      const q = db.prepare(lib.sessionSql("www.facebook.com", Date.parse(NOW)));
      q.setReadBigInts(true);
      return Number(Object.values(q.get() as object)[0]);
    };
    for (const n of ["datr", "sb", "fr"]) add(n);
    expect(kept()).toBe(0);
    add("c_user");
    expect(kept()).toBe(1);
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
