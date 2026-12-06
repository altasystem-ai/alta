// The machine runtime of the UI library (packages/ui-core/src/machine.ts): reduce is pure, effects are data run by
// the given runner, events sent from an effect are queued, and stop ends everything.
import { describe, expect, it } from "vitest";
import { run, trace, type Machine } from "../packages/ui-core/src/machine";

type S = { state: "idle" | "busy" | "done"; n: number };
type E = { type: "go" } | { type: "tick" } | { type: "end" } | { type: "noise" };
type X = { type: "tick-later" } | { type: "log"; n: number };
const M: Machine<S, E, X, number> = {
  states: ["idle", "busy", "done"],
  initial: n => ({ state: "idle", n }),
  reduce(s, e) {
    if (s.state === "idle" && e.type === "go") return { s: { state: "busy", n: s.n }, fx: [{ type: "tick-later" }] };
    if (s.state === "busy" && e.type === "tick") return { s: { ...s, n: s.n + 1 }, fx: [{ type: "log", n: s.n + 1 }] };
    if (s.state === "busy" && e.type === "end") return { s: { ...s, state: "done" } };
    return { s };
  },
};

describe("ui-core machine runtime", () => {
  it("reduce is pure and total: an event that does not apply returns the same state and no effect", () => {
    const s = M.initial(0);
    const r = M.reduce(s, { type: "noise" });
    expect(r.s).toBe(s);
    expect(r.fx).toBeUndefined();
    expect(s).toEqual({ state: "idle", n: 0 });
  });
  it("trace lists states and effects with no runner", () => {
    const t = trace(M, M.initial(1), [{ type: "go" }, { type: "tick" }, { type: "end" }]);
    expect(t.map(x => x.s.state)).toEqual(["busy", "busy", "done"]);
    expect(t[1].fx).toEqual([{ type: "log", n: 2 }]);
  });
  it("effects go to the runner, which may send events back (queued, never inside reduce)", () => {
    const seen: string[] = [];
    const store = run(M, 0, (fx, ctx) => {
      seen.push(fx.type);
      if (fx.type === "tick-later") { ctx.send({ type: "tick" }); ctx.send({ type: "tick" }); }
    });
    const states: number[] = [];
    store.subscribe(s => states.push(s.n));
    store.send({ type: "go" });
    expect(store.get()).toEqual({ state: "busy", n: 2 });
    expect(seen).toEqual(["tick-later", "log", "log"]);
    expect(states).toEqual([0, 1, 2]);
  });
  it("a subscriber is not called when nothing changed", () => {
    const store = run(M, 0);
    let calls = 0;
    store.subscribe(() => calls++);
    store.send({ type: "noise" });
    expect(calls).toBe(0);
  });
  it("stop runs the cleanups once, and no event is taken after it", () => {
    let cleaned = 0, sendLater: ((e: E) => void) | undefined;
    const store = run(M, 0, (fx, ctx) => {
      if (fx.type === "tick-later") { ctx.onStop(() => cleaned++); sendLater = ctx.send; }
    });
    store.send({ type: "go" });
    store.stop(); store.stop();
    expect(cleaned).toBe(1);
    expect(store.stopped).toBe(true);
    sendLater!({ type: "tick" });
    store.send({ type: "end" });
    expect(store.get()).toEqual({ state: "busy", n: 0 });
  });
});
