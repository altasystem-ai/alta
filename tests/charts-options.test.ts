// A system chart suggests optional charts (`suggests`), offered once it works by the generated step `options`: one
// box per suggested chart the catalogue has and this machine has not installed, greyed with its reason when it cannot
// be installed here, no step when there is none; `many`, `from.options`, the selector `options`, `chart { id, options }`
// and the todo rule. The fixture: alta-os suggesting the module `extra-notes` of the test catalogue
// (tests/fixtures/charts/extra-notes). Pure, but for the check `chart`, read in a temporary home.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems, type Chart } from "../core/charts/chart";
import { chartToQuests, installSteps, optionsStep, renderFrom } from "../core/charts/quests";
import { fromProblems, renderable } from "../core/quests/from";
import { checkGame, checkProblems, isGeneratedStepId, mergeFragments, upgradeGame, type Game, type QuestDef } from "../core/quests/standard";
import { beatShown, checkOnboarding, selectorOf } from "../core/onboarding/onboarding";
import { releaseTodos } from "../core/system/todo";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { explain } from "../packages/sdk/src/explain";
import { ruleInfo } from "../packages/sdk/src/rules";
import { SCHEMAS, validateSchema } from "../packages/sdk/src/schemas";
import { chainSteps, manyRows, releaseOf, toggleMany } from "../packages/ui-core/src/index";

const ROOT = join(import.meta.dirname, "..");
const json = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const L = (en: string, fr = en) => ({ en, fr });
const MAC: Host = { ...REF_HOSTS.local, machine: { cores: 12, memory: 64 * 2 ** 30, disk: 500 * 2 ** 30 } as never };
const HAVE_RUNTIME = { "runtime-openclaw": "0.1.0" };

const extra = (): Chart => json("tests/fixtures/charts/extra-notes/chart.json");
/** The same module, for Linux only: the catalogue has it, a Mac cannot install it. */
const linuxOnly = (): Chart => ({ ...extra(), id: "linux-notes", title: L("Linux notes", "Notes Linux"), support: { platforms: [{ os: "linux" }] } } as Chart);
const WHY = L("Summaries of the notes, on this machine.", "Des résumés des notes, sur cette machine.");
/** alta-os suggesting the fixture module, a Linux-only one and one the catalogue does not have. */
const os = (): Chart => ({ ...json("engine/chart.json"), suggests: [{ chart: "extra-notes", why: WHY }, { chart: "linux-notes", why: WHY }, { chart: "not-here", why: WHY }] });
const CATALOG = (): Record<string, Chart> => ({ "extra-notes": extra(), "linux-notes": linuxOnly() });
const steps = (c: Chart, o: Parameters<typeof chartToQuests>[1] = {}) => chartToQuests(c, { host: MAC, installed: HAVE_RUNTIME, ...o }).quests[0].steps as any[];
const rules = (c: unknown, env = {}) => chartProblems(c, env).map(p => `${p.level ?? "error"} ${p.field} ${p.rule}`);

describe("the step options", () => {
  it("comes after the ready proofs: one box per suggested chart the catalogue has, in the order of suggests", () => {
    const all = steps(os(), { catalog: CATALOG() });
    const ids = all.map(s => s.id);
    expect(ids.at(-1)).toBe("options");
    expect(ids.slice(-4, -1)).toEqual(["ready-1", "ready-2", "ready-3"]);
    const st = all.at(-1);
    expect(st).toMatchObject({ kind: "choice", many: true, selector: "options", check: { type: "chart", id: "alta-os", options: true } });
    expect(st.choices.map((c: any) => c.id)).toEqual(["extra-notes", "linux-notes"]);
    expect(st.choices[0]).toEqual({ id: "extra-notes", label: extra().title, hint: WHY });
  });

  it("a chart this machine cannot install is greyed with its reason, never pickable", () => {
    const st = steps(os(), { catalog: CATALOG() }).at(-1);
    expect(st.choices[1]).toMatchObject({ id: "linux-notes", off: { host: "local", why: L("This system is not listed by its author.", "Ce système n'est pas prévu par son auteur.") } });
    expect(manyRows(st.choices, MAC, []).map(r => r.state)).toEqual(["available", "off"]);
    // Only greyed charts: nothing can be picked, no step.
    expect(optionsStep(os(), { catalog: { "linux-notes": linuxOnly() }, host: MAC })).toBeUndefined();
  });

  it("no step when the catalogue has none of them, or all are installed", () => {
    expect(steps(os()).some(s => s.id === "options")).toBe(false);
    expect(steps(os(), { catalog: {} }).some(s => s.id === "options")).toBe(false);
    expect(steps(os(), { catalog: { "extra-notes": extra() }, installed: { ...HAVE_RUNTIME, "extra-notes": "0.1.0" } }).some(s => s.id === "options")).toBe(false);
    // The real alta-os suggests nothing yet: no step.
    expect(steps(json("engine/chart.json"), { catalog: CATALOG() }).some(s => s.id === "options")).toBe(false);
    // A chart of another kind never has it.
    expect(optionsStep({ ...extra(), suggests: [{ chart: "linux-notes", why: WHY }] } as Chart, { catalog: CATALOG() })).toBeUndefined();
  });

  it("once answered, the charts chosen stay listed (installed since); nothing else comes back", () => {
    const st = optionsStep(os(), { catalog: { "extra-notes": extra() }, installed: { "extra-notes": "0.1.0" }, options: ["extra-notes"], host: MAC })!;
    expect(st.choices!.map(c => c.id)).toEqual(["extra-notes"]);
  });

  it("is never part of the rollback quest; the install plan says nothing runs through it", () => {
    const f = chartToQuests(os(), { host: MAC, installed: HAVE_RUNTIME, catalog: CATALOG(), rollback: { from: "0.9.0" } });
    expect(f.quests.find(q => q.uid.endsWith(".rollback"))!.steps.some(s => s.id === "options")).toBe(false);
    expect(steps(os(), { catalog: CATALOG() }).at(-1).run).toBeUndefined();
  });

  it("the generated fragment merges into the game: many is the game's", () => {
    const f = chartToQuests(os(), { host: MAC, installed: HAVE_RUNTIME, catalog: CATALOG() });
    const g = upgradeGame(json("content/branches.json"));
    expect(checkGame(mergeFragments(g, [f]), { generated: new Set(f.quests.map(q => q.uid)) }).filter(x => /options|many/.test(x))).toEqual([]);
  });
});

describe("alta lint: suggests (chart.suggests, chart.texts-address)", () => {
  it("alta-os with suggests passes; the catalogue warning only when the charts are known", () => {
    const c = os();
    expect(rules(c).filter(r => /suggests/.test(r))).toEqual([]);
    const others = [extra(), linuxOnly()];
    expect(rules(c, { others }).filter(r => /suggests/.test(r))).toEqual(["warning suggests[2].chart chart.suggests"]);
  });

  it("refuses suggests off a system chart, an empty or too long list, a bad entry", () => {
    expect(rules({ ...extra(), suggests: [{ chart: "linux-notes", why: WHY }] })).toContain("error suggests chart.suggests");
    expect(rules({ ...os(), suggests: [] })).toContain("error suggests chart.suggests");
    expect(rules({ ...os(), suggests: Array.from({ length: 9 }, (_, i) => ({ chart: `c-${"abcdefghi"[i]}x`, why: WHY })) })).toContain("error suggests chart.suggests");
    const bad = rules({ ...os(), requires: { charts: [{ id: "runtime-openclaw", version: ">=0.1.0" }] }, suggests: [
      { chart: "alta-os", why: WHY }, { chart: "runtime-openclaw", why: WHY }, { chart: "Bad id", why: WHY },
      { chart: "extra-notes", why: WHY }, { chart: "extra-notes", why: WHY }, { chart: "linux-notes", why: { en: "only English" } }, { chart: "x-y", why: WHY, more: 1 }] });
    expect(bad.filter(r => /suggests/.test(r))).toEqual([
      "error suggests[0].chart chart.suggests", "error suggests[1].chart chart.suggests", "error suggests[2].chart chart.suggests",
      "error suggests[4].chart chart.suggests", "error suggests[5].why chart.suggests", "error suggests[6].more chart.suggests",
    ]);
  });

  it("a why addresses nobody", () => {
    const c = { ...os(), suggests: [{ chart: "extra-notes", why: L("Summaries for you.", "Des résumés pour toi.") }] };
    expect(rules(c).filter(r => /texts-address/.test(r))).toEqual(["error suggests[0].why.fr chart.texts-address", "warning suggests[0].why.en chart.texts-address"]);
  });

  it("the schema: suggests on a system chart only, 1 to 8 entries", () => {
    const schema = SCHEMAS["alta.chart"];
    expect(validateSchema(schema, os())).toEqual([]);
    expect(validateSchema(schema, { ...extra(), suggests: [{ chart: "x-y", why: WHY }] }).length).toBeGreaterThan(0);
    expect(validateSchema(schema, { ...os(), suggests: [] }).length).toBeGreaterThan(0);
  });

  it("each rule has its page", () => {
    for (const id of ["chart.suggests", "step.many", "check.chart", "quest.from", "quest.from-cover", "beat.only", "system.todo-step", "chart.texts-address"]) expect(ruleInfo(id), id).toBeTruthy();
  });
});

describe("many, from.options, the selector options, chart { id, options }", () => {
  const quest = (from: QuestDef["from"], s: unknown[] = []): QuestDef =>
    ({ id: "q", uid: "core.q", act: 1, giver: "daemon", title: L("Q"), reward: { xp: 10 }, steps: s, from }) as QuestDef;
  const game0 = (): Game => {
    const g = upgradeGame(json("content/branches.json"));
    for (const b of g.branches) for (const q of b.quests) if (q.from) { delete q.from; q.steps = q.steps.filter(s => !isGeneratedStepId(s.id)); }
    return g;
  };
  const gameWith = (...quests: QuestDef[]): Game => mergeFragments(game0(), [{ schema: "alta.quests/0.3", branch: "core", quests }]);
  const ALL = { chart: "alta-os", parts: os().parts.map(p => p.id), needs: Object.keys(os().needs ?? {}), values: Object.keys(os().values ?? {}), ready: true as const };

  it("step.many: a file never writes many", () => {
    const g = gameWith({ id: "q", uid: "core.q", act: 1, giver: "daemon", title: L("Q"), reward: { xp: 10 }, steps: [{ id: "pick", kind: "choice", title: L("Pick"), many: true, choices: [{ id: "a", label: L("A") }] }] } as QuestDef);
    expect(checkGame(g)).toContain("core.q/pick: many is only on a step generated from a chart; remove it (a quest offers charts with from.options)");
    expect(explain("game", ["core.q/pick: many is only on a step generated from a chart"], g)[0]).toMatchObject({ rule: "step.many" });
    expect(validateSchema(SCHEMAS["alta.game"], { ...json("content/branches.json"), branches: [{ id: "core", quests: [{ uid: "core.q", reward: { xp: 1 }, steps: [{ id: "pick", kind: "choice", many: true }] }] }] }).length).toBeGreaterThan(0);
  });

  it("from.options renders the step options with its words; the cover asks for it once the chart suggests", () => {
    const q = renderFrom(quest({ ...ALL, options: true }, [{ id: "options", title: L("Add more now?", "En ajouter maintenant ?"), choices: [{ id: "extra-notes", label: L("Notes") }] }]), os(), { host: MAC, installed: HAVE_RUNTIME, catalog: CATALOG(), consent: true });
    const st = q.steps.at(-1)!;
    expect(st).toMatchObject({ id: "options", title: L("Add more now?", "En ajouter maintenant ?"), many: true });
    expect(st.choices![0]).toMatchObject({ id: "extra-notes", label: L("Notes"), hint: WHY });
    // Without from.options: no step options.
    expect(renderFrom(quest(ALL), os(), { host: MAC, installed: HAVE_RUNTIME, catalog: CATALOG(), consent: true }).steps.some(s => s.id === "options")).toBe(false);
    expect(installSteps(os(), { host: MAC, installed: HAVE_RUNTIME, catalog: CATALOG() }).of.get("options")).toBe("options");
    expect([...renderable(os(), { ...ALL, options: true }, false).get("options")!.choices!]).toEqual(["extra-notes", "linux-notes", "not-here"]);
    const charts = (id: string) => (id === "alta-os" ? os() : undefined);
    expect(fromProblems(gameWith(quest({ ...ALL, options: true })), charts)).toEqual([]);
    expect(fromProblems(gameWith(quest(ALL)), charts)).toEqual(["core.q: from: alta-os: options is named by no quest (one quest offers the charts alta-os suggests)"]);
    // On a chart of another kind, from.options is refused; on a system chart that suggests nothing yet, it renders nothing.
    expect(fromProblems(gameWith(quest({ chart: "extra-notes", parts: ["model"], ready: true, options: true })), id => (id === "extra-notes" ? extra() : undefined)))
      .toContain("core.q: from: options: extra-notes is a module chart; only a system chart suggests charts (options renders the charts of its suggests)");
    const plain = (id: string) => (id === "alta-os" ? json("engine/chart.json") : undefined);
    expect(fromProblems(gameWith(quest({ ...ALL, options: true })), plain)).toEqual([]);
    expect(checkGame(gameWith(quest({ ...ALL, options: "yes" as never })))).toContain("core.q: from: options is true or absent");
  });

  it("chart { id, options: true }: its shape, and on a chart that suggests", () => {
    const at = (k: Record<string, unknown>) => checkProblems("s", { type: "chart", id: "alta-os", ...k } as never);
    expect(at({ options: true })).toEqual([]);
    for (const bad of [{ options: false }, { options: true, value: "slug" }, { options: true, need: "mind" }, { options: true, version: ">=1.0.0" }])
      expect(at(bad), JSON.stringify(bad)).toEqual(["s: chart check takes value or need (an id of the chart) or options: true, one of them, and no version with it"]);
    const check = quest(undefined, [{ id: "c", kind: "check", title: L("C"), check: { type: "chart", id: "alta-os", options: true } }]);
    expect(fromProblems(gameWith(check), id => (id === "alta-os" ? os() : undefined))).toEqual([]);
    expect(fromProblems(gameWith(check), id => (id === "alta-os" ? json("engine/chart.json") : undefined))).toEqual(["core.q/c: chart check: options: alta-os suggests no chart"]);
  });

  it("the selector options shows the step options; a beat names it only when the from does", () => {
    expect(selectorOf("options")).toEqual({ kind: "options" });
    const served = renderFrom(quest({ ...ALL, options: true }), os(), { host: MAC, installed: HAVE_RUNTIME, catalog: CATALOG(), consent: true });
    expect([...beatShown({ only: ["ready", "options"] }, served)!]).toEqual([...served.steps.filter(s => /^ready-/.test(s.id)).map(s => s.id), "options", "consent"]);
    const g = gameWith(quest({ ...ALL, options: true }));
    const uids = new Set(g.branches.flatMap(b => b.quests.map(q => q.uid)));
    const file = (beat: Record<string, unknown>) => ({ schema: "alta.onboarding/0.3", beats: [{ id: "w", kind: "quest", quest: "core.q", ...beat }] });
    expect(checkOnboarding(file({ only: ["value:name", "value:slug", "ready", "options"], steps: { options: { title: L("Add more now?"), choices: { "extra-notes": { label: L("Notes") } } } } }), uids, undefined, { game: g, charts: [os()] })).toEqual([]);
    expect(checkOnboarding(file({ only: ["options"], steps: { options: { choices: { other: { label: L("X") } } } } }), uids, undefined, { game: g, charts: [os()] }))
      .toContain("w.options: choices.other is not a choice of core.q/options");
    const without = gameWith(quest(ALL));
    expect(checkOnboarding(file({ only: ["ready", "options"] }), uids, undefined, { game: without, charts: [os()] })).toContain("w: only names options, which the from of core.q does not name");
    // Where it stands: after the ready proofs.
    expect(checkOnboarding(file({ only: ["options", "ready"] }), uids, undefined, { game: g, charts: [os()] })).toContain("w: only must follow the order of core.q");
  });

  it("the content: core.settle names options after ready, with its title", () => {
    const settle = upgradeGame(json("content/branches.json")).branches.flatMap(b => b.quests).find(q => q.uid === "core.settle")!;
    expect(Object.keys(settle.from!).slice(-2)).toEqual(["ready", "options"]);
    expect(settle.steps.find(s => s.id === "options")).toMatchObject({ title: { en: "Add more now?", fr: "En ajouter maintenant ?" } });
  });
});

describe("the answer, the page and the document", () => {
  it("the chain sends the list to the release; the step has no Change", () => {
    const st = steps(os(), { catalog: CATALOG() }).at(-1);
    expect(releaseOf(st)).toEqual({ chart: "alta-os", options: true });
    const [c] = chainSteps([st]);
    expect(c).toMatchObject({ id: "options", kind: "value", many: true, release: { chart: "alta-os", options: true }, proof: "machine" });
    expect(c.change).toBeUndefined();
    const rows = manyRows(st.choices, MAC, []);
    expect(toggleMany(rows, [], "extra-notes")).toEqual(["extra-notes"]);
    expect(toggleMany(rows, ["extra-notes"], "extra-notes")).toEqual([]);
    expect(toggleMany(rows, [], "linux-notes")).toEqual([]);
  });

  it("never a todo", () => {
    const todos = releaseTodos({ chart: os(), record: { values: {}, bindings: {} }, objects: [] });
    expect(todos.some(t => t.step === "options")).toBe(false);
  });

  it("chart { id, options: true } passes once the release holds an answer, none included", async () => {
    const home = mkdtempSync(join(tmpdir(), "options-"));
    const dir = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(dir, { recursive: true });
    const write = (extraFields: Record<string, unknown>) => writeFileSync(join(dir, "release.json"), JSON.stringify({ chart: "alta-os", version: "1.0.0", revision: 1, values: {}, ...extraFields }));
    const { default: chart } = await import("../server/checks/chart.mjs" as string);
    write({});
    expect(await chart({ type: "chart", id: "alta-os", options: true }, { home })).toMatchObject({ status: "fail" });
    write({ options: [] });
    expect(await chart({ type: "chart", id: "alta-os", options: true }, { home })).toMatchObject({ status: "pass" });
    write({ options: ["extra-notes"] });
    const r = await chart({ type: "chart", id: "alta-os", options: true }, { home });
    expect(r.status).toBe("pass");
    expect(JSON.stringify(r)).not.toContain("extra-notes");
  });
});
