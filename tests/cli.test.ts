// The `alta` command (tools/cli, lot K1): new then check is green for every genre; every invalid example names its
// field and rule; pack is deterministic; dev plays the content in a sandboxed copy of the game; publish sends nothing;
// no verb writes to the machine. Nothing here reads the real home, calls a real program (git is a fake) or the network.
import { spawnSync } from "node:child_process";
import dns from "node:dns";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { main, parseArgs, VERBS, ALIASES, RESERVED_VERBS, EXIT, COMMANDS } from "../tools/cli/src/world/cli";
import { publish, httpsOf, GIT_READ_ONLY, type Git } from "../tools/cli/src/publish";
import { prepare, buildStage, stageEnv, freePort, portFree } from "../tools/cli/src/world/dev";
import { pack, RULES, treeDigest, unpack } from "../packages/sdk/src/index";
import { GENRES } from "../packages/sdk/src/world/index";
import { readTree } from "../packages/sdk/src/node";
import { launchServer } from "./helpers/server";

const ROOT = join(__dirname, "..");
const FIX = join(ROOT, "tests", "fixtures", "cli");
const expected: Record<string, { field: string; rule: string }> = JSON.parse(readFileSync(join(FIX, "expected.json"), "utf8")).invalid;
const temps: string[] = [];
const tmp = () => { const d = mkdtempSync(join(tmpdir(), "alta-cli-test-")); temps.push(d); return d; };
afterAll(() => { for (const d of temps) rmSync(d, { recursive: true, force: true }); });

/** Runs the command in-process; returns its exit code and what it printed. */
async function alta(argv: string[], cwd = ROOT) {
  let out = "", err = "";
  const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd });
  return { code, out, err };
}

describe("verbs", () => {
  it("the author verbs, and nothing that writes to the machine", () => {
    expect([...VERBS]).toEqual(["chart", "lint", "package", "template", "install", "upgrade", "rollback", "uninstall", "status", "repo", "search", "pull", "verify", "attest", "repairs", "flow", "space", "system", "project", "knowledge", "decisions", "alerts", "agreements", "runtime", "publish", "schemas", "telemetry", "help", "version"]);
    for (const v of ["new", "dev"]) expect((VERBS as readonly string[]).includes(v), v).toBe(false);
    expect(ALIASES).toEqual({ check: "lint", pack: "package" });
    expect(Object.keys(RESERVED_VERBS).sort()).toEqual(["mcp"]);
    for (const v of [...Object.keys(RESERVED_VERBS), ...Object.keys(ALIASES)]) expect((VERBS as readonly string[]).includes(v)).toBe(false);
  });
  it("help, version, unknown verbs and bad usage", async () => {
    expect((await alta([])).out).toMatch(/alta world <new\|dev\|template>/);
    expect((await alta(["world", "help"])).out).toMatch(/alta world new <genre> <dir>/);
    for (const v of ["new", "dev"]) expect((await alta([v, "x"])).code, v).toBe(EXIT.usage);
    expect((await alta(["version"])).out.trim()).toMatch(/^\d+\.\d+\.\d+$/);
    expect((await alta(["frobnicate"])).code).toBe(EXIT.usage);
    expect((await alta(["world", "new", "quest-pack"])).code).toBe(EXIT.usage);
    expect((await alta(["world", "new", "nonsense", "x"])).err).toMatch(/unknown genre nonsense/);
    expect((await alta(["pack"])).code).toBe(EXIT.usage);
  });
  it("an unknown option, a value given to a flag or a missing value is bad usage", async () => {
    for (const argv of [["lint", ".", "--bogus"], ["check", ".", "--json=yes"], ["template", "x", "--host"], ["status", "--frobnicate", "1"]]) {
      const r = await alta(argv);
      expect(r.code, argv.join(" ")).toBe(EXIT.usage);
      expect(r.err).toMatch(/usage: alta /);
    }
    for (const c of COMMANDS) for (const o of c.options) expect(o.name, c.verb).toMatch(/^[a-z][a-z-]+$/);
  });
  for (const v of Object.keys(RESERVED_VERBS)) it(`alta ${v} is reserved with a clear message`, async () => {
    const r = await alta([v, "x", "apply"]);
    expect(r.code).toBe(EXIT.notYet);
    expect(r.err).toMatch(/not in this version/);
    expect(r.err).toMatch(/not available yet|alta mcp --author/);
    expect(r.err).not.toMatch(/\blot [A-Z]\d?/);
  });
  it("alta chart new, alta template, alta status, alta repo: read only, in a chart's words", async () => {
    const mb = join(ROOT, "examples/chart-agent/morning-brief");
    const q = await alta(["template", mb]);
    expect(q.code, q.err).toBe(EXIT.ok);
    expect(q.out).toMatch(/^morning-brief 0\.4\.1 \(agent\) on local: installable/);
    // The mind bound to Claude is then bound into the runtime (generated), before the chart's own parts.
    expect(q.out).toMatch(/parts:\n {2}bind-need-mind +runtime\.bind \{"kind":"mind","provider":"claude"\}.*\n {2}agent-brief +agent\.create \{"agent":"brief","chart":"morning-brief"\} +undo: agent\.archive/);
    expect(q.out).not.toMatch(/quest|achievement/);
    // The plain plan says what the consent step says: the risk level with its reasons, then the network lines.
    expect(q.out).toMatch(/\nrisk:\n {2}Risk: (low|medium|high)\./);
    expect(q.out).toMatch(/\nnetwork:\n {2}Needs online services to work\.\n(?: {2}- .+\n)* {2}- Telegram: /);
    const g = await alta(["world", "template", mb]);
    expect(g.out).toMatch(/core\.morning-brief\.install/);
    expect(g.out).toMatch(/achievement: /);
    const j = JSON.parse((await alta(["template", mb, "--json", "--host", "hosted-paid"])).out);
    expect(j).toMatchObject({ schema: "alta.template/1", chart: "morning-brief", host: "hosted-paid", values: { hour: "07:30" } });
    // What it repairs by itself and what it always asks, under the policy auto (the default on every machine).
    expect(q.out).toMatch(/\nrepairs \(policy auto, the default\):\n {2}Fixed without asking, and reported:\n {2}- Reconnect Telegram\n {2}Always asked:\n {2}- Run morning-brief again: it may cost money\./);
    expect(j.repairPolicy).toBe("auto");
    // The consent step, in the protocol's own rendering: the same words as the plan's step, and what they are made of.
    expect(j.consent.title).toEqual({ en: "What this asks for", fr: "Ce que ça demande" });
    expect(j.consent.text.en).toMatch(/^Asked by Morning brief: .*\n\n(?:.*\n)*Risk: (low|medium|high)\./);
    expect(j.consent.risk.level).toMatch(/^(low|medium|high)$/);
    expect(j.consent.risk.reasons.length).toBeGreaterThan(0);
    expect(j.consent.needs.map((n: any) => n.need)).toEqual(expect.arrayContaining(["mind"]));
    expect(j.consent.online.en[0]).toBe("Needs online services to work.");
    const c = await alta(["template", mb, "--consent"]);
    expect(c.code, c.err).toBe(EXIT.ok);
    expect(c.out).toMatch(/^What this asks for\n\nAsked by Morning brief: /);
    expect(c.out).toMatch(/\nRisk: (low|medium|high)\./);
    expect(c.out).not.toMatch(/quest|achievement|game|player/i);
    // The words are the plan's own consent step, word for word.
    const local = JSON.parse((await alta(["template", mb, "--json"])).out);
    expect(c.out.trim()).toBe(`What this asks for\n\n${local.consent.text.en}`);
    expect((await alta(["world", "template", mb, "--consent"])).code).toBe(EXIT.usage);
    expect(j.repairs).toContainEqual({ id: "again-morning-brief", kind: "automation.rerun", class: "money", alone: false, asked: "money", title: { en: "Run morning-brief again", fr: "Refaire tourner morning-brief" } });
    const vd = tmp();
    writeFileSync(join(vd, "os.json"), JSON.stringify({ name: "Nova", slug: "nova", "display-name": "Nova", language: "English", timezone: "Europe/Paris" }));
    const os = await alta(["template", join(ROOT, "engine"), "--values", join(vd, "os.json")]);
    expect(os.code, os.err).toBe(EXIT.ok);
    expect(os.out).toMatch(/\nrepairs \(policy auto, the default\):\n {2}Fixed without asking, and reported:\n {2}- Free disk space\n {2}- Restart Ollama\n {2}- Restart the memory's server\n {2}- Put back OpenClaw's last settings that worked\n {2}- Restart OpenClaw\n {2}- Go back to the last OpenClaw version that worked\n {2}- Link Alta to OpenClaw\n {2}- Put Alta's rules back in the agent's instructions\n {2}- Give Alta's automations their new text\n {2}- Download qwen3-embedding:0\.6b again\n/);
    expect((await alta(["template", mb, "--host", "mars"])).code).toBe(EXIT.usage);
    expect((await alta(["template", mb, "--renderer", "game"])).code).toBe(EXIT.usage);
    const d = tmp();
    writeFileSync(join(d, "v.json"), JSON.stringify({ hour: "25:00" }));
    expect((await alta(["template", mb, "--values", join(d, "v.json")])).code).toBe(EXIT.problems);
    const made = await alta(["chart", "new", join(d, "my-team"), "--kind", "team"]);
    expect(made.code, made.err).toBe(EXIT.ok);
    expect(made.out).toMatch(/next: edit the texts, then `alta lint \/.*my-team`, then `alta install \/.*my-team`/);
    expect((await alta(["lint", join(d, "my-team")])).code).toBe(EXIT.ok);
    expect((await alta(["chart", "frobnicate", "x"])).code).toBe(EXIT.usage);
    const was = { home: process.env.ALTA_USER_HOME, charts: process.env.ALTA_CHARTS };
    process.env.ALTA_USER_HOME = d;
    process.env.ALTA_CHARTS = join(ROOT, "examples/chart-agent");
    try {
      // alta status reads the machine's server (tests/cli-status.test.ts); --history reads the records here.
      expect((await alta(["status", "--history", "morning-brief"])).err).toMatch(/no release of morning-brief on this machine/);
      expect((await alta(["repo", "list"])).out).toMatch(/ALTA_CHARTS +8 charts/);
      expect((await alta(["repo", "search", "video"])).out).toMatch(/teaser-editor +0\.2\.0 +agent/);
      expect((await alta(["repo", "add", "x"])).code).toBe(EXIT.usage); // a name and an address (tests/cli-repos.test.ts)
    } finally {
      for (const [k, v] of [["ALTA_USER_HOME", was.home], ["ALTA_CHARTS", was.charts]] as const) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    }
  });
  it("alta install, upgrade, uninstall and status need the machine's server and its token (never an argument)", async () => {
    const was = process.env.ALTA_TOKEN, home = process.env.ALTA_HOME;
    delete process.env.ALTA_TOKEN;
    process.env.ALTA_HOME = tmp(); // no open app of this machine (its server.json) is found either
    try {
      for (const v of ["install", "upgrade", "uninstall", "status"]) {
        const r = await alta([v, "morning-brief"]);
        expect(r.code).toBe(EXIT.usage);
        expect(r.err).toMatch(/ALTA_TOKEN/);
      }
      expect((await alta(["install", "x", "--token", "abc"])).code).toBe(EXIT.usage);
    } finally {
      if (was !== undefined) process.env.ALTA_TOKEN = was;
      if (home === undefined) delete process.env.ALTA_HOME; else process.env.ALTA_HOME = home;
    }
  });
  for (const g of ["chart", "module", "agent"]) it(`alta world new ${g} points at alta chart new`, async () => {
    const d = tmp();
    const r = await alta(["world", "new", g, join(d, "x")]);
    expect(r.code).toBe(EXIT.notYet);
    expect(r.err).toMatch(new RegExp(`alta chart new <dir> --kind ${g === "chart" ? "<kind>" : g}`));
    expect(readdirSync(d)).toEqual([]);
  });
});

describe("alta world new and alta chart new, then alta check", () => {
  for (const genre of GENRES) it(`${genre}: green`, async () => {
    const d = tmp();
    const made = await alta(["world", "new", genre, join(d, `my-${genre}`)]);
    expect(made.code, made.err).toBe(0);
    const r = await alta(["check", join(d, `my-${genre}`), "--json"]);
    expect(r.code, r.out).toBe(0);
    const report = JSON.parse(r.out);
    expect(report.ok).toBe(true);
    expect(report.files).toHaveLength(1);
    expect(report.files[0].problems).toEqual([]);
  });
  for (const kind of ["agent", "team", "module", "skill", "content"]) it(`chart --kind ${kind}: green`, async () => {
    const d = tmp();
    const made = await alta(["chart", "new", join(d, `my-${kind}`), "--kind", kind]);
    expect(made.code, made.err).toBe(0);
    const r = await alta(["check", join(d, `my-${kind}`), "--json"]);
    const report = JSON.parse(r.out);
    expect(report.files.map((f: any) => [f.path.split("/").pop(), f.kind, f.problems.map((p: any) => p.message)]), r.out).toEqual([[`my-${kind}`, "chart", []]]);
  });
  it("refuses to overwrite, unless --force; derives the id from the folder", async () => {
    const d = tmp();
    expect((await alta(["world", "new", "quest", join(d, "Night Owls")])).out).toMatch(/id night-owls/);
    const again = await alta(["world", "new", "quest", join(d, "Night Owls")]);
    expect(again.code).toBe(EXIT.problems);
    expect(again.err).toMatch(/not overwriting/);
    expect((await alta(["world", "new", "quest", join(d, "Night Owls"), "--force"])).code).toBe(0);
    expect((await alta(["world", "new", "quest", join(d, "x"), "--id", "Bad"])).code).toBe(EXIT.usage);
  });
  it("works as a program (bin/alta.mjs builds itself, then runs)", () => {
    const d = tmp();
    const run = (args: string[]) => spawnSync(process.execPath, [join(ROOT, "tools/cli/bin/alta.mjs"), ...args], { cwd: d, encoding: "utf8" });
    expect(run(["world", "new", "universe", "my-world"]).status).toBe(0);
    const r = run(["check", "my-world"]);
    expect(r.stdout).toMatch(/ok {3}my-world \(universe\)/);
    expect(r.status).toBe(0);
    expect(run(["rollback", "x", "0"]).status).toBe(EXIT.usage);
  }, 60000);
  it("a pack folder's problems say which file they are in", async () => {
    const d = tmp();
    await alta(["world", "new", "universe", join(d, "world-w")]);
    const art = JSON.parse(readFileSync(join(d, "world-w", "art.json"), "utf8"));
    art.avatar.size = 500;
    writeFileSync(join(d, "world-w", "art.json"), JSON.stringify(art));
    const r = await alta(["check", join(d, "world-w")]);
    expect(r.code).toBe(EXIT.problems);
    expect(r.out).toMatch(/art\.json › avatar\.size: .* \[art\.size\]\n\s+detail: art\.avatar\.size 8 to 120/);
    expect(r.out.match(/^(ok|FAIL) /gm)).toHaveLength(1); // its onboarding and scenes are checked with it, not twice
  });
  it("the repository's own content is green (content/, universes/)", async () => {
    const r = await alta(["check", "content", "universes"]);
    expect(r.code, r.out).toBe(0);
    expect(r.out).toMatch(/universes\/space \(universe-folder\)/);
    const repo = await alta(["check", "--repo", "--json"], tmpdir());
    expect(repo.code, repo.out).toBe(0);
    expect(JSON.parse(repo.out).files.length).toBeGreaterThanOrEqual(7);
  });
});

describe("every invalid example says which field and which rule", () => {
  for (const [file, want] of Object.entries(expected)) it(file, async () => {
    const r = await alta(["check", join(FIX, "invalid", file)]);
    expect(r.code).toBe(EXIT.problems);
    expect(r.out).toContain(`[${want.rule}]`);
    if (want.field) expect(r.out).toContain(want.field);
    // A known rule prints its fix and the errors page of its space (the protocol's, or World's); an unknown one the page of its standard.
    expect(r.out).toMatch(/\(see docs\/standards\/[\w.-]+\.md\)|docs: https:\/\/docs\.altasystem\.ai\/(world\/)?reference\/errors#/);
    const rule = RULES.find(x => x.id === want.rule);
    if (rule) expect(r.out).toContain(`docs: https://docs.altasystem.ai/${rule.space === "world" ? "world/" : ""}reference/errors#`);
    const j = JSON.parse((await alta(["check", join(FIX, "invalid", file), "--json"])).out);
    expect(j.files[0].problems.map((p: any) => [p.field, p.rule])).toContainEqual([want.field, want.rule]);
  });
  it("a whole folder: one line per file, exit 1", async () => {
    const r = await alta(["check", join(FIX, "invalid")]);
    expect(r.code).toBe(EXIT.problems);
    expect(r.out.match(/^FAIL /gm)?.length).toBe(Object.keys(expected).length - 1); // unknown-schema.json is skipped in a folder
    expect(r.out).toMatch(/1 skipped \(no schema\)/);
  });
  it("--strict makes warnings fail", async () => {
    const d = tmp();
    await alta(["chart", "new", join(d, "it")]);
    expect((await alta(["check", join(d, "it")])).code).toBe(0);
    const file = join(d, "it", "chart.json");
    writeFileSync(file, readFileSync(file, "utf8").replace('"license": "MIT"', '"license": "My own terms"'));
    expect((await alta(["check", join(d, "it")])).code).toBe(0);
    const strict = await alta(["check", join(d, "it"), "--strict"]);
    expect(strict.code).toBe(EXIT.problems);
    expect(strict.out).toMatch(/chart\.license-spdx/);
  });
});

describe("alta pack", () => {
  it("the same folder gives the same archive and digests twice; the archive holds the files", async () => {
    const d = tmp();
    await alta(["world", "new", "quest-pack", join(d, "pk")]);
    writeFileSync(join(d, "pk", "README.txt"), "notes\n");
    const a = JSON.parse((await alta(["pack", join(d, "pk"), "--out", join(d, "a.alta.tar"), "--json"])).out);
    const b = JSON.parse((await alta(["pack", join(d, "pk"), "--out", join(d, "b.alta.tar"), "--json"])).out);
    expect(a.sha256).toBe(b.sha256);
    expect(a.tree).toBe(b.tree);
    expect(readFileSync(join(d, "a.alta.tar")).equals(readFileSync(join(d, "b.alta.tar")))).toBe(true);
    expect(a.tree).toBe(treeDigest(readTree(join(d, "pk"))));
    expect(a.source.sha256).toBe(a.tree);
    expect(unpack(new Uint8Array(readFileSync(join(d, "a.alta.tar")))).map(f => f.path)).toEqual(["README.txt", "quests.json"]);
  });
  it("refuses invalid content", async () => {
    const d = tmp();
    writeFileSync(join(d, "quests.json"), readFileSync(join(FIX, "invalid", "quests-step-kind.json")));
    const r = await alta(["pack", d, "--out", join(d, "x.alta.tar")]);
    expect(r.code).toBe(EXIT.problems);
    expect(r.err).toMatch(/not packaged/);
    expect(existsSync(join(d, "x.alta.tar"))).toBe(false);
  });
});

describe("alta world dev", () => {
  it("stages what a chart carries for the game: the quests of its World extension", async () => {
    const stage = await prepare(join(ROOT, "examples", "chart-data", "evening-pack"));
    temps.push(stage.dir);
    expect(stage.placed).toEqual(["content/branches.json (+ the chart's branch)"]);
    const branches = (dir: string) => JSON.parse(readFileSync(join(dir, "content", "branches.json"), "utf8")).branches;
    expect(branches(stage.dir).length).toBe(branches(ROOT).length + 1);
  });
  it("stages the game with the content, builds it and serves it in demo, sandboxed", async () => {
    const d = tmp();
    await alta(["world", "new", "quest-pack", join(d, "content", "night-owls")]);
    await alta(["world", "new", "universe", join(d, "content", "velmora")]);
    await alta(["world", "new", "onboarding", join(d, "content", "guide")]);
    const stage = await prepare(join(d, "content"));
    temps.push(stage.dir);
    expect(stage.dir.startsWith(tmpdir()) || stage.dir.startsWith("/private" + tmpdir())).toBe(true);
    expect(stage.placed).toEqual(expect.arrayContaining(["content/quests/dev-quests.json", "universes/velmora/", "onboarding.json (every world)"]));
    expect(existsSync(join(stage.dir, "universes", "velmora", "render.ts"))).toBe(true);
    expect(JSON.parse(readFileSync(join(stage.dir, "universes", "velmora", "universe.json"), "utf8")).order).toBe(-1);
    // The repository is untouched.
    expect(existsSync(join(ROOT, "universes", "velmora"))).toBe(false);
    expect(existsSync(join(ROOT, "content", "quests", "dev-quests.json"))).toBe(false);
    const b = buildStage(stage.dir);
    expect(b.ok, b.out).toBe(true);
    const js = readdirSync(join(stage.dir, "dist", "assets")).filter(f => f.endsWith(".js")).map(f => readFileSync(join(stage.dir, "dist", "assets", f), "utf8")).join("\n");
    expect(js).toContain("velmorn"); // the pack's own words are in the built client
    // Serve it as `alta world dev` does, and read the game.
    // On a port the system picks, read from the line the server prints.
    const env = stageEnv(stage.dir, "test-token");
    const srv = await launchServer(["--demo", "--ui", join(stage.dir, "dist")], { env, script: join(stage.dir, "server", "server.mjs"), cwd: stage.dir, timeoutMs: 10000 });
    const port = srv.port;
    try {
      const g = await (await fetch(`http://127.0.0.1:${port}/api/game`, { headers: { "x-alta-token": "test-token" } })).json();
      const uids = g.game.branches.flatMap((b: any) => b.quests.map((q: any) => q.uid));
      expect(uids).toEqual(expect.arrayContaining(["core.night-owls.welcome", "core.night-owls.round"]));
      expect((await fetch(`http://127.0.0.1:${port}/index.html`)).status).toBe(200);
      expect(env.ALTA_USER_HOME.startsWith(stage.dir)).toBe(true);
    } finally { srv.stop(); }
  }, 60000);
  it("refuses invalid content and stages nothing", async () => {
    const d = tmp();
    writeFileSync(join(d, "quests.json"), readFileSync(join(FIX, "invalid", "quests-daily-without-reset.json")));
    let err = "";
    const code = await main(["world", "dev", d, "--prepare-only"], { out: () => {}, err: s => { err += s; }, cwd: ROOT });
    expect(code).toBe(EXIT.problems);
    expect(err).toMatch(/quest\.daily-reset/);
  });
  it("--prepare-only stages and stops", async () => {
    const d = tmp();
    await alta(["world", "new", "cinematics", join(d, "cine")]);
    const r = await alta(["world", "dev", join(d, "cine"), "--prepare-only"]);
    expect(r.code).toBe(0);
    const dir = /staged in (\S+)/.exec(r.out)![1];
    temps.push(dir);
    expect(existsSync(join(dir, "content", "cinematics.json"))).toBe(true);
    expect(existsSync(join(dir, "dist"))).toBe(false);
  });
});

describe("alta publish (dry run)", () => {
  const scenario = { top: "", status: "", head: "a".repeat(40), tag: "v1.0.0", remotes: "  origin/main", url: "git@github.com:someone/night-owls.git" };
  const fakeGit = (s: typeof scenario, calls: string[][]): Git => (args, cwd) => {
    calls.push(args);
    const [cmd, a0] = args;
    if (cmd === "rev-parse" && a0 === "--show-toplevel") return { code: s.top ? 0 : 128, out: s.top };
    if (cmd === "rev-parse") return { code: 0, out: s.head };
    if (cmd === "status") return { code: 0, out: s.status };
    if (cmd === "describe") return { code: s.tag ? 0 : 128, out: s.tag };
    if (cmd === "branch") return { code: 0, out: s.remotes };
    if (cmd === "remote") return { code: 0, out: s.url };
    if (cmd === "ls-files") return { code: 0, out: readTree(cwd).map(f => f.path).join("\0") };
    return { code: 1, out: "" };
  };
  it("prints the pointer of a clean, pushed repository, with only read-only git and no connection", async () => {
    const d = tmp();
    await alta(["chart", "new", join(d, "repo", "pack")]);
    const calls: string[][] = [];
    // Any attempt to open a connection is recorded and refused.
    const opened: string[] = [];
    const saved = { connect: net.Socket.prototype.connect, lookup: dns.lookup, request: http.request, srequest: https.request, fetch: globalThis.fetch };
    (net.Socket.prototype as any).connect = function () { opened.push("socket"); throw new Error("no network"); };
    (dns as any).lookup = () => { opened.push("dns"); throw new Error("no network"); };
    (http as any).request = () => { opened.push("http"); throw new Error("no network"); };
    (https as any).request = () => { opened.push("https"); throw new Error("no network"); };
    (globalThis as any).fetch = () => { opened.push("fetch"); throw new Error("no network"); };
    let r;
    try { r = await publish(join(d, "repo", "pack"), { git: fakeGit({ ...scenario, top: join(d, "repo") }, calls) }); }
    finally { Object.assign(net.Socket.prototype, { connect: saved.connect }); Object.assign(dns, { lookup: saved.lookup }); Object.assign(http, { request: saved.request }); Object.assign(https, { request: saved.srequest }); globalThis.fetch = saved.fetch; }
    expect(opened).toEqual([]);
    expect(r.sent).toBe(false);
    expect(r.ok).toBe(true);
    expect(r.path).toBe("pack");
    expect(r.source).toEqual({ git: "https://github.com/someone/night-owls.git", ref: "v1.0.0", commit: "a".repeat(40), sha256: treeDigest(readTree(join(d, "repo", "pack"))) });
    for (const c of calls) expect((GIT_READ_ONLY as readonly string[]).includes(c[0]), c.join(" ")).toBe(true);
    expect(calls.flat()).not.toEqual(expect.arrayContaining(["push"]));
    expect(calls.flat()).not.toEqual(expect.arrayContaining(["fetch"]));
  });
  it("gives the digest a clone packs to: a tracked file a pack leaves out, a link to a folder, a file git ignores", async () => {
    const d = tmp(), repo = join(d, "repo");
    await alta(["chart", "new", repo]);
    mkdirSync(join(repo, "notes"), { recursive: true });
    writeFileSync(join(repo, "notes", "a.md"), "a note\n");
    symlinkSync("notes", join(repo, "linked"));
    writeFileSync(join(repo, ".DS_Store"), "litter");
    const clone = pack(readTree(repo)).tree;   // what the import reads: nothing git ignores is in a clone
    const tracked = [...readTree(repo).map(f => f.path).filter(p => !p.startsWith("linked/")), "linked", ".DS_Store"];
    writeFileSync(join(repo, "ignored.log"), "only here");
    const git = fakeGit({ ...scenario, top: repo }, []);
    const r = await publish(repo, { git: (a, cwd) => (a[0] === "ls-files" ? { code: 0, out: tracked.join("\0") } : git(a, cwd)) });
    expect(r.source?.sha256).toBe(clone);
  });
  it("says what is missing: uncommitted, not pushed, no https remote, not a repository", async () => {
    const d = tmp();
    await alta(["world", "new", "quest-pack", join(d, "repo")]);
    const dirty = await publish(join(d, "repo"), { git: fakeGit({ ...scenario, top: join(d, "repo"), status: " M quests.json", remotes: "", url: "ssh://other@host/x" }, []) });
    expect(dirty.ok).toBe(false);
    expect(dirty.problems.join("\n")).toMatch(/uncommitted/);
    expect(dirty.problems.join("\n")).toMatch(/not on any remote branch/);
    expect(dirty.problems.join("\n")).toMatch(/no https address/);
    const none = await publish(join(d, "repo"), { git: fakeGit({ ...scenario, top: "" }, []) });
    expect(none.problems).toEqual([expect.stringMatching(/not in a git repository/)]);
    expect(httpsOf("git@github.com:a/b.git")).toBe("https://github.com/a/b.git");
    expect(httpsOf("https://user:pw@github.com/a/b")).toBeUndefined();
    expect(httpsOf("http://github.com/a/b")).toBeUndefined();
  });
  it("as a program, with a fake git: only read-only git commands, nothing sent", async () => {
    const d = tmp();
    await alta(["world", "new", "mission", join(d, "repo")]);
    const log = join(d, "calls.jsonl");
    const r = spawnSync(process.execPath, [join(ROOT, "tools/cli/bin/alta.mjs"), "publish", ".", "--json"], {
      cwd: join(d, "repo"), encoding: "utf8",
      env: { ...process.env, ALTA_GIT: join(FIX, "fake-git.mjs"), FAKE_LOG: log, FAKE_GIT_SCENARIO: JSON.stringify({ ...scenario, top: join(d, "repo"), url: "https://example.org/x/y" }) },
    });
    const out = JSON.parse(r.stdout);
    expect(out.ok).toBe(true);
    expect(out.sent).toBe(false);
    expect(out.source.git).toBe("https://example.org/x/y");
    const calls = readFileSync(log, "utf8").trim().split("\n").map(l => JSON.parse(l).argv[0]);
    expect(new Set(calls)).toEqual(new Set(["rev-parse", "status", "describe", "branch", "remote", "ls-files"]));
  }, 60000);
});

describe("alta schemas", () => {
  it("--check says the committed schemas are up to date", async () => {
    const r = await alta(["schemas", "--check"]);
    expect(r.code, r.out).toBe(0);
  });
  it("writes them where asked", async () => {
    const d = tmp();
    expect((await alta(["schemas", "--out", d])).code).toBe(0);
    expect(readdirSync(d)).toContain("alta.quests.schema.json");
  });
});

describe("alta world dev picks a free port", () => {
  it("a taken port is skipped, and said taken", async () => {
    const busy = net.createServer();
    await new Promise<void>(r => busy.listen(0, "127.0.0.1", () => r()));
    const port = (busy.address() as net.AddressInfo).port;
    try {
      expect(await portFree(port)).toBe(false);
      const p = await freePort(port, port + 10);
      expect(p).toBeGreaterThan(port);
    } finally { busy.close(); }
  });
});

describe("alta.game/0.3 for authors", () => {
  it("alta world new quest-pack writes a 0.3 pack with a step that does it: inputs, run, check; a mission is 0.3 too", async () => {
    const d = tmp();
    expect((await alta(["world", "new", "quest-pack", "my-pack"], d)).code).toBe(0);
    const pack = JSON.parse(readFileSync(join(d, "my-pack", "quests.json"), "utf8"));
    expect(pack.schema).toBe("alta.quests/0.3");
    const steps = pack.quests.flatMap((q: { steps: unknown[] }) => q.steps);
    expect(steps).toContainEqual(expect.objectContaining({ kind: "action", inputs: [expect.objectContaining({ id: "name", kind: "text" })], run: { do: "agent.render-main", args: { name: { input: "name" } } }, check: { type: "identity" } }));
    for (const s of steps.filter((s: { kind: string }) => s.kind === "manual")) expect(s.human).toBeTruthy();
    expect((await alta(["world", "new", "mission", "my-mission"], d)).code).toBe(0);
    expect(JSON.parse(readFileSync(join(d, "my-mission", "mission.json"), "utf8")).schema).toBe("alta.quests/0.3");
    expect((await alta(["check", "my-pack", "my-mission"], d)).code).toBe(0);
  });

  it("alta check says which case a 0.3 rule is, where it is, and what the file can say instead", async () => {
    const d = tmp();
    await alta(["world", "new", "quest-pack", "my-pack"], d);
    const file = join(d, "my-pack", "quests.json");
    const doc = JSON.parse(readFileSync(file, "utf8"));
    doc.quests[0].steps[2].run.args.name = { input: "nme" };
    writeFileSync(file, JSON.stringify(doc, null, 2));
    const r = await alta(["check", "my-pack"], d);
    expect(r.code).toBe(1);
    expect(r.out).toContain("[step.input-ref]");
    expect(r.out).toContain("       in: step name of core.my-pack.welcome\n       detail: run.args.name: unknown input nme\n       hint: this step's inputs: name (text)\n       fix: ");
    expect(r.out).toContain("docs: https://docs.altasystem.ai/reference/errors#step-input-ref");
    const j = JSON.parse((await alta(["check", "my-pack", "--json"], d)).out);
    expect(j.files[0].problems[0].context).toEqual({ where: "step name of core.my-pack.welcome", detail: "run.args.name: unknown input nme", hint: "this step's inputs: name (text)" });
  });

  it("alta help --json: every command with its examples and page, the standards it reads, the MCP", async () => {
    const h = JSON.parse((await alta(["help", "--json"])).out);
    expect(h.schema).toBe("alta.help/1");
    expect(h.commands.map((c: { verb: string }) => c.verb)).toEqual(["chart", "lint", "package", "template", "install", "upgrade", "rollback", "uninstall", "status", "repo", "search", "pull", "verify", "attest", "repairs", "flow", "space", "system", "project", "knowledge", "decisions", "alerts", "agreements", "runtime", "publish", "schemas", "telemetry", "mcp", "world new", "world dev", "world template"]);
    for (const c of h.commands) {
      expect(c.examples.length, c.verb).toBeGreaterThan(0);
      expect(c.docs, c.verb).toMatch(c.space === "world" ? /^https:\/\/docs\.altasystem\.ai\/world\/reference\/cli\/world-/ : /^https:\/\/docs\.altasystem\.ai\/reference\/(cli|mcp)\//);
    }
    expect(h.standards).toContainEqual({ kind: "quests", schemas: ["alta.quests/0.2", "alta.quests/0.3"], current: "alta.quests/0.3", space: "world" });
    expect(h.standards).toContainEqual({ kind: "chart", schemas: ["alta.chart/0.2"], current: "alta.chart/0.2" });
    expect(h.reserved).toEqual([]);
    expect((await alta(["help"])).out).toContain("alta.chart/0.2");
  });

  it("alta help <command>, alta <command> --help and -h: its arguments, options and examples, exit 0, nothing run", async () => {
    const by = await alta(["help", "package"]);
    expect(by.code).toBe(0);
    for (const x of ["alta package <dir>", "Arguments:", "--public", "Examples:", "/reference/cli/package"]) expect(by.out).toContain(x);
    expect((await alta(["package", "--help"])).out).toBe(by.out);
    expect((await alta(["pack", ".", "-h"])).out).toBe(by.out);
    expect((await alta(["lint", "--help"])).out).not.toContain("--game");   // an app's option: in the app's own help
    expect((await alta(["world", "new", "--help"])).out).toContain("alta world new <genre> <dir>");
    expect((await alta(["help", "world"])).out).toContain("alta world template");
    expect((await alta(["help", "mcp"])).out).toContain("alta mcp --author");
    expect(await alta(["mcp", "--help"])).toMatchObject({ code: 0, out: (await alta(["help", "mcp"])).out });
    expect((await alta(["help", "nope"])).code).toBe(2);
    // Every command has a help that names each of its options.
    for (const c of COMMANDS) { const h = (await alta(["help", c.verb])).out; for (const o of c.options.filter(x => !x.space || x.space === "protocol")) expect(h, c.verb).toContain(`--${o.name}`); }
  });
});

describe("parseArgs", () => {
  it("keeps every `=` after the first one in --name=value", () => {
    expect(parseArgs(["--bind=mind=claude", "--json"], ["json"])).toEqual({ pos: [], opt: { bind: "mind=claude", json: true } });
    expect(parseArgs(["x", "--values=a=b.json"], [])).toEqual({ pos: ["x"], opt: { values: "a=b.json" } });
    expect(parseArgs(["--title="], [])).toEqual({ pos: [], opt: { title: "" } });
  });
});
