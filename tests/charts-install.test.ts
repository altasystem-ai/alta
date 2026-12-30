// Installing an Agent Chart through the server (docs/standards/alta-chart-extensions-0.2.md §15), in a temporary home with the
// fakes: the catalog offers examples/chart-agent, admission writes the release record only, the game then holds the
// install quest, each of its steps is planned and run like any quest step, and the chart's proofs turn green. Then
// the remove quest undoes it, and the release goes to the archive.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chartToQuests } from "../core/quests/from-chart";
import { checkFragment } from "../core/quests/standard";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { main } from "../tools/cli/src/world/cli";
import { chartAt, pinnedBrief } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const game0 = JSON.parse(readFileSync(join(ROOT, "content/branches.json"), "utf8"));
const chartOf = (p: string) => chartAt(join(ROOT, p, "chart.json"));

describe("chartToQuests", () => {
  for (const p of ["examples/chart-agent/morning-brief", "examples/chart-agent/teaser-editor", "examples/chart-team/studio"]) it(`${p}: a valid fragment`, () => {
    const f = chartToQuests(chartOf(p), { removing: true, values: p.endsWith("studio") ? { folder: "~/Drafts" } : {} });
    expect(checkFragment(f, game0, { generated: true })).toEqual([]);
    const install = f.quests[0];
    expect(install.uid).toBe(`core.${chartOf(p).id}.install`);
    expect(install.steps[0]).toMatchObject({ id: "consent", kind: "choice" });
  });
  it("resolves values into literal arguments, asks a pairing code at its step, and fills the chart of agent.create", () => {
    const f = chartToQuests(pinnedBrief(), { values: { hour: "06:45" } });
    const steps = f.quests[0].steps as any[];
    expect(steps.find(s => s.id === "signin-telegram-pairing")).toMatchObject({ inputs: [{ id: "code", kind: "text" }], run: { args: { channel: "telegram", code: { input: "code" } } } });
    expect(steps.find(s => s.id === "signin-telegram")).toMatchObject({ inputs: [{ id: "token", kind: "secret" }] });
    expect(steps.find(s => s.id === "part-agent").run.args).toEqual({ agent: "brief", chart: "morning-brief" });
    expect(steps.find(s => s.id === "requires-alta-os")).toMatchObject({ check: { type: "chart", id: "alta-os" } });
    expect(f.quests).toHaveLength(1);
  });
  it("the consent step says what the chart repairs by itself and reports, and what is always asked (RFC 0004 5c)", () => {
    const hint = (o = {}) => (chartToQuests(chartOf("examples/chart-agent/morning-brief"), o).quests[0].steps[0] as any).hint;
    expect(hint().en).toMatch(/\n\nFixed without asking, and reported:\n- Reconnect Telegram\nAlways asked:\n- Run morning-brief again: it may cost money\.\n- Sign in to Claude again: a person must act\./);
    expect(hint().fr).toMatch(/\n\nRéparé sans demander, et signalé :\n- Reconnecter Telegram\nToujours demandé :\n- Refaire tourner morning-brief : ça peut coûter de l'argent\./);
    const os = chartToQuests(chartOf("engine"), { values: { name: "Nova" } }).quests[0].steps[0] as any;
    expect(os.hint.en).toContain("Fixed without asking, and reported:\n- Free disk space\n- Restart Ollama\n- Restart the memory's server\n- Put back OpenClaw's last settings that worked\n- Restart OpenClaw\n- Go back to the last OpenClaw version that worked\n- Link Alta to OpenClaw\n- Put Alta's rules back in the agent's instructions\n- Give Alta's automations their new text\n- Download qwen3-embedding:0.6b again");
    expect(os.hint.fr).toContain("Réparé sans demander, et signalé :\n- Libérer de la place sur le disque\n- Relancer Ollama");
    const asked = chartToQuests(chartOf("engine"), { values: { name: "Nova" }, repairPolicy: "ask" }).quests[0].steps[0] as any;
    expect(asked.hint.en).toContain("Asked before it runs (this machine asks before every repair):\n- Free disk space\n- Restart Ollama");
    expect(asked.hint.en).not.toContain("Fixed without asking");
  });
});

describe("the server installs a chart", () => {
  const env = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "examples/chart-agent") });
  // The port is the one the system picks: base and Origin are known once the server listens.
  let srv: Running | undefined, base = "", H: Record<string, string> = {};
  const post = async (path: string, body: unknown) => { const r = await fetch(base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  // "Check again" runs the checks at most once every 2 s.
  const game = async () => { await new Promise(r => setTimeout(r, 2100)); return (await (await fetch(`${base}/api/game?fresh=1`, { headers: H })).json()); };
  const quest = (g: any, uid: string) => g.game.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === uid);
  const checkOf = (g: any, c: any) => g.checks[JSON.stringify(Object.keys(c).sort().reduce((o: any, k) => ({ ...o, [k]: c[k] }), {}))];
  /** Plans a step of the game and runs it with the owner's yes. */
  async function runStep(uid: string, step: string, values: Record<string, unknown> = {}) {
    const p = await post("/api/runs/plan", { quest: uid, step, values });
    expect(p.status, JSON.stringify(p.body)).toBe(200);
    const r = await post("/api/runs/run", { planId: p.body.planId, agree: true });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    for (let i = 0; i < 100; i++) {
      const v = await (await fetch(`${base}/api/runs/${r.body.id}`, { headers: H })).json();
      if (v.state !== "running") return v;
      await new Promise(res => setTimeout(res, 50));
    }
    throw new Error("the run did not end");
  }

  beforeAll(async () => {
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  });
  afterAll(() => srv?.stop());

  it("from zero to green, then removed", async () => {
    const list = (await (await fetch(`${base}/api/charts`, { headers: H })).json()).charts;
    const ve = list.find((c: any) => c.id === "teaser-editor");
    expect(ve).toMatchObject({ version: "0.2.0", kind: "agent", installable: { ok: true } });
    expect(ve.installed).toBeUndefined();

    expect((await post("/api/charts/install", { id: "teaser-editor", values: { nope: 1 } })).status).toBe(400);
    const a = await post("/api/charts/install", { id: "teaser-editor", values: { rushes: "~/Movies/Alta/inbox" } });
    expect(a.status, JSON.stringify(a.body)).toBe(200);
    expect(a.body.quest).toBe("core.teaser-editor.install");
    const rel = join(env.ALTA_USER_HOME, ".local/state/alta/spaces/default/charts/teaser-editor/release.json");
    expect(statSync(rel).mode & 0o777).toBe(0o600);
    expect(JSON.parse(readFileSync(rel, "utf8"))).toMatchObject({ chart: "teaser-editor", version: "0.2.0", values: { rushes: "~/Movies/Alta/inbox" } });

    let g = await game();
    expect(g.charts).toEqual({ "teaser-editor": "0.2.0" });
    const q = quest(g, "core.teaser-editor.install");
    expect(q.steps.map((s: any) => s.id)).toEqual(["consent", "requires-alta-os", "need-mind", "signin-need-claude", "part-bind-need-mind", "part-agent-editor", "part-auto-watch", "value-rushes", "ready-1"]);
    // Given in the install dialog: the need and the value are answered (the release holds them).
    expect(checkOf(g, { type: "chart", id: "teaser-editor", need: "mind" })?.status).toBe("pass");
    expect(checkOf(g, { type: "chart", id: "teaser-editor", value: "rushes" })?.status).toBe("pass");
    expect(checkOf(g, { type: "agent", id: "editor" })?.status).toBe("fail");

    const agent = await runStep("core.teaser-editor.install", "part-agent-editor");
    expect(agent.state, JSON.stringify(agent)).toBe("ok");
    const watch = await runStep("core.teaser-editor.install", "part-auto-watch");
    expect(watch.state, JSON.stringify(watch)).toBe("ok");
    g = await game();
    expect(checkOf(g, { type: "agent", id: "editor" })?.status).toBe("pass");
    expect(existsSync(join(env.ALTA_USER_HOME, ".openclaw/workspace-editor/SOUL.md"))).toBe(true);

    expect((await post("/api/charts/forget", { id: "teaser-editor" })).status).toBe(409);
    // Asked, not agreed to: its remove quest can be read and planned, and nothing is marked.
    const rm = await post("/api/charts/remove/plan", { id: "teaser-editor" });
    expect(rm.body).toMatchObject({ quest: "core.teaser-editor.remove", steps: 2, removing: false });
    const removing = () => JSON.parse(readFileSync(rel, "utf8")).removing;
    g = await (await fetch(`${base}/api/game?quest=core.teaser-editor.remove`, { headers: H })).json();
    expect(quest(g, "core.teaser-editor.remove").steps.map((s: any) => s.id)).toEqual(["undo-auto-watch", "undo-agent-editor"]);
    const planned = await post("/api/runs/plan", { quest: "core.teaser-editor.remove", step: "undo-auto-watch", values: {} });
    expect(planned.status, JSON.stringify(planned.body)).toBe(200);
    expect((await post("/api/runs/run", { planId: planned.body.planId, agree: false })).status).toBe(400);
    expect(removing()).toBeUndefined();
    g = await game();
    expect(quest(g, "core.teaser-editor.remove")).toBeUndefined();
    // Agreeing to its first step begins the removal.
    expect((await runStep("core.teaser-editor.remove", "undo-auto-watch")).state).toBe("ok");
    expect(removing()).toBe(true);
    g = await game();
    expect(quest(g, "core.teaser-editor.remove").steps.map((s: any) => s.id)).toEqual(["undo-auto-watch", "undo-agent-editor"]);
    expect((await runStep("core.teaser-editor.remove", "undo-agent-editor")).state).toBe("ok");
    g = await game();
    expect(checkOf(g, { type: "agent", id: "editor" })?.status).toBe("fail");
    expect((await post("/api/charts/forget", { id: "teaser-editor" })).status).toBe(200);
    expect(existsSync(rel)).toBe(false);
    const archive = join(env.ALTA_USER_HOME, ".local/share/archive");
    expect(readdirSync(archive).length).toBeGreaterThan(0);
    expect((await game()).charts).toEqual({});
  }, 40000);

  it("what the plugins of a removed chart wrote goes to the archive: installed again, they start empty", async () => {
    expect((await post("/api/charts/install", { id: "people-notes" })).status).toBe(200);
    const data = join(env.ALTA_USER_HOME, ".local/share/alta/plugins/default/people-notes");
    mkdirSync(join(data, "people"), { recursive: true });
    writeFileSync(join(data, "people/people.jsonl"), "{}\n");
    expect((await post("/api/charts/remove", { id: "people-notes" })).status).toBe(200);
    expect(existsSync(join(data, "people/people.jsonl"))).toBe(true);
    expect((await post("/api/charts/forget", { id: "people-notes" })).status).toBe(200);
    expect(existsSync(data)).toBe(false);
    const archive = join(env.ALTA_USER_HOME, ".local/share/archive");
    expect(readdirSync(archive, { recursive: true }).filter(f => /alta-charts\/people-notes\/plugins\/.*people\/people\.jsonl$/.test(String(f)))).toHaveLength(1);
  });

  it("alta install, status, upgrade, uninstall: the same, from a terminal", async () => {
    const was = { token: process.env.ALTA_TOKEN, home: process.env.ALTA_USER_HOME };
    process.env.ALTA_TOKEN = "test-token";
    process.env.ALTA_USER_HOME = env.ALTA_USER_HOME;
    const alta = async (...argv: string[]) => {
      let out = "", err = "";
      const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd: ROOT });
      return { code, out, err };
    };
    try {
      const d = mkdtempSync(join(tmpdir(), "alta-values-"));
      writeFileSync(join(d, "values.json"), JSON.stringify({ rushes: "~/Movies/Alta/inbox" }));
      // It requires alta-os: refused before anything is recorded.
      const early = await alta("install", "teaser-editor", "--server", base, "--yes");
      expect(early.code).toBe(1);
      expect(early.err).toMatch(/requires alta-os, not installed here: alta install alta-os, first/);
      expect(existsSync(join(env.ALTA_USER_HOME, ".local/state/alta/spaces/default/charts/teaser-editor/release.json"))).toBe(false);
      // Signed in to Claude: the sign-in step of the mind the release picked holds at once (its check).
      writeFileSync(join(env.ALTA_USER_HOME, ".fake-claude-login"), "");
      // alta-os as an installed release (its own chart comes with the engine).
      const os = join(env.ALTA_USER_HOME, ".local/state/alta/charts/alta-os");
      mkdirSync(os, { recursive: true });
      writeFileSync(join(os, "release.json"), JSON.stringify({ chart: "alta-os", version: "0.1.0", revision: 1, installedAt: new Date().toISOString(), conditions: {}, folder: join(ROOT, "engine"), values: { name: "Nova", slug: "nova", "display-name": "Maya", language: "en", timezone: "Europe/Paris" } }));
      // Installed, and older than the one it asks for: the upgrade is the way, never "not installed".
      const old = await alta("install", "flows-inngest", "--server", base, "--yes");
      expect(old.code).toBe(1);
      expect(old.err).toMatch(/flows-inngest requires alta-os >=0\.5\.0, and 0\.1\.0 is installed here: alta upgrade alta-os, first/);
      expect(old.err).not.toMatch(/not installed here/);
      // The runtime chart alta-os requires comes with its own part `machine`: its upgrade never asks to install it first.
      const own = await alta("upgrade", "alta-os", "--server", base);
      expect(own.err).not.toMatch(/runtime-openclaw/);
      expect(own.code, own.out + own.err).toBe(0);
      const plan = await alta("install", "teaser-editor", "--values", join(d, "values.json"), "--server", base);
      expect(plan.code, plan.err).toBe(0);
      expect(plan.out).toMatch(/parts:\n {2}bind-need-mind +runtime\.bind .*\n {2}agent-editor +agent\.create/);
      expect(plan.out).toMatch(/Nothing changed/);
      expect(existsSync(join(env.ALTA_USER_HOME, ".local/state/alta/spaces/default/charts/teaser-editor/release.json"))).toBe(false);

      const inst = await alta("install", "teaser-editor", "--values", join(d, "values.json"), "--server", base, "--yes");
      expect(inst.code, inst.out + inst.err).toBe(0);
      expect(inst.out).toMatch(/revision 1: recorded/);
      expect(inst.out).toMatch(/part-agent-editor: /);
      expect(inst.out).toMatch(/ok {6}agent editor/);
      expect((await alta("install", "teaser-editor", "--server", base)).err).toMatch(/alta upgrade teaser-editor/);
      expect((await alta("status", "--history", "teaser-editor")).out).toMatch(/1 \* +0\.2\.0 /);

      const up = await alta("upgrade", "teaser-editor", "--server", base, "--yes");
      expect(up.code, up.out + up.err).toBe(0);
      expect(up.out).toMatch(/revision 1 \(0\.2\.0\) → revision 2/);
      expect(up.out).toMatch(/part-agent-editor: already there/);
      expect(JSON.parse(readFileSync(join(env.ALTA_USER_HOME, ".local/state/alta/spaces/default/charts/teaser-editor/release.json"), "utf8"))).toMatchObject({ revision: 2, values: { rushes: "~/Movies/Alta/inbox" } });

      const un = await alta("uninstall", "teaser-editor", "--server", base, "--yes");
      expect(un.code, un.out + un.err).toBe(0);
      expect(un.out).toMatch(/uninstalled, its record archived/);
      expect((await alta("status", "--history", "teaser-editor")).out).toMatch(/teaser-editor is not installed now/);
    } finally {
      for (const [k, v] of [["ALTA_TOKEN", was.token], ["ALTA_USER_HOME", was.home]] as const) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    }
  }, 60000);
});
