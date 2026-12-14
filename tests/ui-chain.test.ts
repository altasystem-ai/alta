// The step chain of the UI library (packages/ui-core/src/flows/chain.ts): the transition table, the words of each
// step, and the real "Wake your Daemon" quest read through it (its `when` steps coming in with the answer).
import { describe, expect, it } from "vitest";
import { valueStep } from "../core/charts/plan";
import { CHAIN_STATES, chainMachine, chainSteps, changeable, kindOf, releaseAnswerOf, releaseOf, stepState, type ChainS, type ChainStep, type QuestStepLike } from "../packages/ui-core/src/index";
import { trace } from "../packages/ui-core/src/machine";
import { served } from "../packages/ui/harness/wake";

const steps = (n: number, extra: Partial<ChainStep>[] = []): ChainStep[] =>
  Array.from({ length: n }, (_, i) => ({ id: `s${i + 1}`, title: `Step ${i + 1}`, kind: "part" as const, ...(extra[i] ?? {}) }));
const words = (s: ChainS) => s.steps.map(x => stepState(s, x));

// The wake quest as a Mac server serves it: its own film, then the steps the chart alta-os generates (RFC 0003).
const WAKE = { steps: served("core.wake").steps as unknown as QuestStepLike[] };

describe("step chain: the transition table", () => {
  it("load: the first step neither done nor skipped is current; none: idle; all done: complete", () => {
    expect(chainMachine.initial({}).state).toBe("idle");
    const s = chainMachine.reduce(chainMachine.initial({}), { type: "load", steps: steps(3, [{ done: true }]) }).s;
    expect([s.state, s.current, words(s)]).toEqual(["active", "s2", ["done", "current", "next"]]);
    const all = chainMachine.reduce(s, { type: "load", steps: steps(2, [{ done: true }, { done: true }]) }).s;
    expect(all.state).toBe("complete");
    expect(CHAIN_STATES).toEqual(["idle", "active", "complete"]);
  });
  it("done moves the current step on, marks the fresh one, says n of total; the last completes", () => {
    const r = trace(chainMachine, chainMachine.initial({ steps: steps(3) }), [
      { type: "done", id: "s1", value: "Ada" }, { type: "done", id: "s1" }, { type: "done", id: "s2" }, { type: "done", id: "s3" },
    ]);
    expect(r[0].s.current).toBe("s2");
    expect(r[0].s.fresh).toBe("s1");
    expect(r[0].s.steps[0].value).toBe("Ada");
    expect(r[0].s.said).toEqual({ n: 1, total: 3, id: "s1" });
    expect(r[1].s).toBe(r[0].s); // done twice: nothing
    expect(r[3].s.state).toBe("complete");
    expect(r[3].s.said).toEqual({ complete: true });
  });
  it("says the done step's place among the steps, not how many are done (a step skipped, a step proven out of order)", () => {
    const s = chainMachine.initial({ steps: steps(4, [{ optional: true }]) });
    const skipped = chainMachine.reduce(s, { type: "skip", id: "s1" }).s;
    expect(chainMachine.reduce(skipped, { type: "done", id: "s2" }).s.said).toEqual({ n: 2, total: 4, id: "s2" });
    // s3 proves itself before s2 (the machine already had it): step 3 of 4, though one step is done.
    expect(chainMachine.reduce(s, { type: "done", id: "s3" }).s.said).toEqual({ n: 3, total: 4, id: "s3" });
    // Redrawn with a step added before it: its place follows.
    const d = chainMachine.reduce(s, { type: "done", id: "s3" }).s;
    const more = chainMachine.reduce(d, { type: "load", steps: [...steps(1).map(x => ({ ...x, id: "s0" })), ...d.steps], keep: true }).s;
    expect(more.said).toEqual({ n: 4, total: 5, id: "s3" });
  });
  it("a locked step is never current; an optional one can be skipped", () => {
    const s = chainMachine.initial({ steps: steps(3, [{ optional: true }, { locked: "Sign in first" }]) });
    expect(words(s)).toEqual(["current", "locked", "next"]);
    const k = chainMachine.reduce(s, { type: "skip", id: "s1" }).s;
    expect([k.current, words(k)]).toEqual(["s3", ["skipped", "locked", "current"]]);
    expect(chainMachine.reduce(k, { type: "skip", id: "s3" }).s).toBe(k); // not optional
  });
  it("open unfolds a done step to read, fold folds it; reopen makes a done step current again", () => {
    const s = chainMachine.initial({ steps: steps(3, [{ done: true }, { done: true }]) });
    expect(chainMachine.reduce(s, { type: "open", id: "s3" }).s).toBe(s); // not done
    const o = chainMachine.reduce(s, { type: "open", id: "s1" }).s;
    expect([o.open, o.current]).toEqual(["s1", "s3"]);
    expect(chainMachine.reduce(o, { type: "fold" }).s.open).toBeUndefined();
    const back = chainMachine.reduce(o, { type: "reopen", id: "s2" }).s;
    expect([back.current, back.open, words(back)]).toEqual(["s2", undefined, ["done", "current", "next"]]);
  });
  it("load with keep: the same quest redrawn keeps what was just said", () => {
    const d = chainMachine.reduce(chainMachine.initial({ steps: steps(2) }), { type: "done", id: "s1" }).s;
    const k = chainMachine.reduce(d, { type: "load", steps: [...d.steps, ...steps(3).slice(2)], keep: true }).s;
    expect([k.fresh, k.said]).toEqual(["s1", { n: 1, total: 3, id: "s1" }]);
    expect(chainMachine.reduce(d, { type: "load", steps: d.steps }).s.fresh).toBeUndefined();
  });
});

describe("step chain: Wake your Daemon", () => {
  it("each step's kind: a film to see, the chart's consent, setups, a need to choose, a sign-in, a name to type", () => {
    const kinds = Object.fromEntries(WAKE.steps.map(s => [s.id, kindOf(s)]));
    expect(kinds).toMatchObject({
      film: "proof", consent: "consent", "part-base": "part", "part-machine": "part", "need-mind": "value", "signin-need-claude": "signin",
      "part-bind-need-mind": "part", "part-mind": "part", "value-name": "value", "part-main": "part",
    });
  });
  it("a chart's step: its answer goes to the release (consent, need, value), proven by its check; done, a need or a value may change", () => {
    const chain = chainSteps(WAKE.steps, { done: ["film", "consent"] });
    expect(chain.map(s => s.id)).toEqual(["film", "consent", "part-base", "part-machine", "need-mind", "signin-need-claude", "part-bind-need-mind", "part-mind", "value-name", "part-main"]);
    expect(chain.find(s => s.id === "film")?.proof).toBe("word");
    expect(chain.find(s => s.id === "consent")).toMatchObject({ kind: "consent", proof: "machine", release: { chart: "alta-os", consent: true } });
    expect(chain.find(s => s.id === "consent")?.change).toBeUndefined();
    expect(chain.find(s => s.id === "need-mind")).toMatchObject({ kind: "value", proof: "machine", release: { chart: "alta-os", need: "mind" }, change: true });
    expect(chain.find(s => s.id === "value-name")).toMatchObject({ kind: "value", proof: "machine", release: { chart: "alta-os", value: "name" }, change: true });
    expect(chain.find(s => s.id === "part-base")?.release).toBeUndefined();
    // Not a chart's step: an id without its selector is nothing to send.
    expect(releaseOf({ id: "need-mind" })).toBeUndefined();
    expect(changeable({ chart: "x", need: "mind" }, [{ id: "a" }])).toBe(false);
  });
  it("the answer a chart's step has, as the server renders it: the provider first and none recommended, a value's field default", () => {
    const need = WAKE.steps.find(s => s.id === "need-mind")!;
    // Not answered: the proposed provider is recommended.
    expect(releaseAnswerOf(need)).toBeUndefined();
    // Answered (the server lists the provider it goes with first, recommends none).
    const choices = (need.choices as { id: string }[]).map(({ recommended: _, ...c }: { id: string; recommended?: boolean }) => c);
    expect(releaseAnswerOf({ ...need, choices: [choices[1], choices[0], ...choices.slice(2)] })).toBe("codex");
    const name = WAKE.steps.find(s => s.id === "value-name")!;
    expect(releaseAnswerOf(name)).toBeUndefined();
    expect(releaseAnswerOf({ ...name, inputs: [{ ...(name.inputs![0] as object), default: "Nova" }] })).toBe("Nova");
    // A choice value says its answer once done: the first of its choices.
    const agent = valueStep("alta-os", "agent", { kind: "choice", label: { en: "Agent", fr: "Agent" }, choices: [{ id: "x", label: { en: "X", fr: "X" } }, { id: "y", label: { en: "Y", fr: "Y" } }] }, "y") as unknown as QuestStepLike;
    (agent as { selector?: string }).selector = "value:agent";
    expect(releaseAnswerOf(agent)).toBeUndefined();
    expect(releaseAnswerOf(agent, true)).toBe("y");
    const chain = chainSteps([{ ...name, inputs: [{ ...(name.inputs![0] as object), default: "Nova" }] }], { done: ["value-name"] });
    expect(chain[0]).toMatchObject({ value: "Nova", answer: "Nova", done: true });
  });
});
