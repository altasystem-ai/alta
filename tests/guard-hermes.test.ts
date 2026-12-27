// The guard on Hermes (alta-chart §13), as tests/guard-unreadable.test.ts does on OpenClaw: the real charts (engine
// alta-os, the core agents, the runtime chart runtime-hermes), Hermes the machine's runtime, in a temporary home with the
// fake `hermes` (tests/fakes/hermes) and ALTA_SANDBOX=1. The repair is the guard's own executor (runtime.recover →
// the adapter → `hermes gateway restart`), on the fake only: nothing real runs.
//   - The gateway dead (its state file names a process that is gone): hermes-up fails, restart-hermes runs alone
//     and once, the next round passes and nothing more runs. The channel proof answers unverifiable; the agent and
//     model proofs are read from Hermes' files and its CLI, which work without the gateway; nothing else launches.
//   - The gateway `degraded` (a channel refused, a network cut): it serves its agents, hermes-up passes, nothing runs.
//   - The gateway alive but not serving (its watchdog is stopping it): hermes-up fails, and the adapter refuses,
//     changing nothing. What the guard makes of that refusal is written below as it is today.
// The repair is alta-os's own (hermes-up → restart-hermes); runtime-hermes proves the same thing and repairs nothing.
import { createServer, type Server } from "node:http";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const FAKES = join(ROOT, "tests/fakes");
const env = sandboxEnv(undefined, { ALTA_BIN_PATH: [join(FAKES, "bin"), join(FAKES, "ollama")].join(":"), ALTA_HERMES: join(FAKES, "hermes", "hermes"), ALTA_FAKES_DIR: FAKES });
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);
const HH = join(HOME, ".hermes");
const MODEL = "qwen3-embedding:0.6b";
const T = Date.parse("2026-12-08T03:00:00Z");
const DEAD = 2 ** 22 + 7;
const AGENTS = ["guardian", "operator", "reviewer", "architect"];

function install(id: string, folder: string, extra: Record<string, unknown> = {}) {
  const d = join(HOME, ".local/state/alta/charts", id);
  mkdirSync(d, { recursive: true });
  const c = chartAt(join(folder, "chart.json"));
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: id, version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder, render: {}, ...extra }));
}
const gateway = (st: Record<string, unknown>) => writeFileSync(join(HH, "gateway_state.json"), JSON.stringify({ served_profiles: ["default"], ...st }));
const hermesCalls = () => calls(HOME).filter(c => c.bin === "hermes").map(c => c.argv.join(" "));
const reset = () => { for (const f of [".local/state/alta/guard", ".local/share/lifecycle", "calls.jsonl"]) rmSync(join(HOME, f), { recursive: true, force: true }); };

describe("the guard on Hermes: a dead gateway is restarted once; a live one is refused", () => {
  let guard: any, ollama: Server;
  const rounds = async (n: number, from = 0) => {
    const all: any[][] = [];
    for (let i = from; i < from + n; i++) all.push(await guard.guardOnce({ caps: { repair: true }, now: T + i * 300_000 }));
    return all;
  };
  const row = (rows: any[], proof: string) => rows.find((r: any) => r.proof === proof);
  const journal = () => { try { return readFileSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)); } catch { return []; } };

  beforeAll(async () => {
    // Hermes installed: its stamp, the default profile thinking with Claude and holding the Telegram bot's token,
    // a profile per core agent.
    mkdirSync(join(HH, "hermes-agent"), { recursive: true });
    writeFileSync(join(HH, "hermes-agent", "install-stamp.json"), JSON.stringify({ displayVersion: "1.0.8" }));
    writeFileSync(join(HH, "config.yaml"), JSON.stringify({ model: { default: "claude-opus-5-5", provider: "anthropic" } }));
    writeFileSync(join(HH, ".env"), "TELEGRAM_BOT_TOKEN=123456:fake\nTELEGRAM_ALLOWED_USERS=4242\n", { mode: 0o600 });
    for (const a of AGENTS) { mkdirSync(join(HH, "profiles", a), { recursive: true }); writeFileSync(join(HH, "profiles", a, "config.yaml"), "{}"); }
    writeFileSync(join(HOME, ".fake-claude-login"), "");   // the owner's Claude subscription, signed in
    install("runtime-hermes", join(ROOT, "runtimes/hermes/runtime-hermes"));
    install("alta-os", join(ROOT, "engine"), { bindings: { mind: "claude", channel: "telegram", embeddings: "ollama" }, values: { agent: "hermes" }, runtime: { id: "hermes" } });
    install("core-agents", join(ROOT, "agents"), { runtime: { id: "hermes" } });
    // The owner paired Telegram through Alta (RFC 0041): the pairing proof is then the runtime's answer.
    mkdirSync(join(HOME, ".local/state/alta"), { recursive: true });
    writeFileSync(join(HOME, ".local/state/alta/paired.json"), JSON.stringify({ telegram: { who: "4242", at: "2026-12-21T00:00:00Z" } }));
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "m-test01"\n`);   // policy auto (the default)
    writeFileSync(join(HOME, ".fake-ollama.json"), JSON.stringify([MODEL]));
    ollama = createServer((_q, s) => { s.end("Ollama is running"); });
    await new Promise<void>(r => ollama.listen(0, "127.0.0.1", () => r()));
    mkdirSync(join(HOME, ".local/state/alta/services"), { recursive: true });
    writeFileSync(join(HOME, ".local/state/alta/services/ollama.json"), JSON.stringify({ id: "ollama", owner: "alta-os", label: "ai.altasystem.ollama", port: (ollama.address() as any).port, since: "2026-12-05T09:00:00Z" }));
    // The memory's server answers too.
    writeFileSync(join(HOME, ".local/state/alta/services/memory.json"), JSON.stringify({ id: "memory", owner: "alta-os", label: "ai.altasystem.gbrain-mcp", port: (ollama.address() as any).port, since: "2026-12-05T09:00:00Z" }));
    // The guard from a folder whose name has a space, as "Alta OS.app" carries it: a path read from its address keeps it
    // written %20, no repair was ever found there, and none ran (a virtual Mac, 2026-12-22).
    const app = join(HOME, "Alta OS.app");
    for (const d of ["core", "server", "runtimes", "package.json"]) cpSync(join(ROOT, d), join(app, d), { recursive: true });
    guard = await import(/* @vite-ignore */ pathToFileURL(join(app, "server/charts/guard.mjs")).href);
  });
  afterAll(() => { ollama?.close(); });
  afterEach(() => reset());

  it("Hermes is the runtime the guard reads, and alta-os carries the proof and its repair", async () => {
    const R = await import("../server/runtimes/index.mjs" as any);
    expect(R.boundRuntime()).toBe("hermes");
    expect(R.boundRuntime("core-agents")).toBe("hermes");
    const C = await import("../server/lib/charts.mjs" as any);
    expect(C.installedChart("alta-os").chart.proofs.alive).toContainEqual(expect.objectContaining({ id: "hermes-up", repair: ["restart-hermes"] }));
  });

  it("the gateway dead: hermes-up fails, restart-hermes runs alone and once (`gateway restart`), then passes; nothing more", async () => {
    gateway({ pid: DEAD, gateway_state: "running" });
    const rs = await rounds(4);
    expect(row(rs[0], "hermes-up")).toMatchObject({ status: "fail", decision: "wait" });
    expect(row(rs[1], "hermes-up")).toMatchObject({ status: "fail", decision: "run", result: "ran" });
    expect(row(rs[2], "hermes-up")).toMatchObject({ status: "pass" });
    expect(row(rs[3], "hermes-up")).toMatchObject({ status: "pass" });
    // While the gateway was dead, the channel could not be read; the agents and the model are Hermes' files and CLI.
    expect(row(rs[0], "need-telegram")).toEqual({ chart: "alta-os", proof: "need-telegram", status: "unverifiable" });
    const late = await guard.guardOnce({ caps: { repair: true }, now: T + 24 * 3600_000 });   // every proof due again
    expect(row(late, "need-telegram")).toMatchObject({ status: "pass" });
    expect(row(late, "hermes-up")).toMatchObject({ status: "pass" });
    for (const a of AGENTS) expect(row(rs[0], `${a}-present`), a).toMatchObject({ status: "pass" });
    expect(row(rs[0], "need-claude")).toMatchObject({ status: "pass" });
    // One repair of the gateway in the journal, then fixed; the fake saw one gateway command, without --yes. (This home
    // was never linked to Alta: hermes-link repairs that on its own, link-hermes.)
    const lines = journal().filter((l: any) => l.verb === "repair" && l.repair && l.repair !== "link-hermes");
    expect(lines.map((l: any) => [l.repair, l.result])).toEqual([["restart-hermes", "ran"], ["restart-hermes", "fixed"]]);
    expect(lines[0]).toMatchObject({ chart: "alta-os", kind: "runtime.recover", class: "safe", policy: "auto" });
    expect(hermesCalls().filter(c => c.startsWith("gateway"))).toEqual(["gateway restart"]);
    // Nothing asked or given up because of the gateway. (The core agents' automation proofs fail here and are asked,
    // nothing declared, only because this home has no jobs: no fixture for them; they are not read through the gateway.)
    expect(journal().filter((l: any) => (l.result === "asked" || l.result === "gave-up") && !["night-plan-ran", "daily-review-ran"].includes(l.proof))).toEqual([]);
    expect(rs[0].filter((r: any) => r.status === "fail").map((r: any) => r.proof).sort()).toEqual(["daily-review-ran", "hermes-link", "hermes-up", "night-plan-ran", "runtime-alive"]);
  });

  it("the gateway degraded, one of its channels refused: it serves its agents, hermes-up passes and nothing is repaired", async () => {
    gateway({ pid: process.pid, gateway_state: "degraded", exit_reason: null, active_agents: 1 });
    for (const r of await rounds(2)) expect(row(r, "hermes-up").status).toBe("pass");
    expect(hermesCalls().filter(c => c.startsWith("gateway"))).toEqual([]);
    expect(journal().filter((l: any) => l.chart === "alta-os")).toEqual([]);
  });

  it("the gateway alive but not serving: hermes-up fails, the adapter refuses and runs nothing; today the guard journals each refusal as `failed`, then gives up", async () => {
    gateway({ pid: process.pid, gateway_state: "degraded", exit_reason: "event_loop_wedged", active_agents: 1 });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const rs = await rounds(8);
    for (const r of rs) expect(row(r, "hermes-up").status).toBe("fail");
    expect(row(rs[1], "hermes-up")).toMatchObject({ decision: "run", result: "failed" });
    // The adapter refused every time: the fake never saw a gateway command.
    expect(hermesCalls().filter(c => c.startsWith("gateway"))).toEqual([]);
    // What the guard does with the refusal (no `refused` result exists): three failed attempts, then RepairGaveUp,
    // which the owner is told about at once. A network cut would do the same, once per incident.
    expect(journal().filter((l: any) => l.chart === "alta-os").map((l: any) => l.result)).toEqual(["failed", "failed", "failed", "gave-up"]);
    // Each failure says why in the guard's log, in the adapter's own words; the ledger holds none of it.
    const said = log.mock.calls.map(c => String(c[0])).filter(l => l.includes("failed: "));
    expect(said).toHaveLength(3);
    for (const l of said) expect(l).toMatch(/^guard: the repair alta-os\/restart-hermes failed: .*nothing to restart/);
    expect(JSON.stringify(journal())).not.toMatch(/nothing to restart/);
    log.mockRestore();
  });
});
