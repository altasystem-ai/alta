// The module `alta chart new --kind module` writes, through its whole life on the fake OpenClaw: its automation is the
// machine's main agent's, which no part creates, so the step that turns it on makes it (alta-chart-extensions-0.2 §9), with the
// chart's owner label; a new version writes it again, the guard puts it back, the removal takes it away. On the
// machine (a module's own scope) and in a space. In a temporary home with ALTA_SANDBOX=1.
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { checkChart, type Chart } from "../core/charts/chart";
import { installPlan } from "../core/charts/plan";
import { chartQuestUid } from "../core/quests/from-chart";
import { chartScaffold } from "../packages/sdk/src/chart-scaffold";
import { readChartFolder } from "../packages/sdk/src/node";
import { chartAt, writtenAt } from "./helpers/charts";

const CHARTS = mkdtempSync(join(tmpdir(), "alta-charts-")), FOLDER = join(CHARTS, "my-module");
for (const f of chartScaffold("my-module", "module")) { mkdirSync(dirname(join(FOLDER, f.path)), { recursive: true }); writeFileSync(join(FOLDER, f.path), f.content); }
const write = (f: (c: any) => void) => { const c = writtenAt(FOLDER); f(c); writeFileSync(join(FOLDER, "chart.json"), JSON.stringify(c, null, 2)); };
// The base system is not of this test; it spends nothing here, so that the guard may put it back by itself.
write(c => { c.extensions = { "ai.altasystem.engine": { automations: { daily: { spends: "none" } } } }; });
const env = sandboxEnv(undefined, { ALTA_CHARTS: CHARTS });
Object.assign(process.env, env);
const HOME = realpathSync(env.ALTA_USER_HOME);
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };

describe("the format", () => {
  it("an automation of the main agent that no part turns on is refused: nothing would make it", () => {
    const c = chartAt(join(FOLDER, "chart.json")) as Chart;
    const said = (x: Chart) => checkChart(x, { files: readChartFolder(FOLDER), folder: "my-module" } as never).map(String).filter(p => /no part creates it/.test(p));
    expect(said(c)).toEqual([]);
    expect(said({ ...c, parts: [] })).toHaveLength(1);
  });

  it("the plan names the instance; a chart cannot name another one", () => {
    const c = chartAt(join(FOLDER, "chart.json"));
    c.parts[0].args = { ...c.parts[0].args, chart: "someone-else", project: "site" };
    const plan = (space?: string) => installPlan(c, { values: {}, ...(space ? { space } : {}) } as never) as any;
    expect(plan().install.steps.find((s: any) => s.id === "part-auto-daily").run).toEqual({ do: "automation.enable", args: { key: "my-module-daily", chart: "my-module" } });
    expect(plan("atelier").install.steps.find((s: any) => s.id === "part-auto-daily").run.args).toEqual({ key: "atelier--my-module-daily", chart: "my-module", space: "atelier" });
    expect(plan().remove.steps.find((s: any) => s.id === "undo-auto-daily")).toMatchObject({ title: { en: "Remove: Every morning" }, run: { do: "automation.disable", args: { key: "my-module-daily", chart: "my-module" } } });
  });
});

describe.each([["machine", "my-module-daily"], ["atelier", "atelier--my-module-daily"]])("installed in %s, on the fake runtime", (space, KEY) => {
  let R: any, G: any, D: any, RT: any, engine: any, partTag: any, ended: Promise<unknown> = Promise.resolve();
  const at = space === "machine" ? {} : { space };
  const jobs = async () => (await RT.call("openclaw", "automation.list", {}, "apply")).automations;
  const job = async () => (await jobs()).find((a: any) => a.key === KEY);
  const runStep = async (what: string, id: string) => {
    const { g } = await G.quests({ install: [space === "machine" ? "my-module" : `${space}/my-module`] });
    const uid = chartQuestUid("my-module", space === "machine" ? undefined : space, what as any);
    const q = g.branches.flatMap((b: any) => b.quests).find((x: any) => x.uid === uid);
    const step = q?.steps.find((s: any) => s.id === id);
    expect(step, `${uid}/${id} of ${q?.steps.map((s: any) => s.id)}`).toBeDefined();
    const p = await engine.planStep(step, {}, {}, { tag: partTag(q, step) });
    expect(await engine.run(p.planId, { agree: true, wait: true })).toMatchObject({ state: "ok" });
    await ended;
  };

  beforeAll(async () => {
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "m-test01"\n`);
    writeFileSync(join(HOME, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: ["default", "atelier"].map(id => ({ id, title: id, createdAt: "2026-12-14T01:00:00Z" })) }));
    write(c => { c.version = "0.1.0"; if (space !== "machine") c.extensions["ai.altasystem.engine"].space = { scope: "space" }; });
    R = await import("../server/lib/releases.mjs" as any);
    G = await import("../server/game.mjs" as any);
    D = await import("../server/system/document.mjs" as any);
    RT = await import("../server/runtimes/index.mjs" as any);
    const C = await import("../server/charts/conditions.mjs" as any);
    partTag = C.partTag;
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    engine = createEngine({ caps: { install: true }, host: mac, onStart: (r: any) => C.partStarted(r.tag), onEnd: (r: any) => { if (r.tag) ended = C.partEnded(r.tag, r); } });
  }, 60000);

  it("its step makes the automation, on, for the main agent; the chart owns it; the document has it in sync", async () => {
    await R.consent({ id: "my-module", ...at }, mac).catch((e: any) => { throw new Error(JSON.stringify(e.body ?? e.stack)); });
    await runStep("install", "part-auto-daily");
    expect(await job()).toMatchObject({ agent: "main", title: "Every morning", state: "on", text: "Replace this text: what the agent is asked every morning.", owner: { chart: "my-module", revision: 1 } });
    const { doc } = await D.writeSystem();
    const rel = doc.releases.find((r: any) => r.chart === "my-module" && (r.space ?? "machine") === space);
    expect(rel, JSON.stringify(doc.releases)).toBeDefined();
    expect(rel.objects.find((o: any) => /\/automation\//.test(o.id))).toMatchObject({ sync: "synced" });
  });

  it("removed by hand in the runtime: the guard puts it back once, through the same step", async () => {
    const guard = await import("../server/charts/guard.mjs" as any);
    const EX = (await import("../server/exec/automation-toggle.mjs" as any)).default.byId;
    const kept = await job(), ran: any[] = [];
    const T = Date.now() + 600_000;   // later than any reading the steps before left behind, so that both rounds read again
    expect(await RT.call("openclaw", "automation.remove", { key: KEY, owner: kept.owner }, "apply")).toEqual({});
    const run = async (r: any) => { ran.push(r); return EX[r.executor].run(r.args, {}); };
    // The refresh after a step may write the document while a round reads the runtime: the round keeps what it saw.
    let overtaken = false;
    const observe = async (...a: any[]) => { const seen = await RT.observe(...a); if (!overtaken) { overtaken = true; expect((await D.writeSystem({ cached: true })).written).toBe(true); } return seen; };
    for (const now of [T, T + 300_000]) await guard.guardOnce({ caps: { repair: true }, now, check: async () => ({ status: "pass" }), run, observe });
    expect(overtaken).toBe(true);
    expect(ran).toEqual([{ id: "reapply-auto-daily", kind: "part.reapply", executor: "automation.enable", args: { key: KEY, chart: "my-module", ...at } }]);
    expect(await job()).toEqual(kept);
  });

  it("a new version whose message changed writes it again", async () => {
    writeFileSync(join(FOLDER, "daily.md"), `Say good morning to ${space}.\n`);
    write(c => { c.version = "0.2.0"; });
    await R.admit({ id: "my-module", ...at }, mac).catch((e: any) => { throw new Error(JSON.stringify(e.body ?? e.stack)); });
    await runStep("install", "part-auto-daily");
    expect(await job()).toMatchObject({ text: `Say good morning to ${space}.`, owner: { revision: 2 }, state: "on" });
    writeFileSync(join(FOLDER, "daily.md"), "Replace this text: what the agent is asked every morning.\n");
  });

  it("removing the chart takes it away; the others stay", async () => {
    const others = (await jobs()).length - 1;
    R.markRemoving("my-module", space === "machine" ? undefined : space);
    await runStep("remove", "undo-auto-daily");
    expect(await job()).toBeUndefined();
    expect(await jobs()).toHaveLength(others);
    R.forget("my-module", space === "machine" ? undefined : space);
  });
});
