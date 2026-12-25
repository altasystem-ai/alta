// The automations a project chart declares (RFC 0047): the format (its agent a role of the space, a part that creates
// each), the plan (the runtime name `<space>--<project>--<key>`, the instance on each step), then the whole life of
// one on the fake OpenClaw, through the server's own install and remove quests: made on with the chart's owner label,
// the project's folder and context before its message; read by the machine's document and the project's list; written
// again when the context or the title of the project changes; its role kept; taken away with the instance. In a
// temporary home with ALTA_SANDBOX=1.
import { cpSync, existsSync, mkdirSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { chartProjectProblems } from "../core/projects/chart";
import { checkChart, type Chart } from "../core/charts/chart";
import { installPlan } from "../core/charts/plan";
import { chartQuestUid } from "../core/quests/from-chart";
import { runtimeName } from "../core/spaces/spaces";
import { readChartFolder } from "../packages/sdk/src/node";
import { readJson, writeShape, writtenAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const EXAMPLE = join(ROOT, "examples/chart-module/project-review");
const json = (f: string) => readJson(f);
const CHART = (): Chart => json(join(EXAMPLE, "chart.json"));
/** The chart as its author writes it, the engine's extension changed. */
const engine = (c: any, f: (e: any) => void) => { f(c.extensions["ai.altasystem.engine"]); return c; };
const edit = (f: (d: any) => void): Chart => { const d: any = CHART(); f(d); return d; };

const CHARTS = mkdtempSync(join(tmpdir(), "alta-charts-"));
const REVIEW = join(CHARTS, "project-review");
cpSync(EXAMPLE, REVIEW, { recursive: true });
// It spends nothing here, so that the guard may put it back by itself.
writeFileSync(join(REVIEW, "chart.json"), JSON.stringify(engine(writtenAt(EXAMPLE), e => { e.automations["weekly-review"].spends = "none"; }), null, 2));
const env = sandboxEnv(undefined, { ALTA_CHARTS: CHARTS });
Object.assign(process.env, env);
const HOME = realpathSync(env.ALTA_USER_HOME);
const state = (...p: string[]) => join(HOME, ".local/state/alta", ...p);
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const KEY = "atelier--site--weekly-review";

describe("the format", () => {
  const rules = (c: Chart) => chartProjectProblems(c as never).map(p => `${p.rule} ${p.field}`);

  it("the example passes: an automation run by a role of the space, made by a part", () => {
    expect(checkChart(CHART(), { files: readChartFolder(EXAMPLE), folder: "project-review" } as never)).toEqual([]);
    expect(rules(CHART())).toEqual([]);
  });

  it("its agent is a role listed in space.requires; a part creates it; nothing of one runtime starts it", () => {
    expect(rules(edit(d => { d.automations[0].agent = "main"; }))).toEqual(["chart.project-scope automations[0].agent"]);
    expect(rules(edit(d => { d.automations[0].agent = "role:cto"; }))).toEqual(["chart.project-scope automations[0].agent"]);
    expect(rules(edit(d => { d.parts = []; }))).toEqual(["chart.project-scope automations[0]"]);
    expect(rules(edit(d => { d.automations[0]["x-openclaw"] = { trigger: "t.mjs" }; }))).toEqual(["chart.project-scope automations[0].x-openclaw"]);
    expect(rules(edit(d => { d.agents = [{ id: "writer" }]; }))).toEqual(["chart.project-scope agents"]);
    // Outside a project a role is no agent of a chart.
    const problems = checkChart(edit(d => { d.space = { scope: "space", requires: ["lead"] }; }), {} as never).map(String);
    expect(problems.some(p => /automations\[0\]\.agent.*\(chart\.automation\)/.test(p))).toBe(true);
  });

  it("is named <space>--<project>--<key> in the runtime, `default` said too", () => {
    expect(runtimeName("atelier@site", "weekly-review")).toBe(KEY);
    expect(runtimeName("default@site", "weekly-review")).toBe("default--site--weekly-review");
  });

  it("the plan: the step, its proof, its removal and its retirement name the automation and the instance", () => {
    const inst = { chart: "project-review", space: "atelier", project: "site" };
    const plan = installPlan(CHART(), { values: {}, space: "atelier", project: "site" } as never) as any;
    const step = plan.install.steps.find((s: any) => s.id === "part-review");
    expect(step.run).toEqual({ do: "automation.enable", args: { key: KEY, ...inst } });
    expect(JSON.stringify(step.check)).toContain(`"key":"${KEY}"`);
    const undo = plan.remove.steps.find((s: any) => s.id === "undo-review");
    expect(undo).toMatchObject({ title: { en: "Remove: Weekly review", fr: "Retirer : Point de la semaine" }, run: { do: "automation.disable", args: { key: KEY, ...inst } } });
    // In a space the same part keeps its one argument.
    const lead = json(join(ROOT, "modules/team-lead/chart.json"));
    const own = installPlan(lead, { values: { "report-day": "monday" }, space: "atelier" }).install.steps.find((s: any) => s.id === "part-auto-report-monday") as any;
    expect(own.run.args).toEqual({ key: "atelier--report-monday" });
  });
});

describe("one installed in a project, on the fake runtime", () => {
  let R: any, G: any, D: any, RT: any, AU: any, ST: any, P: any, engine: any, partTag: any, ended: Promise<unknown> = Promise.resolve();
  const site = join(HOME, "code/site"), scope = "atelier@site";
  const jobs = async () => (await RT.call("openclaw", "automation.list", {}, "apply")).automations;
  const job = async () => (await jobs()).find((a: any) => a.key === KEY);
  const refusal = async (f: () => unknown) => { try { await f(); return "ok"; } catch (e: any) { return `${e.status} ${e.body?.reason ?? e.body?.error ?? e.message}`; } };
  const quest = async (what = "install") => {
    const { g } = await G.quests({ install: [`atelier/project-review@site`] });
    return g.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === chartQuestUid("project-review", "atelier", what as any, undefined, "site"));
  };
  const runStep = async (q: any, id: string) => {
    const step = q.steps.find((s: any) => s.id === id);
    expect(step, `${q?.uid}/${id} of ${q?.steps.map((s: any) => s.id)}`).toBeDefined();
    const p = await engine.planStep(step, {}, {}, { tag: partTag(q, step) }).catch((e: any) => { throw new Error(`${id}: ${JSON.stringify(e.body ?? e.message)}`); });
    const r = await engine.run(p.planId, { agree: true, wait: true });
    expect(r, JSON.stringify(r)).toMatchObject({ state: "ok" });
    await ended;
    return p;
  };

  beforeAll(async () => {
    mkdirSync(join(site, ".git"), { recursive: true });
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "m-test01"\n`);
    writeFileSync(join(HOME, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: [
      { id: "default", title: "This machine", createdAt: "2026-12-14T01:00:00Z" },
      { id: "atelier", title: "Atelier", createdAt: "2026-12-14T01:00:00Z",
        projects: [{ id: "site", title: "Site", path: site, createdAt: "2026-12-14T11:00:00Z", context: { instructions: "Prices come from the price list." } }] }] }));
    R = await import("../server/lib/releases.mjs" as any);
    G = await import("../server/game.mjs" as any);
    D = await import("../server/system/document.mjs" as any);
    RT = await import("../server/runtimes/index.mjs" as any);
    AU = await import("../server/automations/index.mjs" as any);
    ST = await import("../server/spaces/store.mjs" as any);
    P = await import("../server/runtimes/render-input.mjs" as any);
    const C = await import("../server/charts/conditions.mjs" as any);
    partTag = C.partTag;
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    engine = createEngine({ caps: { install: true }, host: mac, onStart: (r: any) => C.partStarted(r.tag), onEnd: (r: any) => { if (r.tag) ended = C.partEnded(r.tag, r); } });
  }, 60000);

  it("is not installed while nobody holds its role", async () => {
    expect(await refusal(() => R.consent({ id: "project-review", space: scope }, mac))).toBe("409 RoleMissing");
  });

  it("its step makes it, on: the holder of the role runs it, in the project's folder with its context; the chart owns it", async () => {
    // The space's lead: a team chart installed there, its agent `director`.
    const folder = join(CHARTS, "lead-of-atelier");
    mkdirSync(folder);
    writeShape(folder, { id: "lead-of-atelier", version: "1.0.0", kind: "agent", title: { en: "Lead", fr: "Responsable" }, summary: { en: "Leads.", fr: "Dirige." },
      author: "someone", license: "MIT", price: "free", origin: "community", support: { platforms: [{ os: "macos" }] }, capabilities: ["install"], space: { scope: "space", roles: { lead: "director" } },
      agents: [{ id: "director", name: { en: "Director", fr: "Direction" }, summary: { en: "Leads.", fr: "Dirige." }, files: [], permissions: { tools: { allow: [], deny: [] } } }], parts: [], proofs: { ready: [], alive: [] } });
    mkdirSync(state("spaces/atelier/charts/lead-of-atelier"), { recursive: true });
    writeFileSync(state("spaces/atelier/charts/lead-of-atelier/release.json"), JSON.stringify({ chart: "lead-of-atelier", space: "atelier", version: "1.0.0", revision: 1, digest: "x", values: {}, installedAt: "2026-12-20T08:00:00Z", conditions: {}, folder, render: {} }));
    expect(P.roleAgent("atelier", "lead")).toBe("atelier--director");

    const r = await R.consent({ id: "project-review", space: scope }, mac).catch((e: any) => { throw new Error(JSON.stringify(e.body ?? e.message)); });
    expect(r).toMatchObject({ revision: 1, written: true });
    const card = await runStep(await quest(), "part-review");
    expect(JSON.stringify(card)).toContain("Activer dans Site : Weekly review");
    expect(JSON.stringify(card)).not.toContain(site);
    const a = await job();
    expect(a).toMatchObject({ agent: "atelier--director", title: "Weekly review", when: { cron: "30 8 * * 1" }, state: "on", deliver: false, owner: { chart: "project-review", revision: 1, space: "atelier", project: "site" } });
    expect(a.text).toContain("Prices come from the price list.");
    expect(a.text).toContain(`Folder of the project: ${site}. Work there.`);
    expect(a.text).toContain("</session-context>\n\nReview the project Site.");
    expect(a.text).not.toContain("{{");
    expect(json(state("spaces/atelier/projects/site/charts/project-review/release.json")).conditions["part-review"]).toMatchObject({ state: "Ready" });
  });

  it("the project's list has it, under its agent, the chart's and not the owner's to change", async () => {
    const { automations } = await AU.automations.list({ space: "atelier", project: "site" });
    expect(automations).toEqual([expect.objectContaining({ title: "Weekly review", chart: "project-review", project: { id: "site", title: "Site" }, mine: false, state: "on" })]);
  });

  it("the machine's document has it in sync, an object of the project instance", async () => {
    const { doc, problems } = await D.writeSystem();
    expect(problems ?? []).toEqual([]);
    const rel = doc.releases.find((r: any) => r.chart === "project-review");
    expect(rel).toMatchObject({ space: "atelier", project: "site" });
    expect(rel.objects.find((o: any) => /\/automation\//.test(o.id))).toMatchObject({ sync: "synced" });
    expect(JSON.stringify(doc.outside ?? [])).not.toContain("weekly-review");
  });

  it("its part's proof is read by the guard under its runtime name: the whole release in sync", async () => {
    const guard = await import("../server/charts/guard.mjs" as any);
    const { runCheck } = await import("../server/checks/index.mjs" as any);
    const run = async () => { throw new Error("nothing to repair"); };
    await guard.guardOnce({ caps: {}, now: Date.now(), check: (c: any) => runCheck(c, { home: HOME }), run });
    const rel = json(state("system.json")).releases.find((r: any) => r.chart === "project-review");
    expect(rel.objects.map((o: any) => [o.id.split("/").slice(3).join("/"), o.sync, o.reason]), JSON.stringify(rel)).toEqual(expect.arrayContaining([["automation/weekly-review", "synced", undefined], ["proof/part/review", "synced", undefined]]));
    expect(rel).toMatchObject({ sync: "synced", health: "healthy" });
  });

  it("is written again when the project's context or title changes, its label kept", async () => {
    ST.setProjectContext("atelier", "site", { instructions: "Prices come from the 2027 list.", files: [], agents: [] }, {});
    expect(await AU.automations.refreshProject("atelier", "site")).toBe(1);
    expect((await job()).text).toContain("Prices come from the 2027 list.");
    expect(await AU.automations.refreshProject("atelier", "site")).toBe(0);
    ST.renameProject("atelier", "site", "Shop");
    expect(await AU.automations.refreshProject("atelier", "site")).toBe(1);
    expect(await job()).toMatchObject({ text: expect.stringContaining("Review the project Shop."), owner: { chart: "project-review", project: "site" }, state: "on" });
  });

  it("removed by hand in the runtime: the guard puts it back once, through the same step", async () => {
    const guard = await import("../server/charts/guard.mjs" as any);
    const kept = await job();
    expect(await RT.call("openclaw", "automation.remove", { key: KEY, owner: kept.owner }, "apply")).toEqual({});
    const ran: any[] = [], pass = async () => ({ status: "pass" }), T = Date.now();
    const run = async (r: any) => { ran.push(r); const EX = (await import("../server/exec/automation-toggle.mjs" as any)).default.byId[r.executor]; return EX.run(r.args, {}); };
    await guard.guardOnce({ caps: { repair: true }, now: T, check: pass, run });
    await guard.guardOnce({ caps: { repair: true }, now: T + 300_000, check: pass, run });
    expect(ran).toEqual([{ id: "reapply-review", kind: "part.reapply", executor: "automation.enable", args: { key: KEY, chart: "project-review", space: "atelier", project: "site" } }]);
    expect(await job()).toEqual(kept);
  });

  it("the chart that holds its role stays while it is installed", async () => {
    expect(await refusal(() => R.markRemoving("lead-of-atelier", "atelier"))).toBe("409 RoleNeeded");
  });

  it("a new version whose message changed runs its step again: the automation has the new words", async () => {
    writeFileSync(join(REVIEW, "automations/weekly-review.message.md"), "Say what is stuck in {{project_title}}.\n");
    const c = writtenAt(REVIEW);
    c.version = "0.2.0";
    writeFileSync(join(REVIEW, "chart.json"), JSON.stringify(c, null, 2));
    const r = await R.admit({ id: "project-review", space: scope }, mac).catch((e: any) => { throw new Error(JSON.stringify(e.body ?? e.stack)); });
    expect(r).toMatchObject({ revision: 2 });
    expect(json(state("spaces/atelier/projects/site/charts/project-review/release.json")).conditions["part-review"]?.state).not.toBe("Ready");
    await runStep(await quest(), "part-review");
    expect(await job()).toMatchObject({ text: expect.stringMatching(/<\/session-context>\n\nSay what is stuck in Shop\.\n?$/), owner: { revision: 2 } });
    expect((await jobs()).filter((a: any) => a.key === KEY)).toHaveLength(1);
  });

  it("an update the server drives runs its steps in the project; a plan it does not serve is a stop, never an end", async () => {
    const AD = await import("../server/charts/auto-drive.mjs" as any);
    writeFileSync(join(REVIEW, "automations/weekly-review.message.md"), "Say what is late in {{project_title}}.\n");
    const c = json(join(REVIEW, "chart.json"));
    writeFileSync(join(REVIEW, "chart.json"), JSON.stringify({ ...c, version: "0.3.0" }, null, 2));
    const row = (await R.updateDueCharts(mac, { drivable: G.servesPlan })).find((x: any) => x.id === "project-review");
    expect(row).toMatchObject({ ok: true, space: scope, rewrite: ["part-review"] });
    const going = AD.driveAgreed("project-review", { space: scope, rewrite: row.rewrite, run: engine });
    expect([AD.isDriven("project-review", scope), AD.isDriven("project-review", "atelier")]).toEqual([true, false]);
    expect(await going).toMatchObject({ ran: expect.arrayContaining(["part-review"]) });
    await ended;
    expect(await job()).toMatchObject({ text: expect.stringContaining("Say what is late in Shop."), owner: { revision: 3 } });
    expect(await AD.driveAgreed("project-review", { space: "atelier@nowhere", run: engine })).toMatchObject({ ran: [], stopped: { state: "not-served" } });
  }, 60000);

  it("removing the chart from the project takes it away; the others stay", async () => {
    const others = (await jobs()).length - 1;
    R.markRemoving("project-review", scope);
    await runStep(await quest("remove"), "undo-review");
    expect(await job()).toBeUndefined();
    expect(await jobs()).toHaveLength(others);
    R.forget("project-review", scope);
    expect(existsSync(state("spaces/atelier/projects/site/charts/project-review/release.json"))).toBe(false);
  });
});
