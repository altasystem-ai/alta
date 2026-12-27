// `todo` of alta.system/1 (RFC 0004 §6, core/system/todo.ts): the guard's stops and requests, the differences and the
// unfinished install steps become steps of the chart's install quest, one per chart and step. Pure: no disk, no repair.
import { describe, expect, it } from "vitest";
import { proofStep, releaseTodos, stepTitle, todos, type TodoRelease } from "../core/system/todo";
import { checkSystem } from "../core/system/document";
import { installPlan } from "../core/charts/plan";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const T0 = "2026-12-07T13:40:00Z";
const CHART: any = {
  id: "morning-brief", title: { en: "Morning brief", fr: "Point du matin" },
  values: {
    city: { kind: "text", label: { en: "Your city", fr: "Ta ville" }, required: true },
    tone: { kind: "text", label: { en: "Tone", fr: "Ton" }, required: true, default: "calm" },
  },
  needs: { mind: {}, channel: {} },
  automations: [
    { key: "daily", title: { en: "Every morning", fr: "Chaque matin" }, agent: "brief", schedule: { daily: "08:00" }, message: "m.md", spends: "model" },
    { key: "tidy", title: { en: "Tidy", fr: "Rangement" }, agent: "brief", schedule: { daily: "08:00" }, message: "m.md", spends: "none" },
  ],
  parts: [
    { id: "agent", do: "agent.create", args: { agent: "brief" }, proof: [] },
    { id: "schedule", title: { en: "Turn the morning brief on", fr: "Allumer le point du matin" }, do: "automation.enable", args: { key: "daily" }, proof: [] },
    { id: "tidy", do: "automation.enable", args: { key: "tidy" }, proof: [] },
  ],
  proofs: {
    ready: [{ type: "chart", id: "morning-brief" }],
    alive: [
      { id: "ran", check: { type: "automation", key: "daily", ranWithinHours: 26 }, part: "schedule", repair: ["rerun"] },
      { id: "up", check: { type: "bin", name: "x" }, part: "agent", repair: ["restart"] },
      { id: "loose", check: { type: "bin", name: "y" }, repair: ["restart"] },
      { id: "need-claude", check: { type: "signin", tool: "claude" }, repair: ["need-claude-again"] },
      { id: "need-local", check: { type: "model", mind: "local" } },
    ],
  },
  repairs: [
    { id: "rerun", kind: "automation.rerun", args: { key: "daily" } },
    { id: "restart", kind: "service.restart", args: { id: "x" } },
    { id: "need-claude-again", kind: "signin.again", args: { signin: "need-claude" } },
  ],
};
const oid = (local: string) => `mac-mini/machine/morning-brief/${local}`;
const degraded = (proof: string, reason = "ProofFails") => ({ kind: "proof" as const, id: oid(`proof/alive/${proof}`), health: "degraded" as const, reason: reason as any });
const rel = (x: Partial<TodoRelease>): TodoRelease => ({ chart: CHART, record: { values: { city: "Paris" }, bindings: { mind: "claude", channel: "telegram" } }, objects: [], ...x });
const steps = (r: TodoRelease) => releaseTodos(r).map(t => [t.step, t.why, t.needs]);

it("a part that gives its work to an agent of the machine says that agent by its name", () => {
  const chart = { ...CHART, parts: [{ id: "main-agent", do: "agent.create", args: { agent: "main-agent", host: "$to-agent" } }] } as unknown as typeof CHART;
  const r = rel({ chart, chosen: { "to-agent": "atelier--notes" }, agentNames: { "atelier--notes": { en: "Notes", fr: "Carnet" } } });
  expect(stepTitle(r, "part-main-agent").fr).toBe("Le donner à l'agent Carnet");
});

describe("the guard's stops and requests", () => {
  it("a stop gives the step of the proof's part, with the stop's reason; a person must look", () => {
    expect(steps(rel({ objects: [degraded("up", "RepairGaveUp")], incidents: { up: { stop: "RepairGaveUp" } } }))).toEqual([["part-agent", "RepairGaveUp", "person"]]);
    expect(steps(rel({ objects: [degraded("up", "RepairsPaused")] }))).toEqual([["part-agent", "RepairsPaused", "person"]]);
    expect(steps(rel({ objects: [degraded("up")], incidents: { up: { stop: "RepairFlapping" } } }))).toEqual([["part-agent", "RepairFlapping", "person"]]);
  });
  it("a repair the guard asks for: needs is the class of the first repair that is not safe", () => {
    expect(steps(rel({ objects: [degraded("ran")], incidents: { ran: { asked: "not-safe" } } }))).toEqual([["part-schedule", "ProofFails", "money"]]);
    // Only safe repairs, asked (under `ask`, or the machine switch off): a person says yes.
    expect(steps(rel({ objects: [degraded("up")], incidents: { up: { asked: "not-granted" } } }))).toEqual([["part-agent", "ProofFails", "person"]]);
  });
  it("a need's provider proof: the provider's first sign-in step, or the need's step when it has none", () => {
    expect(steps(rel({ objects: [degraded("need-claude")], incidents: { "need-claude": { asked: "not-safe" } } }))).toEqual([["signin-need-claude", "SigninMissing", "person"]]);
    expect(steps(rel({ objects: [degraded("need-claude", "RepairGaveUp")] }))).toEqual([["signin-need-claude", "RepairGaveUp", "person"]]);
    const local = rel({ record: { values: { city: "Paris" }, bindings: { mind: "local" } }, objects: [degraded("need-local", "RepairGaveUp")] });
    expect(steps(local)).toEqual([["need-mind", "RepairGaveUp", "person"]]);
    expect(proofStep(rel({ record: { bindings: {} } }), "need-local")).toBeUndefined();
  });
  it("no todo while the guard repairs or waits, before the grace, or for a proof with no step", () => {
    expect(steps(rel({ objects: [degraded("up")], incidents: { up: {} } }))).toEqual([]);
    expect(steps(rel({ objects: [{ ...degraded("up"), health: "healthy" }], incidents: { up: { asked: "not-granted" } } }))).toEqual([]);
    expect(steps(rel({ objects: [degraded("loose", "RepairGaveUp")] }))).toEqual([]);
  });
});

describe("the differences", () => {
  it("an automation turned off by hand and its part share one todo (the example of the standard)", () => {
    const objects = [
      { kind: "automation" as const, id: oid("automation/daily"), sync: "out-of-sync" as const, health: "healthy" as const, reason: "ObjectModified" as const },
      { kind: "proof" as const, id: oid("proof/part/schedule"), sync: "out-of-sync" as const, health: "healthy" as const, reason: "PartDrift" as const },
    ];
    const list = releaseTodos(rel({ objects }));
    // The todo names both objects that make it one (what the page shows as what is wrong).
    expect(list).toEqual([{ chart: "morning-brief", space: "machine", step: "part-schedule", title: { en: "Turn the morning brief on", fr: "Allumer le point du matin" }, why: "ObjectModified", needs: "person",
      objects: [oid("automation/daily"), oid("proof/part/schedule")] }]);
  });
  it("a missing object: its part again; money when it re-creates an automation that spends model calls", () => {
    const miss = (local: string) => ({ kind: "automation" as const, id: oid(`automation/${local}`), sync: "out-of-sync" as const, health: "missing" as const, reason: "ObjectMissing" as const });
    expect(steps(rel({ objects: [miss("daily"), miss("tidy")] }))).toEqual([["part-schedule", "ObjectMissing", "money"], ["part-tidy", "ObjectMissing", "person"]]);
    expect(steps(rel({ objects: [{ kind: "agent", id: oid("agent/brief"), sync: "out-of-sync", health: "missing", reason: "ObjectMissing" }] }))).toEqual([["part-agent", "ObjectMissing", "person"]]);
  });
  it("a connection with no provider: its need step; not observed, nothing", () => {
    const conn = { kind: "connection" as const, id: oid("connection/channel"), sync: "out-of-sync" as const, health: "missing" as const, reason: "ObjectMissing" as const };
    expect(steps(rel({ record: { values: { city: "Paris" }, bindings: { mind: "claude" } }, objects: [conn] }))).toEqual([["need-channel", "NeedUnmet", "person"]]);
    expect(steps(rel({ objects: [{ kind: "agent", id: oid("agent/brief"), sync: "unknown", health: "unknown", reason: "NotObserved" }] }))).toEqual([]);
  });
});

describe("the unfinished install", () => {
  it("a step whose run failed carries what the program said; one that waits, or fails without a word, carries nothing", () => {
    const of = (c: object) => releaseTodos(rel({ record: { values: { city: "Paris" }, bindings: {}, conditions: { "part-agent": { since: T0, ...c } } } })).find(x => x.step === "part-agent");
    expect(of({ state: "Failed", reason: "ApplyFailed", detail: "telegram: no Telegram group" })).toMatchObject({ why: "ApplyFailed", message: "telegram: no Telegram group" });
    expect(of({ state: "Failed", reason: "ApplyFailed" })).not.toHaveProperty("message");
    expect(of({ state: "NeedsInput", reason: "AnswerMissing", detail: "x" })).not.toHaveProperty("message");
  });
  it("the record's part conditions: what waits for the owner or failed; not what runs, is ready or is busy; no other key is read", () => {
    const conditions = {
      "need-mind": { state: "NeedsInput", since: T0 },
      "part-agent": { state: "Failed", reason: "ApplyFailed", since: T0 },
      "part-schedule": { state: "Planned", since: T0 },
      "part-tidy": { state: "Blocked", reason: "Busy", since: T0 },
      "signin-need-claude": { state: "Running", since: T0 },
      "ready-1": { state: "Ready", since: T0 },
      "part-nothere": { state: "Failed", since: T0 },
      "consent": { state: "NeedsInput", since: T0 },
    };
    expect(steps(rel({ record: { values: { city: "Paris" }, bindings: {}, conditions } }))).toEqual([
      ["part-agent", "ApplyFailed", "person"], ["part-schedule", "PartFirst", "money"],
    ]);
  });
  it("a required value with no answer and no default", () => {
    expect(steps(rel({ record: { values: {}, bindings: {} } }))).toEqual([["value-city", "ValueMissing", "person"]]);
  });
});

describe("one todo per chart and step, with the step's words", () => {
  it("the first cause of a step wins; the document passes its check", () => {
    const r = rel({
      record: { values: {}, bindings: {}, conditions: { "part-agent": { state: "Failed", since: T0 } } },
      objects: [degraded("up", "RepairGaveUp")],
    });
    const list = todos([r]);
    expect(list.map(t => [t.step, t.why])).toEqual([["part-agent", "RepairGaveUp"], ["value-city", "ValueMissing"]]);
    expect(list[0].objects).toEqual([oid("proof/alive/up")]);
    const doc = { format: "alta.system/1", at: T0, target: "mac-mini", repair: "auto", alert: { status: "none" }, spaces: [{ id: "default", title: "This machine", sync: "unknown", health: "unknown", roles: {} }], releases: [], todo: list, connections: [], setup: { done: false, steps: 0, left: 0 }, defaults: [] };
    // A todo names objects of its own release only: with no release in the document, its object is refused.
    expect(checkSystem(doc)).toEqual(["todo[0].objects[0]: the id of an object of the todo's release (system.id)"]);
    expect(checkSystem({ ...doc, todo: list.map(({ objects: _o, ...t }) => t) })).toEqual([]);
  });
  it("titles: a part's own or its executor's words, a need's, a value's label, a sign-in's why, ready", () => {
    const r = rel({});
    expect(stepTitle(r, "part-agent")).toEqual({ en: "Create the agent brief", fr: "Créer l'agent brief" });
    expect(stepTitle(r, "need-channel").en).toBe("How it sends its messages");
    expect(stepTitle(r, "value-city")).toEqual({ en: "Your city", fr: "Ta ville" });
    expect(stepTitle(r, "signin-need-telegram").en).toMatch(/Telegram/);
    expect(stepTitle(r, "ready-1")).toEqual({ en: "Check Morning brief", fr: "Vérifier Point du matin" });
  });
  it("an automation's step without a title of its own: the automation's title the chart declares, then its key", () => {
    const r = rel({});
    expect(stepTitle(r, "part-schedule")).toEqual({ en: "Turn the morning brief on", fr: "Allumer le point du matin" });
    expect(stepTitle(r, "part-tidy")).toEqual({ en: "Turn on: Tidy", fr: "Activer : Rangement" });
    const bare = rel({ chart: { ...CHART, automations: [] } });
    expect(stepTitle(bare, "part-tidy")).toEqual({ en: "Turn on tidy", fr: "Activer tidy" });
  });
  it("the plan's steps carry the same words, its removal too", () => {
    const plan = installPlan(CHART, { values: { city: "Paris" } } as any);
    expect(plan.install.steps.find(s => s.id === "part-tidy")?.title).toEqual({ en: "Turn on: Tidy", fr: "Activer : Rangement" });
    expect(plan.remove.steps.find(s => s.id === "undo-tidy")?.title).toEqual({ en: "Turn off: Tidy", fr: "Désactiver : Rangement" });
  });
  it("the example document's todos name steps of the chart's install quest", () => {
    const ex = JSON.parse(readFileSync(join(__dirname, "../examples/system/system.json"), "utf8"));
    expect(ex.todo.map((t: any) => t.step)).toEqual(["signin-need-telegram", "part-schedule"]);
    expect(checkSystem(ex)).toEqual([]);
  });
});

describe("a missing object the guard puts back by itself (RFC 0004 lot 4e)", () => {
  const missing = (local: string, reason = "ObjectMissing") => ({ kind: local.split("/")[0] as any, id: oid(local), sync: "out-of-sync" as const, health: "missing" as const, reason: reason as any });
  const on = { capOn: true, paused: false, policy: "auto" as const, recentRuns: 0, busy: null };
  it("safe (an automation that spends nothing), under auto, not tried yet: no todo, the guard puts it back", () => {
    expect(steps(rel({ objects: [missing("automation/tidy")], reapply: { state: on, tried: [] } }))).toEqual([]);
    // Busy: the guard waits, still no todo.
    expect(steps(rel({ objects: [missing("automation/tidy")], reapply: { state: { ...on, busy: "apply" }, tried: [] } }))).toEqual([]);
  });
  it("tried once already: a todo, a person says yes", () => {
    expect(steps(rel({ objects: [missing("automation/tidy")], reapply: { state: on, tried: [oid("automation/tidy")] } }))).toEqual([["part-tidy", "ObjectMissing", "person"]]);
  });
  it("the switch off, paused, the policy ask, the circuit breaker: a todo", () => {
    for (const state of [{ ...on, capOn: false }, { ...on, paused: true }, { ...on, policy: "ask" as const }, { ...on, recentRuns: 20 }])
      expect(steps(rel({ objects: [missing("automation/tidy")], reapply: { state, tried: [] } }))).toEqual([["part-tidy", "ObjectMissing", "person"]]);
  });
  it("not safe: an automation that spends model calls (money), an agent (its executor is not a repair): a todo", () => {
    expect(steps(rel({ objects: [missing("automation/daily")], reapply: { state: on, tried: [] } }))).toEqual([["part-schedule", "ObjectMissing", "money"]]);
    expect(steps(rel({ objects: [missing("agent/brief")], reapply: { state: on, tried: [] } }))).toEqual([["part-agent", "ObjectMissing", "person"]]);
  });
  it("a changed object is always a todo, never put back by itself", () => {
    expect(steps(rel({ objects: [missing("automation/tidy", "ObjectModified")], reapply: { state: on, tried: [] } }))).toEqual([["part-tidy", "ObjectModified", "person"]]);
  });
  it("without the guard's state: every difference is a todo", () => {
    expect(steps(rel({ objects: [missing("automation/tidy")] }))).toEqual([["part-tidy", "ObjectMissing", "person"]]);
  });
});
