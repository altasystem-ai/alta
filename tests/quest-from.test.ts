// A quest that renders a chart (RFC 0003 §4, alta.game/0.3 `from`): its steps are its own steps, then the chart's
// generated install steps for what it names, in the chart's order, with the words it gives them; and the rules
// quest.from, quest.from-step, quest.from-cover, quest.from-order. Pure: the charts of this repository, no disk else.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startServer, type Running } from "./helpers/server";
import type { Chart } from "../core/charts/chart";
import { installPlan } from "../core/charts/plan";
import { isGeneratedStepId } from "../core/charts/plan-ids";
import { chartToQuests, renderFrom } from "../core/quests/from-chart";
import { expandFrom, fromProblems } from "../core/quests/from";
import { checkFragment, checkGame, evaluate, mergeFragments, upgradeGame, type Game, type QuestDef, type QuestFragment } from "../core/quests/standard";
import { REF_HOSTS, type Host } from "../core/platform/platform";
import { validate } from "../packages/sdk/src/kinds";
// The game's kinds, rules and schemas (World's entry registers them).
import "../packages/sdk/src/world/index";
import { SCHEMAS, validateSchema } from "../packages/sdk/src/schemas";

const ROOT = join(import.meta.dirname, "..");
const json = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const os = (): Chart => json("engine/chart.json");
/** The game of this repository with its own `from` quests (core.wake, core.settle) set aside: the fixture plays alta-os here. */
const game0 = (): Game => {
  const g = upgradeGame(json("content/branches.json"));
  for (const b of g.branches) for (const q of b.quests) if (q.from) { delete q.from; q.steps = q.steps.filter(s => !isGeneratedStepId(s.id)); }
  return g;
};
const charts = (id: string) => (id === "alta-os" ? os() : undefined);
const MAC: Host = { ...REF_HOSTS.local, machine: { cores: 12, memory: 64 * 2 ** 30, disk: 500 * 2 ** 30 } as never };

/** The fixture: two quests that install alta-os together; the chart's values (when it has some) go to the second, `name` to the first. */
function fixture(): QuestFragment {
  const f = json("tests/fixtures/quests-from/alta-os.json") as QuestFragment;
  const values = Object.keys(os().values ?? {});
  if (values.includes("name")) f.quests[0].from!.values = ["name"];
  const rest = values.filter(v => v !== "name");
  if (rest.length) f.quests[1].from!.values = rest;
  return f;
}
const ids = (q: QuestDef) => q.steps.map(s => s.id);
const quest = (from: QuestDef["from"], steps: unknown[] = [], extra: Partial<QuestDef> = {}): QuestDef =>
  ({ id: "q", uid: "core.q", act: 1, giver: "daemon", title: { en: "Q", fr: "Q" }, reward: { xp: 10 }, steps, from, ...extra }) as QuestDef;
const gameWith = (...quests: QuestDef[]): Game => mergeFragments(game0(), [{ schema: "alta.quests/0.3", branch: "core", quests }]);
const all = (c: Chart) => ({ chart: c.id, parts: (c.parts ?? []).map(p => p.id), needs: Object.keys(c.needs ?? {}),
  ...(Object.keys(c.values ?? {}).length ? { values: Object.keys(c.values ?? {}) } : {}), ...(Object.keys(c.signins ?? {}).length ? { signins: Object.keys(c.signins ?? {}) } : {}), ready: true as const });

describe("from: the expansion", () => {
  it("the whole chart: the generated install's steps, in its order, after the quest's own steps", () => {
    const q = renderFrom(quest(all(os()), [{ id: "film", kind: "check", check: { type: "seen", key: "trailer" }, title: { en: "Film" } }]), os(), { host: MAC, consent: true });
    expect(ids(q)).toEqual(["film", ...chartToQuests(os(), { host: MAC }).quests[0].steps.map(s => s.id)]);
    // Without the consent: the same steps, minus the consent and the charts required first.
    const r = renderFrom(quest(all(os())), os(), { host: MAC });
    expect(ids(r)).toEqual(ids(q).filter(id => id !== "film" && id !== "consent" && !id.startsWith("requires-")));
  });

  it("each generated step comes with one selector: consent, part, need, value, sign-in or ready", () => {
    const { steps } = installPlan(os(), { host: MAC }).install;
    const m = Object.fromEntries(steps.map(s => [s.id, s.selector]));
    expect(m).toMatchObject({ consent: "consent", "part-base": "part:base", "need-mind": "need:mind", "part-bind-need-mind": "need:mind", "signin-need-claude": "need:mind", "part-mind": "part:mind", "need-channel": "need:channel" });
    expect(m).toMatchObject({ "value-name": "value:name", "part-main": "value:name" });
    expect(steps.find(s => s.id === "part-main")).toMatchObject({ selector: "value:name", run: { do: "agent.render-main" } });
    expect(steps.filter(s => s.id.startsWith("ready-")).every(s => s.selector === "ready")).toBe(true);
    expect(steps.every(s => isGeneratedStepId(s.id))).toBe(true);
  });

  it("values: [\"name\"] renders the main agent's name: value-name, then part-main (after part-mind when the quest names it)", () => {
    expect(ids(renderFrom(quest({ chart: "alta-os", values: ["name"] }), os(), { host: MAC }))).toEqual(["value-name", "part-main"]);
    const wake = renderFrom(quest({ chart: "alta-os", parts: ["base", "machine", "mind"], needs: ["mind"], values: ["name"] }), os(), { host: MAC, consent: true });
    expect(ids(wake).slice(-3)).toEqual(["part-mind", "value-name", "part-main"]);
    expect(wake.steps.find(s => s.id === "part-main")).toMatchObject({ selector: "value:name", run: { do: "agent.render-main" }, check: { type: "identity" } });
    // Without the value, no part-main: it comes with the value its name references.
    expect(ids(renderFrom(quest({ chart: "alta-os", parts: ["mind"] }), os(), { host: MAC }))).not.toContain("part-main");
    // A from quest may give part-main its words when it names the value.
    const named = fromProblems(gameWith(quest({ chart: "alta-os", values: ["name"] }, [{ id: "part-main", title: { en: "Name it", fr: "Nomme-le" } }])), charts);
    expect(named.filter(x => x.includes("part-main"))).toEqual([]);
    const unnamed = fromProblems(gameWith(quest({ chart: "alta-os", parts: ["mind"] }, [{ id: "part-main", title: { en: "Name it", fr: "Nomme-le" } }])), charts);
    expect(unnamed.some(x => x.includes("part-main"))).toBe(true);
  });

  it("subsets: two quests play the whole install between them, in the chart's order, the first one with the consent", () => {
    const f = fixture();
    const g = expandFrom(gameWith(...f.quests), id => (id === "alta-os" ? { chart: os(), options: { host: MAC } } : undefined));
    const wake = g.branches[0].quests.find(q => q.uid === "core.from-wake")!;
    const settle = g.branches[0].quests.find(q => q.uid === "core.from-settle")!;
    const install = chartToQuests(os(), { host: MAC }).quests[0].steps.map(s => s.id);
    expect(ids(wake)[0]).toBe("film");
    expect(ids(wake)).toEqual(expect.arrayContaining(["consent", "part-base", "part-machine", "need-mind", "part-mind"]));
    expect(ids(settle)).not.toContain("consent");
    expect(ids(settle).slice(-1)[0]).toMatch(/^ready-/);
    // Together: every generated step once, each quest in the chart's order.
    expect([...ids(wake).slice(1), ...ids(settle)].sort()).toEqual([...install].sort());
    for (const q of [wake, settle]) { const own = ids(q).filter(id => install.includes(id)); expect(own).toEqual(install.filter(id => own.includes(id))); }
  });

  it("words: a title, a choice's label; the consent keeps its hint; a step not on this machine changes nothing", () => {
    const f = fixture();
    const g = expandFrom(gameWith(...f.quests), () => ({ chart: os(), options: { host: MAC } }));
    const wake = g.branches[0].quests.find(q => q.uid === "core.from-wake")!;
    const need = wake.steps.find(s => s.id === "need-mind")!;
    expect(need.title).toEqual({ en: "Choose its mind", fr: "Choisis son esprit" });
    expect(need.kind).toBe("choice");
    expect(need.choices!.find(c => c.id === "claude")!.label).toEqual({ en: "A Claude subscription", fr: "Un abonnement Claude" });
    expect(need.check).toEqual({ type: "chart", id: "alta-os", need: "mind" });
    const consent = wake.steps.find(s => s.id === "consent")!;
    expect(consent.title).toEqual({ en: "What your install asks for", fr: "Ce que ton installation demande" });
    expect((consent.hint as { en: string }).en).toContain("asks for");
    expect(ids(wake)).not.toContain("signin-need-codex");
    const settle = g.branches[0].quests.find(q => q.uid === "core.from-settle")!;
    const memory = settle.steps.find(s => s.id === "part-memory")!;
    expect(memory.hint).toEqual({ en: "Its memory, on your machine.", fr: "Sa mémoire, sur ta machine." });
    expect(memory.run).toBeTruthy();
  });

  it("a chart that cannot be installed here, or that the server does not have: own steps only, the quest unavailable, never done", () => {
    const f = fixture();
    const win: Host = { ...REF_HOSTS.local, os: "windows" as never };
    const g = expandFrom(gameWith(...f.quests), () => ({ chart: os(), options: { host: win } }));
    const wake = g.branches[0].quests.find(q => q.uid === "core.from-wake")!;
    expect(ids(wake)).toEqual(["film"]);
    expect(wake.fromBlocked?.reason).toBe("OsNotListed");
    const ev = evaluate({ game: g, checks: {}, provenQuests: {}, save: {}, os: "macos", host: MAC });
    expect(ev.views.find((v: { quest: QuestDef }) => v.quest.uid === "core.from-wake")!.status).toBe("unavailable");
    const none = expandFrom(gameWith(...f.quests), () => undefined);
    expect(none.branches[0].quests.find(q => q.uid === "core.from-settle")!.fromBlocked?.reason).toBe("Unknown");
  });

  it("a game without from is returned as is", () => {
    const g = game0();
    expect(expandFrom(g, () => undefined)).toBe(g);
  });
});

describe("from: the rules", () => {
  it("the example passes checkGame, checkFragment, the chart rules, the schema and alta lint", () => {
    const f = fixture();
    expect(checkFragment(f, game0())).toEqual([]);
    expect(fromProblems(gameWith(...f.quests), charts)).toEqual([]);
    expect(validateSchema(SCHEMAS["alta.quests"], f)).toEqual([]);
    const r = validate(f, { game: game0(), charts: [os()] }, "quests");
    expect(r.problems).toEqual([]);
    expect(r.warnings).toEqual([]);
    expect(validate(f, { game: game0() }, "quests").warnings.map(w => w.rule)).toEqual(["env.charts"]);
  });

  const rules = (q: QuestDef, others: QuestDef[] = []) => {
    const r = validate({ schema: "alta.quests/0.3", branch: "core", quests: [q, ...others] }, { game: game0(), charts: [os()] }, "quests");
    return r.problems.map(p => `${p.rule} ${p.field}`);
  };
  const whole = (extra: Partial<QuestDef["from"]> = {}) => ({ ...all(os()), ...extra }) as QuestDef["from"];

  it("quest.from: shape, unknown chart, unknown id, an id twice, nothing named, 0.3 only", () => {
    expect(rules(quest({ chart: "alta-os" } as never))).toContain("quest.from quests[0].from");
    expect(rules(quest({ ...whole(), colour: "red" } as never))).toContain("quest.from quests[0].from");
    expect(rules(quest({ ...whole(), ready: false } as never))).toContain("quest.from quests[0].from.ready");
    expect(rules(quest(whole({ parts: ["base", "base", "machine", "mind", "memory", "agents", "map", "modules"] })))).toContain("quest.from quests[0].from.parts");
    expect(rules(quest({ chart: "no-such-chart", parts: ["x"] }))).toContain("quest.from quests[0].from.chart");
    expect(rules(quest(whole({ parts: [...(os().parts ?? []).map(p => p.id), "kitchen"] })))).toContain("quest.from quests[0].from.parts");
    expect(rules(quest(whole({ needs: ["mind", "channel", "browser"] })))).toContain("quest.from quests[0].from.needs");
    const v2 = checkGame({ ...gameWith(quest(whole())), schema: "alta.game/0.2" });
    expect(v2).toContain("core.q: from needs alta.game/0.3");
  });

  it("quest.from-step: an own step that acts, a replacement that is not words, a hint on the consent, a step it does not render, a choice it does not have", () => {
    expect(rules(quest(whole(), [{ id: "go", kind: "action", title: { en: "Go" }, run: { do: "app.open", args: { app: "Finder" } } }]))).toContain("quest.from-step quests[0].steps[0]");
    expect(rules(quest(whole(), [{ id: "part-base", kind: "check", check: { type: "bin", name: "git" } }]))).toContain("quest.from-step quests[0].steps[0]");
    expect(rules(quest(whole(), [{ id: "consent", hint: { en: "Nothing to see" } }]))).toContain("quest.from-step quests[0].steps[0]");
    expect(rules(quest(whole(), [{ id: "need-mind", choices: [{ id: "claude", recommended: true }] }]))).toContain("quest.from-step quests[0].steps[0]");
    expect(rules(quest(whole(), [{ id: "need-mind", choices: [{ id: "telegram", label: { en: "Telegram" } }] }]))).toContain("quest.from-step quests[0].steps[0]");
    const half = quest({ chart: "alta-os", parts: ["base"] }, [{ id: "part-memory", title: { en: "Memory" } }]);
    expect(rules(half)).toContain("quest.from-step quests[0].steps[0]");
    // Allowed: words for a sign-in of a provider of the need, on any machine.
    expect(rules(quest(whole(), [{ id: "signin-need-codex", title: { en: "ChatGPT" } }, { id: "need-mind", choices: [{ id: "codex", hint: { en: "Your ChatGPT" } }] }]))).toEqual([]);
  });

  it("quest.from-cover: a part named by no quest, a part or ready named twice", () => {
    const missing = quest({ chart: "alta-os", parts: ["base"], needs: ["mind", "channel"], ready: true });
    expect(rules(missing)).toContain("quest.from-cover quests[0].from");
    const a = quest(whole());
    const b = quest({ chart: "alta-os", parts: ["base"], ready: true }, [], { id: "b", uid: "core.b", requires: ["core.q"] });
    const r = rules(a, [b]);
    expect(r).toContain("quest.from-cover quests[1].from");
  });

  it("quest.from-order: two quests that require no other, a quest whose steps wait for one it does not require", () => {
    const f = fixture();
    const settle = { ...f.quests[1], requires: [] };
    expect(rules(f.quests[0], [settle])).toContain("quest.from-order quests[1].requires");
    // The first quest names a part that comes after the second's: it waits for it.
    const wake = { ...f.quests[0], from: { ...f.quests[0].from!, parts: ["base", "machine", "mind", "modules"] } };
    const settle2 = { ...f.quests[1], from: { ...f.quests[1].from!, parts: ["memory", "agents", "map"] } };
    expect(rules(wake, [settle2])).toContain("quest.from-order quests[0].requires");
  });

  it("the rule ids have a fix and an errors-page anchor", async () => {
    const { RULES } = await import("../packages/sdk/src/rules");
    for (const id of ["quest.from", "quest.from-step", "quest.from-cover", "quest.from-order", "env.charts"]) expect(RULES.find(r => r.id === id)?.fix, id).toBeTruthy();
  });
});

describe("from: the server plays the chart's steps (sandbox, demo)", () => {
  let s: Running;
  beforeAll(async () => {
    const dir = mkdtempSync(join(tmpdir(), "world-from-"));
    const file = join(dir, "branches.json");
    writeFileSync(file, JSON.stringify(mergeFragments(game0(), [fixture()])));
    s = await startServer([], { WORLD_BRANCHES: file });
  }, 20_000);
  afterAll(() => s?.stop());

  it("GET /api/game: the from quests carry the generated steps, the first one the consent", async () => {
    const r = await fetch(`${s.base}/api/game`, { headers: { "X-World-Token": "test-token", Origin: s.base } });
    expect(r.status).toBe(200);
    const g = (await r.json()).game as Game;
    const q = (uid: string) => g.branches.flatMap(b => b.quests).find(x => x.uid === uid)!;
    expect(ids(q("core.from-wake")).slice(0, 2)).toEqual(["film", "consent"]);
    expect(ids(q("core.from-wake"))).toEqual(expect.arrayContaining(["part-base", "part-machine", "need-mind", "part-mind"]));
    expect(q("core.from-wake").steps.find(x => x.id === "part-machine")!.run).toBeTruthy();
    expect(ids(q("core.from-settle"))).toEqual(expect.arrayContaining(["part-memory", "need-channel", "part-modules", "ready-1"]));
    expect(ids(q("core.from-settle"))).not.toContain("consent");
  });
});
