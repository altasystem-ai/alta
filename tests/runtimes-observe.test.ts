// The verb `observe` and the owner label (docs/standards/alta-runtime-0.1.md §3.2): the closed answer
// (core/runtimes/observe.ts), the dispatcher (server/runtimes/index.mjs `observe`: an adapter without the verb answers
// "unknown"), the owner label the server gives in RenderInput and automation.set, and the conformance of every adapter
// of runtimes/ (runtimes/conformance/expect.json `observe`). Everything runs in a temporary home with the fakes of
// tests/fakes (ALTA_SANDBOX=1); the adapters' `observe` only reads.
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { closeObserve, observeConformance, observeProblems, UNKNOWN_OBSERVE } from "../core/runtimes/observe";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "world-runtimes-observe-"));
Object.assign(process.env, sandboxEnv(home));
const R = await import("../server/runtimes/index.mjs" as any);
const { renderInput, automationOwner } = await import("../server/runtimes/render-input.mjs" as any);
const state = join(home, ".local/state/alta");
const expectFile = JSON.parse(readFileSync(join(ROOT, "runtimes/conformance/expect.json"), "utf8"));

const owner = { chart: "clock", revision: 2 };
const good = {
  agents: [{ agent: "clock", owner, present: true }, { agent: "by-hand", present: true }],
  automations: [{ key: "clock-daily", agent: "clock", owner, state: "off", lastRun: { at: "2026-12-07T08:00:00Z", ok: "unknown" }, next: "2026-12-08T08:00:00+01:00" }],
  skills: "unknown",
};

afterEach(() => { for (const id of ["obs", "obs-none", "obs-throws", "obs-bad"]) R.adapters().delete(id); });

describe("the closed answer (core/runtimes/observe.ts)", () => {
  it("a list or \"unknown\" for each kind, and no other key", () => {
    expect(observeProblems(good)).toEqual([]);
    expect(observeProblems(UNKNOWN_OBSERVE)).toEqual([]);
    expect(observeProblems({ agents: [], automations: [], skills: [{ id: "weather", present: true, version: "1.2.0" }] })).toEqual([]);
    expect(observeProblems({ ...good, models: [] }).map(p => p.id)).toEqual(["observe.key"]);
    expect(observeProblems({ agents: [], automations: [] }).map(p => p.at)).toEqual(["skills"]);
    expect(observeProblems(null).map(p => p.id)).toEqual(["observe.shape"]);
  });
  it("no model, account or text: a key outside the item's list, a name that is a text", () => {
    expect(observeProblems({ ...good, agents: [{ agent: "clock", present: true, model: "some-model" }] }).map(p => p.at)).toEqual(["agents[0].model"]);
    expect(observeProblems({ ...good, agents: [{ agent: "a whole\nline of a file", present: true }] }).map(p => p.at)).toEqual(["agents[0].agent"]);
  });
  it("the owner label is { chart, revision }; dates are ISO with a zone; one entry per object", () => {
    const bad = (x: object) => observeProblems({ ...good, ...x }).map(p => `${p.id} ${p.at}`);
    expect(bad({ agents: [{ agent: "clock", owner: { chart: "Clock", revision: 0 }, present: true }] })).toEqual(["observe.owner agents[0].owner.chart", "observe.owner agents[0].owner.revision"]);
    expect(bad({ agents: [{ agent: "clock", owner: { chart: "clock", revision: 1, by: "me" }, present: true }] })).toEqual(["observe.key agents[0].owner.by"]);
    expect(bad({ automations: [{ key: "k", state: "maybe", lastRun: { at: "yesterday", ok: 1 }, next: "2026-12-08" }] }))
      .toEqual(["observe.shape automations[0].state", "observe.date automations[0].lastRun.at", "observe.shape automations[0].lastRun.ok", "observe.date automations[0].next"]);
    expect(bad({ agents: [{ agent: "clock", present: true }, { agent: "clock", present: false }] })).toEqual(["observe.duplicate agents[1]"]);
    // The same key under two agents is two objects.
    expect(bad({ automations: [{ key: "k", agent: "a", state: "on" }, { key: "k", agent: "b", state: "on" }] })).toEqual([]);
  });
  it("closeObserve: a list that cannot be believed becomes \"unknown\", the others are kept, other keys dropped", () => {
    expect(closeObserve(good)).toEqual(good);
    expect(closeObserve({ ...good, agents: [{ agent: "clock" }], extra: 1 })).toEqual({ ...good, agents: "unknown" });
    expect(closeObserve({ automations: [] })).toEqual({ agents: "unknown", automations: [], skills: "unknown" });
    expect(closeObserve("nothing")).toEqual(UNKNOWN_OBSERVE);
  });
  it("observeConformance: closed, the same twice, nothing private", () => {
    expect(observeConformance(good, structuredClone(good), ["some-model-id"])).toEqual([]);
    expect(observeConformance(good, { ...good, skills: [] }).map(p => p.id)).toEqual(["observe.stable"]);
    expect(observeConformance({ ...good, agents: [{ agent: "some-model-id", present: true }] }, { ...good, agents: [{ agent: "some-model-id", present: true }] }, ["some-model-id"]).map(p => p.id)).toEqual(["observe.private"]);
  });
});

describe("the dispatcher's observe (server/runtimes/index.mjs)", () => {
  it("an adapter without the verb answers \"unknown\" everywhere", async () => {
    R.adapters().set("obs-none", { manifest: { id: "obs-none" }, verbs: { describe: () => ({}) } });
    expect(await R.observe("obs-none")).toEqual(UNKNOWN_OBSERVE);
  });
  it("an adapter that fails cannot tell: \"unknown\"; a list of the wrong shape: that list \"unknown\"", async () => {
    R.adapters().set("obs-throws", { manifest: { id: "obs-throws" }, verbs: { observe: () => { throw new Error("down"); } } });
    expect(await R.observe("obs-throws")).toEqual(UNKNOWN_OBSERVE);
    R.adapters().set("obs-bad", { manifest: { id: "obs-bad" }, verbs: { observe: async () => ({ ...good, skills: [{ id: "x" }], model: "m" }) } });
    expect(await R.observe("obs-bad")).toEqual({ ...good, skills: "unknown" });
  });
  it("asks for everything with {}, never filtered by chart; this machine only", async () => {
    const seen: any[] = [];
    R.adapters().set("obs", { manifest: { id: "obs" }, verbs: { observe: (input: any, ctx: any) => { seen.push({ input, target: ctx.target }); return good; } } });
    expect(await R.observe("obs", { chart: "clock" })).toEqual(good);
    expect(seen).toEqual([{ input: {}, target: "local" }]);
    await expect(R.observe("obs", { target: "studio-mini" })).rejects.toThrow(/this machine only/);
  });
  it("every adapter of runtimes/ is conformant: closed, the same twice, \"unknown\" when it lacks the verb", async () => {
    const ids = [...R.adapters().keys()];
    expect(ids).toContain("openclaw");
    for (const id of ids) {
      if (!R.answers(id, "observe", "check")) { expect(await R.observe(id), id).toEqual(UNKNOWN_OBSERVE); continue; }
      const a = await R.call(id, "observe", {}, "check"), b = await R.call(id, "observe", {}, "check");
      expect(observeConformance(a, b), id).toEqual([]);
      expect(await R.observe(id), id).toEqual(a);
    }
  });
});

/** A release record of a conformance chart, at a given revision. */
function installConformance(c: string, revision: number) {
  mkdirSync(join(state, "charts", c), { recursive: true });
  writeFileSync(join(state, "charts", c, "release.json"), JSON.stringify({ chart: c, version: "0.1.0", revision, digest: "0".repeat(64), values: {}, render: { timezone: "UTC" },
    installedAt: "2026-12-07T00:00:00Z", conditions: {}, folder: join(ROOT, "runtimes/conformance", c) }));
}

/**
 * A fake runtime that keeps the owner label the server gives (agent.render, automation.set) and answers observe from
 * what it holds: the shape an adapter of 4b and 4c follows, run against expect.json.
 */
function labelling() {
  const agents = new Map<string, any>(), automations = new Map<string, any>();
  const verbs = {
    "agent.render": { apply: (i: any) => {
      agents.set(i.agent, { agent: i.agent, owner: i.owner, present: true });
      for (const a of i.automations ?? []) automations.set(a.key, { key: a.key, agent: i.agent, owner: i.owner, state: "off" });
      return { ok: true };
    } },
    "automation.set": { apply: (i: any) => { automations.set(i.key, { key: i.key, agent: i.agent, owner: i.owner, state: i.state === "on" ? "on" : "off" }); return { ok: true }; } },
    observe: () => ({ agents: [...agents.values()], automations: [...automations.values()], skills: "unknown" }),
  };
  return { manifest: { id: "obs" }, verbs };
}

describe("the owner label: given by the server, kept by the adapter, returned by observe", () => {
  it("RenderInput and automation.set carry { chart, revision } of the release", () => {
    installConformance("clock", 3);
    expect(renderInput({ chart: "clock", agent: "clock" }).owner).toEqual({ chart: "clock", revision: 3 });
    expect(automationOwner("clock-daily")).toEqual({ chart: "clock", agent: "clock", owner: { chart: "clock", revision: 3 } });
  });
  it("after each conformance chart is rendered, observe shows what expect.json says, with its label", async () => {
    R.adapters().set("obs", labelling());
    const forbidden: string[] = [];
    for (const [c, want] of Object.entries<any>(expectFile.observe.after)) {
      installConformance(c, 2);
      const chart = chartAt(join(ROOT, "runtimes/conformance", c, "chart.json"));
      for (const a of chart.agents) {
        const input = renderInput({ chart: c, agent: a.id });
        expect(input.error, `${c}/${a.id}`).toBeUndefined();
        for (const f of input.files) forbidden.push(...f.text.split("\n").map((l: string) => l.trim()).filter((l: string) => l.length > 24));
        if (input.model) forbidden.push(input.model);
        expect((await R.call("obs", "agent.render", input, "apply")).ok).toBe(true);
      }
      const seen = await R.observe("obs");
      for (const id of want.agents) expect(seen.agents, `${c}: agent ${id}`).toContainEqual({ agent: id, owner: { chart: c, revision: 2 }, present: true });
      for (const key of want.automations) expect(seen.automations.find((x: any) => x.key === key)?.owner, `${c}: automation ${key}`).toEqual({ chart: c, revision: 2 });
    }
    const a = await R.call("obs", "observe", {}, "check"), b = await R.call("obs", "observe", {}, "check");
    expect(forbidden.length).toBeGreaterThan(0);
    expect(observeConformance(a, b, forbidden)).toEqual([]);
  });
});
