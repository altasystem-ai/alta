// The todos of an instance of a space (packages/ui-core/src/flows/spaces.ts spaceInstances): its own, and those of a
// connection it uses (alta-system-1 §3b `usedBy`, §6 `connection`), each with the chart and space of its step.
import { describe, expect, it } from "vitest";
import { spaceInstances } from "../packages/ui-core/src/flows/spaces";
import { DEMO_SYSTEM } from "../packages/ui-core/src/testing/system-demo";

const doc = () => structuredClone(DEMO_SYSTEM);

describe("the todos of an instance", () => {
  it("lists the todo of a connection it uses, with the chart that holds the step", () => {
    const d = doc();
    const lead = d.releases.find(r => r.chart === "team-lead" && r.space === "bakery")!;
    d.connections = [{ ...(d.connections[0] ?? {}), id: "provider/telegram", kind: "channel", provider: "telegram", title: { en: "Telegram", fr: "Telegram" },
      status: "connected", health: "degraded", reason: "ProofFails", usedBy: ["bakery/team-lead"] } as (typeof d.connections)[number]];
    d.todo = [{ chart: "alta-os", space: "machine", step: "signin-need-telegram", title: { en: "Connect the Telegram bot.", fr: "Connecter le bot Telegram." }, why: "SigninMissing", needs: "person", connection: "provider/telegram" }];
    const row = spaceInstances(d, "bakery").find(i => i.chart === lead.chart)!;
    expect(row.todos).toEqual([{ step: "signin-need-telegram", chart: "alta-os", space: "machine", connection: "provider/telegram", title: { en: "Connect the Telegram bot.", fr: "Connecter le bot Telegram." }, about: [] }]);
    // An instance that does not use it has nothing to do.
    expect(spaceInstances(d, "bakery").filter(i => i.chart !== lead.chart).every(i => i.todos.length === 0)).toBe(true);
  });

  it("keeps its own todos, with its own chart and space", () => {
    const d = doc();
    d.todo = [{ chart: "team-lead", space: "bakery", step: "part-agent", title: { en: "Create the agent", fr: "Créer l'agent" }, why: "ObjectMissing", needs: "person" }];
    expect(spaceInstances(d, "bakery").find(i => i.chart === "team-lead")!.todos.map(x => [x.chart, x.space, x.step])).toEqual([["team-lead", "bakery", "part-agent"]]);
  });
});
