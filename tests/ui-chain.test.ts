// The step chain of the UI library (packages/ui-core/src/flows/chain.ts): the transition table, the words of each
// step, and the real "Wake your Daemon" quest read through it (its `when` steps coming in with the answer).
import { describe, expect, it } from "vitest";
import { CHAIN_STATES, chainMachine, chainSteps, kindOf, stepState, type ChainS, type ChainStep, type QuestStepLike } from "../packages/ui-core/src/index";
import { trace } from "../packages/ui-core/src/machine";
import branches from "../content/branches.json";

const steps = (n: number, extra: Partial<ChainStep>[] = []): ChainStep[] =>
  Array.from({ length: n }, (_, i) => ({ id: `s${i + 1}`, title: `Step ${i + 1}`, kind: "part" as const, ...(extra[i] ?? {}) }));
const words = (s: ChainS) => s.steps.map(x => stepState(s, x));

function findWake(o: unknown): { steps: QuestStepLike[] } | undefined {
  if (Array.isArray(o)) { for (const x of o) { const r = findWake(x); if (r) return r; } return undefined; }
  if (o && typeof o === "object") {
    const r = o as Record<string, unknown>;
    if (r.uid === "core.wake") return r as never;
    for (const v of Object.values(r)) { const x = findWake(v); if (x) return x; }
  }
  return undefined;
}
const WAKE = findWake(branches)!;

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
  it("each step's kind: a film to see, setups, a choice, sign-ins, a name", () => {
    const kinds = Object.fromEntries(WAKE.steps.map(s => [s.id, kindOf(s)]));
    expect(kinds).toMatchObject({ film: "proof", base: "part", machine: "part", mind: "value", "signin-claude": "signin", "signin-codex": "signin", "mind-ready": "part", name: "part" });
  });
  it("before the choice: six steps; with Claude: the two Claude steps come in, with its answer on the folded choice", () => {
    expect(chainSteps(WAKE.steps).map(s => s.id)).toEqual(["film", "base", "machine", "mind", "mind-ready", "name"]);
    const withClaude = chainSteps(WAKE.steps, {
      answers: { "answers.wake.mind": "claude" }, done: ["film", "base", "machine", "mind"],
      label: (step, v) => (step.choices as { id: string; label: { en: string } }[]).find(c => c.id === v)!.label.en,
    });
    expect(withClaude.map(s => s.id)).toEqual(["film", "base", "machine", "mind", "signin-claude", "connect-claude", "mind-ready", "name"]);
    expect(withClaude.find(s => s.id === "mind")).toMatchObject({ done: true, value: "My Claude subscription", proof: "word" });
    expect(withClaude.find(s => s.id === "film")?.proof).toBe("word");
    const local = chainSteps(WAKE.steps, { answers: { "answers.wake.mind": "local" } });
    expect(local.map(s => s.id)).toContain("local-model");
    expect(local.map(s => s.id)).not.toContain("signin-claude");
  });
});
