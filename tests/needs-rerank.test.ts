// The need kind `rerank` (RFC 0066, docs/standards/alta-chart-extensions-0.2.md §4a, "The ranking of a search"): who ranks what the
// memory's search finds. Its providers work beside those of the embeddings: what `bind` offers beside each, how the
// ranking follows a change of embeddings, its row in the machine's defaults and connections, its check, the switch of
// the guide Alta OS ships, and the routes on a sandboxed server with the fakes in a temporary home.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bind, bindingLines, followingBindings, ownerAnswer, ownerFromAnswers, provider, providersOf } from "../core/charts/needs";
import { checkOnboarding } from "../core/onboarding/onboarding";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { RERANK_PROVIDERS, checkProblems } from "../core/steps/checks";
import { bindingChoices, defaultRows } from "../core/system/defaults";
import { answersOf, cardOf, journey, proposed, questionsOf, rowsOf, screensOf, type GameAnswer } from "../packages/ui-core/src/index";
import { calls, launchServer, sandboxEnv, type Running } from "./helpers/server";
import { servedGame, type FakeRelease } from "../packages/ui/harness/wake";
import { readJson } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const json = (p: string) => readJson(join(ROOT, p));
const OS = json("engine/chart.json");
const mac: Host = { ...REF_HOSTS.local, machine: { cores: 10, memory: 64 * 2 ** 30, disk: 500 * 2 ** 30 } as never };

describe("the kind rerank: what works beside the embeddings", () => {
  const ranked = (embeddings: string, more: object = {}) => bind(OS, { picked: { embeddings }, ...more }, mac).rerank;
  it("two providers, the check knows both, and one key for both uses of Voyage AI", () => {
    expect(providersOf("rerank").map(p => p.id)).toEqual(["memory-order", "voyage-rerank"]);
    expect([...RERANK_PROVIDERS]).toEqual(providersOf("rerank").map(p => p.id));
    expect(provider("voyage-rerank")!.signins.map(s => [s.id, s.args])).toEqual(provider("voyage")!.signins.map(s => [s.id, s.args]));
    expect(checkProblems("x", { type: "rerank", provider: "voyage-rerank" })).toEqual([]);
    expect(checkProblems("x", { type: "rerank", provider: "voyage" })).toHaveLength(1);
  });
  it("on this machine: the memory's own order, nothing else offered, even to an owner whose answer is Voyage AI", () => {
    expect(ranked("ollama")).toMatchObject({ status: "bound", provider: "memory-order", candidates: ["memory-order"] });
    expect(ranked("ollama", { owner: { rerank: "voyage-rerank" } })).toMatchObject({ provider: "memory-order" });
  });
  it("OpenAI: both, off by default; on, its key is asked", () => {
    expect(ranked("openai")).toMatchObject({ status: "bound", provider: "memory-order", rule: "4b", candidates: ["memory-order", "voyage-rerank"] });
    expect(bind(OS, { picked: { embeddings: "openai", rerank: "voyage-rerank" } }, mac).rerank).toMatchObject({ status: "connect", provider: "voyage-rerank" });
  });
  it("Voyage AI: its ranking, with no question", () => {
    expect(ranked("voyage")).toMatchObject({ provider: "voyage-rerank", candidates: ["voyage-rerank"] });
    expect(bindingLines({ rerank: ranked("voyage", { connected: ["voyage"] }) }).en).toEqual(["- Search results ranked by Voyage AI"]);
  });
  it("the bindings keep the chart's order, whatever is bound last", () => {
    expect(Object.keys(bind(OS, {}, mac))).toEqual(Object.keys(OS.needs));
  });
  it("the answers file: the engine's words, both ways", () => {
    for (const id of RERANK_PROVIDERS) expect(ownerFromAnswers(ownerAnswer("rerank", id))).toEqual({ rerank: id });
    expect(ownerAnswer("rerank", "memory-order")).toEqual({ rerank: "none" });
    expect(ownerFromAnswers({ rerank: "always" })).toEqual({});
  });
});

describe("the ranking follows the embeddings", () => {
  const after = (picked: Record<string, string>, to: string) => followingBindings(OS, { picked, owner: ownerOf(picked) }, "embeddings", to, mac).rerank;
  const ownerOf = (p: Record<string, string>) => ({ embeddings: p.embeddings, rerank: p.rerank });
  it.each([
    ["ollama", "memory-order", "voyage", "voyage-rerank"], ["openai", "memory-order", "voyage", "voyage-rerank"], ["ollama", "memory-order", "openai", "memory-order"],
    // Turned on by the owner, then a memory on this machine: nothing leaves it any more.
    ["openai", "voyage-rerank", "ollama", "memory-order"], ["openai", "voyage-rerank", "voyage", "voyage-rerank"],
    // The ranking that came with Voyage AI was nobody's choice: it does not stay under OpenAI.
    ["voyage", "voyage-rerank", "openai", "memory-order"], ["voyage", "voyage-rerank", "ollama", "memory-order"],
  ])("%s with %s, then %s: %s", (embeddings, rerank, to, want) => {
    expect(after({ embeddings, rerank }, to)).toBe(want);
  });
  it("a change of another need moves nothing", () => {
    expect(followingBindings(OS, { picked: { embeddings: "openai", rerank: "voyage-rerank" } }, "mind", "codex", mac)).toEqual({});
    expect(followingBindings(OS, { picked: { embeddings: "openai" } }, "rerank", "voyage-rerank", mac)).toEqual({});
  });
});

describe("the machine's defaults", () => {
  const row = (embeddings: string, rerank: string) => defaultRows({
    owner: { embeddings, rerank }, spaces: [],
    releases: [{ chart: "alta-os", space: "machine", system: true, needs: { embeddings: { kind: "embeddings" }, rerank: { kind: "rerank" } } as never, bindings: { embeddings, rerank } }],
  }).find(r => r.kind === "rerank");
  it("a row only where there is a choice: beside OpenAI", () => {
    expect(row("openai", "memory-order")).toMatchObject({ provider: "memory-order", follow: [{ need: "rerank" }] });
    expect(row("ollama", "memory-order")).toBeUndefined();
    expect(row("voyage", "voyage-rerank")).toBeUndefined();
  });
  it("a provider that does not go with the memory's embeddings is refused with why", () => {
    const of = (embeddings: string) => bindingChoices("rerank", undefined, { host: mac, owner: { embeddings } }).map(c => [c.provider, c.refused?.en]);
    expect(of("openai")).toEqual([["memory-order", undefined], ["voyage-rerank", undefined]]);
    expect(of("ollama")[1][1]).toMatch(/^Goes with /);
  });
});

describe("the switch of the setup Alta OS ships", () => {
  const GUIDE = json("desktop/setup/journey.json"), G = screensOf(GUIDE)!;
  const view = (picked: Record<string, string>, release: FakeRelease = {}) =>
    journey(GUIDE, { game: servedGame(mac, { ...release, picked: { mind: "claude", ...picked } }), checks: {}, proven: {}, host: mac } as GameAnswer, {}, { shipped: ["alta-os", "flows-inngest", "core-agents", "local-transcription", "memory-upkeep"] });
  const E = "team/need-embeddings", R = "team/need-rerank";
  const asked = (v: ReturnType<typeof view>, picks: Record<string, string>) => questionsOf(G, v, mac, answersOf(G, v, picks)).find(q => q.screen.id === "memory")!.asks;
  it("under OpenAI only, off", () => {
    const v = view({ embeddings: "ollama" });
    for (const [e, there] of [["ollama", false], ["openai", true], ["voyage", false]] as const) expect(asked(v, { [E]: e }).some(a => a.ask.step === R), e).toBe(there);
    expect(proposed(asked(v, { [E]: "openai" }).find(a => a.ask.step === R)!, mac)).toBe("memory-order");
    // A machine indexed with Voyage AI: its ranking says nothing of a choice under OpenAI.
    expect(proposed(asked(view({ embeddings: "voyage" }), { [E]: "openai" }).find(a => a.ask.step === R)!, mac)).toBe("memory-order");
  });
  it("the Voyage AI key is a line of its own only when it is on, and the card says it", () => {
    const lines = (picked: Record<string, string>) => { const v = view(picked), a = answersOf(G, v, { "team/value-memory": "gbrain", ...picked && { [E]: picked.embeddings, ...(picked.rerank ? { [R]: picked.rerank } : {}) } }); return { ids: rowsOf(G, v, a).map(r => r.row.id), card: JSON.stringify(cardOf(G, v, a)) }; };
    const on = lines({ embeddings: "openai", rerank: "voyage-rerank" }), off = lines({ embeddings: "openai" }), voyage = lines({ embeddings: "voyage" });
    expect(on.ids).toEqual(expect.arrayContaining(["openai-key", "voyage-rerank-key", "memory-online"]));
    expect(on.ids.indexOf("voyage-rerank-key")).toBe(on.ids.indexOf("openai-key") + 1);
    expect(off.ids).not.toContain("voyage-rerank-key");
    expect(voyage.ids).not.toContain("voyage-rerank-key");
    expect(voyage.ids.filter(x => x.includes("voyage"))).toHaveLength(1);
    expect(on.card).toContain("classement Voyage AI");
    expect(off.card).not.toContain("classement");
    expect(voyage.card).not.toContain("classement");
  });
  it("a switch names two choices", () => {
    const bad = structuredClone(GUIDE);
    bad.screens.questions.flatMap((q: any) => q.asks).find((a: any) => a.step === R).switch = { on: "voyage-rerank", off: "voyage-rerank" };
    expect(checkOnboarding(bad, new Set()).join("\n")).toContain("switch names two choices");
  });
});

describe("the check and the routes, with the fakes", () => {
  const env = sandboxEnv(undefined, {}), HOME = env.ALTA_USER_HOME;
  const CONFIG = join(HOME, ".gbrain/config.json"), KEY = "fake-key-of-the-tests-0001";
  const memory = (cfg: object) => { mkdirSync(dirname(CONFIG), { recursive: true }); writeFileSync(CONFIG, JSON.stringify(cfg)); };
  let check: any, srv: Running;
  const post = async (path: string, body: unknown) => { const r = await fetch(srv.base + path, { method: "POST", headers: { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() as any }; };
  const rel = () => JSON.parse(readFileSync(join(HOME, ".local/state/alta/charts/alta-os/release.json"), "utf8"));
  const answers = () => JSON.parse(readFileSync(join(HOME, ".config/alta/onboarding.json"), "utf8"));
  const mark = (part: string, inputs: Record<string, string> = {}) => { const at = join(HOME, ".local/state/alta/steps"); mkdirSync(at, { recursive: true }); writeFileSync(join(at, `${part}.json`), JSON.stringify({ part, status: "ok", at: new Date().toISOString(), engine: "fake", summary: {}, inputs })); };
  beforeAll(async () => {
    Object.assign(process.env, env);
    check = (await import("../server/checks/index.mjs" as any)).runCheck;
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
  }, 60_000);
  afterAll(() => srv?.stop());

  it("rerank { provider }: the setting is the one chosen, and the service has its key; nothing of the key is said", async () => {
    const run = (p: string) => check({ type: "rerank", provider: p }, { home: HOME });
    memory({ "search.reranker.enabled": "false" });
    expect(await run("memory-order")).toMatchObject({ status: "pass" });
    expect(await run("voyage-rerank")).toMatchObject({ status: "fail" });
    memory({ "search.reranker.enabled": "true" });
    expect(await run("memory-order")).toMatchObject({ status: "fail" });
    expect(await run("voyage-rerank")).toEqual({ status: "fail", detail: "no Voyage AI key is set for the memory" });
    memory({ "search.reranker.enabled": "true", voyage_api_key: KEY });
    const ok = await run("voyage-rerank");
    expect(ok).toMatchObject({ status: "pass" });
    expect(JSON.stringify(ok) + JSON.stringify(calls(HOME))).not.toContain(KEY);
    // Never set: the memory decides by itself, so it is not what was chosen.
    memory({});
    expect(await run("memory-order")).toMatchObject({ status: "fail" });
  });

  it("changed after the install: one plan, one revision, the ranking with the embeddings; on and off alone", async () => {
    expect((await post("/api/charts/consent", { id: "alta-os" })).status).toBe(200);
    for (const [need, p] of [["mind", "claude"], ["channel", "inbox"], ["embeddings", "openai"]]) expect((await post("/api/charts/answer", { id: "alta-os", need, provider: p })).status).toBe(200);
    for (const [value, answer] of Object.entries({ name: "Nova", slug: "nova", "display-name": "Nova Owner", language: "English", timezone: "Europe/Paris" })) expect((await post("/api/charts/answer", { id: "alta-os", value, answer })).status).toBe(200);
    expect(rel().bindings).toMatchObject({ embeddings: "openai", rerank: "memory-order" });
    mark("machine"); mark("mind", { model: "claude" }); mark("memory", { embeddings: "openai", rerank: "none" }); mark("agents", { channel: "none" });

    const change = async (kind: string, to: string) => {
      const p = await post("/api/system/binding/plan", { kind, provider: to });
      expect(p.status, JSON.stringify(p.body)).toBe(200);
      const r = await post("/api/system/binding", { kind, provider: to, revisions: Object.fromEntries(p.body.follow.map((f: any) => [f.instance, f.revision])) });
      expect(r.status, JSON.stringify(r.body)).toBe(200);
      expect(r.body.failed).toEqual([]);
      return p.body;
    };
    const on = await change("rerank", "voyage-rerank");
    expect(on.signins).toMatchObject([{ id: "need-voyage" }]);
    expect(on.services).toMatchObject([{ name: "Voyage AI", data: ["files"] }]);
    expect(on.follow[0].plan.steps.map((s: any) => s.id)).toEqual(["signin-need-voyage", "part-memory"]);
    expect(rel().bindings).toMatchObject({ embeddings: "openai", rerank: "voyage-rerank" });
    expect(answers()).toMatchObject({ embeddings: "openai", rerank: "voyage" });
    await change("rerank", "memory-order");
    expect(rel().bindings).toMatchObject({ embeddings: "openai", rerank: "memory-order" });
    expect(answers()).toMatchObject({ rerank: "none" });
    await change("embeddings", "voyage");
    expect(rel().bindings).toMatchObject({ embeddings: "voyage", rerank: "voyage-rerank" });
    expect(answers()).toMatchObject({ embeddings: "voyage", rerank: "voyage" });
    await change("embeddings", "ollama");
    expect(rel().bindings).toMatchObject({ embeddings: "ollama", rerank: "memory-order" });
    // Not beside a memory on this machine.
    expect((await post("/api/system/binding/plan", { kind: "rerank", provider: "voyage-rerank" })).body.refused?.en ?? "").toMatch(/^Goes with /);
  }, 60_000);
});
