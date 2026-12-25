// Two spaces, each with a director (team-lead) and a marketer (marketing-machine), from end to end (RFCs 0020 to
// 0023): a machine from before spaces is migrated, two spaces are added, both charts are installed in both through the
// catalog, the consent and the plan's steps run by the executors on the fake OpenClaw; the state document says each
// instance is as wanted, its chart's skills in its agent's own folder (a skill taken away: missing, with a todo that
// names it, and `alta status --todo` says so); the director proposes blocks
// through Alta's MCP server over HTTP with its instance's token, the owner confirms them, a flow held for them goes on;
// a thread between the two agents closes done; the lead's weekly request starts the marketer's flow of its space only;
// the owner keeps some fixes of an audit and only those reach the site's git folder; nothing of one space is seen from
// the other through Alta's tools; each agent of a space keeps OpenClaw's session tools (Alta adds no deny of its own),
// and the owner's own agents keep OpenClaw's defaults (the global config is the same after both spaces' charts come
// and go); removals
// leave the rest intact. One server process, a temporary home, the fakes (the agents are played by
// tests/fakes/openclaw/scenarios/space-team.mjs), ALTA_SANDBOX=1. Inngest is not run: an event's trigger is called as
// its worker calls it (runners/inngest/function.mjs `triggerHandler` → server/flows/triggers.mjs).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, ROOT, sandboxEnv, type Running } from "./helpers/server";
import { chartAt } from "./helpers/charts";
import { readJson } from "./helpers/charts";

const A = "maison-lune", B = "atelier-nord";
// The mind of each instance is the model of this machine: the fake Ollama is installed (its own folder on the search path).
const env = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "modules"), FAKE_OPENCLAW_SCENARIO: "space-team", ALTA_BIN_PATH: [join(ROOT, "tests/fakes/bin"), join(ROOT, "tests/fakes/ollama")].join(":") });
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);   // the in-process trigger of step 6 reads the same home as the server
const SITE = join(HOME, "sites", A);
// HOME too: a script step of a flow reads the owner's home folder from it (the site must be inside it).
Object.assign(env, { FAKE_SITE_FOLDER: SITE, HOME });
const state = (...p: string[]) => join(HOME, ".local/state/alta", ...p);
const json = (f: string) => readJson(f);
const oc = () => (existsSync(join(HOME, ".fake-openclaw-config.json")) ? json(join(HOME, ".fake-openclaw-config.json")) : {});
const ocAgents = () => Object.keys(json(join(HOME, ".fake-openclaw-agents.json")).__added ?? {});
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const git = (...a: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t.invalid", ...a], { cwd: SITE, encoding: "utf8" }).trim();

let srv: Running;
const OWNER_CONFIG = { "tools.agentToAgent": { enabled: true }, "agents.entries.operator.tools": { allow: ["read", "sessions_list", "sessions_history", "sessions_send"] }, "agents.entries.reviewer.tools": { profile: "messaging" } };
/** The fake OpenClaw's config as the owner had it before the first install (step 1). */
let globalBefore = "";
/** The fake's config file as it is, less the empty map of MCP servers its registry leaves once the last one is unset. */
const globalNow = (drop: string[] = []) => {
  const c = json(join(HOME, ".fake-openclaw-config.json"));
  if (c["mcp.servers"] && !Object.keys(c["mcp.servers"]).length) delete c["mcp.servers"];
  for (const k of drop) delete c[k];
  return JSON.stringify(c);
};
const H = () => ({ "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" });
const get = async (p: string) => { const r = await fetch(srv.base + p, { headers: H() }); return { status: r.status, body: await r.json() as any }; };
const post = async (p: string, b: unknown) => { const r = await fetch(srv.base + p, { method: "POST", headers: H(), body: JSON.stringify(b) }); return { status: r.status, body: await r.json() as any }; };

/** The install quest of an instance, as the app reads it (`GET /api/game?install=<space>/<chart>`). */
async function quest(space: string, chart: string, what = "install") {
  const g = await get(`/api/game?install=${space}/${chart}`);
  // A quest of default is named by its chart alone, as before spaces (RFC 0020 §5).
  const uid = space === "default" ? `core.${chart}.${what}` : `core.${space}.${chart}.${what}`;
  return g.body.game.branches.flatMap((b: any) => b.quests).find((q: any) => q.uid === uid);
}
/** Plans one step of the server's own quest, agrees, and waits for its end; returns the run. */
async function runStep(q: any, id: string) {
  const p = await post("/api/runs/plan", { quest: q.uid, step: id, values: {} });
  expect(p.status, `${q.uid}/${id}: ${JSON.stringify(p.body)}`).toBe(200);
  expect(p.body.card?.blocked, `${q.uid}/${id}`).toBeUndefined();
  const r = await post("/api/runs/run", { planId: p.body.planId, agree: true });
  expect(r.status, `${q.uid}/${id}: ${JSON.stringify(r.body)}`).toBe(200);
  let run = r.body;
  for (let i = 0; i < 200 && !["ok", "failed", "error", "cancelled"].includes(run?.state); i++) { await sleep(50); run = (await get(`/api/runs/${r.body.id}`)).body; }
  expect(run.state, `${q.uid}/${id}: ${JSON.stringify(run).slice(0, 600)}`).toBe("ok");
  return run;
}
/** Every action step of an instance's install quest, in order: the owner agrees to each card. */
async function install(space: string, chart: string) {
  const q = await quest(space, chart);
  expect(q, `${space}/${chart}`).toBeDefined();
  const ran: string[] = [];
  // Google's consent page is the owner's to answer: the Search Console sign-in is listed, never run here.
  const signins: string[] = [];
  for (const s of q.steps.filter((x: any) => x.run && x.kind !== "check")) {
    if (s.run.do === "connector.connect") { signins.push(s.id); continue; }
    await runStep(q, s.id); ran.push(s.id);
  }
  return { q, ran, signins };
}

/** Alta's MCP server over HTTP, as OpenClaw calls it: the instance's token from the runtime's .env. */
function tokenOf(space: string, chart: string) {
  const server = oc()["mcp.servers"]?.[altaName(space, chart)];
  expect(server, `${space}/${chart}: its Alta server in OpenClaw`).toBeDefined();
  const v = /\$\{([A-Z0-9_]+)\}/.exec(server.headers.Authorization)![1];
  const line = readFileSync(join(HOME, ".openclaw/.env"), "utf8").split("\n").find(l => l.startsWith(`${v}=`))!;
  return line.slice(v.length + 1).replace(/^"|"$/g, "").replace(/^Bearer /, "");
}
let altaName: (space: string, chart: string) => string;
let rpcId = 1;
const opened = new Set<string>();
async function mcp(token: string, name: string, args: unknown) {
  if (!opened.has(token)) {
    const i = await fetch(`${srv.base}/mcp`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ jsonrpc: "2.0", id: rpcId++, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "openclaw", version: "2026.12.10" } } }) });
    expect(i.status).toBe(200);
    opened.add(token);
  }
  const r = await fetch(`${srv.base}/mcp`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ jsonrpc: "2.0", id: rpcId++, method: "tools/call", params: { name, arguments: args } }) });
  const body = await r.text();
  expect(r.status, body).toBe(200);
  const j = JSON.parse(body);
  expect(j.result, body).toBeDefined();
  return j.result;
}

beforeAll(async () => {
  ({ altaServerName: altaName } = await import("../core/spaces/spaces"));
  // A machine from before spaces: an agent chart and the machine's own charts, recorded where they were.
  for (const [id, folder, version] of [["teaser-editor", join(ROOT, "examples/chart-agent/teaser-editor"), "0.1.0"], ["alta-os", join(ROOT, "engine"), "0.9.0"], ["flows-inngest", join(ROOT, "modules/flows-inngest"), "0.5.0"]]) {
    mkdirSync(state("charts", id, "releases"), { recursive: true });
    writeFileSync(state("charts", id, "release.json"), JSON.stringify({ chart: id, version, revision: 1, installedAt: "2026-01-01T00:00:00.000Z", conditions: {}, folder }));
    writeFileSync(state("charts", id, "releases", "1.json"), JSON.stringify({ chart: id, revision: 1, version, date: "2026-01-01T00:00:00.000Z", reason: "install" }));
  }
  // The site of the first space: a git folder of the owner's home, one commit.
  mkdirSync(SITE, { recursive: true });
  writeFileSync(join(SITE, "index.html"), '<html><head><title>Home</title><meta name="description" content=""></head><body><h1>Welcome</h1></body></html>\n');
  git("init", "-q", "-b", "main"); git("add", "index.html"); git("commit", "-q", "-m", "first");
  // The owner's own OpenClaw config, from before Alta: agents outside any space that talk to one another through
  // OpenClaw's session tools (OpenClaw's default visibility, `all`, left unset).
  writeFileSync(join(HOME, ".fake-openclaw-config.json"), JSON.stringify(OWNER_CONFIG));
  srv = await launchServer(["--allow-install", "--allow-setup", "--allow-ask", "--allow-flows"], { env, home: HOME });
}, 60000);
afterAll(() => srv?.stop());

describe("two spaces, each with a director and a marketer, on the fake OpenClaw", () => {
  it("1. migrates the machine from before spaces, then adds two spaces", async () => {
    expect(srv.out()).toContain("Spaces: teaser-editor moved to the space default.");
    expect(json(state("spaces/default/charts/teaser-editor/release.json"))).toMatchObject({ chart: "teaser-editor", space: "default" });
    expect(json(state("charts/alta-os/release.json"))).toMatchObject({ space: "machine" });
    for (const [id, title] of [[A, "Maison Lune"], [B, "Atelier Nord"]]) expect((await post("/api/spaces", { id, title })).status).toBe(201);
    expect(json(join(HOME, ".config/alta/spaces.json")).spaces.map((s: any) => s.id)).toEqual(["default", A, B]);
    globalBefore = readFileSync(join(HOME, ".fake-openclaw-config.json"), "utf8");
    expect(JSON.parse(globalBefore)).toEqual(OWNER_CONFIG);
  });

  it("2. installs team-lead then marketing-machine in both spaces through the catalog, the consent and the plan's steps, with different values; refuses a member without a lead", async () => {
    // Both charts are in the catalog of each space.
    const cat = await get(`/api/charts?space=${B}`);
    expect(cat.body.charts.map((c: any) => c.id)).toEqual(expect.arrayContaining(["team-lead", "marketing-machine"]));
    // A member first: refused, its space has no lead.
    const early = await post("/api/charts/consent", { id: "marketing-machine", space: B });
    expect(early.status).toBe(409);
    expect(early.body.reason).toBe("RoleMissing");
    for (const [space, day] of [[A, "friday"], [B, "monday"]]) {
      expect((await post("/api/charts/consent", { id: "team-lead", space })).body).toMatchObject({ written: true, quest: `core.${space}.team-lead.install` });
      expect((await post("/api/charts/answer", { id: "team-lead", space, need: "mind", provider: "local" })).status).toBe(200);
      expect((await post("/api/charts/answer", { id: "team-lead", space, need: "channel", provider: "inbox" })).status).toBe(200);
      expect((await post("/api/charts/answer", { id: "team-lead", space, value: "report-day", answer: day })).status).toBe(200);
      const { ran } = await install(space, "team-lead");
      expect(ran).toContain("part-agent-director");
      expect(ran).toContain(`part-auto-report-${day}`);
    }
    for (const [space, seo, blog] of [[A, true, true], [B, false, true]] as const) {
      expect((await post("/api/charts/consent", { id: "marketing-machine", space })).body).toMatchObject({ written: true, quest: `core.${space}.marketing-machine.install` });
      for (const [v, x] of [["seo-audit", seo], ["blog-daily", blog], ["ai-visibility", false]] as const)
        expect((await post("/api/charts/answer", { id: "marketing-machine", space, value: v, answer: x })).status, `${space} ${v}`).toBe(200);
      const { ran, signins } = await install(space, "marketing-machine");
      expect(ran).toContain("part-agent-marketer");
      expect(ran.includes("part-flow-seo-audit")).toBe(seo);
      // The audit reads Search Console itself: its sign-in comes with the audit, and only with it.
      expect(signins).toEqual(seo ? ["signin-search-console"] : []);
      expect(ran).toContain("part-flow-marketing-week");
      expect(ran).not.toContain("part-flow-ai-visibility");
    }
    for (const space of [A, B]) for (const chart of ["team-lead", "marketing-machine"])
      expect(json(state("spaces", space, "charts", chart, "release.json"))).toMatchObject({ chart, space });
  }, 120000);

  it("3. on the fake OpenClaw: each agent of each space, its own Alta server, tools held to it, agents it may reach, within OpenClaw's limits", async () => {
    const cfg = oc();
    const agents = ocAgents();
    for (const space of [A, B]) {
      const director = `${space}--director`, marketer = `${space}--marketer`;
      expect(agents).toEqual(expect.arrayContaining([director, marketer]));
      for (const [agent, chart] of [[director, "team-lead"], [marketer, "marketing-machine"]]) {
        expect(agent.length).toBeLessThanOrEqual(64);
        expect(agent).toMatch(/^[a-z][a-z0-9-]{0,63}$/);
        const server = altaName(space, chart);
        expect(server).toMatch(/^alta-[0-9a-f]{10}$/);
        expect(cfg["mcp.servers"][server]).toMatchObject({ url: `${srv.base}/mcp`, transport: "streamable-http" });
        const tools = cfg[`agents.entries.${agent}.tools`];
        const mcpUnits = tools.allow.filter((u: string) => u.includes("__"));
        expect(mcpUnits.length).toBeGreaterThan(0);
        // Only its own instance's server: never another instance's, never the bare `alta`.
        // Only its own instance's servers: its Alta server, and its chart's own servers by the space's name for them
        // (`<space>--meta-ads`); never another instance's, never the bare `alta` or a bare server name.
        expect(mcpUnits.every((u: string) => u.startsWith(`${server}__`) || u.startsWith(`${space}--meta-ads__`)), agent).toBe(true);
        for (const u of mcpUnits) expect(u.length).toBeLessThanOrEqual(64);
        // Agent to agent: the adapter holds an agent to the agents of its own instance; each chart has one agent.
        expect(tools.agentToAgent).toEqual({ send: [] });
        expect(cfg[`agents.entries.${agent}.subagents`]).toEqual({ allowAgents: [agent] });
      }
    }
    // Each agent of a space keeps OpenClaw's session tools (alta-runtime §2.2a): its deny is its chart's own tool
    // policy in OpenClaw's names (team-lead's `agent.send` deny is OpenClaw's `sessions_send`), and nothing more of Alta's.
    const { toolsOf } = await import("../runtimes/openclaw/exec/agent-chart.mjs" as any);
    for (const space of [A, B]) for (const [agent, chart] of [[`${space}--director`, "team-lead"], [`${space}--marketer`, "marketing-machine"]]) {
      const tools = cfg[`agents.entries.${agent}.tools`];
      const own = chartAt(join(ROOT, "modules", chart, "chart.json")).agents[0].permissions.tools;
      expect(tools.deny, agent).toEqual(toolsOf(own, altaName(space, chart)).deny);
      expect(tools.deny, agent).not.toContain("group:sessions");
    }
    // Nothing global changed: OpenClaw's visibility is left to its default, the owner's own agents keep their entries,
    // and no release keeps a value of a runtime's setting to put back.
    expect(cfg["tools.sessions.visibility"]).toBeUndefined();
    for (const [k, v] of Object.entries(OWNER_CONFIG)) expect(cfg[k], k).toEqual(v);
    for (const space of [A, B]) for (const chart of ["team-lead", "marketing-machine"])
      expect(json(state("spaces", space, "charts", chart, "release.json")).separation, `${space}/${chart}`).toBeUndefined();
    // OpenClaw writes the Name line of IDENTITY.md as it adds an agent: the chart's texts are put back, so nothing reads
    // as edited by hand and the next version installs without "replace edited".
    for (const space of [A, B]) for (const chart of ["team-lead", "marketing-machine"])
      expect((await post("/api/charts/template", { id: chart, space, values: {} })).body.edited, `${space}/${chart}`).toEqual({ state: "same", files: [] });
  });

  it("3a. the agent's step: its card and its words promise nothing about the session tools; its proof is the plain agent proof", async () => {
    const q = await quest(A, "team-lead");
    const step = q.steps.find((x: any) => x.id === "part-agent-director");
    expect(step.hint).toBeUndefined();
    const card = (await post("/api/runs/plan", { quest: q.uid, step: "part-agent-director", values: {} })).body.card;
    expect(card.body.en).toContain("OpenClaw adds the agent with the tools its chart allows.");
    expect(JSON.stringify(card)).not.toMatch(/session tools|outils de session|group:sessions|sessions\.visibility/);
    expect(step.check.of).toContainEqual({ type: "agent", id: `${A}--director` });
    expect(JSON.stringify(step.check)).not.toContain("apart");
    const key = (c: any) => JSON.stringify(Object.keys(c).sort().reduce((o: any, k) => ({ ...o, [k]: c[k] }), {}));
    const g = await get(`/api/game?install=${A}/team-lead&fresh=1`);
    expect(g.body.checks[key(step.check)]?.status).toBe("pass");
  }, 30000);

  it("3b. the state document: each instance as wanted, the skills of its chart in its agent's own folder; a skill gone is missing, with a todo that names it", async () => {
    const { systemLines } = await import("../tools/cli/src/release");
    const added = () => json(join(HOME, ".fake-openclaw-agents.json")).__added ?? {};
    // Its skills come from its plugins (alta-chart §10b): the chart is read as every reader of the server reads it.
    const { readChart } = await import("../server/lib/chart-file.mjs" as any);
    const allSkills = (chart: string): string[] => readChart(join(ROOT, "modules", chart)).skills.map((s: any) => s.slug);
    // A skill of a mission comes only with its mission (alta-chart §9): A's marketer has the SEO audit and the blog on,
    // B's the blog only (step 2); the director's skills belong to no value.
    const MISSIONS: Record<string, string[]> = { [A]: ["seo-audit", "blog-daily"], [B]: ["blog-daily"] };
    const skillsOf = (chart: string, space: string) => (chart === "marketing-machine" ? MISSIONS[space] : allSkills(chart));
    // The fake answers each agent's skills as OpenClaw does: its own folder's included.
    for (const space of [A, B]) for (const [agent, chart] of [["director", "team-lead"], ["marketer", "marketing-machine"]]) {
      const ws = added()[`${space}--${agent}`].workspace;
      for (const slug of allSkills(chart)) expect(existsSync(join(ws, "skills", slug, "SKILL.md")), `${space}/${agent}: ${slug}`).toBe(skillsOf(chart, space).includes(slug));
      const listed = JSON.parse(execFileSync(join(ROOT, "tests/fakes/openclaw/openclaw"), ["skills", "list", "--agent", `${space}--${agent}`, "--json"], { env: { ...process.env, ...env }, encoding: "utf8" }));
      expect(listed.skills.map((x: any) => x.name)).toEqual(expect.arrayContaining(skillsOf(chart, space)));
    }
    /** The document, once it says what `ok` waits for (it is written in the background after each run). */
    const docWhen = async (ok: (d: any) => boolean) => {
      let d: any;
      for (let i = 0; i < 100; i++) { d = (await get("/api/system")).body; if (d?.releases && ok(d)) return d; await sleep(100); }
      return d;
    };
    const rel = (d: any, space: string, chart: string) => d.releases.find((r: any) => r.space === space && r.chart === chart);
    const skill = (d: any, space: string, chart: string, slug: string) => rel(d, space, chart)?.objects.find((o: any) => o.kind === "skill" && o.id.endsWith(`/skill/${slug}`));
    const synced = (d: any) => [A, B].every(sp => ["team-lead", "marketing-machine"].every(c => rel(d, sp, c)?.sync === "synced"));
    let d = await docWhen(synced);
    for (const space of [A, B]) for (const chart of ["team-lead", "marketing-machine"]) {
      expect(rel(d, space, chart), `${space}/${chart}: ${JSON.stringify(rel(d, space, chart)?.objects?.filter((o: any) => o.sync !== "synced"))}`).toMatchObject({ sync: "synced" });
      for (const slug of allSkills(chart)) {
        if (skillsOf(chart, space).includes(slug)) expect(skill(d, space, chart, slug)).toMatchObject({ sync: "synced" });
        else expect(skill(d, space, chart, slug), `${space}/${chart}: ${slug} of a mission off is not wanted`).toBeUndefined();
      }
      expect(d.todo.filter((t: any) => t.space === space && t.chart === chart)).toEqual([]);
    }
    // The other days' reports, created off with the director, are its chart's: never outside any chart.
    expect((d.outside ?? []).filter((x: any) => /report-/.test(x.id))).toEqual([]);
    expect(systemLines(d, { todo: true, space: A }).slice(1)).toEqual(["nothing to do"]);
    // `--space` shows the space's releases.
    const lines = systemLines(d, { space: A });
    expect(lines.join("\n")).toMatch(/Maison Lune \(maison-lune\)/);
    expect(lines.some(l => l.trim().startsWith("team-lead ") && l.includes(readChart(join(ROOT, "modules/team-lead")).version))).toBe(true);
    expect(lines.some(l => l.trim().startsWith("marketing-machine ") && l.includes(` ${json(join(ROOT, "modules/marketing-machine/chart.json")).version}`))).toBe(true);

    // A skill taken out of the director's folder: missing, and a todo of the step that creates the agent names it.
    const ws = added()[`${A}--director`].workspace;
    const gone = join(ws, "skills", "lead-interview"), aside = join(HOME, "lead-interview.aside");
    execFileSync("mv", [gone, aside]);
    await post("/api/charts/answer", { id: "team-lead", space: A, value: "report-day", answer: "friday" });   // a write: the document is made again
    d = await docWhen(x => skill(x, A, "team-lead", "lead-interview")?.health === "missing");
    const o = skill(d, A, "team-lead", "lead-interview");
    expect(o).toMatchObject({ sync: "out-of-sync", health: "missing", reason: "ObjectMissing", title: { en: "The interview of the owner" } });
    expect(rel(d, A, "team-lead").sync).toBe("out-of-sync");
    const todo = d.todo.find((t: any) => t.space === A && t.chart === "team-lead");
    expect(todo).toMatchObject({ step: "part-agent-director", why: "ObjectMissing", objects: [o.id] });
    const lt = systemLines(d, { todo: true, space: A });
    expect(lt[1]).toMatch(/ABOUT$/);
    expect(lt.find(l => l.includes("team-lead"))).toMatch(/The interview of the owner$/);
    // The step's proof reads the agent's skills: done again, it is proven only when the skill is back.
    const q = await quest(A, "team-lead");
    expect(JSON.stringify(q.steps.find((x: any) => x.id === "part-agent-director").check)).toContain(`"agent":"${A}--director"`);
    execFileSync("mv", [aside, gone]);
    await post("/api/charts/answer", { id: "team-lead", space: A, value: "report-day", answer: "friday" });
    d = await docWhen(x => skill(x, A, "team-lead", "lead-interview")?.sync === "synced");
    expect(d.todo.filter((t: any) => t.space === A && t.chart === "team-lead")).toEqual([]);
  }, 60000);

  let docA = "";
  it("4. the director proposes blocks over MCP with its token; they are decisions of its space; the owner confirms them; a flow held for them goes on", async () => {
    const lead = tokenOf(A, "team-lead"), member = tokenOf(A, "marketing-machine");
    // A flow that requires blocks does not start before they are proposed.
    const before = await post(`/api/flows/${A}--blog-daily/runs`, { inputs: { review: "drafts" }, engine: "local" });
    expect(before.status).toBe(409);
    expect(before.body.reason).toBe("BlocksWaiting");
    for (const [block, text] of [["offer", "Scented candles poured by hand in Lyon, 18 to 40 euros."], ["audience", "Shops and hotels of the region."], ["goals", "Double the online sales in 90 days."], ["voice", "Short, warm, no superlatives."], ["positioning", "Natural wax, local."]]) {
      const r = await mcp(lead, "knowledge_propose", { block, text });
      expect(r.isError, `${block}: ${JSON.stringify(r)}`).toBe(false);
    }
    // A member proposes its own chart's block the same way.
    expect((await mcp(member, "knowledge_propose", { block: "marketing-machine/site", text: `The source of the site is the git folder ${SITE}; articles in content/blog.` })).isError).toBe(false);
    // The proposals wait for the owner, as decisions of that space only.
    let dA: any;
    for (let i = 0; i < 100; i++) { dA = await get(`/api/decisions?space=${A}`); if ((dA.body.open ?? []).some((d: any) => d.block === "offer" || JSON.stringify(d).includes('"offer"'))) break; await sleep(100); }
    const dB = await get(`/api/decisions?space=${B}`);
    const blocksOf = (d: any) => JSON.stringify(d.body.open ?? []);
    expect(blocksOf(dA)).toContain("offer");
    expect((dA.body.open ?? []).every((d: any) => d.space === A)).toBe(true);
    expect(blocksOf(dB)).not.toContain("Scented candles");
    expect(JSON.stringify(dB.body).includes(A)).toBe(false);
    // The flow starts now (proposed is enough to start), and its step that requires confirmed blocks is held.
    const started = await post(`/api/flows/${A}--blog-daily/runs`, { inputs: { review: "drafts" }, engine: "local" });
    expect(started.status, JSON.stringify(started.body)).toBe(201);
    const runId = started.body.run?.id ?? started.body.id;
    let run: any;
    for (let i = 0; i < 100; i++) { run = json(join(HOME, ".local/state/alta/flows/runs", runId, "run.json")); if (run.steps.gather?.state === "asking") break; await sleep(50); }
    expect(run.space).toBe(A);
    expect(run.steps.gather).toMatchObject({ state: "asking", note: "block:offer" });
    // The owner confirms, through the route of the profile.
    const profile = (await get(`/api/spaces/${A}/profile`)).body;
    for (const key of ["offer", "voice", "marketing-machine/site"]) {
      const rev = profile.blocks?.[key]?.rev ?? (profile.blocks ?? []).find?.((b: any) => b.key === key)?.rev;
      const path = key.includes("/") ? `/api/spaces/${A}/profile/${key}` : `/api/spaces/${A}/profile/${key}`;
      const c = await post(path, { do: "confirm", rev });
      expect(c.status, `${key}: ${JSON.stringify(c.body)}`).toBe(200);
    }
    for (let i = 0; i < 200; i++) { run = json(join(HOME, ".local/state/alta/flows/runs", runId, "run.json")); if (run.steps.choose?.state === "asking") break; await sleep(50); }
    expect(run.steps.gather.state).toBe("done");
    expect(run.steps.choose.state).toBe("asking");
    docA = runId;
  }, 60000);

  let threadA = "";
  it("5. the director opens a thread with the marketer for a task of the contract; the fake runtime answers; it closes done; its result is a document of that space only", async () => {
    const lead = tokenOf(A, "team-lead");
    const o = await mcp(lead, "thread_open", { to: "role:member", subject: "A paused ad for the winter candles", text: "Prepare an ad for the winter candles, paused, 5 euros a day.", task: "ad" });
    expect(o.isError, JSON.stringify(o)).toBe(false);
    threadA = o.structuredContent?.thread ?? JSON.parse(o.content[0].text).thread;
    let t: any;
    for (let i = 0; i < 200; i++) { t = (await get(`/api/threads/${threadA}`)).body; if (t.thread?.state === "closed") break; await sleep(50); }
    expect(t.thread).toMatchObject({ state: "closed", result: { state: "done" }, from: { chart: "team-lead", agent: "director" }, to: { chart: "marketing-machine", agent: "marketer" } });
    const docs = (await get(`/api/spaces/${A}/documents?kind=thread.result`)).body.rows;
    const doc = docs.find((d: any) => d.title === "A paused ad for the winter candles");
    expect(doc).toMatchObject({ kind: "thread.result", by: "engine" });
    expect(t.thread.result.document ?? doc.id).toBe(doc.id);
    expect(JSON.stringify((await get(`/api/spaces/${A}/documents/${doc.id}`)).body)).toContain(threadA);
    for (const other of [B, "default"]) expect((await get(`/api/spaces/${other}/documents?kind=thread.result`)).body.rows ?? []).toEqual([]);
  }, 60000);

  it("6. the lead's report.requested in one space starts the marketer's week flow in that space only", async () => {
    const lead = tokenOf(B, "team-lead");
    // The marketer's part of the week waits for the lead's goals of its space.
    expect((await mcp(lead, "knowledge_propose", { block: "goals", text: "Ten new workshop bookings a month." })).isError).toBe(false);
    const said = await mcp(lead, "event_emit", { name: "chart.team-lead.report.requested", data: { week: "2026-W51" } });
    expect(said.isError, JSON.stringify(said)).toBe(false);
    const ev = (await get(`/api/events?space=${B}&name=chart.team-lead.report.requested`)).body.events.at(-1);
    expect(ev).toMatchObject({ name: "chart.team-lead.report.requested", space: B });
    // As the Inngest worker does for each flow whose trigger names the event: Inngest hands the event's data with its space.
    const { triggerHandler } = await import("../runners/inngest/function.mjs" as any);
    const { listLibrary } = await import("../server/flows/store.mjs" as any);
        const started: { key: string; r: any }[] = [];
    for (const f of listLibrary()) (f.flow?.on ?? []).forEach((t: any, i: number) => {
      if (t.event === ev.name) started.push({ key: f.id, r: null }), started.at(-1)!.r = triggerHandler(f.id, i)({ event: { id: ev.id, name: `alta/${ev.name}`, data: { ...ev.data, source: ev.source, space: ev.space } }, step: { run: async (_: string, fn: any) => fn(), sendEvent: async () => ({ ids: [] }) } });
    });
    const out = await Promise.all(started.map(async s => ({ key: s.key, r: await s.r })));
    const runs = readdirSync(join(HOME, ".local/state/alta/flows/runs")).map(id => json(join(HOME, ".local/state/alta/flows/runs", id, "run.json")));
    const weeks = runs.filter((r: any) => r.flow.id === "marketing-week" && r.cause?.event === ev.name);
    expect(weeks.map((r: any) => r.space)).toEqual([B]);
    expect(weeks[0].inputs).toMatchObject({ week: "2026-W51" });
    expect(out.find(x => x.key === `${B}--marketing-week`)?.r).toMatchObject({ started: true });
    expect(out.find(x => x.key === `${A}--marketing-week`)?.r).toEqual({ started: false, why: `the event is not of the space ${A}` });
    expect(runs.some((r: any) => r.flow.id === "marketing-week" && r.space === A)).toBe(false);
  }, 60000);

  it("7. a pick of the audit offers its fixes; the owner keeps two; only those reach the site's git folder", async () => {
    const r = await post(`/api/flows/${A}--seo-audit/runs`, { inputs: {}, engine: "local" });
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    const id = r.body.run?.id ?? r.body.id;
    let run: any;
    for (let i = 0; i < 300; i++) { run = json(join(HOME, ".local/state/alta/flows/runs", id, "run.json")); if (run.steps.choose?.state === "asking" || run.state === "failed") break; await sleep(50); }
    expect(run.state, JSON.stringify(run.steps)).toBe("asking");
    const shown = (await get(`/api/flows/runs/${id}`)).body;
    expect(JSON.stringify(shown)).toContain("home-description");
    const a = await post(`/api/flows/runs/${id}/answer`, { key: "choose", picked: ["home-title", "home-heading"] });
    expect(a.status, JSON.stringify(a.body)).toBe(200);
    for (let i = 0; i < 300; i++) { run = json(join(HOME, ".local/state/alta/flows/runs", id, "run.json")); if (["done", "failed"].includes(run.state)) break; await sleep(50); }
    expect(run.state, JSON.stringify(run.steps)).toBe("done");
    const applied = json(join(HOME, ".local/state/alta/flows/runs", id, "work/applied/applied.json"));
    expect(applied.applied.map((x: any) => x.id), JSON.stringify(applied)).toEqual(["home-title", "home-heading"]);
    const page = git("show", `${applied.branch}:index.html`);
    expect(page).toContain("<title>Scented candles · Maison Lune</title>");
    expect(page).toContain("<h1>Candles poured by hand</h1>");
    expect(page).toContain('<meta name="description" content="">');
    // The owner's checkout is as it was.
    expect(readFileSync(join(SITE, "index.html"), "utf8")).toContain("<title>Home</title>");
  }, 60000);

  it("8. nothing of one space is seen from the other's token", async () => {
    const b = tokenOf(B, "team-lead");
    const read = await mcp(b, "knowledge_read", { block: "offer" });
    expect(JSON.stringify(read)).not.toContain("Scented candles");
    const search = await mcp(b, "knowledge_search", { q: "candles" });
    expect(JSON.stringify(search)).not.toContain(threadA);
    const thread = await mcp(b, "thread_read", { thread: threadA });
    expect(thread.isError).toBe(true);
    expect(JSON.stringify((await get(`/api/threads?space=${B}`)).body)).not.toContain(threadA);
    expect(JSON.stringify((await get(`/api/events?space=${B}`)).body)).not.toContain(threadA);
    expect(JSON.stringify((await get(`/api/decisions?space=${B}`)).body)).not.toContain("Scented candles");
  });

  it("9. removing marketing-machine from one space leaves the rest; removing a space stops its threads and archives its folders", async () => {
    // What the marketer wrote in its workspace: OpenClaw deletes the workspace with the agent (the fake as the real one),
    // so the removal copies it into the archive of the removed instance first.
    const ws = join(HOME, ".openclaw", `workspace-${B}--marketer`);
    mkdirSync(join(ws, "memory"), { recursive: true });
    writeFileSync(join(ws, "memory", "notes.md"), "The spring range sells best on Fridays.\n");
    const wsFiles = execFileSync("find", [ws, "-type", "f"], { encoding: "utf8" }).trim().split("\n").map(f => f.slice(ws.length + 1)).sort();
    expect((await post("/api/charts/remove", { id: "marketing-machine", space: B })).body).toMatchObject({ quest: `core.${B}.marketing-machine.remove` });
    const rm = await quest(B, "marketing-machine", "remove");
    const archiveOf = `.local/share/archive/${new Date().toISOString().slice(0, 10)}/spaces/${B}/alta-charts/marketing-machine`;
    const card = (await post("/api/runs/plan", { quest: rm.uid, step: "undo-agent-marketer", values: {} })).body.card;
    expect(card.body.en).toContain(`~/${archiveOf}/workspace-${B}--marketer.<time>/`);
    expect(card.body.en).toContain("OpenClaw deletes its folder");
    expect(card.body.fr).toContain("OpenClaw efface son dossier");
    // Only what the release holds is undone: B's marketer was installed with the SEO audit and AI visibility off.
    expect(rm.steps.map((x: any) => x.id)).not.toContain("undo-flow-seo-audit");
    expect(rm.steps.map((x: any) => x.id)).not.toContain("undo-flow-ai-visibility");
    expect(rm.steps.map((x: any) => x.id)).toContain("undo-flow-blog-daily");
    // The removal's own words: the folder of the archive; nothing about a setting of the runtime (none was changed).
    const t = (await post("/api/charts/template", { id: "marketing-machine", space: B })).body.plan.remove.summary;
    expect(t.en).toContain(`copied to the archive, in ~/${archiveOf}/, before`);
    expect(t.fr).toContain(`copié aux archives, dans ~/${archiveOf}/, avant`);
    expect(t.en).not.toMatch(/setting|tools\.sessions/);
    expect(t.fr).not.toMatch(/réglage|tools\.sessions/);
    expect(rm.steps.some((x: any) => /separate/.test(x.id) || String(x.run?.do).startsWith("runtime.config"))).toBe(false);
    for (const s of rm.steps.filter((x: any) => x.run)) await runStep(rm, s.id);
    expect((await post("/api/charts/forget", { id: "marketing-machine", space: B })).status).toBe(200);
    expect(ocAgents()).not.toContain(`${B}--marketer`);
    expect(existsSync(ws)).toBe(false);
    expect(existsSync(join(HOME, ".openclaw/agents", `${B}--marketer`))).toBe(false);   // the empty folder OpenClaw left
    const copies = readdirSync(join(HOME, archiveOf)).filter(f => f.startsWith(`workspace-${B}--marketer.`));
    expect(copies).toHaveLength(1);
    const copy = join(HOME, archiveOf, copies[0]);
    expect(execFileSync("find", [copy, "-type", "f"], { encoding: "utf8" }).trim().split("\n").map(f => f.slice(copy.length + 1)).sort()).toEqual(wsFiles);
    expect(readFileSync(join(copy, "memory", "notes.md"), "utf8")).toContain("Fridays");
    expect(readdirSync(join(HOME, archiveOf)).some(f => f.startsWith("release."))).toBe(true);   // beside the release record
    expect(ocAgents()).toEqual(expect.arrayContaining([`${B}--director`, `${A}--director`, `${A}--marketer`]));
    expect(oc()["mcp.servers"][altaName(B, "marketing-machine")]).toBeUndefined();
    expect(oc()["mcp.servers"][altaName(A, "marketing-machine")]).toBeDefined();
    expect(existsSync(state("spaces", B, "charts/marketing-machine/release.json"))).toBe(false);
    expect(existsSync(state("spaces", A, "charts/marketing-machine/release.json"))).toBe(true);
    expect(existsSync(join(HOME, ".local/state/alta/flows/spaces", B, "marketing-week"))).toBe(false);
    expect(existsSync(join(HOME, ".local/state/alta/flows/spaces", A, "marketing-week"))).toBe(true);
    // A thread of A still waiting when its space goes: the marketer takes its time over it (the scenario).
    const o = await mcp(tokenOf(A, "team-lead"), "thread_open", { to: "role:member", subject: "The spring candles", text: "Prepare the spring range.", task: "ad" });
    expect(o.isError, JSON.stringify(o)).toBe(false);
    const waiting = o.structuredContent?.thread ?? JSON.parse(o.content[0].text).thread;
    expect((await get(`/api/threads/${waiting}`)).body.thread.state).toBe("waiting");
    // Then the space A goes: its charts first (RFC 0020 §10: members, then the lead), then the space.
    for (const chart of ["marketing-machine", "team-lead"]) {
      await post("/api/charts/remove", { id: chart, space: A });
      const q = await quest(A, chart, "remove");
      expect(q.steps.some((x: any) => /separate/.test(x.id) || String(x.run?.do).startsWith("runtime.config"))).toBe(false);
      for (const s of q.steps.filter((x: any) => x.run)) await runStep(q, s.id);
      expect((await post("/api/charts/forget", { id: chart, space: A })).status).toBe(200);
    }
    const plan = await post(`/api/spaces/${A}/remove/plan`, {});
    expect(plan.status, JSON.stringify(plan.body)).toBe(200);
    const done = await post(`/api/spaces/${A}/remove`, { digest: plan.body.plan.digest });
    expect(done.status, JSON.stringify(done.body)).toBe(200);
    expect(json(join(HOME, ".config/alta/spaces.json")).spaces.map((s: any) => s.id)).toEqual(["default", B]);
    expect(existsSync(state("spaces", A))).toBe(false);
    // The thread that was waiting was stopped (by its member's removal, the first step of the space's removal), and the
    // space's folders are in the archive, nothing deleted: the thread is there, closed as stopped.
    expect(done.body.removed.archived.length).toBeGreaterThan(0);
    const archive = join(HOME, ".local/share/archive", new Date().toISOString().slice(0, 10), "spaces", A);
    const files = execFileSync("find", [archive, "-name", "*.json"], { encoding: "utf8" });
    const kept = files.split("\n").filter(f => f.includes(waiting) && f.endsWith(".json")).map(f => readFileSync(f, "utf8")).join("");
    expect(kept, files).toContain('"stopped"');
    expect(JSON.stringify((await get(`/api/threads?space=${A}&state=waiting`)).body)).not.toContain(waiting);
    expect(ocAgents()).toEqual(expect.arrayContaining([`${B}--director`]));
    expect(ocAgents().some(a => a.startsWith(`${A}--`))).toBe(false);
    // The agents of A left OpenClaw's config with them; nothing global was written.
    expect(Object.keys(oc()).some(k => k.startsWith(`agents.entries.${A}--`))).toBe(false);
    expect(oc()["tools.sessions.visibility"]).toBeUndefined();
  }, 120000);

  it("10. once the last instance of a space is removed, OpenClaw's config is the owner's again, byte for byte", async () => {
    await post("/api/charts/remove", { id: "team-lead", space: B });
    const q = await quest(B, "team-lead", "remove");
    expect(q.steps.some((x: any) => /separate/.test(x.id) || String(x.run?.do).startsWith("runtime.config"))).toBe(false);
    for (const s of q.steps.filter((x: any) => x.run)) await runStep(q, s.id);
    expect((await post("/api/charts/forget", { id: "team-lead", space: B })).status).toBe(200);
    expect(ocAgents().some(a => a.startsWith(`${A}--`) || a.startsWith(`${B}--`))).toBe(false);
    expect(globalNow()).toBe(globalBefore);
  }, 120000);

  it("11. a machine that still holds tools.sessions.visibility from an earlier install: nothing changes it, nothing asks for it", async () => {
    const cfg = join(HOME, ".fake-openclaw-config.json");
    writeFileSync(cfg, JSON.stringify({ ...oc(), "tools.sessions.visibility": "agent" }));
    expect((await post("/api/charts/consent", { id: "team-lead", space: B })).body).toMatchObject({ written: true });
    expect((await post("/api/charts/answer", { id: "team-lead", space: B, need: "mind", provider: "local" })).status).toBe(200);
    expect((await post("/api/charts/answer", { id: "team-lead", space: B, need: "channel", provider: "inbox" })).status).toBe(200);
    const { q, ran } = await install(B, "team-lead");
    expect(ran).toContain("part-agent-director");
    expect(q.steps.some((x: any) => /separate|visibility/.test(JSON.stringify(x)) || String(x.run?.do).startsWith("runtime.config"))).toBe(false);
    expect(oc()["tools.sessions.visibility"]).toBe("agent");
    expect(oc()[`agents.entries.${B}--director.tools`].deny).not.toContain("group:sessions");
    // The machine's document wants nothing of it.
    expect(JSON.stringify((await get("/api/system")).body)).not.toContain("tools.sessions.visibility");
    await post("/api/charts/remove", { id: "team-lead", space: B });
    const rm = await quest(B, "team-lead", "remove");
    expect(rm.steps.some((x: any) => /separate/.test(x.id) || String(x.run?.do).startsWith("runtime.config"))).toBe(false);
    for (const s of rm.steps.filter((x: any) => x.run)) await runStep(rm, s.id);
    expect((await post("/api/charts/forget", { id: "team-lead", space: B })).status).toBe(200);
    expect(oc()["tools.sessions.visibility"]).toBe("agent");
    expect(globalNow(["tools.sessions.visibility"])).toBe(globalBefore);
  }, 120000);

  it("12. on This machine (default) the machine's main agent is the lead: a member is added without a director; directing is off, then on (team-lead on the main agent), then off again, the main agent's config the same byte for byte", async () => {
    const D = "default";
    const fakeAgents = () => readFileSync(join(HOME, ".fake-openclaw-agents.json"), "utf8");
    const mainSkills = () => { try { return readdirSync(join(HOME, ".openclaw/workspace/skills")).sort(); } catch { return []; } };
    const jobs = () => (existsSync(join(HOME, ".fake-openclaw-cron.json")) ? json(join(HOME, ".fake-openclaw-cron.json")) : []);
    const docWhen = async (ok: (d: any) => boolean) => {
      let d: any;
      for (let i = 0; i < 100; i++) { d = (await get("/api/system")).body; if (d?.spaces && ok(d)) return d; await sleep(100); }
      return d;
    };
    // The catalog of default: the member is offered (the main agent holds lead); team-lead is the main agent's option.
    const cat = (await get(`/api/charts?space=${D}`)).body.charts;
    const tl = cat.find((c: any) => c.id === "team-lead"), mm = cat.find((c: any) => c.id === "marketing-machine");
    expect(mm.blocked).toBeUndefined();
    expect(tl).toMatchObject({ roles: { lead: "director" }, onMain: ["director"] });
    expect(tl.blocked).toBeUndefined();
    // A member on default: no director asked for.
    expect((await post("/api/charts/consent", { id: "marketing-machine", space: D })).body).toMatchObject({ written: true });
    for (const [v, x] of [["seo-audit", false], ["blog-daily", false], ["ai-visibility", false]] as const)
      expect((await post("/api/charts/answer", { id: "marketing-machine", space: D, value: v, answer: x })).status).toBe(200);
    expect((await post("/api/charts/answer", { id: "marketing-machine", space: D, need: "mind", provider: "local" })).status).toBe(200);
    expect((await post("/api/charts/answer", { id: "marketing-machine", space: D, need: "channel", provider: "inbox" })).status).toBe(200);
    expect((await install(D, "marketing-machine")).ran).toContain("part-agent-marketer");
    expect(ocAgents()).toContain("marketer");
    expect(ocAgents()).not.toContain("director");
    // The document: the main agent holds lead; directing is off while a member needs it.
    let d = await docWhen(x => x.spaces[0].idle?.length);
    expect(d.spaces[0]).toMatchObject({ id: D, roles: { lead: { chart: "alta-os", agent: "main" } }, idle: [{ chart: "marketing-machine", role: "lead" }] });
    expect(d.spaces[0].roles.lead.through).toBeUndefined();
    // Directing off: the member's thread to the lead is refused with words; nothing reaches the main agent.
    const member = tokenOf(D, "marketing-machine");
    const refused = await mcp(member, "thread_open", { to: "role:lead", subject: "The week", text: "The audit is done." });
    expect(refused.isError, JSON.stringify(refused)).toBe(true);
    expect(JSON.stringify(refused)).toContain("LeadIdle");
    expect(JSON.stringify(refused)).toContain("directing is off");

    // Turning directing on: team-lead on default, on the main agent.
    const configBefore = globalNow(), agentsBefore = fakeAgents(), skillsBefore = mainSkills();
    expect((await post("/api/charts/consent", { id: "team-lead", space: D })).body).toMatchObject({ written: true });
    expect(json(state("spaces", D, "charts", "team-lead", "release.json")).main).toEqual(["director"]);
    expect((await post("/api/charts/answer", { id: "team-lead", space: D, need: "mind", provider: "local" })).status).toBe(200);
    expect((await post("/api/charts/answer", { id: "team-lead", space: D, need: "channel", provider: "inbox" })).status).toBe(200);
    const q = await quest(D, "team-lead");
    const agentStep = q.steps.find((x: any) => x.id === "part-agent-director");
    expect(agentStep.run).toMatchObject({ do: "agent.create", args: { agent: "director", main: true } });
    expect(agentStep.title.en).toBe("Give the main agent the work of director");
    const card = (await post("/api/runs/plan", { quest: q.uid, step: "part-agent-director", values: {} })).body.card;
    expect(card.title.en).toBe("Give the main agent its work");
    const { ran } = await install(D, "team-lead");
    expect(ran).toEqual(expect.arrayContaining(["part-agent-director", "part-auto-report-monday", "part-weekly-report", "part-ask-owner"]));
    // The main agent got the skills, the automation and its Alta tools; no agent was created, nothing else of main changed.
    expect(ocAgents()).not.toContain("director");
    expect(mainSkills()).toEqual([...new Set([...skillsBefore, "lead-decisions", "lead-handover", "lead-interview", "lead-weekly-report"])].sort());
    expect(jobs().find((j: any) => j.declarationKey === "report-monday")).toMatchObject({ agentId: "main", enabled: true });
    expect(oc()["mcp.servers"][altaName(D, "team-lead")]).toMatchObject({ url: `${srv.base}/mcp` });
    expect(fakeAgents()).toBe(agentsBefore);
    for (const k of Object.keys(oc())) if (k.startsWith("agents.entries.main")) expect(JSON.stringify(oc()[k]), k).toBe(JSON.stringify(JSON.parse(configBefore)[k]));
    d = await docWhen(x => x.spaces[0].roles.lead?.through === "team-lead");
    expect(d.spaces[0].roles.lead).toEqual({ chart: "alta-os", agent: "main", through: "team-lead" });
    const { systemLines } = await import("../tools/cli/src/release");
    expect(systemLines(d, { space: D }).join("\n")).toContain("lead the main agent (alta-os), directing on (team-lead)");
    expect(d.spaces[0].idle).toBeUndefined();
    expect(d.releases.find((r: any) => r.space === D && r.chart === "team-lead").objects.some((o: any) => o.kind === "agent")).toBe(false);
    // Directing on: the member's thread to the lead reaches the main agent.
    const o = await mcp(member, "thread_open", { to: "role:lead", subject: "The week", text: "The audit is done." });
    expect(o.isError, JSON.stringify(o)).toBe(false);
    const tid = o.structuredContent?.thread ?? JSON.parse(o.content[0].text).thread;
    let t: any;
    for (let i = 0; i < 100; i++) { t = (await get(`/api/threads/${tid}`)).body; if (t.turns?.length >= 2) break; await sleep(50); }
    expect(t.thread.to).toMatchObject({ chart: "team-lead", agent: "director" });
    expect(t.turns.length).toBeGreaterThanOrEqual(2);
    // The lead's directing is the main agent's own: another lead chart on default is refused.
    const { rolesTaken, mainHolder } = await import("../core/spaces/spaces");
    expect(rolesTaken({ id: "other-lead", space: { roles: { lead: "boss" } } }, [mainHolder([chartAt(join(ROOT, "engine/chart.json"))], D)!])).toEqual([{ role: "lead", chart: "alta-os", agent: "main" }]);

    // Turning it off: team-lead removed; the skills go to the archive, the automations and the Alta server leave; the
    // main agent stays, its config the same byte for byte.
    await post("/api/threads/" + tid + "/stop", {});
    expect((await post("/api/charts/remove", { id: "team-lead", space: D })).status).toBe(200);
    const rm = await quest(D, "team-lead", "remove");
    expect(rm.steps.find((x: any) => x.id === "undo-agent-director").run).toMatchObject({ do: "agent.archive", args: { agent: "director", main: true } });
    for (const s of rm.steps.filter((x: any) => x.run)) await runStep(rm, s.id);
    expect((await post("/api/charts/forget", { id: "team-lead", space: D })).status).toBe(200);
    expect(mainSkills()).toEqual(skillsBefore);
    expect(jobs().some((j: any) => j.declarationKey === "report-monday")).toBe(false);
    expect(globalNow()).toBe(configBefore);
    expect(fakeAgents()).toBe(agentsBefore);
    const archived = execFileSync("find", [join(HOME, ".local/share/archive"), "-maxdepth", "6", "-name", "skill-lead-*"], { encoding: "utf8" });
    expect(archived).toContain("skill-lead-interview");
    d = await docWhen(x => x.spaces[0].idle?.length);
    expect(d.spaces[0].roles.lead).toEqual({ chart: "alta-os", agent: "main" });
    // The member goes too.
    await post("/api/charts/remove", { id: "marketing-machine", space: D });
    const rm2 = await quest(D, "marketing-machine", "remove");
    for (const s of rm2.steps.filter((x: any) => x.run)) await runStep(rm2, s.id);
    expect((await post("/api/charts/forget", { id: "marketing-machine", space: D })).status).toBe(200);
  }, 180000);

  // Neither team-lead nor marketing-machine has a review marked agreeable (alta-flow-0.1, RFC 0022): no standing
  // agreement can be given on their flows, so none is left for a space's removal to end here. The ending itself
  // (an instance's removal and a space's removal journal its agreements `ended`) is proven in
  // tests/spaces-removal-decisions.test.ts.
  it.todo("9b. removing a space ends a standing agreement of one of its instances (needs an agreeable review in one of the two charts)");
});
