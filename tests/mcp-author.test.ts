// The MCP server, author profile (tools/mcp, lot K2): writing outside --root is refused (relative path, absolute
// path, symbolic link); no tool accepts a command; no secret in any output (sentinel); it works with no network (the
// server runs under Node's permission model, network denied); each genre of content is created and validated through
// the tools alone. Plus the shared core: both eras of the protocol (2026-07-28 and the initialize handshake), argument
// checks, resources for the profiles to come. Nothing here reads the real home or calls a real program but Node.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { GENRES } from "../packages/sdk/src/world/index";
import { MAIN_NAME_PATTERN } from "../core/runs/executors";
import { authorTools } from "../tools/mcp/author/src/tools";
// @ts-ignore: plain .mjs modules
import { createServer, checkArgs, redactor, MODERN_VERSIONS, LEGACY_VERSIONS, ERR } from "../tools/mcp/server.mjs";
// @ts-ignore
import { StdioClient, startServer } from "../tools/mcp/author/e2e.mjs";

const ROOT = join(__dirname, "..");
const temps: string[] = [];
const tmp = (name = "alta-mcp-test-") => { const d = realpathSync(mkdtempSync(join(tmpdir(), name))); temps.push(d); return d; };
afterAll(() => { for (const d of temps) rmSync(d, { recursive: true, force: true }); });

const META = { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} };

/** An in-process author server on a fresh root (or the one given), and a modern client for it. */
function author(root = tmp(), env: Record<string, string> = {}) {
  const profile = authorTools({ root });
  const server = createServer({ name: "alta-author", version: "test", instructions: profile.instructions, tools: profile.tools, env });
  let id = 0;
  const outputs: string[] = [];
  const rpc = async (method: string, params: Record<string, unknown> = {}) => {
    const line = await server.handleLine(JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params: { ...params, _meta: META } }));
    outputs.push(line);
    return JSON.parse(line);
  };
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const r = await rpc("tools/call", { name, arguments: args });
    if (r.error) throw new Error(`${name}: ${r.error.message}`);
    return r.result as { isError: boolean; content: { text: string }[]; structuredContent: any };
  };
  return { root: profile.jail.root, server, rpc, call, outputs };
}

const tree = (d: string): string[] => readdirSync(d, { recursive: true } as any).map(String).sort();

// ---------------------------------------------------------------- the shared core

describe("core: protocol", () => {
  const server = createServer({
    name: "t", version: "1",
    tools: [{ name: "echo", description: "echo", inputSchema: { type: "object", properties: { s: { type: "string", maxLength: 5 } }, required: ["s"], additionalProperties: false }, handler: ({ s }: { s: string }) => ({ structured: { s } }) }],
    resources: [{ uri: "ui://alta/test", name: "test", mimeType: "text/html;profile=mcp-app", read: () => "<p>hi</p>" }],
  });
  const send = async (m: unknown) => { const l = await server.handleLine(typeof m === "string" ? m : JSON.stringify(m)); return l === undefined ? undefined : JSON.parse(l); };

  it("modern (2026-07-28): server/discover, then stateless requests with _meta", async () => {
    const d = await send({ jsonrpc: "2.0", id: 1, method: "server/discover", params: { _meta: META } });
    expect(d.result.resultType).toBe("complete");
    expect(d.result.supportedVersions).toEqual([...MODERN_VERSIONS, ...LEGACY_VERSIONS]);
    expect(d.result.capabilities.tools).toBeTruthy();
    expect(d.result._meta["io.modelcontextprotocol/serverInfo"].name).toBe("t");
    // What a modern client may keep says for how long and for whom (CacheableResult): a client that validates refuses a list without.
    expect(d.result).toMatchObject({ ttlMs: 0, cacheScope: "private" });
    const l = await send({ jsonrpc: "2.0", id: 3, method: "tools/list", params: { _meta: META } });
    expect(l.result).toMatchObject({ resultType: "complete", ttlMs: 0, cacheScope: "private" });
    expect(l.result.tools.map((t: { name: string }) => t.name)).toContain("echo");
    const c = await send({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "echo", arguments: { s: "hey" }, _meta: META } });
    expect(c.result).toMatchObject({ resultType: "complete", isError: false, structuredContent: { s: "hey" } });
  });
  it("modern: an unsupported version and a missing capability field are refused", async () => {
    const v = await send({ jsonrpc: "2.0", id: 3, method: "tools/list", params: { _meta: { ...META, "io.modelcontextprotocol/protocolVersion": "1900-01-01" } } });
    expect(v.error.code).toBe(ERR.unsupportedVersion);
    expect(v.error.data).toEqual({ supported: [...MODERN_VERSIONS, ...LEGACY_VERSIONS], requested: "1900-01-01" });
    const c = await send({ jsonrpc: "2.0", id: 4, method: "tools/list", params: { _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28" } } });
    expect(c.error.code).toBe(ERR.invalidParams);
  });
  it("a request with neither _meta nor initialize first is refused with the versions to use", async () => {
    const s2 = createServer({ name: "t", version: "1", tools: [] });
    const r = JSON.parse(await s2.handleLine(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" })));
    expect(r.error.code).toBe(ERR.invalidParams);
    expect(r.error.message).toMatch(/server\/discover|initialize/);
  });
  it("legacy: initialize negotiates a version, then plain requests", async () => {
    const s2 = createServer({ name: "t", version: "1", tools: [] });
    const go = async (m: unknown) => JSON.parse(await s2.handleLine(JSON.stringify(m)));
    expect((await go({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "c", version: "1" } } })).result.protocolVersion).toBe("2025-06-18");
    expect(await s2.handleLine(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }))).toBeUndefined();
    const l = await go({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    expect(l.result).toEqual({ tools: [] });
    expect((await go({ jsonrpc: "2.0", id: 3, method: "initialize", params: { protocolVersion: "2099-01-01" } })).result.protocolVersion).toBe(LEGACY_VERSIONS[0]);
  });
  it("JSON-RPC errors: parse, batch, bad id, unknown method, unknown tool", async () => {
    expect((await send("{nope")).error.code).toBe(ERR.parse);
    expect((await send([{ jsonrpc: "2.0", id: 1, method: "ping" }])).error.code).toBe(ERR.invalidRequest);
    expect((await send({ jsonrpc: "2.0", id: null, method: "ping" })).error.code).toBe(ERR.invalidRequest);
    expect((await send({ jsonrpc: "2.0", id: 5, method: "nope/nope", params: { _meta: META } })).error.code).toBe(ERR.methodNotFound);
    expect((await send({ jsonrpc: "2.0", id: 6, method: "tools/call", params: { name: "nope", _meta: META } })).error.code).toBe(ERR.invalidParams);
    expect((await send({ jsonrpc: "2.0", id: 7, method: "ping" })).result).toEqual({});
  });
  it("arguments are checked against the tool's schema; unknown arguments are refused", async () => {
    const bad = await send({ jsonrpc: "2.0", id: 8, method: "tools/call", params: { name: "echo", arguments: { s: "toolong" }, _meta: META } });
    expect(bad.result.isError).toBe(true);
    const extra = await send({ jsonrpc: "2.0", id: 9, method: "tools/call", params: { name: "echo", arguments: { s: "a", command: "rm -rf /" }, _meta: META } });
    expect(extra.result.isError).toBe(true);
    expect(extra.result.structuredContent.problems.join()).toMatch(/command is not an argument/);
    expect(checkArgs({ type: "object", properties: { n: { type: "integer", minimum: 1 } } }, { n: 0 })).toEqual(["arguments.n must be at least 1"]);
  });
  it("resources plug in (the world profile's ui:// views come this way)", async () => {
    const l = await send({ jsonrpc: "2.0", id: 10, method: "resources/list", params: { _meta: META } });
    expect(l.result.resources).toEqual([{ uri: "ui://alta/test", name: "test", mimeType: "text/html;profile=mcp-app" }]);
    const r = await send({ jsonrpc: "2.0", id: 11, method: "resources/read", params: { uri: "ui://alta/test", _meta: META } });
    expect(r.result.contents[0]).toEqual({ uri: "ui://alta/test", mimeType: "text/html;profile=mcp-app", text: "<p>hi</p>" });
    expect((await send({ jsonrpc: "2.0", id: 12, method: "resources/read", params: { uri: "ui://alta/none", _meta: META } })).error.code).toBe(ERR.invalidParams);
  });
  it("the redactor removes secret-named variables and well-known secret shapes", () => {
    const clean = redactor({ MY_API_KEY: "abcdefgh12345678", HOME: "/Users/x", SHORT_TOKEN: "abc" });
    expect(clean("key abcdefgh12345678 home /Users/x")).toBe("key [redacted] home /Users/x");
    expect(clean("sk-ant-api03-AAAAAAAAAAAAAAAAAAAAAAAA and ghp_BBBBBBBBBBBBBBBBBBBBBBBB")).toBe("[redacted] and [redacted]");
    expect(clean("abc")).toBe("abc");
  });
});

// ---------------------------------------------------------------- the root

describe("author: nothing is written outside --root", () => {
  let outside: string, s: ReturnType<typeof author>;
  beforeAll(() => {
    outside = tmp("alta-mcp-outside-");
    writeFileSync(join(outside, "victim.json"), "{}\n");
    s = author();
    symlinkSync(outside, join(s.root, "out-dir"));
    symlinkSync(join(outside, "victim.json"), join(s.root, "out-file.json"));
    mkdirSync(join(s.root, "inner"));
    symlinkSync(join(s.root, "inner"), join(s.root, "in-dir"));
  });
  const refused = async (name: string, args: Record<string, unknown>, why: RegExp) => {
    const r = await s.call(name, args);
    expect(r.isError, `${name} ${JSON.stringify(args)}`).toBe(true);
    expect(r.content[0].text).toMatch(why);
  };

  it("relative paths that climb out", async () => {
    await refused("write", { path: "../escape.json", content: "{}" }, /would leave the root/);
    await refused("write", { path: "a/../../escape.json", content: "{}" }, /would leave the root/);
    await refused("read", { path: "../../etc/passwd" }, /would leave the root/);
    await refused("world_scaffold", { genre: "quest-pack", id: "x-pack", dir: "../x" }, /would leave the root/);
    await refused("check", { path: ".." }, /would leave the root/);
    await refused("pack", { dir: "../.." }, /would leave the root/);
    await refused("list", { dir: "../" }, /would leave the root/);
  });
  it("absolute paths", async () => {
    await refused("write", { path: join(outside, "escape.json"), content: "{}" }, /absolute paths are not accepted/);
    await refused("write", { path: "~/escape.json", content: "{}" }, /absolute paths/);
    await refused("write", { path: "C:\\escape.json", content: "{}" }, /absolute paths/);
    await refused("read", { path: "/etc/passwd" }, /absolute paths/);
    await refused("scaffold", { id: "x-chart", dir: outside }, /absolute paths/);
    await refused("check", { path: outside }, /absolute paths/);
  });
  it("symbolic links, out of the root or not", async () => {
    await refused("write", { path: "out-dir/escape.json", content: "{}" }, /symbolic link/);
    await refused("write", { path: "out-file.json", content: "{}", overwrite: true }, /symbolic link/);
    await refused("write", { path: "in-dir/x.json", content: "{}" }, /symbolic link/);
    await refused("read", { path: "out-file.json" }, /symbolic link/);
    await refused("world_scaffold", { genre: "quest-pack", id: "x-pack", dir: "out-dir" }, /symbolic link/);
    await refused("check", { path: "." }, /symbolic links inside/);
    await refused("pack", { dir: "." }, /symbolic links inside/);
    const l = await s.call("list", {});
    expect(l.structuredContent.entries).toContainEqual({ path: "out-dir", type: "link" });
    expect(l.structuredContent.entries.some((e: { path: string }) => e.path.startsWith("out-dir/"))).toBe(false);
  });
  it("hidden names, key files, other formats, existing files", async () => {
    await refused("write", { path: ".mcp.json", content: "{}" }, /hidden/);
    await refused("write", { path: "x/.git/config.txt", content: "x" }, /hidden/);
    await refused("write", { path: "run.sh", content: "echo" }, /only .json, .md, .txt/);
    await refused("write", { path: "render.ts", content: "x" }, /only .json/);
    await refused("write", { path: "id_rsa.txt", content: "x" }, /key or credentials/);
    await refused("write", { path: "bad.json", content: "{nope" }, /not valid JSON/);
    expect((await s.call("write", { path: "notes/a.md", content: "# a\n" })).isError).toBe(false);
    await refused("write", { path: "notes/a.md", content: "# b\n" }, /overwrite: true/);
    expect(readFileSync(join(s.root, "notes", "a.md"), "utf8")).toBe("# a\n");
  });
  it("the outside folder is untouched", () => {
    expect(tree(outside)).toEqual(["victim.json"]);
    expect(readFileSync(join(outside, "victim.json"), "utf8")).toBe("{}\n");
    expect(existsSync(join(s.root, "..", "escape.json"))).toBe(false);
  });
});

// ---------------------------------------------------------------- no command

describe("author: no tool accepts a command", () => {
  const { tools } = authorTools({ root: tmp() });
  const FORBIDDEN = /^(cmd|command|commands|exec|shell|script|argv|args|program|bin|run|url|uri|href|host|env)$/i;

  it("the tools, and every argument they take", () => {
    expect(tools.map(t => t.name)).toEqual(["schema", "docs", "executors", "checks", "step", "scaffold", "list", "read", "write", "check", "pack", "world_genres", "world_scaffold"]);
    // Each tool says its space: the protocol's, or World's (the world_ tools).
    for (const t of tools) expect(t.space, t.name).toBe(t.name.startsWith("world_") ? "world" : "protocol");
    for (const t of tools) {
      const props = (t.inputSchema.properties ?? {}) as Record<string, { type: string; enum?: unknown[]; pattern?: string; maxLength?: number }>;
      expect(t.inputSchema.additionalProperties, t.name).toBe(false);
      expect(t.annotations.openWorldHint).toBe(false);
      for (const [k, v] of Object.entries(props)) {
        expect(FORBIDDEN.test(k), `${t.name}.${k}`).toBe(false);
        // A list of steps (the step tool) is bounded too; its items are checked by the standard's own rules.
        if (v.type === "array") { expect((v as { maxItems?: number }).maxItems, `${t.name}.${k}`).toBeLessThanOrEqual(40); continue; }
        expect(["string", "boolean", "integer"]).toContain(v.type);
        // Every string is bounded: a closed list, a pattern, or a length.
        if (v.type === "string") expect(!!(v.enum || v.pattern || v.maxLength), `${t.name}.${k}`).toBe(true);
      }
    }
  });
  it("a command given anyway is refused, and a command written as content is only text", async () => {
    const s = author();
    for (const t of tools) {
      const r = await s.call(t.name, { command: "touch pwned", path: "x.json", content: "{}", genre: "quest-pack", id: "xx", dir: "xx" });
      expect(r.isError, t.name).toBe(true);
    }
    const w = await s.call("write", { path: "note.txt", content: "$(touch pwned) `touch pwned2`; touch pwned3" });
    expect(w.isError).toBe(false);
    expect(tree(s.root)).toEqual(["note.txt"]);
  });
  it("the server's code spawns nothing and opens no connection", () => {
    const files = [join(ROOT, "tools", "mcp", "server.mjs"), join(ROOT, "tools", "mcp", "author", "bin", "alta-mcp-author.mjs"),
      ...readdirSync(join(ROOT, "tools", "mcp", "author", "src")).map(f => join(ROOT, "tools", "mcp", "author", "src", f))];
    for (const f of files) {
      const src = readFileSync(f, "utf8");
      expect(src, f).not.toMatch(/child_process|node:(net|http|https|http2|dns|tls|dgram|worker_threads|vm)\b|\bfetch\(|\beval\(|new Function\(|WebSocket/);
    }
  });
});

// ---------------------------------------------------------------- secrets

describe("author: no secret in any output", () => {
  const SENTINEL = "alta-sentinel-7f3e9c2a5b1d";
  it("environment secrets, a .env, a key file and secrets written as content never come out", async () => {
    const root = tmp();
    writeFileSync(join(root, ".env"), `ANTHROPIC_API_KEY=${SENTINEL}\n`);
    writeFileSync(join(root, "id_ed25519"), `${SENTINEL}\n`);
    writeFileSync(join(root, "server.pem"), `-----BEGIN PRIVATE KEY-----\n${SENTINEL}\n-----END PRIVATE KEY-----\n`);
    const s = author(root, { ANTHROPIC_API_KEY: SENTINEL, GITHUB_TOKEN: `ghp_${"A".repeat(36)}` });
    await s.call("world_scaffold", { genre: "quest-pack", id: "secret-pack" });
    const q = JSON.parse((await s.call("read", { path: "secret-pack/quests.json" })).structuredContent.text);
    q.quests[0].title = { en: `Key ${SENTINEL}`, fr: `Clé sk-ant-api03-${"B".repeat(30)}` };
    q.quests[0].summary = { en: `ghp_${"A".repeat(36)}`, fr: "x" };
    await s.call("write", { path: "secret-pack/quests.json", content: JSON.stringify(q), overwrite: true });
    await s.call("write", { path: `notes/${SENTINEL}.txt`, content: SENTINEL });
    await s.call("read", { path: "secret-pack/quests.json" });
    await s.call("read", { path: ".env" });
    await s.call("read", { path: "id_ed25519" });
    await s.call("read", { path: "server.pem" });
    await s.call("read", { path: `notes/${SENTINEL}.txt` });
    await s.call("list", {});
    await s.call("check", {});
    await s.call("pack", { dir: "secret-pack" });
    await s.call("write", { path: `../${SENTINEL}.json`, content: "{}" });
    const all = s.outputs.join("\n");
    expect(all).not.toContain(SENTINEL);
    expect(all).not.toMatch(/ghp_A{36}|sk-ant-api03-B{30}/);
    expect(all).toContain("[redacted]");
  });
});

// ---------------------------------------------------------------- every genre, through the tools alone

describe("author: each genre is created and validated through the tools alone", () => {
  for (const genre of GENRES) it(genre, async () => {
    const s = author();
    const id = `my-${genre}`.slice(0, 32);
    const sc = await s.call("world_scaffold", { genre, id });
    expect(sc.isError, sc.content[0].text).toBe(false);
    expect(sc.structuredContent.check.ok).toBe(true);
    const c = await s.call("check", { path: id });
    expect(c.structuredContent.ok, c.content[0].text).toBe(true);
    expect(c.structuredContent.files.length).toBe(1);
    const p = await s.call("pack", { dir: id });
    expect(p.isError, p.content[0].text).toBe(false);
    expect(p.structuredContent.dryRun).toBe(true);
    expect(tree(s.root).some(f => f.endsWith(".tar"))).toBe(false);
  });
  it("an onboarding variant for an axis, and a problem explained with field, rule and guide", async () => {
    const s = author();
    const sc = await s.call("world_scaffold", { genre: "onboarding", id: "fleet-guide", dir: "fleet", axis: "fleet" });
    expect(sc.structuredContent.files).toEqual(["fleet/onboarding.fleet.json"]);
    const doc = JSON.parse((await s.call("read", { path: "fleet/onboarding.fleet.json" })).structuredContent.text);
    doc.beats[1].quest = "core.nowhere";
    const w = await s.call("write", { path: "fleet/onboarding.fleet.json", content: JSON.stringify(doc), overwrite: true });
    expect(w.isError).toBe(true);
    const p = w.structuredContent.check.files[0].problems[0];
    expect(p.field).toMatch(/^beats\[1\]/);
    expect(p.rule).toBeTruthy();
    expect(p.guide).toMatch(/docs\/standards\/alta-onboarding/);
  });
  it("a chart, through scaffold, check and pack", async () => {
    const s = author();
    const sc = await s.call("scaffold", { id: "my-team", kind: "team" });
    expect(sc.isError, sc.content[0].text).toBe(false);
    expect(sc.structuredContent.check.ok).toBe(true);
    expect((await s.call("pack", { dir: "my-team" })).isError).toBe(false);
    expect((await s.call("scaffold", { id: "my-x", kind: "quest-pack" })).isError).toBe(true);
  });
  it("world_genres, schema and docs tell what to make and how", async () => {
    const s = author();
    const g = await s.call("world_genres");
    expect(g.structuredContent.genres.map((x: { genre: string }) => x.genre)).toEqual([...GENRES]);
    expect(Object.keys(g.structuredContent.reserved)).toEqual(["chart", "module", "agent"]);
    expect((await s.call("schema", { name: "alta.quests" })).structuredContent.schema.$id).toBe("alta.quests.schema.json");
    const pages = (await s.call("docs")).structuredContent.pages as string[];
    for (const gi of g.structuredContent.genres) {
      expect(pages, gi.guide).toContain(gi.guide);
      expect(pages, gi.standard).toContain(gi.standard);
    }
    expect(pages).toContain("examples/axes/agent/onboarding.agent.json");
    expect(pages).toContain("site/concepts/do-it");
    expect(pages.some(p => p.startsWith("site/reference/advanced"))).toBe(false);
    expect((await s.call("docs", { name: "../../etc/passwd" })).isError).toBe(true);
  });

  it("alta.game/0.3: executors and checks say what a step can run and prove; step checks steps while they are written", async () => {
    const s = author();
    const ex = await s.call("executors", { id: "agent.render-main" });
    expect(ex.structuredContent.executors).toEqual([expect.objectContaining({ id: "agent.render-main", card: "plan", undo: "auto", args: [{ name: "name", kind: "text", required: true, max: 40, pattern: MAIN_NAME_PATTERN }] })]);
    expect((await s.call("executors")).structuredContent.executors.length).toBeGreaterThan(30);
    expect((await s.call("executors", { id: "shell.run" })).isError).toBe(true);
    const ch = await s.call("checks", { type: "permission" });
    expect(ch.structuredContent.checks[0]).toMatchObject({ type: "permission", answeredBy: "server", since: "0.3" });
    expect(ch.structuredContent.inputKinds).toContain("secret");
    expect(Object.keys(ch.structuredContent.human)).toEqual(["speak", "approve", "device", "external", "judge", "before"]);
    // A step written wrong: the input it names does not exist; the hint lists the inputs the step has.
    const bad = await s.call("step", { steps: [{ id: "name", kind: "action", title: { en: "Name it" },
      inputs: [{ id: "name", kind: "text", label: { en: "Its name" } }], run: { do: "agent.render-main", args: { name: { input: "nme" } } }, check: { type: "identity" } }] });
    expect(bad.isError).toBe(true);
    expect(bad.structuredContent.problems[0]).toMatchObject({ rule: "step.input-ref", field: "steps[0].run.args.name", context: { detail: "run.args.name: unknown input nme", hint: "this step's inputs: name (text)" } });
    const manual = await s.call("step", { steps: [{ id: "allow", kind: "manual", title: { en: "Allow the microphone" } }] });
    expect(manual.structuredContent.problems.map((p: { rule: string }) => p.rule)).toEqual(["step.manual-reason"]);
    const good = await s.call("step", { steps: [
      { id: "allow", kind: "manual", human: "approve", title: { en: "Allow the microphone" }, run: { do: "mac.open-pane", args: { pane: "microphone" } }, provenBy: "proof" },
      { id: "proof", kind: "check", title: { en: "The microphone is allowed" }, check: { type: "permission", name: "microphone" } },
    ] });
    expect(good.isError, good.text).toBe(false);
  });
});

// ---------------------------------------------------------------- over stdio, with no network

describe("author: over stdio, network denied", () => {
  const permission = process.allowedNodeEnvironmentFlags.has("--permission");
  it.skipIf(!permission)("the server runs under node --permission (no network, no child process) and serves the tools", async () => {
    const root = tmp();
    const { child, flags, stderr } = await startServer(root);
    expect(flags).toContain("--permission");
    expect(flags.join(" ")).not.toMatch(/allow-net|allow-child-process|allow-worker/);
    const c = new StdioClient(child, { modern: true });
    try {
      const d = await c.open();
      expect(d.supportedVersions).toContain("2026-07-28");
      const sc = await c.call("world_scaffold", { genre: "universe", id: "tide" });
      expect(sc.isError, sc.content[0].text + stderr()).toBe(false);
      expect((await c.call("check", { path: "tide" })).structuredContent.ok).toBe(true);
      expect((await c.call("pack", { dir: "tide" })).isError).toBe(false);
    } finally { c.close(); await new Promise(r => child.on("close", r)); }
    // The sandbox is real: the same Node, with the same flags, cannot open a connection nor start a program.
    const probe = spawnSync(process.execPath, [...flags, "-e", "require('node:net').connect(9,'127.0.0.1').on('error',e=>{console.log(e.code);process.exit(0)})"], { encoding: "utf8" });
    expect(probe.stdout + probe.stderr).toMatch(/ERR_ACCESS_DENIED/);
    const kid = spawnSync(process.execPath, [...flags, "-e", "require('node:child_process').execSync('true')"], { encoding: "utf8" });
    expect(kid.stderr).toMatch(/ERR_ACCESS_DENIED/);
  }, 60000);
  it("the end-to-end script: a client creates a quest pack and an onboarding variant, valid", () => {
    const r = spawnSync(process.execPath, [join(ROOT, "tools", "mcp", "author", "e2e.mjs")], { encoding: "utf8", timeout: 60000 });
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(r.stdout).toMatch(/e2e: quest pack and onboarding variant created and valid, through the MCP only/);
    expect(r.stdout).not.toMatch(/^FAIL/m);
  }, 60000);
});
