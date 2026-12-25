// The slices of spaces, Alta's MCP server, knowledge, decisions and threads, wired to each other on the owner's server
// (RFCs 0020 to 0023): two instances in two spaces, each with its own token, over the real server's HTTP; the space on
// the envelope of every event a slice says; the routes of /api/spaces/ served by their own files; the profile blocks
// that wait as items of the owner's queue; a thread's result written into the knowledge of its space; a flow added by
// an instance runs in its space. In a temporary home with the fakes and ALTA_SANDBOX=1.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, ROOT, sandboxEnv, type Running } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const HOME = mkdtempSync(join(tmpdir(), "alta-wave2-"));
const ENV = sandboxEnv(HOME, { ALTA_EVENTS_HOME: join(HOME, "events") });
Object.assign(process.env, ENV);
for (const k of ["INNGEST_EVENT_KEY", "INNGEST_DEV", "ALTA_EVENTS", "ALTA_FLOWS_HOME"]) delete process.env[k];

const tokens = await import("../server/alta-mcp/tokens.mjs" as any);
const charts = await import("../server/lib/charts.mjs" as any);

const SPACES = [["default", "This machine"], ["bakery", "Bakery"], ["atelier", "Atelier"]];
/** An instance of an example chart in a space: its release record where alta-spaces-0.1 §2 keeps it. */
function install(example: string, space: string, at: string) {
  const id = chartAt(join(ROOT, example, "chart.json")).id;
  const folder = join(HOME, "charts", `${space}-${id}`);
  cpSync(join(ROOT, example), folder, { recursive: true });
  const dir = join(HOME, ".local/state/alta/spaces", space, "charts", id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "release.json"), JSON.stringify({ chart: id, space, version: "0.1.0", revision: 1, folder, installedAt: at }));
  return id;
}
const token = (space: string, chart: string) => {
  const t = tokens.newToken();
  tokens.keepToken(space, chart, t.hash, { home: HOME });
  return t.token.toString("utf8");
};
const journal = () => {
  const f = join(HOME, "events/events.jsonl");
  return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l)) : [];
};

let srv: Running;
const tok: Record<string, string> = {};

beforeAll(async () => {
  mkdirSync(join(HOME, ".config/alta"), { recursive: true });
  writeFileSync(join(HOME, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: SPACES.map(([id, title]) => ({ id, title, createdAt: "2026-12-14T10:00:00Z" })) }));
  writeFileSync(join(HOME, ".config/alta/system.toml"), 'target = "m-test01"\n');
  // bakery: a lead that keeps the knowledge, and a writer; atelier: another lead, its own writer (the same chart, a
  // second instance), and a marketing chart that reads the knowledge.
  install("examples/space/director", "bakery", "2026-12-01T00:00:00Z");
  install("examples/threads/writer", "bakery", "2026-12-01T00:01:00Z");
  install("examples/threads/lead", "atelier", "2026-12-02T00:00:00Z");
  install("examples/threads/writer", "atelier", "2026-12-02T00:01:00Z");
  install("examples/space/marketing", "atelier", "2026-12-02T00:02:00Z");
  tok.director = token("bakery", "director");
  tok.bakeryWriter = token("bakery", "writer");
  tok.lead = token("atelier", "lead");
  tok.marketing = token("atelier", "marketing");
  srv = await launchServer(["--allow-ask"], { env: ENV, home: HOME, timeoutMs: 20000 });
}, 30000);
afterAll(() => srv?.stop());

const mcp = (t: string, body: unknown) => new Promise<{ status: number; json: any }>((resolve, reject) => {
  const data = JSON.stringify(body);
  const req = request({ host: "127.0.0.1", port: srv.port, path: "/mcp", method: "POST", headers: { "Content-Type": "application/json", Host: `127.0.0.1:${srv.port}`, Authorization: `Bearer ${t}` } }, res => {
    let s = ""; res.on("data", c => (s += c)); res.on("end", () => resolve({ status: res.statusCode!, json: s ? JSON.parse(s) : null }));
  });
  req.on("error", reject); req.end(data);
});
let rid = 0;
async function tool(t: string, name: string, args: Record<string, unknown> = {}) {
  await mcp(t, { jsonrpc: "2.0", id: ++rid, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "0" } } });
  const r = await mcp(t, { jsonrpc: "2.0", id: ++rid, method: "tools/call", params: { name, arguments: args } });
  expect(r.status).toBe(200);
  return r.json.result as { isError: boolean; structuredContent: any };
}
const api = async (method: string, path: string, body?: unknown) => {
  const r = await fetch(`${srv.base}${path}`, { method, headers: { "X-Alta-Token": "test-token", "Content-Type": "application/json", ...(method !== "GET" ? { Origin: srv.base } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  return { status: r.status, body: await r.json().catch(() => null) };
};

describe("two instances in two spaces, each with its token, over the server's HTTP", () => {
  it("the release records are read under each space: the same chart is two instances", () => {
    expect(charts.instances(HOME).filter((x: any) => x.id === "writer").map((x: any) => x.scope)).toEqual(["atelier", "bakery"]);
    expect(charts.readRelease("writer", "bakery", HOME)).toMatchObject({ space: "bakery" });
    expect(charts.readRelease("writer", "default", HOME)).toBeNull();
  });

  it("each token lists only the tools its instance's agents allow", async () => {
    const list = async (t: string) => { await mcp(t, { jsonrpc: "2.0", id: ++rid, method: "initialize", params: { protocolVersion: "2025-06-18" } }); return (await mcp(t, { jsonrpc: "2.0", id: ++rid, method: "tools/list" })).json.result.tools.map((x: any) => x.name).sort(); };
    expect(await list(tok.director)).toEqual(["knowledge_propose", "knowledge_read", "knowledge_search", "knowledge_write"]);
    expect(await list(tok.lead)).toEqual(["thread_open", "thread_read"]);
  });

  it("a knowledge write in one space is invisible to the other", async () => {
    const w = await tool(tok.director, "knowledge_write", { kind: "owner.said", title: "Sundays", body: "A brunch box every Sunday." });
    expect(w).toMatchObject({ isError: false, structuredContent: { id: expect.stringMatching(/^d-/) } });
    const id = w.structuredContent.id;
    expect((await tool(tok.director, "knowledge_search", { q: "brunch" })).structuredContent.rows.map((d: any) => d.id)).toContain(id);
    const there = await tool(tok.marketing, "knowledge_search", { q: "brunch" });
    expect(there.isError).toBe(false);
    expect(JSON.stringify(there.structuredContent)).not.toContain(id);
    const read = await tool(tok.marketing, "knowledge_read", { document: id });
    expect(read.isError).toBe(true);
    // The event of the write carries the space of the token on its envelope.
    expect(journal().filter(e => e.name === "knowledge.document.added").at(-1)).toMatchObject({ source: "knowledge", space: "bakery" });
  });

  it("a thread cannot be opened across spaces; one in the space opens there, its event in that space", async () => {
    const across = await tool(tok.lead, "thread_open", { to: "director", subject: "Prices", text: "What are the prices?" });
    expect(across).toMatchObject({ isError: true, structuredContent: { details: { code: "NoPeer" } } });
    const here = await tool(tok.lead, "thread_open", { to: "role:member", task: "post.draft", subject: "A post", text: "A post about the new bread." });
    expect(here.isError).toBe(false);
    const thread = here.structuredContent.thread;
    expect(existsSync(join(HOME, ".local/share/alta/spaces/atelier/threads", thread))).toBe(true);
    expect(existsSync(join(HOME, ".local/share/alta/spaces/bakery/threads", thread))).toBe(false);
    expect(journal().find(e => e.name === "thread.opened" && e.data?.thread === thread)).toMatchObject({ source: "threads", space: "atelier" });
    // The writer of bakery, the same chart, does not see it.
    const other = await tool(tok.bakeryWriter, "thread_read", {});
    expect(JSON.stringify(other.structuredContent)).not.toContain(thread);
  });
});

describe("the space on the envelope of each slice's events", () => {
  it("the event tool, the knowledge, the threads and the decisions say their space", async () => {
    const { eventsTools } = await import("../server/alta-mcp/tools/events.mjs" as any);
    const emit = eventsTools().find((t: any) => t.name === "event_emit");
    const said = await emit.handler({ home: HOME, space: "bakery", chart: "director", instance: "bakery/director", agent: null, now: new Date() }, { name: "custom.bread.ready", data: { n: 3 } }).catch((e: any) => e);
    expect(said).toMatchObject({ name: "custom.bread.ready", space: "bakery" });
    expect(journal().filter(e => e.name === "custom.bread.ready").at(-1)).toMatchObject({ source: "agent", space: "bakery" });
    await emit.handler({ home: HOME, space: null, chart: "x", instance: "machine/x", agent: null, now: new Date() }, { name: "custom.machine.ready" });
    expect(journal().filter(e => e.name === "custom.machine.ready").at(-1).space).toBeUndefined();

    const S = await import("../server/knowledge/store.mjs" as any);
    const store = S.openSpace("bakery", { home: HOME });
    expect(S.propose(store, { chart: "director", agent: "director", block: "offer", text: "Bread and pastries.", why: "Said." })).toMatchObject({ ok: true });
    expect(journal().filter(e => e.name === "knowledge.block.proposed").at(-1)).toMatchObject({ source: "knowledge", space: "bakery" });

    const { buildOnce } = await import("../server/decisions/build.mjs" as any);
    const q = await buildOnce({ blocks: () => S.waitingBlockSources({ home: HOME }) }, new Date().toISOString(), HOME);
    expect(q.open.find((d: any) => d.kind === "block")).toMatchObject({ id: "block:bakery:offer", space: "bakery" });
    expect(journal().find(e => e.name === "decision.opened" && e.data?.decision === "block:bakery:offer")).toMatchObject({ source: "decisions", space: "bakery" });
  });
});

describe("knowledge and the owner's queue", () => {
  it("a proposed block is an item of the queue; the owner's confirmation through the profile's route closes it", async () => {
    const S = await import("../server/knowledge/store.mjs" as any);
    const D = await import("../server/decisions/store.mjs" as any);
    const { buildOnce } = await import("../server/decisions/build.mjs" as any);
    const store = S.openSpace("bakery", { home: HOME });
    const deps = { blocks: () => S.waitingBlockSources({ home: HOME }) };
    expect(S.waitingBlockSources({ home: HOME })).toEqual([expect.objectContaining({ space: "bakery", key: "offer", title: expect.objectContaining({ en: "What is sold" }) })]);
    const off = S.onBlockChange((e: any) => D.noteBlockAnswer(e, HOME));
    try {
      const rev = S.profileView(store).blocks.offer.rev;
      expect(S.ownerGesture(store, "offer", { do: "confirm", rev })).toMatchObject({ ok: true });
    } finally { off(); }
    expect(S.waitingBlockSources({ home: HOME })).toEqual([]);
    const q = await buildOnce(deps, new Date().toISOString(), HOME);
    expect(q.open.find((d: any) => d.id === "block:bakery:offer")).toBeUndefined();
    expect(q.closed.find((d: any) => d.id === "block:bakery:offer")).toMatchObject({ outcome: "confirmed", by: "owner" });
  });
});

describe("the threads write their result into the knowledge of their space", () => {
  it("the writer the server gives the threads is the knowledge store's", async () => {
    const S = await import("../server/knowledge/store.mjs" as any);
    const r = S.writeThreadResult("atelier", { title: "A post", thread: "th-abcdefabcdef", body: "Drafted.", kind: "owner.note", by: "someone" }, { home: HOME });
    expect(r).toMatchObject({ ok: true, id: expect.stringMatching(/^d-/) });
    const doc = S.readDocument(S.openSpace("atelier", { home: HOME }), r.id);
    expect(doc.header).toMatchObject({ kind: "thread.result", source: "thread", by: "engine", thread: "th-abcdefabcdef" });
    expect(S.readDocument(S.openSpace("bakery", { home: HOME }), r.id).ok).toBe(false);
  });
});

describe("the routes of /api/spaces/ are served by their own files", () => {
  it("the spaces' routes and the knowledge's routes each answer their own paths", async () => {
    expect((await api("POST", "/api/spaces/atelier/remove/plan", {}))).toMatchObject({ status: 200, body: { plan: { space: { id: "atelier" } } } });
    // Without --allow-install the spaces' writes are refused by their own capability, not answered by another file.
    expect((await api("POST", "/api/spaces/atelier/title", { title: "Atelier Nord" })).status).toBe(403);
    expect((await api("GET", "/api/spaces/bakery/profile"))).toMatchObject({ status: 200, body: { space: "bakery", blocks: { offer: { state: "confirmed" } } } });
    expect((await api("GET", "/api/spaces/bakery/documents"))).toMatchObject({ status: 200 });
    expect((await api("GET", "/api/spaces/nowhere/profile")).status).toBe(404);
    expect((await api("POST", "/api/spaces/bakery/reindex", {})).status).toBe(200);
  });
});

describe("a flow added by an instance runs in its space", () => {
  it("the space of a flow is the space of the instance whose chart ships it", () => {
    expect(charts.flowSpace({ id: "campaign", chart: "marketing" })).toBe("atelier");
    expect(charts.flowSpace({ id: "campaign", chart: "other" })).toBeUndefined();
    expect(charts.flowSpace({ id: "nothing-ships-this" })).toBeUndefined();
  });
  it("the knowledge reads the blocks of the run's space", async () => {
    const { waitingBlocks } = await import("../server/knowledge/requires.mjs" as any);
    // writer is installed in two spaces: without the run's space, no space is known; with it, that space's profile.
    expect(waitingBlocks("director", { offer: {} }, { home: HOME, space: "bakery" })).toEqual([]);
    expect(waitingBlocks("director", { offer: {} }, { home: HOME, space: "atelier" })).toEqual(["offer"]);
  });
});
