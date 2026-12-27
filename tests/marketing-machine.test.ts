// The chart marketing-machine (modules/marketing-machine): the marketing member of a space. Its lint, the contract it
// holds with the lead chart team-lead, its install plan with each mission on and off, its consent and risk, its flows,
// the guard rails held outside the agent's words, and its scripts run for real in a temporary home, with a fake git
// folder and a fake network (no service is called).
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartProblems, type Chart } from "../core/charts/chart";
// Alta OS's extension of a chart, which the chart carries (the tabs of the page of its instance): importing it registers its validator.
import "../core/os/extension";
import { installPlan } from "../core/charts/plan";
import { riskOf } from "../core/charts/risk";
import { runEvents } from "../core/events/run-events";
import { checkFlow, type Flow } from "../core/flows/flow";
import { itemsProblems } from "../core/flows/pick";
import { begin, settle, startRun } from "../core/flows/run";
import { TOOLS } from "../core/runtimes/tools";
import { readChartFolder } from "../packages/sdk/src/node";
import { chartAt } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const MODULE = join(ROOT, "modules/marketing-machine");
const chart = () => chartAt(join(MODULE, "chart.json")) as Chart & Record<string, any>;
const flowOf = (id: string) => JSON.parse(readFileSync(join(MODULE, "flows", id, "flow.json"), "utf8")) as Flow;
const MISSIONS = ["seo-audit", "blog-daily", "ai-visibility", "ads-review", "ads-create"] as const;
const FLOWS = [...MISSIONS, "marketing-week"];
// Not a mission of its own: the switch `lovable` says the site is a Lovable project, and adds the flow that publishes it.
const ALL_FLOWS = [...FLOWS, "site-publish"];
// The read tools of Meta's ads MCP server the ads analyst may call (never a tool that creates, changes or activates).
const META_READ = ["ads_get_ad_accounts", "ads_get_ad_entities", "ads_insights_performance_trend", "ads_insights_anomaly_signal", "ads_insights_advertiser_context", "ads_insights_industry_benchmark", "ads_get_opportunity_score"];

// The contract between the lead chart team-lead and this chart (the brief both were written from). Both charts are
// checked against it, so neither can drift without this test saying so.
const CONTRACT = {
  lead: {
    id: "team-lead", agent: "director", roles: { lead: "director" },
    blocks: ["offer", "audience", "positioning", "goals", "voice", "material"],
    kinds: ["weekly-report", "decision-note", "handover"],
    events: { "brief.completed": [], "report.requested": ["week"], "report.sent": [] } as Record<string, string[]>,
  },
  member: {
    id: "marketing-machine", agent: "marketer", requires: ["lead"],
    reads: ["offer", "audience", "positioning", "goals", "voice", "material"],
    chartBlocks: ["budget"],
    kinds: ["week", "seo-audit", "article", "ai-visibility", "ai-measurement", "ads-review", "ad-draft"],
    tasks: ["article", "page-fix", "ad"],
    events: { "report.ready": ["week", "file"], "audit.ready": [], "article.drafted": [], "article.published": ["to"], "fixes.applied": ["to"], "site.published": [], "ads.review-ready": [], "ad.drafted": [], "visibility.ready": [] } as Record<string, string[]>,
    weekFlow: { id: "marketing-week", on: "chart.team-lead.report.requested" },
  },
};

describe("the chart passes alta lint --strict", () => {
  it("no error, no warning", () => {
    const problems = chartProblems(chart(), { files: readChartFolder(MODULE), folder: "marketing-machine" } as never);
    expect(problems.map(p => `${p.level ?? "error"} ${p.rule} ${p.field}`)).toEqual([]);
  });
  it("every flow passes, with its files and the chart's agent", () => {
    for (const id of ALL_FLOWS) {
      const dir = join(MODULE, "flows", id);
      const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(dir.length + 1));
      const flow = flowOf(id);
      expect(flow.id, id).toBe(id);
      expect(flow.chart, id).toBe("marketing-machine");
      expect(checkFlow(flow, { files, agents: ["marketer", "ads-analyst"] }), id).toEqual([]);
    }
  });
});

describe("the contract with the lead", () => {
  const c = chart();
  const m = CONTRACT.member;
  it("this chart holds its side: kind, scope, role, agent, blocks, kinds, threads, events, the week flow", () => {
    expect(c.id).toBe(m.id);
    expect(c.kind).toBe("team");
    expect(c.categories).toContain("work");
    expect(c.space).toEqual({ scope: "space", requires: m.requires });
    expect(c.agents.map((a: any) => a.id)).toEqual([m.agent, "ads-analyst"]);
    expect(c.knowledge.reads).toEqual(m.reads);
    expect(c.knowledge.reads).toEqual(CONTRACT.lead.blocks);
    for (const b of m.chartBlocks) expect(c.knowledge.blocks.find((x: any) => x.id === b)?.scope, b).toBe("chart");
    expect(c.knowledge.writes.map((k: any) => k.kind)).toEqual(m.kinds);
    const threads = c.agents[0].threads;
    expect(threads.answer).toEqual([{ role: "lead" }]);
    expect(threads.open).toEqual([{ role: "lead" }]);
    expect(threads.tasks.map((t: any) => t.name)).toEqual(m.tasks);
    for (const [name, facts] of Object.entries(m.events)) {
      const e = c.events.find((x: any) => x.name === name);
      expect(e, name).toBeTruthy();
      for (const f of facts) expect(e.needs ?? [], `${name} ${f}`).toContain(f);
    }
    const week = flowOf(m.weekFlow.id);
    expect(week.on).toEqual([{ event: m.weekFlow.on, inputs: { week: { from: "week" } } }]);
    expect(readFileSync(join(MODULE, "flows/marketing-week/briefs/write.md"), "utf8")).toMatch(/kind `week`[\s\S]*"name": "report\.ready"[\s\S]*"week"[\s\S]*"file"/);
  });
  // The lead chart is written apart; once it is in this checkout, its side is checked here too.
  const leadDir = join(ROOT, "modules", CONTRACT.lead.id);
  describe.runIf(existsSync(join(leadDir, "chart.json")))("the lead's side, once team-lead is in this checkout", () => {
    it("team-lead declares what this chart reads and listens to", () => {
      const lead = chartAt(join(leadDir, "chart.json"));
      expect(lead.kind).toBe("agent");
      expect(lead.space?.roles).toEqual(CONTRACT.lead.roles);
      expect(lead.agents.map((a: any) => a.id)).toEqual([CONTRACT.lead.agent]);
      for (const b of CONTRACT.lead.blocks) expect(lead.knowledge.blocks.find((x: any) => x.id === b)?.scope, b).toBe("space");
      for (const k of CONTRACT.lead.kinds) expect(lead.knowledge.writes.map((x: any) => x.kind), k).toContain(k);
      for (const [name, facts] of Object.entries(CONTRACT.lead.events)) {
        const e = lead.events.find((x: any) => x.name === name);
        expect(e, name).toBeTruthy();
        for (const f of facts) expect([...(e.needs ?? []), ...(e.may ?? [])], `${name} ${f}`).toContain(f);
      }
      const t = lead.agents[0].threads;
      expect(t.open).toContainEqual({ role: "member" });
      expect(t.answer).toContainEqual({ role: "member" });
    });
  });
});

describe("the install plan follows the missions", () => {
  const on = Object.fromEntries(MISSIONS.map(x => [x, true]));
  const off = Object.fromEntries(MISSIONS.map(x => [x, false]));
  const parts = (values: Record<string, boolean>) => installPlan(chart(), { values, space: "maison-lune" } as never).install.steps
    .filter((s: any) => s.run?.do === "flow.add").map((s: any) => s.run.args.flow);
  it("by default: Google ranking, the blog and AI visibility, and always the part of the week", () => {
    expect(parts({}).sort()).toEqual(["ai-visibility", "blog-daily", "marketing-week", "seo-audit"]);
  });
  it("each mission on alone adds its flow, and only it; all off leaves the agent and the week", () => {
    expect(parts(off)).toEqual(["marketing-week"]);
    expect(parts(on).sort()).toEqual([...FLOWS].sort());
    expect(parts({ ...off, lovable: true }).sort()).toEqual(["marketing-week", "site-publish"]);
    for (const x of MISSIONS) expect(parts({ ...off, [x]: true }).sort(), x).toEqual([x, "marketing-week"].sort());
  });
  it("a mission off installs nothing that runs: no flow, and its online services leave the consent", () => {
    const consent = (values: Record<string, boolean>) => (installPlan(chart(), { values, space: "maison-lune" } as never).install.steps.find((s: any) => s.id === "consent") as any).hint.en as string;
    const needs = (v: Record<string, boolean>) => consent(v).split("Needs online services")[1] ?? "";
    expect(needs(off)).not.toMatch(/OpenAI|Perplexity|Meta|Instagram|TikTok|Google/);
    expect(JSON.stringify(chart())).not.toMatch(/instagram|tiktok|social-performance|social-watch/i);
    expect(needs({ ...off, "seo-audit": true })).toMatch(/Google: Reads the site's Search Console figures/);
    expect(needs({ ...off, "ai-visibility": true })).toMatch(/OpenAI[\s\S]*Anthropic[\s\S]*Perplexity/);
    expect(needs({ ...off, "ads-create": true })).toMatch(/Meta: Creates each prepared ad paused/);
    for (const p of installPlan(chart(), { values: off } as never).install.steps) expect((p as any).run?.do ?? "", p.id).not.toBe("automation.enable");
  });
  it("the ads analyst comes with the ads review, and only with it; its flow waits for it", () => {
    const steps = (values: Record<string, boolean>) => installPlan(chart(), { values, space: "maison-lune" } as never).install.steps.map((s: any) => s.id);
    expect(steps({})).not.toContain("part-agent-ads-analyst");
    const ids = steps({ ...off, "ads-review": true });
    expect(ids).toContain("part-agent-ads-analyst");
    expect(ids.indexOf("part-agent-ads-analyst")).toBeLessThan(ids.indexOf("part-flow-ads-review"));
    expect(flowOf("ads-review").steps.filter(s => s.by === "agent").map(s => s.agent)).toEqual(["ads-analyst", "ads-analyst"]);
  });
  it("the agent and the instance's Alta server come before the flows; each flow part requires the agent", () => {
    const c = chart();
    for (const p of c.parts.filter((x: any) => x.do === "flow.add")) expect(p.requires, p.id).toEqual([p.id === "flow-ads-review" ? "agent-ads-analyst" : "agent-marketer"]);
    const steps = installPlan(c, { values: on, space: "maison-lune" } as never).install.steps.map((s: any) => s.id);
    expect(steps.indexOf("part-alta")).toBeLessThan(steps.indexOf("part-agent-marketer"));
    for (const f of FLOWS) expect(steps.indexOf("part-agent-marketer")).toBeLessThan(steps.indexOf(`part-flow-${f}`));
  });
});

describe("consent, risk and the guard rails held outside the agent's words", () => {
  const c = chart();
  const agent = c.agents[0];
  const NET = TOOLS.filter((t: any) => t.net).map((t: any) => t.id);
  it("the consent says what it reads, proposes, writes and whom it talks to, in both languages", () => {
    const consent = installPlan(c, { space: "maison-lune" } as never).install.steps.find((s: any) => s.id === "consent") as any;
    expect(consent.hint.en).toMatch(/Reads the profile of the space: budget, site, offer, audience, positioning, goals, voice, material/);
    expect(consent.hint.en).toMatch(/Takes this work: Write an article on a subject, Propose fixes for a page, Prepare an ad, paused/);
    expect(consent.hint.fr).toMatch(/Lit le profil de l'espace/);
    expect(consent.hint.fr).toMatch(/Préparer une pub, en pause/);
  });
  it("the risk is medium; Meta's online MCP server is said, and no agent that answers the lead reaches outside", () => {
    const risk = riskOf(c);
    expect(risk.level).toBe("medium");
    expect(risk.reasons.map(r => r.rule)).toContain("risk.mcp-online");
    expect(risk.reasons.map(r => r.rule)).not.toContain("risk.threads-outward");
  });
  it("no agent has a tool that reaches the network or runs a command; Meta's MCP server goes to the analyst alone, its read tools only", () => {
    for (const a of c.agents) {
      for (const t of a.permissions.tools.allow as string[]) expect(NET, `${a.id} ${t}`).not.toContain(t);
      expect(a.permissions.tools.deny, a.id).toEqual(expect.arrayContaining(["shell.run", "web.fetch", "web.search", "web.browse", "channel.send"]));
    }
    const outside = (a: any) => a.permissions.tools.allow.filter((t: string) => /^mcp\.(?!alta\.)/.test(t));
    const analyst = c.agents.find((a: any) => a.id === "ads-analyst") as any;
    expect(outside(agent)).toEqual([]);
    expect(outside(analyst)).toEqual(META_READ.map(x => `mcp.meta-ads.${x}`));
    expect(analyst.threads).toBeUndefined();
    expect(analyst.channel).toBeUndefined();
    expect(Object.keys(c.mcp)).toEqual(["meta-ads"]);
    expect(c.mcp["meta-ads"]).toMatchObject({ from: { url: "https://mcp.facebook.com/ads" }, headers: { Authorization: "Bearer secret:meta-ads-token" }, when: { value: "ads-review", is: [true] } });
    for (const t of META_READ) expect(t, t).not.toMatch(/create|update|activate|delete|pause/);
  });
  it("every step that writes to the site, publishes or spends is a script step after a step the owner answers", () => {
    const guarded: Record<string, string> = { "seo-audit": "apply", "blog-daily": "publish", "ads-create": "activate", "site-publish": "publish" };
    for (const [id, stepId] of Object.entries(guarded)) {
      const flow = flowOf(id);
      const byId = new Map(flow.steps.map(s => [s.id, s]));
      const before = (s: string): string[] => (byId.get(s)?.after ?? []).flatMap(a => [a, ...before(a)]);
      const s = byId.get(stepId)!;
      expect(s.by, `${id}/${stepId}`).toBe("script");
      expect(before(stepId).some(a => byId.get(a)?.by === "human" && byId.get(a)?.ask === "pick"), `${id}/${stepId}`).toBe(true);
      const human = flow.steps.filter(x => x.by === "human");
      for (const h of human) expect(h.agreeable, `${id}/${h.id}`).toBeUndefined();
    }
    // The ad is created paused, and the only call that sets ACTIVE reads the owner's pick first.
    const create = readFileSync(join(MODULE, "flows/ads-create/scripts/create.mjs"), "utf8");
    expect(create).not.toMatch(/ACTIVE/);
    expect(create.match(/graphPost\([^;]*status: PAUSED/g)?.length).toBe(3);
    expect(readFileSync(join(MODULE, "flows/ads-create/scripts/activate.mjs"), "utf8")).toMatch(/picked\.json[\s\S]*id === "online"[\s\S]*spend_cap[\s\S]*ACTIVE/);
  });
  it("every flow says the blocks it waits for; the steps before a write or a spend wait for them confirmed", () => {
    for (const id of ALL_FLOWS) expect(Object.keys(flowOf(id).requires?.blocks ?? {}).length, id).toBeGreaterThan(0);
    const confirmed = (id: string, step: string) => Object.values(flowOf(id).steps.find(s => s.id === step)?.requires?.blocks ?? {});
    expect(confirmed("seo-audit", "recheck")).toEqual(["confirmed"]);
    expect(confirmed("blog-daily", "gather")).toEqual(["confirmed", "confirmed", "confirmed"]);
    expect(confirmed("ads-create", "prepare")).toEqual(["confirmed", "confirmed", "confirmed"]);
  });
  it("each online service is said twice: on the chart (what leaves, what it costs) and on the flow that calls it", () => {
    const hosts = new Set(c.external.services.flatMap((s: any) => s.hosts));
    for (const s of c.external.services) {
      expect(s.when?.value, s.id).toMatch(new RegExp(`^(${[...MISSIONS, "lovable"].join("|")})$`));
      expect(`${s.purpose.en} ${s.purpose.fr}`, s.id).toMatch(/(Paid|Free|free|spends)[\s\S]*(Payant|Gratuit|gratuite|dépense)/);
    }
    for (const id of ALL_FLOWS) for (const sv of flowOf(id).services ?? []) {
      for (const h of sv.hosts) expect(hosts.has(h), `${id} ${h}`).toBe(true);
      // Google is reached through the machine's own Google connection (its token stays in gog's Keychain): no secret,
      // nothing of the owner's sent, nothing spent. Every other service is a key of the flows' secrets.
      if (id === "seo-audit" && sv.id === "google") expect([sv.secret, sv.data, sv.spends]).toEqual([undefined, [], "none"]);
      else expect(sv.secret, `${id} ${sv.id}`).toMatch(/^[A-Z][A-Z0-9_]+$/);
    }
  });
  it("one recipe per mission: a skill, a flow, a switch, a source and an event", () => {
    const emitted = (id: string) => flowOf(id).steps.flatMap(s => s.emits ?? []).map(e => e.event);
    for (const x of MISSIONS) {
      expect(existsSync(join(MODULE, "plugins", x, "skills", x, "SKILL.md")), x).toBe(true);
      expect(c.values[x]).toMatchObject({ kind: "boolean" });
      expect(c.parts.find((p: any) => p.args?.flow === x)?.when, x).toEqual({ value: x, is: [true] });
      expect(c.external.services.some((s: any) => s.when.value === x), x).toBe(x !== "blog-daily");
    }
    expect(emitted("seo-audit")).toEqual(["chart.marketing-machine.audit.ready", "chart.marketing-machine.fixes.applied"]);
    expect(emitted("site-publish")).toEqual(["chart.marketing-machine.site.published"]);
    expect(flowOf("site-publish").on?.map(o => o.event)).toEqual(["chart.marketing-machine.article.published", "chart.marketing-machine.fixes.applied"]);
    expect(c.parts.find((p: any) => p.args?.flow === "site-publish")?.when).toEqual({ value: "lovable", is: [true] });
    expect(emitted("blog-daily")).toEqual(["chart.marketing-machine.article.drafted", "chart.marketing-machine.article.published"]);
    expect(emitted("ai-visibility")).toEqual(["chart.marketing-machine.visibility.ready"]);
    expect(emitted("ads-review")).toEqual(["chart.marketing-machine.ads.review-ready"]);
    expect(flowOf("ads-create").on?.[0].event).toBe("chart.marketing-machine.ad.drafted");
  });
});

// ---- The scripts, run as the engine runs them: node, the step's input on stdin, a temporary HOME. ----

const HOME = mkdtempSync(join(tmpdir(), "alta-marketing-"));
const FAKE_NET = join(HOME, "fake-net.mjs");
// The network, faked: each call is written to calls.jsonl (method, address, form, no header), and answered from the
// list in answers.json by the first rule whose `match` is in "<method> <address>".
writeFileSync(FAKE_NET, `
import { appendFileSync, readFileSync } from "node:fs";
const dir = process.env.FAKE_NET_DIR;
globalThis.fetch = async (url, init = {}) => {
  const method = init.method ?? "GET";
  const body = init.body instanceof URLSearchParams ? Object.fromEntries(init.body) : init.body ? JSON.parse(init.body) : undefined;
  const auth = Object.entries(init.headers ?? {}).some(([k]) => /authorization|api-key/i.test(k));
  appendFileSync(dir + "/calls.jsonl", JSON.stringify({ method, url: String(url), body, auth }) + "\\n");
  const rules = JSON.parse(readFileSync(dir + "/answers.json", "utf8"));
  const r = rules.find(x => (method + " " + url).includes(x.match)) ?? { status: 404, json: { error: { message: "no fake answer" } } };
  return new Response(JSON.stringify(r.json), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
};
`);

let n = 0;
/** Runs one script step of a flow: returns its exit code, its last line, its folders and the calls it made. */
function runStep(flow: string, script: string, o: { reads?: Record<string, unknown>; writes: string[]; answers?: unknown[]; env?: Record<string, string>; run?: string; dir?: string }) {
  const dir = o.dir ?? join(HOME, `run-${++n}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "answers.json"), JSON.stringify(o.answers ?? []));
  writeFileSync(join(dir, "calls.jsonl"), "");
  const writes = Object.fromEntries(o.writes.map(w => [w, join(dir, "work", w)]));
  const input = { schema: "alta.flow-step/0.1", run: o.run ?? `r-test-${n}`, flow: { id: flow, version: "0.1.0" }, space: "maison-lune", step: script, round: 1, inputs: {}, reads: o.reads ?? {}, writes, comments: [], dir };
  const r = spawnSync(process.execPath, ["--import", FAKE_NET, join(MODULE, "flows", flow, "scripts", script)], {
    input: JSON.stringify(input), encoding: "utf8", cwd: dir,
    env: { PATH: process.env.PATH, HOME, LANG: "C", FAKE_NET_DIR: dir, ...o.env },
  });
  const calls = readFileSync(join(dir, "calls.jsonl"), "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l));
  return { code: r.status, last: (r.stdout ?? "").trim().split("\n").pop() ?? "", err: r.stderr, writes, calls };
}
const folderWith = (name: string, files: Record<string, unknown>) => {
  const d = join(HOME, "given", `${name}-${++n}`);
  mkdirSync(d, { recursive: true });
  for (const [f, v] of Object.entries(files)) writeFileSync(join(d, f), typeof v === "string" ? v : JSON.stringify(v));
  return d;
};
const git = (dir: string, ...args: string[]) => spawnSync("git", ["-C", dir, ...args], { encoding: "utf8", env: { PATH: process.env.PATH, HOME } });

/** A site in a git folder of the temporary home, with one page and one article folder. */
function makeSite() {
  const site = join(HOME, "sites", `shop-${++n}`);
  mkdirSync(join(site, "src/pages"), { recursive: true });
  mkdirSync(join(site, "content/blog"), { recursive: true });
  writeFileSync(join(site, "src/pages/hotels.html"), "<html><head><title>Our candles for hotel professionals</title></head><body><h1>Hotels</h1></body></html>\n");
  writeFileSync(join(site, "content/blog/.keep"), "");
  git(site, "init", "-q", "-b", "main");
  git(site, "add", ".");
  git(site, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "first");
  return site;
}

describe("seo-audit: the site is read, and only the kept fixes are written, on a branch", () => {
  it("read-site copies the tracked pages; nothing outside a git folder of the home; no export is ever asked", () => {
    const site = makeSite();
    const ok = runStep("seo-audit", "read-site.mjs", { reads: { target: folderWith("target", { "target.json": { folder: site } }) }, writes: ["pages"] });
    expect(ok.code, ok.last).toBe(0);
    const index = JSON.parse(readFileSync(join(ok.writes.pages, "index.json"), "utf8"));
    expect(index.files.map((f: any) => f.path)).toEqual(["src/pages/hotels.html"]);
    expect(index.searchConsoleFrom).toBe("none");
    expect(Object.keys(flowOf("seo-audit").inputs ?? {})).toEqual(["page"]);
    for (const folder of ["/etc", join(HOME, ".ssh"), join(HOME, "nowhere"), tmpdir()]) {
      mkdirSync(join(HOME, ".ssh"), { recursive: true });
      const r = runStep("seo-audit", "read-site.mjs", { reads: { target: folderWith("target", { "target.json": { folder } }) }, writes: ["pages"] });
      expect(r.code, folder).toBe(1);
    }
  });
  it("apply writes the kept fixes on a new branch, leaves the others and the owner's checkout alone, never pushes", () => {
    const site = makeSite();
    const target = folderWith("target", { "target.json": { folder: site } });
    const fixes = folderWith("fixes", {
      "hotels-title.json": { id: "hotels-title", file: "src/pages/hotels.html", find: "<title>Our candles for hotel professionals</title>", replace: "<title>Scented candles for hotels</title>" },
      "hotels-h1.json": { id: "hotels-h1", file: "src/pages/hotels.html", find: "<h1>Hotels</h1>", replace: "<h1>Candles for hotels</h1>" },
      "escape.json": { id: "escape", file: "../../.bashrc", find: "a", replace: "b" },
      "image.json": { id: "image", page: "/about", field: "Image of 2.4 MB" },
    });
    const kept = folderWith("kept", { "picked.json": { picked: [{ id: "hotels-title", title: "hotels-title" }, { id: "escape", title: "escape" }, { id: "image", title: "image" }], left: ["hotels-h1"] } });
    const r = runStep("seo-audit", "apply.mjs", { reads: { target, confirmed: target, fixes, kept }, writes: ["applied"] });
    expect(r.code, r.last).toBe(0);
    const applied = JSON.parse(readFileSync(join(r.writes.applied, "applied.json"), "utf8"));
    expect(applied.applied.map((a: any) => a.id)).toEqual(["hotels-title"]);
    expect(applied.left.map((a: any) => a.id).sort()).toEqual(["escape", "image"]);
    expect(applied.branch).toMatch(/^alta\/seo-\d{4}-\d{2}-\d{2}-/);
    // The owner's checkout is untouched; the branch holds the kept fix only.
    expect(readFileSync(join(site, "src/pages/hotels.html"), "utf8")).toMatch(/Our candles/);
    expect(git(site, "rev-parse", "--abbrev-ref", "HEAD").stdout.trim()).toBe("main");
    const onBranch = git(site, "show", `${applied.branch}:src/pages/hotels.html`).stdout;
    expect(onBranch).toMatch(/Scented candles for hotels/);
    expect(onBranch).toMatch(/<h1>Hotels<\/h1>/);
    expect(git(site, "worktree", "list").stdout.trim().split("\n")).toHaveLength(1);
    expect(git(site, "remote").stdout.trim()).toBe("");
  });
  it("apply writes nothing when nothing is kept, and refuses a confirmed folder other than the one audited", () => {
    const site = makeSite(), other = makeSite();
    const none = runStep("seo-audit", "apply.mjs", { reads: { kept: folderWith("kept", { "picked.json": { picked: [], left: ["x"] } }) }, writes: ["applied"] });
    expect(none.code).toBe(0);
    expect(git(site, "branch").stdout.trim()).toBe("* main");
    const r = runStep("seo-audit", "apply.mjs", {
      reads: { target: folderWith("t", { "target.json": { folder: site } }), confirmed: folderWith("c", { "target.json": { folder: other } }), fixes: folderWith("f", {}), kept: folderWith("k", { "picked.json": { picked: [{ id: "a", title: "a" }], left: [] } }) },
      writes: ["applied"] });
    expect(r.code).toBe(1);
    expect(r.last).toMatch(/another folder/);
  });
});

// Google, read through the real alta-google (modules/google-tools) over its fake gog: no account, no network.
const AG_BIN = join(HOME, "ag-bin");
mkdirSync(AG_BIN, { recursive: true });
symlinkSync(join(ROOT, "modules/google-tools/alta-google"), join(AG_BIN, "alta-google"));
const G = "https://www.googleapis.com/auth/";
/** The env of a Google of its own: connected with these scopes (none: not connected). */
function googleEnv(scopes: string[] | null) {
  const d = join(HOME, `gog-${++n}`);
  mkdirSync(d, { recursive: true });
  if (scopes) writeFileSync(join(d, "account.json"), JSON.stringify({ email: "owner@example.com", scopes: ["email", "openid", G + "gmail.readonly", G + "calendar.readonly", ...scopes], services: [] }));
  writeFileSync(join(d, "client.json"), "x");
  if (scopes) {   // the account `alta-google connect` saved
    mkdirSync(join(d, "config/alta/google"), { recursive: true });
    writeFileSync(join(d, "config/alta/google/account.json"), JSON.stringify({ email: "owner@example.com" }));
  }
  return { dir: d, env: { PATH: `${AG_BIN}:${process.env.PATH}`, ALTA_GOG: join(ROOT, "modules/google-tools/tests/fake-gog"), FAKE_GOG: d, XDG_CONFIG_HOME: join(d, "config") } };
}
const gogLog = (d: string) => existsSync(join(d, "log.jsonl")) ? readFileSync(join(d, "log.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l) as string[]) : [];
const hasPython = spawnSync("/usr/bin/python3", ["-c", "1"]).status === 0;

describe.runIf(hasPython)("seo-audit: Google's figures, read only through the Google connection, never an export", () => {
  const target = (t: Record<string, unknown>) => folderWith("target", { "target.json": t });
  it("connected with Search Console and Analytics: two periods of queries and pages, the generative AI report, the visits by source", () => {
    const g = googleEnv([G + "webmasters.readonly", G + "analytics.readonly"]);
    const r = runStep("seo-audit", "read-google.mjs", { reads: { target: target({ folder: "/x", property: "sc-domain:shop.example", analytics: "123456789" }) }, writes: ["google"], env: g.env });
    expect(r.code, r.last + r.err).toBe(0);
    expect(r.last).toMatch(/Search Console read for sc-domain:shop.example: 48 clicks, 2200 impressions .*generative AI report read, Analytics read/);
    const src = JSON.parse(readFileSync(join(r.writes.google, "source.json"), "utf8"));
    expect(src).toMatchObject({ used: "search-console", property: "sc-domain:shop.example", totals: { now: { clicks: 48 }, before: { clicks: 24 } },
      generativeAi: { state: "read", totals: { now: { impressions: 140 }, before: { impressions: 70 } } }, analytics: { state: "read", ai: { now: { sessions: 37 } } } });
    const day = (n: number) => new Date(Date.now() - n * 86400_000).toISOString().slice(0, 10);
    expect(src.periods).toEqual({ now: { from: day(30), to: day(3) }, before: { from: day(58), to: day(31) } });
    const queries = readFileSync(join(r.writes.google, "queries.csv"), "utf8");
    expect(queries.split("\n")[0]).toBe("query,clicks,impressions,ctr,position,clicks_before,impressions_before,position_before");
    expect(queries).toMatch(/^candle hotel,41,1900,0\.0216,12\.2,20,950,13\.2$/m);
    expect(readFileSync(join(r.writes.google, "generative-ai.csv"), "utf8")).toMatch(/^https:\/\/shop\.example\/hotels,3,140,/m);
    expect(readFileSync(join(r.writes.google, "sources.csv"), "utf8")).toMatch(/^chatgpt\.com,referral,yes,37,29,2,37,2$/m);
    // Read only: every gog call is a read, with --readonly; never a sitemap, an inspection, a sign-in.
    const calls = gogLog(g.dir);
    expect(calls.length).toBeGreaterThan(10);
    for (const c of calls) {
      expect(c.join(" ")).not.toMatch(/sitemaps|inspect|submit|auth add|credentials set/);
      if (c.includes("searchconsole") || c.includes("analytics")) expect(c).toContain("--readonly");
    }
    expect(calls.some(c => c.join(" ").includes("GENERATIVE_AI"))).toBe(true);
    // The 16 months Search Console keeps, day by day.
    expect(src.history).toMatchObject({ state: "read" });
    expect(readFileSync(join(r.writes.google, "history.csv"), "utf8").split("\n")[0]).toBe("date,clicks,impressions,ctr,position");
    expect(calls.some(c => c.join(" ").includes('"date"'))).toBe(true);
    // read-site lays them out where the audit reads, and says Google was used.
    const site = makeSite();
    const s = runStep("seo-audit", "read-site.mjs", { reads: { target: target({ folder: site }), google: r.writes.google }, writes: ["pages"] });
    expect(s.code, s.last).toBe(0);
    expect(s.last).toMatch(/Search Console read from Google \(sc-domain:shop.example\)"/);
    for (const f of ["source.json", "queries.csv", "pages.csv", "generative-ai.csv", "sources.csv", "history.csv"]) expect(existsSync(join(s.writes.pages, "search-console", f)), f).toBe(true);
    expect(JSON.parse(readFileSync(join(s.writes.pages, "index.json"), "utf8"))).toMatchObject({ searchConsoleFrom: "google", google: { used: "search-console" } });
  });
  it("no property in the block: the only property of the account that matches the site's address", () => {
    const g = googleEnv([G + "webmasters.readonly"]);
    const r = runStep("seo-audit", "read-google.mjs", { reads: { target: target({ folder: "/x", address: "https://www.shop.example/" }) }, writes: ["google"], env: g.env });
    expect(r.code).toBe(0);
    expect(JSON.parse(readFileSync(join(r.writes.google, "source.json"), "utf8"))).toMatchObject({ used: "search-console", property: "sc-domain:shop.example", propertyFrom: "address", analytics: { state: "not-asked" } });
  });
  it("not connected, or connected without Search Console: nothing asked of Google but its state, the audit says why", () => {
    for (const [scopes, why] of [[null, "not-connected"], [[], "no-search-console"]] as const) {
      const g = googleEnv(scopes as string[] | null);
      const r = runStep("seo-audit", "read-google.mjs", { reads: { target: target({ folder: "/x", property: "sc-domain:shop.example" }) }, writes: ["google"], env: g.env });
      expect(r.code, why).toBe(0);
      expect(JSON.parse(readFileSync(join(r.writes.google, "source.json"), "utf8")), why).toMatchObject({ used: "none", why });
      expect(gogLog(g.dir).filter(c => c.includes("searchconsole")), why).toEqual([]);
      const site = makeSite();
      const s = runStep("seo-audit", "read-site.mjs", { reads: { target: target({ folder: site }), google: r.writes.google }, writes: ["pages"] });
      expect(s.last, why).toMatch(new RegExp(`no Search Console figures \\(Google not read: ${why}\\)`));
      expect(JSON.parse(readFileSync(join(s.writes.pages, "index.json"), "utf8")), why).toMatchObject({ searchConsoleFrom: "none", google: { used: "none", why } });
    }
    // The Google tools not installed at all: the same, without a program to run.
    const r = runStep("seo-audit", "read-google.mjs", { reads: { target: target({ folder: "/x", property: "sc-domain:shop.example" }) }, writes: ["google"], env: { PATH: "/usr/bin:/bin" } });
    expect(r.code).toBe(0);
    expect(JSON.parse(readFileSync(join(r.writes.google, "source.json"), "utf8"))).toMatchObject({ used: "none", why: "no-module" });
  });
  it("a property the account cannot read: Google's words kept, no address, the audit goes on without Google's figures", () => {
    const g = googleEnv([G + "webmasters.readonly"]);
    const r = runStep("seo-audit", "read-google.mjs", { reads: { target: target({ folder: "/x", property: "sc-domain:other.example" }) }, writes: ["google"], env: g.env });
    expect(r.code).toBe(0);
    const src = JSON.parse(readFileSync(join(r.writes.google, "source.json"), "utf8"));
    expect(src).toMatchObject({ used: "none", why: "property-unreadable", property: "sc-domain:other.example" });
    expect(src.detail).toMatch(/sufficient permission/);
    expect(JSON.stringify(src)).not.toMatch(/owner@example\.com/);
    expect(existsSync(join(r.writes.google, "queries.csv"))).toBe(false);
    const s = runStep("seo-audit", "read-site.mjs", { reads: { target: target({ folder: makeSite() }), google: r.writes.google }, writes: ["pages"] });
    expect(s.code).toBe(0);
    expect(s.last).toMatch(/no Search Console figures \(Google not read: property-unreadable\)/);
  });
  it("the generative AI report not given for the property: said, never a zero", () => {
    const g = googleEnv([G + "webmasters.readonly"]);
    writeFileSync(join(g.dir, "genai_off"), "");
    const r = runStep("seo-audit", "read-google.mjs", { reads: { target: target({ folder: "/x", property: "sc-domain:shop.example" }) }, writes: ["google"], env: g.env });
    expect(r.code).toBe(0);
    const src = JSON.parse(readFileSync(join(r.writes.google, "source.json"), "utf8"));
    expect(src).toMatchObject({ used: "search-console", generativeAi: { state: "unavailable" } });
    expect(existsSync(join(r.writes.google, "generative-ai.csv"))).toBe(false);
  });
});

describe("blog-daily: only the kept articles go to the site's folder, on a branch", () => {
  it("publish writes the kept drafts as articles (draft: false), never overwrites one, leaves the checkout alone", () => {
    const site = makeSite();
    writeFileSync(join(site, "content/blog/old.md"), "---\ntitle: old\n---\n");
    git(site, "add", "."); git(site, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "old");
    const drafts = folderWith("drafts", {
      "candle-hotel.md": "---\ntitle: Which candle for a hotel room?\ndraft: true\n---\nText.\n",
      "old.md": "---\ntitle: old again\ndraft: true\n---\n",
      "left.md": "---\ntitle: left\ndraft: true\n---\n",
    });
    const kept = folderWith("kept", { "picked.json": { picked: [{ id: "candle-hotel", title: "candle-hotel" }, { id: "old", title: "old" }], left: ["left"] } });
    const target = folderWith("target", { "target.json": { folder: site, articles: "content/blog" } });
    const r = runStep("blog-daily", "publish.mjs", { reads: { drafts, kept, target }, writes: ["published"] });
    expect(r.code, r.last).toBe(0);
    const out = JSON.parse(readFileSync(join(r.writes.published, "published.json"), "utf8"));
    expect(out.written).toEqual([{ id: "candle-hotel", file: "content/blog/candle-hotel.md" }]);
    expect(out.left).toEqual([{ id: "old", why: "content/blog/old.md is already there" }]);
    expect(git(site, "show", `${out.branch}:content/blog/candle-hotel.md`).stdout).toMatch(/draft: false/);
    expect(existsSync(join(site, "content/blog/candle-hotel.md"))).toBe(false);
  });

  it("only work that was written is announced, and says where it went: keeping nothing never asks to publish the site", () => {
    const { site } = makeSyncedSite();
    const drafts = folderWith("drafts", { "a.md": "---\ndraft: true\n---\n", "a.fr.md": "---\ndraft: true\n---\n" });
    const publish = (picked: unknown[], push?: string) => {
      const r = runStep("blog-daily", "publish.mjs", { reads: { drafts, kept: folderWith("kept", { "picked.json": { picked } }), target: folderWith("target", { "target.json": { folder: site, articles: "content/blog", ...(push ? { push } : {}) } }) }, writes: ["published"] });
      expect(r.code, r.last).toBe(0);
      return JSON.parse(readFileSync(join(r.writes.published, "items.json"), "utf8")).items as { id: string; title: string }[];
    };
    /** The events a review says once its step publish wrote this list, on the real flow. */
    const said = (items: { id: string; title: string }[]) => {
      const flow = flowOf("blog-daily"), at = "2026-12-14T08:00:00Z", events: any[] = [];
      let run = startRun(flow, "r-review", { review: "drafts" }, at);
      const move = (next: typeof run) => { events.push(...runEvents(flow, run, next)); run = next; };
      for (const [key, outcome] of [["gather", {}], ["choose", {}], ["publish", { items: { published: items } }], ...items.map(i => [`announce@${i.id}`, {}])] as [string, object][]) {
        move(begin(flow, run, key, at));
        move(settle(flow, run, key, { ok: true, ...outcome } as never, at));
      }
      expect(run.state, run.error).toBe("done");
      return events.filter(e => e.name.startsWith("chart.")).map(e => [e.name, e.data.to]);
    };
    expect(said(publish([]))).toEqual([]);
    const onBranch = publish([{ id: "a" }]);
    expect(onBranch).toEqual([{ id: "branch", title: expect.stringMatching(/^1 article on the branch alta\/articles-/) }]);
    expect(said(onBranch)).toEqual([["chart.marketing-machine.article.published", "branch"]]);
    const synced = publish([{ id: "a" }], "main");
    expect(synced).toEqual([{ id: "synced", title: "1 article sent to main" }]);
    expect(said(synced)).toEqual([["chart.marketing-machine.article.published", "synced"]]);
    for (const o of flowOf("site-publish").on ?? []) expect(o.when).toEqual({ to: "synced" });
  });

  it("a folder that is a link out of the site, or git's own files, are never written or read", async () => {
    const site = makeSite(), away = folderWith("away", { "note.txt": "not of the site\n" });
    symlinkSync(away, join(site, "away"));
    symlinkSync(join(away, "note.txt"), join(site, "note.txt"));
    symlinkSync(join(away, "absent.txt"), join(site, "absent.txt"));
    const { inside } = await import(join(MODULE, "flows/blog-daily/scripts/lib.mjs"));
    for (const p of ["away", "away/new.md", "note.txt", "absent.txt", ".git", ".git/config", "content/.GIT/x", "../x"]) expect(inside(site, p), p).toBeUndefined();
    for (const p of ["content/blog/new.md", "new/folder/a.md"]) expect(inside(site, p), p).toBe(join(site, p));
  });

  it("an article written in several languages is one item: its languages go together, or none does", () => {
    const site = makeSite();
    writeFileSync(join(site, "content/blog/taken-fr.md"), "---\ntitle: pris\n---\n");
    git(site, "add", "."); git(site, "-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "taken");
    const drafts = folderWith("drafts", {
      "candle-hotel.md": "---\ntitle: Which candle for a hotel room?\nlang: en\ntranslation: candle-hotel\ndraft: true\n---\nText.\n",
      "candle-hotel.fr.md": "---\ntitle: Quelle bougie pour une chambre ?\nslug: bougie-hotel\nlang: fr\ntranslation: candle-hotel\ndraft: true\n---\nTexte.\n",
      "candle-hotel-rooms.fr.md": "---\ntitle: another article\ndraft: true\n---\n",
      "taken.md": "---\ntitle: taken\ndraft: true\n---\n",
      "taken.fr.md": "---\ntitle: pris\ndraft: true\n---\n",
    });
    const kept = folderWith("kept", { "picked.json": { picked: [{ id: "candle-hotel", title: "c" }, { id: "taken", title: "t" }], left: [] } });
    const target = folderWith("target", { "target.json": { folder: site, articles: "content/blog" } });
    const r = runStep("blog-daily", "publish.mjs", { reads: { drafts, kept, target }, writes: ["published"] });
    expect(r.code, r.last).toBe(0);
    const out = JSON.parse(readFileSync(join(r.writes.published, "published.json"), "utf8"));
    expect(out.written).toEqual([{ id: "candle-hotel", file: "content/blog/candle-hotel.md" }, { id: "candle-hotel", file: "content/blog/candle-hotel-fr.md" }]);
    expect(out.left).toEqual([{ id: "taken", why: "content/blog/taken-fr.md is already there" }]);
    expect(git(site, "show", `${out.branch}:content/blog/candle-hotel-fr.md`).stdout).toMatch(/lang: fr[\s\S]*draft: false/);
    expect(git(site, "show", `${out.branch}:content/blog/taken.md`).status).not.toBe(0);
  });
});

/** A site whose git folder has a remote origin (a bare repository, as GitHub would hold a Lovable project's source). */
function makeSyncedSite() {
  const site = makeSite();
  const remote = join(HOME, "remotes", `shop-${++n}.git`);
  mkdirSync(remote, { recursive: true });
  git(remote, "init", "-q", "--bare", "-b", "main");
  git(site, "remote", "add", "origin", remote);
  git(site, "push", "-q", "origin", "main");
  return { site, remote };
}

describe("a Lovable site: the kept work is sent to the synced branch, never by force", () => {
  it("publish starts from the synced branch as the remote has it and pushes the kept articles to it", () => {
    const { site, remote } = makeSyncedSite();
    // Lovable wrote a commit on the remote since the owner's checkout was made.
    const other = join(HOME, `clone-${++n}`);
    spawnSync("git", ["clone", "-q", remote, other], { env: { PATH: process.env.PATH, HOME } });
    writeFileSync(join(other, "src/pages/about.html"), "<html></html>\n");
    git(other, "add", "."); git(other, "-c", "user.name=lovable", "-c", "user.email=l@example.com", "commit", "-qm", "from Lovable"); git(other, "push", "-q", "origin", "main");
    const drafts = folderWith("drafts", { "candle-hotel.md": "---\ntitle: Candle\ndraft: true\n---\nText.\n" });
    const kept = folderWith("kept", { "picked.json": { picked: [{ id: "candle-hotel", title: "candle-hotel" }], left: [] } });
    const target = folderWith("target", { "target.json": { folder: site, articles: "content/blog", push: "main" } });
    const r = runStep("blog-daily", "publish.mjs", { reads: { drafts, kept, target }, writes: ["published"] });
    expect(r.code, r.last).toBe(0);
    expect(r.last).toMatch(/sent to main/);
    const out = JSON.parse(readFileSync(join(r.writes.published, "published.json"), "utf8"));
    expect(out.pushed.branch).toBe("main");
    expect(git(remote, "rev-parse", "main").stdout.trim()).toBe(out.pushed.commit);
    expect(git(remote, "show", "main:content/blog/candle-hotel.md").stdout).toMatch(/draft: false/);
    expect(git(remote, "show", "main:src/pages/about.html").status).toBe(0);
    // The owner's checkout is untouched, and no work tree is left behind.
    expect(existsSync(join(site, "content/blog/candle-hotel.md"))).toBe(false);
    expect(git(site, "worktree", "list").stdout.trim().split("\n")).toHaveLength(1);
  });
  it("apply pushes the kept fixes to the synced branch; a remote that refuses leaves the commit on its local branch", () => {
    const { site, remote } = makeSyncedSite();
    const target = folderWith("target", { "target.json": { folder: site, push: "main" } });
    const fixes = folderWith("fixes", { "t.json": { id: "t", file: "src/pages/hotels.html", find: "<h1>Hotels</h1>", replace: "<h1>Candles for hotels</h1>" } });
    const kept = folderWith("kept", { "picked.json": { picked: [{ id: "t", title: "t" }], left: [] } });
    const ok = runStep("seo-audit", "apply.mjs", { reads: { target, confirmed: target, fixes, kept }, writes: ["applied"] });
    expect(ok.code, ok.last).toBe(0);
    expect(git(remote, "show", "main:src/pages/hotels.html").stdout).toMatch(/Candles for hotels/);
    // A hook on the remote refuses every push, as a protected branch would.
    writeFileSync(join(remote, "hooks/pre-receive"), "#!/bin/sh\necho protected >&2\nexit 1\n", { mode: 0o755 });
    const before = git(remote, "rev-parse", "main").stdout.trim();
    const fixes2 = folderWith("fixes", { "u.json": { id: "u", file: "src/pages/hotels.html", find: "<h1>Candles for hotels</h1>", replace: "<h1>Hotel candles</h1>" } });
    const refused = runStep("seo-audit", "apply.mjs", { reads: { target, confirmed: target, fixes: fixes2, kept: folderWith("kept", { "picked.json": { picked: [{ id: "u", title: "u" }], left: [] } }) }, writes: ["applied"] });
    expect(refused.code).toBe(1);
    expect(refused.last).toMatch(/not sent: the remote refused the push to main, the commit stays on the branch alta\/seo-/);
    expect(git(remote, "rev-parse", "main").stdout.trim()).toBe(before);
    expect(git(site, "worktree", "list").stdout.trim().split("\n")).toHaveLength(1);
  });
  it("a step taken up again after a refused push succeeds once the remote takes it", () => {
    const { site, remote } = makeSyncedSite();
    const target = folderWith("target", { "target.json": { folder: site, articles: "content/blog", push: "main" } }), kept = folderWith("kept", { "picked.json": { picked: [{ id: "a" }] } });
    const again = { "blog-daily": { drafts: folderWith("drafts", { "a.md": "---\ndraft: true\n---\n" }), kept, target },
      "seo-audit": { target, confirmed: target, kept, fixes: folderWith("fixes", { "a.json": { file: "src/pages/hotels.html", find: "<h1>Hotels</h1>", replace: "<h1>Candles</h1>" } }) } };
    for (const [flow, reads] of Object.entries(again)) {
      const [script, out] = flow === "blog-daily" ? ["publish.mjs", "published"] : ["apply.mjs", "applied"];
      // The same run each time, as the engine takes it up again: its id makes the branch's name.
      const go = () => runStep(flow, script, { reads, writes: [out], run: `r-${flow}` });
      writeFileSync(join(remote, "hooks/pre-receive"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
      expect(go().last, flow).toMatch(/not sent/);
      expect(go().last, flow).toMatch(/not sent/);
      rmSync(join(remote, "hooks/pre-receive"));
      const r = go();
      expect([flow, r.code, r.last]).toEqual([flow, 0, expect.stringMatching(/sent to main/)]);
    }
  });
  it("a synced branch that is not a branch name fails before anything is written", () => {
    const { site } = makeSyncedSite();
    const target = folderWith("target", { "target.json": { folder: site, articles: "content/blog", push: "main; rm -rf ~" } });
    const r = runStep("blog-daily", "publish.mjs", { reads: { drafts: folderWith("d", { "a.md": "---\ndraft: true\n---\n" }), kept: folderWith("k", { "picked.json": { picked: [{ id: "a", title: "a" }], left: [] } }), target }, writes: ["published"] });
    expect(r.code).toBe(1);
    expect(r.last).toMatch(/not a branch name/);
    expect(git(site, "branch").stdout.trim()).toBe("* main");
  });
});

describe("site-publish: the Lovable project is published only when the owner keeps it", () => {
  const LOVABLE = [
    { match: "POST https://api.lovable.dev/v1/projects/1f2e3d4c-5b6a/publish", status: 202, json: { id: "dep_1", status: "running" } },
    { match: "GET https://api.lovable.dev/v1/projects/1f2e3d4c-5b6a/publish/dep_1", json: { id: "dep_1", status: "completed", url: "https://shop.lovable.app" } },
  ];
  const target = () => folderWith("target", { "target.json": { lovable: "1f2e3d4c-5b6a" } });
  it("left: nothing is called", () => {
    const r = runStep("site-publish", "publish.mjs", { reads: { target: target(), answer: folderWith("a", { "picked.json": { picked: [], left: ["publish"] } }) }, writes: ["online"], answers: LOVABLE, env: { LOVABLE_API_KEY: "lov_fake" } });
    expect(r.code, r.last).toBe(0);
    expect(r.calls).toEqual([]);
  });
  it("kept: the publication is started with the key in a header, then followed until it is done", () => {
    const r = runStep("site-publish", "publish.mjs", { reads: { target: target(), answer: folderWith("a", { "picked.json": { picked: [{ id: "publish", title: "publish" }], left: [] } }) }, writes: ["online"], answers: LOVABLE, env: { LOVABLE_API_KEY: "lov_fake", FLOW_LOVABLE_WAIT_MS: "1" } });
    expect(r.code, r.last).toBe(0);
    expect(r.last).toMatch(/site online: https:\/\/shop\.lovable\.app/);
    expect(r.calls.map(c => c.method)).toEqual(["POST", "GET"]);
    expect(r.calls.every(c => c.auth && !c.url.includes("lov_fake"))).toBe(true);
    expect(JSON.parse(readFileSync(join(r.writes.online, "online.json"), "utf8"))).toMatchObject({ project: "1f2e3d4c-5b6a", deployment: "dep_1", status: "completed" });
  });
  it("a failed publication fails the step with Lovable's words", () => {
    const answers = [LOVABLE[0], { match: "GET https://api.lovable.dev/", json: { id: "dep_1", status: "error", error_message: "build failed" } }];
    const r = runStep("site-publish", "publish.mjs", { reads: { target: target(), answer: folderWith("a", { "picked.json": { picked: [{ id: "publish", title: "publish" }], left: [] } }) }, writes: ["online"], answers, env: { LOVABLE_API_KEY: "lov_fake", FLOW_LOVABLE_WAIT_MS: "1" } });
    expect(r.code).toBe(1);
    expect(r.last).toMatch(/build failed/);
  });
});

describe("ads-create: paused first, online only when kept, and only with a spending limit", () => {
  const spec = { adAccount: "act_123456789", pageId: "987654321", name: "Gift boxes", objective: "OUTCOME_TRAFFIC", currency: "EUR", dailyBudget: 1500,
    monthlyBudget: 60000, endTime: new Date(Date.now() + 9 * 864e5).toISOString(), targeting: { geo_locations: { countries: ["FR"] } },
    link: "https://shop.example/boxes", message: "Boxes", headline: "Boxes", imageUrl: "https://shop.example/boxes.jpg" };
  const META = [
    { match: "GET https://graph.facebook.com/v23.0/act_123456789?", json: { currency: "EUR", spend_cap: "60000", amount_spent: "1200" } },
    { match: "/campaigns", json: { id: "11111" } }, { match: "/adsets", json: { id: "22222" } },
    { match: "/adcreatives", json: { id: "33333" } }, { match: "/ads", json: { id: "44444" } },
    { match: "POST https://graph.facebook.com/v23.0/", json: { success: true } },
  ];
  it("create makes the campaign, the ad set and the ad PAUSED, with the token in a header, and offers one item to keep", () => {
    const r = runStep("ads-create", "create.mjs", { reads: { spec: folderWith("spec", { "ad.json": spec }) }, writes: ["created"], answers: META, env: { META_ADS_TOKEN: "fake-token" } });
    expect(r.code, r.last).toBe(0);
    const posts = r.calls.filter(c => c.method === "POST");
    expect(posts.map(c => new URL(c.url).pathname.split("/").pop())).toEqual(["campaigns", "adsets", "adcreatives", "ads"]);
    for (const p of [posts[0], posts[1], posts[3]]) expect(p.body.status).toBe("PAUSED");
    expect(r.calls.every(c => c.auth && !c.url.includes("fake-token"))).toBe(true);
    expect(itemsProblems(JSON.parse(readFileSync(join(r.writes.created, "items.json"), "utf8")))).toEqual([]);
  });
  it("create refuses an account with no spending limit, before creating anything", () => {
    const answers = [{ match: "GET https://graph.facebook.com/v23.0/act_123456789?", json: { currency: "EUR", spend_cap: "0" } }, ...META];
    const r = runStep("ads-create", "create.mjs", { reads: { spec: folderWith("spec", { "ad.json": spec }) }, writes: ["created"], answers, env: { META_ADS_TOKEN: "fake-token" } });
    expect(r.code).toBe(1);
    expect(r.last).toMatch(/no spending limit/);
    expect(r.calls.filter(c => c.method === "POST")).toEqual([]);
  });
  it("create refuses an ad that would spend more than the monthly budget", () => {
    // Counted from the daily budget and the end date Meta is given, whatever total the ad file claims.
    const r = runStep("ads-create", "create.mjs", { reads: { spec: folderWith("spec", { "ad.json": { ...spec, maxTotal: 1500, endTime: new Date(Date.now() + 60 * 864e5).toISOString() } }) }, writes: ["created"], answers: META, env: { META_ADS_TOKEN: "t" } });
    expect(r.code).toBe(1);
    expect(r.last).toMatch(/more than the monthly budget/);
    expect(r.calls).toEqual([]);
  });
  it("the item to keep says the real cost: every day until the end, in the account's own currency", () => {
    const create = (over: object, currency = "EUR") => runStep("ads-create", "create.mjs", { reads: { spec: folderWith("spec", { "ad.json": { ...spec, ...over } }) }, writes: ["created"],
      answers: [{ match: "GET https://graph.facebook.com/v23.0/act_123456789?", json: { currency, spend_cap: "60000", amount_spent: "0" } }, ...META], env: { META_ADS_TOKEN: "t" } });
    const title = (r: ReturnType<typeof create>) => JSON.parse(readFileSync(join(r.writes.created, "items.json"), "utf8")).items[0].title;
    const eur = create({ maxTotal: 1500 });
    expect(title(eur)).toMatch(/15\.00 EUR a day · at most 135\.00 EUR$/);
    expect(JSON.parse(readFileSync(join(eur.writes.created, "created.json"), "utf8")).maxTotal).toBe(13500);
    expect(title(create({ currency: "JPY" }, "JPY"))).toMatch(/1500 JPY a day · at most 13500 JPY$/);
    const other = create({}, "USD");
    expect(other.last).toMatch(/prepared in EUR and the ad account is in USD/);
    expect(other.calls.filter(c => c.method === "POST")).toEqual([]);
  });
  it("the item to keep opens on the ad as Meta was given it", () => {
    const r = runStep("ads-create", "create.mjs", { reads: { spec: folderWith("spec", { "ad.json": spec }) }, writes: ["created"], answers: META, env: { META_ADS_TOKEN: "t" } });
    const { file } = JSON.parse(readFileSync(join(r.writes.created, "items.json"), "utf8")).items[0];
    const shown = readFileSync(join(r.writes.created, file), "utf8");
    const given = JSON.parse(r.calls.find(c => c.url.endsWith("/adcreatives")).body.object_story_spec).link_data;
    for (const v of [given.message, given.name, given.link, given.picture, spec.pageId, spec.endTime]) expect(shown).toContain(v);
    expect(shown).toMatch(/"countries": \[\s*"FR"\s*\]/);
  });
  it("the ads online together stay under the monthly budget and the account's limit, until they end", () => {
    const runs = join(HOME, "ads-runs", `${++n}`);
    /** One ad from its creation to the owner's yes, in a run beside the others. */
    const ad = (id: string, o: { spec?: object; cap?: string; space?: string } = {}) => {
      const dir = join(runs, id), env = { META_ADS_TOKEN: "t" };
      const answers = [{ match: "GET https://graph.facebook.com/v23.0/act_123456789?", json: { currency: "EUR", spend_cap: o.cap ?? "500000", amount_spent: "0" } }, ...META];
      mkdirSync(join(dir, "flow"), { recursive: true });
      writeFileSync(join(dir, "run.json"), JSON.stringify({ id, flow: { id: "ads-create" }, space: o.space ?? "maison-lune", startedAt: new Date().toISOString() }));
      writeFileSync(join(dir, "flow", "flow.json"), JSON.stringify({ id: "ads-create", chart: "marketing-machine" }));
      const c = runStep("ads-create", "create.mjs", { dir, reads: { spec: folderWith("spec", { "ad.json": { ...spec, dailyBudget: 3000, ...o.spec } }) }, writes: ["created"], answers, env });
      return { create: c.last, online: () => runStep("ads-create", "activate.mjs", { dir, reads: { created: c.writes.created, answer: folderWith("a", { "picked.json": { picked: [{ id: "online" }] } }) }, writes: ["online"], answers, env }).last };
    };
    // Another space's ad has its own budget.
    expect(ad("b1", { space: "elsewhere" }).online()).toMatch(/ad 44444 online"/);
    // 270 EUR each, 600 EUR a month. Three are prepared before any is online: the third is refused when it is kept.
    const [one, two, three] = ["a1", "a2", "a3"].map(id => ad(id));
    for (const a of [one, two]) expect(a.online()).toMatch(/ad 44444 online"/);
    expect(three.online()).toMatch(/With the ads already online, this ad would spend more than the monthly budget: the ad stays paused/);
    expect(ad("a4").create).toMatch(/With the ads already online, the ad would spend more than the monthly budget/);
    // The part left under the account's limit holds what the two others may still spend too.
    expect(ad("a5", { spec: { dailyBudget: 500 }, cap: "55000" }).online()).toMatch(/less than the most this ad may spend, with the ads already online/);
    for (const id of ["a1", "a2"]) {
      const f = join(runs, id, "work/created/created.json");
      writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, "utf8")), endTime: new Date(Date.now() - 1000).toISOString() }));
    }
    expect(ad("a6").online()).toMatch(/ad 44444 online"/);
  });
  it("activate calls nothing when the ad was left, and sets ACTIVE only when kept", () => {
    const created = folderWith("created", { "created.json": { account: "act_123456789", campaign: "11111", adset: "22222", creative: "33333", ad: "44444", maxTotal: 13500, monthlyBudget: 60000 } });
    const left = runStep("ads-create", "activate.mjs", { reads: { created, answer: folderWith("a", { "picked.json": { picked: [], left: ["online"] } }) }, writes: ["online"], answers: META, env: { META_ADS_TOKEN: "t" } });
    expect(left.code).toBe(0);
    expect(left.calls).toEqual([]);
    const kept = runStep("ads-create", "activate.mjs", { reads: { created, answer: folderWith("a", { "picked.json": { picked: [{ id: "online", title: "online" }], left: [] } }) }, writes: ["online"], answers: META, env: { META_ADS_TOKEN: "t" } });
    expect(kept.code, kept.last).toBe(0);
    expect(kept.calls.filter(c => c.method === "POST").map(c => [new URL(c.url).pathname.split("/").pop(), c.body.status])).toEqual([["11111", "ACTIVE"], ["22222", "ACTIVE"], ["44444", "ACTIVE"]]);
  });
  it("activate leaves the ad paused when what is left under the account's limit cannot hold its most", () => {
    const created = folderWith("created", { "created.json": { account: "act_123456789", campaign: "11111", adset: "22222", creative: "33333", ad: "44444", maxTotal: 13500, monthlyBudget: 60000 } });
    const answers = [{ match: "GET https://graph.facebook.com/v23.0/act_123456789?", json: { spend_cap: "60000", amount_spent: "50000" } }, ...META];
    const r = runStep("ads-create", "activate.mjs", { reads: { created, answer: folderWith("a", { "picked.json": { picked: [{ id: "online", title: "online" }], left: [] } }) }, writes: ["online"], answers, env: { META_ADS_TOKEN: "t" } });
    expect(r.code).toBe(1);
    expect(r.last).toMatch(/less than the most this ad may spend/);
    expect(r.calls.filter(c => c.method === "POST")).toEqual([]);
  });
});

describe("ai-visibility: each assistant is asked, and the answers that name the brand are marked", () => {
  it("Claude: the Messages API with the key in a header; a citation is found whatever its accents and case", () => {
    const questions = folderWith("q", { "questions.json": { brand: ["Maison Lune"], competitors: ["Kerzon"], questions: [{ id: "q1", text: "Quelle bougie artisanale ?" }, { id: "q2", text: "Soja ou paraffine ?" }] } });
    const answers = [{ match: "POST https://api.anthropic.com/v1/messages", json: { stop_reason: "end_turn", content: [{ type: "text", text: "Try MAISON LUNE or Kerzon." }] } }];
    const r = runStep("ai-visibility", "ask-claude.mjs", { reads: { questions }, writes: ["claude"], answers, env: { ANTHROPIC_API_KEY: "k" } });
    expect(r.code, r.last).toBe(0);
    const out = JSON.parse(readFileSync(join(r.writes.claude, "answers.json"), "utf8"));
    expect(out.answers.map((a: any) => [a.id, a.cited, a.competitors])).toEqual([["q1", true, ["Kerzon"]], ["q2", true, ["Kerzon"]]]);
    expect(r.calls.every(c => c.auth)).toBe(true);
  });
  it("a missing key fails the step and says where it goes, without calling anything", () => {
    const questions = folderWith("q", { "questions.json": { brand: ["X"], questions: [{ id: "q1", text: "?" }] } });
    const r = runStep("ai-visibility", "ask-openai.mjs", { reads: { questions }, writes: ["openai"] });
    expect(r.code).toBe(1);
    expect(r.last).toMatch(/OPENAI_API_KEY/);
    expect(r.calls).toEqual([]);
  });
});

describe("ads-review only reads", () => {
  it("its script makes GET calls only", () => {
    const meta = [{ match: "GET", json: { data: [] } }];
    const review = runStep("ads-review", "fetch.mjs", { reads: { account: folderWith("a", { "account.json": { adAccount: "act_123456789" } }) }, writes: ["insights"], answers: meta, env: { META_ADS_TOKEN: "t" } });
    expect(review.code, review.last).toBe(0);
    expect(review.calls.every(c => c.method === "GET")).toBe(true);
  });
});
