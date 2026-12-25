// A chart that a `from` quest plays (as the Setup journey plays flows-inngest with core.flows) is installed by that
// quest: its consent writes revision 1, its part steps run. Its generated install quest stays out of the game, but the
// server serves it when asked (GET /api/game?install=<chart>, and a plan of one of its steps), so `alta upgrade
// <chart> --yes` records revision 2 and drives every part of it; `alta uninstall` undoes it. A server that would not
// serve the plan (the demo) records nothing. In a temporary home, with the fakes.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mergeFragments } from "../server/game.mjs";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { main } from "../tools/cli/src/main";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const ID = "teaser-editor";
const PLAYED = "core.edit-rushes";

type Json = Record<string, any>;

describe("a chart a from quest installed (the Setup route), then `alta upgrade` through the server", () => {
  const work = mkdtempSync(join(tmpdir(), "alta-played-"));
  const charts = join(work, "charts"), chart = join(charts, ID);
  const branches = join(work, "branches.json");
  const env = sandboxEnv(undefined, { ALTA_CHARTS: charts, ALTA_BRANCHES: branches });
  // Signed in to Claude: the sign-in step of the mind a release picked holds at once (its check).
  writeFileSync(join(env.ALTA_USER_HOME, ".fake-claude-login"), "");
  const home = env.ALTA_USER_HOME;
  const state = join(home, `.local/state/alta/spaces/default/charts/${ID}`);
  let srv: Running | undefined, base = "", H: Record<string, string> = {};
  const was: Record<string, string | undefined> = {};
  const alta = async (...argv: string[]) => {
    let out = "", err = "";
    const code = await main([...argv, "--server", base], { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd: work });
    return { code, out, err };
  };
  const api = async (path: string, body?: unknown) => {
    const r = await fetch(base + path, body === undefined ? { headers: H } : { method: "POST", headers: H, body: JSON.stringify(body) });
    return { status: r.status, body: await r.json() as Json };
  };
  const quests = (g: Json): Json[] => (g.game?.branches ?? []).flatMap((b: Json) => b.quests ?? []);
  const release = () => JSON.parse(readFileSync(join(state, "release.json"), "utf8"));
  // A new version with other agent files: its agent part runs again even though the agent is there.
  const setVersion = (version: string) => {
    const f = join(chart, "chart.json");
    writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, "utf8")), version }, null, 2) + "\n");
    writeFileSync(join(chart, "agents/editor/SOUL.md"), `# Editor\n\nVersion ${version}.\n`);
  };
  const soul = () => readFileSync(join(home, ".openclaw/workspace-editor/AGENTS.md"), "utf8");
  /** Plays a step of a quest as a page does: its plan, then the owner's yes, then its end. */
  const play = async (quest: string, step: string) => {
    const p = await api("/api/runs/plan", { quest, step, values: {} });
    expect(p.status, JSON.stringify(p.body)).toBe(200);
    const r = await api("/api/runs/run", { planId: p.body.planId, agree: true });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    for (let i = 0; i < 200; i++) {
      const v = (await api(`/api/runs/${r.body.id}`)).body;
      if (v.state !== "running") { expect(v.state, JSON.stringify(v)).toBe("ok"); return; }
      await new Promise(res => setTimeout(res, 100));
    }
    throw new Error(`${quest} ${step}: still running`);
  };

  beforeAll(async () => {
    mkdirSync(charts, { recursive: true });
    cpSync(join(ROOT, "examples/chart-agent/teaser-editor"), chart, { recursive: true });
    setVersion("1.0.0");
    // The engine's release (the chart requires alta-os), as a machine set up has it.
    const os = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(os, { recursive: true });
    writeFileSync(join(os, "release.json"), JSON.stringify({ chart: "alta-os", version: "0.1.0", revision: 1, installedAt: new Date().toISOString(), conditions: {}, folder: join(ROOT, "engine") }));
    // The game: a quest that plays the whole chart with `from`, as core.flows plays flows-inngest.
    const c = chartAt(join(chart, "chart.json"));
    const game0 = JSON.parse(readFileSync(join(ROOT, "content/branches.json"), "utf8"));
    const from = { chart: ID, parts: (c.parts ?? []).map((p: Json) => p.id), needs: Object.keys(c.needs ?? {}), values: Object.keys(c.values ?? {}), ready: true };
    writeFileSync(branches, JSON.stringify(mergeFragments(game0, [{ schema: "alta.quests/0.3", branch: "core", quests: [
      { id: "edit-rushes", uid: PLAYED, act: 2, giver: "operator", title: { en: "Edit the rushes", fr: "Monter les rushes" }, summary: { en: "An editor", fr: "Un monteur" }, reward: { xp: 10 }, steps: [], from },
    ] }])));
    for (const k of ["ALTA_TOKEN", "ALTA_USER_HOME", "ALTA_CHARTS", "ALTA_HOME"]) was[k] = process.env[k];
    process.env.ALTA_TOKEN = "test-token"; process.env.ALTA_USER_HOME = home; process.env.ALTA_CHARTS = charts; delete process.env.ALTA_HOME;
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  }, 30000);
  afterAll(() => {
    srv?.stop();
    for (const [k, v] of Object.entries(was)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  });

  it("the from quest installs it: its consent writes revision 1, its parts run", async () => {
    const g = (await api("/api/game")).body;
    const q = quests(g).find(x => x.uid === PLAYED)!;
    expect(q.steps.map((s: Json) => s.id)).toContain("consent");
    expect(quests(g).some(x => x.uid === `core.${ID}.install`)).toBe(false);
    const ok = await api("/api/charts/consent", { id: ID });
    expect(ok.body).toMatchObject({ ok: true, revision: 1, written: true });
    // Each part step, as the Setup page plays them: a step whose proof already holds (the fake sign-in) is done.
    const g1 = (await api("/api/game?fresh=1")).body;
    const key = (c: Json) => JSON.stringify(Object.keys(c).sort().reduce((o: Json, k) => ({ ...o, [k]: c[k] }), {}));
    const steps = (quests(g1).find(x => x.uid === PLAYED)!.steps as Json[]).filter(x => String(x.id).startsWith("part-") && x.run);
    expect(steps.map(x => x.id)).toEqual(expect.arrayContaining(["part-agent-editor", "part-auto-watch"]));
    for (const s of steps) if (!(s.check && g1.checks?.[key(s.check)]?.status === "pass")) await play(PLAYED, s.id);
    expect(release()).toMatchObject({ version: "1.0.0", revision: 1 });
    expect(soul()).toMatch(/Version 1\.0\.0/);
    // Unasked, the game still has no generated install quest for it: the from quest is how it is played.
    expect(quests((await api("/api/game")).body).some(x => x.uid === `core.${ID}.install`)).toBe(false);
  }, 120000);

  it("asked, the server serves its generated install quest, and plans its steps", async () => {
    const q = quests((await api(`/api/game?install=${ID}`)).body).find(x => x.uid === `core.${ID}.install`);
    expect(q?.steps.map((s: Json) => s.id)).toEqual(expect.arrayContaining(["part-agent-editor", "part-auto-watch"]));
    const p = await api("/api/runs/plan", { quest: `core.${ID}.install`, step: "part-auto-watch", values: {} });
    expect(p.status, JSON.stringify(p.body)).toBe(200);
  });

  it("alta upgrade --yes records revision 2 and drives its parts", async () => {
    setVersion("1.1.0");
    const r = await alta("upgrade", ID, "--yes");
    expect(r.code, r.out + r.err).toBe(0);
    expect(r.out).toMatch(/upgrade teaser-editor: revision 1 \(1\.0\.0\) → revision 2 \(1\.1\.0\)/);
    expect(r.out).toMatch(/release teaser-editor 1\.1\.0, revision 2: recorded/);
    expect(r.err).not.toMatch(/does not hold/);
    expect(r.out).toMatch(/part-agent-editor: Create the agent/);
    expect(r.out).toMatch(/part-auto-watch: already there/);
    expect(soul()).toMatch(/Version 1\.1\.0/);
    expect(release()).toMatchObject({ version: "1.1.0", revision: 2, reason: "upgrade" });
    // The part that ran wrote its condition on revision 2.
    expect(release().conditions["part-agent-editor"]).toBeTruthy();
  }, 120000);

  it("the app's update: its plan, one agreement, then the server writes the agent's new files though the agent is there", async () => {
    setVersion("1.2.0");
    const p = await api("/api/charts/update/plan", { id: ID });
    expect(p.body).toMatchObject({ from: { version: "1.1.0", revision: 2 }, to: { version: "1.2.0" }, widens: [], adds: { en: [], fr: [] } });
    const u = await api("/api/charts/update", { id: ID, version: "1.2.0", revision: 2 });
    expect(u.body).toMatchObject({ ok: true, version: "1.2.0", revision: 3, rewrite: ["part-agent-editor"] });
    // Nothing more is asked of the page: the server runs the steps, and the release says so until their end.
    expect(u.body.driving).toBe(true);
    expect(release().updating).toEqual({ rewrite: ["part-agent-editor"] });
    const row = async () => (await api("/api/charts")).body.charts.find((c: Json) => c.id === ID);
    expect(await row()).toMatchObject({ installed: "1.2.0", driven: true });
    for (let i = 0; i < 300 && (await row()).driven; i++) await new Promise(res => setTimeout(res, 100));
    expect(await row()).not.toHaveProperty("driven");
    expect(soul()).toMatch(/Version 1\.2\.0/);
    expect(release()).not.toHaveProperty("updating");
    expect((await api("/api/charts/update/plan", { id: ID })).body).toMatchObject({ reason: "UpToDate" });
  }, 120000);

  it("an update that requires a chart not installed waits for the page: it is not driven", async () => {
    const f = join(chart, "chart.json"), before = readFileSync(f, "utf8"), c = JSON.parse(before), engine = c.extensions["ai.altasystem.engine"];
    cpSync(join(ROOT, "examples/chart-agent/morning-brief"), join(charts, "morning-brief"), { recursive: true });
    writeFileSync(f, JSON.stringify({ ...c, version: "1.3.0", extensions: { ...c.extensions, "ai.altasystem.engine": { ...engine, requires: { ...engine.requires, charts: [...(engine.requires?.charts ?? []), { id: "morning-brief", version: ">=0.0.1" }] } } } }, null, 2));
    const u = await api("/api/charts/update", { id: ID, version: "1.3.0", revision: 3 });
    expect(u.body, JSON.stringify(u.body)).toMatchObject({ ok: true, version: "1.3.0" });
    expect(u.body).not.toHaveProperty("driving");
    expect(release().updating).toBeTruthy();
    writeFileSync(f, before);
  }, 120000);

  it("a server stopped in the middle of an update takes it up again after its next start", async () => {
    setVersion("1.4.0");
    const u = await api("/api/charts/update", { id: ID, version: "1.4.0", revision: 4 });
    expect(u.body, JSON.stringify(u.body)).toMatchObject({ driving: true });
    await srv!.stop();
    expect(release().updating).toEqual({ rewrite: ["part-agent-editor"] });
    expect(soul()).toMatch(/Version 1\.2\.0/);
    srv = await launchServer(["--allow-install", "--allow-setup"], { env: { ...env, ALTA_CHART_UPDATES_AFTER_MS: "500" } });
    base = srv.base; H = { ...H, Origin: base };
    await expect.poll(() => release().updating, { timeout: 60_000, interval: 250 }).toBeUndefined();
    expect(soul()).toMatch(/Version 1\.4\.0/);
  }, 120000);

  it("alta uninstall --yes runs its undo, then archives the record", async () => {
    const r = await alta("uninstall", ID, "--yes");
    expect(r.code, r.out + r.err).toBe(0);
    expect(r.out).toMatch(/release teaser-editor: uninstalled, its record archived/);
    expect(existsSync(join(state, "release.json"))).toBe(false);
  }, 120000);
});

describe("a server that would not serve the plan records nothing", () => {
  const env = sandboxEnv();
  let srv: Running | undefined;
  beforeAll(async () => { srv = await launchServer(["--demo", "--allow-install"], { env }); }, 30000);
  afterAll(() => srv?.stop());

  it("POST /api/charts/install answers 409 PlanNotServed, and no release is written", async () => {
    const H = { "X-Alta-Token": "test-token", Origin: srv!.base, "Content-Type": "application/json" };
    const r = await fetch(srv!.base + "/api/charts/install", { method: "POST", headers: H, body: JSON.stringify({ id: "briefing", values: { "morning-time": "07:00" } }) });
    const b = await r.json() as Json;
    expect(r.status, JSON.stringify(b)).toBe(409);
    expect(b).toMatchObject({ reason: "PlanNotServed" });
    expect(b.error).toMatch(/nothing recorded/);
    const dir = join(env.ALTA_USER_HOME, ".local/state/alta/charts");
    expect(existsSync(dir) ? readdirSync(dir) : []).not.toContain("briefing");
  });
});
