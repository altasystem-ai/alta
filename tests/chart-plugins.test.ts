// The plugins of a chart (docs/standards/alta-chart-extensions-0.2.md §10b): what they become in the chart, what is refused, two that bring the
// same names, and the main agent of a chart with no agent of its own.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { agentSkills, chartProblems, type Chart } from "../core/charts/chart";
import { mcpSpec } from "../core/charts/mcp";
import { conflictDetail, ownedBy, ownerConflicts } from "../core/charts/owners";
import { riskOf } from "../core/charts/risk";
import { onMainAgents } from "../core/spaces/spaces";
import { expandedOf, writtenOf } from "../core/plugins/expand";
import { pluginSchema } from "../core/plugins/plugin";
import { readChartFolder } from "../packages/sdk/src/node";
import { readChart } from "../server/lib/chart-file.mjs";

const EXAMPLE = join(import.meta.dirname, "../examples/chart-agent/people-notes");
const made: string[] = [];
afterAll(() => { for (const d of made) rmSync(d, { recursive: true, force: true }); });
type Json = Record<string, any>;
/** What the chart says to the engine, beside the core (its extension). */
const eng = (r: Json): Json => ((r.extensions ??= {})["ai.altasystem.engine"] ??= {});
/** The example with its chart.json changed, files added, its own plugin taken away when `alone`. */
function chart(change: (c: Json) => void = () => {}, files: Record<string, string> = {}, alone = false): { c: Chart; rules: string[] } {
  const d = join(mkdtempSync(join(tmpdir(), "alta-chart-")), "people-notes"); made.push(dirname(d));
  cpSync(EXAMPLE, d, { recursive: true });
  if (alone) rmSync(join(d, "plugins"), { recursive: true });
  for (const [p, text] of Object.entries(files)) { mkdirSync(dirname(join(d, p)), { recursive: true }); writeFileSync(join(d, p), text); }
  const raw = JSON.parse(readFileSync(join(d, "chart.json"), "utf8"));
  change(raw);
  writeFileSync(join(d, "chart.json"), JSON.stringify(raw));
  return { c: readChart(d) as Chart, rules: chartProblems(raw, { files: readChartFolder(d), folder: "people-notes" }).filter(p => p.level !== "warning").map(p => `${p.rule} ${p.field}: ${p.msg}`) };
}
const plugin = (name: string, servers?: Json) => ({
  "plugin.json": JSON.stringify({ $schema: pluginSchema("1.0.0", "plugin"), name }),
  "skills/note-a-person/SKILL.md": "---\nname: note-a-person\ndescription: Notes.\n---\n\nNote.\n",
  ...(servers ? { "mcp.json": JSON.stringify({ $schema: pluginSchema("1.0.0", "mcp"), mcpServers: servers }) } : {}),
});
const inFolder = (at: string, files: Record<string, string>) => Object.fromEntries(Object.entries(files).map(([p, t]) => [`${at}/${p}`, t]));

describe("the plugins of a chart", () => {
  it("become its skills and servers, given to the agent that names them", () => {
    const { c, rules } = chart();
    expect(rules).toEqual([]);
    expect(agentSkills(c, "notes")).toEqual(["note-a-person"]);
    expect(c.skills).toMatchObject([{ slug: "note-a-person", path: "plugins/people/skills/note-a-person" }]);
    expect(c.agents![0].permissions.tools).toMatchObject({ allow: ["fs.read", "mcp.memory.*"], deny: expect.arrayContaining(["shell.run", "fs.write", "web.search"]) });
    expect(mcpSpec(c, "memory")).toMatchObject({ way: "npm", package: "@modelcontextprotocol/server-memory", plugin: "people", env: { MEMORY_FILE_PATH: "${PLUGIN_DATA}/people.jsonl" } });
    expect(riskOf(c)).toMatchObject({ level: "high" });
    expect((writtenOf(c) as Chart).skills).toBeUndefined();
  });

  it("two with the same names work together, the second under its plugin's name", () => {
    const { c, rules } = chart(r => { r.plugins.team = {}; }, inFolder("plugins/team", plugin("team", { memory: { type: "streamable-http", url: "https://example.com/mcp" } })));
    expect(rules).toEqual([]);
    expect(agentSkills(c, "notes")).toEqual(["note-a-person", "team-note-a-person"]);
    expect(Object.keys(c.mcp!)).toEqual(["memory", "team-memory"]);
    expect(expandedOf(c)!.team.skills).toEqual({ "note-a-person": "team-note-a-person" });
  });

  it("ask a secret for the secret store, and a value for the rest", () => {
    const { c, rules } = chart(r => { r.plugins.team = { asks: { REGION: { label: { en: "The region", fr: "La région" }, optional: true } } }; r.plugins.team.versions = { "npm:team-mcp": "1.0.0" }; },
      inFolder("plugins/team", plugin("team", { board: { type: "stdio", command: "npx", args: ["-y", "team-mcp"], env: { TEAM_TOKEN: "${TEAM_TOKEN}", REGION: "${REGION}" } } })));
    expect(rules).toEqual([]);
    expect(c.values!.region).toMatchObject({ kind: "text", required: false, label: { fr: "La région" } });
    expect(mcpSpec(c, "board", { region: "eu" })!.env).toEqual({ TEAM_TOKEN: { secret: "secret1" }, REGION: "eu" });
    expect(mcpSpec(c, "board", {})!.env).toEqual({ TEAM_TOKEN: { secret: "secret1" } });
  });

  it("are refused with a program of their own, unless the chart is Alta's", () => {
    const files = { ...inFolder("plugins/team", plugin("team")), "plugins/team/skills/note-a-person/run.py": "print(1)\n" };
    const add = (r: Json) => { r.plugins.team = {}; };
    const { c, rules } = chart(add, files);
    expect(rules.join("\n")).toContain("chart.plugin-refused plugins.team: This plugin brings a program of its own");
    expect(agentSkills(c, "notes")).toEqual(["note-a-person"]);
    const own = chart(r => { add(r); eng(r).origin = "alta"; }, files);
    expect(own.rules.filter(x => x.includes("plugin"))).toEqual([]);
    expect(riskOf(own.c)).toMatchObject({ level: "critical" });
    // The page that reads the chart as JSON sees the same risk.
    expect(riskOf(JSON.parse(JSON.stringify(own.c)))).toMatchObject({ level: "critical" });
  });

  it("are refused when the version, the files or the agent is missing, or when a text would read a value of the chart", () => {
    const rules = (f: (r: Json) => void, files = {}) => chart(f, files).rules.join("\n");
    expect(rules(r => { delete r.plugins.people.versions; })).toMatch(/chart\.plugin-version .*server-memory open \(latest\)/);
    expect(rules(r => { r.plugins.people.versions = { "npm:@modelcontextprotocol/server-memory": "latest" }; })).toContain("chart.plugin-version plugins.people.versions.npm");
    expect(rules(r => { r.plugins.other = {}; })).toContain("chart.core plugins.other: there is no plugin in plugins/other/");
    expect(rules(r => { r.agents.notes.plugins = []; })).toContain("given to no agent");
    expect(rules(r => { r.agents.notes.plugins = ["nobody"]; })).toContain("chart.core agents.notes.plugins: a list among the folders of plugins/");
    expect(rules(r => { r.agents.notes.on = "main"; })).toContain("chart.core agents.notes.on");
    expect(rules(r => { r.plugins.team = {}; }, inFolder("plugins/team", plugin("team", { x: { type: "streamable-http", url: "https://example.com/mcp", headers: { A: "$region" } } })))).toContain("reads as a reference");
  });

  it("give an agent the tools it names, or all of them; a title comes from the author", () => {
    const files = inFolder("plugins/team", { ...plugin("team", { board: { type: "streamable-http", url: "https://example.com/mcp" } }), "plugin.json": JSON.stringify({ $schema: pluginSchema("1.0.0", "plugin"), name: "team", extensions: { "ai.altasystem": { skills: { "note-a-person": { title: { en: "Note", fr: "Noter" } } }, servers: { board: { title: { en: "The board", fr: "Le tableau" } } } } } }) });
    const { c, rules } = chart(r => { r.plugins.team = {}; delete r.plugins.people; r.agents.notes.tools = ["fs.read", "mcp.board.read"]; }, files, true);
    expect(rules).toEqual([]);
    expect(c.agents![0].permissions!.tools!.allow.filter((t: string) => t.startsWith("mcp.board"))).toEqual(["mcp.board.read"]);
    expect(c.skills).toMatchObject([{ slug: "note-a-person", title: { fr: "Noter" } }]);
    expect(c.mcp!.board.title).toEqual({ en: "The board", fr: "Le tableau" });
  });

  it("share a server with the space: once per space, and given to no main agent", () => {
    const board = { board: { type: "streamable-http", url: "https://example.com/mcp" } };
    const { c, rules } = chart(r => { delete r.agents; Object.assign(eng(r), { parts: [{ id: "mcp-board", do: "mcp.add", args: { server: "board" }, undo: "auto", proof: [{ type: "mcp", server: "board" }] }], proofs: { ready: [{ type: "bin", name: "node" }] }, space: { scope: "space" }, plugins: { team: { share: "space" } } }); r.plugins = { team: {} }; },
      inFolder("plugins/team", { "plugin.json": plugin("team")["plugin.json"], "mcp.json": plugin("team", board)["mcp.json"] }), true);
    expect(rules).toEqual([]);
    expect(c.mcp!.board.share).toBe("space");
    expect(c.agents ?? []).toEqual([]);
    expect(chart(r => { eng(r).plugins = { people: { share: "all" } }; }).rules).toContainEqual(expect.stringContaining("plugins.people.share"));
  });

  it("give an agent the tools it names, or all of them; a title comes from the author", () => {
    const files = inFolder("plugins/team", { ...plugin("team", { board: { type: "streamable-http", url: "https://example.com/mcp" } }), "plugin.json": JSON.stringify({ $schema: pluginSchema("1.0.0", "plugin"), name: "team", extensions: { "ai.altasystem": { skills: { "note-a-person": { title: { en: "Note", fr: "Noter" } } }, servers: { board: { title: { en: "The board", fr: "Le tableau" } } } } } }) });
    const { c, rules } = chart(r => { r.locality = "cloud"; r.plugins.team = {}; r.agents[0].plugins = ["team"]; delete r.plugins.people; r.agents[0].permissions.tools.allow.push("mcp.board.read"); }, files);
    expect(rules).toEqual([]);
    expect(c.agents![0].permissions!.tools!.allow.filter((t: string) => t.startsWith("mcp.board"))).toEqual(["mcp.board.read"]);
    expect(c.skills).toMatchObject([{ slug: "note-a-person", title: { fr: "Noter" } }]);
    expect(c.mcp!.board.title).toEqual({ en: "The board", fr: "Le tableau" });
  });

  it("share a server with the space: once per space, and given to no main agent", () => {
    const board = { board: { type: "streamable-http", url: "https://example.com/mcp" } };
    const { c, rules } = chart(r => { r.locality = "cloud"; r.kind = "module"; delete r.agents; delete r.needs; r.parts = [{ id: "mcp-board", do: "mcp.add", args: { server: "board" }, undo: "auto", proof: [{ type: "mcp", server: "board" }] }]; r.proofs = { ready: [{ type: "bin", name: "node" }] }; r.space = { scope: "space" }; r.plugins = { team: { share: "space" } }; },
      inFolder("plugins/team", { "plugin.json": plugin("team")["plugin.json"], "mcp.json": plugin("team", board)["mcp.json"] }));
    expect(rules).toEqual([]);
    expect(c.mcp!.board.share).toBe("space");
    expect(c.agents ?? []).toEqual([]);
    expect(chart(r => { r.plugins.people.share = "all"; }).rules).toContainEqual(expect.stringContaining("plugins.people.share"));
  });

  it("go to the main agent when the chart has no agent", () => {
    const { c, rules } = chart(r => { delete r.agents; });
    expect(rules).toEqual([]);
    expect(onMainAgents({ ...c, id: c.id } as never, [])).toEqual(["main-agent"]);
    expect(c.parts![0]).toMatchObject({ do: "agent.create", args: { agent: "main-agent" } });
  });

  it("a server another installed chart owns is refused with what the owner can do: a plugin's name is not the chart's to change", () => {
    const { c } = chart(), held = { id: "diary", mcp: { memory: { from: { npm: "x", version: "1.0.0" } } } } as unknown as Chart;
    const conflicts = ownerConflicts(c, [held]);
    expect(conflicts).toEqual([{ kind: "mcp", id: "memory", owner: "diary", plugin: "people" }]);
    expect(conflictDetail("people-notes", conflicts)).toBe("the MCP server memory, which the plugin people of people-notes brings, is owned by the chart diary, installed here; a chart never shares it: remove diary first, then install people-notes again");
  });

  it("two charts with no agent both give their plugins to the main agent, unless they bring the same skill", () => {
    const guest = (id: string, slug: string) => {
      const { c } = chart(r => { r.name = id; delete r.agents; r.plugins = { [id]: {} }; },
        inFolder(`plugins/${id}`, { "plugin.json": JSON.stringify({ $schema: pluginSchema("1.0.0", "plugin"), name: id }), [`skills/${slug}/SKILL.md`]: `---\nname: ${slug}\ndescription: Notes.\n---\n\nNote.\n` }), true);
      return c;
    };
    expect(ownedBy(guest("diary", "greet"))).toEqual([{ kind: "skill", id: "greet" }]);
    expect(ownerConflicts(guest("team", "note"), [guest("diary", "greet")])).toEqual([]);
    const same = ownerConflicts(guest("team", "greet"), [guest("diary", "greet")]);
    expect(conflictDetail("team", same)).toBe("the main agent's skill greet, which the plugin team of team brings, is owned by the chart diary, installed here; a chart never shares it: remove diary first, then install team again");
  });
});
