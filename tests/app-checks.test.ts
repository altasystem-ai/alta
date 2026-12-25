// App check types (RFC 0008): the protocol's closed list holds only the protocol's check types; an app adds its own in
// code (`registerCheckType`), and a check of an app's type met where that app is not registered is refused, naming the
// entry to import. This file imports the protocol alone first, then the game's registration, in order.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as protocol from "../packages/sdk/src/index";
import { appCheckType, checkProblems, checkTypeIds, CHECK_TYPE_IDS, isCheckType, registerCheckType, registeredCheckTypes, RENDERER_CHECKS, unregisterCheckType } from "../core/steps/checks";
import { chartProblems } from "../core/charts/chart";
import { STEP_DEFS } from "../packages/sdk/src/schemas";
import { chartAt } from "./helpers/charts";

const ROOT = join(__dirname, "..");
const WORLD_TYPES = ["entity", "world", "mission", "seen", "item"];
const chart = chartAt(join(ROOT, "examples/chart-agent/morning-brief/chart.json"));
const withProof = (k: object) => ({ ...chart, proofs: { ...chart.proofs, installed: [...(chart.proofs?.installed ?? []), k] } });

describe("the protocol alone", () => {
  it("lists no app check type, and answers none", () => {
    for (const t of WORLD_TYPES) expect(CHECK_TYPE_IDS as readonly string[]).not.toContain(t);
    expect(registeredCheckTypes()).toEqual([]);
    expect([...RENDERER_CHECKS].sort()).toEqual(["answer", "host"]);
    expect(isCheckType("answer")).toBe(true);
    expect(isCheckType("seen")).toBe(false);
  });

  it("refuses an app's check type where the app is not registered, naming the entry that registers it", () => {
    // The SDK's protocol entry announces the apps it ships: the message names the entry, the type stays unknown.
    expect(protocol.APP_CHECK_ENTRIES.map(a => a.entry)).toEqual(["@altasystem/sdk/world"]);
    expect(checkProblems("s", { type: "seen", key: "trailer" })).toEqual(["s: unknown check type seen: a check type of the app alta.world, not registered here (import @altasystem/sdk/world to register it)"]);
    expect(checkProblems("s", { type: "nope" })).toEqual(["s: unknown check type nope"]);
    // In a step: rule check.type, and the hint says what to import.
    const [p] = protocol.stepProblems({ id: "watch", kind: "check", title: { en: "Watch" }, check: { type: "seen", key: "trailer" } });
    expect(p).toMatchObject({ rule: "check.type", field: "steps[0].check.type", context: { hint: expect.stringContaining("import @altasystem/sdk/world") } });
    // In a chart's proof: refused, never silently passed.
    const problems = chartProblems(withProof({ type: "entity", id: "agent:daemon", state: ["running"] }));
    expect(problems.filter(x => x.level !== "warning").map(x => x.msg).join("\n")).toMatch(/unknown check type entity: a check type of the app alta\.world/);
  });

  it("the SDK's protocol schemas and descriptions hold only the protocol's types", () => {
    expect(protocol.CHECK_TYPES.every(c => c.space === "protocol")).toBe(true);
    const step = STEP_DEFS.step as any;
    expect(step.properties.check.anyOf[0].properties.type.enum).toEqual([...CHECK_TYPE_IDS]);
  });

  it("an app registers in code, never over the protocol nor over another app", () => {
    const def = { type: "note-read", app: "acme.notes", entry: "@acme/notes", answeredBy: "renderer" as const, problems: (at: string, c: any) => (typeof c.id === "string" ? [] : [`${at}: note-read check needs an id`]) };
    registerCheckType(def);
    try {
      expect(checkTypeIds()).toContain("note-read");
      expect(RENDERER_CHECKS.has("note-read")).toBe(true);
      expect(checkProblems("s", { type: "note-read", id: "x" })).toEqual([]);
      expect(checkProblems("s", { type: "note-read" })).toEqual(["s: note-read check needs an id"]);
      expect(() => registerCheckType({ ...def, type: "bin" })).toThrow(/protocol/);
      expect(() => registerCheckType({ ...def, app: "other.app" })).toThrow(/acme\.notes/);
      expect(() => registerCheckType({ ...def, type: "Bad Type" })).toThrow();
      expect(() => registerCheckType({ ...def, type: "x-y", app: "notdotted" })).toThrow(/app id/);
      // An app's check is never a chart's proof.
      expect(chartProblems(withProof({ type: "note-read", id: "x" })).filter(x => x.level !== "warning").map(x => x.msg)).toContain("note-read is a check of the app acme.notes, not of the machine: a proof reads the machine");
    } finally { unregisterCheckType("note-read"); }
    expect(isCheckType("note-read")).toBe(false);
    expect(RENDERER_CHECKS.has("note-read")).toBe(false);
  });
});

describe("with the game registered", () => {
  it("knows the game's check types, as the game registers them, and the entries announce exactly those", async () => {
    const w = await import("../core/world/checks");
    expect([...w.WORLD_CHECK_TYPE_IDS]).toEqual(WORLD_TYPES);
    expect(protocol.APP_CHECK_ENTRIES).toEqual([{ app: w.WORLD_APP_ID, entry: w.WORLD_ENTRY, types: w.WORLD_CHECK_TYPE_IDS }]);
    expect(registeredCheckTypes().map(t => t.type)).toEqual(WORLD_TYPES);
    expect(appCheckType("item")?.answeredBy).toBe("renderer-or-server");
    for (const t of ["entity", "world", "mission", "seen", "item"]) expect(RENDERER_CHECKS.has(t), t).toBe(true);
    expect(checkProblems("s", { type: "seen", key: "trailer" })).toEqual([]);
    expect(checkProblems("s", { type: "seen", key: "Not A Key" })).toEqual(["s: seen check needs a scene key"]);
    expect(checkProblems("s", { type: "world", kind: "nope" })).toEqual(["s: world check needs a known kind"]);
    expect(checkProblems("s", { type: "entity", id: "agent:daemon" })).toEqual(["s: entity check needs id and state[]"]);
    // Still never a chart's proof.
    expect(chartProblems(withProof({ type: "seen", key: "trailer" })).map(x => x.msg)).toContain("seen is a check of the app alta.world, not of the machine: a proof reads the machine");
  });

  it("the World entry describes them in its own space, with its schemas and rules", async () => {
    const world = await import("../packages/sdk/src/world/index");
    expect(protocol.CHECK_TYPES.filter(c => c.space === "world").map(c => c.type)).toEqual(WORLD_TYPES);
    for (const id of ["check.entity", "check.world", "check.seen"]) expect(protocol.ruleInfo(id)?.space, id).toBe("world");
    const quest = world.WORLD_SCHEMAS["alta.quests"] as any;
    expect(quest.$defs.step.properties.check.anyOf[0].properties.type.enum).toEqual(expect.arrayContaining(WORLD_TYPES));
    expect(protocol.validate(JSON.parse(readFileSync(join(ROOT, "examples/quest-pack/checks.fragment.json"), "utf8")), {}).problems.filter(p => p.rule === "check.type")).toEqual([]);
  });
});
