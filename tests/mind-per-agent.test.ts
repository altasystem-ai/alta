// A mind per agent (RFC 0028), on the engine's side: the model each agent is given (RenderInput.model, §5), the
// OpenClaw bind of a mind with and without `primary` (§4), the `model` check with and without `primary`, and the fake
// `alta-mind-key` (§3). Everything runs in a temporary home with the fakes of tests/fakes (ALTA_SANDBOX=1).
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { calls, FAKES, sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "world-mind-per-agent-"));
Object.assign(process.env, sandboxEnv(home), { ALTA_LOCAL_MODEL: "qwen3:8b" });
const { modelOf, modelDefaultOf, renderInput } = await import("../server/runtimes/render-input.mjs" as any);
const bind = (await import("../runtimes/openclaw/exec/mind-bind.mjs" as any));
const { verdict, geminiKey, forget } = await import("../runtimes/openclaw/checks/model.mjs" as any);
const { localModel } = await import("../server/lib/local-model.mjs" as any);
const agentChart = (await import("../runtimes/openclaw/exec/agent-chart.mjs" as any)).default;
const adapter = (await import("../runtimes/openclaw/adapter.mjs" as any)).default;

const state = join(home, ".local/state/alta");
const local = () => "qwen3:8b";

describe("RenderInput.model (RFC 0028 §5): the model each agent is given", () => {
  const needs = {
    "mind-architect": { tier: "strong" },
    "mind-developer": { tier: "mid" },
    "mind-advisor": { tier: "strongest" },
    "mind-plain": {},
    "mind-pinned": { model: "anthropic/claude-sonnet-5-5" },
  };
  const at = (need: string, bindings: Record<string, string>) => modelOf({ model: `need:${need}` }, {}, { bindings, needs, local });
  it("{ id } and { from } as before; { decision } absent", () => {
    expect(modelOf({ model: { id: "openai/gpt-6-luna" } })).toBe("openai/gpt-6-luna");
    expect(modelOf({ model: { from: "$m" } }, { m: "google/gemini-3.8-flash" })).toBe("google/gemini-3.8-flash");
    expect(modelOf({ model: { from: "$m" } }, {})).toBeNull();
    expect(modelOf({ model: { decision: "pick" } })).toBeNull();
    expect(modelOf({})).toBeNull();
  });
  it("a need pinned with model: that model, whatever it is bound to", () => {
    expect(at("mind-pinned", { "mind-pinned": "claude" })).toBe("anthropic/claude-sonnet-5-5");
    expect(at("mind-pinned", {})).toBe("anthropic/claude-sonnet-5-5");
  });
  it("bound to claude, codex or gemini: the provider's model of the need's tier, strong by default", () => {
    expect(at("mind-architect", { "mind-architect": "claude" })).toBe("anthropic/claude-opus-5-6");
    expect(at("mind-developer", { "mind-developer": "codex" })).toBe("openai/gpt-6-astra");
    expect(at("mind-advisor", { "mind-advisor": "gemini" })).toBe("google/gemini-4-argon");
    expect(at("mind-advisor", { "mind-advisor": "claude" })).toBe("anthropic/claude-fable-5-2");
    expect(at("mind-plain", { "mind-plain": "codex" })).toBe("openai/gpt-6.1-sol");
    expect(modelOf({ model: "need:mind" }, {}, { bindings: { mind: "gemini" }, needs: { mind: true }, local })).toBe("google/gemini-4-argon");
  });
  it("bound to local: ollama/<the model of the machine>", () => {
    expect(at("mind-developer", { "mind-developer": "local" })).toBe("ollama/qwen3:8b");
    expect(modelOf({ model: "need:mind-plain" }, {}, { bindings: { "mind-plain": "local" }, needs })).toBe(`ollama/${localModel()}`);
  });
  it("not bound, or none: absent (the runtime's default)", () => {
    expect(at("mind-developer", {})).toBeNull();
    expect(at("mind-developer", { "mind-developer": "none" })).toBeNull();
    expect(at("mind-developer", { "mind-developer": "telegram" })).toBeNull();
  });
  it("the local model follows the engine's rule: ALTA_LOCAL_MODEL, else the memory of the machine", () => {
    expect(localModel({ ALTA_LOCAL_MODEL: "llama3.2:3b" }, 0)).toBe("llama3.2:3b");
    expect(localModel({}, 8 * 2 ** 30)).toBe("qwen3:4b");
    expect(localModel({}, 16 * 2 ** 30)).toBe("qwen3:8b");
    expect(localModel({}, 64 * 2 ** 30)).toBe("qwen3:14b");
    expect(localModel({ ALTA_LOCAL_MODEL: "bad name; rm" }, 16 * 2 ** 30)).toBe("qwen3:8b");
    expect(bind.localModel).toBe(localModel);
  });
  it("renderInput reads the release's bindings: a change of provider reaches the agent at its next render", () => {
    const folder = join(home, "team-chart");
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "chart.json"), JSON.stringify({
      schema: "alta.chart/0.1", id: "team", version: "0.1.0", title: { en: "Team", fr: "Équipe" },
      needs: { "mind-architect": { tier: "strong" }, "mind-developer": { tier: "mid" }, "mind-reviewer": { tier: "light", optional: true } },
      agents: [
        { id: "architect", model: "need:mind-architect" },
        { id: "developer", model: "need:mind-developer" },
        { id: "reviewer", model: "need:mind-reviewer" },
      ],
    }));
    const write = (bindings: Record<string, string>) => {
      mkdirSync(join(state, "charts", "team"), { recursive: true });
      writeFileSync(join(state, "charts", "team", "release.json"), JSON.stringify({ chart: "team", version: "0.1.0", digest: "0".repeat(64), values: {}, installedAt: "2026-12-14T00:00:00Z", conditions: {}, folder, bindings }));
    };
    write({ "mind-architect": "claude", "mind-developer": "codex" });
    expect(renderInput({ chart: "team", agent: "architect" }).model).toBe("anthropic/claude-opus-5-6");
    expect(renderInput({ chart: "team", agent: "architect" }).modelDefault).toBe(true);
    expect(renderInput({ chart: "team", agent: "developer" }).model).toBe("openai/gpt-6-astra");
    expect(renderInput({ chart: "team", agent: "developer" })).not.toHaveProperty("modelDefault");
    expect(renderInput({ chart: "team", agent: "reviewer" })).not.toHaveProperty("model");
    write({ "mind-architect": "gemini", "mind-developer": "local", "mind-reviewer": "claude" });
    expect(renderInput({ chart: "team", agent: "architect" }).model).toBe("google/gemini-4-argon");
    expect(renderInput({ chart: "team", agent: "developer" }).model).toBe("ollama/qwen3:8b");
    expect(renderInput({ chart: "team", agent: "reviewer" }).model).toBe("anthropic/claude-haiku-5-5");
  });
});

describe("the model the machine is set on comes first (RenderInput.modelDefault, alta-runtime §3)", () => {
  const agents = join(home, ".fake-openclaw-agents.json"), config = join(home, ".fake-openclaw-config.json"), models = join(home, ".fake-openclaw-models.json");
  const setOn = (m: string | null) => writeFileSync(models, JSON.stringify({ defaultModel: m, resolvedDefault: m, auth: { runtimeAuthRoutes: [], providersWithOAuth: [] } }));
  const create = (over: any) => agentChart.byId["agent.create"].run({ chart: "team", agent: "thinker", files: [{ path: "AGENTS.md", text: "Think." }], ...over });
  const modelNow = () => JSON.parse(readFileSync(config, "utf8"))["agents.entries.thinker.model"] ?? null;
  const strong = { model: "anthropic/claude-opus-5-6", modelDefault: true };
  beforeEach(() => { for (const f of [agents, config]) writeFileSync(f, "{}"); });
  it("only a need with no pin and the default tier gives way to it", () => {
    const needs = { strong: { tier: "strong" }, plain: {}, yes: true, mid: { tier: "mid" }, light: { tier: "light" }, top: { tier: "strongest" }, pinned: { model: "anthropic/claude-opus-5-5" } };
    const first = (n: string, provider = "claude") => modelDefaultOf({ model: `need:${n}` }, { needs, bindings: { [n]: provider } });
    expect(Object.keys(needs).filter(n => first(n))).toEqual(["strong", "plain", "yes"]);
    expect([first("plain", "local"), first("plain", "none"), modelDefaultOf({ model: { id: "anthropic/claude-opus-5-5" } })]).toEqual([false, false, false]);
  });
  it("OpenClaw set on another model of the same provider: the agent has none of its own, so it follows that setting", async () => {
    setOn("anthropic/claude-opus-5-5");
    const ex = agentChart.byId["agent.create"], a = { agent: "thinker", files: [], ...strong };
    expect(ex.plan(a, await ex.probe(a)).command).not.toMatch(/--model/);
    expect(await create(strong)).toEqual({ ok: true });
    expect(modelNow()).toBeNull();
  });
  it("set on another provider's, on none, or a tier asked: the agent gets the model of its need", async () => {
    for (const m of ["openai/gpt-6-astra", null]) {
      for (const f of [agents, config]) writeFileSync(f, "{}");
      setOn(m);
      expect(await create(strong)).toEqual({ ok: true });
      expect(modelNow()).toBe("anthropic/claude-opus-5-6");
    }
    for (const f of [agents, config]) writeFileSync(f, "{}");
    setOn("anthropic/claude-opus-5-5");
    expect(await create({ model: "anthropic/claude-haiku-5-5" })).toEqual({ ok: true });
    expect(modelNow()).toBe("anthropic/claude-haiku-5-5");
  });
  it("an agent already in OpenClaw: another provider reaches it, then the machine's setting takes its own model away", async () => {
    setOn("anthropic/claude-opus-5-5");
    expect(await create({ model: "google/gemini-3.8-flash" })).toEqual({ ok: true });
    expect(await create({ model: "openai/gpt-6-astra" })).toEqual({ ok: true });
    expect(modelNow()).toBe("openai/gpt-6-astra");
    expect(await create({})).toEqual({ ok: true });
    expect(modelNow()).toBe("openai/gpt-6-astra");
    expect(await create(strong)).toEqual({ ok: true });
    expect(modelNow()).toBeNull();
    expect(await create(strong)).toEqual({ ok: true });
  });
});

describe("runtime.bind { kind: mind, primary } on OpenClaw (RFC 0028 §4)", () => {
  const ex = bind.default;
  it("takes primary as true or false, and gemini", () => {
    expect(ex.validate({ kind: "mind", provider: "gemini" })).toEqual([]);
    expect(ex.validate({ kind: "mind", provider: "claude", primary: true })).toEqual([]);
    expect(ex.validate({ kind: "mind", provider: "codex", primary: false })).toEqual([]);
    expect(ex.validate({ kind: "mind", provider: "claude", primary: "yes" })).toEqual(["primary: true or false"]);
    expect(ex.validate({ kind: "mind", provider: "mistral" })).toEqual(["provider: one of claude, codex, gemini, antigravity, local"]);
    expect(ex.validate({ kind: "mind", provider: "claude", force: true })).toEqual(["unknown argument force"]);
  });
  it("the argv of each provider, primary or not: constant, --set-default only with primary", () => {
    expect(bind.commandsOf("claude", true)).toEqual([["models", "auth", "login", "--provider", "anthropic", "--method", "cli", "--set-default"]]);
    expect(bind.commandsOf("claude", false)).toEqual([["models", "auth", "login", "--provider", "anthropic", "--method", "cli"]]);
    expect(bind.commandsOf("codex", true)).toEqual([["models", "auth", "login", "--provider", "openai", "--set-default"]]);
    expect(bind.commandsOf("codex", false)).toEqual([["models", "auth", "login", "--provider", "openai"]]);
    expect(bind.commandsOf("gemini", true)).toEqual([["models", "set", "google/gemini-4-argon"], ["gateway", "restart"]]);
    expect(bind.commandsOf("gemini", false)).toEqual([["gateway", "restart"]]);
    expect(bind.commandsOf("local", true)).toEqual([["models", "set", "ollama/qwen3:8b"]]);
    expect(bind.commandsOf("local", false)).toEqual([]);
  });
  it("the card says what each runs, and that the default model stays without primary", () => {
    const probe = { installed: true };
    expect(ex.plan({ kind: "mind", provider: "claude", primary: true }, probe).command).toBe("openclaw models auth login --provider anthropic --method cli --set-default");
    const c = ex.plan({ kind: "mind", provider: "claude" }, probe);
    expect(c.command).toBe("openclaw models auth login --provider anthropic --method cli");
    expect(c.body.en).toMatch(/default model is not changed/);
    expect(c.body.fr).toMatch(/ne change pas/);
    expect(ex.plan({ kind: "mind", provider: "codex" }, probe)).toMatchObject({ command: "openclaw models auth login --provider openai", summary: expect.stringMatching(/Terminal window/) });
    expect(ex.plan({ kind: "mind", provider: "gemini" }, probe)).toMatchObject({ command: "openclaw gateway restart", title: { en: "Connect OpenClaw to Gemini", fr: "Brancher OpenClaw sur Gemini" } });
    expect(ex.plan({ kind: "mind", provider: "gemini", primary: true }, probe).command).toBe("openclaw models set google/gemini-4-argon && openclaw gateway restart");
    expect(ex.plan({ kind: "mind", provider: "local" }, probe)).toMatchObject({ command: "ollama pull qwen3:8b", writes: ["the local model, in Ollama's own folder (when missing)"] });
    expect(ex.plan({ kind: "mind", provider: "local", primary: true }, probe).command).toBe("openclaw models set ollama/qwen3:8b");
    expect(ex.plan({ kind: "mind", provider: "antigravity" }, probe)).toMatchObject({ command: "openclaw plugins install @openclaw/acpx && openclaw gateway restart", title: { en: "Connect OpenClaw to Antigravity", fr: "Brancher OpenClaw sur Antigravity" } });
    expect(ex.plan({ kind: "mind", provider: "antigravity", primary: true }, probe).command).toBe("openclaw plugins install @openclaw/acpx && openclaw models set acp-antigravity/gemini-4-neon && openclaw gateway restart");
    for (const p of ["claude", "codex", "gemini", "antigravity", "local"]) for (const primary of [true, false]) {
      const card = ex.plan({ kind: "mind", provider: p, primary }, probe);
      expect(Object.keys(card.title).sort()).toEqual(["en", "fr"]);
      expect(Object.keys(card.body).sort()).toEqual(["en", "fr"]);
    }
  });
  it("the adapter passes primary through its verb bind, and only true", async () => {
    const v = adapter.verbs.bind;
    expect(v.validate({ kind: "mind", provider: "gemini", primary: true })).toEqual([]);
    expect(v.validate({ kind: "mind", provider: "claude" })).toEqual([]);
    const card = await v.plan({ kind: "mind", provider: "gemini", primary: true, probe: { installed: true } });
    expect(card.command).toBe("openclaw models set google/gemini-4-argon && openclaw gateway restart");
    expect((await v.plan({ kind: "mind", provider: "gemini", primary: false, probe: { installed: true } })).command).toBe("openclaw gateway restart");
  });
  it("the quiet login without primary goes the same way, with no --set-default", async () => {
    const seen: string[][] = [];
    const run = async (_p: string, args: string[]) => { seen.push(args); return { code: 0 }; };
    const c = { args: bind.MINDS.claude.add, label: "Claude" };
    expect(await bind.bindQuietly("/x/openclaw", c, { run, waitMs: 1, os: "darwin" })).toMatchObject({ ok: true, way: "pty", command: "openclaw models auth login --provider anthropic --method cli" });
    expect(seen).toEqual([["gateway", "start"], ["gateway", "stop", "--force"], ["models", "auth", "login", "--provider", "anthropic", "--method", "cli"], ["gateway", "start"]]);
  });
});

describe("runtime.bind gemini and local on the fake OpenClaw", () => {
  const models = join(home, ".fake-openclaw-models.json");
  beforeEach(() => { writeFileSync(models, JSON.stringify({ defaultModel: "anthropic/claude-opus-5-5", resolvedDefault: "anthropic/claude-opus-5-5", auth: { runtimeAuthRoutes: [], providersWithOAuth: [] } })); forget(); });
  const ocCalls = () => calls(home).filter(c => c.bin === "openclaw").map(c => c.argv.join(" "));
  it("gemini without primary: a Gateway restart, the default model unchanged", async () => {
    const before = ocCalls().length;
    expect(await bind.default.run({ kind: "mind", provider: "gemini" }, {})).toMatchObject({ ok: true, way: "direct", command: "openclaw gateway restart" });
    expect(ocCalls().slice(before)).toEqual(["gateway restart"]);
    expect(JSON.parse(readFileSync(models, "utf8")).defaultModel).toBe("anthropic/claude-opus-5-5");
  });
  it("gemini with primary: the strong tier becomes the default model, then the Gateway restarts", async () => {
    const before = ocCalls().length;
    expect(await bind.default.run({ kind: "mind", provider: "gemini", primary: true }, {})).toMatchObject({ ok: true });
    expect(ocCalls().slice(before)).toEqual(["models set google/gemini-4-argon", "gateway restart"]);
    expect(JSON.parse(readFileSync(models, "utf8")).defaultModel).toBe("google/gemini-4-argon");
  });
  it("antigravity: the plugin acpx installed (kept when already there), with primary the default model, then a Gateway restart", async () => {
    let before = ocCalls().length;
    expect(await bind.default.run({ kind: "mind", provider: "antigravity", primary: true }, {})).toMatchObject({ ok: true, way: "direct" });
    expect(ocCalls().slice(before)).toEqual(["plugins install @openclaw/acpx", "models set acp-antigravity/gemini-4-neon", "gateway restart"]);
    expect(JSON.parse(readFileSync(models, "utf8")).defaultModel).toBe("acp-antigravity/gemini-4-neon");
    // A second bind meets the plugin already there: kept, not an error.
    before = ocCalls().length;
    expect(await bind.default.run({ kind: "mind", provider: "antigravity" }, {})).toMatchObject({ ok: true });
    expect(ocCalls().slice(before)).toEqual(["plugins install @openclaw/acpx", "gateway restart"]);
  });
});

describe("model { mind, primary } (RFC 0028 §4)", () => {
  const P = { primary: true };
  const claudeRoute = { runtimeAuthRoutes: [{ provider: "anthropic", runtime: "claude-cli" }], providersWithOAuth: [] };
  const onCodex = { defaultModel: "openai/gpt-6.1-sol", auth: { ...claudeRoute, providersWithOAuth: ["openai"] } };
  it("without primary: a sign-in for the provider, whatever the default model", () => {
    expect(verdict("claude", onCodex).status).toBe("pass");
    expect(verdict("codex", { defaultModel: "anthropic/claude-opus-5-5", auth: { runtimeAuthRoutes: [{ provider: "openai", runtime: "codex" }] } }).status).toBe("pass");
    expect(verdict("codex", { defaultModel: "anthropic/claude-opus-5-5", auth: claudeRoute })).toMatchObject({ status: "fail", detail: "OpenClaw has no ChatGPT sign-in yet" });
    expect(verdict("claude", { defaultModel: null, auth: {} })).toMatchObject({ status: "fail", detail: "OpenClaw has no Claude Code sign-in yet" });
    expect(verdict("claude", null).status).toBe("unverifiable");
    expect(verdict("gemini", null, { key: true }).status).toBe("pass");
    expect(verdict("gemini", null, { key: false })).toMatchObject({ status: "fail", detail: "The Gemini API key is not set for OpenClaw" });
    expect(verdict("local", null, { local: true }).status).toBe("pass");
    expect(verdict("local", null, { local: false })).toMatchObject({ status: "fail", detail: "The local model is not downloaded yet" });
    expect(verdict("local", null, { local: null }).status).toBe("unverifiable");
    expect(verdict("mistral", onCodex).status).toBe("unverifiable");
  });
  it("with primary: the default model, as before, and gemini on google with its key", () => {
    expect(verdict("claude", onCodex, P)).toMatchObject({ status: "fail", detail: "OpenClaw's default model is not Claude" });
    expect(verdict("codex", onCodex, P).status).toBe("pass");
    expect(verdict("gemini", { defaultModel: "google/gemini-4-argon", auth: {} }, { ...P, key: true }).status).toBe("pass");
    expect(verdict("gemini", { defaultModel: "google/gemini-4-argon", auth: {} }, { ...P, key: false }).status).toBe("fail");
    expect(verdict("gemini", onCodex, { ...P, key: true })).toMatchObject({ status: "fail", detail: "OpenClaw's default model is not Gemini" });
    expect(verdict("local", { defaultModel: "ollama/qwen3:8b", auth: {} }, P).status).toBe("pass");
  });
  it("antigravity: the Antigravity CLI signed in, the plugin acpx, and with primary a default model acp-antigravity/…", () => {
    const onAgy = { defaultModel: "acp-antigravity/gemini-4-neon", auth: {} };
    expect(verdict("antigravity", onAgy, { ...P, signed: false })).toMatchObject({ status: "fail", detail: "The Antigravity CLI is not signed in to a Google account" });
    expect(verdict("antigravity", onAgy, { ...P, signed: true }).status).toBe("pass");
    expect(verdict("antigravity", onCodex, { ...P, signed: true })).toMatchObject({ status: "fail", detail: "OpenClaw's default model is not an Antigravity one" });
    expect(verdict("antigravity", null, { signed: true, plugin: true }).status).toBe("pass");
    expect(verdict("antigravity", null, { signed: true, plugin: false })).toMatchObject({ status: "fail", detail: "OpenClaw does not have its plugin acpx, which runs the Antigravity CLI" });
    expect(verdict("antigravity", null, { signed: true, plugin: null }).status).toBe("unverifiable");
    expect(verdict("antigravity", null, { signed: false, plugin: true }).status).toBe("fail");
  });
  it("never returns a model name, a profile, an account or a key", () => {
    const all = ["claude", "codex", "gemini", "antigravity", "local"].flatMap(m => [verdict(m, onCodex), verdict(m, onCodex, P), verdict(m, onCodex, { key: true, local: true, signed: true, plugin: true })]);
    expect(JSON.stringify(all)).not.toMatch(/gpt-6|claude-opus|gemini-4|qwen|AIza/);
  });
  it("local without primary reads Ollama's list, never the Gateway", async () => {
    const { localServed } = await import("../runtimes/openclaw/checks/model.mjs" as any);
    // The fake ollama lives in its own folder: absent from the search path, Ollama is not installed.
    expect(await localServed("qwen3:8b")).toBe(false);
  });
  it("the Gemini key is read by alta-mind-key's exit code only", async () => {
    const env = join(home, ".openclaw", ".env");
    mkdirSync(join(home, ".openclaw"), { recursive: true });
    writeFileSync(env, "OTHER=1\n");
    expect(await geminiKey()).toBe(false);
    writeFileSync(env, "OTHER=1\nGEMINI_API_KEY=AIzaFakeKeyForTheTestsOnly0123456789\n");
    expect(await geminiKey()).toBe(true);
    expect(calls(home).filter(c => c.bin === "alta-mind-key").map(c => c.argv)).toContainEqual(["status", "gemini"]);
    expect(await adapter.verbs.check({ type: "model", mind: "gemini" }, { env: { openclaw: process.env.ALTA_OPENCLAW } })).toMatchObject({ status: "pass" });
  });
});

describe("the fake alta-mind-key", () => {
  const fake = join(FAKES, "bin", "alta-mind-key");
  const h = mkdtempSync(join(tmpdir(), "world-mind-key-"));
  const env = { ...process.env, ALTA_USER_HOME: h, FAKE_LOG: join(h, "calls.jsonl") };
  const key = "AIzaFakeKeyForTheTestsOnly0123456789";
  it("set keeps the line, every other line kept, mode 600; status by exit code; an unknown provider exits 2", () => {
    mkdirSync(join(h, ".openclaw"), { recursive: true });
    writeFileSync(join(h, ".openclaw", ".env"), "A=1\nGEMINI_API_KEY=old\n");
    const r = spawnSync(fake, ["set", "gemini"], { env, input: `${key}\n`, encoding: "utf8" });
    expect(r.status).toBe(0);
    expect(r.stdout + r.stderr).not.toContain(key);
    expect(readFileSync(join(h, ".openclaw", ".env"), "utf8")).toBe(`A=1\nGEMINI_API_KEY=${key}\n`);
    expect(statSync(join(h, ".openclaw", ".env")).mode & 0o777).toBe(0o600);
    expect(spawnSync(fake, ["status", "gemini"], { env }).status).toBe(0);
    expect(spawnSync(fake, ["set", "gemini"], { env, input: "not a key\n" }).status).toBe(1);
    expect(spawnSync(fake, ["set", "mistral"], { env, input: `${key}\n` }).status).toBe(2);
    expect(spawnSync(fake, ["status", "mistral"], { env }).status).toBe(2);
    expect(() => execFileSync(fake, ["status", "gemini"], { env: { ...env, ALTA_USER_HOME: mkdtempSync(join(tmpdir(), "world-mind-key-none-")) } })).toThrow();
  });
});
