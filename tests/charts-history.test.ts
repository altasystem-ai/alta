// The life of a release after its install (docs/standards/alta-chart-extensions-0.2.md §14, §20), in a temporary home with the
// fakes: install 1.0.0, upgrade to 1.1.0 (the agent's files written again), roll back to 1.0.0 with its kept files and
// proofs green, three history records; an agent file edited by hand stops the upgrade; a pinned release is skipped with
// its reason; a lower version is refused outside a rollback; nothing is ever deleted (the archive holds what was
// replaced). Then `alta chart inspect` reads the chart without installing it.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { canonicalJson, pinReasonProblem, releaseHistory, revisionRefusal, rollbackTarget, type ReleaseRecord } from "../core/charts/catalog";
import { chartToQuests } from "../core/quests/from-chart";
import { checkFragment } from "../core/quests/standard";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { main } from "../tools/cli/src/world/cli";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const game0 = JSON.parse(readFileSync(join(ROOT, "content/branches.json"), "utf8"));

describe("release history, pure", () => {
  const rec = (revision: number, version: string, extra: Record<string, unknown> = {}) => ({ chart: "x-chart", revision, version, digest: "d" + revision, valuesDigest: "v", date: `2026-12-0${revision}T10:00:00Z`, reason: revision === 1 ? "install" : "upgrade", ...extra });
  it("reads records, then fills older revisions from release.json and the archive (migrated by reading)", () => {
    const h = releaseHistory("x-chart", [rec(3, "1.2.0")], { chart: "x-chart", version: "1.2.0", revision: 3, installedAt: "2026-12-03T10:00:00Z" },
      [{ chart: "x-chart", version: "1.0.0", revision: 1, installedAt: "2026-12-01T10:00:00Z" }, { chart: "x-chart", version: "1.1.0", revision: 2 }, { chart: "x-chart", version: "0.9.0", revision: 4 }, { chart: "other", version: "1.0.0", revision: 1 }]);
    expect(h.map(r => [r.revision, r.version, r.reason, !!r.migrated])).toEqual([[1, "1.0.0", "install", true], [2, "1.1.0", "upgrade", true], [3, "1.2.0", "upgrade", false]]);
  });
  it("refuses a pinned release, and a lower version outside a rollback", () => {
    expect(revisionRefusal(null, "1.0.0", "install")).toBeNull();
    expect(revisionRefusal({ version: "1.1.0" }, "1.0.0", "upgrade")?.refusal).toBe("Downgrade");
    expect(revisionRefusal({ version: "1.1.0" }, "1.0.0", "rollback")).toBeNull();
    expect(revisionRefusal({ version: "1.1.0" }, "1.1.0", "upgrade")).toBeNull();
    expect(revisionRefusal({ version: "1.0.0", pinned: true, pinReason: "demo" }, "1.1.0", "upgrade")).toEqual({ refusal: "Pinned", detail: "pinned at 1.0.0: demo" });
    expect(revisionRefusal({ version: "1.1.0", pinned: true }, "1.0.0", "rollback")?.refusal).toBe("Pinned");
  });
  it("finds the revision to go back to", () => {
    const h = [rec(1, "1.0.0"), rec(2, "1.1.0")] as ReleaseRecord[];
    expect("record" in rollbackTarget(h, 2) && rollbackTarget(h, 2)).toMatchObject({ record: { revision: 1 } });
    expect(rollbackTarget(h, 1)).toEqual({ error: "this release has only one revision: nothing to go back to" });
    expect(rollbackTarget(h, 2, 2)).toEqual({ error: "revision 2 is the current one" });
    expect("error" in rollbackTarget(h, 2, 7)).toBe(true);
  });
  it("checks a pin reason and writes canonical JSON", () => {
    expect(pinReasonProblem("waiting for my review")).toBeUndefined();
    expect(pinReasonProblem("")).toMatch(/reason is needed/);
    expect(pinReasonProblem("a\nb")).toMatch(/one line/);
    expect(pinReasonProblem("x".repeat(201))).toMatch(/longer/);
    expect(canonicalJson({ b: 1, a: { d: [2, { z: 1, y: 2 }], c: null } })).toBe('{"a":{"c":null,"d":[2,{"y":2,"z":1}]},"b":1}');
  });
  it("renders a rollback as a quest of its own, a valid fragment", () => {
    const c = chartAt(join(ROOT, "examples/chart-agent/teaser-editor/chart.json"));
    const f = chartToQuests(c, { removing: true, rollback: { from: "0.3.0" } });
    expect(checkFragment(f, game0, { generated: true })).toEqual([]);
    expect(f.quests.map(q => q.uid)).toEqual(["core.teaser-editor.install", "core.teaser-editor.rollback", "core.teaser-editor.remove"]);
    expect(f.quests[1].steps.map((s: any) => s.id)).toEqual(["consent", "requires-alta-os", "need-mind", "signin-need-claude", "part-bind-need-mind", "part-agent-editor", "part-auto-watch", "value-rushes", "ready-1"]);
  });
});

describe("history, rollback, pin, edited files, inspect: through the server and alta", () => {
  const work = mkdtempSync(join(tmpdir(), "alta-history-"));
  const charts = join(work, "charts"), chart = join(charts, "teaser-editor");
  // No automatic update while it runs: its first round, 30 s after the start, would upgrade the release rolled back.
  const env = sandboxEnv(undefined, { ALTA_CHARTS: charts, ALTA_CHART_UPDATES_AFTER_MS: "3600000" });
  // Signed in to Claude: the sign-in step of the mind a release picked holds at once (its check).
  writeFileSync(join(env.ALTA_USER_HOME, ".fake-claude-login"), "");
  const home = env.ALTA_USER_HOME;
  // The port is the one the system picks: base and Origin are known once the server listens.
  let base = "", H: Record<string, string> = {};
  const post = async (path: string, body: unknown) => { const r = await fetch(base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  const soul = () => readFileSync(join(home, ".openclaw/workspace-editor/AGENTS.md"), "utf8");
  const release = () => JSON.parse(readFileSync(join(home, ".local/state/alta/spaces/default/charts/teaser-editor/release.json"), "utf8"));
  const setVersion = (version: string, line: string) => {
    const c = JSON.parse(readFileSync(join(chart, "chart.json"), "utf8"));
    writeFileSync(join(chart, "chart.json"), JSON.stringify({ ...c, version }, null, 2) + "\n");
    writeFileSync(join(chart, "agents/editor/SOUL.md"), `# Editor\n\n${line}\n`);
  };
  const alta = async (...argv: string[]) => {
    let out = "", err = "";
    const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd: work });
    return { code, out, err };
  };
  let srv: Running | undefined;
  const was: Record<string, string | undefined> = {};

  beforeAll(async () => {
    mkdirSync(charts, { recursive: true });
    cpSync(join(ROOT, "examples/chart-agent/teaser-editor"), chart, { recursive: true });
    setVersion("1.0.0", "Version one: you cut short.");
    // alta-os as an installed release (its own chart comes with the engine).
    const os = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(os, { recursive: true });
    writeFileSync(join(os, "release.json"), JSON.stringify({ chart: "alta-os", version: "0.1.0", revision: 1, installedAt: new Date().toISOString(), conditions: {}, folder: join(ROOT, "engine") }));
    for (const k of ["ALTA_TOKEN", "ALTA_USER_HOME", "ALTA_CHARTS", "ALTA_HOME"]) was[k] = process.env[k];
    process.env.ALTA_TOKEN = "test-token"; process.env.ALTA_USER_HOME = home; process.env.ALTA_CHARTS = charts; delete process.env.ALTA_HOME;
    // No automatic update meanwhile: 30 s after the start it would take the release gone back to 1.0.0 to 1.1.0 again.
    srv = await launchServer(["--allow-install", "--allow-setup"], { env: { ...env, ALTA_CHART_UPDATES_AFTER_MS: "3600000" } });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  });
  afterAll(() => {
    srv?.stop();
    for (const [k, v] of Object.entries(was)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  });

  it("install 1.0.0, upgrade to 1.1.0, roll back to 1.0.0: proofs green, three records, nothing deleted", async () => {
    const inst = await alta("install", "teaser-editor", "--server", base, "--yes");
    expect(inst.code, inst.out + inst.err).toBe(0);
    expect(soul()).toMatch(/Version one/);
    expect(release()).toMatchObject({ version: "1.0.0", revision: 1, reason: "install" });
    expect(existsSync(join(home, ".local/share/alta/charts/.versions/teaser-editor/1.0.0/chart.json"))).toBe(true);

    setVersion("1.1.0", "Version two: you cut long.");
    const plan = await alta("upgrade", "teaser-editor", "--server", base);
    expect(plan.code, plan.err).toBe(0);
    expect(plan.out).toMatch(/written again \(the new version changes their files\): agent/);
    const up = await alta("upgrade", "teaser-editor", "--server", base, "--yes");
    expect(up.code, up.out + up.err).toBe(0);
    expect(up.out).toMatch(/part-agent-editor: Create the agent/);
    // Writing the agent again keeps its automation as it was (OpenClaw's cron add with the same key reconciles the job):
    // the check automation reads observe, sees it on, and the part is already there.
    expect(up.out).toMatch(/part-auto-watch: already there/);
    expect(up.out).toMatch(/ok {6}automation teaser-editor-watch/);
    expect(soul()).toMatch(/Version two/);
    expect(release()).toMatchObject({ version: "1.1.0", revision: 2, reason: "upgrade", replaced: { revision: 1, version: "1.0.0" } });

    // A lower version is not an upgrade.
    setVersion("0.9.0", "Version zero.");
    const low = await post("/api/charts/install", { id: "teaser-editor" });
    expect(low.status).toBe(409);
    expect(low.body.reason).toBe("Downgrade");
    expect((await alta("upgrade", "teaser-editor", "--server", base, "--yes")).err).toMatch(/0\.9\.0 is lower than the installed 1\.1\.0: going back is a rollback/);
    setVersion("1.1.0", "Version two: you cut long.");

    const rbPlan = await alta("rollback", "teaser-editor", "--server", base);
    expect(rbPlan.code, rbPlan.err).toBe(0);
    expect(rbPlan.out).toMatch(/revision 2 \(1\.1\.0\) → revision 3, the version and values of revision 1 \(1\.0\.0\)/);
    expect(rbPlan.out).toMatch(/Nothing changed/);
    // Its needs, and only the sign-ins of the providers they go with, as the upgrade says them.
    expect(rbPlan.out).toMatch(/needs:\n {2}Thinking with the Claude subscription/);
    expect(rbPlan.out.split("\n").find((l: string) => l.includes("It needs a sign-in"))).toBe("  - It needs a sign-in (Claude).");
    expect(release().revision).toBe(2);
    const rb = await alta("rollback", "teaser-editor", "--server", base, "--yes");
    expect(rb.code, rb.out + rb.err).toBe(0);
    expect(rb.out).toMatch(/release teaser-editor 1\.0\.0, revision 3 \(back to revision 1\): recorded/);
    expect(rb.out).toMatch(/ok {6}agent editor/);
    expect(soul()).toMatch(/Version one/);
    expect(release()).toMatchObject({ version: "1.0.0", revision: 3, reason: "rollback", from: 1, folder: join(home, ".local/share/alta/charts/.versions/teaser-editor/1.0.0") });

    const hist = await alta("status", "--history", "teaser-editor", "--json");
    expect(hist.code, hist.err).toBe(0);
    const h = JSON.parse(hist.out);
    expect(h.current).toBe(3);
    expect(h.releases.map((r: any) => [r.revision, r.version, r.reason, r.kept])).toEqual([[1, "1.0.0", "install", true], [2, "1.1.0", "upgrade", true], [3, "1.0.0", "rollback", true]]);
    expect(readdirSync(join(home, ".local/state/alta/spaces/default/charts/teaser-editor/releases")).sort()).toEqual(["1.json", "2.json", "3.json"]);
    expect((await alta("status", "--history", "teaser-editor")).out).toMatch(/3 \* +1\.0\.0 .* rollback to 1/);

    // The game holds the rollback quest.
    await new Promise(r => setTimeout(r, 2100));
    const g = await (await fetch(`${base}/api/game?fresh=1`, { headers: H })).json();
    expect(g.game.branches.flatMap((b: any) => b.quests).map((q: any) => q.uid)).toContain("core.teaser-editor.rollback");

    // Nothing deleted: both versions kept, the replaced records and workspaces in the archive.
    expect(readdirSync(join(home, ".local/share/alta/charts/.versions/teaser-editor")).sort()).toEqual(["1.0.0", "1.1.0"]);
    const archive = join(home, ".local/share/archive");
    const archived = readdirSync(archive).flatMap(d => existsSync(join(archive, d, "alta-charts/teaser-editor")) ? readdirSync(join(archive, d, "alta-charts/teaser-editor")) : []);
    expect(archived.filter(f => /^release\./.test(f))).toHaveLength(2);
    const spaces = readdirSync(archive).flatMap(d => existsSync(join(archive, d, "openclaw")) ? readdirSync(join(archive, d, "openclaw")) : []);
    expect(spaces.filter(f => f.startsWith("workspace-editor.")).length).toBeGreaterThanOrEqual(2);
  }, 120000);

  it("an agent file edited by hand stops the upgrade with the list; --replace-edited archives it and goes on", async () => {
    writeFileSync(join(home, ".openclaw/workspace-editor/AGENTS.md"), "# Editor\n\nMy own words.\n");
    const t = await post("/api/charts/template", { id: "teaser-editor", values: {} });
    expect(t.body.edited).toEqual({ state: "edited", files: [{ agent: "editor", file: "AGENTS.md", state: "changed" }] });
    const up = await alta("upgrade", "teaser-editor", "--server", base, "--yes");
    expect(up.code).toBe(1);
    expect(up.err).toMatch(/agent files changed since they were installed:\n {2}changed +editor\/AGENTS\.md/);
    expect(up.err).toMatch(/--replace-edited/);
    expect((await post("/api/charts/install", { id: "teaser-editor" })).body.reason).toBe("FilesEdited");
    expect(release().revision).toBe(3);
    expect(soul()).toMatch(/My own words/);

    const go = await alta("upgrade", "teaser-editor", "--server", base, "--yes", "--replace-edited");
    expect(go.code, go.out + go.err).toBe(0);
    expect(soul()).toMatch(/Version two/);
    expect(release()).toMatchObject({ version: "1.1.0", revision: 4 });
    const archive = join(home, ".local/share/archive");
    const kept = readdirSync(archive).flatMap(d => existsSync(join(archive, d, "openclaw")) ? readdirSync(join(archive, d, "openclaw")).map(w => join(archive, d, "openclaw", w, "AGENTS.md")) : []);
    expect(kept.some(f => existsSync(f) && /My own words/.test(readFileSync(f, "utf8")))).toBe(true);
  }, 120000);

  it("a pinned release is skipped with its reason, upgrade and rollback alike, until unpinned", async () => {
    expect((await alta("chart", "pin", "teaser-editor", "--server", base)).code).toBe(2);
    const p = await alta("chart", "pin", "teaser-editor", "--reason", "keep it for the demo", "--server", base);
    expect(p.code, p.err).toBe(0);
    expect(release()).toMatchObject({ pinned: true, pinReason: "keep it for the demo" });
    expect((await alta("status", "--history", "teaser-editor")).out).toMatch(/current revision; pinned: keep it for the demo/);
    const up = await alta("upgrade", "teaser-editor", "--server", base, "--yes");
    expect(up.code).toBe(1);
    expect(up.err).toMatch(/teaser-editor skipped: pinned at 1\.1\.0 \(keep it for the demo\)/);
    expect((await post("/api/charts/install", { id: "teaser-editor" })).body).toMatchObject({ reason: "Pinned", pinReason: "keep it for the demo" });
    const rb = await alta("rollback", "teaser-editor", "--server", base, "--yes");
    expect(rb.code).toBe(1);
    expect(rb.err).toMatch(/skipped: pinned at 1\.1\.0: keep it for the demo/);
    expect(release().revision).toBe(4);
    expect((await alta("chart", "unpin", "teaser-editor", "--server", base)).code).toBe(0);
    expect(release().pinned).toBeUndefined();
    expect((await alta("rollback", "teaser-editor", "1", "--server", base)).out).toMatch(/the version and values of revision 1 \(1\.0\.0\)/);
  }, 60000);

  it("alta chart inspect reads a chart without installing it", async () => {
    const r = await alta("chart", "inspect", "teaser-editor");
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/^teaser-editor 1\.1\.0 \(agent\) {2}Video editor/);
    expect(r.out).toMatch(/read from: +a folder of ALTA_CHARTS/);
    expect(r.out).toMatch(/risk: +(low|medium|high)/);
    expect(r.out).toMatch(/agent: +editor \(Editor\): files agents\/editor\/SOUL\.md, agents\/editor\/AGENTS\.md/);
    const files = await alta("chart", "inspect", chart, "--files");
    expect(files.out).toMatch(/agents\/editor\/SOUL\.md +\d+ {2}[0-9a-f]{12}/);
    expect((await alta("chart", "inspect", "teaser-editor", "--file", "agents/editor/SOUL.md")).out).toMatch(/Version two/);
    expect((await alta("chart", "inspect", "teaser-editor", "--file", "../x.md")).code).toBe(2);
    const v = await alta("chart", "inspect", "teaser-editor", "--versions");
    expect(v.out).toMatch(/kept on this machine for a rollback: 1\.0\.0, 1\.1\.0/);
    expect(v.out).toMatch(/installed: 1\.1\.0, revision 4/);
    const j = JSON.parse((await alta("chart", "inspect", "teaser-editor", "--json")).out);
    expect(j).toMatchObject({ schema: "alta.inspect/1", chart: "teaser-editor", version: "1.1.0" });
    expect(["low", "medium", "high"]).toContain(j.risk.level);
    expect((await alta("chart", "inspect", "no-such-chart")).code).toBe(1);
    expect((await alta("chart", "inspect", "teaser-editor", "--reason", "x")).code).toBe(2);
  });
});
