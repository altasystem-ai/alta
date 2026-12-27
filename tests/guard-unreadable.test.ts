// An unverifiable reading launches nothing (alta-chart §13), so a cause that makes other proofs unreadable must make
// one proof fail: the guard on the real charts (engine/chart.json alta-os, the runtime chart runtime-openclaw, the core
// agents), in a temporary home with the fakes and ALTA_SANDBOX=1. Every repair is a fake `run`; nothing runs here.
//   - OpenClaw installed but its Gateway not answering: runtime-alive fails and runtime.recover runs; the agent, skill,
//     channel and model proofs answer unverifiable and launch nothing.
//   - Ollama stopped: ollama-up fails and restart-ollama runs; need-ollama stays unverifiable, no pull.
import { createServer, type Server } from "node:http";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const FAKES = join(ROOT, "tests/fakes");
const env = sandboxEnv(undefined, { ALTA_BIN_PATH: [join(FAKES, "bin"), join(FAKES, "ollama")].join(":") });
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

// The Gateway down, the program still there: every command that talks to it fails, `--version` answers.
const GATEWAY_DOWN = "gateway,agents,skills,channels,models,pairing,nodes,config,cron";
const MODEL = "qwen3-embedding:0.6b";
const T = Date.parse("2026-12-08T03:00:00Z");

function install(id: string, folder: string, extra: Record<string, unknown> = {}) {
  const d = join(HOME, ".local/state/alta/charts", id);
  mkdirSync(d, { recursive: true });
  const c = chartAt(join(folder, "chart.json"));
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: id, version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder, render: {}, ...extra }));
}
const reset = () => { for (const f of [".local/state/alta/guard", ".local/share/lifecycle", "calls.jsonl"]) rmSync(join(HOME, f), { recursive: true, force: true }); };

describe("a cause that makes proofs unreadable makes one proof fail", () => {
  const ran: string[] = [];
  const run = async (r: { id: string }) => { ran.push(r.id); return { ok: true }; };
  let guard: any, runCheck: any, openclawModel: any, openclawChannel: any, ollama: Server, port = 0;
  // The Gateway as alta-os watches it: the port of its service answers.
  const registerOpenclaw = (p: number) => writeFileSync(join(HOME, ".local/state/alta/services/openclaw.json"), JSON.stringify({ id: "openclaw", owner: "alta-os", label: "ai.openclaw.gateway", port: p, since: "2026-12-05T09:00:00Z" }));
  const registerOllama = (p: number) => {
    mkdirSync(join(HOME, ".local/state/alta/services"), { recursive: true });
    writeFileSync(join(HOME, ".local/state/alta/services/ollama.json"), JSON.stringify({ id: "ollama", owner: "alta-os", label: "ai.altasystem.ollama", port: p, since: "2026-12-05T09:00:00Z" }));
  };
  const rounds = async (n: number) => {
    const all: any[][] = [];
    for (let i = 0; i < n; i++) all.push(await guard.guardOnce({ caps: { repair: true }, now: T + i * 300_000, run }));
    return all;
  };
  const closedPort = async () => {
    const dead = createServer();
    await new Promise<void>(r => dead.listen(0, "127.0.0.1", () => r()));
    const p = (dead.address() as any).port as number;
    await new Promise<void>(r => dead.close(() => r()));
    return p;
  };
  const row = (rows: any[], proof: string) => rows.find((r: any) => r.proof === proof);

  beforeAll(async () => {
    install("alta-os", join(ROOT, "engine"), { bindings: { mind: "local", channel: "telegram", embeddings: "ollama" } });
    install("runtime-openclaw", join(ROOT, "runtimes/openclaw/runtime-openclaw"));
    install("core-agents", join(ROOT, "agents"));
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "m-test01"\n`);   // policy auto (the default)
    // The embeddings model and the local mind's model (RFC 0028: `model { mind: "local" }` reads Ollama, not the Gateway).
    writeFileSync(join(HOME, ".fake-ollama.json"), JSON.stringify([MODEL, (await import("../server/lib/local-model.mjs" as any)).localModel()]));
    ollama = createServer((_q, s) => { s.end("Ollama is running"); });
    await new Promise<void>(r => ollama.listen(0, "127.0.0.1", () => r()));
    port = (ollama.address() as any).port;
    // The memory's server answers all along: it is not what these cases are about.
    mkdirSync(join(HOME, ".local/state/alta/services"), { recursive: true });
    writeFileSync(join(HOME, ".local/state/alta/services/memory.json"), JSON.stringify({ id: "memory", owner: "alta-os", label: "ai.altasystem.gbrain-mcp", port, since: "2026-12-05T09:00:00Z" }));
    registerOllama(port);
    registerOpenclaw(port);
    guard = await import("../server/charts/guard.mjs" as any);
    runCheck = (await import("../server/checks/index.mjs" as any)).runCheck;
    // OpenClaw's model and channel checks cache its reading 5 s and retries 2 s apart: no cache between states, short retries.
    openclawModel = await import("../runtimes/openclaw/checks/model.mjs" as any);
    openclawModel.RETRY.pauseMs = 10;
    openclawChannel = await import("../runtimes/openclaw/checks/channel.mjs" as any);
  });
  afterAll(() => { ollama?.close(); });
  afterEach(() => { delete process.env.FAKE_OPENCLAW_FAIL; delete process.env.FAKE_OLLAMA_FAIL; ran.length = 0; reset(); registerOllama(port); registerOpenclaw(port); openclawModel.forget(); openclawChannel.forget(); });

  it("the charts carry the proofs this test reads", async () => {
    const C = await import("../server/lib/charts.mjs" as any);
    const alive = (id: string) => C.installedChart(id).chart.proofs.alive.map((p: any) => [p.id, p.check.type]);
    expect(alive("alta-os")).toEqual(expect.arrayContaining([["ollama-up", "service"], ["need-ollama", "embeddings"], ["need-local", "model"], ["need-telegram", "channel"]]));
    expect(alive("runtime-openclaw")).toEqual([["runtime-alive", "runtime"]]);
    expect(alive("core-agents")).toEqual(expect.arrayContaining([["guardian-present", "agent"]]));
  });

  it("all up: every proof here passes, nothing runs", async () => {
    const [r] = await rounds(1);
    for (const p of ["ollama-up", "need-ollama", "runtime-alive"]) expect(row(r, p)?.status, p).toBe("pass");
    expect(ran).toEqual([]);
  });

  it("OpenClaw installed, its Gateway not answering: runtime-alive fails and runtime.recover runs; the others are unverifiable and launch nothing", async () => {
    process.env.FAKE_OPENCLAW_FAIL = GATEWAY_DOWN;
    registerOpenclaw(await closedPort());
    const rs = await rounds(2);
    expect(row(rs[0], "runtime-alive")).toMatchObject({ status: "fail", decision: "wait" });
    expect(row(rs[1], "runtime-alive")).toMatchObject({ status: "fail", decision: "run", result: "ran" });
    for (const p of ["guardian-present", "operator-present", "reviewer-present", "architect-present", "need-telegram"]) {
      expect(row(rs[0], p), p).toEqual({ chart: expect.any(String), proof: p, status: "unverifiable" });
    }
    // The local mind is served by Ollama, which still answers: its proof does not read the Gateway (RFC 0028 §4).
    expect(row(rs[0], "need-local")).toMatchObject({ status: "pass" });
    // alta-os restarts the service it watches; a runtime chart installed on its own adds its own repair.
    expect(ran).toEqual(["restart-openclaw", "recover-runtime"]);
    // The skill check (no chart carries one as an alive proof) answers the same way.
    const k = await runCheck({ type: "skill", name: "weather" }, { home: HOME, map: null, bridges: null, skills: async () => null, chart: "alta-os" });
    expect(k.status).toBe("unverifiable");
  });

  it("Ollama stopped: ollama-up fails and restart-ollama runs; need-ollama stays unverifiable, no pull", async () => {
    registerOllama(await closedPort());
    process.env.FAKE_OLLAMA_FAIL = "list";
    const rs = await rounds(2);
    expect(row(rs[0], "ollama-up")).toMatchObject({ status: "fail", decision: "wait" });
    expect(row(rs[1], "ollama-up")).toMatchObject({ status: "fail", decision: "run", result: "ran" });
    expect(row(rs[0], "need-ollama")).toEqual({ chart: "alta-os", proof: "need-ollama", status: "unverifiable" });
    expect(ran).toEqual(["restart-ollama"]);
    expect(ran).not.toContain("need-ollama-pull");
  });
});
