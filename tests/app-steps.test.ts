// App step kinds (RFC 0009): the protocol's step kinds are its own; an app adds its own in code (`registerStepKind`),
// with the field a step of it carries, its rules and the proof it comes with, and a step of an app's kind met where that
// app is not registered is refused by `alta lint`, naming the entry to import. This file imports the protocol alone
// first, then the game's registration, in order.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as protocol from "../packages/sdk/src/index";
import { appStepKind, checkStep, isStepKind, registerStepKind, registeredStepKinds, stepKindIds, stepProof, STEP_KINDS, unregisterStepKind, type Step } from "../core/steps/step";
import { STEP_DEFS } from "../packages/sdk/src/schemas";

const ROOT = join(__dirname, "..");
const PROTOCOL_KINDS = ["manual", "choice", "check", "action", "command", "link"];
const problemsOf = (steps: Step[]) => { const p: string[] = []; for (const s of steps) checkStep({ uid: "q", steps }, s, p); return p; };
const mission = { id: "send", kind: "mission", title: { en: "Send" }, mission: { agent: "operator", brief: { en: "Go." } } } as Step;

describe("the protocol alone", () => {
  it("lists only its own step kinds, and no app's", () => {
    expect([...STEP_KINDS]).toEqual(PROTOCOL_KINDS);
    expect(registeredStepKinds()).toEqual([]);
    expect(isStepKind("mission")).toBe(false);
    expect(stepProof(mission)).toBeNull();
  });

  it("refuses an app's step kind in a file where the app is not registered, naming the entry that registers it", () => {
    expect(protocol.APP_STEP_KIND_ENTRIES.map(a => a.entry)).toEqual(["@altasystem/sdk/world"]);
    const [p] = protocol.stepProblems(mission);
    expect(p).toMatchObject({ rule: "step.kind", field: "steps[0].kind", context: { hint: expect.stringContaining("import @altasystem/sdk/world") } });
    expect(p.message).toContain("kind unknown mission: a step kind of the app alta.world, not registered here (import @altasystem/sdk/world to register it)");
    const [q] = protocol.stepProblems({ id: "x", kind: "chek", title: { en: "X" } } as Step);
    expect(q).toMatchObject({ rule: "step.kind", context: { hint: expect.stringContaining("did you mean check?") } });
    // The protocol's validator checks only the format of a kind it does not know (a renderer may draw its own).
    expect(problemsOf([mission])).toEqual([]);
  });

  it("the SDK's protocol schemas and descriptions hold only the protocol's kinds", () => {
    const step = STEP_DEFS.step as any;
    expect(step.properties.kind.enum).toEqual(PROTOCOL_KINDS);
    expect(step.properties.mission).toBeUndefined();
    expect(step.allOf).toBeUndefined();
    expect(protocol.STEP_KIND_INFO.map(k => k.kind).sort()).toEqual([...PROTOCOL_KINDS].sort());
    expect(protocol.STEP_KIND_INFO.every(k => k.space === "protocol")).toBe(true);
    for (const id of ["step.mission-brief", "step.mission-kind"]) expect(protocol.ruleInfo(id), id).toBeUndefined();
  });

  it("an app registers in code, never over the protocol nor over another app", () => {
    const def = {
      kind: "note", app: "acme.notes", entry: "@acme/notes", field: "note", proof: { type: "answer", key: "note" },
      problems: (at: string, s: Step) => ((s as any).note?.text ? [] : [`${at}: a note step needs note.text`]),
    };
    protocol.registerStepKind(def, { kind: "note", means: "Writes a note.", space: "protocol", field: "note" });
    try {
      expect(stepKindIds()).toContain("note");
      expect(appStepKind("note")?.app).toBe("acme.notes");
      const note = { id: "n", kind: "note", title: { en: "N" }, note: { text: "hi" } } as unknown as Step;
      expect(problemsOf([note])).toEqual([]);
      expect(problemsOf([{ ...note, note: {} } as unknown as Step])).toEqual(["q/n: a note step needs note.text"]);
      // Its field on a step of another kind is refused.
      expect(problemsOf([{ id: "c", kind: "check", title: { en: "C" }, check: { type: "bin", name: "git" }, note: { text: "x" } } as unknown as Step])).toEqual(["q/c: note only on a note step"]);
      // Its proof proves the step, and a step proven by it.
      expect(stepProof(note)).toEqual({ type: "answer", key: "note" });
      expect(problemsOf([note, { id: "after", kind: "check", title: { en: "A" }, provenBy: "n" } as Step])).toEqual([]);
      expect(protocol.stepProblems(note)).toEqual([]);
      expect(() => registerStepKind({ ...def, kind: "check" })).toThrow(/protocol/);
      expect(() => registerStepKind({ ...def, app: "other.app" })).toThrow(/acme\.notes/);
      expect(() => registerStepKind({ ...def, kind: "Bad Kind" })).toThrow();
      expect(() => registerStepKind({ ...def, kind: "x-y", app: "notdotted" })).toThrow(/app id/);
      expect(() => registerStepKind({ ...def, kind: "other", field: "check" })).toThrow(/protocol's steps/);
      expect(() => registerStepKind({ ...def, kind: "other" })).toThrow(/the step kind note/);
    } finally { unregisterStepKind("note"); protocol.STEP_KIND_INFO.splice(protocol.STEP_KIND_INFO.findIndex(k => k.kind === "note"), 1); }
    expect(isStepKind("note")).toBe(false);
  });
});

describe("with the game registered", () => {
  it("knows the game's step kind, as the game registers it, and the entries announce exactly those", async () => {
    const w = await import("../core/world/steps");
    const c = await import("../core/world/checks");
    expect([...w.WORLD_STEP_KIND_IDS]).toEqual(["mission"]);
    expect(protocol.APP_STEP_KIND_ENTRIES).toEqual([{ app: c.WORLD_APP_ID, entry: c.WORLD_ENTRY, kinds: w.WORLD_STEP_KIND_IDS }]);
    expect(registeredStepKinds().map(k => k.kind)).toEqual(["mission"]);
    expect(stepProof(mission)).toEqual({ type: "mission" });
    expect(problemsOf([mission])).toEqual([]);
    expect(problemsOf([{ ...mission, mission: undefined }])).toEqual(["q/send: a mission step needs mission.brief"]);
    expect(problemsOf([{ ...mission, mission: { agent: "boss", brief: { en: "Go." } } }])).toEqual(["q/send: mission.agent must be one of daemon, architect, operator, reviewer, guardian"]);
    expect(problemsOf([{ ...mission, mission: { brief: { en: "x".repeat(4001) } } }])).toEqual(["q/send: mission.brief text longer than 4000"]);
    expect(problemsOf([{ id: "c", kind: "manual", human: "judge", title: { en: "C" }, mission: { brief: { en: "Go." } } }])).toEqual(["q/c: mission only on a mission step"]);
    // A step proven by a mission step.
    expect(problemsOf([mission, { id: "after", kind: "check", title: { en: "A" }, provenBy: "send" } as Step])).toEqual([]);
  });

  it("the World entry describes it in its own space, with its schema, rules and descriptions", async () => {
    const world = await import("../packages/sdk/src/world/index");
    expect(protocol.STEP_KIND_INFO.filter(k => k.space === "world").map(k => k.kind)).toEqual(["mission"]);
    for (const id of ["step.mission-brief", "step.mission-kind", "mission.agent", "mission.text"]) expect(protocol.ruleInfo(id)?.space, id).toBe("world");
    const quest = world.WORLD_SCHEMAS["alta.quests"] as any;
    expect(quest.$defs.step.properties.kind.enum).toEqual([...PROTOCOL_KINDS, "mission"]);
    expect(quest.$defs.step.properties.mission).toBeDefined();
    const fragment = JSON.parse(readFileSync(join(ROOT, "examples/mission/quest.fragment.json"), "utf8"));
    expect(protocol.validate(fragment, {}).problems.filter(p => p.level === "error")).toEqual([]);
    expect(protocol.stepProblems(mission)).toEqual([]);
  });
});
