// An update of an installed chart, driven by the server to its end (docs/standards/alta-chart-0.1.md §14 "Automatic
// updates", §15 "An upgrade takes away a removed part"): the agent keeps what it wrote; a part one version dropped goes
// away even when the next version comes before its step ran, by that version's plan or by the removal; the guard never
// writes over a run that ended while it read. In a temporary home with the fake OpenClaw and ALTA_SANDBOX=1.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const CHARTS = mkdtempSync(join(tmpdir(), "alta-charts-")), FOLDER = join(CHARTS, "two-parts");
const env = sandboxEnv(undefined, { ALTA_CHARTS: CHARTS });
Object.assign(process.env, env);
const HOME = realpathSync(env.ALTA_USER_HOME);
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const T = (en: string) => ({ en, fr: en });
const agent = (id: string) => ({ id, name: T(id), files: ["SOUL.md"], model: { id: "ollama/qwen3:8b" }, permissions: { tools: { allow: ["fs.read"], deny: ["shell.run"] } } });
const part = (id: string, name = `agent-${id}`) => ({ id: name, do: "agent.create", args: { agent: id }, undo: "archive", proof: [{ type: "agent", id }] });
const id = "two-parts", file = join(HOME, ".local/state/alta/spaces/default/charts/two-parts/release.json");
/** The chart in the catalog, at a version, with these agents (`parts`: other ids for their parts). */
const put = (version: string, ids: string[], soul = "", parts = ids.map(x => part(x))) => {
  for (const x of ids) { mkdirSync(join(FOLDER, "agents", x), { recursive: true }); writeFileSync(join(FOLDER, "agents", x, "SOUL.md"), `# ${x}\n${soul}`); }
  writeFileSync(join(FOLDER, "chart.json"), JSON.stringify({ schema: "alta.chart/0.1", id, version, kind: "team", title: T("Two"), summary: T("Two agents."), author: "someone", license: "MIT", price: "free", origin: "community", privacy: "personal", locality: "local",
    source: { git: "https://example.invalid/you/two-parts", commit: "0".repeat(40), sha256: "0".repeat(64) }, support: { platforms: [{ os: "macos" }] }, capabilities: ["install"], space: { scope: "space" },
    agents: ids.map(agent), parts, proofs: { ready: [{ type: "agent", id: "alpha" }] } }));
};
const rec = () => JSON.parse(readFileSync(file, "utf8"));
let R: any, G: any, AD: any, engine: any;
const listed = async () => { const { agentListed } = await import("../runtimes/openclaw/exec/agent-chart.mjs" as any); return Object.fromEntries(await Promise.all(["alpha", "beta", "gamma"].map(async a => [a, await agentListed(a)]))); };
const steps = async (what = "install") => { const { g } = await G.quests({ install: [id] }); return g.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === `core.two-parts.${what}`).steps.map((s: any) => s.id); };
/** The automatic update, as the server makes it: the new revision, then its steps. */
const update = async () => { const [row] = await R.updateDueCharts(mac, { drivable: G.servesPlan }); expect(row).toMatchObject({ ok: true }); const d = await AD.driveAgreed(id, { space: row.space, rewrite: row.rewrite, run: engine }); R.updateDriven(id); return d; };

beforeAll(async () => {
  mkdirSync(join(HOME, ".config/alta"), { recursive: true });
  writeFileSync(join(HOME, ".config/alta/system.toml"), `target = "m-test01"\n`);
  R = await import("../server/lib/releases.mjs" as any); G = await import("../server/game.mjs" as any);
  AD = await import("../server/charts/auto-drive.mjs" as any);
  const C = await import("../server/charts/conditions.mjs" as any);
  const { createEngine } = await import("../server/runs/engine.mjs" as any);
  engine = createEngine({ caps: { install: true }, host: mac, onStart: (r: any) => C.partStarted(r.tag), onEnd: (r: any) => { if (r.tag?.undo) C.undoEnded(r.tag, r); else if (r.tag) void C.partEnded(r.tag, r); } });
  put("1.0.0", ["alpha", "gamma", "beta"]);
  await R.consent({ id }, mac);
  await AD.driveAgreed(id, { run: engine });
}, 60000);

describe("an update driven by the server", () => {
  it("writes the agent's new text and leaves its memory where it is", async () => {
    expect(await listed()).toEqual({ alpha: true, beta: true, gamma: true });
    const ws = join(HOME, ".openclaw/workspace-alpha");
    writeFileSync(join(ws, "MEMORY.md"), "No nuts.\n");
    put("1.1.0", ["alpha", "gamma", "beta"], "One more line.\n");
    expect((await update()).ran).toContain("part-agent-alpha");
    expect(readFileSync(join(ws, "SOUL.md"), "utf8")).toContain("One more line");
    expect(existsSync(join(ws, "MEMORY.md"))).toBe(true);
  }, 60000);

  it("the guard's round never writes over a run that ended while it read the proof", async () => {
    const guard = await import("../server/charts/guard.mjs" as any);
    writeFileSync(file, JSON.stringify({ ...rec(), conditions: { ...rec().conditions, "part-agent-beta": { state: "Unknown", reason: "JobLost", since: "2026-12-25T00:00:00Z" } } }));
    let once = false;
    const check = async (c: any) => {
      if (c.type !== "agent" || c.id !== "beta" || once) return { status: "pass" };
      once = true;   // read as not there yet; meanwhile the owner's run puts it there
      R.setPartCondition(id, "part-agent-beta", { state: "Running" }); R.setPartCondition(id, "part-agent-beta", { state: "Ready" });
      return { status: "fail" };
    };
    await guard.guardOnce({ caps: {}, check, send: null });
    expect(once).toBe(true);
    expect(rec().conditions["part-agent-beta"].state).toBe("Ready");
  }, 60000);

  it("a part that only changed its id takes nothing away", async () => {
    put("1.2.0", ["alpha", "gamma", "beta"], "One more line.\n", [part("alpha"), part("gamma"), part("beta", "second")]);
    await update();
    expect(rec()).not.toHaveProperty("retiring");
    expect((await listed()).beta).toBe(true);
  }, 60000);

  it("what a version dropped is taken away by the next one, when its step had not run", async () => {
    put("2.0.0", ["alpha", "gamma"], "One more line.\n");
    await R.admit({ id }, mac);   // the server stops here: none of its steps ran
    expect(rec().retiring).toEqual([{ id: "second", revision: 3 }]);
    put("2.1.0", ["alpha", "gamma"], "One more line.\n");
    expect(R.template({ id }, mac).plan.install.steps.map((s: any) => s.id)).toContain("retire-second");
    expect((await update()).ran).toContain("retire-second");
    expect(await listed()).toEqual({ alpha: true, beta: false, gamma: true });
    // Once taken away, no later version plans it again.
    put("2.2.0", ["alpha", "gamma"], "One more line.\n");
    await update();
    expect(rec()).not.toHaveProperty("retiring");
    expect(await steps()).not.toContain("retire-second");
  }, 60000);

  it("the removal takes away what a version dropped and no step took", async () => {
    put("3.0.0", ["alpha", "delta"], "One more line.\n");
    await R.admit({ id }, mac);
    R.markRemoving(id);
    expect(await steps("remove")).toEqual(["undo-agent-delta", "undo-agent-alpha", "undo-agent-gamma"]);
  }, 60000);
});
