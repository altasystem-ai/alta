// Runtimes (docs/standards/alta-runtime-0.1.md): the manifest and its rules, the capabilities a chart asks for
// (§5.2, row by row), what an install does when the runtime lacks one (§5.3, row by row), the choice of the runtime
// (§5.1), locality with the runtime (§5.4), and the chart rules that name runtimes (alta-chart §4b, §7, §9, §10, §13).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readChart } from "../packages/sdk/src/node";
import { describe, expect, it } from "vitest";
import { chartProblems } from "../core/charts/chart";
import { checkRuntime, PROFILE_ID, RUNTIME_CAPABILITIES, runtimeHome, type RuntimeManifest } from "../core/runtimes/runtime";
import { RUNTIME_IDS, RUNTIMES, runtimeBins, runtimeById, runtimeSettings } from "../core/runtimes/registry";
import * as T from "../core/runtimes/tools";
import * as J from "../runtimes/lib/tools.mjs";
import { execFileSync } from "node:child_process";
import { readdirSync, existsSync } from "node:fs";
import { degrade, NEVER_DEGRADE, requiredCapabilities } from "../core/runtimes/capabilities";
import { bindRuntime } from "../core/runtimes/select";
import { localityWith } from "../core/runtimes/locality";
import { EXECUTORS, CONFIG_PATHS } from "../core/runs/executors";
import { REF_HOSTS } from "../core/platform/platform";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const load = (p: string): any => chartAt(join(ROOT, p, "chart.json"));
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const errorsOf = (c: unknown) => chartProblems(c).filter(p => p.level !== "warning");
const rules = (c: unknown) => [...new Set(errorsOf(c).map(p => p.rule))];
const ids = (m: unknown) => [...new Set(checkRuntime(m).map(p => p.id))];

const MANIFEST = JSON.parse(readFileSync(join(ROOT, "runtimes", "openclaw", "runtime.json"), "utf8")) as RuntimeManifest;
const RT = MANIFEST.id;
/** A second, invented runtime: the levels a test needs, everything else from the first. */
const fake = (id: string, levels: Partial<Record<string, "native" | "assisted" | "none">> = {}, over: Partial<RuntimeManifest> = {}): RuntimeManifest => ({
  ...clone(MANIFEST), id, chart: `runtime-${id}`, title: { en: id.toUpperCase(), fr: id.toUpperCase() },
  capabilities: { ...MANIFEST.capabilities, ...levels } as RuntimeManifest["capabilities"], ...over,
});
const brief = () => load("examples/chart-agent/morning-brief");
const capsOf = (c: unknown, b?: Record<string, string>) => Object.fromEntries(requiredCapabilities(c, b).map(r => [r.cap, r.sources]));

describe("the manifest", () => {
  it("the registry's manifest is valid, every capability native, and survives a JSON round trip", () => {
    expect(checkRuntime(MANIFEST)).toEqual([]);
    expect(RUNTIMES.map(r => r.id)).toEqual(RUNTIME_IDS);
    expect(runtimeById(RT)).toEqual(MANIFEST);
    expect(JSON.parse(JSON.stringify(RUNTIMES[0]))).toEqual(RUNTIMES[0]);
    for (const c of RUNTIME_CAPABILITIES) expect(MANIFEST.capabilities[c], c).toBe("native");
    expect(MANIFEST.chart).toBe(`runtime-${RT}`);
    expect(MANIFEST.provides).toEqual({ mind: ["claude", "codex", "gemini", "antigravity", "local"], channel: ["telegram", "whatsapp", "slack", "discord", "inbox"], browser: ["agent-chrome", "vm-chromium", "owner-chrome"] });
    expect(MANIFEST.repairs).toContain("runtime.recover");
  });
  it("the validator's tool lists come from the Alta tools, never from a manifest", () => {
    expect(T.toolsFloor()).toEqual(["shell.session", "agent.spawn", "runtime.admin", "devices.use", "secrets.use", "computer.use", "phone.see", "phone.act"]);
    expect(T.netTools()).toEqual(["web.browse", "web.search", "web.fetch", "channel.send", "media.make", "phone.act"]);
    expect(T.multiTools()).toEqual(["agent.start", "agent.send", "agent.spawn", "agent.wait"]);
    expect(runtimeSettings(RT)).toEqual(["talk.provider", "talk.speechLocale", "update.channel", "update.checkOnStart"]);
    expect([...CONFIG_PATHS]).toEqual(runtimeSettings());
    expect(runtimeSettings("nope")).toEqual([]);
    expect(runtimeBins([MANIFEST])).toEqual(["~/.openclaw/bin"]);
  });
  it("each rule of checkRuntime", () => {
    const bad = (f: (m: any) => void) => { const m: any = clone(MANIFEST); f(m); return ids(m); };
    expect(ids(null)).toEqual(["runtime.schema"]);
    expect(bad(m => { m.schema = "alta.runtime/9"; })).toEqual(["runtime.schema"]);
    expect(bad(m => { m.title = { en: "x" }; })).toEqual(["runtime.schema"]);
    expect(bad(m => { m.id = "Bad Id"; })).toEqual(["runtime.id"]);
    expect(bad(m => { m.chart = "other"; })).toEqual(["runtime.id"]);
    expect(bad(m => { m.adapter = "1.0"; })).toEqual(["runtime.version"]);
    expect(bad(m => { m.runtime = "1.x"; })).toEqual(["runtime.version"]);
    expect(bad(m => { m.hosts = { platforms: [] }; })).toEqual(["runtime.hosts"]);
    expect(bad(m => { delete m.capabilities.schedule; })).toEqual(["runtime.capabilities"]);
    expect(bad(m => { m.capabilities.teleport = "native"; })).toEqual(["runtime.capabilities"]);
    expect(bad(m => { m.capabilities.schedule = "maybe"; })).toEqual(["runtime.capabilities"]);
    expect(bad(m => { m.provides.mind = ["telegram"]; })).toEqual(["runtime.provides"]);
    expect(bad(m => { m.provides.voice = []; })).toEqual(["runtime.provides"]);
    expect(bad(m => { m.repairs = ["gateway.recover"]; })).toEqual(["runtime.repairs"]);
    expect(bad(m => { m.tools.map.read = "read"; })).toEqual(["runtime.tools"]);
    expect(bad(m => { m.tools.map["fs.read"] = "Read File"; })).toEqual(["runtime.tools"]);
    expect(bad(m => { m.tools.map["fs.read"] = []; })).toEqual(["runtime.tools"]);
    expect(bad(m => { delete m.tools.map; })).toEqual(["runtime.tools"]);
    expect(bad(m => { m.tools.always = ["fs.read"]; })).toEqual(["runtime.tools"]);
    expect(bad(m => { m.tools.always = ["memory.use", "todo.use"]; })).toEqual([]);
    expect(bad(m => { m.tools.mcp = "mcp_{tool}"; })).toEqual(["runtime.tools"]);
    expect(bad(m => { m.tools.mcp = "{server} {tool}"; })).toEqual(["runtime.tools"]);
    expect(bad(m => { m.tools.mcp = "mcp_{server}_{tool}"; })).toEqual([]);
    expect(bad(m => { m.tools.map["mcp.gbrain.recall"] = "gbrain_recall"; })).toEqual([]);
    expect(bad(m => { m.bin = ["bin"]; })).toEqual(["runtime.schema"]);
    expect(bad(m => { m.bin = ["~/../x"]; })).toEqual(["runtime.schema"]);
    expect(bad(m => { m.bin = ["/opt/x/bin", "~/.x/bin"]; })).toEqual([]);
    expect(bad(m => { delete m.home; })).toEqual(["runtime.home"]);
    expect(bad(m => { m.home = ".openclaw"; })).toEqual(["runtime.home"]);
    expect(bad(m => { m.home = "~/../x"; })).toEqual(["runtime.home"]);
    expect(bad(m => { m.profile = "work"; })).toEqual(["runtime.home"]);
    expect(bad(m => { m.profile = { home: "~/.openclaw-work" }; })).toEqual(["runtime.home"]);
    expect(bad(m => { m.profile.env = "openclaw profile"; })).toEqual(["runtime.home"]);
    expect(bad(m => { m.profile.flag = "--profile"; })).toEqual(["runtime.unknown-key"]);
    expect(bad(m => { delete m.profile; })).toEqual([]);
    expect(bad(m => { m.color = "blue"; })).toEqual(["runtime.unknown-key"]);
    expect(bad(m => { m.tools.names = []; })).toEqual(["runtime.unknown-key"]);
  });
});

describe("where the runtime lives (§2.3): home and profile", () => {
  it("runtimeHome: the manifest's home, or a profile's, as the manifest writes it", () => {
    expect(MANIFEST.home).toBe("~/.openclaw");
    expect(runtimeHome(MANIFEST)).toEqual({ home: "~/.openclaw" });
    expect(runtimeHome(MANIFEST, "")).toEqual({ home: "~/.openclaw" });
    expect(runtimeHome(MANIFEST, "work")).toEqual({ home: "~/.openclaw-work", profile: "work", env: "OPENCLAW_PROFILE" });
    expect(runtimeHome(MANIFEST, "Work")).toBeNull();
    expect(runtimeHome(MANIFEST, "../x")).toBeNull();
    expect(runtimeHome({ home: "~/.hermes" }, "work")).toBeNull();
    expect(PROFILE_ID.test("a")).toBe(true);
  });
  it("every adapter of the registry says where it lives", () => {
    for (const m of RUNTIMES) expect(m.home, m.id).toMatch(/^~\/\.[a-z]/);
  });
});

describe("required capabilities (§5.2), row by row", () => {
  it("an agent: kept, with its tools enforced; its files", () => {
    const c = capsOf(brief());
    expect(c["agent.persistent"]).toEqual([{ at: "agents[0]", optional: false }]);
    expect(c["permissions.tools"]).toEqual([{ at: "agents[0]", optional: false }]);
    expect(c["agent.files"]).toEqual([{ at: "agents[0].files", optional: false }]);
    expect(capsOf({ kind: "team" })["agent.persistent"]).toEqual([{ at: "kind", optional: false }]);
  });
  it("skills: skills[], a package of type skill, a part skill.install", () => {
    expect(capsOf({ skills: [{ slug: "a", path: "skills/a" }] }).skills).toEqual([{ at: "skills", optional: false }]);
    expect(capsOf({ package: { type: "skill" } }).skills).toEqual([{ at: "package", optional: false }]);
    expect(capsOf({ parts: [{ id: "s", do: "skill.install" }] }).skills).toEqual([{ at: "parts[0]", optional: false }]);
  });
  it("an automation: schedule, optional when it is", () => {
    expect(capsOf(brief()).schedule).toEqual([{ at: "automations[0]", optional: false }]);
    expect(capsOf({ automations: [{ key: "a", optional: true }] }).schedule).toEqual([{ at: "automations[0]", optional: true }]);
  });
  it("multi-agent: two agents, or a tool that reaches another agent", () => {
    expect(capsOf(load("examples/chart-team/studio"))["multi-agent"]?.map(s => s.at)).toContain("agents");
    expect(capsOf({ agents: [{ id: "a", permissions: { tools: { allow: ["agent.send"], deny: [] } } }] })["multi-agent"]).toEqual([{ at: "agents[0].permissions.tools.allow", optional: false }]);
    expect(capsOf(brief())["multi-agent"]).toBeUndefined();
  });
  it("channel: a need (optional when it is), an agent's channel, a sign-in, an executor", () => {
    expect(capsOf(brief()).channel.map(s => s.at).sort()).toEqual(["agents[0].channel", "needs.channel"]);
    expect(capsOf({ needs: { channel: { optional: true } } }).channel).toEqual([{ at: "needs.channel", optional: true }]);
    expect(capsOf({ agents: [{ id: "a", channel: { kind: "none" } }] }).channel).toBeUndefined();
    expect(capsOf({ agents: [{ id: "a", channel: { kind: "telegram" } }] }).channel).toEqual([{ at: "agents[0].channel", optional: false }]);
    expect(capsOf({ signins: { tg: { use: "channel.connect", optional: true } } }).channel).toEqual([{ at: "signins.tg", optional: true }]);
    expect(capsOf({ parts: [{ id: "p", do: "channel.pair-approve" }] }).channel).toEqual([{ at: "parts[0]", optional: false }]);
  });
  it("browser: a browser need (optional when it is), an agent that allows the tool web.browse", () => {
    expect(capsOf({ needs: { browser: { optional: true } } }).browser).toEqual([{ at: "needs.browser", optional: true }]);
    expect(capsOf({ agents: [{ id: "a", permissions: { tools: { allow: ["web.browse"], deny: [] } } }] }).browser).toEqual([{ at: "agents[0].permissions.tools.allow", optional: false }]);
    expect(capsOf({ agents: [{ id: "a", permissions: { tools: { allow: ["fs.read"], deny: ["web.browse"] } } }] }).browser).toBeUndefined();
    // The morning brief reads a site with its browser need (alta-chart §4a).
    expect(capsOf(brief()).browser?.some(s => s.at.startsWith("needs."))).toBe(true);
  });
  it("exec.allowlist: an agent held to a list of programs", () => {
    expect(capsOf({ agents: [{ id: "a", permissions: { tools: { allow: [], deny: [] }, exec: { mode: "allowlist", allow: [] } } }] })["exec.allowlist"]).toEqual([{ at: "agents[0].permissions.exec", optional: false }]);
    expect(capsOf({ agents: [{ id: "a", permissions: { tools: { allow: [], deny: [] }, exec: { mode: "deny" } } }] })["exec.allowlist"]).toBeUndefined();
  });
  it("mind.choice: two minds, a pinned model, a pinned agent model", () => {
    expect(capsOf({ needs: { mind: {}, "mind-deep": {} } })["mind.choice"]?.length).toBe(2);
    expect(capsOf({ needs: { mind: { model: "anthropic/claude-sonnet-4-5" } } })["mind.choice"]).toEqual([{ at: "needs.mind.model", optional: false }]);
    expect(capsOf({ agents: [{ id: "a", model: { id: "anthropic/claude-sonnet-4-5" } }] })["mind.choice"]).toEqual([{ at: "agents[0].model", optional: false }]);
    expect(capsOf(brief())["mind.choice"]).toBeUndefined();
  });
  it("mind.local: a mind need bound to a local provider, or pinned to one", () => {
    expect(capsOf(brief(), { mind: "local" })["mind.local"]).toEqual([{ at: "needs.mind", optional: false }]);
    expect(capsOf(brief(), { mind: "claude" })["mind.local"]).toBeUndefined();
    expect(capsOf({ agents: [{ id: "a", model: { id: "ollama/qwen3:8b" } }] })["mind.local"]).toEqual([{ at: "agents[0].model", optional: false }]);
  });
  it("a data chart asks nothing", () => {
    expect(requiredCapabilities(load("examples/chart-data/evening-pack"))).toEqual([]);
  });
});

describe("degradation (§5.3), row by row", () => {
  const req = (cap: string, ...optional: boolean[]) => [{ cap: cap as never, sources: optional.map((o, i) => ({ at: `s${i}`, optional: o })) }];
  it("native: installed as written", () => {
    expect(degrade(req("schedule", false), MANIFEST)).toMatchObject({ state: "ok", caps: [{ cap: "schedule", level: "native", result: "native" }], leftOut: [], reasons: [] });
  });
  it("assisted: installed, the consent step says Alta does it", () => {
    const d = degrade(req("schedule", false), fake("aa", { schedule: "assisted" }));
    expect(d).toMatchObject({ state: "ok", caps: [{ result: "assisted" }], leftOut: [] });
    expect(d.reasons[0].en).toMatch(/done by Alta for AA/);
    expect(d.reasons[0].fr).toMatch(/fait par Alta pour AA/);
  });
  it("none, every source optional: installed without it (RuntimeDegraded)", () => {
    const d = degrade(req("schedule", true, true), fake("aa", { schedule: "none" }));
    expect(d).toMatchObject({ state: "degraded", caps: [{ result: "left-out" }], leftOut: ["s0", "s1"] });
    expect(d.reasons[0].en).toMatch(/^Installed without schedules/);
  });
  it("none, a source required: blocked (RuntimeLacks), with the sentence", () => {
    const d = degrade(req("schedule", true, false), fake("hermes", { schedule: "none" }));
    expect(d).toMatchObject({ state: "blocked", caps: [{ result: "blocked" }], leftOut: [] });
    expect(d.reasons[0]).toEqual({ en: "Needs schedules; HERMES cannot run them.", fr: "Il faut des horaires ; HERMES ne sait pas les lancer." });
  });
  it("permissions.tools and exec.allowlist never degrade, even optional", () => {
    expect(NEVER_DEGRADE).toEqual(["permissions.tools", "exec.allowlist"]);
    for (const cap of NEVER_DEGRADE) expect(degrade(req(cap, true), fake("aa", { [cap]: "none" })).state, cap).toBe("blocked");
  });
  it("a whole chart: the worst of its capabilities", () => {
    const c = brief();
    c.automations[0].optional = true;
    expect(degrade(requiredCapabilities(c), fake("aa", { schedule: "none" }))).toMatchObject({ state: "degraded", leftOut: ["automations[0]"] });
    expect(degrade(requiredCapabilities(c), fake("aa", { schedule: "none", "agent.files": "none" })).state).toBe("blocked");
  });
});

describe("choosing the runtime (§5.1)", () => {
  const aa = fake("aa"), bb = fake("bb"), noSched = fake("cc", { schedule: "none" });
  it("the machine's runtime is bound, no question", () => {
    expect(bindRuntime(brief(), { runtime: "bb" }, undefined, [aa, bb])).toMatchObject({ ok: true, id: "bb", degrade: { state: "ok" } });
    expect(bindRuntime(brief(), {}, REF_HOSTS.local)).toMatchObject({ ok: true, id: RT });
  });
  it("otherwise the chart's preference, then the registry's order", () => {
    expect(bindRuntime(brief(), {}, undefined, [aa, bb])).toMatchObject({ ok: true, id: "aa" });
    const c = brief(); c.needs.runtime = { prefer: ["bb"] };
    expect(bindRuntime(c, {}, undefined, [aa, bb])).toMatchObject({ ok: true, id: "bb" });
  });
  it("accept, the host and requires.runtime narrow the candidates", () => {
    const c = brief(); c.needs.runtime = { accept: ["bb"] };
    expect(bindRuntime(c, {}, undefined, [aa, bb])).toMatchObject({ ok: true, id: "bb" });
    expect(bindRuntime(c, {}, undefined, [aa])).toMatchObject({ ok: false, reason: "RuntimeMissing" });
    const macOnly = fake("mm", {}, { hosts: { platforms: [{ os: "macos" }], hosted: "no" } });
    expect(bindRuntime(brief(), {}, REF_HOSTS["hosted-free"], [macOnly])).toMatchObject({ ok: false, reason: "RuntimeMissing" });
    const v = brief(); v.requires = { runtime: { aa: ">=2.0.0" } };
    expect(bindRuntime(v, { versions: { aa: "1.5.0" } }, undefined, [aa, bb])).toMatchObject({ ok: true, id: "bb" });
    expect(bindRuntime(v, { versions: { aa: "2.1.0" } }, undefined, [aa, bb])).toMatchObject({ ok: true, id: "aa" });
  });
  it("a runtime that lacks a required capability: RuntimeLacks, the sentence names it", () => {
    const r = bindRuntime(brief(), {}, undefined, [noSched]);
    expect(r).toMatchObject({ ok: false, reason: "RuntimeLacks" });
    if (!r.ok) expect(r.why.en).toBe("Needs schedules; CC cannot run them.");
    expect(bindRuntime(brief(), { runtime: "cc" }, undefined, [aa, noSched])).toMatchObject({ ok: false, reason: "RuntimeLacks" });
    expect(bindRuntime(brief(), {}, undefined, [noSched, aa])).toMatchObject({ ok: true, id: "aa" });
  });
  it("an optional automation is left out on that runtime", () => {
    const c = brief(); c.automations[0].optional = true;
    expect(bindRuntime(c, {}, undefined, [noSched])).toMatchObject({ ok: true, id: "cc", degrade: { state: "degraded", leftOut: ["automations[0]"] } });
  });
  it("answers survive a JSON round trip", () => {
    const r = bindRuntime(brief(), {}, undefined, [noSched]);
    expect(JSON.parse(JSON.stringify(r))).toEqual(r);
  });
});

describe("locality with the runtime (§5.4)", () => {
  it("a local runtime keeps the chart's level and its bindings; a runtime with an online service of its own makes it cloud", () => {
    const c = brief();
    // The brief allows the tool message, which reaches the network: at best local-first.
    expect(localityWith(c, MANIFEST, { mind: "local", channel: "inbox" })).toBe("local-first");
    expect(localityWith(c, MANIFEST, { mind: "claude", channel: "inbox" })).toBe("cloud");
    expect(localityWith(c, { ...MANIFEST, local: false }, { mind: "local", channel: "inbox" })).toBe("cloud");
  });
});

describe("chart rules that name runtimes", () => {
  it("a valid chart may narrow its runtime and its version", () => {
    const c = brief();
    c.needs.runtime = { accept: [RT], prefer: [RT], why: { en: "x", fr: "x" }, reuse: "ask" };
    c.requires = { runtime: { [RT]: ">=2026.11.0" } };
    expect(errorsOf(c)).toEqual([]);
  });
  it("requires: no alias of a runtime's name; runtime ids of the registry, ranges", () => {
    const a = brief(); a.requires = { [RT]: ">=1.0.0" };
    expect(rules(a)).toEqual(["chart.unknown-key"]);
    const b = brief(); b.requires = { runtime: { nanobot: ">=1.0.0" } };
    expect(rules(b)).toEqual(["chart.runtime"]);
    const r = brief(); r.requires = { runtime: { [RT]: "1.x" } };
    expect(rules(r)).toEqual(["chart.range"]);
  });
  it("needs.runtime: its keys, a chart with agents, runtimes of the registry", () => {
    const a = brief(); a.needs.runtime = { features: ["x"] };
    expect(rules(a)).toEqual(["chart.need-runtime"]);
    const b = brief(); b.needs.runtime = { accept: ["nanobot"] };
    expect(rules(b)).toEqual(["chart.runtime"]);
    const d = load("examples/chart-data/evening-pack"); d.needs = { runtime: {} };
    expect(rules(d)).toContain("chart.need-runtime");
  });
  it("the field runtime: only on a runtime chart", () => {
    const a = brief(); a.runtime = RT;
    expect(rules(a)).toEqual(["chart.runtime"]);
  });
  it("automations: optional is true; a schedule, or the block of a runtime that starts it", () => {
    const a = brief(); a.automations[0].optional = false;
    expect(rules(a)).toEqual(["chart.automation"]);
    const b = brief(); delete b.automations[0].schedule;
    expect(rules(b)).toEqual(["chart.automation"]);
    const t = brief(); t.automations[0].schedule = { trigger: "automations/morning-brief.trigger.js" };
    expect(rules(t)).toEqual(["chart.automation"]);
  });
  it("automations: a message longer than what the agent is given is refused", () => {
    const of = (n: number) => [...new Set(chartProblems(brief(), { files: { "automations/morning-brief.message.md": { size: n, text: "x".repeat(n) } } }).map(p => p.rule))];
    expect(of(16001)).toContain("chart.automation");
    expect(of(16000)).not.toContain("chart.automation");
  });
  it("x-<runtime>: a runtime of the registry; trigger for Alta's charts only; optional or accepted alone", () => {
    const x = (c: any, block: unknown, origin = "alta") => { c.origin = origin; delete c.automations[0].schedule; c.automations[0][`x-${RT}`] = block; return c; };
    const files = { "automations/morning-brief.trigger.js": { size: 1, text: "x" } };
    // Optional: installed elsewhere without it.
    const ok = x(brief(), { trigger: "automations/morning-brief.trigger.js" }); ok.automations[0].optional = true;
    expect(rules(ok)).toEqual([]);
    // Not optional, the chart accepts every runtime: only valid when the registry has no other runtime.
    const only = x(brief(), { trigger: "automations/morning-brief.trigger.js" }); only.needs.runtime = { accept: [RT] };
    expect(rules(only)).toEqual([]);
    expect(chartProblems(ok, { files: { ...files } }).some(p => p.field.endsWith(`x-${RT}.trigger`))).toBe(false);
    expect(rules(x(brief(), { trigger: "automations/morning-brief.trigger.js" }, "community")).includes("chart.trigger-alta")).toBe(true);
    expect(rules(x(brief(), { trigger: "automations/other.trigger.js" }))).toContain("chart.automation");
    expect(rules(x(brief(), { script: "x" }))).toContain("chart.unknown-key");
    const unknown = brief(); unknown.automations[0]["x-nanobot"] = { trigger: "automations/morning-brief.trigger.js" };
    expect(rules(unknown)).toEqual(["chart.runtime-extension"]);
  });
  it("package skill: pinned by ref, version, sha256", () => {
    const base = JSON.parse(JSON.stringify(load("examples/chart-agent/morning-brief")));
    const sk = { ...base, kind: "skill", agents: undefined, automations: undefined, skills: [{ ref: "@acme/notes", version: "1.0.0", sha256: "a".repeat(64) }] };
    // Valid as a package; the download at install is an online service to declare (external.undeclared).
    const ok = errorsOf({ ...sk, package: { type: "skill", ref: "@acme/notes", version: "1.0.0", sha256: "a".repeat(64) } }).filter(p => p.field.startsWith("package"));
    expect(ok.map(p => p.rule)).toEqual(["external.undeclared"]);
    expect(errorsOf({ ...sk, package: { type: "skill", slug: "notes", version: "1.0.0", sha256: "a".repeat(64) } }).filter(p => p.field.startsWith("package") && p.rule !== "external.undeclared").map(p => p.rule)).toEqual(["chart.kind"]);
    expect(errorsOf({ ...sk, package: { type: "openclaw-skill" } }).filter(p => p.field.startsWith("package") && p.rule !== "external.undeclared").map(p => p.rule)).toEqual(["chart.kind"]);
  });
  it("runtime.recover: the repair of the system chart or of a runtime chart, never another's", () => {
    const c = load("engine");
    expect(c.repairs.some((r: any) => r.kind === "runtime.recover")).toBe(true);
    expect(rules(c)).not.toContain("repair.target");
    const other = load("modules/local-transcription");
    other.repairs = [{ id: "recover", kind: "runtime.recover" }];
    expect(rules(other)).toContain("repair.target");
  });
  it("a runtime chart: what it must have and must not have", () => {
    const rt: any = {
      schema: "alta.chart/engine", id: `runtime-${RT}`, version: "0.1.0", kind: "runtime", runtime: RT,
      title: { en: "R", fr: "R" }, summary: { en: "R", fr: "R" }, author: "Alta", license: "MIT", price: "free", origin: "alta",
      support: { platforms: [{ os: "macos" }, { os: "linux" }] }, capabilities: ["install", "setup"],
      parts: [{ id: "install", do: "runtime.install", args: { runtime: RT }, undo: "command", proof: [{ type: "runtime", id: RT }] }],
      proofs: { installed: [{ type: "runtime", id: RT }], ready: [{ type: "runtime", id: RT, state: "alive" }], alive: [{ id: "alive", check: { type: "runtime", id: RT, state: "alive" }, every: "5m", repair: ["recover"] }] },
      repairs: [{ id: "recover", kind: "runtime.recover", suggest: true }],
    };
    expect(errorsOf(rt)).toEqual([]);
    expect(rules({ ...rt, runtime: undefined })).toContain("chart.runtime");
    expect(rules({ ...rt, runtime: "nanobot" })).toContain("chart.runtime");
    expect(rules({ ...rt, parts: [] })).toContain("chart.kind");
    expect(rules({ ...rt, proofs: { ready: rt.proofs.ready } })).toContain("chart.kind");
    expect(rules({ ...rt, origin: "community" })).toContain("chart.kind");
    expect(rules({ ...rt, automations: [{ key: "a", title: { en: "a", fr: "a" }, agent: "main", schedule: { every: "1h" }, message: "automations/a.message.md", spends: "none" }] })).toContain("chart.kind");
    expect(rules({ ...rt, proofs: { ...rt.proofs, installed: [{ type: "runtime", id: RT, state: "dead" }] } })).toContain("chart.proof-check");
  });
  it("the runtime executors and the check are in the closed lists", () => {
    for (const id of ["runtime.install", "runtime.update", "runtime.recover", "runtime.config-set", "runtime.read"]) expect(EXECUTORS.some(e => e.id === id), id).toBe(true);
    for (const id of ["gateway.recover", `${RT}.config-set`, `${RT}.read`]) expect(EXECUTORS.some(e => e.id === id), id).toBe(false);
    expect(EXECUTORS.find(e => e.id === "runtime.install")).toMatchObject({ cap: "install", hosted: true, writes: true, net: "install", undo: "command", progress: true });
  });
});

describe("the Alta tools (§6)", () => {
  const GROUPED = fake("gg", { "permissions.tools": "assisted" }, { tools: {
    map: { "fs.read": "file", "fs.write": "file", "shell.run": "terminal", "web.browse": ["browser", "web"], "web.search": "web", "memory.use": "memory" },
    always: ["memory.use", "todo.use"],
  } });
  it("the table is the one of the spec, ids exactly as written", () => {
    const doc = readFileSync(join(ROOT, "docs/standards/alta-runtime-0.1.md"), "utf8");
    const rows = doc.slice(doc.indexOf("## 6. Tools in permissions"), doc.indexOf("## 7.")).split("\n").filter(l => /^\| `/.test(l));
    const ids: string[] = [], cols = { floor: [] as string[], net: [] as string[], multi: [] as string[], inner: [] as string[], peer: [] as string[] };
    for (const r of rows) {
      const cells = r.split("|").map(c => c.trim());
      const names = [...cells[1].matchAll(/`([^`]+)`/g)].map(m => m[1]).filter(n => !n.includes("<"));
      ids.push(...names);
      (["floor", "net", "multi", "inner", "peer"] as const).forEach((k, i) => { if (cells[3 + i] === "✓") cols[k].push(...names); });
    }
    expect(T.TOOLS.map(t => t.id)).toEqual(ids);
    expect(T.toolsFloor()).toEqual(cols.floor);
    expect(T.netTools()).toEqual(cols.net);
    expect(T.multiTools()).toEqual(cols.multi);
    expect(T.TOOLS.filter(t => t.inner).map(t => t.id)).toEqual(cols.inner);
    expect(T.peerTools()).toEqual(cols.peer);
    expect(T.peerTools()).toEqual(["thread.open", "thread.read"]);
    for (const id of ids) expect(id, id).toMatch(/\./);
  });
  it("isAltaTool: the table and mcp.<server>.<tool>, nothing else", () => {
    for (const ok of ["fs.read", "board.dispatch", "mcp.gbrain.recall", "mcp.my-server.do_it"]) expect(T.isAltaTool(ok), ok).toBe(true);
    for (const no of ["read", "exec", "fs.delete", "mcp.gbrain", "mcp.Gbrain.recall", "mcp.a.b.c", "", 3]) expect(T.isAltaTool(no), String(no)).toBe(false);
  });
  it("the OpenClaw manifest maps every Alta tool of its column, one unit each, runtime.admin to two", () => {
    expect(Object.keys(MANIFEST.tools.map).length).toBe(42);
    // The tools Alta's own server serves are units of the server `alta`, written per instance at agent.render.
    for (const [t, n] of Object.entries(T.ALTA_SERVED)) expect(MANIFEST.tools.map[t], t).toBe(`alta__${n}`);
    expect(MANIFEST.tools.map["runtime.admin"]).toEqual(["gateway", RT]);
    // A phone only through Alta's guards (RFC 0036): OpenClaw's own node tools are the units of a floor tool.
    expect(MANIFEST.tools.map["devices.use"]).toEqual(["nodes", "mobile_ui"]);
    expect(T.toolsFloor()).toEqual(expect.arrayContaining(["devices.use", "phone.see", "phone.act"]));
    expect(MANIFEST.tools.map["board.claim"]).toBe("workboard_claim");
    // OpenClaw's own memory tools only read: writing a note is the tool of Alta's link.
    expect(MANIFEST.tools.map["memory.use"]).toBe("alta_memory");
    expect(MANIFEST.tools.mcp).toBe("{server}__{tool}");
    expect(T.unitsOf("mcp.gbrain.recall", MANIFEST)).toEqual(["gbrain__recall"]);
    for (const t of ["code.run", "media.see", "media.make", "speech.say", "todo.use", "owner.ask", "skills.read"]) expect(MANIFEST.tools.map[t], t).toBeUndefined();
  });
  it("rule 1: allow is the whole list; a tool in both is denied", () => {
    expect(T.translateTools({ allow: ["fs.read", "shell.run"], deny: ["shell.run"] }, MANIFEST).on).toEqual(["read"]);
    expect(T.translateTools({ allow: [], deny: [] }, MANIFEST).on).toEqual([]);
  });
  it("rule 2: a unit is on when every tool mapped to it is allowed; every other unit is off", () => {
    const t = T.translateTools({ allow: ["fs.read", "shell.run"], deny: [] }, GROUPED);
    expect(t.on).toEqual(["terminal"]);
    expect(t.off).toEqual(["file", "browser", "web", "memory"]);
    expect(T.translateTools({ allow: ["fs.read", "fs.write"], deny: [] }, GROUPED).on).toEqual(["file"]);
    expect(T.translateTools({ allow: ["fs.read"], deny: [] }, MANIFEST).off.length).toBe(43);
  });
  it("rule 3: an allowed tool with a unit off, or that the runtime does not map, is narrowed; never widened", () => {
    expect(T.translateTools({ allow: ["fs.read", "code.run"], deny: [] }, GROUPED)).toMatchObject({ on: [], narrowed: ["fs.read", "code.run"] });
    expect(T.translateTools({ allow: ["web.browse"], deny: [] }, GROUPED)).toMatchObject({ on: ["browser"], narrowed: ["web.browse"] });
    expect(T.translateTools({ allow: ["web.browse", "web.search"], deny: [] }, GROUPED)).toMatchObject({ on: ["browser", "web"], narrowed: [] });
    expect(T.translateTools({ allow: ["mcp.gbrain.recall"], deny: [] }, GROUPED).narrowed).toEqual(["mcp.gbrain.recall"]);
    expect(T.translateTools({ allow: ["todo.use"], deny: [] }, GROUPED).narrowed).toEqual([]);
  });
  it("rule 4: a denied tool the runtime gives anyway is unenforceable", () => {
    expect(T.translateTools({ allow: ["fs.read"], deny: ["todo.use", "memory.use"] }, GROUPED).unenforceable).toEqual(["todo.use", "memory.use"]);
    expect(T.translateTools({ allow: [], deny: ["memory.use"] }, MANIFEST).unenforceable).toEqual([]);
  });
  it("an old name is not an Alta tool: the chart error names the tool to write", () => {
    const c = brief(); c.agents[0].permissions.tools.allow.push("read", "gbrain__remember", "zap");
    const errs = errorsOf(c).filter(p => p.rule === "chart.tool");
    const n = brief().agents[0].permissions.tools.allow.length;
    expect(errs.map(p => p.field)).toEqual([n, n + 1, n + 2].map(j => `agents[0].permissions.tools.allow[${j}]`));
    expect(errs[0].msg).toMatch(/write fs\.read/);
    expect(errs[1].msg).toMatch(/write mcp\.gbrain\.remember/);
    expect(T.altaToolFor(RT, RUNTIMES)).toBe("runtime.admin");
    expect(T.altaToolFor("workboard_dispatch", RUNTIMES)).toBe("board.dispatch");
  });
  it("the TypeScript and JavaScript versions agree on every case", () => {
    expect(JSON.parse(JSON.stringify(J.TOOLS))).toEqual(JSON.parse(JSON.stringify(T.TOOLS)));
    expect(J.MCP_TOOL.source).toBe(T.MCP_TOOL.source);
    expect(J.UNIT.source).toBe(T.UNIT.source);
    expect([J.toolsFloor(), J.netTools(), J.multiTools(), J.peerTools()]).toEqual([T.toolsFloor(), T.netTools(), T.multiTools(), T.peerTools()]);
    const names = [...T.TOOLS.map(t => t.id), "mcp.gbrain.recall", "mcp.x.y", "read", "nope"];
    for (const n of names) expect([J.isAltaTool(n), J.isInnerTool(n)], n).toEqual([T.isAltaTool(n), T.isInnerTool(n)]);
    const manifests = [MANIFEST, GROUPED, ...RUNTIMES, { tools: {} }, {}];
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    const pick = () => names.filter(() => rnd() < 0.25);
    for (let i = 0; i < 300; i++) {
      const tools = { allow: pick(), deny: pick() };
      for (const m of manifests) {
        expect(J.translateTools(tools, m), JSON.stringify(tools)).toEqual(T.translateTools(tools, m as never));
        expect(J.nativeLists(tools, m)).toEqual(T.nativeLists(tools, m as never));
      }
    }
  });
  it("golden: every chart of the repository gives OpenClaw the tools it received before the Alta tools, and refuses what it refused", () => {
    const golden = JSON.parse(readFileSync(join(ROOT, "tests/fixtures/runtimes/openclaw-tools-golden.json"), "utf8")).charts as Record<string, Record<string, { allow: string[]; deny: string[] }>>;
    let n = 0;
    for (const [file, agents] of Object.entries(golden)) {
      const c = readChart(join(ROOT, dirname(file))) as any;
      for (const [at, old] of Object.entries(agents)) {
        const a = c.agents[Number(/\d+/.exec(at)![0])];
        for (const t of [...a.permissions.tools.allow, ...a.permissions.tools.deny]) expect(T.isAltaTool(t), `${file} ${at} ${t}`).toBe(true);
        for (const lists of [T.nativeLists(a.permissions.tools, MANIFEST), J.nativeLists(a.permissions.tools, MANIFEST)]) {
          expect([...lists.allow].sort(), `${file} ${at}`).toEqual([...old.allow].sort());
          expect(old.deny.filter(t => !lists.deny.includes(t)), `${file} ${at}`).toEqual([]);
        }
        expect(T.translateTools(a.permissions.tools, MANIFEST).narrowed, `${file} ${at}`).toEqual([]);
        n++;
      }
    }
    expect(n).toBeGreaterThanOrEqual(16);
  });
  it("bindRuntime translates every agent's tools: narrowed is degraded, unenforceable is RuntimeLacks", () => {
    const c = brief();
    c.agents[0].permissions.tools = { allow: ["fs.read", "shell.run"], deny: ["web.browse"] };
    delete c.needs.browser;
    const lvl = { "permissions.tools": "assisted" as const };
    const g = { ...GROUPED, capabilities: { ...GROUPED.capabilities, ...lvl } };
    const r = bindRuntime(c, {}, undefined, [g]);
    expect(r).toMatchObject({ ok: true, id: "gg", degrade: { state: "degraded", leftOut: ["agents[0].permissions.tools.allow[0]"] } });
    if (r.ok) expect(r.degrade.reasons.at(-1)!.en).toMatch(/without fs\.read/);
    c.agents[0].permissions.tools.deny.push("memory.use");
    const x = bindRuntime(c, {}, undefined, [g]);
    expect(x).toMatchObject({ ok: false, reason: "RuntimeLacks" });
    if (!x.ok) { expect(x.why.en).toMatch(/memory\.use/); expect(x.why.fr).toMatch(/memory\.use/); }
    expect(bindRuntime(c, {}, undefined, [fake("nn", { "permissions.tools": "none" })])).toMatchObject({ ok: false, reason: "RuntimeLacks" });
    expect(bindRuntime(brief(), {}, undefined, [MANIFEST])).toMatchObject({ ok: true, degrade: { state: "ok", leftOut: [] } });
  });
});

describe("the registry, generated", () => {
  it("registry.gen.ts is up to date with runtimes/*/runtime.json (npm run runtimes:gen)", () => {
    const r = (() => { try { execFileSync(process.execPath, [join(ROOT, "tools/gen-runtimes-registry.mjs"), "--check"], { stdio: "pipe" }); return 0; } catch { return 1; } })();
    expect(r).toBe(0);
    const ids = readdirSync(join(ROOT, "runtimes")).filter(f => existsSync(join(ROOT, "runtimes", f, "runtime.json")));
    expect([...RUNTIME_IDS].sort()).toEqual(ids.sort());
    expect(RUNTIME_IDS[0]).toBe(RT);
    expect(RUNTIME_IDS.slice(1)).toEqual([...RUNTIME_IDS.slice(1)].sort());
  });
  it("the engine's table of Alta tools is core's", () => {
    const py = execFileSync("python3", ["-c", "import sys, json; sys.path.insert(0, sys.argv[1]); import alta_runtime; print(json.dumps(alta_runtime.TOOLS))", join(ROOT, "engine/lib")], { encoding: "utf8" });
    expect(JSON.parse(py)).toEqual(JSON.parse(JSON.stringify(T.TOOLS)));
  });
  it("the engine's copy of the default runtime's tools block is its manifest's (for an Engine checkout copied alone)", () => {
    const py = execFileSync("python3", ["-c", "import sys, json; sys.path.insert(0, sys.argv[1]); import alta_runtime; print(json.dumps([alta_runtime.DEFAULT, alta_runtime.DEFAULT_TOOLS]))", join(ROOT, "engine/lib")], { encoding: "utf8" });
    const [id, tools] = JSON.parse(py);
    expect(id).toBe(RUNTIME_IDS[0]);
    expect(tools).toEqual(runtimeById(id)!.tools);
  });
});
