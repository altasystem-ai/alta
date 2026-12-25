// RFC 0028, the format: a mind need's `tier` (rule chart.need-tier), the providers' tiers and `tierModel`, the mind
// `gemini` (its sign-in generated from its row: tool gemini, flow secret, proven by signin), `primary` on the bind part
// of a system chart only (in its arguments and its proof, check `model { mind, primary }`), and the tier named after
// the provider on the consent step, in English and French.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems, type Chart } from "../core/charts/chart";
import { bind, bindingLines, bindingWords, DEFAULT_TIER, MIND_TIERS, mindOfModel, provider, PROVIDERS, TIER_WORDS, tierModel } from "../core/charts/needs";
import { bindPart, expandChart } from "../core/charts/bindings";
import { chartToQuests } from "../core/quests/from-chart";
import { checkFragment } from "../core/quests/standard";
import { checkProblems, MINDS } from "../core/steps/checks";
import { signinTool } from "../core/runs/signin";
import { paramProblems } from "../core/runs/inputs";
import { ruleInfo } from "../packages/sdk/src/rules";
import { CHART_DEFS } from "../packages/sdk/src/chart-schema";
import { readJson } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const read = (p: string): any => readJson(join(ROOT, p));
const game0 = read("content/branches.json");
const brief = (): any => read("examples/chart-agent/morning-brief/chart.json");
const withNeeds = (needs: unknown) => { const c = brief(); c.needs = needs; return c; };
const rules = (needs: unknown) => chartProblems(withNeeds(needs)).filter(p => p.level !== "warning").map(p => p.rule);

/** A chart of one agent that thinks with the mind need `mind`; kind `agent` unless said. */
const thinker = (needs: Record<string, unknown> = { mind: {} }, kind = "agent") => ({
  schema: "alta.chart/engine", id: "thinker", version: "0.1.0", kind, title: { en: "Thinker", fr: "Penseur" }, needs,
  agents: [{ id: "t", name: { en: "T", fr: "T" }, model: "need:mind" }],
  parts: [{ id: "agent", do: "agent.create", args: { agent: "t" }, requires: ["need:mind"], proof: [{ type: "agent", id: "t" }] }],
  proofs: { ready: [{ type: "agent", id: "t" }] },
}) as unknown as Chart;

describe("lint: chart.need-tier", () => {
  it("a tier of the list on a mind passes, alone or with accept and prefer", () => {
    for (const tier of MIND_TIERS) expect(rules({ mind: { tier }, channel: {} })).toEqual([]);
    expect(rules({ mind: { tier: "mid", prefer: ["gemini", "claude"] }, channel: {} })).toEqual([]);
    expect(rules({ mind: { tier: "light", accept: ["codex", "gemini"] }, channel: {} })).toEqual([]);
  });
  it("a tier on another kind, outside the list, or with model is an error, on the field tier", () => {
    expect(rules({ mind: {}, channel: { tier: "strong" } })).toEqual(["chart.need-tier"]);
    expect(rules({ mind: { tier: "huge" }, channel: {} })).toEqual(["chart.need-tier"]);
    expect(rules({ mind: { tier: 2 }, channel: {} })).toEqual(["chart.need-tier"]);
    expect(rules({ mind: { tier: "strong", model: "anthropic/claude-sonnet-5-5" }, channel: {} })).toEqual(["chart.need-tier"]);
    expect(chartProblems(withNeeds({ mind: { tier: "huge" }, channel: {} })).find(p => p.rule === "chart.need-tier")).toMatchObject({ field: "needs.mind.tier" });
  });
  it("chart.need-pin takes a google/… model: its provider is gemini", () => {
    expect(mindOfModel("google/gemini-4-argon")?.id).toBe("gemini");
    expect(rules({ mind: { model: "google/gemini-4-argon" }, channel: {} })).toEqual([]);
  });
  it("has its rule, fix and errors-page anchor, and the schema knows the field", () => {
    expect(ruleInfo("chart.need-tier")).toMatchObject({ standard: "chart", fix: expect.stringContaining("strength") });
    const o = (CHART_DEFS.need as any).anyOf.find((x: any) => x.type === "object");
    expect(o.properties.tier.enum).toEqual([...MIND_TIERS]);
    const errorsPage = readFileSync(join(ROOT, "docs-site/reference/errors.md"), "utf8");
    expect(errorsPage).toContain("{#chart-need-tier}");
    expect(readFileSync(join(ROOT, "docs-site/fr/reference/errors.md"), "utf8")).toContain("{#chart-need-tier}");
  });
});

describe("the tiers of a provider and tierModel", () => {
  it("every mind that is not local has the four tiers, each a model of its own prefix; local has none", () => {
    for (const p of PROVIDERS.filter(x => x.kind === "mind")) {
      if (p.local) { expect(p.tiers).toBeUndefined(); continue; }
      expect(Object.keys(p.tiers!)).toEqual([...MIND_TIERS]);
      for (const m of Object.values(p.tiers!)) expect(mindOfModel(m)?.id, m).toBe(p.id);
    }
  });
  it("the need's pinned model, else the model of its tier, strong by default; nothing for local or another kind", () => {
    expect(DEFAULT_TIER).toBe("strong");
    expect(tierModel("claude")).toBe("anthropic/claude-opus-5-6");
    expect(tierModel("claude", { tier: "light" })).toBe("anthropic/claude-haiku-5-5");
    expect(tierModel("codex", { tier: "mid" })).toBe("openai/gpt-6-astra");
    expect(tierModel("gemini", { tier: "strongest" })).toBe("google/gemini-4-argon");
    expect(tierModel("gemini", { tier: "nonsense" })).toBe(provider("gemini")!.tiers!.strong);
    expect(tierModel("claude", { model: "anthropic/claude-sonnet-4-6", tier: "light" })).toBe("anthropic/claude-sonnet-4-6");
    expect(tierModel("local", { tier: "mid" })).toBeUndefined();
    expect(tierModel("telegram")).toBeUndefined();
    expect(tierModel("nobody")).toBeUndefined();
  });
});

describe("the mind gemini", () => {
  it("is a mind after codex, with the Gemini API as its service and a key as its sign-in", () => {
    const ids = PROVIDERS.filter(p => p.kind === "mind").map(p => p.id);
    expect(ids).toEqual(["claude", "codex", "gemini", "antigravity", "local"]);
    expect(MINDS).toEqual(["claude", "codex", "gemini", "antigravity", "local"]);
    const g = provider("gemini")!;
    expect(g.service).toMatchObject({ name: "Gemini API", account: "paid" });
    expect(g.signins).toEqual([expect.objectContaining({ id: "need-gemini", use: "signin.cli", args: { tool: "gemini", flow: "secret" }, proof: { type: "signin", tool: "gemini" } })]);
    expect(signinTool("gemini")).toMatchObject({ program: "alta-mind-key", ways: { secret: { argv: ["set", "gemini"] } } });
    expect(checkProblems("p", { type: "model", mind: "gemini" })).toEqual([]);
    expect(paramProblems("runtime.bind", { kind: "mind", provider: "gemini" })).toEqual([]);
  });
  it("bound: the sign-in step is generated with tool gemini and flow secret, proven by signin; then the bind", () => {
    const b = bind(thinker(), { picked: { mind: "gemini" } });
    expect(b.mind).toMatchObject({ provider: "gemini", status: "connect" });
    const x = expandChart(thinker(), b, { runtime: "openclaw" });
    expect(x.signins!["need-gemini"]).toMatchObject({ use: "signin.cli", args: { tool: "gemini", flow: "secret" }, proof: { type: "signin", tool: "gemini" } });
    const f = chartToQuests(thinker(), { bindings: b, runtime: "openclaw" });
    expect(checkFragment(f, game0, { generated: true })).toEqual([]);
    const steps = f.quests[0].steps as any[];
    const signin = steps.find(s => s.id === "signin-need-gemini");
    expect(signin.run).toMatchObject({ do: "signin.cli", args: { tool: "gemini", flow: "secret" } });
    expect(signin.check).toEqual({ type: "signin", tool: "gemini" });
    const bindStep = steps.find(s => s.id === "part-bind-need-mind");
    expect(bindStep.run).toEqual({ do: "runtime.bind", args: { kind: "mind", provider: "gemini" } });
    expect(bindStep.check).toEqual({ type: "model", mind: "gemini" });
    expect(steps.findIndex(s => s.id === "signin-need-gemini")).toBeLessThan(steps.findIndex(s => s.id === "part-bind-need-mind"));
  });
  it("is not a candidate of the system chart alta-os, whose mind is the runtime's default", () => {
    const os = read("engine/chart.json");
    expect(os.needs.mind.accept).toEqual(["claude", "codex", "local"]);
    expect(bind(os).mind.candidates).not.toContain("gemini");
    expect(chartProblems(os).filter(p => p.level !== "warning")).toEqual([]);
  });
});

describe("primary: only the bind of a system chart", () => {
  it("a system chart's bind part passes primary in its arguments and its proof", () => {
    const sys = thinker({ mind: {} }, "system");
    const b = bind(sys, { picked: { mind: "claude" } });
    const bp = expandChart(sys, b, { runtime: "openclaw" }).parts!.find(p => p.id === "bind-need-mind")!;
    expect(bp.args).toEqual({ kind: "mind", provider: "need:mind", primary: true });
    expect(bp.proof).toEqual([{ type: "model", mind: "claude", primary: true }]);
  });
  it("another chart's has none (false by default)", () => {
    for (const kind of ["agent", "team"]) {
      const c = thinker({ mind: {} }, kind);
      const bp = expandChart(c, bind(c, { picked: { mind: "codex" } }), { runtime: "openclaw" }).parts!.find(p => p.id === "bind-need-mind")!;
      expect(bp.args).toEqual({ kind: "mind", provider: "need:mind" });
      expect(bp.proof).toEqual([{ type: "model", mind: "codex" }]);
    }
    const b = bind(thinker(), { picked: { mind: "claude" } }).mind;
    expect(bindPart(b)!.args).not.toHaveProperty("primary");
    expect(bindPart(b, undefined, undefined, [], true)!.args).toMatchObject({ primary: true });
  });
  it("the check model takes primary true or false, nothing else; runtime.bind takes it as a boolean", () => {
    expect(checkProblems("p", { type: "model", mind: "claude", primary: true })).toEqual([]);
    expect(checkProblems("p", { type: "model", mind: "claude", primary: false })).toEqual([]);
    expect(checkProblems("p", { type: "model", mind: "claude", primary: "yes" })).toEqual(["p: model check takes primary: true or false"]);
    expect(paramProblems("runtime.bind", { kind: "mind", provider: "claude", primary: true })).toEqual([]);
    expect(paramProblems("runtime.bind", { kind: "mind", provider: "claude", primary: "yes" }).length).toBeGreaterThan(0);
  });
});

describe("the consent step names the tier after the provider", () => {
  it("strong by default, the need's tier when written, in English and French", () => {
    expect(TIER_WORDS.strong).toEqual({ en: "a strong model", fr: "un modèle fort" });
    const one = (need: object, mind = "claude") => bindingWords(bind(thinker({ mind: need }), { picked: { mind } }).mind);
    expect(one({})).toEqual({ en: "Thinking with the Claude subscription, a strong model", fr: "Réflexion avec l'abonnement Claude, un modèle fort" });
    expect(one({ tier: "light" }, "codex")).toEqual({ en: "Thinking with the ChatGPT subscription, a light model", fr: "Réflexion avec l'abonnement ChatGPT, un modèle léger" });
    expect(one({ tier: "mid" }, "gemini")).toEqual({ en: "Thinking with the Gemini API, a mid model", fr: "Réflexion avec l'API Gemini, un modèle moyen" });
    expect(one({ tier: "strongest" })).toEqual({ en: "Thinking with the Claude subscription, the strongest model", fr: "Réflexion avec l'abonnement Claude, le modèle le plus fort" });
  });
  it("no tier for a model on this machine, nor for a pinned model", () => {
    const local = bind(thinker({ mind: { tier: "mid" } }), { picked: { mind: "local" } }).mind;
    expect(bindingWords(local)).toEqual({ en: "Thinking with a model on this machine", fr: "Réflexion avec un modèle sur cette machine" });
    const pinned = bind(thinker({ mind: { model: "anthropic/claude-sonnet-4-6" } })).mind;
    expect(bindingWords(pinned)).toEqual({ en: "Thinking with the Claude subscription", fr: "Réflexion avec l'abonnement Claude" });
  });
  it("one line per mind need of a team, each with its tier", () => {
    const b = bind(thinker({ mind: { tier: "strong" }, "mind-developer": { tier: "mid" } }), { picked: { mind: "claude", "mind-developer": "codex" } });
    expect(bindingLines(b, false)).toEqual({
      en: ["- Thinking with the Claude subscription, a strong model", "- Thinking with the ChatGPT subscription, a mid model"],
      fr: ["- Réflexion avec l'abonnement Claude, un modèle fort", "- Réflexion avec l'abonnement ChatGPT, un modèle moyen"],
    });
  });
});
