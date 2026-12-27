// Agent Plugins in the index of a charts repository (docs/standards/alta-index-0.1.md §2a and §10): what a version says of
// a plugin, the chart `alta repo index` makes of a folder that holds a plugin alone, what the Store lists of it.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { buildIndex, type BuildOptions } from "../tools/cli/src/index-build";
import { checkIndex, searchIndex, type Index } from "../core/charts/index-format";
import { pluginSchema } from "../core/plugins/plugin";
import { treeDigest, unpack } from "../packages/sdk/src/index";
import { readTree } from "../packages/sdk/src/node";
import { validate } from "../packages/sdk/src/kinds";
import { SCHEMAS, validateSchema } from "../packages/sdk/src/schemas";
import { startServer } from "./helpers/server";

const ROOT = process.cwd();
const made: string[] = [];
afterAll(() => { for (const d of made) rmSync(d, { recursive: true, force: true }); });
type Files = Record<string, string>;
const put = (at: string, files: Files) => { for (const [p, t] of Object.entries(files)) { mkdirSync(dirname(join(at, p)), { recursive: true }); writeFileSync(join(at, p), t); } };
const plugin = (o: { name?: string; version?: string; servers?: object; files?: Files } = {}): Files => ({
  "plugin.json": JSON.stringify({ $schema: pluginSchema("1.0.0", "plugin"), name: o.name ?? "weather-desk", version: o.version ?? "1.2.0", description: "The weather, in one sentence.", author: { name: "Quiet Lab" }, license: "MIT" }),
  "skills/say-weather/SKILL.md": "---\nname: say-weather\ndescription: Says the weather.\n---\n\nSay it.\n",
  "skills/broken/SKILL.md": "No header.\n",
  "hooks.json": "{}",
  "mcp.json": JSON.stringify({ $schema: pluginSchema("1.0.0", "mcp"), mcpServers: o.servers ?? { forecast: { type: "streamable-http", url: "https://weather.example.org/mcp" } } }),
  ...o.files,
});
/** A charts repository of two publishers, with these files. */
function repo(files: Files = {}): string {
  const d = mkdtempSync(join(tmpdir(), "alta-index-plugin-")); made.push(d);
  const it = (id: string, name: string) => JSON.stringify({ id, name, tier: "community", github: id });
  put(d, {
    "repo.json": JSON.stringify({ id: "demo", title: { en: "Demo", fr: "Démo" }, url: "https://charts.example.org/index.json", tier: "community", report: "https://charts.example.org/report", git: "https://git.example.org/charts" }),
    "publishers/quiet-lab.json": it("quiet-lab", "Quiet Lab"), ...files,
  });
  return d;
}
const inFolder = (at: string, f: Files) => Object.fromEntries(Object.entries(f).map(([p, t]) => [`${at}/${p}`, t]));
const build = (d: string, o: BuildOptions = {}) => buildIndex(d, { commit: "3".repeat(40), now: "2026-12-05T00:00:00Z", checkouts: join(d, "checkouts"), out: join(d, "site/index.json"), ...o }, ROOT);
/** A pointer to the plugin of `checkouts/<id>/`. */
function point(d: string, id: string, more: object = {}, commit = "1".repeat(40)) {
  put(d, { [`sources/${id}.json`]: JSON.stringify({ git: "https://git.example.org/quiet-lab/weather", commit, path: "plugin", sha256: treeDigest(readTree(join(d, "checkouts", id))), ...more }) });
}

describe("alta repo index, a folder that holds a plugin alone", () => {
  it("lists the chart of the plugin: what is taken, what is left out, its service and its risk", async () => {
    const d = repo(inFolder("charts/weather-desk", plugin()));
    const r = await build(d, { archives: "https://charts.example.org/archives" });
    expect(r.problems).toEqual([]);
    const c = r.index!.charts["weather-desk"], v = c.versions[0];
    expect(c).toMatchObject({ kind: "skill", publisher: "quiet-lab", title: { en: "weather-desk" } });
    expect(v).toMatchObject({ version: "1.2.0", license: "MIT", locality: "cloud", risk: "medium", capabilities: ["install"], audit: { status: "pending" } });
    expect(v.services).toMatchObject([{ hosts: ["weather.example.org"], phase: ["run"] }]);
    expect(v.plugin).toMatchObject({ skills: ["say-weather"], servers: ["forecast"] });
    expect(v.plugin!.left.map(l => `${l.what} ${l.name}`)).toEqual(["skill broken", "hooks hooks.json"]);
    expect(v.plugin!.left[1].msg).toEqual({ en: "Its hooks are not run.", fr: "Ses hooks ne sont pas lancés." });
    // The index is valid, by the SDK and by its schema.
    expect(validate(r.index).problems).toEqual([]);
    expect(validateSchema(SCHEMAS["alta.index"], r.index)).toEqual([]);
    // The archive holds the chart, with the plugin's files as its author wrote them; its digest is the one listed.
    const files = unpack(new Uint8Array(readFileSync(r.archives[0])));
    expect(treeDigest(files)).toBe(v.digest);
    expect(files.map(f => f.path)).toContain("plugins/plugin/skills/say-weather/SKILL.md");
    expect(existsSync(join(d, "charts/weather-desk/chart.json"))).toBe(false);
  });

  it("by pointer: the commit and the digest are the author's; the pointer fixes a version left open, and says what changed", async () => {
    const servers = { forecast: { type: "stdio", command: "npx", args: ["-y", "weather-mcp"] } };
    const d = repo(inFolder("checkouts/weather-desk", plugin({ servers })));
    point(d, "weather-desk");
    expect((await build(d)).problems.join()).toContain("chart.plugin-version");
    point(d, "weather-desk", { versions: { "npm:weather-mcp": "2.0.1" } });
    const one = await build(d);
    expect(one.problems).toEqual([]);
    expect(one.index!.charts["weather-desk"].versions[0]).toMatchObject({ source: { commit: "1".repeat(40), path: "plugin" }, risk: "high", plugin: { servers: ["forecast"] } });
    put(d, { "old.json": JSON.stringify(one.index), ...inFolder("checkouts/weather-desk", plugin({ servers, version: "1.3.0" })) });
    point(d, "weather-desk", { versions: { "npm:weather-mcp": "2.0.1" }, changes: { en: "Wind.", fr: "Le vent." } }, "2".repeat(40));
    const two = await build(d, { previous: join(d, "old.json") });
    expect(two.problems).toEqual([]);
    expect(two.index!.charts["weather-desk"].versions.map(v => v.version)).toEqual(["1.3.0", "1.2.0"]);
  });

  it("a plugin kept in the repository keeps its digest when the repository moves on, until its files change", async () => {
    const d = repo(inFolder("charts/weather-desk", plugin()));
    const one = await build(d);
    put(d, { "old.json": JSON.stringify(one.index) });
    const same = await build(d, { commit: "4".repeat(40), previous: join(d, "old.json") });
    expect(same.index!.charts["weather-desk"].versions).toEqual(one.index!.charts["weather-desk"].versions);
    put(d, { "charts/weather-desk/skills/say-weather/more.md": "More.\n" });
    const other = (await build(d, { commit: "4".repeat(40), previous: join(d, "old.json") })).index!.charts["weather-desk"].versions[0];
    expect(other.source.commit).toBe("4".repeat(40));
    expect(other.digest).not.toBe(one.index!.charts["weather-desk"].versions[0].digest);
  });

  it("shows what the plugin says to Alta of its page, and refuses a field that is not of its shape", async () => {
    const say = (alta: object): Files => { const f = plugin(); return { ...f, "plugin.json": JSON.stringify({ ...JSON.parse(f["plugin.json"]), extensions: { "ai.altasystem": alta } }) }; };
    const title = { en: "The weather desk", fr: "Le bureau météo" }, description = { en: "The weather, in one sentence.", fr: "La météo, en une phrase." };
    const r = await build(repo(inFolder("charts/weather-desk", say({ title, description, categories: ["home"] }))));
    expect(r.problems).toEqual([]);
    expect(r.index!.charts["weather-desk"]).toMatchObject({ title, summary: description, categories: ["home"] });
    const bad = await build(repo(inFolder("charts/weather-desk", say({ title: "The weather desk", categories: ["weather"] }))));
    expect(bad.problems.join()).toMatch(/ai\.altasystem.*title: \{ en, fr \}.*categories: 1 to 3 of assistant/);
  });

  it("refuses a link out of the folder, a plugin with a program, a plugin of another name, a plugin it cannot read", async () => {
    const d = repo(inFolder("charts/weather-desk", plugin()));
    put(d, { "secret.txt": "no" });
    symlinkSync(join(d, "secret.txt"), join(d, "charts/weather-desk/note.txt"));
    expect((await build(d)).problems).toEqual(["charts/weather-desk: a link leaves the plugin's folder: note.txt"]);
    expect((await build(repo(inFolder("charts/weather-desk", plugin({ files: { "skills/say-weather/run.py": "print(1)\n" } }))))).problems.join()).toContain("chart.plugin-refused");
    expect((await build(repo(inFolder("charts/other-name", plugin())))).problems).toEqual(["charts/other-name: its chart.json must have the name other-name, not weather-desk"]);
    expect((await build(repo({ "charts/weather-desk/plugin.json": "{" }))).problems).toEqual(["charts/weather-desk: plugin.json is not valid JSON."]);
  });

  it("a chart that gives plugins to its own agents is no plugin, but its plugins count in what it may do", async () => {
    const example = Object.fromEntries(readTree(join(ROOT, "examples/chart-agent/people-notes")).map(f => [`charts/people-notes/${f.path}`, Buffer.from(f.bytes).toString("utf8")]));
    const chart = JSON.parse(example["charts/people-notes/chart.json"]);
    const r = await build(repo({ ...example, "charts/people-notes/chart.json": JSON.stringify({ ...chart, author: { name: "Quiet Lab" } }) }));
    expect(r.problems).toEqual([]);
    const v = r.index!.charts["people-notes"].versions[0];
    expect(v.plugin).toBeUndefined();
    expect(v.risk).toBe("high");
    expect(v.services.flatMap(s => s.hosts)).toContain("registry.npmjs.org");
  });
});

describe("the index and the Store", () => {
  const listed = async () => { const d = repo(inFolder("charts/weather-desk", plugin())); return { d, index: (await build(d)).index! }; };

  it("a malformed plugin is the rule index.plugin, on its field", async () => {
    const { index } = await listed();
    const at = "charts.weather-desk.versions[0].plugin";
    for (const change of [(v: any) => { v.plugin.skills = "x"; }, (v: any) => { v.plugin.left[0].what = "agent"; }, (v: any) => { delete v.plugin.left[0].msg.fr; }]) {
      const x = structuredClone(index);
      change(x.charts["weather-desk"].versions[0]);
      expect(validate(x).problems.map(p => `${p.rule} ${p.field}`)).toEqual([`index.plugin ${at}`]);
      expect(validateSchema(SCHEMAS["alta.index"], x).length).toBeGreaterThan(0);
    }
    const x = structuredClone(index) as Index;
    x.charts["weather-desk"].kind = "agent";
    expect(checkIndex(x)).toEqual(["chart weather-desk@1.2.0: plugin: only a skill chart is an Agent Plugin"]);
  });

  it("GET /api/market says which are plugins, filters them, and gives what is taken and left out", async () => {
    const { index } = await listed();
    index.charts["just-a-chart"] = { ...structuredClone(index.charts["weather-desk"]) };
    delete index.charts["just-a-chart"].versions[0].plugin;
    expect(searchIndex(index, { plugin: true }).map(h => [h.id, h.plugin])).toEqual([["weather-desk", true]]);
    expect(searchIndex(index, { plugin: false }).map(h => [h.id, h.plugin])).toEqual([["just-a-chart", undefined]]);
    const home = mkdtempSync(join(tmpdir(), "alta-market-plugin-")); made.push(home);
    put(home, {
      ".config/alta/repos.json": JSON.stringify({ schema: "alta.repos/0.1", repos: [{ name: "demo", url: "https://charts.example.org/index.json", added: "2026-12-05T00:00:00Z", unsigned: true }] }),
      ".cache/alta/repos/demo/index.json": JSON.stringify(index),
    });
    const srv = await startServer([], { ALTA_USER_HOME: home });
    try {
      const get = async (p: string) => { const r = await fetch(srv.base + p, { headers: { "X-Alta-Token": "test-token" } }); return { status: r.status, body: await r.json() as any }; };
      expect((await get("/api/market")).body.charts).toHaveLength(2);
      expect((await get("/api/market?plugin=1")).body.charts).toMatchObject([{ id: "weather-desk", plugin: true }]);
      expect((await get("/api/market?plugin=0")).body.charts.map((c: any) => c.id)).toEqual(["just-a-chart"]);
      expect((await get("/api/market?plugin=yes")).status).toBe(400);
      expect((await get("/api/market/chart?id=weather-desk")).body.versions[0].plugin).toEqual(index.charts["weather-desk"].versions[0].plugin);
    } finally { await srv.stop(); }
  });
});
