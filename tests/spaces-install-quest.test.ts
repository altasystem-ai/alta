// The install quest of an instance in any space (RFC 0020 §3, §5): the same chart installed in two spaces is served as
// two quests whose uids name their space (`core.<space>.<chart>.install`); each one's steps run with the instance's
// runtime names (`<space>--<id>`) and its own Alta server; the conditions its part steps write go to that instance's
// record; each instance has its own token for Alta's server; removing one leaves the other intact. In a temporary home
// with the fake OpenClaw and ALTA_SANDBOX=1.
import { cpSync, existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { chartQuestOf, chartQuestUid, installQuestChart } from "../core/quests/from-chart";
import { chartAt, readJson, writtenAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
// A copy of the example `social-posts`, alone in its space: no role, no shared server, no need; its agent says events.
const CHARTS = mkdtempSync(join(tmpdir(), "alta-charts-"));
const WRITER = join(CHARTS, "posts-writer");
cpSync(join(ROOT, "examples/chart-agent/social-posts"), WRITER, { recursive: true });
{
  const c = writtenAt(WRITER), engine = c.extensions["ai.altasystem.engine"];
  c.name = "posts-writer";
  delete engine.space;
  engine.needs = { model: { model: "ollama/llama3.2" } };
  engine.agents = { writer: { tools: ["mcp.alta.event_emit"] } };
  c.agents.writer.tools = ["fs.write"];
  writeFileSync(join(WRITER, "chart.json"), JSON.stringify(c, null, 2));
}
const env = sandboxEnv(undefined, { ALTA_CHARTS: CHARTS });
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);
const json = (f: string) => readJson(f);
const state = (...p: string[]) => join(HOME, ".local/state/alta", ...p);
const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const SPACES = ["atelier-nord", "atelier-sud"];

describe("the uid of an instance's generated quest", () => {
  it("names the space outside the machine scope and default, and is read back", () => {
    expect(chartQuestUid("posts-writer")).toBe("core.posts-writer.install");
    expect(chartQuestUid("posts-writer", "default")).toBe("core.posts-writer.install");
    expect(chartQuestUid("posts-writer", "machine", "remove")).toBe("core.posts-writer.remove");
    expect(chartQuestUid("posts-writer", "atelier-nord")).toBe("core.atelier-nord.posts-writer.install");
    expect(chartQuestOf("core.atelier-nord.posts-writer.rollback")).toEqual({ branch: "core", space: "atelier-nord", chart: "posts-writer", what: "rollback" });
    expect(installQuestChart("core.atelier-nord.posts-writer.install")).toBe("atelier-nord/posts-writer");
    expect(installQuestChart("core.posts-writer.install")).toBe("posts-writer");
    // `default` and `machine` are never written as a space of a uid
    for (const x of ["core.default.posts-writer.install", "core.machine.posts-writer.install", "core.a.b.c.install", "core.atelier-nord.posts-writer.remove"]) expect(installQuestChart(x)).toBeUndefined();
  });
});

describe("an automation of an instance of a space", () => {
  it("is named by its runtime name at its step, its removal and its retirement: <space>--<key>", async () => {
    const { installPlan } = await import("../core/charts/plan");
    const lead = json(join(ROOT, "modules/team-lead/chart.json"));
    const keyOf = (steps: any[], id: string) => steps.find(s => s.id === id)?.run.args.key;
    const values = { "report-day": "monday" };
    expect(keyOf(installPlan(lead, { values }).install.steps, "part-auto-report-monday")).toBe("report-monday");
    expect(keyOf(installPlan(lead, { values, space: "default" }).install.steps, "part-auto-report-monday")).toBe("report-monday");
    const p = installPlan(lead, { values, space: "atelier-nord" });
    expect(keyOf(p.install.steps, "part-auto-report-monday")).toBe("atelier-nord--report-monday");
    expect(keyOf(p.remove.steps, "undo-auto-report-monday")).toBe("atelier-nord--report-monday");
  });
  it("a value that only contains sk- inside a word is not taken for a secret", async () => {
    const { SECRETISH } = await import("../server/exec/args.mjs" as any);
    expect(SECRETISH.test("ask-owner")).toBe(false);
    expect(SECRETISH.test("sk-ant0123")).toBe(true);
  });
});

describe("one chart installed in two spaces", () => {
  let R: any, G: any, C: any, T: any, engine: any, partTag: any, runCheck: any;
  const servers = () => { const f = join(HOME, ".fake-openclaw-config.json"); return existsSync(f) ? json(f)["mcp.servers"] ?? {} : {}; };
  const quest = async (space: string, what = "install") => {
    const { g } = await G.quests({ install: [`${space}/posts-writer`] });
    return g.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === chartQuestUid("posts-writer", space, what as any));
  };
  /** Plans and runs one step of the server's own quest, tagged as the runs route tags it, then waits for its condition. */
  const runStep = async (q: any, id: string) => {
    const step = q.steps.find((s: any) => s.id === id);
    expect(step, `${q.uid}/${id}`).toBeDefined();
    const tag = partTag(q, step);
    const p = await engine.planStep(step, {}, {}, { tag }).catch((e: any) => { throw new Error(`${id}: ${JSON.stringify(e.body ?? e.message)}`); });
    const r = await engine.run(p.planId, { agree: true, wait: true });
    expect(r, JSON.stringify(r)).toMatchObject({ state: "ok" });
    return { step, tag };
  };

  beforeAll(async () => {
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: [
      { id: "default", title: "This machine", createdAt: "2026-12-14T01:00:00Z" },
      { id: "atelier-nord", title: "Atelier Nord", createdAt: "2026-12-14T01:00:00Z" },
      { id: "atelier-sud", title: "Atelier Sud", createdAt: "2026-12-14T01:00:00Z" }] }));
    R = await import("../server/lib/releases.mjs" as any);
    G = await import("../server/game.mjs" as any);
    C = await import("../server/lib/charts.mjs" as any);
    T = await import("../server/alta-mcp/tokens.mjs" as any);
    ({ partTag } = await import("../server/charts/conditions.mjs" as any));
    ({ runCheck } = await import("../server/checks/index.mjs" as any));
    (await import("../server/lib/mode.mjs" as any)).setListenPort(8791);
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    const { partStarted, partEnded } = await import("../server/charts/conditions.mjs" as any);
    let ended: Promise<unknown> = Promise.resolve();
    engine = createEngine({ caps: { install: true }, host: mac, onStart: (r: any) => partStarted(r.tag), onEnd: (r: any) => { if (r.tag) ended = partEnded(r.tag, r); } });
    (engine as any).ended = () => ended;
  }, 60000);

  it("before any release, each space's install quest is served on ask, consent first, with its own uid", async () => {
    for (const s of SPACES) {
      const q = await quest(s);
      expect(q, s).toBeDefined();
      expect(q.steps[0]).toMatchObject({ id: "consent", check: { type: "chart", id: "posts-writer", space: s } });
      expect(await G.servesPlan("posts-writer", s)).toBe(true);
    }
    // the bare uid is default's
    expect(await G.servesPlan("posts-writer")).toBe(true);
  });

  it("the consent of each writes its own record; the quests then come from the releases, with the runtime names of their space", async () => {
    for (const s of SPACES) {
      const r = await R.consent({ id: "posts-writer", space: s }, mac).catch((e: any) => { throw new Error(JSON.stringify(e.body)); });
      expect(r).toMatchObject({ space: s, revision: 1, written: true, quest: `core.${s}.posts-writer.install` });
      expect(json(state("spaces", s, "charts/posts-writer/release.json"))).toMatchObject({ chart: "posts-writer", space: s });
    }
    expect(C.release("posts-writer")).toBeNull();   // nothing in default
    const { g } = await G.quests();
    const uids = g.branches.flatMap((b: any) => b.quests.map((q: any) => q.uid));
    expect(uids).toEqual(expect.arrayContaining(SPACES.map(s => `core.${s}.posts-writer.install`)));
    expect(uids).not.toContain("core.posts-writer.install");
    for (const s of SPACES) {
      const q = await quest(s);
      expect((await runCheck(q.steps[0].check, { home: HOME })).status).toBe("pass");
      const part = q.steps.find((x: any) => x.id === "part-agent-writer");
      expect(part.run).toMatchObject({ do: "agent.create", args: { agent: "writer", chart: "posts-writer", space: s } });
      expect(part.check).toEqual({ type: "agent", id: `${s}--writer` });
      expect(q.steps.find((x: any) => x.id === "part-alta").run).toMatchObject({ do: "alta.connect", args: { chart: "posts-writer", space: s } });
    }
  });

  it("each quest's part steps run in its space: their conditions go to that instance's record, each with its own Alta server and token", async () => {
    for (const s of SPACES) {
      const q = await quest(s);
      const { tag } = await runStep(q, "part-alta");
      expect(tag).toMatchObject({ chart: "posts-writer", space: s, step: "part-alta" });
      await (engine as any).ended();
    }
    // What the runtime receives for each instance's agent: its runtime name, the owner label with its space, its own
    // Alta server. (Running agent.create itself is the runtime adapter's: its arguments carry `space`.)
    const { renderOf } = await import("../server/exec/agent-chart.mjs" as any);
    const { altaServerName: an } = await import("../core/spaces/spaces" as any);
    for (const s of SPACES) {
      const q = await quest(s);
      const input = renderOf(q.steps.find((x: any) => x.id === "part-agent-writer").run.args);
      expect(input).toMatchObject({ chart: "posts-writer", agent: `${s}--writer`, owner: { chart: "posts-writer", revision: 1, space: s }, alta: an(s, "posts-writer") });
    }
    const nord = json(state("spaces/atelier-nord/charts/posts-writer/release.json")), sud = json(state("spaces/atelier-sud/charts/posts-writer/release.json"));
    for (const r of [nord, sud]) expect(r.conditions["part-alta"]).toMatchObject({ state: "Ready" });
    expect(existsSync(state("charts/posts-writer"))).toBe(false);
    expect(existsSync(state("spaces/default/charts/posts-writer"))).toBe(false);
    const { altaServerName } = await import("../core/spaces/spaces" as any);
    const [n, s] = SPACES.map(x => altaServerName(x, "posts-writer"));
    expect(n).not.toBe(s);
    expect(Object.keys(servers())).toEqual(expect.arrayContaining([n, s]));
    for (const x of SPACES) expect(T.hasToken(x, "posts-writer", HOME)).toBe(true);
    expect(existsSync(state("spaces/atelier-nord/charts/posts-writer/alta-token.json"))).toBe(true);
    expect(existsSync(state("spaces/atelier-sud/charts/posts-writer/alta-token.json"))).toBe(true);
    for (const x of SPACES) expect((await runCheck({ type: "alta-mcp", chart: "posts-writer", space: x }, { home: HOME })).status).toBe("pass");
  });

  it("removing one: its remove quest names its space; the other keeps its record, conditions, agent, server and token", async () => {
    expect(R.markRemoving("posts-writer", "atelier-nord")).toMatchObject({ space: "atelier-nord", quest: "core.atelier-nord.posts-writer.remove" });
    const { g } = await G.quests();
    const rm = g.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === "core.atelier-nord.posts-writer.remove");
    expect(rm.steps.map((x: any) => [x.id, x.run.do, x.run.args.space])).toEqual([["undo-agent-writer", "agent.archive", "atelier-nord"], ["undo-alta", "alta.disconnect", "atelier-nord"]]);
    expect(g.branches.flatMap((b: any) => b.quests).some((q: any) => q.uid === "core.atelier-sud.posts-writer.remove")).toBe(false);
    for (const st of rm.steps.filter((x: any) => x.id === "undo-alta")) {
      const p = await engine.planStep(st, {}, {}, { tag: partTag(rm, st) });
      // A removal writes no part condition: its tag names the step, whose run, ended well, the release notes.
      expect(partTag(rm, st)).toEqual({ undo: { chart: "posts-writer", space: "atelier-nord", step: "undo-alta" } });
      expect(st.check).toEqual({ type: "chart", id: "posts-writer", undone: "undo-alta", space: "atelier-nord" });
      expect(await engine.run(p.planId, { agree: true, wait: true })).toMatchObject({ state: "ok" });
    }
    expect(R.forget("posts-writer", "atelier-nord")).toMatchObject({ space: "atelier-nord" });
    const { altaServerName } = await import("../core/spaces/spaces" as any);
    expect(servers()[altaServerName("atelier-nord", "posts-writer")]).toBeUndefined();
    expect(T.hasToken("atelier-nord", "posts-writer", HOME)).toBe(false);
    expect(C.release("posts-writer", "atelier-nord")).toBeNull();
    const sud = json(state("spaces/atelier-sud/charts/posts-writer/release.json"));
    expect(sud.conditions["part-alta"]).toMatchObject({ state: "Ready" });
    expect(servers()[altaServerName("atelier-sud", "posts-writer")]).toBeDefined();
    expect(T.hasToken("atelier-sud", "posts-writer", HOME)).toBe(true);
    expect((await runCheck({ type: "alta-mcp", chart: "posts-writer", space: "atelier-sud" }, { home: HOME })).status).toBe("pass");
    expect((await quest("atelier-sud"))?.steps.length).toBeGreaterThan(1);
  });
});
