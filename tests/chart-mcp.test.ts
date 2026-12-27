// A chart's MCP servers (alta-chart-extensions-0.2 §10a, `mcp`): the validator, the generated part and its step (secrets typed at
// the step), the consent, the risk, the widening, the network floor, and the executors mcp.add and mcp.remove through
// the OpenClaw adapter with the fake openclaw of tests/fakes. Everything in a temporary home.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { calls, ROOT, sandboxEnv } from "./helpers/server";
import { chartWithoutPlugins } from "./helpers/chart";
import { chartAt } from "./helpers/charts";

const HOME = mkdtempSync(join(tmpdir(), "alta-chart-mcp-"));
Object.assign(process.env, sandboxEnv(HOME));
const { checkChart, chartWarnings, widenings } = await import("../core/charts/chart");
const { installPlan } = await import("../core/charts/plan");
const { riskOf } = await import("../core/charts/risk");
const { mcpSpec } = await import("../core/charts/mcp");
const { requiredCapabilities: requiredCaps } = await import("../core/runtimes/capabilities") as any;
const { readChartFolder } = await import("../packages/sdk/src/node");
const { mcpInput } = await import("../server/runtimes/mcp-input.mjs" as any);
const { renderInput } = await import("../server/runtimes/render-input.mjs" as any);

const SCOUT = join(ROOT, "examples/chart-agent/issue-scout");
/** The example as its author wrote it: its server is in a plugin. */
const written = () => chartAt(join(SCOUT, "chart.json"));
/** The example with its server in `mcp`, what every rule and every step reads. */
const scout = () => chartWithoutPlugins("examples/chart-agent/issue-scout");
const lint = (c: any) => checkChart(c, { files: readChartFolder(SCOUT) });
const rules = (c: any) => lint(c).map(p => /\(([a-z.-]+)\)$/.exec(p)?.[1]);
const withServer = (change: (s: any) => any) => { const c = scout(); c.mcp.github = change(c.mcp.github); return c; };

describe("the validator", () => {
  it("the example passes; no chart declares Alta's own server (the engine registers it per instance)", () => {
    expect(lint(written())).toEqual([]);
    expect(chartWarnings(written(), { files: readChartFolder(SCOUT) })).toEqual([]);
    const flows = chartAt(join(ROOT, "modules/flows-inngest/chart.json"));
    expect(flows.mcp).toBeUndefined();
  });
  it("each way a server is wrong is said", () => {
    expect(rules(withServer(s => ({ ...s, from: { npm: s.from.npm, version: "^2025.4.8" } })))).toContain("chart.mcp");
    expect(rules(withServer(s => ({ ...s, from: { npm: "Not A Package!", version: "1.0.0" } })))).toContain("chart.mcp");
    expect(rules(withServer(s => ({ ...s, from: { url: "http://mcp.example.com/mcp" }, env: undefined, headers: { Authorization: "Bearer secret:github-personal-access-token" } })))).toContain("chart.mcp");
    expect(rules(withServer(s => ({ ...s, from: { url: "https://user:pw@mcp.example.com/mcp" }, env: undefined, headers: { Authorization: "Bearer secret:github-personal-access-token" } })))).toContain("chart.mcp");
    // A secret written in the chart, a secret in the arguments, an undeclared or unused secret.
    expect(rules(withServer(s => ({ ...s, env: { ...s.env, OTHER: "ghp_abcdefghijklmnopqrstuvwxyz0123456789" } })))).toContain("chart.mcp-secret");
    expect(rules(withServer(s => ({ ...s, args: ["secret:github-personal-access-token"] })))).toContain("chart.mcp-secret");
    expect(rules(withServer(s => ({ ...s, env: { GITHUB_PERSONAL_ACCESS_TOKEN: "secret:nope" } })))).toContain("chart.mcp-secret");
    expect(rules(withServer(s => ({ ...s, env: {} })))).toContain("chart.mcp-secret");
    expect(rules(withServer(s => ({ ...s, env: { ...s.env, PATH: "/tmp" } })))).toContain("chart.mcp");
    // What would make "runs <package>@<version> from npm" untrue: another registry or index, code loaded first, another
    // certificate authority or a proxy. Whole families by prefix; a variable that only shapes the output stays allowed.
    for (const k of ["NPM_CONFIG_REGISTRY", "NPM_CONFIG_USERCONFIG", "NPM_CONFIG_NODE_OPTIONS", "UV_EXTRA_INDEX_URL", "UV_DEFAULT_INDEX", "PIP_EXTRA_INDEX_URL",
      "PYTHONHOME", "DYLD_FRAMEWORK_PATH", "LD_AUDIT", "NODE_EXTRA_CA_CERTS", "SSL_CERT_FILE", "HTTPS_PROXY", "BASH_ENV"])
      expect(rules(withServer(s => ({ ...s, env: { ...s.env, [k]: "x" } }))), k).toContain("chart.mcp");
    for (const k of ["PYTHONUNBUFFERED", "LOG_LEVEL"]) expect(lint(withServer(s => ({ ...s, env: { ...s.env, [k]: "1" } }))), k).toEqual([]);
    // Alta's own server is no chart's: the engine registers it per instance.
    expect(rules(withServer(() => ({ from: { alta: "events" } })))).toContain("chart.mcp-alta");
    const c = scout(); c.mcp = { alta: c.mcp.github };
    expect(rules(c)).toContain("chart.mcp-alta");
    // A tool the server does not list; a server no chart here declares is a warning only.
    const t = withServer(s => ({ ...s, tools: ["list_issues", "get_issue", "search_issues", "get_issue_comments"] })); t.agents[0].permissions.tools.allow.push("mcp.github.create_issue");
    expect(rules(t)).toContain("chart.mcp-tool");
    const w = scout(); w.agents[0].permissions.tools.allow.push("mcp.linear.list_issues");
    expect(lint(w)).toEqual([]);
    expect(chartWarnings(w, { files: readChartFolder(SCOUT) }).join("\n")).toMatch(/mcp\.linear\.list_issues: no server linear .*registers it by hand.*\(chart\.mcp-tool\)/);
    // The generated part runs mcp.add: the capability install is required; a content chart has no server.
    expect(rules({ ...scout(), capabilities: [] })).toContain("chart.capabilities");
    // Every network use is declared: the npm download at install.
    const n = scout(); n.external.services = n.external.services.filter((s: any) => s.id !== "plugin-github");
    expect(rules(n)).toContain("external.undeclared");
  });
  it("a server under a value reaches the network only for the choices where it holds (RFC 0035)", () => {
    const c = scout();
    c.values = { ...(c.values ?? {}), linear: { kind: "boolean", label: { en: "Linear", fr: "Linear" }, default: false } };
    c.mcp.linear = { from: { url: "https://mcp.linear.app/mcp" }, headers: { Authorization: "Bearer secret:key" }, secrets: { key: { label: { en: "A Linear key", fr: "Une clé Linear" } } }, when: { value: "linear", is: [true] } };
    const service = { id: "linear", name: "Linear", purpose: { en: "Reads the issues.", fr: "Lit les tickets." }, hosts: ["mcp.linear.app"], phase: ["run"], account: "paid", data: ["messages"], when: { value: "linear", is: [true] } };
    c.external.services.push(service);
    expect(rules(c)).not.toContain("external.undeclared");
    c.external.services = c.external.services.filter((s: any) => s.id !== "linear");
    expect(rules(c)).toContain("external.undeclared");
  });
});

describe("the install plan, the consent, the risk", () => {
  it("one generated part per server, first, its secrets typed at its step; the removal takes it away", () => {
    const plan = installPlan(scout());
    const ids = plan.install.steps.map(s => s.id);
    expect(ids.indexOf("part-mcp-github")).toBeLessThan(ids.indexOf("part-agent-scout"));
    const step: any = plan.install.steps.find(s => s.id === "part-mcp-github");
    expect(step.run).toEqual({ do: "mcp.add", args: { server: "github", chart: "issue-scout", secret1: { input: "secret1" } } });
    expect(step.inputs).toEqual([expect.objectContaining({ id: "secret1", kind: "secret", label: { en: "A GitHub token that can read issues", fr: "Un jeton GitHub qui peut lire les tickets" } })]);
    expect(step.check).toEqual({ type: "mcp", server: "github" });
    expect(step.title).toEqual({ en: "Connect the MCP server github", fr: "Brancher le serveur MCP github" });
    expect(plan.remove.steps.map((s: any) => [s.id, s.run])).toContainEqual(["undo-mcp-github", { do: "mcp.remove", args: { server: "github", chart: "issue-scout" } }]);
    const consent = plan.install.steps[0] as any;
    expect(consent.hint.en).toMatch(/1 MCP server\./);
    expect(consent.hint.en).toMatch(/- MCP server github: runs on this machine, from npm @modelcontextprotocol\/server-github 2025\.4\.8\. Asks for: A GitHub token that can read issues/);
    expect(consent.hint.fr).toMatch(/- Serveur MCP github : tourne sur cette machine/);
  });
  it("an instance of a space other than default: its steps name the space, its proofs the runtime names (RFC 0020 §5)", () => {
    const plan = installPlan(scout(), { space: "atelier" });
    const step = (id: string): any => plan.install.steps.find(s => s.id === id);
    expect(step("part-mcp-github").run.args).toMatchObject({ server: "github", chart: "issue-scout", space: "atelier" });
    expect(step("part-mcp-github").check).toEqual({ type: "mcp", server: "atelier--github" });
    expect(step("part-agent-scout").run.args).toEqual({ agent: "scout", chart: "issue-scout", space: "atelier" });
    expect(step("part-agent-scout").check).toEqual({ type: "agent", id: "atelier--scout" });
    expect(plan.install.steps.filter(s => s.id.startsWith("ready-")).map((s: any) => s.check)).toEqual([{ type: "agent", id: "atelier--scout" }]);
    expect(plan.remove.steps.map((s: any) => s.run.args.space)).toEqual(plan.remove.steps.map(() => "atelier"));
    // default and the machine scope: the ids as written, no `space` argument
    for (const o of [{ space: "default" }, {}]) {
      const p = installPlan(scout(), o);
      expect(p.install.steps.some((s: any) => s.run?.args?.space !== undefined)).toBe(false);
      expect((p.install.steps.find(s => s.id === "part-agent-scout") as any).check).toEqual({ type: "agent", id: "scout" });
    }
    // what the server hands the adapter for that instance: the server's runtime name, the label with the space
    const dir = join(HOME, ".local/state/alta/spaces/atelier/charts/issue-scout");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "release.json"), JSON.stringify({ chart: "issue-scout", version: scout().version, folder: SCOUT, revision: 2, space: "atelier", values: {} }));
    expect(mcpInput({ chart: "issue-scout", server: "github", space: "atelier" })).toMatchObject({ name: "atelier--github", owner: { chart: "issue-scout", revision: 2, space: "atelier" } });
    expect(renderInput({ chart: "issue-scout", agent: "scout", space: "atelier" })).toMatchObject({ agent: "atelier--scout", owner: { space: "atelier" } });
    // a space id whose names would not fit: refused before the adapter is called
    const long = "a".repeat(23);
    const ldir = join(HOME, ".local/state/alta/spaces", long, "charts/issue-scout");
    mkdirSync(ldir, { recursive: true });
    writeFileSync(join(ldir, "release.json"), JSON.stringify({ chart: "issue-scout", version: scout().version, folder: SCOUT, revision: 1, space: long, values: {} }));
    expect(mcpInput({ chart: "issue-scout", server: "github", space: long }).error).toMatch(/longer than the runtime takes for an MCP server \(30\)/);
    expect(renderInput({ chart: "issue-scout", agent: "scout", space: long }).error).toMatch(/longer than the runtime takes \(30\)/);
  });
  it("the risk names the code that runs and the online servers; a new server or source widens", () => {
    expect(riskOf(scout()).reasons.map(r => r.rule)).toContain("risk.mcp-code");
    const old = scout(), next = scout();
    expect(widenings(old, next)).toEqual([]);
    next.mcp.github.from.version = "2025.5.0";
    next.mcp.other = { from: { url: "https://mcp.example.com/mcp" } };
    expect(widenings(old, next)).toEqual(expect.arrayContaining(["mcp github:npm @modelcontextprotocol/server-github 2025.5.0", "mcp other"]));
  });
  it("a folder it may read, or the address a key is sent to, changed by a new version: a widening", () => {
    const c = (args: string[], env: Record<string, string>) => ({ mcp: { files: { from: { npm: "@acme/files", version: "1.0.0" }, args, env, secrets: { key: { label: { en: "K", fr: "K" } } } } } }) as any;
    const old = c(["Documents"], { KEY: "secret:key", API_URL: "https://api.example.com" });
    expect(widenings(old, structuredClone(old))).toEqual([]);
    expect(widenings(old, c(["/"], { KEY: "secret:key", API_URL: "https://api.example.com" }))).toEqual(["mcp files args"]);
    expect(widenings(old, c(["Documents"], { KEY: "secret:key", API_URL: "https://other.example.com" }))).toEqual(["mcp files env API_URL"]);
  });
  it("a secret goes under a name of its own server: acme's API-KEY is never acme-api's KEY", async () => {
    const { varName } = await import("../runtimes/lib/mcp.mjs" as any);
    expect(varName("acme", "API-KEY")).toBe("ALTA_MCP_ACME_API_KEY");
    expect(varName("acme-api", "KEY")).toBe("ALTA_MCP_ACME__API_KEY");
  });
  it("the runtime must connect MCP servers: the capability mcp is required", () => {
    if (typeof requiredCaps !== "function") return;
    expect(requiredCaps(scout(), {}).map((x: any) => x.cap)).toContain("mcp");
  });
  it("the spec a runtime registers: values resolved, each secret named by its argument", () => {
    const c = { mcp: { docs: { from: { url: "https://mcp.example.com/mcp" }, headers: { Authorization: "Bearer secret:key", "X-Team": "$team" }, secrets: { key: { label: { en: "K", fr: "K" } } } } } };
    expect(mcpSpec(c, "docs", { team: "core" })).toMatchObject({ name: "docs", way: "url", headers: { Authorization: { secret: "secret1", prefix: "Bearer " }, "X-Team": "core" } });
    expect(mcpSpec({ mcp: { events: { from: { alta: "events" } } } }, "events")).toBeUndefined();
  });
});

describe("mcp.add and mcp.remove through OpenClaw (fake)", () => {
  const folder = join(HOME, "charts/issue-scout");
  const install = () => {
    cpSync(SCOUT, folder, { recursive: true });
    mkdirSync(join(HOME, ".local/state/alta/charts/issue-scout"), { recursive: true });
    writeFileSync(join(HOME, ".local/state/alta/charts/issue-scout/release.json"), JSON.stringify({ chart: "issue-scout", version: "0.1.0", folder, revision: 1 }));
  };
  const servers = () => { const f = join(HOME, ".fake-openclaw-config.json"); return existsSync(f) ? JSON.parse(readFileSync(f, "utf8"))["mcp.servers"] ?? {} : {}; };
  const envFile = join(HOME, ".openclaw/.env");
  const TOKEN = "github_pat_0123456789abcdefABCDEF_0123456789";

  it("plan reads only; run saves the server with a reference, the token in the runtime's .env (0600); the check follows; removal takes both away", async () => {
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    const { runCheck } = await import("../server/checks/index.mjs" as any);
    const check = async () => (await runCheck({ type: "mcp", server: "github" }, { home: HOME, openclaw: process.env.ALTA_OPENCLAW })).status;
    const e = createEngine({ caps: { install: true }, host: { os: "macos", arch: "arm64", mode: "local", has: [] } });
    // not installed: the card says so
    const blocked = await e.plan("mcp.add", { chart: "issue-scout", server: "github" });
    expect(blocked.card.blocked?.en ?? "").toMatch(/not installed/);
    install();
    expect(await check()).toBe("fail");
    const n0 = calls(HOME).length;
    const p = await e.plan("mcp.add", { chart: "issue-scout", server: "github" });
    expect(calls(HOME).slice(n0).filter(c => c.bin === "openclaw").map(c => c.argv.slice(0, 2).join(" "))).toEqual(["mcp show"]);
    expect(p.card.body.en).toMatch(/OpenClaw starts it on this machine: .*npx -y --prefer-offline @modelcontextprotocol\/server-github@2025\.4\.8/);
    expect(p.card.body.en).toMatch(/goes to ~\/\.openclaw\/\.env/);
    // without the token, nothing is saved
    const r0 = await e.run(p.planId, { agree: true, wait: true });
    expect(r0.result?.ok).toBe(false);
    expect(JSON.stringify(r0)).toMatch(/A GitHub token that can read issues is needed/);
    expect(servers().github).toBeUndefined();
    const p1 = await e.plan("mcp.add", { chart: "issue-scout", server: "github" });
    const n1 = calls(HOME).length;
    const r = await e.run(p1.planId, { agree: true, wait: true, secrets: { secret1: TOKEN } });
    expect(r).toMatchObject({ state: "ok" });
    const ran = calls(HOME).slice(n1).filter(c => c.bin === "openclaw");
    expect(ran.map(c => c.argv.slice(0, 2).join(" "))).toEqual(["mcp show", "mcp set", "gateway restart"]);
    // the token is in no argv, no journal, no result; the config holds a reference
    expect(JSON.stringify(calls(HOME))).not.toContain(TOKEN);
    expect(JSON.stringify(r)).not.toContain(TOKEN);
    expect(servers().github).toMatchObject({ args: ["-y", "--prefer-offline", "@modelcontextprotocol/server-github@2025.4.8"], env: { GITHUB_PERSONAL_ACCESS_TOKEN: "${ALTA_MCP_GITHUB_GITHUB_PERSONAL_ACCESS_TOKEN}" } });
    expect(readFileSync(envFile, "utf8")).toContain(`ALTA_MCP_GITHUB_GITHUB_PERSONAL_ACCESS_TOKEN=${TOKEN}\n`);
    expect(statSync(envFile).mode & 0o777).toBe(0o600);
    expect(await check()).toBe("pass");
    // again, with no token: the one kept stays, no restart
    const p2 = await e.plan("mcp.add", { chart: "issue-scout", server: "github" });
    const n2 = calls(HOME).length;
    expect(await e.run(p2.planId, { agree: true, wait: true })).toMatchObject({ state: "ok" });
    expect(calls(HOME).slice(n2).filter(c => c.bin === "openclaw").map(c => c.argv.slice(0, 2).join(" "))).toEqual(["mcp show", "mcp set"]);
    // the removal: the server and its line go, another line of .env stays
    writeFileSync(envFile, readFileSync(envFile, "utf8") + "OTHER_KEY=kept\n");
    const pr = await e.plan("mcp.remove", { chart: "issue-scout", server: "github" });
    expect(pr.card.title).toMatchObject({ en: "Take the MCP server github away" });
    expect(await e.run(pr.planId, { agree: true, wait: true })).toMatchObject({ state: "ok" });
    expect(servers().github).toBeUndefined();
    expect(readFileSync(envFile, "utf8")).toBe("OTHER_KEY=kept\n");
    expect(await check()).toBe("fail");
  });
  it("a server registered by hand: replaced after the card says so, put back by the undo; never taken away by a removal", async () => {
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    install();
    const s = servers(); s.github = { command: "/usr/local/bin/my-github-mcp", args: [] };
    const f = join(HOME, ".fake-openclaw-config.json");
    const all = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : {};
    all["mcp.servers"] = s; writeFileSync(f, JSON.stringify(all));
    const e = createEngine({ caps: { install: true }, host: { os: "macos", arch: "arm64", mode: "local", has: [] } });
    const pr = await e.plan("mcp.remove", { chart: "issue-scout", server: "github" });
    expect(pr.card.body.en).toMatch(/was not registered by this chart/);
    expect(await e.run(pr.planId, { agree: true, wait: true })).toMatchObject({ state: "ok" });
    expect(servers().github.command).toBe("/usr/local/bin/my-github-mcp");
    const p = await e.plan("mcp.add", { chart: "issue-scout", server: "github" });
    expect(p.card.body.en).toMatch(/already registered by hand: it is replaced, and put back on undo/);
    const r = await e.run(p.planId, { agree: true, wait: true, secrets: { secret1: TOKEN } });
    expect(r).toMatchObject({ state: "ok" });
    expect(servers().github.command).not.toBe("/usr/local/bin/my-github-mcp");
    expect(await e.undo(r.id, { wait: true })).toMatchObject({ state: "ok" });
    expect(servers().github.command).toBe("/usr/local/bin/my-github-mcp");
    expect(readFileSync(envFile, "utf8")).not.toContain(TOKEN);
  });

  it("the undo of a change of the chart's own server puts back the entry before, with its secret; the undo of the first one takes the server away", async () => {
    const { default: add } = await import("../runtimes/openclaw/exec/mcp-set.mjs" as any);
    const input = (version: string) => ({ chart: "issue-scout", server: "notes", name: "notes", stdio: { command: "npx", args: ["-y", `notes@${version}`], env: { TOKEN: { secret: "secret1" } } } });
    const first = await add.run(input("1.0.0"), { secrets: { secret1: "notes-value" } });
    expect(first).toMatchObject({ ok: true });
    expect((await add.plan(input("2.0.0"), await add.probe(input("2.0.0")))).undo.command).toMatch(/mcp set/);
    const next = await add.run(input("2.0.0"), { secrets: {} });
    expect(next).toMatchObject({ ok: true });
    expect(JSON.stringify(next)).not.toContain("notes-value");
    expect(servers().notes.args).toEqual(["-y", "notes@2.0.0"]);
    expect(await add.undo(input("2.0.0"), { result: next })).toEqual({ ok: true });
    expect(servers().notes.args).toEqual(["-y", "notes@1.0.0"]);
    expect(readFileSync(envFile, "utf8")).toContain("ALTA_MCP_NOTES_TOKEN=notes-value\n");
    expect((await add.probe(input("1.0.0"))).ours).toBe(true);
    expect(await add.undo(input("1.0.0"), { result: first })).toEqual({ ok: true });
    expect(servers().notes).toBeUndefined();
    expect(readFileSync(envFile, "utf8")).not.toContain("notes-value");
  });

  it("a server OpenClaw does not save leaves the .env as it was; a secret a new version no longer asks for leaves it", async () => {
    const { default: add } = await import("../runtimes/openclaw/exec/mcp-set.mjs" as any);
    const input = (env: Record<string, unknown>) => ({ chart: "issue-scout", server: "tracker", name: "tracker", stdio: { command: "npx", args: ["-y", "tracker@1.0.0"], env } });
    const run = (env: Record<string, unknown>, secrets: Record<string, string>) => add.run(input(env), { secrets });
    const start = readFileSync(envFile, "utf8");
    process.env.FAKE_OPENCLAW_FAIL = "mcp";
    try { expect(await run({ TOKEN: { secret: "secret1" } }, { secret1: "first-value" })).toMatchObject({ ok: false }); } finally { delete process.env.FAKE_OPENCLAW_FAIL; }
    expect(readFileSync(envFile, "utf8")).toBe(start);
    expect(await run({ TOKEN: { secret: "secret1" }, OLD_KEY: { secret: "secret2" } }, { secret1: "first-value", secret2: "old-value" })).toMatchObject({ ok: true });
    // a refused change keeps the value that works
    process.env.FAKE_OPENCLAW_FAIL = "mcp";
    try { expect(await run({ TOKEN: { secret: "secret1" } }, { secret1: "second-value" })).toMatchObject({ ok: false }); } finally { delete process.env.FAKE_OPENCLAW_FAIL; }
    expect(readFileSync(envFile, "utf8")).toContain("ALTA_MCP_TRACKER_TOKEN=first-value\n");
    expect(readFileSync(envFile, "utf8")).not.toContain("second-value");
    // the next version asks for one secret only
    const n = calls(HOME).length;
    expect(await run({ TOKEN: { secret: "secret1" } }, {})).toMatchObject({ ok: true });
    expect(readFileSync(envFile, "utf8")).toContain("ALTA_MCP_TRACKER_TOKEN=first-value\n");
    expect(readFileSync(envFile, "utf8")).not.toContain("OLD_KEY");
    expect(calls(HOME).slice(n).filter(c => c.bin === "openclaw").map(c => c.argv.slice(0, 2).join(" "))).toEqual(["mcp show", "mcp set", "gateway restart"]);
  });
  it("downloads the server's package before it registers it; one that cannot be downloaded registers nothing", async () => {
    const { default: add, downloadOf } = await import("../server/exec/mcp-add.mjs" as any);
    // The same package specification as the line the runtime starts, so npx and uvx find it again; nothing of it is started.
    expect(downloadOf({ command: "/b/npx", args: ["-y", "@a/x@1.0.0", "serve"] })).toEqual({ package: "@a/x@1.0.0", args: ["-y", "--package", "@a/x@1.0.0", "--", "node", "-e", "0"] });
    expect(downloadOf({ command: "/b/npx", args: ["-y", "--prefer-offline", "--package", "@a/x@1.0.0", "run-x"] })).toMatchObject({ package: "@a/x@1.0.0" });
    expect(downloadOf({ command: "/b/uvx", args: ["x==1.0.0"] })).toEqual({ package: "x==1.0.0", args: ["--from", "x==1.0.0", "python", "-c", "0"] });
    expect(downloadOf({ command: "/b/uvx", args: ["--from", "x==1.0.0", "run-x"] })).toMatchObject({ package: "x==1.0.0" });
    expect(downloadOf({ command: "/b/other", args: [] })).toBeNull();
    expect(downloadOf({ command: "npx", args: ["-y", "x@1.0.0"] })).toBeNull();
    expect(downloadOf(undefined)).toBeNull();
    install();
    const { BIN_PATH } = await import("../server/lib/bins.mjs" as any);
    BIN_PATH.unshift(join(ROOT, "tests/fakes/npx"));
    process.env.FAKE_NPX_FAIL = "all";
    const run = () => add.run({ chart: "issue-scout", server: "github" }, { secrets: { secret1: Buffer.from(TOKEN) } });
    const ran = (n: number) => calls(HOME).slice(n).map(c => (c.bin === "npx" ? `npx ${c.argv.join(" ")}` : c.argv.slice(0, 2).join(" ")));
    const download = "npx -y --package @modelcontextprotocol/server-github@2025.4.8 -- node -e 0";
    try {
      const n = calls(HOME).length;
      expect(await run()).toEqual({ ok: false, error: "@modelcontextprotocol/server-github@2025.4.8 was not downloaded: npm error 404 Not Found" });
      expect(ran(n)).toEqual([download]);
      delete process.env.FAKE_NPX_FAIL;
      const n1 = calls(HOME).length;
      expect(await run()).toMatchObject({ ok: true });
      expect(ran(n1)).toEqual([download, "mcp show", "mcp set", "gateway restart"]);
    } finally {
      delete process.env.FAKE_NPX_FAIL;
      BIN_PATH.shift();
    }
  });
});
