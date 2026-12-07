// The selectors of a guide (alta.onboarding/0.3, RFC 0003 §6): `part:<id>`, `need:<id>`, `value:<id>`, `signin:<id>`
// and `ready` name what a `from` quest renders of a chart, expanded against its generated steps (core `beatShown`), and
// the rules of `alta lint` on them (`beat.only`, `beat.step-choice`, `beat.step-input`). Pure: the charts and quests
// of this repository, no disk written, no machine read.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { beatDone, beatShown, beatShows, checkOnboarding, generatedOf, selectorOf, selectorSteps, type SelectorChart } from "../core/onboarding/onboarding";
import { chartToQuests } from "../core/charts/quests";
import type { Chart } from "../core/charts/chart";
import { allQuests, upgradeGame, type Game } from "../core/quests/standard";
import { REF_HOSTS } from "../core/platform/platform";
import { journey, type GameAnswer } from "../packages/ui-core/src/index";
import { checkKey } from "../core/quests/standard";

const ROOT = join(__dirname, "..");
const json = (p: string) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const L = (en: string) => ({ en, fr: en });

// alta-os with the values and the main agent of RFC 0003 §8 (the chart of this repository gets them in another change).
const CHART = {
  ...json("engine/chart.json"),
  values: {
    name: { kind: "text", label: { en: "Its name", fr: "Son nom" }, max: 40 },
    slug: { kind: "text", label: { en: "Short name", fr: "Nom court" }, from: "answers.slug" },
    tone: { kind: "choice", label: { en: "Tone", fr: "Ton" }, default: "warm", choices: [{ id: "warm", label: L("Warm") }, { id: "dry", label: L("Dry") }] },
  },
  main: { name: "$name" },
} as unknown as Chart;
// The generated install on a Mac with nothing connected; `part-main` (the main agent's name, RFC 0003 §8) comes right
// after the value it references, as the install order places it.
const RENDERED = (() => {
  const s = chartToQuests(CHART, { host: REF_HOSTS.local, installed: { "runtime-openclaw": "0.1.0" } }).quests[0].steps as any[];
  const at = s.findIndex(x => x.id === "value-name");
  return [...s.slice(0, at + 1), { id: "part-main", kind: "action", title: L("Name your main agent"), run: { do: "agent.render", args: { name: "" } }, check: { type: "identity" } }, ...s.slice(at + 1)];
})();
const GEN = (keep: (id: string) => boolean) => RENDERED.filter(s => keep(s.id));
const WAKE_FROM = { chart: "alta-os", parts: ["base", "machine", "mind"], needs: ["mind"], values: ["name"] };
const SETTLE_FROM = { chart: "alta-os", parts: ["memory", "agents", "map", "modules"], needs: ["channel"], values: ["slug", "tone"], ready: true as const };

/** The real game, core.wake and core.settle as `from` quests are served (own steps, then the generated ones). */
function servedGame(): Game {
  const g = json("content/branches.json");
  for (const b of g.branches) for (const q of b.quests) {
    if (q.uid === "core.wake") {
      q.from = WAKE_FROM;
      q.steps = [q.steps.find((s: any) => s.id === "film"), ...GEN(id => id === "consent" || generatedOf(id, WAKE_FROM, CHART))];
    }
    if (q.uid === "core.settle") { q.from = SETTLE_FROM; q.steps = GEN(id => id !== "consent" && generatedOf(id, SETTLE_FROM, CHART)); }
  }
  return g;
}
const quest = (uid: string) => allQuests(upgradeGame(servedGame())).find(x => x.q.uid === uid)!.q;

describe("selectorOf: a selector, a step id, or neither", () => {
  it("reads the five selectors and refuses the ill-formed ones", () => {
    expect(selectorOf("part:memory")).toEqual({ kind: "part", id: "memory" });
    expect(selectorOf("need:mind")).toEqual({ kind: "need", id: "mind" });
    expect(selectorOf("value:display-name")).toEqual({ kind: "value", id: "display-name" });
    expect(selectorOf("signin:google")).toEqual({ kind: "signin", id: "google" });
    expect(selectorOf("ready")).toEqual({ kind: "ready" });
    expect(selectorOf("part-memory")).toBeUndefined();
    for (const bad of ["step:x", "part:", "part:Memory", "need:mind:x", ":x", "ready:1", "Part:x", "has space"]) expect(selectorOf(bad), bad).toBeNull();
  });
});

describe("beatShown: the steps of a from quest a guide shows", () => {
  const wake = quest("core.wake"), settle = quest("core.settle");
  it("need:mind: the need step, the sign-ins of its provider, the bind; consent comes with any generated step", () => {
    expect([...beatShown({ only: ["part:base", "part:machine", "need:mind", "part:mind", "value:name"] }, wake)!]).toEqual(
      ["part-base", "part-machine", "need-mind", "signin-need-claude", "part-bind-need-mind", "part-mind", "value-name", "part-main", "consent"]);
    expect([...beatShown({ only: ["film"] }, wake)!]).toEqual(["film"]);
    expect([...beatShown({ only: ["film", "need-mind"] }, wake)!]).toEqual(["film", "need-mind", "consent"]);
  });
  it("value:<id> brings part-main when the main agent's name references it: by the chart, or by the install order", () => {
    expect(selectorSteps({ kind: "value", id: "name" }, wake.steps, CHART as SelectorChart)).toEqual(["value-name", "part-main"]);
    expect(selectorSteps({ kind: "value", id: "name" }, wake.steps)).toEqual(["value-name", "part-main"]);
    const both = [{ id: "value-name" }, { id: "value-slug" }, { id: "part-main" }];
    expect(selectorSteps({ kind: "value", id: "name" }, both)).toEqual(["value-name"]);
    expect(selectorSteps({ kind: "value", id: "slug" }, both)).toEqual(["value-slug", "part-main"]);
    expect(selectorSteps({ kind: "value", id: "name" }, both, CHART as SelectorChart)).toEqual(["value-name", "part-main"]);
    expect(selectorSteps({ kind: "value", id: "slug" }, both, CHART as SelectorChart)).toEqual(["value-slug"]);
  });
  it("ready: every ready-<n>; signin:<id>; a part or need with no step here shows nothing", () => {
    expect([...beatShown({ only: ["ready"] }, settle)!]).toEqual(settle.steps.map(s => s.id).filter(id => /^ready-/.test(id)));
    expect(selectorSteps({ kind: "signin", id: "google" }, [{ id: "signin-google" }, { id: "signin-need-claude" }])).toEqual(["signin-google"]);
    expect(selectorSteps({ kind: "need", id: "browser" }, wake.steps)).toEqual([]);
    const sites = [{ id: "need-web", choices: [{ id: "agent-browser" }] }, { id: "signin-need-web-site-1" }, { id: "signin-need-web-site-2" }, { id: "part-x" }];
    expect(selectorSteps({ kind: "need", id: "web" }, sites)).toEqual(["need-web", "signin-need-web-site-1", "signin-need-web-site-2"]);
  });
  it("a selector on a quest without from shows nothing; beatShows and beatDone read the expansion", () => {
    const plain = { steps: [{ id: "part-base" }, { id: "consent" }] };
    expect([...beatShown({ only: ["part:base"] }, plain)!]).toEqual([]);
    expect(beatShows({ only: ["need:mind"] }, "signin-need-claude", wake)).toBe(true);
    expect(beatShows({ only: ["need:mind"] }, "part-base", wake)).toBe(false);
    const steps = wake.steps.map(s => ({ id: s.id, done: ["consent", "need-mind", "signin-need-claude"].includes(s.id) }));
    expect(beatDone({ only: ["need:mind"] }, false, steps, wake)).toBe(false);
    expect(beatDone({ only: ["need:mind"] }, false, steps.map(s => (s.id === "part-bind-need-mind" ? { ...s, done: true } : s)), wake)).toBe(true);
  });
});

describe("alta lint on selectors (beat.only, beat.step-choice, beat.step-input)", () => {
  const game = upgradeGame(servedGame());
  const uids = new Set(allQuests(game).map(x => x.q.uid));
  const file = (beat: Record<string, unknown>, uid = "core.wake") => ({ schema: "alta.onboarding/0.3", beats: [{ id: "w", kind: "quest", quest: uid, ...beat }] });
  /** `alta lint` with the game and the chart; `null`: without the chart. */
  const lint = (beat: Record<string, unknown>, uid?: string, charts: readonly SelectorChart[] | null = [CHART as SelectorChart]) =>
    checkOnboarding(file(beat, uid), uids, undefined, { game, ...(charts ? { charts } : {}) });
  const realGame = upgradeGame(json("content/branches.json"));

  it("the example of the RFC passes", () => {
    const beat = {
      only: ["part:base", "part:machine", "need:mind", "part:mind", "value:name"],
      steps: {
        "need-mind": { choices: { claude: { label: L("A Claude subscription") } } },
        "value-name": { title: L("Name your assistant"), inputs: { name: { label: L("Its name") } } },
        "signin-need-codex": { title: L("Sign in to Codex") },
        consent: { title: L("What it asks for") },
      },
    };
    expect(lint(beat)).toEqual([]);
    expect(lint(beat, undefined, null)).toEqual([]);
  });
  it("an ill-formed selector, with or without a game", () => {
    expect(checkOnboarding(file({ only: ["step:mind", "part:Base"] }), uids)).toEqual([
      "w: only names step:mind: neither a step id nor a selector (part:<id>, need:<id>, value:<id>, signin:<id>, ready)",
      "w: only names part:Base: neither a step id nor a selector (part:<id>, need:<id>, value:<id>, signin:<id>, ready)",
    ]);
  });
  it("a selector on a quest without from, or naming what its from does not name", () => {
    expect(checkOnboarding(file({ only: ["need:mind"] }), uids, undefined, { game: realGame })).toContain(
      "w: only names need:mind, a selector, but core.wake has no from (selectors name what a quest renders of a chart)");
    expect(lint({ only: ["part:memory", "value:name", "ready"] })).toEqual([
      "w: only names part:memory, which the from of core.wake does not name",
      "w: only names ready, which the from of core.wake does not name",
    ]);
    expect(lint({ only: ["need:channel", "ready"] }, "core.settle")).toEqual([]);
  });
  it("a generated step id must be of what the from names; own steps first, then the install order", () => {
    expect(lint({ only: ["film", "part-machine", "signin-need-codex", "value:name"] })).toEqual([]);
    expect(lint({ only: ["part-memory"] })).toContain("w: only names part-memory, not a step of core.wake");
    expect(lint({ only: ["need:mind", "part:base"] })).toContain("w: only must follow the order of core.wake");
    expect(lint({ only: ["part:mind", "film"] })).toContain("w: only must follow the order of core.wake");
    // Without the chart, the generated steps keep no order here.
    expect(lint({ only: ["need:mind", "part:base"] }, undefined, null)).toEqual([]);
  });
  it("a line of steps: shown by a selector on some machine, else not in only", () => {
    expect(lint({ only: ["need:mind", "value:name"], steps: { "signin-need-codex": { title: L("x") }, "part-bind-need-mind": { title: L("x") } } })).toEqual([]);
    expect(lint({ only: ["need:mind"], steps: { "part-base": { title: L("x") } } })).toContain("w.part-base: not in only");
    expect(lint({ only: ["part:base"], steps: { "signin-need-claude": { title: L("x") } } })).toContain("w.signin-need-claude: not in only");
    // A provider of another kind than the need's: only the chart can tell.
    expect(lint({ only: ["need:mind", "value:name"], steps: { "signin-need-telegram": { title: L("x") } } })).toEqual(["w.signin-need-telegram: not a step of core.wake"]);
    expect(lint({ only: ["need:mind"], steps: { "signin-need-telegram": { title: L("x") } } }, undefined, null)).toEqual([]);
  });
  it("a need step's choices are providers of its kind inside accept; a value step's, its choices or its field", () => {
    expect(lint({ only: ["need:mind", "value:name"], steps: { "need-mind": { choices: { local: { label: L("x") }, codex: { hint: L("y") } } } } })).toEqual([]);
    expect(lint({ only: ["need:mind", "value:name"], steps: { "need-mind": { choices: { telegram: { label: L("x") } } } } })).toEqual(["w.need-mind: choices.telegram is not a choice of core.wake/need-mind"]);
    expect(lint({ only: ["need:mind"], steps: { "need-mind": { choices: { nope: { label: L("x") } } } } }, undefined, null)).toEqual(["w.need-mind: choices.nope is not a choice of core.wake/need-mind"]);
    expect(lint({ only: ["value:name"], steps: { "value-name": { inputs: { slug: { label: L("x") } } } } })).toEqual(["w.value-name: inputs.slug is not an input of core.wake/value-name"]);
    expect(lint({ only: ["need:channel", "value:tone", "ready"], steps: { "value-tone": { choices: { warm: { label: L("x") }, cold: { label: L("y") } } } } }, "core.settle"))
      .toEqual(["w.value-tone: choices.cold is not a choice of core.settle/value-tone"]);
  });
  it("a required value with neither from nor default cannot be left out", () => {
    expect(lint({ only: ["part:base", "need:mind"] })).toContain("w: only must show value:name, a required value of alta-os with neither from nor default");
    expect(lint({ only: ["part:base", "need:mind", "value-name"] })).toEqual([]);
    // slug has `from`, tone a default: both may be left out.
    expect(lint({ only: ["ready"] }, "core.settle")).toEqual([]);
  });
});

describe("journey(): a guide that names what a from quest renders", () => {
  const pass = (c: Record<string, unknown>) => ({ [checkKey(c as never)]: { status: "pass" as const, detail: "ok" } });
  const guide = {
    schema: "alta.onboarding/0.3",
    beats: [
      { id: "wake", kind: "quest", quest: "core.wake", only: ["part:machine", "need:mind", "value:name"],
        steps: { "need-mind": { choices: { claude: { label: L("A Claude subscription") } } }, "signin-need-codex": { title: L("Codex") } } },
      { id: "settle", kind: "quest", quest: "core.settle", only: ["part:memory", "ready"] },
    ],
  };
  const answer = (checks = {}): GameAnswer => ({ game: servedGame(), checks, proven: {}, host: REF_HOSTS.local });
  it("shows the expanded steps in the quest's order, consent first, in the guide's words", () => {
    const v = journey(guide, answer(), {});
    const ready = quest("core.settle").steps.map(s => s.id).filter(id => /^ready-/.test(id));
    expect(v.steps.map(s => `${s.beat}/${s.step}`)).toEqual([
      "wake/consent", "wake/part-machine", "wake/need-mind", "wake/signin-need-claude", "wake/part-bind-need-mind", "wake/value-name", "wake/part-main",
      "settle/part-memory", ...ready.map(id => `settle/${id}`),
    ]);
    expect(v.current?.step).toBe("consent");
    const need = v.steps.find(s => s.step === "need-mind")!;
    expect((need.def.choices as any[]).find(c => c.id === "claude").label).toEqual(L("A Claude subscription"));
  });
  it("the beat is over once the steps its selectors show are done: the next quest opens", () => {
    const checks = {
      ...pass({ type: "part", id: "machine" }), ...pass({ type: "chart", id: "alta-os", need: "mind" }), ...pass({ type: "signin", tool: "claude" }),
      ...pass({ type: "model", mind: "claude" }), ...pass({ type: "chart", id: "alta-os", value: "name" }), ...pass({ type: "identity" }),
    };
    // The two choices are answered (the consent, the provider); the other steps are proven by their checks.
    const save = { answers: { "core.wake/consent": "agree", "core.wake/need-mind": "claude" } };
    const v = journey(guide, answer(checks), save);
    expect(v.steps.filter(s => s.beat === "wake").map(s => s.state)).toEqual(Array(7).fill("done"));
    expect(v.current?.step).toBe("part-memory");
  });
});
