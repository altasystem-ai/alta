// The address of Alta's own MCP server an agent's runtime holds stays valid across restarts (alta-spaces-0.1 §8): the
// server started as the Mac app and play.sh start it (`--port kept`, server/lib/port.mjs) listens on the port the
// machine keeps, so after a restart the runtime's entry (the fake OpenClaw's config, the token in its .env) still
// reaches the server, for real over HTTP. A server on another port (the app before: `--port 0`) leaves that address dead:
// the proof alta-mcp fails and the machine's document has a todo to connect Alta's tools again. A kept port that is
// taken stops the server with words, over IPC too. Everything in a temporary home, with the fakes of tests/fakes.
import { fork, spawn, type ChildProcess } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { ROOT, sandboxEnv } from "./helpers/server";

const HOME = mkdtempSync(join(tmpdir(), "alta-mcp-restart-"));
const ENV = sandboxEnv(HOME);
Object.assign(process.env, ENV);
for (const k of ["INNGEST_EVENT_KEY", "INNGEST_DEV", "ALTA_EVENTS", "ALTA_FLOWS_HOME", "ALTA_EVENTS_HOME"]) delete process.env[k];

const P = await import("../server/lib/port.mjs" as any);
const { altaServerName } = await import("../core/spaces/spaces");
const SERVER = join(ROOT, "server/server.mjs");
const SOCIAL = join(ROOT, "examples/chart-agent/social-posts");

const procs: ChildProcess[] = [];
afterAll(() => { for (const p of procs) p.kill("SIGKILL"); });

/** Starts the server as the app would (its arguments), resolves with the port it listens on. */
function start(args: string[], home = HOME) {
  const proc = spawn(process.execPath, [SERVER, ...args], { env: { ...process.env, ...sandboxEnv(home) }, stdio: ["ignore", "pipe", "pipe"] });
  procs.push(proc);
  let out = "";
  return new Promise<{ port: number; proc: ChildProcess; stop: () => Promise<void> }>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`no start: ${out}`)), 15000);
    const read = (c: Buffer) => {
      out += c;
      const m = /Alta server on 127\.0\.0\.1:(\d+)/.exec(out);
      if (m) { clearTimeout(t); resolve({ port: Number(m[1]), proc, stop: () => new Promise<void>(r => { proc.once("exit", () => r()); proc.kill("SIGTERM"); }) }); }
    };
    proc.stdout!.on("data", read); proc.stderr!.on("data", read);
    proc.on("exit", code => { clearTimeout(t); reject(new Error(`exited ${code}: ${out}`)); });
  });
}

const team = () => ({
  ...JSON.parse(readFileSync(join(SOCIAL, "chart.json"), "utf8")), id: "desk", space: undefined, mcp: undefined,
  agents: [{ id: "writer", name: { en: "Writer", fr: "Rédaction" }, files: ["SOUL.md"], permissions: { tools: { allow: ["fs.read", "mcp.alta.event_emit"], deny: [] } } }],
  parts: [{ id: "writer", do: "agent.create", args: { agent: "writer" }, undo: "archive", proof: [{ type: "agent", id: "writer" }] }],
});

function setup() {
  mkdirSync(join(HOME, ".config/alta"), { recursive: true });
  writeFileSync(join(HOME, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: [
    { id: "default", title: "This machine", createdAt: "2026-12-14T10:00:00Z" }, { id: "essai", title: "Essai", createdAt: "2026-12-14T10:00:00Z" }] }));
  const folder = join(HOME, "charts", "essai-desk");
  cpSync(SOCIAL, folder, { recursive: true });
  writeFileSync(join(folder, "chart.json"), JSON.stringify(team()));
  const dir = join(HOME, ".local/state/alta/spaces/essai/charts/desk");
  mkdirSync(dir, { recursive: true });
  const ready = { state: "Ready", since: "2026-12-14T10:00:00Z" };
  writeFileSync(join(dir, "release.json"), JSON.stringify({ chart: "desk", version: "0.1.0", folder, revision: 1, space: "essai", values: {}, conditions: { "part-alta": ready, "part-writer": ready } }));
}

/** What the agent's runtime holds: the entry's address and the token its header names, from the fake OpenClaw's files. */
function agentEntry() {
  const name = altaServerName("essai", "desk");
  const entry = JSON.parse(readFileSync(join(HOME, ".fake-openclaw-config.json"), "utf8"))["mcp.servers"][name];
  const v = /\$\{([A-Z0-9_]+)\}/.exec(entry.headers.Authorization)![1];
  const token = readFileSync(join(HOME, ".openclaw/.env"), "utf8").split("\n").find(l => l.startsWith(`${v}=`))!.slice(v.length + 1);
  return { url: entry.url as string, token };
}

/** What an agent's runtime does with that entry: an MCP handshake and the list of tools, over HTTP. */
async function agentReaches(url: string, token: string): Promise<string[] | string> {
  const post = (body: unknown) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  try {
    const init = await post({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "agent", version: "0" } } });
    if (init.status !== 200) return `status ${init.status}`;
    const list = await (await post({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} })).json() as any;
    return list.result.tools.map((t: any) => t.name);
  } catch (e) { return `unreachable: ${(e as Error).message}`; }
}

/** A call of a client that is connected already: no handshake before it. */
async function callConnected(url: string, token: string) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "event_emit", arguments: { name: "custom.post.ready" } } }) });
  return ((await r.json()) as any).result;
}

describe("the kept port (server/lib/port.mjs)", () => {
  it("the first launch tries the preferred port then a free one; a kept port is the only one tried; a bad file is no port", () => {
    const h = mkdtempSync(join(tmpdir(), "alta-port-"));
    expect(P.readKeptPort(h)).toBeNull();
    expect(P.portChoice(h)).toEqual({ kept: false, tries: [P.PREFERRED, 0] });
    P.keepPort(h, 53263);
    expect(P.readKeptPort(h)).toBe(53263);
    expect(P.portChoice(h)).toEqual({ kept: true, tries: [53263] });
    expect(statSync(P.portFile(h)).mode & 0o777).toBe(0o600);
    expect(statSync(join(h, ".local/share/alta")).mode & 0o777).toBe(0o700);
    writeFileSync(P.portFile(h), JSON.stringify({ schema: "alta.port/0.1", port: 80 }));
    expect(P.readKeptPort(h)).toBeNull();
    writeFileSync(P.portFile(h), "not json");
    expect(P.readKeptPort(h)).toBeNull();
    expect(() => P.keepPort(h, 0)).toThrow();
  });

  it("listenKept keeps the port it got at the first launch (not for a demo), reuses it, and refuses with words when it is taken", async () => {
    const { createServer: http } = await import("node:http");
    const h = mkdtempSync(join(tmpdir(), "alta-port-"));
    // A demo writes nothing.
    const d = http();
    await P.listenKept(d, "127.0.0.1", h, { write: false });
    d.close();
    expect(existsSync(P.portFile(h))).toBe(false);
    const a = http();
    const port = await P.listenKept(a, "127.0.0.1", h);
    expect(P.readKeptPort(h)).toBe(port);
    // Taken (the first server still listens): no other port, words in both languages.
    const b = http();
    const e = await P.listenKept(b, "127.0.0.1", h).catch((x: any) => x);
    expect(e.code).toBe("EADDRINUSE");
    expect(e.words.en).toContain(`The port ${port} of this machine's Alta server is taken`);
    expect(e.words.fr).toContain(`Le port ${port} du serveur Alta de cette machine est pris`);
    expect(b.listening).toBe(false);
    await new Promise(r => a.close(r));
    const c = http();
    expect(await P.listenKept(c, "127.0.0.1", h)).toBe(port);
    c.close();
  });
});

describe("an instance's Alta server across restarts of the owner's server", { timeout: 60_000 }, () => {
  it("installed, the server stopped and started again as the app does: the agent's entry still reaches it; on another port, the proof fails and a todo says so", async () => {
    setup();
    // The first launch: the port is chosen and kept.
    const first = await start(["--port", "kept"]);
    expect(P.readKeptPort(HOME)).toBe(first.port);
    // alta.connect, as that server runs it (its listening port), through the OpenClaw adapter and the fake openclaw.
    const { setListenPort } = await import("../server/lib/mode.mjs" as any);
    setListenPort(first.port);
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    const { runCheck } = await import("../server/checks/index.mjs" as any);
    const e = createEngine({ caps: { install: true }, host: { os: "macos", arch: "arm64", mode: "local", has: [] } });
    const r = await e.run((await e.plan("alta.connect", { chart: "desk", space: "essai" })).planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok" });
    const { url, token } = agentEntry();
    expect(url).toBe(`http://127.0.0.1:${first.port}/mcp`);
    expect(await agentReaches(url, token)).toEqual(["event_emit"]);
    await first.stop();
    expect(await agentReaches(url, token)).toMatch(/^unreachable/);

    // The app opened again: the same port, and the agent reaches Alta's tools with the entry it already holds.
    const again = await start(["--port", "kept"]);
    expect(again.port).toBe(first.port);
    expect(await agentReaches(url, token)).toEqual(["event_emit"]);
    const check = (port: number) => runCheck({ type: "alta-mcp", chart: "desk" }, { home: HOME, space: "essai", port });
    expect((await check(again.port)).status).toBe("pass");
    await again.stop();

    // An agent connected before the restart sends no handshake again: its next call is answered all the same.
    const third = await start(["--port", "kept"]);
    expect(await callConnected(url, token)).toMatchObject({ isError: false });
    await third.stop();

    // A server on another port (the app before: a free port at each launch): the entry is dead, and it is said.
    const other = await start(["--port", "0"]);
    expect(other.port).not.toBe(first.port);
    expect(await agentReaches(url, token)).toMatch(/^unreachable/);
    const failed = await check(other.port);
    expect(failed).toMatchObject({ status: "fail" });
    expect(failed.detail).toContain(`another address than http://127.0.0.1:${other.port}/mcp`);
    expect(JSON.stringify(failed)).not.toContain(token);
    await other.stop();

    // The guard round reads the part `alta` as this server would (listening on the other port): it drifts, and the
    // machine's document has the todo to connect Alta's tools again (the step that writes the address of now).
    setListenPort(other.port);
    const guard = await import("../server/charts/guard.mjs" as any);
    await guard.guardOnce({ caps: {}, now: Date.parse("2026-12-15T10:00:00Z") });
    const doc = JSON.parse(readFileSync(join(HOME, ".local/state/alta/system.json"), "utf8"));
    const todo = doc.todo.find((t: any) => t.chart === "desk" && t.space === "essai" && t.step === "part-alta");
    expect(todo).toMatchObject({ why: "PartDrift", title: { en: "Connect Alta's tools", fr: "Brancher les outils d'Alta" } });

    // Connecting again writes the address of now: the agent reaches the server on that port.
    const back = await start(["--port", String(other.port)]);
    const r2 = await e.run((await e.plan("alta.connect", { chart: "desk", space: "essai" })).planId, { agree: true, wait: true });
    expect(r2).toMatchObject({ state: "ok" });
    const now = agentEntry();
    expect(now.url).toBe(`http://127.0.0.1:${other.port}/mcp`);
    expect(await agentReaches(now.url, now.token)).toEqual(["event_emit"]);
    expect((await check(other.port)).status).toBe("pass");
    await back.stop();
  });

  it("a kept port taken by another program: the server does not start elsewhere, and tells the app why over IPC", async () => {
    const h = mkdtempSync(join(tmpdir(), "alta-port-taken-"));
    const holder: Server = createServer();
    await new Promise<void>(r => holder.listen(0, "127.0.0.1", () => r()));
    const port = (holder.address() as any).port;
    P.keepPort(h, port);
    const p = fork(SERVER, ["--port", "kept", "--packaged"], { env: { ...process.env, ...sandboxEnv(h) }, stdio: ["ignore", "pipe", "pipe", "ipc"] });
    procs.push(p);
    let out = "";
    p.stdout!.on("data", c => { out += c; }); p.stderr!.on("data", c => { out += c; });
    const said: any[] = [];
    p.on("message", m => said.push(m));
    const code = await new Promise(r => p.on("exit", r));
    holder.close();
    expect(code).toBe(1);
    expect(said).toContainEqual({ type: "server-error", text: P.takenWords(port) });
    expect(said.some(m => m?.type === "server-ready")).toBe(false);
    expect(out).toContain(`The port ${port} of this machine's Alta server is taken`);
    expect(P.readKeptPort(h)).toBe(port);
  });
});
