// Local transcription (the module chart local-transcription): the executor transcription.connect through the bound
// runtime's verb `bind { kind: "transcription" }`, the check `transcription { local: true }` it answers, the capability
// `transcription`, and the voice quest that runs them. A temporary home, the fake openclaw and whisper-cli of
// tests/fakes, the sandbox on: nothing is written to a real OpenClaw.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { platform, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { checkProblems } from "../core/steps/checks";
import { requiredCapabilities, degrade } from "../core/runtimes/capabilities";
import { RUNTIMES } from "../core/runtimes/registry";
import { ALTA_PART_PHASES } from "../core/runs/phases";
import { calls, sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const home = mkdtempSync(join(tmpdir(), "world-transcription-"));
Object.assign(process.env, sandboxEnv(home));
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { runCheck } = await import("../server/checks/index.mjs" as any);
const { default: connect, modelPath, MODEL, speechLocale } = await import("../server/exec/transcription-connect.mjs" as any);
const { call } = await import("../server/runtimes/index.mjs" as any);

const ROOT = join(import.meta.dirname, "..");
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const hosted = { os: "linux", arch: "x64", mode: "hosted", has: [] };
const engine = (host = mac) => createEngine({ caps: { ask: true, install: true, setup: true }, host });
const checkEnv = { home, openclaw: process.env.ALTA_OPENCLAW };
const check = async () => (await runCheck({ type: "transcription", local: true }, checkEnv)).status;
const cfgFile = join(home, ".fake-openclaw-config.json");
const cfg = () => (existsSync(cfgFile) ? JSON.parse(readFileSync(cfgFile, "utf8")) : {});
const ocSince = (n: number) => calls(home).slice(n).filter(c => c.bin === "openclaw").map(c => c.argv);
const model = modelPath(home);

beforeEach(() => {
  rmSync(cfgFile, { force: true });
  rmSync(dirname(model), { recursive: true, force: true });
  rmSync(join(home, ".config/alta/onboarding.json"), { force: true });
  delete process.env.FAKE_INFER_PROVIDERS;
});
const withModel = () => { mkdirSync(dirname(model), { recursive: true }); writeFileSync(model, "fake whisper model\n"); };

const video = { type: "cli", command: "/x/alta-hear", capabilities: ["video"] };

describe("the check transcription { local: true }", () => {
  it("is in the closed list, with local: true only", () => {
    expect(checkProblems("c", { type: "transcription", local: true })).toEqual([]);
    expect(checkProblems("c", { type: "transcription" })[0]).toMatch(/local: true/);
    expect(checkProblems("c", { type: "transcription", local: false })[0]).toMatch(/local: true/);
  });
  it("fails while no program of this machine transcribes, passes once one does, fails when an online provider would go first", async () => {
    expect(await check()).toBe("fail");
    writeFileSync(cfgFile, JSON.stringify({ "tools.media.models": [{ type: "cli", command: "/x/whisper-cli", capabilities: ["audio"] }, video] }));
    expect(await check()).toBe("pass");
    writeFileSync(cfgFile, JSON.stringify({ "tools.media.models": [{ type: "cli", command: "/x/whisper-cli", capabilities: ["audio"] }] }));
    expect(await check()).toBe("fail");   // voice notes, but not videos
    writeFileSync(cfgFile, JSON.stringify({ "tools.media.models": [{ type: "cli", command: "/x/whisper-cli", capabilities: ["audio"] }, video] }));
    process.env.FAKE_INFER_PROVIDERS = JSON.stringify([{ id: "openai", configured: true, selected: true, capabilities: ["audio"] }, { id: "local/whisper-cli", configured: true, capabilities: ["audio"] }]);
    const r = await runCheck({ type: "transcription", local: true }, checkEnv);
    expect(r.status).toBe("fail");
    expect(r.detail).not.toMatch(/openai/);   // no provider, account or model name in a result
  });
  it("OpenClaw's own audio entries come first (2026.12.4): all programs of this machine pass, even with an online provider configured", async () => {
    // Read on OpenClaw 2026.12.4: OpenAI is listed configured as soon as any plugin has settings, while the runner
    // uses the audio entries of tools.media.models and picks a provider itself only without them.
    const openaiConfigured = JSON.stringify([{ id: "openai", configured: true, selected: false, capabilities: ["image", "audio"] }, { id: "local/whisper-cli", configured: false, capabilities: ["audio"] }]);
    process.env.FAKE_INFER_PROVIDERS = openaiConfigured;
    expect(await check()).toBe("fail");   // no entry of its own: OpenClaw would pick OpenAI
    writeFileSync(cfgFile, JSON.stringify({ "tools.media.models": [{ type: "cli", command: "/x/whisper-cli", capabilities: ["audio"] }, video] }));
    expect(await check()).toBe("pass");
    writeFileSync(cfgFile, JSON.stringify({ "tools.media.models": [{ provider: "openai", model: "gpt-transcribe", capabilities: ["audio"] }, { type: "cli", command: "/x/whisper-cli", capabilities: ["audio"] }] }));
    expect(await check()).toBe("fail");   // an online entry of its own goes first
  });
});

describe("transcription.connect: bind { kind: transcription } on OpenClaw", () => {
  it("the server says where whisper-cli and the model are, and the owner's speech locale; the adapter reads no Alta file", () => {
    expect(modelPath(home)).toBe(join(home, ".local/share/alta/models/whisper", MODEL));
    // The module's install script downloads the very same file.
    expect(readFileSync(join(ROOT, "modules/local-transcription/lib.sh"), "utf8")).toContain(`LT_MODEL=${MODEL}`);
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    writeFileSync(join(home, ".config/alta/onboarding.json"), JSON.stringify({ language: "French" }));
    expect(speechLocale(home)).toBe("fr-FR");
    const src = readFileSync(join(ROOT, "runtimes/openclaw/exec/transcription-connect.mjs"), "utf8");
    expect(src).not.toMatch(/\.config\/alta|onboarding\.json|readFileSync/);
  });
  it("refuses another provider, and an argument the step may not give", async () => {
    await expect(engine().plan("transcription.connect", { provider: "cloud" })).rejects.toMatchObject({ status: 400 });
    await expect(engine().plan("transcription.connect", { provider: "local", model: "/tmp/x.bin" })).rejects.toMatchObject({ status: 400 });
  });
  it("without the model: the card offers the module local-transcription first; nothing is written", async () => {
    const n = calls(home).length;
    const p = await engine().plan("transcription.connect", { provider: "local" });
    expect(p.card.missing).toMatchObject({ workflow: "local-transcription", executor: "workflow.install", args: { id: "local-transcription" } });
    expect(ocSince(n).every(a => a[0] === "config" && a[1] === "get")).toBe(true);
  });
  it("plans (reads only), names whisper-cli and the model in OpenClaw's audio models, the check passes, undo puts everything back", async () => {
    withModel();
    const n0 = calls(home).length;
    const e = engine();
    const p = await e.plan("transcription.connect", { provider: "local" });
    expect(p.card.missing).toBeUndefined();
    expect(p.card.blocked).toBeUndefined();
    expect(p.card.undo).toMatchObject({ how: "auto" });
    expect(ocSince(n0).every(a => a[0] === "config" && a[1] === "get")).toBe(true);
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r.state).toBe("ok");
    const ents = cfg()["tools.media.models"];
    expect(ents).toHaveLength(2);
    expect(ents[0]).toMatchObject({ type: "cli", capabilities: ["audio"] });
    expect(ents[0].command).toMatch(/whisper-cli$/);
    expect(ents[0].args).toContain(model);
    expect(ents[0].args).toContain("{{AttachmentPath}}");
    // A video: the engine's own command, its words whole.
    expect(ents[1]).toMatchObject({ type: "cli", capabilities: ["video"], command: join(home, ".local/bin/alta-hear"), maxChars: 20000 });
    expect(ents[1].args).toEqual(["--program", ents[0].command, "--model", model, "{{AttachmentPath}}"]);
    expect(cfg()["tools.media.audio.enabled"]).toBe(true);
    if (platform() === "darwin") expect(cfg()["talk.provider"]).toBe("system");
    expect(await check()).toBe("pass");
    // Again: nothing to do.
    const again = await engine().plan("transcription.connect", { provider: "local" });
    expect(again.card.already).toBe(true);
    // Undo: every value before back (unset ones unset).
    const before = r.result;
    expect(await connect.undo({ provider: "local" }, { result: before })).toEqual({ ok: true });
    expect(cfg()["tools.media.models"] ?? undefined).toBeUndefined();   // unset
    expect(cfg()["tools.media.audio.enabled"] ?? undefined).toBeUndefined();
    expect(await check()).toBe("fail");
  });
  it("keeps an audio model, a video model and a Talk voice the owner set", async () => {
    withModel();
    const own = [{ provider: "openai", model: "x", capabilities: ["audio", "video"] }];
    writeFileSync(cfgFile, JSON.stringify({ "tools.media.models": own, "talk.provider": "elevenlabs", "tools.media.audio.enabled": true }));
    const n = calls(home).length;
    const e = engine();
    const p = await e.plan("transcription.connect", { provider: "local" });
    expect(p.card.already).toBe(true);
    await e.run(p.planId, { agree: true, wait: true });
    expect(ocSince(n).some(a => a[1] === "set")).toBe(false);
    expect(cfg()["tools.media.models"]).toEqual(own);
  });
  it("is not offered on a hosted machine (a program of the machine)", async () => {
    await expect(engine(hosted).plan("transcription.connect", { provider: "local" })).rejects.toMatchObject({ status: 409 });
  });
  it("Hermes cannot transcribe with a program of the machine: its bind says so", () => {
    expect(() => call("hermes", "bind", { kind: "transcription", provider: "local", step: { do: "transcription.connect", args: { provider: "local" } } }, "validate"))
      .not.toThrow();
    expect(call("hermes", "bind", { kind: "transcription", provider: "local", step: { do: "transcription.connect", args: { provider: "local" } } }, "validate").join(" ")).toMatch(/transcription/);
  });
});

describe("the capability transcription", () => {
  const chart = chartAt(join(ROOT, "modules/local-transcription/chart.json"));
  it("the part transcription.connect needs it; OpenClaw has it, Hermes does not", () => {
    expect(requiredCapabilities(chart).map(c => c.cap)).toContain("transcription");
    const oc = RUNTIMES.find(r => r.id === "openclaw")!, he = RUNTIMES.find(r => r.id === "hermes")!;
    expect(oc.capabilities.transcription).toBe("native");
    expect(he.capabilities.transcription).toBe("none");
    expect(degrade(requiredCapabilities(chart), oc).state).toBe("ok");
    expect(degrade(requiredCapabilities(chart), he).state).toBe("blocked");
  });
});

describe("the voice quest and the content", () => {
  const quests = JSON.parse(readFileSync(join(ROOT, "content/branches.json"), "utf8"));
  const voice = quests.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === "core.voice");
  const hear = quests.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === "core.hear");
  it("transcription is the chart local-transcription, installed by core.hear (from); core.voice (Talk mode) runs nothing of it", () => {
    expect(hear.from).toEqual({ chart: "local-transcription", parts: ["model", "connect"], ready: true });
    expect(voice.steps.some((s: any) => s.run?.do === "transcription.connect")).toBe(false);
  });
  it("the mind part of the install has no voice phase any more (the module does it)", async () => {
    expect(ALTA_PART_PHASES.mind.map(p => p.id)).not.toContain("voice");
    const { PART_PHASES } = await import("../server/exec/alta.mjs" as any);
    expect(Object.values(PART_PHASES.mind).flat()).not.toContain("V1");
  });
  it("no engine sub-step and no OpenClaw config path in a content file", () => {
    for (const f of ["content/branches.json", "content/check-bridges.json", "modules/local-transcription/chart.json", "engine/chart.json"]) {
      const s = readFileSync(join(ROOT, f), "utf8");
      expect(s, f).not.toMatch(/"steps":\s*"V1"|tools\.media/);
    }
  });
});
