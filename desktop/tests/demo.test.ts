// The demo's pretend machine (src/demo/demo.ts) against Alta OS: its game is served as a server on a Mac serves it,
// with the generated step ids; the release it keeps renders the steps again (the mind picked); a run proves its step;
// every step the journey plays has its card.
import { describe, expect, it, vi } from "vitest";
import { journey } from "@altasystem/ui-core";
import journeyFile from "../setup/journey.json";

vi.stubGlobal("location", { href: "http://demo.local/?demo" });
const { demoClient } = await import("../src/demo/demo");

type Step = { id: string };
const stepsOf = (g: unknown, uid: string) =>
  (((g as { game: unknown }).game as { branches: { quests: { uid: string; steps: Step[] }[] }[] }).branches.flatMap(b => b.quests).find(q => q.uid === uid)?.steps ?? []).map(s => s.id);

describe("the demo", () => {
  it("serves the quests with their generated steps, then renders them again with the mind picked", async () => {
    const c = demoClient();
    const before = await c.game();
    expect(stepsOf(before, "core.wake")).toEqual(expect.arrayContaining(["consent", "part-base", "part-machine", "need-mind", "value-name", "part-main"]));
    expect(stepsOf(before, "core.settle")).toEqual(expect.arrayContaining(["part-memory", "part-agents"]));
    await c.chartAnswer({ id: "alta-os", need: "mind", provider: "codex" });
    const after = await c.game();
    expect(stepsOf(after, "core.wake")).toContain("signin-need-codex");
    expect(stepsOf(after, "core.wake")).not.toContain("signin-need-claude");
    // The pick is the release's: the need step is done.
    const v = journey(journeyFile as never, after as never, {});
    expect(v.steps.find(s => s.step === "need-mind")?.state).toBe("done");
  });

  it("the consent and the name are kept as the server keeps them", async () => {
    const c = demoClient();
    await c.chartConsent("alta-os");
    await c.chartAnswer({ id: "alta-os", value: "name", answer: "Nova" });
    const v = journey(journeyFile as never, (await c.game()) as never, {});
    const st = Object.fromEntries(v.steps.map(s => [`${s.beat}/${s.step}`, s.state]));
    expect(st["assistant/consent"]).toBe("done");
    expect(st["assistant/value-name"]).toBe("done");
  });

  it("a run goes through its card's phases, then its step is proven", async () => {
    const c = demoClient();
    const p = await c.plan({ quest: "core.wake", step: "part-machine" } as never);
    expect(p.card.phases?.map(x => x.id)).toEqual(["download", "tools", "folders"]);
    let view = await c.agree(p.planId, { executor: p.executor });
    for (let i = 0; i < 10 && view.state === "running"; i++) {
      expect(view.progress?.phase).toBeTruthy();
      view = await c.run(view.id);
    }
    expect(view).toMatchObject({ state: "ok", progress: { percent: 100 } });
    const v = journey(journeyFile as never, (await c.game()) as never, {});
    expect(v.steps.find(s => s.step === "part-machine")?.state).toBe("done");
  });
});
