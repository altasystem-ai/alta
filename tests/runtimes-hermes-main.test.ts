// The adapter hermes for the main agent: its name, its conversations over ACP, the servers of a chart, the pairing on
// Telegram, the update (docs/standards/alta-runtime-0.1.md §3, §3.5). On the fake Hermes of tests/fakes/hermes, in a
// temporary home: the real Hermes never runs.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { SESSION_VERBS, withoutContext } from "../core/sessions/session";

const FAKES = join(import.meta.dirname, "fakes", "hermes");
const HOME = mkdtempSync(join(tmpdir(), "alta-hermes-main-"));
Object.assign(process.env, sandboxEnv(HOME, { ALTA_HERMES: join(FAKES, "hermes"), ALTA_HERMES_INSTALLER: join(FAKES, "install") }));
const R = await import("../server/runtimes/index.mjs" as any);
const J = await import("../server/lib/jobs.mjs" as any);
const MAIN = await import("../runtimes/hermes/lib/main.mjs" as any);
const SS = await import("../runtimes/hermes/lib/sessions.mjs" as any);
const HH = join(HOME, ".hermes");
const SOUL = join(HH, "SOUL.md"), OWN = "You are Hermes Agent, built by Nous Research. Be direct.\n";
const call = (verb: string, input: any = {}, mode = "apply", ctx: any = {}) => R.call("hermes", verb, input, mode, ctx);
const check = (k: any) => call("check", k, "check");
const argvs = (bin = "hermes") => calls(HOME).filter(c => c.bin === bin).map(c => c.argv.join(" "));
const cfg = (dir = HH) => JSON.parse(readFileSync(join(dir, "config.yaml"), "utf8"));
const env = (dir = HH) => { try { return readFileSync(join(dir, ".env"), "utf8"); } catch { return ""; } };
const until = async (ok: () => boolean) => { const end = Date.now() + 8000; while (!ok()) { if (Date.now() > end) throw new Error("not in time"); await new Promise(r => setTimeout(r, 15)); } };

function installed(version = "1.0.8") {
  mkdirSync(join(HH, "hermes-agent"), { recursive: true });
  writeFileSync(join(HH, "hermes-agent", "install-stamp.json"), JSON.stringify({ displayVersion: version }));
  writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ pid: process.pid, gateway_state: "running", platforms: { telegram: { state: "connected" } } }));
  writeFileSync(join(HH, "config.yaml"), JSON.stringify({ model: { default: "x", provider: "auto" } }));
  writeFileSync(SOUL, OWN);
}
const agent = (id: string, more: any = {}) => call("agent.render", { chart: "brief", agent: id, files: [{ path: "SOUL.md", text: `You are ${id}.` }], ...more });

beforeEach(() => { rmSync(HH, { recursive: true, force: true }); rmSync(join(HOME, "calls.jsonl"), { force: true }); installed(); });
afterAll(() => SS.closeAll());

describe("the main agent's name (agent.render { agent: main, name })", () => {
  it("goes in the sentence Hermes' installer wrote, the rest stays; the identity check reads it; the undo puts the file back", async () => {
    expect(await check({ type: "identity" })).toMatchObject({ status: "fail" });
    const i = { agent: "main", name: "Nova" };
    expect(await call("agent.render", i, "plan")).toMatchObject({ title: { fr: "Nommer l'agent principal Nova" } });
    const r = await call("agent.render", i);
    expect(r).toMatchObject({ ok: true, changed: true, before: "" });
    expect(readFileSync(SOUL, "utf8")).toBe("You are Nova, the main agent. You run on Hermes Agent, built by Nous Research. Be direct.\n");
    expect(readFileSync(r.kept, "utf8")).toBe(OWN);
    expect(await check({ type: "identity" })).toMatchObject({ status: "pass", detail: expect.stringContaining("Nova") });
    expect(await R.helpers("hermes").identityName()).toBe("Nova");
    expect(await call("agent.render", i, "plan")).toMatchObject({ already: true, writes: [] });
    expect(await call("agent.render", i)).toMatchObject({ ok: true, changed: false });
    expect(await call("agent.render", { ...i, result: r }, "undo")).toEqual({ ok: true });
    expect(readFileSync(SOUL, "utf8")).toBe(OWN);
    // no program of Hermes ran for it
    expect(argvs()).toEqual([]);
  });
  it("another name replaces the first; a SOUL.md the owner wrote gets a first line; a name that is no name is refused", async () => {
    expect(MAIN.withName(MAIN.withName(OWN, "Nova"), "Léo $& Jr.")).toBe("You are Léo $& Jr., the main agent. You run on Hermes Agent, built by Nous Research. Be direct.\n");
    const own = MAIN.withName("Speak like a sailor.", "Nova");
    expect(own).toBe("You are Nova, the main agent. You run on Hermes Agent, built by Nous Research.\n\nSpeak like a sailor.");
    expect(MAIN.nameIn(own)).toBe("Nova");
    for (const name of ["", "-x", "a\nb", "x".repeat(41)]) expect((await call("agent.render", { agent: "main", name })).ok).toBe(false);
    expect(readFileSync(SOUL, "utf8")).toBe(OWN);
  });
  it("SOUL.md changed since: the undo leaves it", async () => {
    const r = await call("agent.render", { agent: "main", name: "Nova" });
    writeFileSync(SOUL, "Mine now.");
    expect(await call("agent.render", { agent: "main", name: "Nova", result: r }, "undo")).toMatchObject({ ok: false });
    expect(readFileSync(SOUL, "utf8")).toBe("Mine now.");
  });
});

describe("conversations (session.*) through `hermes acp`", () => {
  const seen: any[] = [], asks: any[] = [];
  const ctx = (optionId = "allow_once") => ({ update: (u: any) => seen.push(u), ask: async (q: any) => { asks.push(q); return { outcome: "selected", optionId }; } });
  beforeEach(() => { seen.length = 0; asks.length = 0; });

  it("answers the seven verbs", () => { for (const v of SESSION_VERBS) expect(R.answers("hermes", v, "apply"), v).toBe(true); });

  it("a new conversation with main: a turn, an ask, a mode; its id names its agent; the text is never in argv", async () => {
    const s = await call("session.new", { agent: "main", cwd: HOME }, "apply", ctx());
    expect(s.session).toMatch(/^hermes:main:local-[0-9a-f]{64}$/);
    expect(s.modes).toMatchObject({ currentModeId: "default" });
    expect(await call("session.prompt", { session: s.session, text: "please approve the marigold", context: "Project: Site" })).toEqual({ stop: "end_turn" });
    expect(asks[0].options.map((o: any) => o.kind)).toEqual(["allow_once", "allow_always", "allow_always", "reject_once", "reject_always"]);
    const said = seen.filter(u => u.sessionUpdate === "agent_message_chunk").map(u => u.content.text).join("");
    expect(said).toMatch(/^Done\. Heard: /);
    // the title Hermes gives at once is the frame of the context: no title
    expect(seen.find(u => u.sessionUpdate === "session_info_update").title).toBeNull();
    expect(await call("session.mode", { session: s.session, mode: "accept_edits" })).toEqual({});
    expect(await call("session.mode", { session: s.session, mode: "nope" })).toMatchObject({ code: "RuntimeRefused" });
    expect(await call("session.close", { session: s.session })).toEqual({});
    expect(SS.heldCount()).toBe(0);
    expect(new Set(argvs())).toEqual(new Set(["acp"]));
    expect(JSON.stringify(calls(HOME))).not.toContain("marigold");
  });

  it("lists main's and each agent's, newest first; loads one again with its history", async () => {
    await agent("helper");
    const page = process.env.FAKE_HERMES_ACP_PAGE;
    process.env.FAKE_HERMES_ACP_PAGE = "1";
    try {
      const ids: string[] = [];
      for (const [who, text] of [["main", "first"], ["helper", "second"], ["main", "third"]]) {
        const s = await call("session.new", { agent: who, cwd: HOME }, "apply", ctx());
        await call("session.prompt", { session: s.session, text, ...(text === "first" ? { context: "ctx" } : {}) });
        await call("session.close", { session: s.session });
        ids.push(s.session);
      }
      const l = await call("session.list");
      expect(l.sessions.map((s: any) => [s.id, s.agent, s.title])).toEqual([[ids[2], "main", "third"], [ids[1], "helper", "second"], [ids[0], "main", undefined]]);
      expect(l.next).toBeUndefined();
      // the program that lists stays for the next list
      const started = argvs().length;
      await call("session.list");
      expect(argvs()).toHaveLength(started);
      seen.length = 0;
      expect(await call("session.load", { session: ids[0], cwd: HOME }, "apply", ctx())).toMatchObject({ modes: { currentModeId: "default" } });
      expect(seen.map(u => [u.sessionUpdate, withoutContext(u.content.text)])[0]).toEqual(["user_message_chunk", "first"]);
      await call("session.close", { session: ids[0] });
    } finally { if (page === undefined) delete process.env.FAKE_HERMES_ACP_PAGE; else process.env.FAKE_HERMES_ACP_PAGE = page; }
  });

  it("a program that could not list is not kept: the next list starts another one", async () => {
    const s = await call("session.new", { agent: "main", cwd: HOME }, "apply", ctx());
    await call("session.prompt", { session: s.session, text: "hello" });
    await call("session.close", { session: s.session });
    SS.closeAll();
    const page = process.env.FAKE_HERMES_ACP_PAGE;
    process.env.FAKE_HERMES_ACP_PAGE = "0";   // the fake fails on a page of none, and answers the next request all the same
    try { expect(await call("session.list")).toHaveProperty("code"); }
    finally { if (page === undefined) delete process.env.FAKE_HERMES_ACP_PAGE; else process.env.FAKE_HERMES_ACP_PAGE = page; }
    expect((await call("session.list")).sessions.map((x: any) => x.id)).toContain(s.session);
  });

  it("a turn is cancelled; an unknown conversation and an id of another runtime are refused", async () => {
    const s = await call("session.new", { agent: "main", cwd: HOME }, "apply", ctx());
    const turn = call("session.prompt", { session: s.session, text: "slow" });
    await until(() => seen.some(u => u.sessionUpdate === "session_info_update"));
    await call("session.cancel", { session: s.session });
    expect(await turn).toEqual({ stop: "cancelled" });
    await call("session.close", { session: s.session });
    expect(await call("session.load", { session: "hermes:main:local-nope", cwd: HOME })).toMatchObject({ error: "not_found", code: "RuntimeRefused" });
    expect(await call("session.load", { session: "agent:main:main", cwd: HOME })).toMatchObject({ code: "BadInput" });
  });
});

describe("a chart's MCP server (mcp.set)", () => {
  const S = { chart: "brief", server: "notes", name: "notes", owner: { chart: "brief", revision: 1 }, secrets: [{ arg: "secret1", label: { en: "The key", fr: "La clé" } }] };
  const http = (url = "http://127.0.0.1:9/mcp") => ({ url, transport: "streamable-http", headers: { Authorization: { secret: "secret1", prefix: "Bearer " } } });
  const VAR = "ALTA_MCP_NOTES_AUTHORIZATION";

  it("goes to the agents that use it, one made later included; the secret only in their .env; no restart", async () => {
    await agent("helper");
    const i = { ...S, http: http(), agents: ["helper", "later"] };
    expect(await call("mcp.set", i)).toEqual({ ok: false, error: "The key is needed: type it in the step" });
    expect(await call("mcp.set", i, "apply", { secrets: { secret1: Buffer.from(" tok-123 ") } })).toMatchObject({ ok: true, server: "notes" });
    const P = join(HH, "profiles", "helper"), entry = { url: "http://127.0.0.1:9/mcp", headers: { Authorization: `Bearer \${${VAR}}` } };
    expect(cfg(P).mcp_servers).toEqual({ notes: entry });
    expect(cfg().mcp_servers).toBeUndefined();
    for (const d of [HH, P]) { expect(env(d)).toContain(`${VAR}=tok-123\n`); expect(statSync(join(d, ".env")).mode & 0o777).toBe(0o600); }
    expect(JSON.stringify(calls(HOME)) + readFileSync(join(HH, "alta-mcp.json"), "utf8")).not.toContain("tok-123");
    expect(argvs().some(a => a.startsWith("gateway"))).toBe(false);
    expect(await call("mcp.set", i, "check")).toEqual({ ok: true });
    expect(await check({ type: "mcp", server: "notes", url: http().url })).toMatchObject({ status: "pass" });
    expect(await check({ type: "mcp", server: "notes", url: "http://127.0.0.1:10/mcp" })).toMatchObject({ status: "fail" });
    await agent("later");
    expect(cfg(join(HH, "profiles", "later")).mcp_servers).toEqual({ notes: entry });
    expect(env(join(HH, "profiles", "later"))).toContain(`${VAR}=tok-123`);
    // taken away: from each of them, its secret with it; another chart takes nothing
    expect(await call("mcp.set", { chart: "other", server: "notes", name: "notes", state: "off" })).toEqual({ ok: true, kept: true });
    expect(await call("mcp.set", { ...S, state: "off" })).toMatchObject({ ok: true });
    for (const d of [P, join(HH, "profiles", "later")]) { expect(cfg(d).mcp_servers).toEqual({}); expect(env(d)).not.toContain(VAR); }
    expect(env()).not.toContain(VAR);
    expect(await check({ type: "mcp", server: "notes" })).toMatchObject({ status: "fail" });
  });
  it("an agent gets only the tools of a server its chart allows, an Alta server's named by the instance; a change follows", async () => {
    const alta = "alta-3f9a0c71e2", tools = { allow: ["mcp.notes.search", "knowledge.read"], deny: [] };
    const P = join(HH, "profiles", "helper"), plain = { ...S, secrets: [], http: { url: "https://a.example/mcp", transport: "streamable-http", headers: {} } };
    await call("mcp.set", plain);
    await call("mcp.set", { ...plain, server: "alta", name: alta });
    await agent("helper", { tools, alta });
    expect(cfg(P).mcp_servers).toEqual({ notes: { url: "https://a.example/mcp", tools: { include: ["search"] } }, [alta]: { url: "https://a.example/mcp", tools: { include: ["knowledge_read"] } } });
    // the server changed after: the agent keeps its tools
    await call("mcp.set", { ...plain, http: { ...plain.http, url: "https://b.example/mcp" } });
    expect(cfg(P).mcp_servers.notes).toEqual({ url: "https://b.example/mcp", tools: { include: ["search"] } });
    // a tool less in the chart: the server is off for that agent
    await agent("helper", { tools: { allow: ["knowledge.read"], deny: [] }, alta });
    expect(cfg(P).mcp_servers.notes).toEqual({ url: "https://b.example/mcp", enabled: false });
  });
  it("one registered by hand is never replaced; the undo of a change brings the entry before back", async () => {
    writeFileSync(join(HH, "config.yaml"), JSON.stringify({ mcp_servers: { notes: { url: "https://mine.example" } } }));
    const i = { ...S, secrets: [], http: { url: "https://a.example/mcp", transport: "sse", headers: {} } };
    expect(await call("mcp.set", i, "plan")).toMatchObject({ blocked: { en: expect.stringContaining("by hand") } });
    expect(await call("mcp.set", i)).toMatchObject({ ok: false });
    writeFileSync(join(HH, "config.yaml"), "{}");
    const one = await call("mcp.set", i);
    expect(cfg().mcp_servers.notes).toEqual({ url: "https://a.example/mcp", transport: "sse" });
    const j = { ...i, http: { ...i.http, url: "https://b.example/mcp" } }, two = await call("mcp.set", j);
    expect(await call("mcp.set", { ...j, result: two }, "undo")).toEqual({ ok: true });
    expect(cfg().mcp_servers.notes.url).toBe("https://a.example/mcp");
    expect(await call("mcp.set", { ...i, result: one }, "undo")).toEqual({ ok: true });
    expect(cfg().mcp_servers).toEqual({});
  });
});

describe("Telegram: who is let in, and where automatic messages go", () => {
  const bot = { kind: "channel", provider: "telegram" };
  it("a code is approved and says who; then the automatic messages go to that person", async () => {
    await call("bind", bot, "apply", { secrets: { token: "123456:AAH-fake-token-for-tests" } });
    writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ pid: process.pid, gateway_state: "running", platforms: { telegram: { state: "connected" } } }));
    expect(await check({ type: "channel", id: "telegram" })).toMatchObject({ status: "pass" });
    expect(await check({ type: "channel", id: "telegram", state: "paired" })).toMatchObject({ status: "fail", detail: expect.stringContaining("nobody is paired") });
    expect(await check({ type: "channel", id: "slack" })).toMatchObject({ status: "unverifiable" });
    const dir = join(HH, "platforms", "pairing");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "fake-codes.json"), JSON.stringify({ ABCD2345: "4242" }));
    // Hermes ends with 0 on a wrong code too: its words say it
    expect(await call("bind", { ...bot, args: { code: "ZZZZ9999" } })).toMatchObject({ ok: false, error: expect.stringContaining("no request waits") });
    expect(await call("bind", { ...bot, primary: true }, "plan")).toMatchObject({ blocked: { en: expect.stringContaining("nobody is paired") } });
    expect(await call("bind", { ...bot, args: { code: "abcd2345" } })).toEqual({ ok: true, who: "4242" });
    expect(await check({ type: "channel", id: "telegram", state: "paired" })).toMatchObject({ status: "pass" });
    expect(await check({ type: "channel", id: "telegram", state: "default" })).toMatchObject({ status: "fail" });
    expect(await call("bind", { ...bot, primary: true, args: { to: "4242" } })).toEqual({ ok: true });
    expect(env()).toContain("TELEGRAM_HOME_CHANNEL=4242");
    // the token stays
    expect(env()).toContain("TELEGRAM_BOT_TOKEN=");
    expect(await check({ type: "channel", id: "telegram", state: "default" })).toMatchObject({ status: "pass" });
  });
  it("a token is looked at before the agreement: its shape, then its service (not asked in a sandbox)", async () => {
    const ask = R.helpers("hermes").checkToken;
    expect(await ask("telegram", "token", Buffer.from("hello"))).toEqual({ answer: "refused", why: "shape" });
    expect(await ask("telegram", "token", Buffer.from(`123456789:${"A".repeat(35)}`))).toEqual({ answer: "unchecked" });
    expect(await ask("slack", "token", Buffer.from("xoxb-1"))).toBeNull();
  });
});

describe("runtime.update", () => {
  const done = async (id: string) => { await J.whenJobEnds(id); return J.jobState(id); };
  it("the pinned installer brings an older one to the checked version, then the gateway restarts; a newer one stays", async () => {
    installed("1.0.4");
    expect(await call("runtime.update", {}, "plan")).toMatchObject({ body: { en: expect.stringContaining("1.0.4 goes to 1.0.8") } });
    const r = await call("runtime.update");
    expect(await done(r.job)).toMatchObject({ ok: true });
    expect(argvs("hermes-install")).toHaveLength(1);
    expect(argvs()).toContain("gateway restart --yes");
    expect(await call("runtime.update", {}, "check")).toEqual({ ok: true });
    for (const v of ["1.0.8", "1.0.9"]) { installed(v); expect(await call("runtime.update", {}, "plan")).toMatchObject({ already: true }); expect(await call("runtime.update")).toMatchObject({ ok: true, changed: false }); }
    expect(argvs("hermes-install")).toHaveLength(1);
  });
  it("Hermes not here: refused, nothing run", async () => {
    rmSync(join(HH, "hermes-agent"), { recursive: true });
    expect(await call("runtime.update", {}, "plan")).toMatchObject({ blocked: expect.anything() });
    expect(await call("runtime.update")).toMatchObject({ ok: false });
    expect(argvs("hermes-install")).toEqual([]);
  });
  it("an install gives the main agent its own folder, unless the owner chose one", async () => {
    writeFileSync(join(HH, "gateway_state.json"), "{}");
    expect(await call("runtime.install")).toMatchObject({ ok: true });
    expect(cfg().terminal.cwd).toBe(join(HH, "workspace"));
    expect(existsSync(join(HH, "workspace"))).toBe(true);
    expect(readdirSync(join(HH, "workspace"))).toEqual([]);
    writeFileSync(join(HH, "gateway_state.json"), "{}");
    writeFileSync(join(HH, "config.yaml"), JSON.stringify({ terminal: { cwd: "/work" } }));
    await call("runtime.install");
    expect(cfg().terminal.cwd).toBe("/work");
  });
});
