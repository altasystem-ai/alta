// The guard reads every instance (RFC 0020 §5, §11): an instance of a space other than `default` is read with the
// runtime names of its objects (`<space>--<id>`), and its readings, incidents and rows are kept under keys that name its
// space, so that two instances of one chart never share a failure count. A temporary home; the checks are a fake that
// records what it is asked and passes.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const SCOUT = join(ROOT, "examples/chart-agent/issue-scout");
const T = Date.parse("2026-12-14T03:00:00Z");

function install(space: string) {
  const c = chartAt(join(SCOUT, "chart.json"));
  const d = join(HOME, ".local/state/alta/spaces", space, "charts/issue-scout");
  mkdirSync(d, { recursive: true });
  const ready = { state: "Ready", since: "2026-12-14T02:00:00Z" };
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "issue-scout", version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-14T02:00:00Z",
    conditions: { "part-agent": ready, "part-mcp-github": ready }, folder: SCOUT, render: {}, space }));
}

describe("the guard and the instances of the spaces", () => {
  it("reads each instance with its runtime names, under keys that name its space", async () => {
    mkdirSync(join(HOME, ".config/alta"), { recursive: true });
    writeFileSync(join(HOME, ".config/alta/spaces.json"), JSON.stringify({ format: "alta.spaces/0.1", spaces: [
      { id: "default", title: "Default", createdAt: "2026-12-14T01:00:00Z" }, { id: "atelier", title: "Atelier", createdAt: "2026-12-14T01:00:00Z" }] }));
    install("default");
    install("atelier");
    const guard = await import("../server/charts/guard.mjs" as any);
    const asked: any[] = [];
    const check = async (k: any) => { asked.push(k); return { status: "pass" }; };
    const rows = await guard.guardOnce({ caps: {}, now: T, check, run: async () => ({ ok: true }), send: async () => ({ ok: true }) });
    // the alive proof of the server, once per instance: the id as written in default, the runtime name in atelier
    expect(asked).toContainEqual({ type: "mcp", server: "github" });
    expect(asked).toContainEqual({ type: "mcp", server: "atelier--github" });
    expect(asked).toContainEqual({ type: "agent", id: "atelier--scout" });
    expect(asked).toContainEqual({ type: "agent", id: "scout" });
    expect(rows).toContainEqual(expect.objectContaining({ chart: "issue-scout", proof: "mcp-github", status: "pass" }));
    expect(rows).toContainEqual(expect.objectContaining({ chart: "issue-scout", space: "atelier", proof: "mcp-github", status: "pass" }));
    const st = JSON.parse(readFileSync(join(HOME, ".local/state/alta/guard/state.json"), "utf8"));
    expect(Object.keys(st.proofs).sort()).toEqual(["atelier/issue-scout/mcp-github", "atelier/issue-scout/need-claude", "issue-scout/mcp-github", "issue-scout/need-claude"]);
    const parts = Object.keys(st.parts);
    expect(parts).toEqual(expect.arrayContaining(["atelier/issue-scout/agent-scout", "atelier/issue-scout/mcp-github", "issue-scout/agent-scout", "issue-scout/mcp-github"]));
    // every reading of default has its twin in atelier, none shared
    expect(parts.filter(k => !k.startsWith("atelier/")).map(k => `atelier/${k}`).sort()).toEqual(parts.filter(k => k.startsWith("atelier/")).sort());
  });

  it("a repair allowed for a project's instance is that instance's only, and the grants already given stay", async () => {
    const dir = join(HOME, "project-review"), src = join(ROOT, "examples/chart-module/project-review");
    cpSync(src, dir, { recursive: true });
    const c = JSON.parse(readFileSync(join(src, "chart.json"), "utf8")), engineExt = c.extensions["ai.altasystem.engine"];
    Object.assign(engineExt, { models: ["qwen3:8b"], repairs: [{ id: "pull", kind: "model.pull", args: { model: "qwen3:8b" } }], proofs: { ...engineExt.proofs, alive: [{ id: "model", check: { type: "project" }, repair: ["pull"] }] } });
    writeFileSync(join(dir, "chart.json"), JSON.stringify(c));
    for (const project of ["site", "shop"]) {
      const d = join(HOME, ".local/state/alta/spaces/atelier/projects", project, "charts/project-review");
      mkdirSync(d, { recursive: true });
      writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "project-review", space: "atelier", project, version: c.version, revision: 1, digest: "x", values: {}, installedAt: "2026-12-14T02:00:00Z", conditions: {}, folder: dir, render: {} }));
    }
    const G = await import("../server/charts/grants.mjs" as any);
    const { grantsOfScope } = await import("../core/charts/repairs");
    G.setPaused(true);
    expect(G.grantRepair("project-review", "pull", "atelier@site").grant).toMatchObject({ space: "atelier", project: "site" });
    G.grantRepair("project-review", "pull", "atelier@shop");
    const g = G.readGrants();
    expect(g).toMatchObject({ paused: true, grants: [{ project: "site" }, { project: "shop" }] });
    expect(g).not.toHaveProperty("broken");
    expect([grantsOfScope(g, "atelier", "site").grants.length, grantsOfScope(g, "atelier").grants.length]).toEqual([1, 0]);
    G.revokeRepair("project-review", "pull", "atelier@site");
    expect(G.repairsOf("project-review", G.readGrants(), "ask", "atelier@site")).toMatchObject([{ space: "atelier", project: "site", granted: false }]);
    expect(G.repairsOf("project-review", G.readGrants(), "ask", "atelier@shop")).toMatchObject([{ project: "shop", granted: true }]);
  });
});
