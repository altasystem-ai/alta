// The state document alta.system/1 (RFC 0004 §2 and §4, core/system/document.ts): the condition table, the roll-up,
// the flattened state, the object ids, the todo steps and every rule of `checkSystem`.
import { describe, expect, it } from "vitest";
import { CONDITION_REASONS, CONDITION_STATES } from "../core/charts/conditions";
import {
  CONDITION_HEALTH, checkSystem, emptyDocument, healthOf, isTodoStep, objectId, objectState, parseObjectId, proofLocalId,
  rollUp, SYNC_REASONS, SYSTEM_FORMAT, SYSTEM_REASONS, systemProblems, withAxes, worstHealth, worstSync,
  type SystemDocument,
} from "../core/system/document";

const T = "2026-12-07T13:40:00Z";
const T0 = "2026-12-01T08:00:00Z";

/** The example of RFC 0004 §4, whole. */
const example = (): SystemDocument => ({
  format: "alta.system/1", at: T, target: "mac-mini", repair: "auto", alert: { status: "ready", provider: "telegram" },
  spaces: [{ id: "default", title: "This machine", sync: "synced", health: "degraded", roles: {} }],
  releases: [{
    chart: "morning-brief", space: "default", version: "1.2.0", revision: 3, target: "mac-mini", sync: "synced", health: "degraded",
    objects: [
      { kind: "agent", id: "mac-mini/default/morning-brief/agent/brief", title: { en: "Morning brief", fr: "Point du matin" }, sync: "synced", health: "healthy", since: T0 },
      { kind: "automation", id: "mac-mini/default/morning-brief/automation/daily", title: { en: "Every morning at 8", fr: "Chaque matin à 8 h" },
        sync: "synced", health: "healthy", since: T0, wanted: "on", seen: "on", lastRun: { at: "2026-12-07T07:00:04Z", ok: true } },
      { kind: "proof", id: "mac-mini/default/morning-brief/proof/alive/channel", title: { en: "Telegram answers", fr: "Telegram répond" },
        health: "degraded", reason: "SigninMissing", message: "token refused", since: "2026-12-07T11:35:00Z", repairs: ["reconnect-channel"] },
    ],
  }],
  todo: [{ chart: "morning-brief", space: "default", step: "signin-need-telegram", why: "SigninMissing", needs: "person", title: { en: "Reconnect Telegram", fr: "Rebrancher Telegram" } }],
  connections: [], setup: { done: true, at: T0, steps: 8, left: 0 }, defaults: [],
});
const rules = (d: unknown) => systemProblems(d).map(p => p.rule);
const edit = (f: (d: any) => void) => { const d: any = example(); f(d); return d; };

describe("the conditions of alta-chart §14 give health", () => {
  it("follows the table of RFC 0004 §2, for every state", () => {
    expect(Object.keys(CONDITION_HEALTH).sort()).toEqual([...CONDITION_STATES].sort());
    expect(healthOf("Ready")).toBe("healthy");
    for (const s of ["Planned", "Running", "Repairing", "NeedsInput", "Blocked"] as const) expect(healthOf(s)).toBe("progressing");
    for (const s of ["Drifted", "Failed"] as const) expect(healthOf(s)).toBe("degraded");
    for (const s of ["Unknown", "Unsupported"] as const) expect(healthOf(s)).toBe("unknown");
  });
  it("the reasons are those of §14, the five reasons of a difference and the one of a run", () => {
    expect(SYSTEM_REASONS).toEqual([...CONDITION_REASONS, ...SYNC_REASONS, "LastRunFailed"]);
    expect(SYNC_REASONS).toEqual(["ObjectMissing", "ObjectModified", "ObjectExtra", "PartDrift", "NotObserved"]);
    for (const r of SYNC_REASONS) expect(CONDITION_REASONS as readonly string[]).not.toContain(r);
  });
});

describe("roll-up", () => {
  it("sync: out-of-sync, unknown, synced", () => {
    expect(worstSync(["synced", "unknown", "out-of-sync"])).toBe("out-of-sync");
    expect(worstSync(["synced", "unknown"])).toBe("unknown");
    expect(worstSync(["synced", undefined])).toBe("synced");
    expect(worstSync([])).toBe("unknown");
  });
  it("health: degraded, missing, progressing, unknown, healthy", () => {
    expect(worstHealth(["healthy", "missing", "degraded"])).toBe("degraded");
    expect(worstHealth(["healthy", "progressing", "missing"])).toBe("missing");
    expect(worstHealth(["healthy", "unknown", "progressing"])).toBe("progressing");
    expect(worstHealth(["healthy", "unknown"])).toBe("unknown");
    expect(worstHealth(["healthy"])).toBe("healthy");
    expect(worstHealth([])).toBe("unknown");
  });
  it("a release is the worst of its objects'; a proof with no sync counts for health only", () => {
    expect(rollUp({ revision: 3, objects: [{ sync: "synced", health: "healthy" }, { health: "degraded" }] })).toEqual({ sync: "synced", health: "degraded" });
    expect(rollUp({ revision: 3, objects: [{ sync: "out-of-sync", health: "missing" }, { sync: "synced", health: "healthy" }] })).toEqual({ sync: "out-of-sync", health: "missing" });
  });
  it("an observed revision lower than the revision is progressing; a degraded object still wins", () => {
    expect(rollUp({ revision: 4, observedRevision: 3, objects: [{ sync: "synced", health: "healthy" }] }).health).toBe("progressing");
    expect(rollUp({ revision: 4, observedRevision: 3, objects: [{ sync: "synced", health: "degraded" }] }).health).toBe("degraded");
  });
  it("what was read and nothing proves yet says nothing of the release's health; alone, or with a reason, it does", () => {
    const never = { kind: "automation", sync: "synced", health: "unknown" } as const;
    expect(rollUp({ revision: 1, objects: [{ kind: "proof", health: "healthy" }, never] })).toEqual({ sync: "synced", health: "healthy" });
    expect(rollUp({ revision: 1, objects: [never] }).health).toBe("unknown");
    expect(rollUp({ revision: 1, objects: [{ kind: "proof", health: "healthy" }, { ...never, sync: "unknown", reason: "NotObserved" }] })).toEqual({ sync: "unknown", health: "unknown" });
    expect(rollUp({ revision: 1, objects: [{ kind: "proof", health: "healthy" }, { kind: "connection", sync: "synced", health: "unknown" }] }).health).toBe("unknown");
    expect(rollUp({ revision: 1, objects: [{ kind: "proof", health: "healthy" }, { ...never, health: "degraded", reason: "LastRunFailed" }] }).health).toBe("degraded");
  });

  it("withAxes computes the release's two statuses", () => {
    const { sync: _s, health: _h, ...r } = example().releases[0];
    expect(withAxes(r)).toMatchObject({ sync: "synced", health: "degraded" });
  });
});

describe("the one state shape, flattened on an object", () => {
  const ok = { type: "sync", status: "synced", since: T0 } as const;
  const works = { type: "health", status: "healthy", since: "2026-12-02T08:00:00Z" } as const;
  it("both fine: the later since, no reason", () => {
    expect(objectState(ok, works)).toEqual({ sync: "synced", health: "healthy", since: "2026-12-02T08:00:00Z" });
  });
  it("the axis that is not fine gives reason, message and since; health first when both are not", () => {
    const off = { type: "sync", status: "out-of-sync", reason: "ObjectMissing", since: T } as const;
    const broken = { type: "health", status: "missing", reason: "ObjectMissing", message: "removed in the runtime", since: "2026-12-07T13:00:00Z" } as const;
    expect(objectState(off, works)).toEqual({ sync: "out-of-sync", health: "healthy", reason: "ObjectMissing", since: T });
    expect(objectState(off, broken)).toEqual({ sync: "out-of-sync", health: "missing", reason: "ObjectMissing", message: "removed in the runtime", since: "2026-12-07T13:00:00Z" });
  });
  it("an alive proof has no sync", () => {
    expect(objectState(undefined, { type: "health", status: "degraded", reason: "ProofFails", since: T })).toEqual({ health: "degraded", reason: "ProofFails", since: T });
  });
});

describe("object ids", () => {
  it("<target>/<space or machine>/<chart>/<kind>/<local id>, read back", () => {
    expect(objectId("mac-mini", "default", "morning-brief", "agent", "brief")).toBe("mac-mini/default/morning-brief/agent/brief");
    expect(parseObjectId("mac-mini/default/morning-brief/agent/brief")).toEqual({ target: "mac-mini", scope: "default", chart: "morning-brief", kind: "agent", local: "brief" });
    expect(objectId("mac-mini", "machine", "flows-inngest", "proof", "alive/up")).toBe("mac-mini/machine/flows-inngest/proof/alive/up");
    expect(parseObjectId("mac-mini/atelier-nord/social-posts/agent/writer")).toMatchObject({ scope: "atelier-nord", chart: "social-posts" });
    expect(parseObjectId("m-x7k2p9/default/morning-brief/automation/brief.daily")?.local).toBe("brief.daily");
  });
  it("a proof's local id is its role and its id", () => {
    for (const [role, id] of [["alive", "channel"], ["ready", 1], ["installed", 2], ["part", "agent"]] as const) {
      const full = objectId("mac-mini", "default", "morning-brief", "proof", proofLocalId(role, id));
      expect(parseObjectId(full)).toMatchObject({ kind: "proof", role, local: `${role}/${id}` });
    }
  });
  it("refuses what does not follow the grammar", () => {
    for (const bad of ["mac-mini/default/morning-brief/agent", "Mac/default/morning-brief/agent/a", "mac-mini/default/morning-brief/robot/a", "mac-mini/default/morning-brief/agent/a/b",
      "mac-mini/default/morning-brief/proof/channel", "mac-mini/default/morning-brief/proof/ready/x", "mac-mini/default/morning-brief/proof/other/x", "mac-mini/default/morning-brief/agent/../x", "mac-mini/morning-brief/agent/brief", "mac-mini/all/morning-brief/agent/brief", "mac-mini/a--b/morning-brief/agent/brief", 3])
      expect(parseObjectId(bad)).toBeNull();
  });
});

describe("todo steps", () => {
  it("are the step ids of chartToQuests", () => {
    for (const s of ["need-mind", "value-city", "part-agent", "part-bind-need-mind", "part-main", "ready-1", "signin-need-claude", "signin-need-telegram-pair", "signin-need-web-site-1"])
      expect(isTodoStep(s), s).toBe(true);
    for (const s of ["ready-0", "ready-x", "requires-x", "undo-agent", "part-", "rm -rf", "", 1]) expect(isTodoStep(s), String(s)).toBe(false);
  });
});

describe("checkSystem", () => {
  it("an object's summary, in English and French, is valid", () => {
    expect(checkSystem(edit(d => { d.releases[0].objects[0].summary = { en: "Writes the brief.", fr: "Écrit le point." }; }))).toEqual([]);
  });
  it("a release rolled up past an automation that never ran is valid: the check reads the same objects as rollUp", () => {
    const d = example(), r = d.releases[0];
    r.objects = [
      { ...r.objects.find((o: any) => o.kind === "proof" && !o.sync), health: "healthy" },
      { ...r.objects.find((o: any) => o.kind === "automation"), sync: "synced", health: "unknown" },
    ].map(({ reason, message, lastRepair, ...o }: any) => o);
    d.releases[0] = withAxes(r);
    d.spaces[0].health = d.releases[0].health;
    d.todo = []; d.totals = undefined;
    expect(d.releases[0].health).toBe("healthy");
    expect(checkSystem(d).filter((p: string) => p.includes("the worst of"))).toEqual([]);
  });
  it("the example of RFC 0004 §4 and an empty document are valid", () => {
    expect(checkSystem(example())).toEqual([]);
    expect(checkSystem(emptyDocument("m-x7k2p9", T))).toEqual([]);
    expect(emptyDocument("m-x7k2p9", T)).toMatchObject({ format: SYSTEM_FORMAT, repair: "auto", alert: { status: "none" }, releases: [], todo: [] });
  });
  it("lines end with their rule", () => {
    expect(checkSystem(edit(d => { d.format = "alta.map/1"; }))).toEqual(["format: alta.system/1 (system.format)"]);
  });
  it("system.format: not an object, the wrong format, a field of the wrong shape", () => {
    expect(rules(null)).toEqual(["system.format"]);
    expect(rules([])).toEqual(["system.format"]);
    expect(rules(edit(d => { d.at = "yesterday"; }))).toEqual(["system.format"]);
    expect(rules(edit(d => { d.releases[0].revision = 0; }))).toContain("system.format");
    expect(rules(edit(d => { d.releases[0].version = "one"; }))).toEqual(["system.format"]);
    expect(rules(edit(d => { d.releases[0].observedRevision = 3; }))).toEqual(["system.format"]);
    expect(rules(edit(d => { d.releases[0].objects[0].title = { en: "Brief" }; }))).toEqual(["system.format"]);
    expect(rules(edit(d => { d.releases[0].objects[0].summary = { en: "Writes the brief." }; }))).toEqual(["system.format"]);
    expect(rules(edit(d => { d.releases[0].objects[0].summary = "Writes the brief."; }))).toEqual(["system.format"]);
    expect(rules(edit(d => { d.releases[0].objects[2].message = "x".repeat(201); }))).toEqual(["system.format"]);
    expect(rules(edit(d => { d.releases[0].objects[2].message = "two\nlines"; }))).toEqual(["system.format"]);
    expect(rules(edit(d => { d.releases[0].objects[1].wanted = { cron: "0 8 * * *" }; d.releases[0].objects[1].sync = "out-of-sync"; d.releases[0].sync = "out-of-sync"; d.spaces[0].sync = "out-of-sync"; }))).toEqual(["system.format"]);
    expect(rules(edit(d => { d.todo = undefined; }))).toEqual(["system.format"]);
  });
  it("system.key: an unknown key, at any level", () => {
    expect(rules(edit(d => { d.extra = 1; }))).toEqual(["system.key"]);
    expect(rules(edit(d => { d.releases[0].values = {}; }))).toEqual(["system.key"]);
    expect(rules(edit(d => { d.releases[0].objects[0].model = "x"; }))).toEqual(["system.key"]);
    expect(rules(edit(d => { d.releases[0].objects[1].lastRun.output = "x"; }))).toEqual(["system.key"]);
    expect(rules(edit(d => { d.todo[0].title.de = "x"; }))).toEqual(["system.key"]);
    expect(rules(edit(d => { d.releases[0].objects[0].summary = { en: "Writes.", fr: "Écrit.", de: "x" }; }))).toEqual(["system.key"]);
    expect(rules(edit(d => { d.outside = [{ kind: "agent", id: "scratch", path: "/x" }]; }))).toEqual(["system.key"]);
  });
  it("system.status: a status outside the closed lists, and a release that is not the worst of its objects'", () => {
    expect(rules(edit(d => { d.repair = "off"; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.releases[0].objects[0].health = "Drifted"; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.releases[0].objects[0].sync = "drift"; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.releases[0].objects[0].kind = "robot"; }))).toContain("system.status");
    expect(rules(edit(d => { d.releases[0].objects[2].reason = "Whatever"; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.releases[0].objects[1].lastRun.ok = "maybe"; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.releases[0].objects[2].lastRepair = { at: T, repair: "reconnect-channel", kind: "rm", result: "ran" }; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.releases[0].objects[2].lastRepair = { at: T, repair: "reconnect-channel", kind: "channel.reconnect", result: "maybe" }; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.todo[0].needs = "time"; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.todo[0].why = "Whatever"; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.outside = [{ kind: "connection", id: "x" }]; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.releases[0].health = "healthy"; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.releases[0].sync = "unknown"; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.releases[0].observedRevision = 2; }))).toEqual([]); // degraded stays the worst
  });
  it("system.status: sync on every object but an alive, ready or installed proof", () => {
    expect(rules(edit(d => { delete d.releases[0].objects[0].sync; }))).toEqual(["system.status"]);
    expect(rules(edit(d => { d.releases[0].objects[2].sync = "synced"; }))).toEqual(["system.status"]);
    expect(rules(edit(d => {
      d.releases[0].objects.push({ kind: "proof", id: "mac-mini/default/morning-brief/proof/part/agent", title: { en: "The agent", fr: "L'agent" }, sync: "out-of-sync", health: "healthy", reason: "PartDrift", since: T });
      d.releases[0].sync = "out-of-sync"; d.spaces[0].sync = "out-of-sync";
    }))).toEqual([]);
    expect(rules(edit(d => {
      d.releases[0].objects.push({ kind: "proof", id: "mac-mini/default/morning-brief/proof/part/agent", title: { en: "The agent", fr: "L'agent" }, health: "healthy", since: T });
    }))).toEqual(["system.status"]);
  });
  it("system.id: the machine's name, an id of the wrong grammar, of another release or kind, twice", () => {
    expect(rules(edit(d => { d.target = "Mac Mini"; }))).toEqual(["system.id"]);
    expect(rules(edit(d => { d.releases[0].objects[0].id = "brief"; }))).toEqual(["system.id"]);
    expect(rules(edit(d => { d.releases[0].objects[0].id = "studio/default/morning-brief/agent/brief"; }))).toEqual(["system.id"]);
    expect(rules(edit(d => { d.releases[0].objects[0].id = "mac-mini/default/other-chart/agent/brief"; }))).toEqual(["system.id"]);
    expect(rules(edit(d => { d.releases[0].objects[0].id = "mac-mini/default/morning-brief/skill/brief"; }))).toEqual(["system.id"]);
    expect(rules(edit(d => { d.releases[0].objects[1].id = d.releases[0].objects[0].id; d.releases[0].objects[1].kind = "agent"; delete d.releases[0].objects[1].lastRun; delete d.releases[0].objects[1].wanted; delete d.releases[0].objects[1].seen; }))).toEqual(["system.id"]);
    expect(rules(edit(d => { d.releases.push(structuredClone(d.releases[0])); }))).toEqual(expect.arrayContaining(["system.id"]));
  });
  it("system.todo-step: a step that is not a generated step id, or twice", () => {
    expect(rules(edit(d => { d.todo[0].step = "run-anything"; }))).toEqual(["system.todo-step"]);
    expect(rules(edit(d => { d.todo.push(structuredClone(d.todo[0])); }))).toEqual(["system.todo-step"]);
  });
  it("system.diff: wanted and seen differ on a synced object", () => {
    expect(rules(edit(d => { d.releases[0].objects[1].seen = "off"; }))).toEqual(["system.diff"]);
    expect(rules(edit(d => { const o = d.releases[0].objects[1]; o.seen = "off"; o.sync = "out-of-sync"; o.reason = "ObjectModified"; d.releases[0].sync = "out-of-sync"; d.spaces[0].sync = "out-of-sync"; }))).toEqual([]);
  });
  it("outside: what runs outside any chart, with no state", () => {
    expect(checkSystem(edit(d => { d.outside = [{ kind: "agent", id: "scratch", name: "Scratch" }, { kind: "automation", id: "job-1" }]; }))).toEqual([]);
    expect(rules(edit(d => { d.outside = [{ kind: "agent", id: "scratch", health: "healthy" }]; }))).toEqual(["system.key"]);
  });
});
