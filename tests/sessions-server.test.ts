// The routes /api/sessions on a server (server/routes/sessions.mjs; runs-routes-checks, "Sessions"): a demo server
// that answers from content/demo/sessions.demo.json and refuses every write, a sandboxed server with --allow-ask on
// the fake `openclaw acp` (list, start, the event stream, a text that waits, the permission round trip, stop, mode,
// git in a project's folder), and a server without --allow-ask. Temporary homes, fakes only. The pure rules, the
// adapter and the store are tested in sessions.test.ts.
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calls, launchServer, sandboxEnv, startServer, type Running } from "./helpers/server";
import { sessionId } from "../core/sessions/session";

const T = { "X-Alta-Token": "test-token" };
async function call(srv: Running, method: string, path: string, body?: unknown) {
  const h: Record<string, string> = { ...T };
  if (method !== "GET") { h.Origin = srv.base; h["Content-Type"] = "application/json"; }
  const r = await fetch(srv.base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => null) };
}
const until = async (ok: () => boolean, ms = 10000) => { const end = Date.now() + ms; while (!ok()) { if (Date.now() > end) throw new Error("not in time"); await new Promise(r => setTimeout(r, 20)); } };

/** A stream of events read with fetch (the token is a header): what came so far, and a way to leave. */
async function follow(srv: Running, id: string) {
  const ctl = new AbortController();
  const r = await fetch(`${srv.base}/api/sessions/${id}/events`, { headers: T, signal: ctl.signal });
  const events: [string, any][] = [];
  if (r.status === 200) void (async () => {
    let buf = "";
    try {
      for await (const c of r.body as any) {
        buf += Buffer.from(c).toString("utf8");
        let at;
        while ((at = buf.indexOf("\n\n")) >= 0) {
          const frame = buf.slice(0, at); buf = buf.slice(at + 2);
          const event = /^event: (.+)$/m.exec(frame)?.[1], data = /^data: (.+)$/m.exec(frame)?.[1];
          if (event && data) events.push([event, JSON.parse(data)]);
        }
      }
    } catch { /* left */ }
  })();
  return { status: r.status, type: r.headers.get("content-type"), events, names: () => events.map(e => e[0]), leave: () => ctl.abort() };
}

describe("a demo server answers from the demo's file and refuses every write", () => {
  let srv: Running;
  beforeAll(async () => { srv = await startServer(["--allow-ask"]); });
  afterAll(() => srv.stop());
  const doc = JSON.parse(readFileSync(join(__dirname, "..", "content/demo/sessions.demo.json"), "utf8"));
  const dev = doc.sessions[0], waiting = doc.sessions[1];

  it("lists the sessions of the space bakery, newest first, by agent, by project, page by page", async () => {
    const all = await call(srv, "GET", "/api/sessions?space=bakery");
    expect(all.status).toBe(200);
    expect(all.body.support).toBe("full");
    expect(all.body.sessions).toHaveLength(doc.sessions.length);
    expect(all.body.sessions.map((s: any) => s.at)).toEqual([...all.body.sessions.map((s: any) => s.at)].sort().reverse());
    expect(all.body.sessions[0]).toMatchObject({ state: "running", project: { id: "site" }, git: { branch: "prices-january", added: 14, removed: 4 }, agent: { chart: "team-lead", agent: "director" } });
    expect((await call(srv, "GET", "/api/sessions?space=bakery&agent=marketing-machine/marketer")).body.sessions.every((s: any) => s.agent.agent === "marketer")).toBe(true);
    expect((await call(srv, "GET", "/api/sessions?space=bakery&project=site")).body.sessions).toHaveLength(2);
    expect((await call(srv, "GET", "/api/sessions?space=default")).body).toEqual({ sessions: [], support: "full" });
    const one = await call(srv, "GET", "/api/sessions?space=bakery&n=2");
    expect(one.body.sessions).toHaveLength(2);
    const two = await call(srv, "GET", `/api/sessions?space=bakery&n=2&cursor=${one.body.next}`);
    expect(two.body.sessions.map((s: any) => s.id)).toEqual(all.body.sessions.slice(2, 4).map((s: any) => s.id));
    for (const bad of ["", "?space=Bad", "?space=bakery&n=0", "?space=bakery&n=201", "?space=bakery&agent=x", "?space=bakery&project=A"]) expect((await call(srv, "GET", `/api/sessions${bad}`)).status).toBe(400);
  });

  it("reads one session, its events and its changes", async () => {
    const one = await call(srv, "GET", `/api/sessions/${waiting.session.id}`);
    expect(one.body).toEqual({ session: waiting.session, items: waiting.items, ask: waiting.ask, modes: waiting.modes });
    expect((await call(srv, "GET", `/api/sessions/${dev.session.id}`)).body.plan).toEqual(dev.plan);
    expect((await call(srv, "GET", `/api/sessions/${sessionId("agent:main:none")}`)).status).toBe(404);
    const s = await follow(srv, waiting.session.id);
    expect(s.status).toBe(200);
    expect(s.type).toContain("text/event-stream");
    await until(() => s.names().includes("state"));
    expect(s.names()).toEqual([...waiting.items.map(() => "item"), "modes", "ask", "state"]);
    expect(s.events.at(-1)).toEqual(["state", { state: "waiting" }]);
    s.leave();
    const ch = await call(srv, "GET", `/api/sessions/${dev.session.id}/changes`);
    expect(ch.body).toEqual({ branch: "prices-january", files: dev.changes.files });
    expect((await call(srv, "GET", `/api/sessions/${dev.session.id}/changes?file=src/styles/site.css`)).body.patch).toContain("+.note {");
    expect((await call(srv, "GET", `/api/sessions/${waiting.session.id}/changes`)).body).toEqual({ branch: null, files: [] });
    expect((await call(srv, "GET", `/api/sessions/${dev.session.id}/changes?file=../x`)).status).toBe(400);
  });

  it("starts nothing, sends nothing, answers nothing: 403, and no program is run", async () => {
    const id = waiting.session.id;
    for (const [path, body] of [["/api/sessions", { space: "bakery", agent: { chart: "team-lead", agent: "director" }, text: "Hello" }], [`/api/sessions/${id}/send`, { text: "Hello" }],
      [`/api/sessions/${id}/answer`, { ask: "a1", option: "allow-once" }], [`/api/sessions/${id}/mode`, { mode: "low" }], [`/api/sessions/${id}/stop`, {}]] as const)
      expect(await call(srv, "POST", path, body)).toEqual({ status: 403, body: { error: "turned off", demo: true } });
    expect(calls(srv.home)).toEqual([]);
  });
});

describe("a server on the fake runtime, with --allow-ask", () => {
  let srv: Running;
  const home = realpathSync(mkdtempSync(join(tmpdir(), "alta-sessions-srv-")));
  const project = join(home, "code", "site");
  const MAIN = sessionId("agent:main:main");
  const agent = { chart: "runtime-openclaw", agent: "main" };

  beforeAll(async () => {
    mkdirSync(join(project, ".git"), { recursive: true });
    writeFileSync(join(project, ".git", "fake-branch"), "prices-january\n");
    writeFileSync(join(project, ".git", "fake-numstat"), "6\t3\tsrc/pages/prices.html\n");
    writeFileSync(join(project, ".git", "fake-patch-src_pages_prices.html"), "diff --git a/src/pages/prices.html b/src/pages/prices.html\n-6.20\n+6.50\n");
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: [{ id: "default", title: "This machine", createdAt: "2026-12-14T10:00:00Z", projects: [{ id: "site", title: "Site", path: project, createdAt: "2026-12-14T11:00:00Z" }] }] }));
    writeFileSync(join(home, ".fake-openclaw-sessions.json"), JSON.stringify({ sessions: {
      "agent:main:main": { updatedAt: "2026-12-14T10:00:00.000Z", messages: [{ role: "user", text: "Good morning" }, { role: "assistant", text: "Good morning. Two orders came in." }] },
      "agent:helper:stock": { title: "Stock of flour", updatedAt: "2026-12-13T10:00:00.000Z", messages: [] },
      "agent:gone--writer:s": { updatedAt: "2026-12-12T10:00:00.000Z", messages: [] },
    } }));
    const env = sandboxEnv(home, { FAKE_OPENCLAW_ACP_SLOW_MS: "20000" });
    srv = await launchServer(["--allow-ask"], { env, home });
  });
  afterAll(() => srv.stop());

  it("lists the runtime's sessions under their agents", async () => {
    const r = await call(srv, "GET", "/api/sessions?space=default");
    expect(r.status).toBe(200);
    expect(r.body.support).toBe("full");
    expect(r.body.sessions).toEqual([
      { id: MAIN, space: "default", agent: { chart: "runtime-openclaw", agent: "main", title: { en: "Main agent", fr: "Agent principal" } }, title: "Good morning", at: "2026-12-14T10:00:00.000Z" },
      { id: sessionId("agent:helper:stock"), space: "default", agent: { chart: "runtime-openclaw", agent: "helper", title: "helper" }, title: "Stock of flour", at: "2026-12-13T10:00:00.000Z" }]);
    expect((await call(srv, "GET", "/api/sessions?space=default&agent=runtime-openclaw/helper")).body.sessions).toHaveLength(1);
  });

  it("reads a session's history; one the runtime does not have is 404", async () => {
    const r = await call(srv, "GET", `/api/sessions/${MAIN}`);
    expect(r.status).toBe(200);
    expect(r.body.items.map((i: any) => [i.kind, i.text])).toEqual([["owner", "Good morning"], ["agent", "Good morning. Two orders came in."]]);
    expect(r.body.modes.current).toBe("adaptive");
    expect(r.body.session.state).toBeUndefined();
    expect((await call(srv, "GET", `/api/sessions/${sessionId("agent:main:none")}`)).status).toBe(404);
    expect((await call(srv, "GET", `/api/sessions/${sessionId("agent:main:none")}/events`)).status).toBe(404);
    expect((await call(srv, "GET", "/api/sessions/not-an-id")).status).toBe(404);
    expect((await call(srv, "GET", `/api/sessions/${MAIN}/nope`)).status).toBe(404);
  });

  it("follows a turn live: items, deltas, a step, a plan, an ask answered, then a text that waited", async () => {
    const s = await follow(srv, MAIN);
    await until(() => s.names().includes("state"));
    expect(s.names()).toEqual(["item", "item", "modes", "ask", "state"]);
    s.events.length = 0;

    expect(await call(srv, "POST", `/api/sessions/${MAIN}/send`, { text: "make a plan, use a tool, then approve the tests" })).toEqual({ status: 202, body: {} });
    // a text sent while the turn runs is taken (202) and waits for its end
    expect(await call(srv, "POST", `/api/sessions/${MAIN}/send`, { text: "and after that, the second thing" })).toEqual({ status: 202, body: {} });
    await until(() => s.events.some(e => e[0] === "ask" && e[1].ask));
    const ask = s.events.find(e => e[0] === "ask" && e[1].ask)![1].ask;
    expect(ask).toMatchObject({ title: "Run: npm test (host gateway)", options: [{ id: "allow-once", label: "Allow once", kind: "allow" }, { id: "allow-always", kind: "allow-always" }, { id: "reject-once", kind: "reject" }] });
    await until(() => s.events.some(e => e[0] === "state" && e[1].state === "waiting"));
    const mid = await call(srv, "GET", `/api/sessions/${MAIN}`);
    expect(mid.body.session.state).toBe("waiting");
    expect(mid.body.ask).toEqual(ask);
    expect(mid.body.plan).toEqual([{ title: "Read the notes", status: "done" }, { title: "Draft the answer", status: "running" }, { title: "Check it", status: "pending" }]);
    expect(mid.body.items.find((i: any) => i.id === ask.step)).toMatchObject({ kind: "step", status: "pending", tool: "execute" });
    expect(mid.body.items.find((i: any) => i.tool === "read")).toMatchObject({ kind: "step", status: "done", title: "Read notes.md" });
    expect((await call(srv, "GET", "/api/sessions?space=default")).body.sessions.find((x: any) => x.id === MAIN).state).toBe("waiting");

    expect((await call(srv, "POST", `/api/sessions/${MAIN}/answer`, { ask: "a999", option: "allow-once" })).status).toBe(409);
    expect((await call(srv, "POST", `/api/sessions/${MAIN}/answer`, { ask: ask.id, option: "nope" })).status).toBe(400);
    expect(await call(srv, "POST", `/api/sessions/${MAIN}/answer`, { ask: ask.id, option: "allow-once" })).toEqual({ status: 200, body: {} });
    expect((await call(srv, "POST", `/api/sessions/${MAIN}/answer`, { ask: ask.id, option: "allow-once" })).status).toBe(409);

    // both turns end; the stream said everything in order
    await until(() => s.events.some(e => e[0] === "state" && e[1].state === null));
    const text = (id: string) => s.events.filter(e => (e[0] === "item" && e[1].item.id === id) || (e[0] === "delta" && e[1].id === id)).map(e => (e[0] === "item" ? e[1].item.text : e[1].text)).join("");
    const end = await call(srv, "GET", `/api/sessions/${MAIN}`);
    const owners = end.body.items.filter((i: any) => i.kind === "owner").map((i: any) => i.text);
    expect(owners).toEqual(["Good morning", "make a plan, use a tool, then approve the tests", "and after that, the second thing"]);
    const agents = end.body.items.filter((i: any) => i.kind === "agent");
    expect(agents.map((i: any) => i.text).slice(1)).toEqual(["Approved (allow-once). Heard: make a plan, use a tool, then approve the tests", "Heard: and after that, the second thing"]);
    // an item and its deltas give the text the read gives
    for (const a of agents.slice(1)) expect(text(a.id)).toBe(a.text);
    expect(s.names()).toEqual(expect.arrayContaining(["item", "delta", "plan", "ask", "state"]));
    expect(s.events.filter(e => e[0] === "state").map(e => e[1].state)).toEqual(["running", "waiting", "running", null]);
    expect(s.events.filter(e => e[0] === "ask").map(e => !!e[1].ask)).toEqual([true, false]);
    expect(end.body.session.state).toBeUndefined();
    expect(end.body.ask).toBeUndefined();
    s.leave();
    // nothing of a text is in an argv, and the bridge was started with its constant argv
    const journal = JSON.stringify(calls(home));
    expect(journal).not.toContain("approve the tests");
    const bridge = calls(home).filter(c => c.bin === "openclaw" && c.argv.includes("acp"));
    expect(bridge.length).toBeGreaterThan(0);
    expect(bridge.every(c => JSON.stringify(c.argv) === '["acp"]')).toBe(true);
  });

  it("changes the mode; stop cancels the turn that runs", async () => {
    const m = await call(srv, "POST", `/api/sessions/${MAIN}/mode`, { mode: "high" });
    expect(m.status).toBe(200);
    expect(m.body.modes.current).toBe("high");
    expect((await call(srv, "POST", `/api/sessions/${MAIN}/mode`, { mode: "nope" })).status).toBe(400);
    const s = await follow(srv, MAIN);
    await until(() => s.names().includes("state"));
    expect(s.events.find(e => e[0] === "modes")![1].modes.current).toBe("high");
    s.events.length = 0;
    await call(srv, "POST", `/api/sessions/${MAIN}/send`, { text: "a slow answer" });
    await until(() => s.events.some(e => e[0] === "item" && e[1].item.kind === "agent"));
    expect(await call(srv, "POST", `/api/sessions/${MAIN}/stop`, {})).toEqual({ status: 200, body: {} });
    await until(() => s.events.some(e => e[0] === "state" && e[1].state === null));
    expect(calls(home).filter(c => c.bin === "openclaw-acp").map(c => c.argv[0])).toContain("session/cancel");
    // The account at its limit: the stream says it and until when, a read after it too, no word of it is the agent's; the next turn leaves it behind.
    s.events.length = 0;
    await call(srv, "POST", `/api/sessions/${MAIN}/send`, { text: "usage-limit" });
    await until(() => s.events.some(e => e[0] === "state" && e[1].state === null));
    const failed = { error: expect.stringContaining("hit your 5-hour limit"), until: expect.any(String) };
    expect(s.events.find(e => e[0] === "error")![1]).toEqual(failed);
    const after = (await call(srv, "GET", `/api/sessions/${MAIN}`)).body;
    expect(after.failed).toEqual(failed);
    expect(JSON.stringify(after.items)).not.toContain("5-hour limit");
    s.events.length = 0;
    await call(srv, "POST", `/api/sessions/${MAIN}/send`, { text: "and now" });
    await until(() => s.events.some(e => e[0] === "state" && e[1].state === null));
    expect((await call(srv, "GET", `/api/sessions/${MAIN}`)).body.failed).toBeUndefined();
    // a session nobody holds: stop is a no-op
    expect(await call(srv, "POST", `/api/sessions/${sessionId("agent:helper:stock")}/stop`, {})).toEqual({ status: 200, body: {} });
    s.leave();
  });

  it("starts a session in a project: 201, its first turn runs, git is read in the project's folder", async () => {
    const bad = (body: unknown) => call(srv, "POST", "/api/sessions", body).then(r => r.status);
    expect(await bad({ space: "default", agent, text: "" })).toBe(400);
    expect(await bad({ space: "default", agent, text: "x".repeat(16001) })).toBe(400);
    expect(await bad({ space: "default", agent: { chart: "nope", agent: "nobody" }, text: "Hello" })).toBe(404);
    expect(await bad({ space: "default", agent, project: "app", text: "Hello" })).toBe(404);
    expect(await bad({ space: "elsewhere", agent, text: "Hello" })).toBe(404);
    const r = await call(srv, "POST", "/api/sessions", { space: "default", agent, project: "site", text: "Change the prices for January with a tool" });
    expect(r.status).toBe(201);
    const row = r.body.session;
    expect(row).toMatchObject({ space: "default", agent: { chart: "runtime-openclaw", agent: "main" }, title: "Change the prices for January with a tool", state: "running", project: { id: "site", title: "Site" }, git: { branch: "prices-january", added: 6, removed: 3 } });
    const s = await follow(srv, row.id);
    await until(() => s.events.some(e => e[0] === "state" && e[1].state === null));
    const one = await call(srv, "GET", `/api/sessions/${row.id}`);
    expect(one.body.items.map((i: any) => i.kind)).toEqual(["owner", "step", "agent"]);
    // the step's path is said from the session's folder, never the folder itself
    expect(one.body.items[1].paths).toEqual(["notes.md"]);
    expect(JSON.stringify(one.body)).not.toContain(home);
    s.leave();
    const listed = (await call(srv, "GET", "/api/sessions?space=default&project=site")).body.sessions;
    expect(listed.map((x: any) => x.id)).toEqual([row.id]);
    expect(listed[0].git).toEqual({ branch: "prices-january", added: 6, removed: 3 });
    expect((await call(srv, "GET", `/api/sessions/${row.id}/changes`)).body).toEqual({ branch: "prices-january", files: [{ path: "src/pages/prices.html", added: 6, removed: 3 }] });
    expect((await call(srv, "GET", `/api/sessions/${row.id}/changes?file=src/pages/prices.html`)).body.patch).toContain("+6.50");
    expect((await call(srv, "GET", `/api/sessions/${MAIN}/changes`)).body).toEqual({ branch: null, files: [] });
    // what the server keeps of the session it started: its folder, in a file of the owner's only
    const kept = join(home, ".local/state/alta/sessions.json");
    expect(statSync(kept).mode & 0o777).toBe(0o600);
    expect(Object.values(JSON.parse(readFileSync(kept, "utf8")).sessions)).toEqual([{ cwd: project, title: "Change the prices for January with a tool", at: expect.any(String) }]);
    expect(readFileSync(kept, "utf8")).not.toContain("with a tool\\n");
  });

  it("renames a session with the owner's own title, and closes one: it leaves the list, the runtime keeps it", async () => {
    const STOCK = sessionId("agent:helper:stock");
    expect((await call(srv, "POST", `/api/sessions/${STOCK}/title`, { title: "  " })).status).toBe(400);
    expect((await call(srv, "POST", `/api/sessions/${sessionId("agent:main:none")}/title`, { title: "x" })).status).toBe(404);
    expect(await call(srv, "POST", `/api/sessions/${STOCK}/title`, { title: " Flour\nfor January " })).toEqual({ status: 200, body: { title: "Flour for January" } });
    const rows = (await call(srv, "GET", "/api/sessions?space=default")).body.sessions;
    expect(rows.find((r: any) => r.id === STOCK).title).toBe("Flour for January");
    expect((await call(srv, "GET", `/api/sessions/${STOCK}`)).body.session.title).toBe("Flour for January");
    // closed: out of the list, still readable, and nothing is deleted in the runtime
    expect(await call(srv, "POST", `/api/sessions/${STOCK}/close`, {})).toEqual({ status: 200, body: {} });
    expect((await call(srv, "GET", "/api/sessions?space=default")).body.sessions.map((r: any) => r.id)).not.toContain(STOCK);
    expect((await call(srv, "GET", `/api/sessions/${STOCK}`)).status).toBe(200);
    expect(JSON.parse(readFileSync(join(home, ".fake-openclaw-sessions.json"), "utf8")).sessions["agent:helper:stock"]).toBeTruthy();
    expect((await call(srv, "POST", `/api/sessions/${sessionId("agent:main:none")}/close`, {})).status).toBe(404);
  });
});

describe("a server started without --allow-ask", () => {
  let srv: Running;
  const home = realpathSync(mkdtempSync(join(tmpdir(), "alta-sessions-ro-")));
  beforeAll(async () => {
    writeFileSync(join(home, ".fake-openclaw-sessions.json"), JSON.stringify({ sessions: { "agent:main:main": { updatedAt: "2026-12-14T10:00:00.000Z", messages: [{ role: "user", text: "Good morning" }] } } }));
    srv = await launchServer([], { env: sandboxEnv(home), home });
  });
  afterAll(() => srv.stop());

  it("reads, and refuses every word to an agent; stop needs no capability", async () => {
    const id = sessionId("agent:main:main");
    expect((await call(srv, "GET", "/api/sessions?space=default")).body.sessions).toHaveLength(1);
    expect((await call(srv, "GET", `/api/sessions/${id}`)).body.items).toHaveLength(1);
    const off = { status: 403, body: { error: "turned off", cap: "ask", flag: "--allow-ask" } };
    expect(await call(srv, "POST", "/api/sessions", { space: "default", agent: { chart: "runtime-openclaw", agent: "main" }, text: "Hello" })).toEqual(off);
    expect(await call(srv, "POST", `/api/sessions/${id}/send`, { text: "Hello" })).toEqual(off);
    expect(await call(srv, "POST", `/api/sessions/${id}/answer`, { ask: "a1", option: "x" })).toEqual(off);
    expect(await call(srv, "POST", `/api/sessions/${id}/mode`, { mode: "low" })).toEqual(off);
    expect(await call(srv, "POST", `/api/sessions/${id}/stop`, {})).toEqual({ status: 200, body: {} });
    expect(calls(home).filter(c => c.bin === "openclaw-acp").map(c => c.argv[0])).not.toContain("session/prompt");
    // the common checks hold for these routes too
    expect((await fetch(`${srv.base}/api/sessions?space=default`)).status).toBe(403);
  });
});
