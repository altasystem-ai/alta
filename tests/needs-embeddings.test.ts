// The need kind `embeddings` (RFC 0005 §1, docs/standards/alta-chart-0.1.md §4a): its default `why` and data, its three
// providers and their sign-ins, a need's `default` and rule 4b of `bind`, the lint rule chart.need-default-provider,
// and what a binding adds (the service of a cloud provider, the models of a local one).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems } from "../core/charts/chart";
import { bind, bindingLines, ownerAnswer, ownerFromAnswers, NEED_DATA, NEED_FEATURES, NEED_KINDS, NEED_WHY, needService, needsOf, provider, providersOf, PROVIDER_IDS } from "../core/charts/needs";
import { expandChart } from "../core/charts/bindings";
import { answeredBinding } from "../core/charts/plan";
import { signinArgsProblems, signinTool } from "../core/runs/signin";
import { EMBEDDINGS_PROVIDERS, checkProblems } from "../core/steps/checks";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { ruleInfo } from "../packages/sdk/src/rules";
import { CHART_DEFS } from "../packages/sdk/src/chart-schema";

const ROOT = join(import.meta.dirname, "..");
const brief = (): any => JSON.parse(readFileSync(join(ROOT, "examples/chart-agent/morning-brief/chart.json"), "utf8"));
const chart = (needs: unknown) => ({ needs });
const errors = (c: unknown) => chartProblems(c as never).filter(p => p.level !== "warning");
const roomy: Host = { ...REF_HOSTS.local, machine: { memory: 16 * 2 ** 30, disk: 200 * 2 ** 30 } } as Host;
const full: Host = { ...REF_HOSTS.local, machine: { memory: 16 * 2 ** 30, disk: 0.2 * 2 ** 30 } } as Host;

describe("the kind embeddings", () => {
  it("is a fourth kind, with no feature, its own why, and files leaving the machine", () => {
    expect(NEED_KINDS).toEqual(["mind", "channel", "browser", "embeddings", "database"]);
    expect(NEED_FEATURES.embeddings).toEqual([]);
    expect(NEED_WHY.embeddings).toEqual({ en: "It needs a way to index its memory for search.", fr: "Il a besoin d'un moyen d'indexer sa mémoire pour la recherche." });
    expect(NEED_DATA.embeddings).toBe("files");
    expect(needsOf({ needs: { embeddings: {}, "embeddings-big": true } })).toMatchObject({ embeddings: { kind: "embeddings" }, "embeddings-big": { kind: "embeddings" } });
  });
  it("has three providers in recommendation order, ids unique across kinds", () => {
    expect(providersOf("embeddings").map(p => p.id)).toEqual(["ollama", "openai", "voyage"]);
    expect([...EMBEDDINGS_PROVIDERS]).toEqual(providersOf("embeddings").map(p => p.id));
    expect(new Set(PROVIDER_IDS).size).toBe(PROVIDER_IDS.length);
  });
  it("ollama: local, about 1 GB of disk, its proof, the pull and the restart, its model", () => {
    expect(provider("ollama")).toMatchObject({
      local: true, word: "ollama", signins: [], resources: { disk: "1Gi" }, models: ["qwen3-embedding:0.6b"],
      proof: { type: "embeddings", provider: "ollama" },
      repairs: [{ kind: "model.pull", args: { model: "qwen3-embedding:0.6b" } }, { kind: "service.restart", args: { id: "ollama" } }],
    });
    expect(provider("ollama")!.service).toBeUndefined();
  });
  it.each([["openai", "api.openai.com"], ["voyage", "api.voyageai.com"]])("%s: cloud, paid, a key signed in with the secret flow, signin.again", (id, host) => {
    const p = provider(id)!;
    expect(p).toMatchObject({ local: false, word: id, service: { hosts: [host], account: "paid" }, proof: { type: "embeddings", provider: id } });
    expect(p.signins).toEqual([expect.objectContaining({ id: `need-${id}`, use: "signin.cli", args: { tool: id, flow: "secret" }, proof: { type: "signin", tool: id } })]);
    expect(p.repairs).toEqual([{ id: `need-${id}-again`, kind: "signin.again", args: { signin: `need-${id}` } }]);
    expect(needService("embeddings", p)).toMatchObject({ id: "need-embeddings", hosts: [host], account: "paid", data: ["files"] });
    // The tool: the key on the program's standard input, a status by exit code only, no link flow.
    const t = signinTool(id)!;
    expect(Object.keys(t.ways)).toEqual(["secret"]);
    expect(t.status.read).toBe("exit-0");
    expect(t.ways.secret!.argv).toEqual(["set", id]);
    expect(t.status.argv).toEqual(["status", id]);
    expect(signinArgsProblems({ tool: id, flow: "secret" })).toEqual([]);
    expect(signinArgsProblems({ tool: id, flow: "device-code" })).toHaveLength(1);
    expect(checkProblems("x", { type: "embeddings", provider: id })).toEqual([]);
  });
});

describe("a need's default: rule 4b", () => {
  const emb = (o: object = {}) => chart({ embeddings: { default: "ollama", ...o } });
  it("the default is bound with no question when nothing before applies", () => {
    const b = bind(emb(), {}, roomy).embeddings;
    expect(b).toMatchObject({ status: "bound", provider: "ollama", rule: "4b", candidates: ["ollama", "openai", "voyage"] });
    expect(answeredBinding(b)).toBe(true);
    expect(bindingLines({ en: "Alta OS", fr: "Alta OS" }, { embeddings: b })).toEqual({
      en: ["- Alta OS will index its memory on this machine · change"], fr: ["- Alta OS indexera sa mémoire sur cette machine · changer"],
    });
    // With no machine described, the default is a candidate too.
    expect(bind(emb()).embeddings).toMatchObject({ provider: "ollama", rule: "4b" });
  });
  it("the owner's default of the kind wins under rule 4, and is not asked either", () => {
    // The owner's default counts as connected (their own install set it up).
    expect(bind(emb(), { owner: { embeddings: "openai" } }, roomy).embeddings).toMatchObject({ status: "bound", provider: "openai", rule: 4 });
    // reuse ask: no rule 4, the default still binds.
    expect(bind(emb({ reuse: "ask" }), { owner: { embeddings: "openai" } }, roomy).embeddings).toMatchObject({ provider: "ollama", rule: "4b" });
    // The player's own pick comes first.
    expect(bind(emb(), { picked: { embeddings: "voyage" } }, roomy).embeddings).toMatchObject({ provider: "voyage", rule: 0 });
  });
  it("a machine that cannot carry the default is asked (rule 5 or 6)", () => {
    const b = bind(emb(), {}, full).embeddings;
    expect(b).toMatchObject({ status: "choose", provider: "openai", rule: 6, candidates: ["openai", "voyage"] });
    expect(answeredBinding(b)).toBe(false);
    expect(bind(emb(), { connected: ["voyage"] }, full).embeddings).toMatchObject({ status: "choose", provider: "voyage", rule: 5 });
    // 100% local and the default fits: one candidate, rule 3.
    expect(bind(emb(), { localOnly: true }, roomy).embeddings).toMatchObject({ status: "bound", provider: "ollama", rule: 3 });
  });
  it("without a default, a need of the kind is asked as before", () => {
    expect(bind(chart({ embeddings: {} }), {}, roomy).embeddings).toMatchObject({ status: "choose", provider: "ollama", rule: 6 });
  });
});

describe("lint: chart.need-default-provider", () => {
  const withNeeds = (needs: unknown) => { const c = brief(); c.needs = needs; return c; };
  const rules = (needs: unknown) => errors(withNeeds(needs)).map(p => p.rule);
  it("a default that is a candidate passes", () => {
    expect(rules({ mind: {}, channel: {}, embeddings: { default: "ollama" } })).toEqual([]);
    expect(rules({ mind: { default: "codex" }, channel: {} })).toEqual([]);
  });
  it("a default of another kind, outside accept, unknown, or with model is an error", () => {
    expect(rules({ mind: {}, channel: {}, embeddings: { default: "claude" } })).toEqual(["chart.need-default-provider"]);
    expect(rules({ mind: {}, channel: {}, embeddings: { accept: ["openai", "voyage"], default: "ollama" } })).toEqual(["chart.need-default-provider"]);
    expect(rules({ mind: {}, channel: {}, embeddings: { default: "nobody" } })).toEqual(["chart.need-default-provider"]);
    expect(rules({ mind: { model: "anthropic/claude-sonnet-4-6", default: "claude" }, channel: {} })).toEqual(["chart.need-default-provider"]);
    expect(errors(withNeeds({ mind: {}, channel: {}, embeddings: { default: "claude" } }))[0]).toMatchObject({ field: "needs.embeddings.default" });
  });
  it("has its rule, fix and errors-page anchor, and the schema knows the field", () => {
    expect(ruleInfo("chart.need-default-provider")).toMatchObject({ standard: "chart", fix: expect.stringContaining("default") });
    const o = (CHART_DEFS.need as any).anyOf.find((x: any) => x.type === "object");
    expect(o.properties.default.enum).toEqual(expect.arrayContaining(["ollama", "openai", "voyage"]));
    expect(o.properties.kind.enum).toContain("embeddings");
  });
});

describe("what a binding of embeddings adds", () => {
  const c = () => ({ id: "x", needs: { embeddings: { default: "ollama" } }, parts: [] }) as any;
  it("ollama: no sign-in, no service; its proof, repairs and model are carried", () => {
    const out = expandChart(c(), bind(c(), {}, roomy)) as any;
    expect(out.signins).toBeUndefined();
    expect(out.models).toEqual(["qwen3-embedding:0.6b"]);
    expect(out.proofs.alive).toEqual([expect.objectContaining({ id: "need-ollama", check: { type: "embeddings", provider: "ollama" }, repair: ["need-ollama-pull", "need-ollama-restart"] })]);
  });
  it("a cloud provider not connected yet: its key's sign-in step", () => {
    const out = expandChart(c(), bind(c(), { picked: { embeddings: "voyage" } }, roomy)) as any;
    expect(out.signins["need-voyage"]).toMatchObject({ use: "signin.cli", args: { tool: "voyage", flow: "secret" } });
    expect(out.models).toBeUndefined();
  });
});

describe("the owner's default embeddings: the engine's answers key embeddings", () => {
  it("is read and written in the engine's words, like the mind and the channel", () => {
    for (const id of ["ollama", "openai", "voyage"]) {
      expect(ownerAnswer("embeddings", id)).toEqual({ embeddings: id });
      expect(ownerFromAnswers(ownerAnswer("embeddings", id))).toEqual({ embeddings: id });
    }
    expect(ownerFromAnswers({ embeddings: "cloud" })).toEqual({});
    expect(ownerAnswer("embeddings", "claude")).toBeUndefined();
    // The owner's default binds an alta-os install with no question (rule 4), before the chart's default (4b).
    const os = JSON.parse(readFileSync(join(import.meta.dirname, "..", "engine/chart.json"), "utf8"));
    expect(bind(os, { owner: ownerFromAnswers({ embeddings: "voyage" }) }).embeddings).toMatchObject({ status: "bound", provider: "voyage", rule: 4 });
    expect(bind(os, {}).embeddings).toMatchObject({ status: "bound", provider: "ollama", rule: "4b" });
  });
});
