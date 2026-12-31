// The check embeddings { provider } and the alive proof `need-ollama` of alta-os (the row of its embeddings provider) that reads it, in a temporary
// home with the fakes (tests/fakes/ollama keeps its models in $ALTA_USER_HOME/.fake-ollama.json; never a download, never
// a real Ollama; the fake gbrain reads, and the fake alta-memory-key keeps a key in, $ALTA_USER_HOME/.gbrain/config.json). The proof reads the memory's embeddings model, not the runtime's mind: with the mind on Claude and
// the model there it passes and nothing runs; with the model missing it fails and the repair `need-ollama-pull`
// (model.pull, the real executor on the fake `ollama`) runs once, then the proof passes; with Ollama not answering it
// is unverifiable: no failure counted, no repair.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { EMBEDDINGS_MODELS, checkProblems } from "../core/steps/checks";
import { CHEAP_CHECKS } from "../core/charts/chart";
import { bind, provider } from "../core/charts/needs";
import { expandChart } from "../core/charts/bindings";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const FAKES = join(ROOT, "tests/fakes");
// The mind is Claude (the fake OpenClaw's default model): the old proof, `model { mind: "local" }`, failed here.
const env = sandboxEnv(undefined, {
  ALTA_BIN_PATH: [join(FAKES, "bin"), join(FAKES, "ollama")].join(":"),
  FAKE_OPENCLAW_MODELS: JSON.stringify({ defaultModel: "anthropic/claude-opus-5-5", resolvedDefault: "anthropic/claude-opus-5-5", auth: { runtimeAuthRoutes: [], providersWithOAuth: [] } }),
});
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const MODEL = "qwen3-embedding:0.6b";
const chart = chartAt(join(ROOT, "engine/chart.json"));
const models = (list: string[]) => writeFileSync(join(HOME, ".fake-ollama.json"), JSON.stringify(list));
const pulls = () => calls(HOME).filter(c => c.bin === "ollama" && c.argv[0] === "pull");
const ledger = () => { try { return readFileSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)); } catch { return []; } };
const fresh = () => {
  for (const f of [".local/state/alta/guard", ".local/share/lifecycle", "calls.jsonl", ".fake-ollama.json"]) rmSync(join(HOME, f), { recursive: true, force: true });
};

describe("the check embeddings { provider }", () => {
  let check: any;
  beforeAll(async () => { check = (await import("../server/checks/index.mjs" as any)).runCheck; });
  afterEach(() => { delete process.env.FAKE_OLLAMA_FAIL; fresh(); });

  it("is in the standard: three providers, the local one's model the one alta-os and the engine pull, cheap", () => {
    expect(EMBEDDINGS_MODELS).toEqual({ ollama: MODEL });
    // alta-os needs embeddings, the local one first, else an online one: the provider's row carries the model, the proof and its repairs.
    expect(chart.needs.embeddings).toEqual({ prefer: ["ollama", "openai"] });
    expect(chart.models).toBeUndefined();
    expect(provider("ollama")).toMatchObject({ kind: "embeddings", models: [MODEL], proof: { type: "embeddings", provider: "ollama" } });
    expect(provider("ollama")!.repairs.find(r => r.id === "need-ollama-pull")).toMatchObject({ kind: "model.pull", args: { model: MODEL } });
    expect(readFileSync(join(ROOT, "engine/scripts/install/alta-bootstrap"), "utf8")).toMatch(new RegExp(`^OLLAMA_EMBED, OLLAMA_CHAT = "${MODEL.replace(/[.]/g, "\\.")}"`, "m"));
    const x = expandChart(chart, bind(chart, {}));
    expect(x.models).toEqual([MODEL]);
    expect(x.proofs.alive.find((p: any) => p.id === "need-ollama")).toMatchObject({ check: { type: "embeddings", provider: "ollama" }, repair: ["need-ollama-pull", "need-ollama-restart"] });
    expect(chart.proofs.alive.map((p: any) => p.id)).toEqual(["disk-free", "postgres-up", "ollama-up", "ollama-up-mind", "memory-up", "openclaw-up", "agent-instructions", "automations-current", "automations-allowed", "runtime-link", "hermes-up", "hermes-instructions", "hermes-link"]);
    expect(CHEAP_CHECKS).toContain("embeddings");
    expect(checkProblems("x", { type: "embeddings", provider: "ollama" })).toEqual([]);
    expect(checkProblems("x", { type: "embeddings", provider: "openai" })).toEqual([]);
    expect(checkProblems("x", { type: "embeddings", provider: "voyage" })).toEqual([]);
    expect(checkProblems("x", { type: "embeddings", provider: "mistral" })).toEqual(["x: embeddings check needs provider ollama, openai, voyage"]);
    expect(checkProblems("x", { type: "embeddings" })).toHaveLength(1);
  });
  it("the mind on Claude and the model there: pass, without asking the runtime", async () => {
    models([MODEL, "qwen3:8b"]);
    expect(await check({ type: "embeddings", provider: "ollama" }, { home: HOME })).toMatchObject({ status: "pass" });
    expect(calls(HOME).map(c => c.bin)).toEqual(["ollama"]);
    expect(calls(HOME)[0].argv).toEqual(["list"]);
  });
  it("the model missing: fail, saying which", async () => {
    models(["qwen3:8b"]);
    expect(await check({ type: "embeddings", provider: "ollama" }, { home: HOME })).toEqual({ status: "fail", detail: `the embeddings model ${MODEL} is not in Ollama` });
  });
  it("Ollama does not answer: unverifiable", async () => {
    models([MODEL]);
    process.env.FAKE_OLLAMA_FAIL = "list";
    expect(await check({ type: "embeddings", provider: "ollama" }, { home: HOME })).toMatchObject({ status: "unverifiable" });
  });
  it("a provider outside the table: unverifiable, nothing run", async () => {
    expect(await check({ type: "embeddings", provider: "mistral" }, { home: HOME })).toMatchObject({ status: "unverifiable" });
    expect(calls(HOME)).toEqual([]);
  });
});

describe("the check embeddings { provider } for a cloud provider", () => {
  let check: any;
  const KEY = "vk-fake-" + "k".repeat(40);
  const memory = (cfg: object) => { mkdirSync(join(HOME, ".gbrain"), { recursive: true }); writeFileSync(join(HOME, ".gbrain/config.json"), JSON.stringify(cfg)); };
  const setKey = (provider: string, key: string) => spawnSync(join(FAKES, "bin/alta-memory-key"), ["set", provider], { input: key + "\n", env: { ...process.env, ALTA_USER_HOME: HOME } });
  beforeAll(async () => { check = (await import("../server/checks/index.mjs" as any)).runCheck; });
  afterEach(() => { rmSync(join(HOME, ".gbrain"), { recursive: true, force: true }); fresh(); });

  it.each(["openai", "voyage"])("%s: the model of that provider and a key set: pass; the key is never read", async id => {
    memory({ embedding_model: `${id}:model-x` });
    expect(setKey(id, KEY).status).toBe(0);
    rmSync(join(HOME, "calls.jsonl"), { force: true });
    const r = await check({ type: "embeddings", provider: id }, { home: HOME });
    expect(r).toMatchObject({ status: "pass" });
    expect(JSON.stringify(r)).not.toContain(KEY);
    expect(calls(HOME).map(c => [c.bin, c.argv])).toEqual([["gbrain", ["config", "get", "embedding_model"]], ["alta-memory-key", ["status", id]]]);
  });
  it("no key set: fail", async () => {
    memory({ embedding_model: "voyage:voyage-4" });
    expect(await check({ type: "embeddings", provider: "voyage" }, { home: HOME })).toEqual({ status: "fail", detail: "no Voyage AI key is set for the memory" });
  });
  it("the memory indexes with another provider: fail, the key is not asked", async () => {
    memory({ embedding_model: "ollama:qwen3-embedding:0.6b" });
    setKey("openai", KEY);
    rmSync(join(HOME, "calls.jsonl"), { force: true });
    expect(await check({ type: "embeddings", provider: "openai" }, { home: HOME })).toEqual({ status: "fail", detail: "the memory indexes with ollama:qwen3-embedding:0.6b, not with OpenAI API" });
    expect(calls(HOME).map(c => c.bin)).toEqual(["gbrain"]);
  });
  it("no embeddings model set: fail", async () => {
    memory({});
    expect(await check({ type: "embeddings", provider: "openai" }, { home: HOME })).toEqual({ status: "fail", detail: "the memory has no embeddings model set" });
  });
  it("the fake keeper refuses what is not a key and keeps the key mode 600", () => {
    memory({});
    expect(setKey("openai", "not a key").status).toBe(1);
    expect(setKey("openai", KEY).status).toBe(0);
    expect(statSync(join(HOME, ".gbrain/config.json")).mode & 0o777).toBe(0o600);
  });
});

describe("the alive proof need-ollama (the need embeddings bound to ollama), through the guard", () => {
  const T = Date.parse("2026-12-08T03:00:00Z");
  const ran: string[] = [];
  let guard: any, pull: any;
  // Every repair is a fake but model.pull, which runs its real executor on the fake `ollama` (a pull of nothing).
  const run = async (r: { id: string; kind: string; args?: any }) => {
    ran.push(r.id);
    if (r.kind !== "model.pull") return { ok: true };
    const res = await pull.run(r.args, { log() {}, progress() {} });
    return { ok: !!res.ok };
  };
  const row = (rows: any[]) => rows.find((r: any) => r.proof === "need-ollama");
  beforeAll(async () => {
    const d = join(HOME, ".local/state/alta/charts/alta-os");
    mkdirSync(d, { recursive: true });
    writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "alta-os", version: chart.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-05T09:00:00Z", conditions: {}, folder: join(ROOT, "engine"), render: {} }));
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "m-test01"\n`);   // policy auto (the default)
    guard = await import("../server/charts/guard.mjs" as any);
    pull = (await import("../server/exec/model-pull.mjs" as any)).default;
  });
  afterEach(() => { delete process.env.FAKE_OLLAMA_FAIL; ran.length = 0; fresh(); });

  it("the mind on Claude and the model there: the proof passes, no repair runs", async () => {
    models([MODEL]);
    for (const dt of [0, 3600_000, 7200_000]) expect(row(await guard.guardOnce({ caps: { repair: true }, now: T + dt, run }))).toEqual({ chart: "alta-os", proof: "need-ollama", status: "pass" });
    expect(ran).not.toContain("need-ollama-pull");
    expect(pulls()).toEqual([]);
    expect(ledger().filter(l => l.proof === "need-ollama")).toEqual([]);
  });
  it("the model missing: it fails, need-ollama-pull runs once (the fake ollama), then the proof passes", async () => {
    models([]);
    expect(row(await guard.guardOnce({ caps: { repair: true }, now: T, run }))).toMatchObject({ status: "fail", decision: "wait" });
    expect(row(await guard.guardOnce({ caps: { repair: true }, now: T + 300_000, run }))).toMatchObject({ status: "fail", decision: "run", result: "ran" });
    expect(ran.filter(id => id === "need-ollama-pull")).toHaveLength(1);
    expect(pulls().map(c => c.argv)).toEqual([["pull", MODEL]]);
    await new Promise(r => setTimeout(r, 300));   // the job's last line
    expect(row(await guard.guardOnce({ caps: { repair: true }, now: T + 600_000, run }))).toEqual({ chart: "alta-os", proof: "need-ollama", status: "pass" });
    expect(pulls()).toHaveLength(1);
    expect(ledger().filter(l => l.proof === "need-ollama").map(l => [l.repair, l.result])).toEqual([["need-ollama-pull", "ran"], ["need-ollama-pull", "fixed"]]);
  });
  it("Ollama does not answer: unverifiable round after round, no failure counted, no pull", async () => {
    models([]);
    process.env.FAKE_OLLAMA_FAIL = "list";
    for (const dt of [0, 3600_000, 7200_000, 10800_000]) expect(row(await guard.guardOnce({ caps: { repair: true }, now: T + dt, run }))).toEqual({ chart: "alta-os", proof: "need-ollama", status: "unverifiable" });
    expect(ran).not.toContain("need-ollama-pull");
    expect(pulls()).toEqual([]);
    const st = JSON.parse(readFileSync(join(HOME, ".local/state/alta/guard/state.json"), "utf8"));
    expect(st.proofs["alta-os/need-ollama"]).toMatchObject({ failures: 0, incident: null });
    expect(existsSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl")) ? ledger().filter(l => l.proof === "need-ollama") : []).toEqual([]);
  });
});
