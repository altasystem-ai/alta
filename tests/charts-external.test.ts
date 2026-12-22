// What a chart needs outside the machine (docs/standards/alta-chart-0.1.md §8, "External services and locality"): one
// case per rule, the floor table row by row, widenings, the level of a release from its values, and how the consent
// step says it. Each case starts from a valid chart of the repository and changes one thing.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems, checkChart, widenings, widens } from "../core/charts/chart";
import { hostCovers, hostProblems, localityFloor, localityOf, localityRange, LOCALITY_WORDS, netUses } from "../core/charts/external";
import { netTools } from "../core/runtimes/tools";
import { chartToQuests } from "../core/quests/from-chart";
import { bind } from "../core/charts/needs";
import { expandChart } from "../core/charts/bindings";
import { EXECUTORS, executorTableProblems } from "../core/runs/executors";
import { readChartFolder } from "../packages/sdk/src/node";
import { RULES } from "../packages/sdk/src/rules";

const ROOT = join(import.meta.dirname, "..");
const load = (p: string): any => JSON.parse(readFileSync(join(ROOT, p, "chart.json"), "utf8"));
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const errors = (c: unknown) => chartProblems(c).filter(p => p.level !== "warning");
const warnings = (c: unknown) => chartProblems(c).filter(p => p.level === "warning");
const rules = (c: unknown) => [...new Set(errors(c).map(p => p.rule))];
const T = (en: string) => ({ en, fr: en });

// The morning brief with its providers written by hand (before needs): the rules of sign-ins and services.
const brief = () => load("tests/fixtures/charts/pinned-brief");
const editor = () => load("examples/chart-agent/teaser-editor");
const service = (o: Record<string, unknown> = {}) => ({ id: "svc", name: "Svc", purpose: T("why"), hosts: ["api.example.com"], phase: ["run"], data: ["prompts"], ...o });

describe("Alta's own charts and the examples", () => {
  it("every one says its locality and passes", () => {
    for (const p of ["engine", "examples/chart-agent/morning-brief", "examples/chart-agent/teaser-editor", "examples/chart-team/studio",
      ...["briefing", "external-drive-ingest", "flows-inngest", "google", "google-tools", "ipad", "library", "library-tools", "local-tts", "local-voice", "marketing-machine", "people-digest", "remarkable", "remarkable-tools", "rhythms", "team-lead", "cto", "video-editor", "sales"].map(m => `modules/${m}`)]) {
      const c = load(p);
      expect(c.locality, p).toMatch(/^(local|local-first|cloud)$/);
      expect(checkChart(c, { files: readChartFolder(join(ROOT, p)) }), p).toEqual([]);
      expect(warnings(c).filter(w => w.rule.startsWith("chart.locality") || w.rule.startsWith("external.")), p).toEqual([]);
    }
  });
  it("the google module without its external block fails with external.undeclared, naming the field", () => {
    const c = load("modules/google");
    delete c.external;
    const p = errors(c).filter(x => x.rule === "external.undeclared");
    expect(p.length).toBeGreaterThan(0);
    expect(p[0].field).toBe("parts[0].do");
    expect(p[0].msg).toContain("*.googleapis.com");
  });
  it("alta-os is local with a local mind (its optional alert channel does not lower it), cloud with Claude, and its range says so (its needs, bound)", () => {
    const c = load("engine");
    expect(localityOf(c, { "need:mind": "local", "need:channel": "inbox" })).toBe("local");
    expect(localityOf(c, { "need:mind": "local", "need:channel": "inbox", "need:alert": "telegram" })).toBe("local-first");
    expect(localityOf(c, { "need:mind": "claude", "need:channel": "inbox" })).toBe("cloud");
    expect(localityOf(c, { "need:mind": "local", "need:channel": "telegram" })).toBe("cloud");
    expect(localityRange(c)).toEqual({ best: "local", worst: "cloud" });
  });
  it("a chart without the new keys passes, with only the warning chart.locality-required", () => {
    const c = editor();
    delete c.locality; delete c.external;
    expect(errors(c)).toEqual([]);
    expect(warnings(c).map(w => w.rule)).toContain("chart.locality-required");
    const s = load("modules/rhythms");
    delete s.locality;
    expect(errors(s)).toEqual([]);
    expect(warnings(s).map(w => w.rule)).toEqual(["chart.locality-required"]);
  });
});

describe("the rules", () => {
  it("chart.locality: one of three words, never on a data chart", () => {
    expect(rules({ ...editor(), locality: "offline" })).toContain("chart.locality");
    const d = load("examples/chart-data/evening-pack");
    expect(rules(d)).toEqual([]);
    expect(rules({ ...d, locality: "local" })).toContain("chart.locality");
    expect(rules({ ...d, external: { services: [] } })).toContain("chart.locality");
  });
  it("chart.locality-required: an error on a community or a shareable chart, a warning otherwise", () => {
    const c = brief();
    delete c.locality;
    expect(rules(c)).toContain("chart.locality-required");
    const e = editor();
    delete e.locality;
    expect(rules(e)).not.toContain("chart.locality-required");
    expect(rules({ ...e, privacy: "shareable" })).toContain("chart.locality-required");
  });
  it("chart.locality-floor: local with a required Claude sign-in is refused, and the message names the sign-in", () => {
    const c = brief();
    c.locality = "local";
    const p = errors(c).find(x => x.rule === "chart.locality-floor");
    expect(p?.msg).toContain("signins.claude");
    expect(p?.msg).toContain("cloud");
  });
  it("chart.locality-local: local with a run-time service", () => {
    const c = { ...editor(), locality: "local", external: { services: [service({ required: false })] } };
    expect(rules(c)).toContain("chart.locality-local");
  });
  it("chart.locality-first: a required run-time service, or nothing online at all", () => {
    expect(rules({ ...editor(), external: { services: [service()] } })).toContain("chart.locality-first");
    const s = load("modules/rhythms");
    expect(rules({ ...s, locality: "local-first" })).toContain("chart.locality-first");
    // A network tool alone (message) is enough for local-first.
    const e = editor();
    delete e.external;
    expect(rules(e)).toEqual([]);
  });
  it("chart.locality-cloud: a warning when no service is required", () => {
    const c = { ...editor(), locality: "cloud" };
    expect(rules(c)).toEqual([]);
    expect(warnings(c).map(w => w.rule)).toContain("chart.locality-cloud");
  });
  it("external.service: id, name, purpose, phase, account, duplicates, at most 24", () => {
    const with_ = (s: unknown[]) => ({ ...editor(), external: { services: s } });
    expect(rules(with_([service({ id: "Bad" })]))).toContain("external.service");
    expect(rules(with_([service({ purpose: { en: "only english" } })]))).toContain("external.service");
    expect(rules(with_([service({ phase: [] })]))).toContain("external.service");
    expect(rules(with_([service({ phase: ["later"] })]))).toContain("external.service");
    expect(rules(with_([service({ account: "gold" })]))).toContain("external.service");
    expect(rules(with_([service({ name: "x".repeat(61) })]))).toContain("external.service");
    expect(rules(with_([service({ required: false }), service({ required: false })]))).toContain("external.service");
    expect(rules(with_(Array.from({ length: 25 }, (_, i) => service({ id: `s${i}x`, required: false }))))).toContain("external.service");
    expect(rules(with_([service({ required: false, color: "blue" })]))).toContain("chart.unknown-key");
  });
  it("external.hosts: names only, lower case, no port, path or IP, one wildcard not on a public suffix", () => {
    for (const h of ["api.example.com:443", "api.example.com/v1", "https://api.example.com", "10.0.0.1", "API.example.com", "*.com", "*.co.uk", "*.*.example.com", "a.*.example.com", "localhost"])
      expect(hostProblems(h), h).not.toEqual([]);
    for (const h of ["api.example.com", "*.googleapis.com", "my.remarkable.com"]) expect(hostProblems(h), h).toEqual([]);
    expect(rules({ ...editor(), external: { services: [service({ required: false, hosts: ["api.example.com:8080"] })] } })).toContain("external.hosts");
    expect(rules({ ...editor(), external: { services: [service({ required: false, hosts: [] })] } })).toContain("external.hosts");
    expect(hostCovers("*.googleapis.com", "oauth2.googleapis.com")).toBe(true);
    expect(hostCovers("*.googleapis.com", "googleapis.com")).toBe(false);
    expect(hostCovers("api.example.com", "example.com")).toBe(false);
  });
  it("external.homepage: https without credentials", () => {
    expect(rules({ ...editor(), external: { services: [service({ required: false, homepage: "http://example.com" })] } })).toContain("external.homepage");
    expect(rules({ ...editor(), external: { services: [service({ required: false, homepage: "https://me:pw@example.com" })] } })).toContain("external.homepage");
  });
  it("external.signin: a service names a sign-in of the chart; a sign-in's hosts are covered", () => {
    const c = brief();
    c.external.services[0].signin = "nope";
    expect(rules(c)).toContain("external.signin");
    const d = brief();
    d.external.services = d.external.services.filter((s: any) => s.id !== "claude");
    const p = errors(d).find(x => x.rule === "external.signin");
    expect(p?.field).toBe("signins.claude");
    expect(p?.msg).toContain("claude.ai");
  });
  it("external.undeclared: a channel, a model, a part each need a service", () => {
    const c = brief();
    c.external.services = c.external.services.filter((s: any) => s.id !== "telegram");
    const p = errors(c).filter(x => x.rule === "external.undeclared" || x.rule === "external.signin").map(x => x.field);
    expect(p).toContain("agents[0].channel.kind");
    expect(p).toContain("signins.telegram");
  });
  it("external.data: a run service says what leaves; none stands alone; kinds are closed", () => {
    const with_ = (o: Record<string, unknown>) => ({ ...editor(), external: { services: [{ ...service({ required: false }), ...o }] } });
    const noData = service({ required: false }) as Record<string, unknown>;
    delete noData.data;
    expect(rules({ ...editor(), external: { services: [noData] } })).toContain("external.data");
    expect(rules(with_({ data: ["none", "files"] }))).toContain("external.data");
    expect(rules(with_({ data: ["secrets"] }))).toContain("external.data");
    expect(rules({ ...editor(), external: { services: [{ ...noData, phase: ["install"] }] } })).toEqual([]);
  });
  it("external.when: a known value and a choice it has", () => {
    const c = brief();
    c.external.services[0].when = { value: "nope", is: ["x"] };
    expect(rules(c)).toContain("external.when");
    const d = brief();
    d.external.services[0].when = { value: "mind", is: ["gpt"] };
    expect(rules(d)).toContain("external.when");
  });
  it("every rule id has its entry, with a fix, in the SDK's table (the errors page is generated from it)", () => {
    const ids = new Set(RULES.map(r => r.id));
    for (const id of ["chart.locality", "chart.locality-required", "chart.locality-floor", "chart.locality-local", "chart.locality-first", "chart.locality-cloud",
      "external.service", "external.hosts", "external.homepage", "external.signin", "external.undeclared", "external.data", "external.when"]) expect(ids.has(id), id).toBe(true);
  });
});

describe("the floor, row by row", () => {
  const floor = (c: any, values?: Record<string, unknown>) => localityFloor(c, { values });
  it("a part whose executor reaches the network at run time: cloud; at install only: nothing", () => {
    expect(floor(load("modules/google")).level).toBe("cloud");
    const v = load("modules/local-voice");
    expect(floor(v).level).toBe("local");
    expect(netUses(v, {}).map(u => u.phase)).toEqual(["install"]);
    expect(floor(load("modules/rhythms")).level).toBe("local");
  });
  it("a sign-in: cloud when required, local-first when optional", () => {
    const c = brief();
    expect(floor(c, { mind: "claude" }).reasons.map(r => r.field)).toContain("signins.claude");
    const o = clone(c);
    o.signins.claude.optional = true;
    delete o.agents[0].channel; delete o.signins.telegram; delete o.signins["telegram-pairing"];
    o.agents[0].permissions.tools.allow = ["gbrain__recall"];
    o.agents[0].model = { id: "ollama/qwen3" };
    expect(floor(o, { mind: "claude" }).level).toBe("local-first");
  });
  it("a model: a provider that is not local is cloud; a local one is nothing; a fallback is local-first", () => {
    const c = editor();
    c.agents[0].permissions.tools.allow = ["read"];
    c.agents[0].model = { id: "anthropic/claude-sonnet-4-5" };
    expect(floor(c).level).toBe("cloud");
    c.agents[0].model = { id: "ollama/qwen3:8b" };
    expect(floor(c).level).toBe("local");
    c.agents[0].fallbacks = ["openai/gpt-5"];
    expect(floor(c).level).toBe("local-first");
    // The value that picks the mind decides.
    const b = brief();
    expect(netUses(b, { mind: "local" }).some(u => u.field === "agents[0].model")).toBe(false);
    expect(netUses(b, { mind: "claude" }).find(u => u.field === "agents[0].model")?.hosts).toEqual(["api.anthropic.com"]);
  });
  it("a channel is cloud; a network tool is local-first and needs no service", () => {
    const c = editor();
    c.agents[0].permissions.tools.allow = ["read"];
    c.agents[0].channel = { kind: "telegram" };
    expect(floor(c).level).toBe("cloud");
    const t = editor();
    for (const tool of netTools()) {
      t.agents[0].permissions.tools.allow = ["fs.read", tool];
      const u = netUses(t, {}).find(x => x.why.includes(tool));
      expect(u?.level, tool).toBe("local-first");
      expect(u?.covered, tool).toBe(false);
    }
  });
  it("a skill package is downloaded at install; a repair that downloads counts at install", () => {
    const u = netUses({ package: { type: "skill" } } as any, {});
    expect(u).toMatchObject([{ phase: "install", covered: true }]);
    // alta-os: the model.pull of its embeddings provider (ollama, the need's default), carried by the provider's row,
    // and the return to an earlier OpenClaw (runtime.rollback), carried by the npm row.
    const os = load("engine");
    const x = expandChart(os, { embeddings: bind(os, {}).embeddings });
    expect(netUses(x, {}).filter(u => u.field.startsWith("repairs")).map(u => u.phase)).toEqual(["install", "install"]);
  });
  it("the executor table is coherent: hosts only with net, host names only", () => {
    expect(executorTableProblems()).toEqual([]);
    expect(executorTableProblems([{ ...EXECUTORS[0], net: undefined, hosts: ["api.example.com"] }])).toEqual([`${EXECUTORS[0].id}: hosts without net`]);
    expect(executorTableProblems([{ ...EXECUTORS[0], net: "run", hosts: ["https://x"] }])[0]).toContain("not a host name");
  });
});

describe("widening", () => {
  it("a new host, a new service, a new kind of data, optional to required, a less local level", () => {
    const old = load("modules/google");
    const add = clone(old);
    add.external.services[1].hosts.push("www.googleapis.example.com");
    expect(widens(old, add)).toBe(true);
    expect(widenings(old, add)).toContain("host google:www.googleapis.example.com");
    const svc = clone(old);
    svc.external.services.push(service({ id: "extra" }));
    expect(widenings(old, svc)).toContain("service extra");
    const data = clone(old);
    data.external.services[1].data.push("contacts");
    expect(widenings(old, data)).toContain("data google:contacts");
    const b = load("modules/briefing");
    const req = clone(b);
    req.external.services.find((s: any) => s.id === "weather").required = true;
    expect(widenings(b, req)).toContain("required weather");
    const s = load("modules/rhythms");
    expect(widenings(s, { ...s, locality: "cloud" })).toContain("locality local → cloud");
    expect(widens(old, clone(old))).toBe(false);
  });
});

describe("how the consent step says it", () => {
  it("the install quest of teaser-editor shows the locality line and the service of its bound mind, in English and French", () => {
    const q = chartToQuests(editor(), { setup: { picked: { mind: "claude" } } });
    const consent = q.quests[0].steps.find(s => s.id === "consent")!;
    const hint = consent.hint as { en: string; fr: string };
    expect(hint.en).toContain(LOCALITY_WORDS.cloud.en);
    expect(hint.fr).toContain(LOCALITY_WORDS.cloud.fr);
    expect(hint.en).toContain("- Claude: It thinks with the Claude subscription: what it is asked goes to Claude.");
    expect(hint.en).toContain("A paid account is needed. What leaves this machine: what it is asked.");
    expect(hint.fr).toContain("- Claude : Il pense avec l'abonnement Claude : ce qu'on lui demande part chez Claude.");
    expect(hint.fr).toContain("Il faut un compte payant. Ce qui sort de cette machine : ce qu'on lui demande.");
    // The same chart bound to a model on this machine: its own level, no online mind.
    const l = chartToQuests(editor(), { setup: { picked: { mind: "local" } } }).quests[0].steps[0].hint as { en: string };
    expect(l.en).toContain(LOCALITY_WORDS["local-first"].en);
    expect(l.en).not.toContain("- Claude");
  });
  it("only the services that apply to the chosen values, and 'only to install'", () => {
    const b = chartToQuests(brief(), { values: { mind: "local" } }).quests[0].steps[0].hint as { en: string };
    expect(b.en).not.toContain("- Claude");
    expect(b.en).toContain("- Telegram");
    const v = chartToQuests(load("modules/local-voice")).quests[0].steps[0].hint as { en: string; fr: string };
    expect(v.en).toContain("Runs on this machine only.");
    expect(v.en).toContain("- Hugging Face: Downloads the voice models once");
    expect(v.en).toContain("Only to install.");
    expect(v.fr).toContain("Seulement pour l'installer.");
  });
  it("a chart that says nothing: its author did not say", () => {
    const c = load("modules/rhythms");
    delete c.locality; delete c.external;
    expect((chartToQuests(c).quests[0].steps[0].hint as { en: string }).en).toContain(LOCALITY_WORDS.undeclared.en);
  });
});
