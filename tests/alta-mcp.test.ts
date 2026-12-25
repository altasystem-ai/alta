// Alta's own MCP server, one registration per instance (RFC 0020 §6): the generated part `alta` and its proof, the
// token (only its hash kept, the space and the chart told by the token alone), the `as` check, the loader of the tool
// files, the server over HTTP on the loopback, the events tools carrying the space, the switch of the server's name in
// an agent's units, and the executors alta.connect / alta.disconnect through the OpenClaw adapter with the fake
// openclaw of tests/fakes. Everything in a temporary home.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer, request, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calls, ROOT, sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const HOME = mkdtempSync(join(tmpdir(), "alta-mcp-"));
Object.assign(process.env, sandboxEnv(HOME));
for (const k of ["INNGEST_EVENT_KEY", "INNGEST_DEV", "ALTA_EVENTS", "ALTA_FLOWS_HOME", "ALTA_EVENTS_HOME"]) delete process.env[k];

const M = await import("../core/charts/mcp");
const T = await import("../core/runtimes/tools");
const J = await import("../runtimes/lib/tools.mjs" as any);
const { checkChart } = await import("../core/charts/chart");
const { checkProblems, CHECK_TYPE_IDS } = await import("../core/steps/checks");
const { installPlan } = await import("../core/charts/plan");
const { altaServerName } = await import("../core/spaces/spaces");
const tokens = await import("../server/alta-mcp/tokens.mjs" as any);
const { resolveAgent } = await import("../server/alta-mcp/as.mjs" as any);
const { loadTools, toolProblems } = await import("../server/alta-mcp/loader.mjs" as any);
const { mcpHandler } = await import("../server/alta-mcp/server.mjs" as any);
const { eventsTools } = await import("../server/alta-mcp/tools/events.mjs" as any);
const { renderInput } = await import("../server/runtimes/render-input.mjs" as any);

const OPENCLAW = JSON.parse(readFileSync(join(ROOT, "runtimes/openclaw/runtime.json"), "utf8"));
const HERMES = JSON.parse(readFileSync(join(ROOT, "runtimes/hermes/runtime.json"), "utf8"));
const SOCIAL = join(ROOT, "examples/chart-agent/social-posts");

/** A chart of two agents: both may say events, both may write knowledge, only `editor` may read it. */
const team = (id = "desk") => ({
  ...chartAt(join(SOCIAL, "chart.json")), id, space: undefined, mcp: undefined,
  agents: [
    { id: "writer", name: { en: "Writer", fr: "Rédaction" }, files: ["SOUL.md"], permissions: { tools: { allow: ["fs.read", "mcp.alta.event_emit", "knowledge.write"], deny: ["shell.run"] } } },
    { id: "editor", name: { en: "Editor", fr: "Édition" }, files: ["SOUL.md"], permissions: { tools: { allow: ["mcp.alta.event_emit", "mcp.alta.event_names", "knowledge.write", "knowledge.read"], deny: [] } } },
    { id: "quiet", name: { en: "Quiet", fr: "Calme" }, files: ["SOUL.md"], permissions: { tools: { allow: ["fs.read", "knowledge.read"], deny: ["knowledge.read"] } } },
  ],
  parts: [{ id: "writer", do: "agent.create", args: { agent: "writer" }, undo: "archive", proof: [{ type: "agent", id: "writer" }] }],
});

/** Installs a chart in a scope: its folder and its release record where alta-spaces-0.1 §2 keeps it. */
function install(chart: any, scope: string) {
  const folder = join(HOME, "charts", `${scope}-${chart.id}`);
  cpSync(SOCIAL, folder, { recursive: true });
  writeFileSync(join(folder, "chart.json"), JSON.stringify(chart));
  const dir = scope === "machine" ? join(HOME, ".local/state/alta/charts", chart.id) : join(HOME, ".local/state/alta/spaces", scope, "charts", chart.id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "release.json"), JSON.stringify({ chart: chart.id, version: "0.1.0", folder, revision: 1 }));
  return dir;
}
const spaces = (...ids: string[]) => {
  mkdirSync(join(HOME, ".config/alta"), { recursive: true });
  writeFileSync(join(HOME, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: ids.map(id => ({ id, title: id === "default" ? "This machine" : "Atelier Nord", createdAt: "2026-12-14T10:00:00Z" })) }));
};

describe("the generated part alta (core)", () => {
  it("a chart whose agents allow a tool of Alta's server gets the part alta, first, with its proof and alive proof", () => {
    const c = team() as any;
    expect(M.altaToolsOf(c)).toEqual([
      { agent: "writer", tools: ["mcp.alta.event_emit", "knowledge.write"] },
      { agent: "editor", tools: ["mcp.alta.event_emit", "mcp.alta.event_names", "knowledge.write", "knowledge.read"] },
    ]);
    expect(M.altaPart(c)).toMatchObject({ id: "alta", do: "alta.connect", undo: "auto", proof: [{ type: "alta-mcp", chart: "desk" }] });
    expect(M.altaAlive(c)).toEqual([{ id: "alta", check: { type: "alta-mcp", chart: "desk" }, every: "1h", part: "alta" }]);
    // none for a chart whose agents allow none of them (a denied one does not count)
    expect(M.altaPart({ id: "x", agents: [{ id: "a", permissions: { tools: { allow: ["knowledge.read", "fs.read"], deny: ["knowledge.read"] } } }] })).toBeUndefined();
    expect(M.altaToolMatches("mcp.alta.knowledge_read", "knowledge.read")).toBe(true);
    expect(M.altaToolMatches("mcp.alta.event_emit", "knowledge.read")).toBe(false);
  });
  it("the install plan runs alta.connect for the chart before its own parts; the removal runs alta.disconnect", () => {
    const c = team() as any;
    expect(checkChart(c, {}).filter(p => /alta|capabilit/.test(p))).toEqual([]);
    const plan = installPlan(c, {}) as any;
    const steps = plan.install.steps.filter((s: any) => s.run && s.id.startsWith("part-")).map((s: any) => [s.id, s.run.do, s.run.args]);
    expect(steps[0]).toEqual(["part-alta", "alta.connect", { chart: "desk" }]);
    expect(plan.install.steps.find((s: any) => s.id === "part-alta").check).toEqual({ type: "alta-mcp", chart: "desk" });
    expect(plan.remove.steps.find((s: any) => s.run.do === "alta.disconnect")).toMatchObject({ title: { en: "Take Alta's tools away" }, run: { args: { chart: "desk" } } });
  });
  it("no chart declares Alta's own server; the check alta-mcp takes nothing but a chart id and the instance's space", () => {
    const c = team() as any;
    c.mcp = { events: { from: { alta: "events" } } };
    expect(checkChart(c, {}).join("\n")).toMatch(/Alta's own server is never declared.*\(chart\.mcp-alta\)/);
    expect(CHECK_TYPE_IDS).toContain("alta-mcp");
    expect(checkProblems("p", { type: "alta-mcp" })).toEqual([]);
    expect(checkProblems("p", { type: "alta-mcp", chart: "desk" })).toEqual([]);
    expect(checkProblems("p", { type: "alta-mcp", chart: "desk", space: "atelier-nord" })).toEqual([]);
    expect(checkProblems("p", { type: "alta-mcp", space: "machine" })).toHaveLength(1);
    expect(checkProblems("p", { type: "alta-mcp", space: "Not--One" })).toHaveLength(1);
    expect(checkProblems("p", { type: "alta-mcp", server: "x" })).toHaveLength(1);
    // the runtime's check `mcp` may name the address the server is saved at (what alta-mcp compares): https, or loopback http
    expect(checkProblems("p", { type: "mcp", server: "alta-0123456789", url: "http://127.0.0.1:8790/mcp" })).toEqual([]);
    expect(checkProblems("p", { type: "mcp", server: "linear", url: "https://mcp.linear.app/mcp" })).toEqual([]);
    expect(checkProblems("p", { type: "mcp", server: "linear", url: "http://example.com/mcp" })).toHaveLength(1);
    expect(checkProblems("p", { type: "mcp", server: "linear", url: "https://u:p@example.com/mcp" })).toHaveLength(1);
  });
  it("an agent's units name its own instance's server: alta__<tool> becomes alta-<10 hex>__<tool>, the same in core and for adapters", () => {
    const alta = altaServerName("atelier-nord", "desk");
    const on = T.translateTools({ allow: ["mcp.alta.event_emit", "knowledge.read", "fs.read"], deny: [] }, OPENCLAW).on;
    expect(on).toEqual(["alta__event_emit", "alta__knowledge_read", "read"]);
    expect(T.altaUnits(on, OPENCLAW, alta)).toEqual([`${alta}__event_emit`, `${alta}__knowledge_read`, "read"]);
    expect(T.altaUnits(["mcp__alta__thread_open", "mcp__gbrain__recall", "file"], HERMES, alta)).toEqual([`mcp__${alta}__thread_open`, "mcp__gbrain__recall", "file"]);
    expect(T.altaUnits(on, OPENCLAW, undefined)).toEqual(on);
    expect(J.altaUnits(on, OPENCLAW, alta)).toEqual(T.altaUnits(on, OPENCLAW, alta));
    expect(J.ALTA_SERVED).toEqual(T.ALTA_SERVED);
  });
});

describe("the token of an instance", () => {
  it("only its hash is kept (mode 600); the token tells the space and the chart; a space gone, or the record taken away, stops it", () => {
    spaces("default", "atelier-nord");
    install(team(), "atelier-nord");
    const { token, hash } = tokens.newToken();
    const t = token.toString("utf8");
    expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/);
    tokens.keepToken("atelier-nord", "desk", hash, { home: HOME });
    const file = tokens.tokenPath("atelier-nord", "desk", HOME);
    expect(file).toBe(join(HOME, ".local/state/alta/spaces/atelier-nord/charts/desk/alta-token.json"));
    expect(readFileSync(file, "utf8")).not.toContain(t);
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(tokens.instanceOfToken(t, HOME)).toEqual({ scope: "atelier-nord", chart: "desk", space: "atelier-nord" });
    expect(tokens.instanceOfToken(t.slice(0, -1) + (t.endsWith("A") ? "B" : "A"), HOME)).toBeNull();
    expect(tokens.hasToken("atelier-nord", "desk", HOME)).toBe(true);
    spaces("default");
    expect(tokens.instanceOfToken(t, HOME)).toBeNull();
    spaces("default", "atelier-nord");
    expect(tokens.dropToken("atelier-nord", "desk", HOME)).toBe(true);
    expect(tokens.instanceOfToken(t, HOME)).toBeNull();
  });
});

describe("as: which agent of the instance a call speaks as", () => {
  const c = team();
  const refused = (f: () => unknown) => { try { f(); return null; } catch (e: any) { return e.code; } };
  it("one agent allows the tool: that one; several: as is needed and checked; none: refused", () => {
    expect(resolveAgent(c, "knowledge.read", {}, true)).toEqual({ agent: "editor" });
    expect(refused(() => resolveAgent(c, "knowledge.write", {}, true))).toBe("AgentMissing");
    expect(resolveAgent(c, "knowledge.write", { as: "writer" }, true)).toEqual({ agent: "writer" });
    expect(refused(() => resolveAgent(c, "knowledge.write", { as: "quiet" }, true))).toBe("AgentUnknown");
    expect(refused(() => resolveAgent(c, "knowledge.propose", {}, true))).toBe("NotAllowed");
    expect(resolveAgent(c, "mcp.alta.event_emit", {}, false)).toEqual({ agent: null });
  });
});

describe("the tool files", () => {
  it("the folder loads, the events tools among them; a tool that breaks the contract is said", async () => {
    const all = await loadTools();
    expect(all.filter((t: any) => t.file === "events.mjs").map((t: any) => [t.tool, t.name])).toEqual([["mcp.alta.event_emit", "event_emit"], ["mcp.alta.event_names", "event_names"]]);
    const ok = { tool: "knowledge.read", name: "knowledge_read", description: "Reads.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, handler: async () => ({}) };
    expect(toolProblems(ok)).toEqual([]);
    expect(toolProblems({ ...ok, name: "read" }).join()).toMatch(/MCP name of knowledge.read is knowledge_read/);
    expect(toolProblems({ ...ok, tool: "fs.read" }).join()).toMatch(/tool is an Alta tool/);
    expect(toolProblems({ ...ok, inputSchema: { type: "object", properties: {} } }).join()).toMatch(/additionalProperties: false/);
    expect(toolProblems({ ...ok, inputSchema: { type: "object", properties: { as: { type: "string" } }, required: ["as"], additionalProperties: false } }).join()).toMatch(/as is an optional string/);
  });
});

describe("the server over HTTP, on the loopback", () => {
  let server: Server, port = 0;
  const said: any[] = [];
  const seen: any[] = [];
  const fakeEm = {
    E: { isSayable: (n: string) => n.startsWith("custom.") || n.startsWith("chart.") },
    emit: (name: string, data: any, o: any) => { said.push({ name, data, ...o }); return { ok: true, event: { id: o.id ?? "evt-1", name, at: "2026-12-14T10:00:00Z", ...(o.space ? { space: o.space } : {}) } }; },
    declaredEvents: () => ({}), flush: async () => ({ left: 0 }), toInngest: () => false,
  };
  const write = { tool: "knowledge.write", name: "knowledge_write", description: "Writes a document.",
    inputSchema: { type: "object", properties: { title: { type: "string", maxLength: 40 }, as: { type: "string" } }, required: ["title"], additionalProperties: false },
    handler: async (ctx: any, args: any) => { seen.push({ ctx, args }); if (args.title === "no") throw { code: "Refused", message: "not this one" }; return { id: "doc-1", by: ctx.chart, agent: ctx.agent }; } };
  const read = { tool: "knowledge.read", name: "knowledge_read", description: "Reads.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, handler: async (ctx: any) => ({ space: ctx.space, instance: ctx.instance }) };
  const propose = { ...read, tool: "knowledge.propose", name: "knowledge_propose" };
  let spaceToken = "", machineToken = "";

  beforeAll(async () => {
    spaces("default", "atelier-nord");
    install(team(), "atelier-nord");
    install({ ...team("ledger"), kind: "module" }, "machine");
    const a = tokens.newToken(); tokens.keepToken("atelier-nord", "desk", a.hash, { home: HOME }); spaceToken = a.token.toString();
    const b = tokens.newToken(); tokens.keepToken("machine", "ledger", b.hash, { home: HOME }); machineToken = b.token.toString();
    const handle = mcpHandler({ home: HOME, tools: async () => [...eventsTools(fakeEm), write, read, propose], now: () => new Date("2026-12-14T10:00:00Z") });
    server = createServer((req, res) => { handle(req, res); });
    await new Promise<void>(r => server.listen(0, "127.0.0.1", () => r()));
    port = (server.address() as any).port;
  });
  afterAll(() => server?.close());

  const post = (body: unknown, headers: Record<string, string> = {}, method = "POST") => new Promise<{ status: number; json: any; headers: any }>((resolve, reject) => {
    const data = typeof body === "string" ? body : JSON.stringify(body);
    const req = request({ host: "127.0.0.1", port, path: "/mcp", method, headers: { "Content-Type": "application/json", Host: `127.0.0.1:${port}`, ...headers } }, res => {
      let s = ""; res.on("data", c => (s += c)); res.on("end", () => resolve({ status: res.statusCode!, json: s ? JSON.parse(s) : null, headers: res.headers }));
    });
    req.on("error", reject); req.end(method === "POST" ? data : undefined);
  });
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const rpc = (id: number, method: string, params: unknown = {}) => ({ jsonrpc: "2.0", id, method, params });
  const call = (token: string, name: string, args: unknown, id = 9) => post(rpc(id, "tools/call", { name, arguments: args }), as(token));

  it("refuses before reading: no token, a wrong one, an Origin, another Host, a GET", async () => {
    expect((await post(rpc(1, "tools/list"))).status).toBe(401);
    expect((await post(rpc(1, "tools/list"), as("x".repeat(43)))).status).toBe(401);
    expect((await post(rpc(1, "tools/list"), { ...as(spaceToken), Origin: "http://evil.example" })).status).toBe(403);
    expect((await post(rpc(1, "tools/list"), { ...as(spaceToken), Host: `evil.example:${port}` })).status).toBe(403);
    expect((await post("", as(spaceToken), "GET")).status).toBe(405);
    expect((await post(rpc(1, "tools/list"), { ...as(spaceToken), "Content-Type": "text/plain" })).status).toBe(415);
  });
  it("the handshake, then only the tools an agent of the instance allows", async () => {
    const init = await post(rpc(1, "initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "0" } }), as(spaceToken));
    expect(init.json.result.serverInfo.name).toBe("alta");
    expect((await post({ jsonrpc: "2.0", method: "notifications/initialized" }, as(spaceToken))).status).toBe(202);
    const list = await post(rpc(2, "tools/list"), as(spaceToken));
    expect(list.json.result.tools.map((t: any) => t.name)).toEqual(["event_emit", "event_names", "knowledge_write", "knowledge_read"]);
  });
  it("a stateless client (2026-07-28): discover and the list say for how long and for whom they hold", async () => {
    const _meta = { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {}, "io.modelcontextprotocol/clientInfo": { name: "t", version: "0" } };
    const d = await post(rpc(1, "server/discover", { _meta }), as(spaceToken));
    expect(d.json.result).toMatchObject({ resultType: "complete", ttlMs: 0, cacheScope: "private" });
    expect(d.json.result.supportedVersions).toContain("2026-07-28");
    const list = await post(rpc(2, "tools/list", { _meta }), as(spaceToken));
    expect(list.json.result).toMatchObject({ resultType: "complete", ttlMs: 0, cacheScope: "private" });
    expect(list.json.result.tools.map((t: any) => t.name)).toEqual(["event_emit", "event_names", "knowledge_write", "knowledge_read"]);
  });
  it("an event carries the space of the token, never one an argument names", async () => {
    await post(rpc(1, "initialize", { protocolVersion: "2025-06-18" }), as(spaceToken));
    const r = await call(spaceToken, "event_emit", { name: "custom.posts.ready", data: { post: "p-1" } });
    expect(r.json.result).toMatchObject({ isError: false, structuredContent: { name: "custom.posts.ready", space: "atelier-nord" } });
    expect(said.at(-1)).toMatchObject({ name: "custom.posts.ready", source: "agent", space: "atelier-nord" });
    expect((await call(spaceToken, "event_emit", { name: "custom.x", space: "default" })).json.result.isError).toBe(true);
    expect((await call(spaceToken, "event_emit", { name: "flow.run.done" })).json.result.content[0].text).toMatch(/said by the engine/);
  });
  it("as is checked; the handler gets the space, the chart, the instance and the agent from the token", async () => {
    await post(rpc(1, "initialize", { protocolVersion: "2025-06-18" }), as(spaceToken));
    const missing = await call(spaceToken, "knowledge_write", { title: "t" });
    expect(missing.json.result).toMatchObject({ isError: true, structuredContent: { details: { code: "AgentMissing" } } });
    const unknown = await call(spaceToken, "knowledge_write", { title: "t", as: "quiet" });
    expect(unknown.json.result.structuredContent.details.code).toBe("AgentUnknown");
    const ok = await call(spaceToken, "knowledge_write", { title: "t", as: "writer" });
    expect(ok.json.result).toMatchObject({ isError: false, structuredContent: { id: "doc-1", by: "desk", agent: "writer" } });
    expect(seen.at(-1).ctx).toMatchObject({ home: HOME, space: "atelier-nord", chart: "desk", instance: "atelier-nord/desk", agent: "writer" });
    expect(seen.at(-1).args).toEqual({ title: "t" });
    expect((await call(spaceToken, "knowledge_write", { title: "no", as: "editor" })).json.result).toMatchObject({ isError: true, structuredContent: { error: "not this one", details: { code: "Refused" } } });
    // a tool no agent of the instance allows is not there
    expect((await call(spaceToken, "knowledge_propose", {})).json.error.message).toMatch(/Unknown tool/);
  });
  it("a chart of the machine scope: its token names no space", async () => {
    await post(rpc(1, "initialize", { protocolVersion: "2025-06-18" }), as(machineToken));
    expect((await call(machineToken, "knowledge_read", {})).json.result.structuredContent).toEqual({ space: null, instance: "machine/ledger" });
    await call(machineToken, "event_emit", { name: "custom.ledger.done" });
    expect(said.at(-1).space).toBeUndefined();
  });
});

describe("what a runtime adapter receives", () => {
  it("RenderInput.alta: the instance's server name, when an agent of the chart allows a tool of Alta's server", () => {
    // render-input reads the release of the instance under its space (spaces/<space>/charts/<id>/, RFC 0020 §3)
    const folder = join(HOME, "charts", "atelier-nord-desk");
    for (const space of ["default", "atelier-nord"]) {
      const dir = join(HOME, ".local/state/alta/spaces", space, "charts/desk");
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "release.json"), JSON.stringify({ chart: "desk", version: "0.1.0", folder, revision: 1, space }));
    }
    expect(renderInput({ chart: "desk", agent: "writer" }).alta).toBe(altaServerName("default", "desk"));
    expect(renderInput({ chart: "desk", agent: "writer", space: "atelier-nord" }).alta).toBe(altaServerName("atelier-nord", "desk"));
    // the agent's runtime name: its id in default, `<space>--<id>` in another space (RFC 0020 §5); the label says the space
    expect(renderInput({ chart: "desk", agent: "writer" })).toMatchObject({ agent: "writer", owner: { chart: "desk", revision: 1, space: "default" } });
    expect(renderInput({ chart: "desk", agent: "writer", space: "atelier-nord" })).toMatchObject({ agent: "atelier-nord--writer", owner: { chart: "desk", revision: 1, space: "atelier-nord" } });
  });
});

describe("alta.connect and alta.disconnect through OpenClaw (fake)", () => {
  const servers = () => { const f = join(HOME, ".fake-openclaw-config.json"); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8"))["mcp.servers"] ?? {} : {}; };
  const envFile = join(HOME, ".openclaw/.env");
  it("plan reads only and says what it is; run gives the token to the runtime's .env and keeps its hash; the check follows; the removal stops the token", async () => {
    spaces("default", "atelier-nord");
    install(team(), "atelier-nord");
    tokens.dropToken("atelier-nord", "desk", HOME);
    const { setListenPort } = await import("../server/lib/mode.mjs" as any);
    setListenPort(8790);
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    const { runCheck } = await import("../server/checks/index.mjs" as any);
    const check = async () => (await runCheck({ type: "alta-mcp", chart: "desk" }, { home: HOME, space: "atelier-nord" })).status;
    const e = createEngine({ caps: { install: true }, host: { os: "macos", arch: "arm64", mode: "local", has: [] } });
    const name = altaServerName("atelier-nord", "desk");
    expect(await check()).toBe("fail");
    const n0 = calls(HOME).length;
    const p = await e.plan("alta.connect", { chart: "desk", space: "atelier-nord" });
    expect(calls(HOME).slice(n0).filter(c => c.bin === "openclaw").map(c => c.argv.slice(0, 2).join(" "))).toEqual(["mcp show"]);
    expect(p.card.title).toEqual({ en: "Connect Alta's tools for Social posts in Atelier Nord", fr: "Brancher les outils d'Alta pour Publications sociales dans Atelier Nord" });
    expect(p.card.body.en).toMatch(new RegExp(`at http://127\\.0\\.0\\.1:8790/mcp, under the name ${name}`));
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok" });
    const entry = servers()[name];
    expect(entry).toMatchObject({ url: "http://127.0.0.1:8790/mcp", transport: "streamable-http" });
    const v = `ALTA_MCP_${name}_AUTHORIZATION`.toUpperCase().replace(/[^A-Z0-9_]/g, "_");
    expect(entry.headers.Authorization).toBe(`Bearer \${${v}}`);
    const line = readFileSync(envFile, "utf8").split("\n").find(l => l.startsWith(`${v}=`))!;
    const token = line.slice(v.length + 1);
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    // the token is in no argv, no result; the server knows the instance by it
    expect(JSON.stringify(calls(HOME))).not.toContain(token);
    expect(JSON.stringify(r)).not.toContain(token);
    expect(tokens.instanceOfToken(token, HOME)).toEqual({ scope: "atelier-nord", chart: "desk", space: "atelier-nord" });
    expect(await check()).toBe("pass");
    const pr = await e.plan("alta.disconnect", { chart: "desk", space: "atelier-nord" });
    expect(pr.card.title.en).toBe("Take Alta's tools away from Social posts in Atelier Nord");
    expect(await e.run(pr.planId, { agree: true, wait: true })).toMatchObject({ state: "ok" });
    expect(servers()[name]).toBeUndefined();
    expect(tokens.instanceOfToken(token, HOME)).toBeNull();
    expect(await check()).toBe("fail");
  });
  it("the undo of alta.connect takes the server and the token away", async () => {
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    const e = createEngine({ caps: { install: true }, host: { os: "macos", arch: "arm64", mode: "local", has: [] } });
    const name = altaServerName("atelier-nord", "desk");
    const r = await e.run((await e.plan("alta.connect", { chart: "desk", space: "atelier-nord" })).planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok" });
    expect(tokens.hasToken("atelier-nord", "desk", HOME)).toBe(true);
    expect(await e.undo(r.id, { wait: true })).toMatchObject({ state: "ok" });
    expect(servers()[name]).toBeUndefined();
    expect(tokens.hasToken("atelier-nord", "desk", HOME)).toBe(false);
  });
});
