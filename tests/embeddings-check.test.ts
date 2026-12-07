// The check embeddings { provider } and the alive proof `embeddings-model` of alta-os that reads it, in a temporary
// home with the fakes (tests/fakes/ollama keeps its models in $WORLD_HOME/.fake-ollama.json; never a download, never
// a real Ollama). The proof reads the memory's embeddings model, not the runtime's mind: with the mind on Claude and
// the model there it passes and nothing runs; with the model missing it fails and the repair `pull-embeddings`
// (model.pull, the real executor on the fake `ollama`) runs once, then the proof passes; with Ollama not answering it
// is unverifiable: no failure counted, no repair.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { EMBEDDINGS_MODELS, checkProblems } from "../core/quests/standard";
import { CHEAP_CHECKS } from "../core/charts/chart";

const ROOT = join(import.meta.dirname, "..");
const FAKES = join(ROOT, "tests/fakes");
// The mind is Claude (the fake OpenClaw's default model): the old proof, `model { mind: "local" }`, failed here.
const env = sandboxEnv(undefined, {
  WORLD_BIN_PATH: [join(FAKES, "bin"), join(FAKES, "ollama")].join(":"),
  FAKE_OPENCLAW_MODELS: JSON.stringify({ defaultModel: "anthropic/claude-opus-5-5", resolvedDefault: "anthropic/claude-opus-5-5", auth: { runtimeAuthRoutes: [], providersWithOAuth: [] } }),
});
const HOME = env.WORLD_HOME;
Object.assign(process.env, env);

const MODEL = "qwen3-embedding:0.6b";
const chart = JSON.parse(readFileSync(join(ROOT, "engine/chart.json"), "utf8"));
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

  it("is in the standard: one provider, its model the one alta-os and the engine pull, cheap", () => {
    expect(EMBEDDINGS_MODELS).toEqual({ ollama: MODEL });
    expect(chart.models).toContain(MODEL);
    expect(chart.repairs.find((r: any) => r.id === "pull-embeddings")).toMatchObject({ kind: "model.pull", args: { model: MODEL } });
    expect(readFileSync(join(ROOT, "engine/scripts/install/alta-bootstrap"), "utf8")).toMatch(new RegExp(`^OLLAMA_EMBED, OLLAMA_CHAT = "${MODEL.replace(/[.]/g, "\\.")}"`, "m"));
    expect(chart.proofs.alive.find((p: any) => p.id === "embeddings-model")).toMatchObject({ check: { type: "embeddings", provider: "ollama" }, repair: ["pull-embeddings"], part: "memory" });
    expect(CHEAP_CHECKS).toContain("embeddings");
    expect(checkProblems("x", { type: "embeddings", provider: "ollama" })).toEqual([]);
    expect(checkProblems("x", { type: "embeddings", provider: "openai" })).toEqual(["x: embeddings check needs provider ollama"]);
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
    expect(await check({ type: "embeddings", provider: "voyage" }, { home: HOME })).toMatchObject({ status: "unverifiable" });
    expect(calls(HOME)).toEqual([]);
  });
});

describe("the alive proof embeddings-model, through the guard", () => {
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
  const row = (rows: any[]) => rows.find((r: any) => r.proof === "embeddings-model");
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
    for (const dt of [0, 3600_000, 7200_000]) expect(row(await guard.guardOnce({ caps: { repair: true }, now: T + dt, run }))).toEqual({ chart: "alta-os", proof: "embeddings-model", status: "pass" });
    expect(ran).not.toContain("pull-embeddings");
    expect(pulls()).toEqual([]);
    expect(ledger().filter(l => l.proof === "embeddings-model")).toEqual([]);
  });
  it("the model missing: it fails, pull-embeddings runs once (the fake ollama), then the proof passes", async () => {
    models([]);
    expect(row(await guard.guardOnce({ caps: { repair: true }, now: T, run }))).toMatchObject({ status: "fail", decision: "wait" });
    expect(row(await guard.guardOnce({ caps: { repair: true }, now: T + 300_000, run }))).toMatchObject({ status: "fail", decision: "run", result: "ran" });
    expect(ran.filter(id => id === "pull-embeddings")).toHaveLength(1);
    expect(pulls().map(c => c.argv)).toEqual([["pull", MODEL]]);
    await new Promise(r => setTimeout(r, 300));   // the job's last line
    expect(row(await guard.guardOnce({ caps: { repair: true }, now: T + 600_000, run }))).toEqual({ chart: "alta-os", proof: "embeddings-model", status: "pass" });
    expect(pulls()).toHaveLength(1);
    expect(ledger().filter(l => l.proof === "embeddings-model").map(l => [l.repair, l.result])).toEqual([["pull-embeddings", "ran"], ["pull-embeddings", "fixed"]]);
  });
  it("Ollama does not answer: unverifiable round after round, no failure counted, no pull", async () => {
    models([]);
    process.env.FAKE_OLLAMA_FAIL = "list";
    for (const dt of [0, 3600_000, 7200_000, 10800_000]) expect(row(await guard.guardOnce({ caps: { repair: true }, now: T + dt, run }))).toEqual({ chart: "alta-os", proof: "embeddings-model", status: "unverifiable" });
    expect(ran).not.toContain("pull-embeddings");
    expect(pulls()).toEqual([]);
    const st = JSON.parse(readFileSync(join(HOME, ".local/state/alta/guard/state.json"), "utf8"));
    expect(st.proofs["alta-os/embeddings-model"]).toMatchObject({ failures: 0, incident: null });
    expect(existsSync(join(HOME, ".local/share/lifecycle/guardian/actions.jsonl")) ? ledger().filter(l => l.proof === "embeddings-model") : []).toEqual([]);
  });
});
