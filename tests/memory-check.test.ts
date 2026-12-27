// The check memory { provider?, upkeep? } (RFC 0077), in a temporary home with the fakes. A fresh install (2026-12-25)
// said that everything was installed with no memory at all: the marker of its part was there, its program was not. So the
// parts `memory` and `upkeep` are proven by what is on the machine, and this file takes each piece away.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { delimiter, join } from "node:path";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { checkProblems } from "../core/steps/checks";
import { readJson } from "./helpers/charts";
import { memoryThere } from "./fakes/lib/memory.mjs";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env, { ALTA_BIN_PATH: [env.ALTA_BIN_PATH, join(HOME, ".local", "bin")].join(delimiter) });
const read = (f: string) => readJson(join(ROOT, f));
const CONFIG = join(HOME, ".gbrain", "config.json"), OLLAMA = join(HOME, ".fake-ollama.json");
const drop = (key: string) => { const c = JSON.parse(readFileSync(CONFIG, "utf8")); delete c[key]; writeFileSync(CONFIG, JSON.stringify(c)); };

describe("the check memory", () => {
  let check: (k: object) => Promise<{ status: string; detail: string }>;
  beforeAll(async () => { const { runCheck } = await import("../server/checks/index.mjs" as any); check = k => runCheck({ type: "memory", ...k }, { home: HOME }); });
  beforeEach(() => { delete process.env.FAKE_OLLAMA_FAIL; for (const f of [".gbrain", ".fake-ollama.json"]) rmSync(join(HOME, f), { recursive: true, force: true }); });

  it("a memory with its models passes, with the provider chosen", async () => {
    memoryThere(HOME, { embeddings: "ollama", upkeep: true });
    for (const k of [{}, { provider: "ollama" }, { upkeep: true }]) expect(await check(k)).toMatchObject({ status: "pass" });
    expect(await check({ provider: "openai" })).toMatchObject({ status: "fail", detail: expect.stringMatching(/indexes with ollama:/) });
  });
  it("a cloud provider has no model on this machine, for the upkeep neither", async () => {
    memoryThere(HOME, { embeddings: "openai" });
    expect(await check({ provider: "openai", upkeep: true })).toMatchObject({ status: "pass" });
  });
  it("the marker of the part alone proves nothing: no brain, no embeddings model, a model that is not there each fail", async () => {
    mkdirSync(join(HOME, ".local/state/alta/steps"), { recursive: true });
    writeFileSync(join(HOME, ".local/state/alta/steps/memory.json"), JSON.stringify({ part: "memory", status: "ok", at: "2026-12-25T00:00:00Z" }));
    expect(await check({})).toMatchObject({ status: "fail", detail: expect.stringMatching(/holds no brain/) });
    memoryThere(HOME, {});
    expect(await check({ upkeep: true })).toMatchObject({ status: "fail", detail: expect.stringMatching(/no model set for its upkeep/) });
    memoryThere(HOME, { upkeep: true });
    writeFileSync(OLLAMA, JSON.stringify(["qwen3-embedding:0.6b"]));
    expect(await check({})).toMatchObject({ status: "pass" });
    expect(await check({ upkeep: true })).toMatchObject({ status: "fail", detail: expect.stringMatching(/qwen3:8b is not in Ollama/) });
    writeFileSync(OLLAMA, "[]");
    expect(await check({})).toMatchObject({ status: "fail", detail: expect.stringMatching(/qwen3-embedding:0.6b is not in Ollama/) });
    drop("embedding_model");
    expect(await check({})).toMatchObject({ status: "fail", detail: expect.stringMatching(/no embeddings model/) });
  });
  it("Ollama that does not answer: whether the model is there cannot be told", async () => {
    memoryThere(HOME, {});
    process.env.FAKE_OLLAMA_FAIL = "list";
    expect(await check({})).toMatchObject({ status: "unverifiable" });
  });
  it("takes a provider of the embeddings and upkeep: true, nothing else", () => {
    for (const k of [{}, { provider: "voyage" }, { upkeep: true }]) expect(checkProblems("x", { type: "memory", ...k })).toEqual([]);
    for (const k of [{ provider: "mistral" }, { upkeep: false }]) expect(checkProblems("x", { type: "memory", ...k })).toHaveLength(1);
  });
  it("proves the parts that set the memory up, beside their marker", () => {
    expect(read("engine/chart.json").parts.find((p: any) => p.id === "memory").proof).toContainEqual({ type: "memory", provider: "need:embeddings" });
    expect(read("modules/memory-upkeep/chart.json").parts[0].proof[0]).toEqual({ type: "all", of: [{ type: "part", id: "upkeep" }, { type: "memory", upkeep: true }] });
  });
});
