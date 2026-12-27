// The edit loop of a team chart that ships a flow, through the machine's server, in a temporary home with the fakes:
// `alta install ./studio --yes`, a brief of its flow changed and the versions bumped, `alta upgrade ./studio --yes`.
// The flow's part runs again (its proof compares the machine's copy with the release's chart), the machine's copy is
// the new one and approved, the agents the upgrade kept are still as wanted at the new revision (their owner label is
// carried, alta-chart §14 `labels`), and the plan says, part by part, what changes and which parts are gone.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { main } from "../tools/cli/src/main";

const ROOT = join(import.meta.dirname, "..");

describe("alta upgrade <folder> of a chart that ships a flow", () => {
  const work = mkdtempSync(join(tmpdir(), "alta-upgrade-flow-"));
  const env = sandboxEnv(undefined, { ALTA_CHARTS: join(work, "none") });
  // Signed in to Claude: the sign-in step of the mind a release picked holds at once (its check).
  writeFileSync(join(env.ALTA_USER_HOME, ".fake-claude-login"), "");
  const home = env.ALTA_USER_HOME;
  const flows = join(home, ".local/state/alta/flows");
  const folder = join(work, "studio");
  let base = "", srv: Running | undefined;
  const was: Record<string, string | undefined> = {};
  const alta = async (...argv: string[]) => {
    let out = "", err = "";
    const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd: work });
    return { code, out, err };
  };
  const json = (f: string) => JSON.parse(readFileSync(f, "utf8"));
  const patch = (f: string, fn: (x: any) => void) => { const x = json(f); fn(x); writeFileSync(f, JSON.stringify(x, null, 2) + "\n"); };
  const system = async () => (await fetch(`${base}/api/system`, { headers: { "X-Alta-Token": "test-token", Origin: base } })).json();

  beforeAll(async () => {
    cpSync(join(ROOT, "examples/chart-team/studio"), folder, { recursive: true });
    // A default for its one value: `alta install` reads the chart's template before it reads --values.
    patch(join(folder, "chart.json"), c => { c.questions.folder.default = "~/Drafts"; });
    const os = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(os, { recursive: true });
    writeFileSync(join(os, "release.json"), JSON.stringify({ chart: "alta-os", version: JSON.parse(readFileSync(join(ROOT, "engine", "chart.json"), "utf8")).version, revision: 1, installedAt: new Date().toISOString(), conditions: {}, folder: join(ROOT, "engine") }));
    for (const k of ["ALTA_TOKEN", "ALTA_USER_HOME", "ALTA_CHARTS", "ALTA_HOME"]) was[k] = process.env[k];
    process.env.ALTA_TOKEN = "test-token"; process.env.ALTA_USER_HOME = home; process.env.ALTA_CHARTS = env.ALTA_CHARTS; delete process.env.ALTA_HOME;
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    base = srv.base;
  }, 60_000);
  afterAll(() => {
    srv?.stop();
    for (const [k, v] of Object.entries(was)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  });

  it("install, edit a brief, upgrade: the flow is the new one, approved; the release is as wanted at revision 2", async () => {
    const inst = await alta("install", "./studio", "--server", base, "--yes");
    expect(inst.code, inst.err + inst.out).toBe(0);
    expect(inst.out).toMatch(/part-review-flow: Add the flow review-draft/);
    const brief = join(flows, "flows/review-draft/briefs/notes.md");
    expect(readFileSync(brief, "utf8")).toBe(readFileSync(join(folder, "flows/review-draft/briefs/notes.md"), "utf8"));

    // The edit: a brief of the flow, the flow's version and the chart's; one agent less (its part is gone).
    writeFileSync(join(folder, "flows/review-draft/briefs/notes.md"), "Write the notes in three lines, the most important first.\n");
    patch(join(folder, "flows/review-draft/flow.json"), f => { f.version = "0.2.0"; });
    patch(join(folder, "chart.json"), c => { c.version = "0.2.0"; });

    const plan = await alta("upgrade", "./studio", "--server", base);
    expect(plan.code, plan.err + plan.out).toBe(0);
    expect(plan.out).toMatch(/against revision 1 \(0\.1\.0\), part by part:/);
    expect(plan.out).toMatch(/kept {5}agent-writer, agent-editor, auto-review/);
    expect(plan.out).toMatch(/changed {2}review-flow/);

    const up = await alta("upgrade", "./studio", "--server", base, "--yes");
    expect(up.code, up.err + up.out).toBe(0);
    expect(up.out).toMatch(/part-agent-writer: already there/);
    expect(up.out).toMatch(/part-review-flow: Add the flow review-draft/);
    expect(up.out).not.toMatch(/part-review-flow: already there/);
    // The machine's copy is the new one, and approved as it is.
    expect(readFileSync(brief, "utf8")).toMatch(/three lines/);
    expect(json(join(flows, "flows/review-draft/flow.json")).version).toBe("0.2.0");
    expect(json(join(flows, "approvals.json"))["review-draft@0.2.0"]).toBeTruthy();
    const rec = json(join(home, ".local/state/alta/spaces/default/charts/studio/release.json"));
    expect(rec).toMatchObject({ version: "0.2.0", revision: 2, labels: { "agent/writer": 1, "agent/editor": 1 } });

    const doc = await system();
    const r = doc.releases.find((x: any) => x.chart === "studio");
    expect(r.revision).toBe(2);
    expect(r.observedRevision).toBeUndefined();
    const agents = r.objects.filter((o: any) => o.kind === "agent");
    expect(agents.length).toBe(2);
    for (const a of agents) expect(a.sync, JSON.stringify(a)).toBe("synced");
    // The parts the upgrade kept have no condition in the new revision yet: one guard round reads their proofs.
    const g = spawnSync(process.execPath, [join(ROOT, "server/server.mjs"), "--guard-once"], { env: { ...process.env, ...env }, encoding: "utf8", timeout: 60_000 });
    expect(g.status, g.stderr).toBe(0);
    const after = (await system()).releases.find((x: any) => x.chart === "studio");
    expect(after.observedRevision).toBeUndefined();
    expect(after.sync, JSON.stringify(after.objects)).toBe("synced");
  }, 120_000);

  it("a part the new version no longer has: listed as removed, with what to do", async () => {
    patch(join(folder, "chart.json"), c => {
      c.version = "0.3.0";
      delete c.automations; delete c.checks;
    });
    const plan = await alta("upgrade", "./studio", "--server", base);
    expect(plan.out, plan.err).toMatch(/removed {2}auto-review \(automation\.enable\)/);
    expect(plan.out).toMatch(/taken away by the upgrade, each with its own step: auto-review/);
    expect(plan.out).toMatch(/retire-auto-review/);
  }, 60_000);
});
