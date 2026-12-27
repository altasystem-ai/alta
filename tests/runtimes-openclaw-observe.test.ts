// The OpenClaw adapter's owner labels and its verb `observe` (docs/standards/alta-runtime-0.1.md §3.2,
// runtimes/openclaw/README.md): the label the server gives is written by agent.render (the agent and its automations),
// automation.set and a chart's skill install, kept in <OpenClaw home>/alta-owners.json, and returned by observe beside
// everything OpenClaw holds. Everything runs in a temporary home with the fake OpenClaw (tests/fakes, ALTA_SANDBOX=1):
// nothing touches the real ~/.openclaw.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { observeConformance, observeProblems } from "../core/runtimes/observe";
import { installPlan } from "../core/charts/plan";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const home = mkdtempSync(join(tmpdir(), "world-openclaw-observe-"));
Object.assign(process.env, sandboxEnv(home));
const R = await import("../server/runtimes/index.mjs" as any);
const { renderInput } = await import("../server/runtimes/render-input.mjs" as any);
const skillInstall = (await import("../server/exec/skill-install.mjs" as any)).default;
const state = join(home, ".local/state/alta");
const labels = join(home, ".openclaw", "alta-owners.json");
const expectFile = JSON.parse(readFileSync(join(ROOT, "runtimes/conformance/expect.json"), "utf8"));
const call = (verb: string, input: any, mode: string) => R.call("openclaw", verb, input, mode, { log: () => {} });

function install(c: string, revision: number) {
  mkdirSync(join(state, "charts", c), { recursive: true });
  writeFileSync(join(state, "charts", c, "release.json"), JSON.stringify({ chart: c, version: "0.1.0", revision, digest: "0".repeat(64), values: {}, render: { timezone: "UTC" },
    installedAt: "2026-12-07T00:00:00Z", conditions: {}, folder: join(ROOT, "runtimes/conformance", c) }));
}

describe("observe on OpenClaw: what it holds, from a chart or not", () => {
  it("before any chart: OpenClaw's own agents and jobs, no label, the closed answer, the same twice", async () => {
    const a = await call("observe", {}, "check"), b = await call("observe", {}, "check");
    expect(observeProblems(a)).toEqual([]);
    expect(observeConformance(a, b)).toEqual([]);
    expect(a.agents.map((x: any) => x.agent)).toEqual(["architect", "guardian", "main", "operator", "reviewer"]);
    expect(a.agents.every((x: any) => x.present === true && !x.owner)).toBe(true);
    expect(a.automations).toEqual([{ key: "briefing.morning", state: "off" }, { key: "sunrise.daily", state: "on" }]);
    expect(a.skills).toEqual([]);
    expect(existsSync(labels)).toBe(false);
  });

  it("costs nothing: read-only commands of OpenClaw (the skills of main and of each other agent), nothing written", async () => {
    const before = calls(home).length;
    await call("observe", {}, "check");
    const got = calls(home).slice(before);
    const ran = got.map(c => c.argv.slice(0, 2).join(" ")).sort();
    // The fake has five agents: main's skills, then each other agent's own.
    expect(ran).toEqual(["agents list", "cron list", ...Array(5).fill("skills list")]);
    expect(got.filter(c => c.argv[0] === "skills").map(c => c.argv[c.argv.indexOf("--agent") + 1]).sort()).toEqual(["architect", "guardian", "main", "operator", "reviewer"]);
    expect(existsSync(labels)).toBe(false);
  });

  it("after each conformance chart is rendered: expect.json observe.after, with the chart's label; nothing private", async () => {
    const forbidden: string[] = [];
    for (const [c, want] of Object.entries<any>(expectFile.observe.after)) {
      install(c, 2);
      const chart = chartAt(join(ROOT, "runtimes/conformance", c, "chart.json"));
      for (const a of chart.agents) {
        const input = renderInput({ chart: c, agent: a.id });
        expect(input.error, `${c}/${a.id}`).toBeUndefined();
        for (const f of input.files) forbidden.push(...f.text.split("\n").map((l: string) => l.trim()).filter((l: string) => l.length > 24));
        if (input.model) forbidden.push(input.model);
        const card = await call("agent.render", input, "plan");
        expect(card.writes, "the card says the label is written").toContain("~/.openclaw/alta-owners.json (the owner label)");
        // The card the person agreed to is the one apply checks: the label does not change the plan.
        expect((await call("agent.render", { ...input, planIntegrity: card.planIntegrity }, "apply")).ok, `${c}/${a.id}`).toBe(true);
      }
      const seen = await R.observe("openclaw");
      for (const id of want.agents) expect(seen.agents, `${c}: agent ${id}`).toContainEqual({ agent: id, owner: { chart: c, revision: 2 }, present: true });
      for (const key of want.automations) {
        const job = seen.automations.find((x: any) => x.key === key);
        expect(job, `${c}: automation ${key}`).toMatchObject({ key, owner: { chart: c, revision: 2 }, state: "off" });
      }
    }
    const a = await call("observe", {}, "check"), b = await call("observe", {}, "check");
    expect(forbidden.length).toBeGreaterThan(0);
    expect(observeConformance(a, b, forbidden)).toEqual([]);
    // What no chart created stays listed, with no label: outside any chart.
    expect(a.agents.find((x: any) => x.agent === "operator")).toEqual({ agent: "operator", present: true });
    expect(a.automations.find((x: any) => x.key === "sunrise.daily")).toEqual({ key: "sunrise.daily", state: "on" });
    // The label is in OpenClaw's home, never in an agent's workspace.
    expect(JSON.parse(readFileSync(labels, "utf8")).agents.clock).toEqual({ chart: "clock", revision: 2 });
    const located = await call("locate", { agent: "clock" }, "check");
    expect(located.files.map((f: any) => f.path).some((p: string) => p.includes("owner"))).toBe(false);
  });

  it("automation.set writes the label the server gives: a new revision", async () => {
    install("clock", 3);
    expect((await call("automation.set", { chart: "clock", agent: "clock", key: "clock-daily", state: "on", owner: { chart: "clock", revision: 3 } }, "apply")).ok).toBe(true);
    const job = (await R.observe("openclaw")).automations.find((x: any) => x.key === "clock-daily");
    expect(job).toMatchObject({ key: "clock-daily", agent: "clock", owner: { chart: "clock", revision: 3 }, state: "on" });
    // Without an owner, the step changes nothing of the label.
    expect((await call("automation.set", { chart: "clock", agent: "clock", key: "clock-daily", state: "off" }, "apply")).ok).toBe(true);
    expect((await R.observe("openclaw")).automations.find((x: any) => x.key === "clock-daily")).toMatchObject({ owner: { chart: "clock", revision: 3 }, state: "off" });
  });

  it("a chart's part skill.install names its chart in the step (the server adds its label from there)", () => {
    const chart = { schema: "alta.chart/engine", id: "weather", version: "0.1.0", kind: "skill", title: { en: "W", fr: "W" },
      skills: [{ id: "weather" }], parts: [{ id: "skill", do: "skill.install", args: { ref: "@you/weather" } }] } as any;
    expect(installPlan(chart).install.steps.find(s => s.id === "part-skill")?.run).toEqual({ do: "skill.install", args: { ref: "@you/weather", chart: "weather" } });
  });

  it("a skill a chart's part installs carries that chart's label; one installed by hand has none", async () => {
    install("hello", 4);
    const r = await skillInstall.run({ ref: "@alta/weather", chart: "hello" }, { log: () => {} });
    expect(r.ok).toBe(true);
    expect((await skillInstall.run({ ref: "@someone/by-hand" }, { log: () => {} })).ok).toBe(true);
    const skills = (await R.observe("openclaw")).skills;
    expect(skills).toContainEqual({ id: "weather", owner: { chart: "hello", revision: 4 }, present: true });
    expect(skills).toContainEqual({ id: "by-hand", present: true });
    // Gone from OpenClaw (its folder deleted by hand): still listed, not present.
    writeFileSync(join(home, ".fake-openclaw-skills.json"), JSON.stringify(["by-hand"]));
    expect((await R.observe("openclaw")).skills).toContainEqual({ id: "weather", owner: { chart: "hello", revision: 4 }, present: false });
  });

  it("agent.remove takes the agent's label away; an agent gone from OpenClaw with its label is not present", async () => {
    expect((await call("agent.remove", { chart: "hello", agent: "hello" }, "apply")).ok).toBe(true);
    expect((await R.observe("openclaw")).agents.find((x: any) => x.agent === "hello")).toBeUndefined();
    // drill's runner deleted by hand in OpenClaw: its label stays, present false.
    const f = join(home, ".fake-openclaw-agents.json"), n = JSON.parse(readFileSync(f, "utf8"));
    delete n.__added.runner; writeFileSync(f, JSON.stringify(n));
    expect((await R.observe("openclaw")).agents).toContainEqual({ agent: "runner", owner: { chart: "drill", revision: 2 }, present: false });
  });

  it("the last run and the next one, from OpenClaw's job state", async () => {
    const f = join(home, ".fake-openclaw-cron.json"), jobs = JSON.parse(readFileSync(f, "utf8"));
    const saved = structuredClone(jobs);
    jobs.find((j: any) => j.declarationKey === "sunrise.daily").state = { lastRunAtMs: Date.UTC(2026, 11, 7, 6), lastRunStatus: "error", nextRunAtMs: Date.UTC(2026, 11, 8, 6), model: "secret-model-x" };
    jobs.find((j: any) => j.declarationKey === "briefing.morning").state = { lastRunAtMs: Date.UTC(2026, 11, 6, 7), lastRunStatus: "skipped", nextRunAtMs: Date.UTC(2026, 11, 8, 7) };
    writeFileSync(f, JSON.stringify(jobs));
    const seen = await call("observe", {}, "check");
    expect(seen.automations.find((x: any) => x.key === "sunrise.daily")).toEqual({ key: "sunrise.daily", state: "on", lastRun: { at: "2026-12-07T06:00:00.000Z", ok: false }, next: "2026-12-08T06:00:00.000Z" });
    // A job that is off has no next run; a skipped run is "unknown".
    expect(seen.automations.find((x: any) => x.key === "briefing.morning")).toEqual({ key: "briefing.morning", state: "off", lastRun: { at: "2026-12-06T07:00:00.000Z", ok: "unknown" } });
    expect(observeConformance(seen, await call("observe", {}, "check"), ["secret-model-x"])).toEqual([]);
    writeFileSync(f, JSON.stringify(saved));
  });

  it("a trigger that failed, or a run the usage limit stopped, then a good look: the last run; an agent's failed run stays failed", async () => {
    const src = join(home, ".fake-openclaw-cron.json"), saved = readFileSync(src, "utf8");
    const at = Date.UTC(2026, 11, 12, 5), look = at + 3600_000;
    const last = async (state: any) => {
      const jobs = JSON.parse(readFileSync(src, "utf8"));
      Object.assign(jobs.find((j: any) => j.declarationKey === "sunrise.daily"), { trigger: { script: "x" }, state: { lastRunAtMs: at, lastDurationMs: 160, lastRunStatus: "error", lastTriggerEvalAtMs: look, ...state } });
      writeFileSync(src, JSON.stringify(jobs));
      return (await R.observe("openclaw")).automations.find((x: any) => x.key === "sunrise.daily").lastRun;
    };
    const denied = "cron trigger evaluation failed (internal_error): Error: exec denied";
    expect(await last({ consecutiveErrors: 0, lastError: denied })).toEqual({ at: new Date(look).toISOString(), ok: true });
    expect(await last({ consecutiveErrors: 3, lastError: denied })).toEqual({ at: new Date(at).toISOString(), ok: false });
    expect(await last({ consecutiveErrors: 0, lastError: "the model did not answer" })).toEqual({ at: new Date(at).toISOString(), ok: false });
    // OpenClaw's Mac app did not hand over the credentials in time: over once the trigger looked well, not before.
    const silent = "The client credential owner did not reply; retry through the matching OpenClaw app.";
    expect(await last({ consecutiveErrors: 0, lastError: silent })).toEqual({ at: new Date(look).toISOString(), ok: true });
    expect(await last({ consecutiveErrors: 1, lastError: silent })).toEqual({ at: new Date(at).toISOString(), ok: false });
    // The account's usage limit stopped the run: not the job's failure once the trigger looked well since.
    expect(await last({ consecutiveErrors: 0, lastError: "You've hit your limit · resets 6:10pm" })).toEqual({ at: new Date(look).toISOString(), ok: true });
    expect(await last({ consecutiveErrors: 0, lastError: "Claude usage limit reached" })).toEqual({ at: new Date(look).toISOString(), ok: true });
    expect(await last({ consecutiveErrors: 0, lastError: "You've hit your limit", lastTriggerEvalAtMs: at + 10 })).toEqual({ at: new Date(at).toISOString(), ok: false });
    writeFileSync(src, saved);
  });

  it("\"unknown\" where OpenClaw cannot tell: a command that fails, a labels file that cannot be read", async () => {
    process.env.FAKE_OPENCLAW_FAIL = "cron";
    try {
      const seen = await R.observe("openclaw");
      expect(seen.automations).toBe("unknown");
      expect(Array.isArray(seen.agents) && Array.isArray(seen.skills)).toBe(true);
    } finally { delete process.env.FAKE_OPENCLAW_FAIL; }
    const kept = readFileSync(labels, "utf8");
    writeFileSync(labels, "{ not json");
    expect(await R.observe("openclaw")).toEqual({ agents: "unknown", automations: "unknown", skills: "unknown" });
    writeFileSync(labels, JSON.stringify({ agents: { clock: { chart: "clock", revision: 0 } } }));
    expect(await R.observe("openclaw")).toEqual({ agents: "unknown", automations: "unknown", skills: "unknown" });
    // The next render writes it again.
    install("clock", 5);
    expect((await call("agent.render", renderInput({ chart: "clock", agent: "clock" }), "apply")).ok).toBe(true);
    expect((await R.observe("openclaw")).agents).toContainEqual({ agent: "clock", owner: { chart: "clock", revision: 5 }, present: true });
    writeFileSync(labels, kept);
  });

  it("the undo of agent.create takes the label away; the real ~/.openclaw is never touched", async () => {
    install("hello", 6);
    const input = renderInput({ chart: "hello", agent: "hello" });
    const done = await call("agent.render", input, "apply");
    expect(done.ok).toBe(true);
    expect(JSON.parse(readFileSync(labels, "utf8")).agents.hello).toEqual({ chart: "hello", revision: 6 });
    expect((await call("agent.render", { ...input, result: done, kept: null }, "undo")).ok).toBe(true);
    expect(JSON.parse(readFileSync(labels, "utf8")).agents.hello).toBeUndefined();
    expect(labels.startsWith(home)).toBe(true);
  });
});
