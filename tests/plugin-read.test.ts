// An Agent Plugin read as data (docs/standards/alta-plugin-0.1.md): both versions, one mistake never stopping the rest, no path out of
// the folder, and what is left out said. The folders are real, in a temporary directory; nothing is run.
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { insidePath, pluginSchema, type Plugin, type PluginLeft, type PluginRead } from "../core/plugins/plugin";
import { skillFront } from "../core/skills/store";
import { readPluginFolder } from "../server/lib/plugin-files.mjs";

const made: string[] = [];
afterAll(() => { for (const d of made) rmSync(d, { recursive: true, force: true }); });
const manifest = (v: "1.0.0" | "1.1.0", more = {}) => JSON.stringify({ $schema: pluginSchema(v, "plugin"), name: "greeter", ...more });
const mcp = (v: "1.0.0" | "1.1.0", mcpServers: unknown) => JSON.stringify({ $schema: pluginSchema(v, "mcp"), mcpServers });
const skill = (name: string, description = "Says hello.") => `---\nname: ${name}\ndescription: ${description}\n---\n\nSay hello.\n`;
function folder(files: Record<string, string>, links: Record<string, string> = {}): string {
  const d = mkdtempSync(join(tmpdir(), "alta-plugin-")); made.push(d);
  for (const [p, text] of Object.entries(files)) { mkdirSync(dirname(join(d, p)), { recursive: true }); writeFileSync(join(d, p), text); }
  for (const [p, to] of Object.entries(links)) { mkdirSync(dirname(join(d, p)), { recursive: true }); symlinkSync(to, join(d, p)); }
  return d;
}
const read = (files: Record<string, string>, links?: Record<string, string>) => readPluginFolder(folder(files, links)) as PluginRead;
function good(files: Record<string, string>, links?: Record<string, string>): { plugin: Plugin; left: PluginLeft[] } {
  const r = read(files, links);
  if (!r.ok) throw new Error(r.problems.map(p => p.en).join(" "));
  return r;
}
const refused = (files: Record<string, string>) => { const r = read(files); return r.ok ? null : r.problems.map(p => p.en).join(" "); };
const names = (left: PluginLeft[], why: string) => left.filter(l => l.why === why).map(l => `${l.what} ${l.name}`);

describe("the manifest", () => {
  it("reads 1.0.0 and 1.1.0 the same way", () => {
    const of = (v: "1.0.0" | "1.1.0") => good({ "plugin.json": manifest(v, { version: "1.2.0" }), "skills/greet/SKILL.md": skill("greet"), "mcp.json": mcp(v, { echo: { type: "streamable-http", url: "https://example.com/mcp" } }) }).plugin;
    expect({ ...of("1.1.0"), spec: "" }).toEqual({ ...of("1.0.0"), spec: "" });
    expect(of("1.0.0")).toMatchObject({ name: "greeter", version: "1.2.0", skills: [{ slug: "greet", programs: [] }], servers: [{ id: "echo", url: "https://example.com/mcp" }] });
  });
  it("refuses a folder with no manifest, another version, a bad name, a bad field", () => {
    expect(refused({ "skills/greet/SKILL.md": skill("greet") })).toContain("no plugin.json");
    expect(refused({ "plugin.json": "{" })).toContain("not valid JSON");
    expect(refused({ "plugin.json": JSON.stringify({ $schema: "https://agent-plugins.org/schemas/2.0.0/plugin.schema.json", name: "a" }) })).toContain("2.0.0");
    for (const name of ["My-Plugin", "-start", "has--double", "too.many..dots", "", "a".repeat(65)]) expect(refused({ "plugin.json": manifest("1.0.0", { name }) }), name).toContain("name");
    expect(refused({ "plugin.json": manifest("1.0.0", { author: { phone: "1" } }) })).toContain("author");
  });
  it("keeps going with an unknown field or extensions that are not an object, and says so", () => {
    const { plugin, left } = good({ "plugin.json": manifest("1.0.0", { displayName: "Greeter", extensions: 3 }) });
    expect(plugin.title).toBeUndefined();
    expect(names(left, "invalid")).toEqual(["manifest displayName", "manifest extensions"]);
    expect(good({ "plugin.json": manifest("1.1.0", { displayName: "Greeter" }) }).plugin.title).toBe("Greeter");
  });
  it("takes Alta's own namespace and names what is for other programs", () => {
    const { plugin, left } = good({
      "plugin.json": manifest("1.1.0", { extensions: { "ai.altasystem": { a: 1 }, "com.example.client": {} } }),
      "hooks.json": "{}", ".claude-plugin/plugin.json": "{}", "com.other.client/x.json": "{}", "agents/x.md": "x", "src/index.js": "x",
    });
    expect(plugin.alta).toEqual({ a: 1 });
    expect(names(left, "ignored")).toEqual(["hooks hooks.json", "extension com.example.client", "extension com.other.client", "other .claude-plugin", "other agents"]);
  });
});

describe("the skills", () => {
  it("skips a bad skill alone, and looks one level deep only", () => {
    const { plugin, left } = good({
      "plugin.json": manifest("1.0.0"), "skills/greet/SKILL.md": skill("greet"), "skills/other/SKILL.md": skill("greet"), "skills/bare/SKILL.md": "no front matter",
      "skills/group/deep/SKILL.md": skill("deep"), "skills/notes.md": "x",
    });
    expect(plugin.skills.map(s => s.slug)).toEqual(["greet"]);
    expect(names(left, "invalid")).toEqual(["skill bare", "skill other"]);
  });
  it("tells a skill of text from one that brings programs", () => {
    const { plugin } = good({
      "plugin.json": manifest("1.0.0"),
      "skills/text/SKILL.md": skill("text"), "skills/text/references/a.md": "a", "skills/text/LICENSE": "x",
      "skills/runs/SKILL.md": skill("runs"), "skills/runs/scripts/go.py": "x", "skills/runs/tool": "x", "skills/runs/hidden.txt": "#!/bin/sh\n",
    });
    expect(Object.fromEntries(plugin.skills.map(s => [s.slug, s.programs]))).toEqual({ text: [], runs: ["hidden.txt", "scripts/go.py", "tool"] });
  });
  it("follows a link that stays in the plugin, never one that leaves it", () => {
    const out = folder({ "SKILL.md": skill("away"), "secret.txt": "s" });
    const { plugin, left } = good({ "plugin.json": manifest("1.0.0"), "shared/SKILL.md": skill("near"), "skills/leaks/SKILL.md": skill("leaks") },
      { "skills/near": "../shared", "skills/away": out, "skills/leaks/s.txt": join(out, "secret.txt"), "skills/loop": ".." });
    expect(plugin.skills.map(s => s.slug)).toEqual(["near"]);
    expect(names(left, "invalid")).toEqual(["skill away", "skill leaks"]);
    expect(names(good({ "plugin.json": manifest("1.0.0") }, { skills: out }).left, "invalid")).toEqual(["skill skills"]);
  });
  it("reads a description written over several lines", () => {
    const d = (yaml: string) => skillFront(`---\nname: a\ndescription:${yaml}\nlicense: MIT\n---\n`)?.description;
    expect(d(" >\n  Says hello.\n  Every day.\n\n  Then stops.")).toBe("Says hello. Every day.\nThen stops.");
    expect(d(" |-\n  One\n    two")).toBe("One\n  two");
    expect(d("\n  Says hello\n  to all.")).toBe("Says hello to all.");
    expect(d(' "Says: \\"hello\\"" # note')).toBe('Says: "hello"');
    expect(d(" 'It''s: here'")).toBe("It's: here");
    expect(d(" Says hello. # note")).toBe("Says hello.");
    expect(d("")).toBeUndefined();
  });
});

describe("the MCP servers", () => {
  const one = (s: unknown, v: "1.0.0" | "1.1.0" = "1.0.0") => good({ "plugin.json": manifest(v), "bin/run": "x", "mcp.json": mcp(v, { ok: { type: "sse", url: "https://example.com/sse" }, s }) });
  it("takes a program of the plugin, a bare command, a folder with its placeholder", () => {
    for (const s of [{ command: "./bin/run" }, { command: "npx", args: ["-y", "x@1.0.0"], env: { A: "${PLUGIN_ROOT}/a" } }, { command: "x", cwd: "${PLUGIN_DATA}/deep" }, { command: "x", cwd: "./bin" }, { command: "x", cwd: "${PLUGIN_ROOT}" }])
      expect(one({ type: "stdio", ...s }).plugin.servers.map(x => x.id), JSON.stringify(s)).toEqual(["ok", "s"]);
    expect(one({ type: "sse", url: "http://127.0.0.1:9/mcp", extensions: { "a.b": {} } }, "1.1.0").plugin.servers).toHaveLength(2);
  });
  it("leaves out a bad server and keeps the other", () => {
    for (const s of [
      3, {}, { type: "ws", url: "https://a.b" }, { type: "stdio" }, { type: "stdio", command: "../run" }, { type: "stdio", command: "./bin/../../run" }, { type: "stdio", command: "/bin/sh" },
      { type: "stdio", command: "./bin/none" }, { type: "stdio", command: "npx -y x" }, { type: "stdio", command: "x", url: "https://a.b" }, { type: "stdio", command: "x", cwd: "bin" },
      { type: "stdio", command: "x", cwd: "${PLUGIN_ROOT}/../a" }, { type: "stdio", command: "x", cwd: "${PLUGIN_DATA}/.." + "/.." }, { type: "stdio", command: "x", env: { PLUGIN_ROOT: "/" } }, { type: "stdio", command: "x", args: "a" },
      { type: "sse", url: "http://a.b" }, { type: "sse", url: "https://u:p@a.b" }, { type: "sse", url: "https://a.b/#x" }, { type: "sse", url: "ftp://a.b" },
      { type: "sse", url: "https://a.b", headers: { A: "1", a: "2" } }, { type: "sse", url: "https://a.b", headers: { A: "1\r\nB: 2" } }, { type: "sse", url: "https://a.b", extensions: {} },
    ]) {
      const { plugin, left } = one(s);
      expect(plugin.servers.map(x => x.id), JSON.stringify(s)).toEqual(["ok"]);
      expect(names(left, "invalid"), JSON.stringify(s)).toEqual(["server s"]);
    }
  });
  it("takes no server from a file of another version, and keeps the skills", () => {
    const files = { "plugin.json": manifest("1.1.0"), "skills/greet/SKILL.md": skill("greet") };
    for (const text of ["{", mcp("1.0.0", {}), JSON.stringify({ $schema: pluginSchema("1.1.0", "mcp") }), JSON.stringify({ $schema: pluginSchema("1.1.0", "mcp"), mcpServers: {}, more: 1 })]) {
      const { plugin, left } = good({ ...files, "mcp.json": text });
      expect([plugin.servers.length, plugin.skills.length, names(left, "invalid")]).toEqual([0, 1, ["mcp mcp.json"]]);
    }
  });
});

it("keeps every relative path in the folder", () => {
  expect(["./a/b", "./a/../b", "./", "../a", "a", "./a/../../b", "./a\\b"].map(insidePath)).toEqual(["a/b", "b", "", null, null, null, null]);
});

describe("a file is what its first bytes say", () => {
  const dirOf = () => folder({ "plugin.json": manifest("1.0.0"), "skills/greet/SKILL.md": skill("greet"), "skills/other/SKILL.md": skill("other") });
  const at = (d: string) => { const r = readPluginFolder(d) as PluginRead; if (!r.ok) throw new Error("not read"); return r; };
  const programs = (d: string, slug = "greet") => at(d).plugin.skills.find(s => s.slug === slug)?.programs;
  it("a long text that starts with #!, a text that is not one, a program named like a picture", () => {
    const d = dirOf();
    writeFileSync(join(d, "skills/greet/big.md"), "#!/bin/sh\n" + "x".repeat(1100 * 1024));
    writeFileSync(join(d, "skills/greet/a.txt"), "a\0b");
    writeFileSync(join(d, "skills/greet/b.png"), Buffer.from([0x7f, 0x45, 0x4c, 0x46, 0, 0]));
    writeFileSync(join(d, "skills/greet/c.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0]));
    writeFileSync(join(d, "skills/greet/long.md"), "x".repeat(1100 * 1024));
    expect(programs(d)).toEqual(["a.txt", "b.png", "big.md"]);
  });
  it("what npm or git keeps inside a skill is a file of the skill; a link to it is never followed", () => {
    const d = dirOf();
    mkdirSync(join(d, "skills/greet/node_modules/evil"), { recursive: true });
    writeFileSync(join(d, "skills/greet/node_modules/evil/run.sh"), "echo\n");
    expect(programs(d)).toEqual(["node_modules/evil/run.sh"]);
    mkdirSync(join(d, ".git"));
    writeFileSync(join(d, ".git/config"), "url = https://token@example.com\n");
    symlinkSync("../../.git/config", join(d, "skills/other/notes.md"));
    expect(at(d).plugin.skills.map(s => s.slug)).toEqual(["greet"]);
  });
  it("a description of 200 000 lines, or a server with no usable name, costs only itself", () => {
    const d = dirOf();
    writeFileSync(join(d, "skills/other/SKILL.md"), `---\nname: other\ndescription: |\n${"  a\n".repeat(200_000)}---\n`);
    writeFileSync(join(d, "mcp.json"), `{"$schema":"${pluginSchema("1.0.0", "mcp")}","mcpServers":{"__proto__":{"type":"sse","url":"https://a.example"},"constructor":{"type":"sse","url":"https://a.example"},"a\\u0000":{"type":"sse","url":"https://a.example"},"ok":{"type":"sse","url":"https://a.example"}}}`);
    expect(at(d).plugin.skills.map(s => s.slug)).toEqual(["greet"]);
    expect(at(d).plugin.servers.map(s => s.id)).toEqual(["ok"]);
  });
});
