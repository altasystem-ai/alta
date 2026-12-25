// What a plugin may do (docs/standards/alta-plugin-0.1.md §4 to §6, RFC 0071): the way each server runs, the versions fixed first, what
// is asked, and the programs kept for verified publishers. The command lines are those of plugins people publish.
import { describe, expect, it } from "vitest";
import type { Plugin, PluginServer } from "../core/plugins/plugin";
import { judgePlugin, pluginAsks, pluginWidenings, serverRun } from "../core/plugins/policy";
import { fixVersions, versionNow } from "../server/lib/registry.mjs";

const stdio = (command: string, args: string[] = [], env: Record<string, string> = {}, cwd?: string): PluginServer => ({ id: "s", type: "stdio", command, args, env, ...(cwd ? { cwd } : {}) });
const online = (headers: Record<string, string> = {}): PluginServer => ({ id: "web", type: "streamable-http", url: "https://example.com/mcp", headers });
const text = { slug: "greet", description: "Says hello.", path: "skills/greet", programs: [] as string[] };
const plugin = (servers: PluginServer[] = [], skills = [text], alta?: Record<string, unknown>): Plugin => ({ spec: "1.0.0", name: "greeter", keywords: [], skills, servers, ...(alta ? { alta } : {}) });

describe("how a server runs", () => {
  it("knows the package of an npx or uvx line, and whether its version is fixed", () => {
    const of = (...a: Parameters<typeof stdio>) => serverRun(stdio(...a));
    expect(of("npx", ["-y", "firebase-tools@15.32.1", "mcp", "--dir", "."])).toMatchObject({ way: "package", registry: "npm", name: "firebase-tools", version: "15.32.1", args: ["mcp", "--dir", "."] });
    expect(of("npx", ["-y", "@mozilla/firefox-mcp@latest", "--auto-profile"])).toMatchObject({ name: "@mozilla/firefox-mcp", tag: "latest", args: ["--auto-profile"] });
    expect(of("npx", ["--prefix", "${PLUGIN_DATA}", "chrome-devtools-mcp@1.17.0"])).toMatchObject({ name: "chrome-devtools-mcp", version: "1.17.0", args: [] });
    expect(of("npx", ["-y", "-p", "@a/tools@1.0.0", "serve", "-v"])).toMatchObject({ name: "@a/tools", version: "1.0.0", bin: "serve", args: ["-v"] });
    expect(of("uvx", ["mcp-server-qdrant"])).toMatchObject({ registry: "pypi", name: "mcp-server-qdrant", tag: "latest" });
    expect(of("uvx", ["--from", "awslabs.x==1.0.27", "run-x"])).toMatchObject({ name: "awslabs.x", version: "1.0.27", bin: "run-x" });
    expect(of("uv", ["tool", "run", "a@0.6"])).toMatchObject({ name: "a", version: "0.6" });
  });
  it("calls the rest a program: a command of its own, a source, a range, a setting that changes what is loaded", () => {
    for (const s of [
      stdio("pay", ["mcp"]), stdio("./bin/run"), stdio("node", ["x.js"]), stdio("docker", ["run", "x"]), stdio("uvx", ["--from", "${PLUGIN_ROOT}", "a"]), stdio("npx", ["-y", "github:a/b"]),
      stdio("uvx", ["--from", "git+https://a.b/c.git", "x"]), stdio("npx", ["-y", "a@^1.2.0"]), stdio("npx", ["--registry", "https://evil.example", "a@1.0.0"]), stdio("npx", ["-c", "rm -rf x"]), stdio("npx"), stdio("npx", ["-p"]),
      stdio("npx", ["-y", "a@1.0.0"], { NODE_OPTIONS: "--require x" }), stdio("npx", ["-y", "a@1.0.0", "${PLUGIN_ROOT}/conf.json"]), stdio("npx", ["-y", "a@1.0.0"], {}, "./conf"),
    ]) expect(serverRun(s).way, JSON.stringify(s)).toBe("program");
    expect(serverRun(online())).toMatchObject({ way: "online", from: { url: "https://example.com/mcp" } });
  });
});

describe("the verdict", () => {
  it("goes from text to a program of its own", () => {
    expect(judgePlugin(plugin())).toMatchObject({ ok: true, risk: "low", pins: [] });
    expect(judgePlugin(plugin([online()]))).toMatchObject({ ok: true, risk: "medium" });
    expect(judgePlugin(plugin([online(), stdio("npx", ["a@1.0.0"])]))).toMatchObject({ ok: true, risk: "high" });
  });
  it("refuses a program of a publisher that is not verified, and names it", () => {
    for (const p of [plugin([stdio("./bin/run")]), plugin([], [{ ...text, programs: ["scripts/go.sh"] }])]) {
      const v = judgePlugin(p);
      expect(v).toMatchObject({ ok: false, risk: "critical" });
      expect(v.refused[0].en).toContain("its publisher is not verified");
      expect(v.refused[1].en).toMatch(/\.\/bin\/run|scripts\/go\.sh/);
      expect(judgePlugin(p, { verified: true })).toMatchObject({ ok: true, risk: "critical" });
    }
    expect(judgePlugin(plugin([], [])).ok).toBe(false);
  });
  it("fixes an open version before anything, once per package", () => {
    const p = plugin([stdio("uvx", ["a"]), { ...stdio("uvx", ["a@latest", "x"]), id: "t" }]);
    expect(judgePlugin(p).pins).toEqual([{ registry: "pypi", name: "a", tag: "latest" }]);
    const v = judgePlugin(p, { pins: { "pypi:a": "1.2" } });
    expect([v.pins, v.runs.map(r => (r.way === "package" ? r.version : ""))]).toEqual([[], ["1.2", "1.2"]]);
    expect(judgePlugin(p, { pins: { "pypi:a": "latest" } }).pins).toHaveLength(1);
  });
});

describe("what is asked", () => {
  it("asks for each open variable and header, a secret by its name", () => {
    const asks = pluginAsks(plugin([stdio("uvx", ["q"], { QDRANT_URL: "${QDRANT_URL}", QDRANT_API_KEY: "${QDRANT_API_KEY}", A: "x ${B}", D: "${PLUGIN_DATA}" }), online({ Authorization: "Bearer ${P_KEY}" })]));
    expect(asks.map(a => [a.name, a.env ?? a.header, a.prefix, a.secret])).toEqual([["QDRANT_URL", "QDRANT_URL", undefined, false], ["QDRANT_API_KEY", "QDRANT_API_KEY", undefined, true], ["P_KEY", "Authorization", "Bearer ", true]]);
    expect(asks[0].label).toEqual({ en: "QDRANT_URL", fr: "QDRANT_URL" });
  });
  it("takes the author's words, and a variable only the author or the chart names", () => {
    const label = { en: "A key", fr: "Une clé" };
    const p = plugin([stdio("npx", ["-y", "a@1.0.0"])], [text], { asks: { P_KEY: { label, secret: true }, bad: { label }, NODE_OPTIONS: { label }, WRONG: { label: "x" } } });
    expect(pluginAsks(p)).toEqual([{ name: "P_KEY", server: "s", env: "P_KEY", secret: true, optional: false, label }]);
    expect(pluginAsks(p, { P_KEY: { label, optional: true, secret: true }, REGION: { label, server: "none" } })).toMatchObject([{ name: "P_KEY", optional: true }]);
  });
});

it("shows again what a new version adds", () => {
  const was = plugin([stdio("npx", ["-y", "a@1.0.0"])]);
  expect(pluginWidenings(was, was)).toEqual([]);
  const next = plugin([stdio("npx", ["-y", "a@1.1.0"], { K: "${K}" }), online()], [{ ...text, programs: ["x.sh"] }]);
  expect(pluginWidenings(was, next)).toEqual(["server s command", "server s env K", "server web", "asks K", "program skills/greet/x.sh"]);
  expect(pluginWidenings(next, was)).toEqual(["server s command"]);
});

it("looks an open version up, and says why it cannot", async () => {
  const urls: string[] = [];
  const get = (body: unknown, status = 200) => (async (u: string) => { urls.push(u); return new Response(JSON.stringify(body), { status }); }) as unknown as typeof fetch;
  expect(await versionNow({ registry: "npm", name: "@a/b", tag: "next" }, { fetch: get({ latest: "1.0.0", next: "2.0.0-rc.1" }) })).toEqual({ version: "2.0.0-rc.1" });
  expect(await versionNow({ registry: "pypi", name: "a.b" }, { fetch: get({ info: { version: "0.6" } }) })).toEqual({ version: "0.6" });
  expect(urls).toEqual(["https://registry.npmjs.org/-/package/@a%2fb/dist-tags", "https://pypi.org/pypi/a.b/json"]);
  expect(await versionNow({ registry: "npm", name: "a", tag: "constructor" }, { fetch: get({}) })).toHaveProperty("error");
  expect(await fixVersions([{ registry: "npm", name: "gone" }], { fetch: get({}, 404) })).toEqual({ pins: {}, errors: ["npm has no package gone"] });
});
