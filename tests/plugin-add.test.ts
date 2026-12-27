// A plugin installed alone (docs/standards/alta-plugin-0.1.md §8): the chart made for it, through the server, on the fakes.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { gitAddress } from "../server/lib/plugin-add.mjs";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const EXAMPLE = join(import.meta.dirname, "../examples/chart-agent/people-notes/plugins/people");
const top = mkdtempSync(join(tmpdir(), "alta-add-"));
/** The example's plugin under another name, its skill kept, its server at an address (no registry is asked). */
function plugin(name: string, more: Record<string, string> = {}): string {
  const d = join(top, name);
  cpSync(EXAMPLE, d, { recursive: true });
  writeFileSync(join(d, "plugin.json"), readFileSync(join(d, "plugin.json"), "utf8").replace('"people"', `"${name}"`));
  writeFileSync(join(d, "mcp.json"), JSON.stringify({ $schema: "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json", mcpServers: { memory: { type: "streamable-http", url: "https://example.com/mcp" } } }));
  for (const [p, t] of Object.entries(more)) writeFileSync(join(d, p), t);
  return d;
}

describe("the address of a plugin", () => {
  it("is a repository, a folder in it after #, or the page of a folder", () => {
    expect(gitAddress("https://git.example.org/a/b.git")).toEqual({ git: "https://git.example.org/a/b.git", path: "" });
    expect(gitAddress("https://git.example.org/a/b#plugins/x/")).toEqual({ git: "https://git.example.org/a/b", path: "plugins/x" });
    expect(gitAddress("https://github.com/a/b/tree/main/plugins/x")).toEqual({ git: "https://github.com/a/b", ref: "main", path: "plugins/x" });
    for (const x of ["http://a.example/b", "https://user:secret@a.example/b", "git@a.example:b", "file:///etc"]) expect(gitAddress(x), x).toBeNull();
  });
});

describe("a plugin installed alone", () => {
  const env = sandboxEnv();
  let srv: Running | undefined, H: Record<string, string> = {};
  const post = async (path: string, body: unknown) => { const r = await fetch(srv!.base + path, { method: "POST", headers: H, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() as any }; };
  const kept = (id: string) => join(env.ALTA_USER_HOME, ".local/share/alta/charts/local", id);
  beforeAll(async () => {
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    H = { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" };
  });
  afterAll(async () => { await srv?.stop(); rmSync(top, { recursive: true, force: true }); });

  it("becomes a chart for the main agent, then a release with its steps", async () => {
    const source = plugin("friends");
    const seen = await post("/api/charts/plugin", { source });
    expect(seen.body).toMatchObject({ id: "friends", risk: "medium", left: [] });
    expect(existsSync(kept("friends"))).toBe(false);
    expect((await post("/api/charts/plugin", { source, write: true })).status).toBe(200);
    // It has no category, and a library still shows it: nothing else would bring it.
    const rows = (await (await fetch(`${srv!.base}/api/charts`, { headers: H })).json() as any).charts;
    expect(rows.find((c: any) => c.id === "friends")).toMatchObject({ listed: true, categories: [] });
    const t = await post("/api/charts/template", { id: "friends", partial: true });
    expect(t.status, JSON.stringify(t.body)).toBe(200);
    const steps = t.body.plan.install.steps.map((s: any) => [s.id, s.run?.args ?? s.run?.macos?.args]);
    expect(steps).toEqual(expect.arrayContaining([["part-mcp-memory", { server: "memory", chart: "friends" }], ["part-main-agent", { agent: "main-agent", chart: "friends", main: true }]]));
    const i = await post("/api/charts/install", { id: "friends", values: {} });
    expect(i.status, JSON.stringify(i.body)).toBe(200);
  });
  it("goes beside one with the same names", async () => {
    const r = await post("/api/charts/plugin", { source: plugin("team"), write: true });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(chartAt(join(kept("team"), "chart.json")).plugins.plugin.names).toEqual({ skills: { "note-a-person": "team-note-a-person" }, servers: { memory: "team-memory" } });
    const i = await post("/api/charts/install", { id: "team", values: {} });
    expect(i.status, JSON.stringify(i.body)).toBe(200);
  });
  it("goes to the agent chosen, which stays while it has it", async () => {
    // An agent of the machine: a chart with one, installed.
    const agent = Object.keys(JSON.parse(readFileSync(join(import.meta.dirname, "../examples/chart-agent/people-notes/chart.json"), "utf8")).agents)[0];
    const name = { en: "Notes", fr: "Carnet" };
    cpSync(join(import.meta.dirname, "../examples/chart-agent/people-notes"), kept("people-notes"), { recursive: true });
    const file = join(kept("people-notes"), "chart.json"), desk = JSON.parse(readFileSync(file, "utf8"));
    for (const p of Object.values(desk.plugins) as any[]) p.names = { skills: { "note-a-person": "desk-note" }, servers: { memory: "desk-memory" } };
    writeFileSync(file, JSON.stringify(desk).replaceAll("mcp.memory.", "mcp.desk-memory."));
    expect((await post("/api/charts/install", { id: "people-notes", values: {} })).status).toBe(200);
    expect((await post("/api/charts/plugin", { source: plugin("birthdays"), write: true })).status).toBe(200);
    const ideas = await (await fetch(`${srv!.base}/api/charts/ideas?id=birthdays&value=to-agent`, { headers: H })).json();
    expect(ideas.ideas).toEqual(["main", agent]);
    expect(ideas.titles.main).toEqual({ en: "Main agent", fr: expect.any(String) });
    const t = await post("/api/charts/template", { id: "birthdays", values: { "to-agent": agent } });
    const steps = t.body.plan.install.steps.map((s: any) => s.id);
    expect(t.body.plan.install.steps.find((s: any) => s.id === "part-main-agent")).toMatchObject({ run: { do: "agent.create", args: { agent: "main-agent", chart: "birthdays", host: agent } }, title: { en: `Give it to the agent ${name.en}`, fr: `Le donner à l'agent ${name.fr}` } });
    expect(JSON.stringify(t.body.plan.install.steps.find((s: any) => s.id === "part-main-agent").check)).toContain(`"agent":"${agent}"`);
    expect(steps.indexOf("value-to-agent")).toBeLessThan(steps.findIndex((s: string) => s.startsWith("part-")));
    expect((await post("/api/charts/template", { id: "birthdays", values: { "to-agent": "nobody" } })).body.refused.reason).toBe("AgentMissing");
    expect((await post("/api/charts/install", { id: "birthdays", values: { "to-agent": "nobody" } })).body.reason).toBe("AgentMissing");
    expect((await post("/api/charts/install", { id: "birthdays", values: { "to-agent": agent } })).status).toBe(200);
    // Its page and its removal say the agent's name, never the runtime's.
    const list = await (await fetch(`${srv!.base}/api/charts`, { headers: H })).json();
    expect(list.charts.find((c: any) => c.id === "birthdays").valueNames).toEqual({ "to-agent": name });
    // Upgraded without saying which: the same agent; with another one: refused.
    expect((await post("/api/charts/template", { id: "birthdays", values: {} })).body.values["to-agent"]).toBe(agent);
    expect((await post("/api/charts/install", { id: "birthdays", values: { "to-agent": "main" } })).body.reason).toBe("AgentChanged");
    const rm = await post("/api/charts/remove", { id: "people-notes" });
    expect([rm.status, rm.body.reason, rm.body.plugins]).toEqual([409, "HasPlugins", ["birthdays"]]);
  });
  it("is refused with a program of its own, without a manifest, or from another kind of address, and writes nothing", async () => {
    const r = await post("/api/charts/plugin", { source: plugin("runs", { "skills/note-a-person/run.py": "print(1)\n" }), write: true });
    expect([r.status, r.body.reason]).toEqual([422, "PluginRefused"]);
    expect(r.body.said.fr).toContain("n'est pas vérifié");
    expect(existsSync(kept("runs"))).toBe(false);
    mkdirSync(join(top, "empty"));
    expect((await post("/api/charts/plugin", { source: join(top, "empty") })).body.reason).toBe("PluginInvalid");
    expect((await post("/api/charts/plugin", { source: "http://a.example/b" })).body.reason).toBe("PluginSource");
  });
  it("a server two charts share keeps what it wrote until the second goes", async () => {
    expect((await post("/api/spaces", { id: "studio", title: "Studio" })).status).toBe(201);
    for (const id of ["one-notes", "two-notes"]) {
      cpSync(join(import.meta.dirname, "../examples/chart-agent/people-notes"), kept(id), { recursive: true });
      cpSync(join(kept(id), "agents/notes"), join(kept(id), "agents", id), { recursive: true });
      rmSync(join(kept(id), "agents/notes"), { recursive: true });
      const c = JSON.parse(readFileSync(join(kept(id), "chart.json"), "utf8")), engine = c.extensions["ai.altasystem.engine"], agent = { ...c.agents.notes, instructions: `agents/${id}/SOUL.md` };
      writeFileSync(join(kept(id), "chart.json"), JSON.stringify({ ...c, name: id, agents: { [id]: agent }, extensions: { ...c.extensions, "ai.altasystem.engine": { ...engine, plugins: { people: { share: "space" } }, space: { scope: "space" } } } }));
      const i = await post("/api/charts/install", { id, space: "studio", values: {} });
      expect(i.status, JSON.stringify(i.body)).toBe(200);
    }
    // The server is told the space's folder, whichever chart registers it.
    const data = join(env.ALTA_USER_HOME, ".local/share/alta/plugins/studio/.shared/memory");
    const p = await post("/api/runs/plan", { quest: "core.studio.one-notes.install", step: "part-mcp-memory", values: {} });
    expect(JSON.stringify(p.body)).toContain("/plugins/studio/.shared/memory");
    mkdirSync(data, { recursive: true });
    for (const [id, there] of [["one-notes", true], ["two-notes", false]] as const) {
      expect((await post("/api/charts/remove", { id, space: "studio" })).status).toBe(200);
      expect((await post("/api/charts/forget", { id, space: "studio" })).status).toBe(200);
      expect(existsSync(data), id).toBe(there);
    }
  });
});
