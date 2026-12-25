// Answers and plans that arrive out of order (packages/ui-core flows): the screen never goes back to an older answer, a
// plan of older values is never agreed to, and an undo the server forgot ends.
import { expect, it, vi } from "vitest";
import { AltaError, createJourneyStore, createRunStore, type AltaClient } from "../packages/ui-core/src/index";

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const L = (x: string) => ({ en: x, fr: x });

it("a read begun before an answer and landing after it does not take the answer back", async () => {
  const branch = { id: "b", title: L("B"), summary: L("b"), acts: [{ id: 0, title: L("A"), sub: L("a") }], skills: [], quests: [{ id: "q", uid: "b.q", act: 0, giver: "daemon", title: L("Q"), summary: L("q"), requires: [], reward: { xp: 1, skills: [] },
    steps: [{ id: "one", kind: "choice", title: L("One"), saves: "answers.b.one", choices: [{ id: "x", label: L("X") }, { id: "y", label: L("Y") }] }, { id: "two", title: L("Two") }] }] };
  let save: { answers: Record<string, string> } = { answers: {} }, slow = false;
  const client = {
    game: async () => { if (slow) { slow = false; await wait(100); } return { game: { schema: "alta.game/0.3", langs: ["en", "fr"], branches: [branch] }, checks: {} }; },
    save: async () => structuredClone(save), changeSave: async (c: typeof save) => { save = { answers: { ...save.answers, ...c.answers } }; },
  } as unknown as AltaClient;
  const st = createJourneyStore({ client, onboarding: { beats: [{ id: "bt", kind: "quest", quest: "b.q", say: L("s") }] } });
  await wait(10);
  const one = () => { const x = st.get().view!.steps.find(s => s.step === "one")!; return [x.state, x.answer]; };
  slow = true; st.send({ type: "refresh", fresh: true });
  await wait(5); st.send({ type: "answer", key: "answers.b.one", value: "y" });
  await wait(30); expect(one()).toEqual(["done", "y"]);
  await wait(200); expect(one()).toEqual(["done", "y"]);
  st.stop();
});

it("a plan read while a field changed is stale: it cannot be agreed to", async () => {
  const plans: (() => void)[] = [], agreed: string[] = [];
  const client = { plan: (t: { values?: { name?: string } }) => new Promise(r => plans.push(() => r({ planId: String(t.values?.name), executor: "setup.x", card: { title: "x" } }))), agree: async (id: string) => { agreed.push(id); return { id: "r", executor: "setup.x", state: "ok", result: { ok: true } }; } } as unknown as AltaClient;
  const st = createRunStore({ client, target: { quest: "q", step: "s", values: { name: "Alta" } } });
  st.send({ type: "plan" }); st.send({ type: "values", values: { name: "Ada" } });
  plans[0]!(); await wait(5);
  expect(st.get().state).toBe("stale");
  st.send({ type: "agree" }); expect(agreed).toEqual([]);
  st.send({ type: "plan" }); plans[1]!(); await wait(5);
  st.send({ type: "agree" }); await wait(5); expect(agreed).toEqual(["Ada"]);
  st.stop();
});

it("an undo whose run the server forgot ends, and says it did not go through", async () => {
  vi.useFakeTimers();
  try {
    const client = { plan: async () => ({ planId: "p", executor: "e", card: { title: "x", undo: { how: "auto" } } }), agree: async () => ({ id: "r", executor: "e", state: "ok", result: { ok: true }, undo: { how: "auto", available: true } }), undo: async () => ({ id: "u", executor: "e", state: "running" }), prove: async () => "pass",
      run: async () => { throw new AltaError(404, "unknown run"); }, waiting: async () => ({}) } as unknown as AltaClient;
    const st = createRunStore({ client, target: { quest: "q", step: "s" } });
    st.send({ type: "plan" }); await vi.advanceTimersByTimeAsync(10); st.send({ type: "agree" }); await vi.advanceTimersByTimeAsync(10);
    st.send({ type: "undo" }); await vi.advanceTimersByTimeAsync(60_000);
    expect([st.get().state, st.get().note]).toEqual(["done", "run.undoFailed"]);
    st.stop();
  } finally { vi.useRealTimers(); }
});
