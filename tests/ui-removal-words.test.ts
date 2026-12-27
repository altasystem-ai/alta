// What a removal says before its agreement: its action never says "Install", and two agents of the same title are told
// apart in a list.
import { beforeAll, describe, expect, it } from "vitest";
import { agentLabel, type SkillAgent } from "../core/skills/view";
// @ts-ignore plain ES module of the server, no types.
import { EXECUTORS } from "../server/runs/registry.mjs";

describe("the action of an executor that takes something away", () => {
  let agreement: typeof import("../packages/ui/src/elements/agreement");
  beforeAll(async () => {
    (globalThis as any).HTMLElement ??= class {};
    agreement = await import("../packages/ui/src/elements/agreement");
  });
  it("says Remove, whatever its family", () => {
    const away = (EXECUTORS as { id: string }[]).map(e => e.id).filter(id => /\.(remove|archive|disconnect)$/.test(id));
    expect(away).toEqual(expect.arrayContaining(["agent.archive", "flow.remove", "mcp.remove", "workflow.remove", "account.remove", "alta.disconnect"]));
    for (const id of away) expect([id, agreement.verbOf(id), agreement.removes(id)]).toEqual([id, "agree.verb.remove", true]);
  });
  it("an install still says Install", () => {
    for (const id of ["agent.create", "workflow.install", "pkg.install"]) expect([agreement.verbOf(id), agreement.removes(id)]).toEqual(["agree.verb.install", false]);
  });
});

describe("agentLabel", () => {
  const a = (name: string, chart: string, title: SkillAgent["title"]): SkillAgent => ({ name, chart, agent: "main", title });
  it("is the title alone when no other agent has it", () => {
    const all = [a("ada", "team-lead", { en: "Ada", fr: "Ada" }), a("bo", "watch", { en: "Watch", fr: "Veille" })];
    expect(all.map(x => agentLabel(x, all, "fr"))).toEqual(["Ada", "Veille"]);
  });
  it("adds the chart when two have it, and the runtime's name when the chart is the same", () => {
    const all = [a("watch", "watch", "Watch"), a("watch-2", "watch-2", "Watch"), a("x--one", "same", "Notes"), a("x--two", "same", "Notes")];
    expect(all.map(x => agentLabel(x, all, "en"))).toEqual(["Watch (watch)", "Watch (watch-2)", "Notes (x--one)", "Notes (x--two)"]);
  });
});
