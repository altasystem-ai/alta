// One owner per object (docs/standards/alta-chart-0.1.md, "One owner per object"; core/charts/owners.ts): an agent, an
// automation or an MCP server belongs to one installed chart. A second chart that declares it is refused at plan time
// (`alta install`, the template and install routes), naming the owner and what to rename; a removal never undoes what
// another installed chart declares too. And the scaffold names the agent after the chart, so two charts made with
// `alta chart new --kind agent` do not collide.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { conflictDetail, ownedBy, ownerConflicts, sharedWith } from "../core/charts/owners";
import { installPlan } from "../core/charts/plan";
import { chartScaffold } from "../packages/sdk/src/chart-scaffold";
import { validate } from "../packages/sdk/src/kinds";
import { calls, launchServer, sandboxEnv, type Running } from "./helpers/server";
import { main } from "../tools/cli/src/main";

const ROOT = join(import.meta.dirname, "..");
const scaffold = (id: string) => JSON.parse(chartScaffold(id, "agent").find(f => f.path === "chart.json")!.content);

/** A chart written by an older `alta chart new --kind agent`: its agent is `helper`, whatever the chart. */
function withAgent(dir: string, agent: string) {
  const f = join(dir, "chart.json"), c = JSON.parse(readFileSync(f, "utf8"));
  const was = c.agents[0].id;
  c.agents[0].id = agent;
  c.parts[0].args.agent = agent;
  c.parts[0].proof = c.proofs.ready = [{ type: "agent", id: agent }];
  c.proofs.alive[0].check = { type: "agent", id: agent };
  writeFileSync(f, JSON.stringify(c, null, 2) + "\n");
  renameSync(join(dir, "agents", was), join(dir, "agents", agent));
}

describe("the scaffold", () => {
  it("names the agent after the chart", () => {
    const c = scaffold("evening-note");
    expect(c.agents.map((a: { id: string }) => a.id)).toEqual(["evening-note"]);
    expect(c.parts[0].args).toEqual({ agent: "evening-note" });
    expect(c.proofs.ready).toEqual([{ type: "agent", id: "evening-note" }]);
    expect(chartScaffold("evening-note", "agent").map(f => f.path)).toEqual(expect.arrayContaining(["agents/evening-note/SOUL.md", "agents/evening-note/AGENTS.md"]));
    expect(scaffold("main").agents[0].id).toBe("main-agent");   // main is the runtime's own agent
    expect(ownerConflicts(scaffold("evening-note"), [scaffold("morning-brief")])).toEqual([]);
  });
});

describe("the engine's scaffold of an owner's own agent (engine/lib/alta_agent_repo.py)", () => {
  it("passes alta lint: only its source, not pushed yet, is a warning", () => {
    const repo = join(mkdtempSync(join(tmpdir(), "alta-own-agent-")), "acme-health");
    mkdirSync(repo);
    const made = spawnSync("python3", ["-I", join(ROOT, "engine/lib/alta_agent_repo.py"), "scaffold", repo, "medicine", "Medicine"], { encoding: "utf8" });
    expect(made.status, made.stderr).toBe(0);
    const files = Object.fromEntries((readdirSync(repo, { recursive: true, withFileTypes: true })).filter(e => e.isFile())
      .map(e => { const p = join(e.parentPath, e.name); return [relative(repo, p), { size: statSync(p).size, text: readFileSync(p, "utf8") }]; }));
    const r = validate(JSON.parse(readFileSync(join(repo, "chart.json"), "utf8")), { chartFiles: files, chartFolder: "acme-health" });
    expect(r.problems.map(p => p.message)).toEqual([]);
    expect(r.warnings.map(p => p.rule)).toEqual(["chart.source-placeholder"]);
  });
});

describe("owners (core/charts/owners.ts)", () => {
  const a = { ...scaffold("morning-brief"), automations: [{ key: "brief.daily" }], mcp: { github: { command: "x" } } };
  it("an agent, an automation, an MCP server: the first chart that declares it owns it", () => {
    expect(ownedBy(a)).toEqual([{ kind: "agent", id: "morning-brief" }, { kind: "automation", id: "brief.daily" }, { kind: "mcp", id: "github" }]);
    const b = { ...scaffold("evening-note"), agents: [{ id: "morning-brief" }], automations: [{ key: "brief.daily" }] };
    expect(ownerConflicts(b, [a])).toEqual([{ kind: "agent", id: "morning-brief", owner: "morning-brief" }, { kind: "automation", id: "brief.daily", owner: "morning-brief" }]);
    expect(ownerConflicts(a, [a])).toEqual([]);   // never itself
    expect(sharedWith(b, [a])).toEqual({ "agent:morning-brief": "morning-brief", "automation:brief.daily": "morning-brief" });
    expect(conflictDetail("evening-note", ownerConflicts(b, [a]))).toMatch(/^the agent morning-brief is owned by the chart morning-brief, installed here; .*in evening-note, rename the agent: its folder agents\/morning-brief\/ and its "id" in "agents"/);
  });
  it("a flow: two charts with a flow of the same id never meet in one place, and the refusal says what to rename", () => {
    const one = { ...scaffold("morning-brief"), flows: ["flows/week"] }, two = { ...scaffold("evening-note"), flows: ["flows/week", "flows/evening-post"] };
    expect(ownerConflicts(two, [one])).toEqual([{ kind: "flow", id: "week", owner: "morning-brief" }]);
    expect(sharedWith(two, [one])).toEqual({ "flow:week": "morning-brief" });
    expect(conflictDetail("evening-note", ownerConflicts(two, [one]))).toMatch(/^the flow week is owned by the chart morning-brief, installed here; .*rename the flow: its folder flows\/week\//);
  });
  it("no two charts of the catalog own the same object: they can all live in one space", () => {
    const dir = join(ROOT, "modules"), seen: Record<string, string> = {}, twice: string[] = [];
    for (const id of readdirSync(dir)) {
      if (!existsSync(join(dir, id, "chart.json"))) continue;
      for (const o of ownedBy(JSON.parse(readFileSync(join(dir, id, "chart.json"), "utf8")))) {
        const k = `${o.kind}:${o.id}`;
        if (seen[k]) twice.push(`${k}: ${seen[k]}, ${id}`); else seen[k] = id;
      }
    }
    expect(twice).toEqual([]);
  });
  it("the removal plan leaves out the undo of what another chart declares too", () => {
    const c = scaffold("evening-note");
    expect(installPlan(c).remove.steps.map(s => s.run?.do)).toEqual(["agent.archive"]);
    expect(installPlan(c, { keep: { "agent:evening-note": "morning-brief" } }).remove.steps).toEqual([]);
  });
});

describe("two charts, one agent, through the server", () => {
  const work = mkdtempSync(join(tmpdir(), "alta-owners-"));
  const env = sandboxEnv(undefined, { ALTA_CHARTS: join(work, "none") });
  // Signed in to Claude: the sign-in step of the mind a release picked holds at once (its check).
  writeFileSync(join(env.ALTA_USER_HOME, ".fake-claude-login"), "");
  const home = env.ALTA_USER_HOME;
  const state = join(home, ".local/state/alta/charts");
  let srv: Running | undefined, base = "", H: Record<string, string> = {};
  const alta = async (...argv: string[]) => {
    let out = "", err = "";
    const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd: work });
    return { code, out, err };
  };
  const post = async (path: string, body: unknown) => { const r = await fetch(base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
  const was: Record<string, string | undefined> = {};

  beforeAll(async () => {
    mkdirSync(join(work, "none"), { recursive: true });
    mkdirSync(join(state, "alta-os"), { recursive: true });
    writeFileSync(join(state, "alta-os", "release.json"), JSON.stringify({ chart: "alta-os", version: "0.1.0", revision: 1, installedAt: "2026-01-01T00:00:00.000Z", conditions: {}, folder: join(ROOT, "engine") }));
    for (const k of ["ALTA_TOKEN", "ALTA_USER_HOME", "ALTA_CHARTS", "ALTA_HOME"]) was[k] = process.env[k];
    process.env.ALTA_TOKEN = "test-token"; process.env.ALTA_USER_HOME = home; process.env.ALTA_CHARTS = env.ALTA_CHARTS; delete process.env.ALTA_HOME;
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
  });
  afterAll(() => {
    srv?.stop();
    for (const [k, v] of Object.entries(was)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  });

  it("alta chart new says how to go on: lint the folder, then install it", async () => {
    const r = await alta("chart", "new", "morning-brief", "--kind", "agent");
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/agents\/morning-brief\/SOUL\.md/);
    expect(r.out).toMatch(/next: edit the texts, then `alta lint \.\/morning-brief`, then `alta install \.\/morning-brief`/);
    withAgent(join(work, "morning-brief"), "helper");
  });

  it("the first chart installs; each proof is said once", async () => {
    const r = await alta("install", "./morning-brief", "--server", base, "--yes");
    expect(r.code, r.out + r.err).toBe(0);
    const proofs = r.out.slice(r.out.lastIndexOf("proofs:")).split("\n").filter(l => l.startsWith("  "));
    expect(proofs).toEqual(["  ok      chart morning-brief", "  ok      chart morning-brief: need mind", "  ok      signin", "  ok      model", "  ok      agent helper"]);
  }, 60000);

  it("a second chart with the same agent is refused at plan time, naming the owner and what to rename", async () => {
    expect((await alta("chart", "new", "evening-note", "--kind", "agent")).code).toBe(0);
    withAgent(join(work, "evening-note"), "helper");
    for (const yes of [[], ["--yes"]]) {
      const r = await alta("install", "./evening-note", "--server", base, ...yes);
      expect(r.code, r.out + r.err).toBe(1);
      expect(r.err).toMatch(/evening-note: the agent helper is owned by the chart morning-brief, installed here; a chart never shares it: in evening-note, rename the agent: its folder agents\/helper\/ and its "id" in "agents"/);
      expect(r.out).not.toMatch(/already there|recorded/);
    }
    expect(existsSync(join(state, "evening-note"))).toBe(false);
    // The refusal left no copy of it; read from the catalog, the server refuses it too.
    const copy = join(home, ".local/share/alta/charts/local/evening-note");
    expect(existsSync(copy)).toBe(false);
    cpSync(join(work, "evening-note"), copy, { recursive: true });
    const t = await post("/api/charts/template", { id: "evening-note" });
    expect(t.status).toBe(200);
    expect(t.body.refused).toMatchObject({ reason: "ObjectOwned", owned: [{ kind: "agent", id: "helper", owner: "morning-brief" }] });
    const i = await post("/api/charts/install", { id: "evening-note" });
    expect(i.status).toBe(409);
    expect(i.body).toMatchObject({ reason: "ObjectOwned" });
    expect((await post("/api/charts/consent", { id: "evening-note" })).status).toBe(409);
    expect(existsSync(join(state, "evening-note"))).toBe(false);
    // The owner itself is not refused.
    expect((await post("/api/charts/template", { id: "morning-brief" })).body.refused).toBeUndefined();
  }, 60000);

  it("a release that shares it already (made before this rule): its uninstall never archives the other chart's agent", async () => {
    // As an older version left it: evening-note recorded after morning-brief, with the same agent.
    mkdirSync(join(state, "evening-note"), { recursive: true });
    writeFileSync(join(state, "evening-note", "release.json"), JSON.stringify({ chart: "evening-note", version: "0.1.0", revision: 1, installedAt: new Date(Date.now() + 1000).toISOString(), conditions: {}, values: {},
      folder: join(home, ".local/share/alta/charts/local/evening-note") }));
    // The owner's plan is not refused; the later one's upgrade is.
    expect((await post("/api/charts/template", { id: "morning-brief" })).body.refused).toBeUndefined();
    expect((await post("/api/charts/template", { id: "evening-note" })).body.refused).toMatchObject({ reason: "ObjectOwned" });
    const plan = await alta("uninstall", "./evening-note", "--server", base);
    expect(plan.code, plan.err).toBe(0);
    expect(plan.out).not.toMatch(/agent\.archive/);
    expect(plan.out).toMatch(/kept: the agent helper, the chart morning-brief declares it too/);
    const before = calls(home).length;
    const un = await alta("uninstall", "./evening-note", "--server", base, "--yes");
    expect(un.code, un.out + un.err).toBe(0);
    expect(un.out).toMatch(/release evening-note: uninstalled, its record archived/);
    expect(calls(home).slice(before).filter(c => c.argv.includes("helper"))).toEqual([]);
    // morning-brief's own removal still puts its agent away.
    expect((await alta("uninstall", "morning-brief", "--server", base)).out).toMatch(/agent +agent\.archive \{"agent":"helper","chart":"morning-brief"\}/);
  }, 60000);
});
