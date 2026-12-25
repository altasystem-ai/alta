// A chart ships its flows (alta-chart-extensions-0.2 §9 `flows`): the validator, the executor flow.add (plan, run, undo), the
// check `flow`, and the step of the install plan. Everything in a temporary home.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkChart } from "../core/charts/chart";
import { installPlan } from "../core/charts/plan";
import { readChartFolder } from "../packages/sdk/src/node";
import { ROOT } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const HOME = mkdtempSync(join(tmpdir(), "alta-chart-flows-"));
process.env.ALTA_USER_HOME = HOME;
process.env.ALTA_FLOWS_HOME = join(HOME, ".local/state/alta/flows");
const STUDIO = join(ROOT, "examples/chart-team/studio");
const studio = () => chartAt(join(STUDIO, "chart.json"));
const flowText = () => readFileSync(join(STUDIO, "flows/review-draft/flow.json"), "utf8");
const problems = (chart: any, files = readChartFolder(STUDIO)) => checkChart(chart, { files }).filter(p => /chart\.flows/.test(p)).join("\n");

describe("the validator (chart.flows)", () => {
  it("the example passes; each way a shipped flow is wrong is said", () => {
    expect(checkChart(studio(), { files: readChartFolder(STUDIO) })).toEqual([]);
    const c = studio();
    expect(problems({ ...c, parts: c.parts.filter((p: any) => p.do !== "flow.add") })).toMatch(/no part adds this flow/);
    expect(problems({ ...c, flows: undefined })).toMatch(/flow\.add adds a flow the chart lists in flows/);
    expect(problems({ ...c, flows: ["flows/review-draft", "other/x"] })).toMatch(/flows\/<flow id>/);
    const files = readChartFolder(STUDIO);
    const withFlow = (change: (f: any) => any) => ({ ...files, "flows/review-draft/flow.json": { size: 1, text: JSON.stringify(change(JSON.parse(flowText()))) } });
    expect(problems(c, withFlow(f => ({ ...f, chart: "another" })))).toMatch(/names the chart another/);
    expect(problems(c, withFlow(f => ({ ...f, id: "renamed" })))).toMatch(/its folder says review-draft/);
    expect(problems(c, withFlow(f => ({ ...f, on: [{ event: "chart.studio.draft.lost", inputs: { draft: { from: "file" } } }] })))).toMatch(/chart\.studio\.draft\.lost, which this chart does not declare/);
    expect(problems(c, withFlow(f => ({ ...f, steps: [{ ...f.steps[0], agent: "nobody" }, f.steps[1]] })))).toMatch(/flow\.json: .*nobody/);
    const denies = { ...c, agents: c.agents.map((a: any) => a.id === "editor" ? { ...a, permissions: { tools: { allow: ["fs.read"], deny: ["fs.write"] } } } : a) };
    expect(problems(denies)).toMatch(/the step notes needs fs\.write, which the agent editor may not use/);
    const { ["flows/review-draft/flow.json"]: _gone, ...without } = files;
    expect(problems(c, without)).toMatch(/flow\.json is not in the chart folder/);
    expect(checkChart({ ...c, kind: "content", flows: c.flows }, {}).join("\n")).toMatch(/it has no flows/);
  });
  it("the install plan has one step per flow, with the chart's id", () => {
    const step = installPlan(studio()).install.steps.find(s => s.id === "part-review-flow");
    expect(step?.run).toEqual({ do: "flow.add", args: { flow: "review-draft", chart: "studio" } });
    expect(step?.title).toMatchObject({ en: "Add the flow review-draft", fr: "Ajouter le flow review-draft" });
  });
  it("the removal plan takes each flow off the machine", () => {
    const step = installPlan(studio()).remove.steps.find(s => s.id === "undo-review-flow");
    expect(step?.run).toEqual({ do: "flow.remove", args: { flow: "review-draft", chart: "studio" } });
    expect(step?.title).toMatchObject({ en: "Take the flow review-draft off this machine" });
  });
});

describe("flow.add and the check flow", () => {
  it("plan lists the files and what starts the flow; run adds and approves; undo removes; the check follows", async () => {
    const ex = (await import("../server/exec/flow-add.mjs" as any)).default;
    const check = (await import("../server/checks/flow.mjs" as any)).default;
    const a = { chart: "studio", flow: "review-draft" };
    expect(ex.validate(a)).toEqual([]);
    expect(ex.validate({ flow: "../x" }).length).toBeGreaterThan(0);
    // the chart is not installed: the card says so and nothing is added
    expect(ex.plan(a, await ex.probe(a)).blocked.en).toMatch(/not installed/);
    expect((await ex.run(a, {})).ok).toBe(false);
    // installed: a copy of the chart's folder, named by its release
    const folder = join(HOME, "charts/studio");
    cpSync(STUDIO, folder, { recursive: true });
    mkdirSync(join(HOME, ".local/state/alta/charts/studio"), { recursive: true });
    writeFileSync(join(HOME, ".local/state/alta/charts/studio/release.json"), JSON.stringify({ chart: "studio", version: "0.1.0", folder }));
    const card = ex.plan(a, await ex.probe(a));
    expect(card.blocked).toBeUndefined();
    expect(card.body.en).toMatch(/"Review a draft" \(2 steps\)/);
    expect(card.body.en).toMatch(/starts by itself on the event chart\.studio\.draft\.ready \(once none came for 10m\)/);
    expect(card.body.en).toMatch(/flow\.json \(sha256 [0-9a-f]{12}…\), briefs\/notes\.md \(sha256 [0-9a-f]{12}…\)|briefs\/notes\.md \(sha256 [0-9a-f]{12}…\), flow\.json \(sha256 [0-9a-f]{12}…\)/);
    expect(card.body.fr).toMatch(/Il démarre tout seul sur l'événement chart\.studio\.draft\.ready/);
    expect(card.undo.how).toBe("auto");
    expect((await check({ type: "flow", id: "review-draft" }, {})).status).toBe("fail");
    expect(await ex.run(a, {})).toEqual({ ok: true });
    expect(existsSync(join(HOME, ".local/state/alta/flows/flows/review-draft/flow.json"))).toBe(true);
    expect((await check({ type: "flow", id: "review-draft" }, {})).status).toBe("pass");
    // a file changed since the approval: the proof fails until the step runs again
    writeFileSync(join(HOME, ".local/state/alta/flows/flows/review-draft/briefs/notes.md"), "changed\n");
    expect(await check({ type: "flow", id: "review-draft" }, {})).toMatchObject({ status: "fail", detail: expect.stringMatching(/not approved as it is now/) });
    expect(await ex.run(a, {})).toEqual({ ok: true });
    expect((await check({ type: "flow", id: "review-draft" }, {})).status).toBe("pass");
    // the undo of a step that took the place of a flow puts that flow back, approved as it was
    const mine = join(HOME, ".local/state/alta/flows/flows/review-draft/briefs/notes.md");
    const { approve, unapproved } = await import("../server/flows/store.mjs" as any);
    writeFileSync(mine, "my own words\n");
    approve(join(HOME, ".local/state/alta/flows/flows/review-draft"));
    let state: any;
    expect(await ex.run(a, { keep: (s: any) => { state = s; } })).toEqual({ ok: true });
    expect(readFileSync(mine, "utf8")).not.toBe("my own words\n");
    expect(await ex.undo(a, { state })).toEqual({ ok: true });
    expect(readFileSync(mine, "utf8")).toBe("my own words\n");
    const there = join(HOME, ".local/state/alta/flows/flows/review-draft");
    expect(unapproved(there, JSON.parse(readFileSync(join(there, "flow.json"), "utf8")))).toEqual([]);
    // a flow that is not the chart's own is refused
    writeFileSync(join(folder, "flows/review-draft/flow.json"), flowText().replace('"chart": "studio"', '"chart": "another"'));
    expect((await ex.run(a, {})).error).toMatch(/names the chart another/);
    expect(await ex.undo(a)).toEqual({ ok: true });
    expect((await check({ type: "flow", id: "review-draft" }, {})).status).toBe("fail");
    // flow.remove, the chart's removal: takes the flow off, and says so when it is already gone
    const rm = (await import("../server/exec/flow-remove.mjs" as any)).default;
    expect(rm.validate(a)).toEqual([]);
    writeFileSync(join(folder, "flows/review-draft/flow.json"), flowText());
    expect(await ex.run(a, {})).toEqual({ ok: true });
    expect(rm.plan(a, await rm.probe(a)).body.en).toMatch(/leaves the flows of this machine\. Its folder, with any change made to it, goes to the archive\. Its runs stay/);
    writeFileSync(mine, "my own words\n");
    expect(await rm.run(a, {})).toEqual({ ok: true });
    // what the owner had changed in it is in the archive of the instance
    const { dir: archive } = (await import("../server/lib/charts.mjs" as any)).releaseArchive("studio");
    const kept = readdirSync(archive).filter(f => f.startsWith("flow-review-draft."));
    expect(kept.map(f => readFileSync(join(archive, f, "briefs/notes.md"), "utf8"))).toEqual(["my own words\n"]);
    expect(existsSync(join(HOME, ".local/state/alta/flows/flows/review-draft"))).toBe(false);
    expect(rm.plan(a, await rm.probe(a)).body.en).toMatch(/not there any more/);
    expect((await check({ type: "flow", id: "../x" }, {})).status).toBe("unverifiable");
  });
  it("through the runs engine: a plan card, the owner's agreement, then the run; refused without the install capability", async () => {
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    const folder = join(HOME, "charts/studio");
    writeFileSync(join(folder, "flows/review-draft/flow.json"), flowText());
    const host = { os: "macos", arch: "arm64", hosted: false };
    const off = createEngine({ caps: { install: false }, host });
    await expect(off.plan("flow.add", { chart: "studio", flow: "review-draft" })).rejects.toMatchObject({ status: 403 });
    const e = createEngine({ caps: { install: true }, host });
    // A file changed between the card and the yes: nothing is added, the yes was for the files shown.
    const early = await e.plan("flow.add", { chart: "studio", flow: "review-draft" });
    const notes = join(folder, "flows/review-draft/briefs/notes.md"), was = readFileSync(notes, "utf8");
    writeFileSync(notes, `${was}One more line.\n`);
    expect(await e.run(early.planId, { agree: true, wait: true })).toMatchObject({ state: "failed" });
    expect(existsSync(join(HOME, ".local/state/alta/flows/flows/review-draft"))).toBe(false);
    writeFileSync(notes, was);
    const p = await e.plan("flow.add", { chart: "studio", flow: "review-draft" });
    expect(p.card.title).toMatchObject({ en: "Add the flow", fr: "Ajouter le flow" });
    await expect(e.run(p.planId, { agree: false })).rejects.toMatchObject({ status: 400 });
    expect(existsSync(join(HOME, ".local/state/alta/flows/flows/review-draft"))).toBe(false);
    expect(await e.run(p.planId, { agree: true, wait: true })).toMatchObject({ state: "ok" });
    expect(existsSync(join(HOME, ".local/state/alta/flows/flows/review-draft/flow.json"))).toBe(true);
  });
  it("undo of an older run never takes away the flow a newer one put; undone in order, each gives back its own", async () => {
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    const e = createEngine({ caps: { install: true }, host: { os: "macos", arch: "arm64", hosted: false } });
    const { removeFlow } = await import("../server/flows/store.mjs" as any);
    removeFlow("review-draft");
    const from = join(HOME, "charts/studio/flows/review-draft/briefs/notes.md"), there = join(HOME, ".local/state/alta/flows/flows/review-draft/briefs/notes.md");
    const add = async (text: string) => {
      writeFileSync(from, text);
      const r = await e.run((await e.plan("flow.add", { chart: "studio", flow: "review-draft" })).planId, { agree: true, wait: true });
      expect(r.state).toBe("ok");
      return r.id;
    };
    const undo = async (id: string) => { const u = await e.undo(id, { wait: true }); return [u.state, existsSync(there) ? readFileSync(there, "utf8") : null, u.result?.error]; };
    const one = await add("one"), two = await add("two");
    expect(await undo(one)).toEqual(["failed", "two", expect.stringMatching(/changed since this run/)]);
    expect(await undo(two)).toEqual(["ok", "one", undefined]);
    expect(await undo(one)).toEqual(["ok", null, undefined]);
    // Only the last flow replaced is kept: an older run whose copy is gone says so, and changes nothing.
    await add("one"); const b = await add("two"), c = await add("three");
    expect(await undo(b)).toEqual(["failed", "three", expect.stringMatching(/changed since this run/)]);
    expect(await undo(c)).toEqual(["ok", "two", undefined]);
    expect(await undo(b)).toEqual(["failed", "two", expect.stringMatching(/copy of the flow before is gone/)]);
  });
});
