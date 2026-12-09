// The neutral `extensions` field of alta.chart/0.1 (core/charts/extensions.ts, docs/standards/alta-chart-0.1.md §3a),
// the kind `content`, and Alta World's extension (core/world/extension.ts, docs/standards/alta-world-extension-0.1.md).
// The protocol checks the envelope only; an app registers what is inside; an unknown extension never blocks an install
// and never widens what a chart does.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { chartProblems, checkChart, chartWarnings, widenings, type Chart } from "../core/charts/chart";
import { EXTENSION_MAX_BYTES, MAX_EXTENSIONS, registerExtension, registeredExtensions, unknownExtensions, unregisterExtension, type ExtensionValidator } from "../core/charts/extensions";
import { riskOf } from "../core/charts/risk";
import { localityRange } from "../core/charts/external";
import { chartToQuests } from "../core/quests/from-chart";
import { WORLD_EXTENSION_ID } from "../core/world/extension";

const ROOT = join(__dirname, "..");
const read = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8")) as Chart;

/** A bare agent chart that asks for nothing. */
const agent = (more: Record<string, unknown> = {}) => ({
  schema: "alta.chart/0.1", id: "probe", version: "0.1.0", kind: "agent", capabilities: [], parts: [], proofs: { ready: [] },
  agents: [{ id: "a", name: { en: "A", fr: "A" }, files: [], model: { id: "ollama/x" }, permissions: { tools: { allow: [], deny: [] } } }],
  ...more,
}) as unknown as Chart;
/** A bare content chart. */
const content = (more: Record<string, unknown> = {}) => ({
  schema: "alta.chart/0.1", id: "probe", version: "0.1.0", kind: "content", capabilities: [], parts: [], proofs: { ready: [] },
  title: { en: "Probe", fr: "Sonde" }, summary: { en: "Notes for one app.", fr: "Des notes pour une app." },
  author: "Alta", license: "MIT", price: "free", origin: "alta", support: { platforms: [{ os: "linux" }] },
  extensions: { "acme.notes": { note: "hello" } },
  ...more,
}) as unknown as Chart;
const rulesOf = (c: unknown, env = {}) => chartProblems(c, env).map(p => p.rule);
const errorRules = (c: unknown, env = {}) => chartProblems(c, env).filter(p => p.level !== "warning").map(p => p.rule);

describe("extensions: the envelope the protocol checks", () => {
  it("an unknown extension is left out with a warning, and never fails the chart", () => {
    const c = content({ extensions: { "acme.notes": { note: "hello" } } });
    expect(checkChart(c)).toEqual([]);
    expect(chartWarnings(c)).toEqual(['extensions["acme.notes"]: no app here reads acme.notes: it is left out, and the chart installs without it (chart.extension-unknown)']);
    expect(unknownExtensions(c)).toEqual(["acme.notes"]);
  });
  it("an id is dotted lower-case words, and its value an object", () => {
    for (const id of ["world", "Alta.World", "alta..world", "alta.world.", "1alta.world", "alta/world", "a.b.c.d.e"])
      expect(errorRules(content({ extensions: { [id]: {} } })), id).toContain("chart.extension");
    for (const v of [1, "x", [], null]) expect(errorRules(content({ extensions: { "acme.notes": v } }))).toContain("chart.extension");
    expect(errorRules(content({ extensions: [] }))).toContain("chart.extension");
    expect(errorRules(content({ extensions: {} }))).toContain("chart.extension");
  });
  it("a size cap, and a cap on how many", () => {
    expect(errorRules(content({ extensions: { "acme.notes": { note: "x".repeat(EXTENSION_MAX_BYTES) } } }))).toContain("chart.extension");
    const many = Object.fromEntries(Array.from({ length: MAX_EXTENSIONS + 1 }, (_, i) => [`acme.n${i}`, {}]));
    expect(errorRules(content({ extensions: many }))).toContain("chart.extension");
  });
  it("its files sit in the folder named after an extension the chart carries", () => {
    const file = { bytes: 5, text: "hello" };
    const c = content({ extensions: { "acme.notes": { note: "hello" } } });
    expect(errorRules(c, { files: { "chart.json": file, "extensions/acme.notes/a.txt": file } })).toEqual([]);
    expect(errorRules(c, { files: { "chart.json": file, "extensions/acme.other/a.txt": file } })).toContain("chart.extension");
    expect(errorRules(c, { files: { "chart.json": file, "extensions/a.txt": file } })).toContain("chart.extension");
  });
});

describe("the registry: an app registers what is inside its extension", () => {
  const COMPANY: ExtensionValidator = {
    id: "alta.company",
    problems: (v, ctx) => (typeof v.team === "string" ? [] : [{ rule: "company.team", field: `${ctx.field}.team`, msg: "a team name" }]),
  };
  afterEach(() => unregisterExtension("alta.company"));

  it("Alta World is registered by its own module, not by the protocol", () => {
    expect(registeredExtensions().map(v => v.id)).toContain(WORLD_EXTENSION_ID);
  });
  it("a dummy alta.company extension is read once registered, then left out again", () => {
    const c = content({ extensions: { "alta.company": { team: 3 } } });
    expect(rulesOf(c)).toEqual(["chart.extension-unknown"]);
    registerExtension(COMPANY);
    expect(checkChart(c)).toEqual(['extensions["alta.company"].team: a team name (company.team)']);
    expect(checkChart(content({ extensions: { "alta.company": { team: "ops" } } }))).toEqual([]);
    unregisterExtension("alta.company");
    expect(checkChart(c)).toEqual([]);
  });
  it("a caller may give its own list of validators, and its own environment per app", () => {
    const seen: unknown[] = [];
    const spy: ExtensionValidator = { id: "alta.company", problems: (_v, ctx) => { seen.push(ctx.app); return []; } };
    const c = content({ extensions: { "alta.company": { team: "ops" }, "alta.world": {} } });
    const r = chartProblems(c, { extensions: [spy], apps: { "alta.company": { tenant: "t1" } } });
    expect(seen).toEqual([{ tenant: "t1" }]);
    expect(r.map(p => p.rule)).toEqual(["chart.extension-unknown"]);
  });
  it("an app id is checked when it registers", () => {
    expect(() => registerExtension({ id: "Company", problems: () => [] })).toThrow();
  });
});

describe("extensions never widen a chart", () => {
  const big = { spawn: { entity: { id: "module:probe", kind: "module", name: "probe" } }, quests: { schema: "alta.quests/0.3", branch: "core", quests: [] } };
  it("risk and locality are computed without them", () => {
    const bare = agent();
    const extended = agent({ extensions: { "alta.world": big, "acme.notes": { capabilities: ["setup"], exec: "rm -rf /" } } });
    expect(riskOf(extended)).toEqual(riskOf(bare));
    expect(localityRange(extended)).toEqual(localityRange(bare));
    expect(widenings(bare, extended)).toEqual([]);
  });
  it("a content chart is low risk and local, whatever its extension says", () => {
    const c = content({ extensions: { "acme.notes": { capabilities: ["setup"], hosts: ["example.com"] } } });
    expect(riskOf(c).level).toBe("low");
    expect(localityRange(c)).toEqual({ best: "local", worst: "local" });
  });
});

describe("the kind content", () => {
  it("data only, with at least one extension", () => {
    expect(errorRules(content())).toEqual([]);
    expect(errorRules(content({ extensions: undefined }))).toContain("chart.kind");
    expect(errorRules(content({ capabilities: ["setup"] }))).toContain("chart.data-only");
    expect(errorRules(content({ parts: [{ id: "x", do: "channel.reconnect", proof: [] }] }))).toContain("chart.data-only");
    expect(errorRules(content({ agents: agent().agents }))).toContain("chart.data-only");
    expect(errorRules(content({ package: { type: "npm", name: "x" } }))).toContain("chart.data-only");
    expect(errorRules(content({ locality: "local" }))).toContain("chart.locality");
  });
  it("the game-only fields and kinds of earlier drafts are refused", () => {
    for (const kind of ["quest-pack", "universe", "cosmetic"]) expect(errorRules(content({ kind }))).toContain("chart.kind");
    for (const k of ["spawn", "branch", "universe", "scene"]) expect(rulesOf(content({ [k]: {} }))).toContain("chart.unknown-key");
    expect(errorRules(content({ categories: ["game"] }))).toContain("chart.categories");
  });
});

describe('Alta World: extensions["alta.world"]', () => {
  const world = (w: Record<string, unknown>, more: Record<string, unknown> = {}) => content({ id: "night", extensions: { "alta.world": w }, ...more });
  it("spawn never hides a core entity", () => {
    expect(errorRules(world({ spawn: { entity: { id: "module:night", kind: "module", name: "night" } } }))).toEqual([]);
    expect(checkChart(world({ spawn: { entity: { id: "core", kind: "core", name: "x" } } }))).toEqual([
      'extensions["alta.world"].spawn.entity.id: an id that does not hide a core entity (world.spawn)',
      'extensions["alta.world"].spawn.entity.kind: a neutral kind other than core and agent (world.spawn)',
    ]);
  });
  it("a quest uid carries the chart's id, and is not already in the game", () => {
    const q = (uid: string) => ({ quests: { schema: "alta.quests/0.3", branch: "core", quests: [{ id: "q", uid, act: 2, giver: "operator", title: { en: "Q", fr: "Q" }, reward: { xp: 1 }, steps: [] }] } });
    expect(errorRules(world(q("core.other.q")))).toContain("world.quest-uid");
    expect(errorRules(world(q("core.night.q")), { apps: { [WORLD_EXTENSION_ID]: { questUids: new Set(["core.night.q"]) } } })).toContain("world.quest-uid");
  });
  it("unknown keys and requires are checked", () => {
    expect(errorRules(world({ branch: {} }))).toEqual(["world.extension"]);
    expect(errorRules(world({ requires: { skills: [] } }))).toEqual(["world.requires"]);
    expect(errorRules(world({ requires: { skills: ["core.shell"] } }))).toEqual([]);
  });
  it("words name generated steps, and give words only", () => {
    expect(errorRules(world({ words: { consent: { title: { en: "Ready?", fr: "Prêt ?" } } } }))).toEqual([]);
    expect(errorRules(world({ words: { "my-step": { title: { en: "x" } } } }))).toEqual(["world.words"]);
    expect(errorRules(world({ words: { "part-nope": { title: { en: "x" } } } }))).toEqual(["world.words"]);
    expect(errorRules(world({ words: { consent: { hint: { en: "x" } } } }))).toEqual(["world.words"]);
    expect(errorRules(world({ words: { consent: { title: { en: "x" }, check: { type: "bin", name: "sh" } } } }))).toEqual(["world.words"]);
  });
  it("the game renders a chart's install plan with the chart's words; the plan itself is unchanged", () => {
    const c = read("examples/chart-content/evening-words/chart.json");
    expect(checkChart(c)).toEqual([]);
    const install = chartToQuests(c).quests.find(q => q.uid === "core.evening-words.install")!;
    const consent = install.steps.find(s => s.id === "consent")!;
    expect(consent.title).toEqual({ en: "Ready for the evening?", fr: "Prêt pour la soirée ?" });
    const bare = chartToQuests({ ...c, extensions: { "acme.notes": {} } } as Chart).quests.find(q => q.uid === "core.evening-words.install")!;
    expect(bare.steps.map(s => s.id)).toEqual(install.steps.map(s => s.id));
    expect(bare.steps.find(s => s.id === "consent")!.title).not.toEqual(consent.title);
  });
});
