// The Inngest runner (runners/inngest/function.mjs) without Inngest: its handler is driven by a fake `step` that
// behaves as Inngest's does for this code (each step id runs once and is memoized; every call replays the handler from
// the top; a wait for an event suspends the call until the event comes). The run must end as the local engine's does.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const EXAMPLE = join(__dirname, "../examples/flow/translate-review");

class Suspend extends Error {}

/** A fake Inngest: `invoke()` replays the handler until it returns or waits; `send()` delivers an event to a waiting step. */
function fakeInngest(handler: (ctx: any) => Promise<any>, event: any) {
  const memo = new Map<string, unknown>();
  const ran: string[] = [];
  let waiting: { id: string; event: string } | null = null;
  const ids = new Set<string>();
  const step = {
    run: async (id: string, fn: () => unknown) => {
      if (ids.has(id)) throw new Error(`step id used twice in one call: ${id}`);
      ids.add(id);
      if (memo.has(id)) return memo.get(id);
      const v = JSON.parse(JSON.stringify((await fn()) ?? null));
      memo.set(id, v); ran.push(id);
      return v;
    },
    sleep: async (id: string) => { ids.add(id); memo.set(id, null); },
    waitForEvent: async (id: string, o: { event: string }) => {
      ids.add(id);
      if (memo.has(id)) return memo.get(id);
      waiting = { id, event: o.event };
      throw new Suspend();
    },
  };
  return {
    ran, memo,
    async invoke() {
      ids.clear();
      try { return { done: true, result: await handler({ event, step }) }; }
      catch (e) { if (e instanceof Suspend) return { done: false }; throw e; }
    },
    send(data: any) {
      if (!waiting) throw new Error("nothing waits");
      memo.set(waiting.id, { name: waiting.event, data });
      waiting = null;
    },
  };
}

describe("the Inngest runner", () => {
  it("runs the example to the end with the same rules: loop back, people, join", async () => {
    const home = mkdtempSync(join(tmpdir(), "alta-flows-inngest-"));
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    const store = await import("../server/flows/store.mjs" as any);
    const { R } = await import("../server/flows/execute.mjs" as any);
    const { handler } = await import("../runners/inngest/function.mjs" as any);
    store.approve(EXAMPLE);
    const { flow } = store.readFlowFolder(EXAMPLE);
    const src = join(home, "t.md");
    writeFileSync(src, "one two three\n");
    const id = "20261209-inngst";
    store.saveRun({ ...R.startRun(flow, id, store.prepareRun(id, EXAMPLE, flow, { source: src, languages: ["en", "nl"] }), "2026-12-09T00:00:00.000Z"), engine: "inngest" });

    let checks = 0;
    const agents = async (agent: string, _text: string, ctx: any) => {
      if (agent === "translator") { writeFileSync(join(ctx.input.writes.draft, "text.md"), `${ctx.input.item} r${ctx.input.round}`); return { ok: true, reply: '{"note":"ok"}' }; }
      checks++;
      return { ok: true, reply: ctx.input.item === "en" && checks <= 2 ? '{"verdict":"no","comment":"redo"}' : '{"verdict":"yes"}' };
    };
    const inngest = fakeInngest(handler({ agents }), { data: { run: id, flow: flow.id } });
    expect((await inngest.invoke()).done).toBe(false);
    expect(store.loadRun(id).state).toBe("asking");
    // A step that runs again is a new Inngest step: its id carries the attempt.
    expect(inngest.ran.filter((s: string) => s.startsWith("do-translate@en#"))).toEqual(["do-translate@en#1", "do-translate@en#2"]);

    // An answer given before the runner waits is taken first (answers/), then the event wakes it.
    store.writeAnswer(id, "approve@nl", { decision: "yes" });
    inngest.send({ run: id, key: "approve@nl" });
    expect((await inngest.invoke()).done).toBe(false);
    expect(store.loadRun(id).steps["approve@nl"].state).toBe("done");

    store.writeAnswer(id, "approve@en", { decision: "yes" });
    inngest.send({ run: id, key: "approve@en" });
    const end = await inngest.invoke();
    expect(end).toEqual({ done: true, result: { run: id, state: "done" } });
    const run = store.loadRun(id);
    expect(run.steps["translate@en"].round).toBe(2);
    expect(run.steps.bundle.note).toBe("2 languages");
  });
});
