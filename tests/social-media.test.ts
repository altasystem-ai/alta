// The chart social-media (modules/social-media): the social media member of a space, Sacha. Its lint, its install
// plan, the contract it holds with the lead and with the video editor, the cadence, the flow `post` end to end on the
// fake phone of tests/fakes with the fake adb (from the home screen to the post and its link), a run stopped by a
// screen outside the step's apps, the scripts of `performance` and `watch` against a fake network, and the requests
// to the video editor. Everything in a temporary home; no network, no phone, no real program.
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const HOME = mkdtempSync(join(tmpdir(), "alta-social-"));
Object.assign(process.env, sandboxEnv(HOME), { FAKE_OPENCLAW_PHONE: "1", ALTA_FLOWS_HOME: join(HOME, "flows") });
for (const k of ["INNGEST_EVENT_KEY", "INNGEST_DEV", "ALTA_EVENTS", "ALTA_EVENTS_HOME", "ALTA_FLOW_AGENTS"]) delete process.env[k];

const { chartProblems } = await import("../core/charts/chart");
await import("../core/os/extension");
const { installPlan } = await import("../core/charts/plan");
const { riskOf } = await import("../core/charts/risk");
const { checkFlow } = await import("../core/flows/flow");
const { itemsProblems } = await import("../core/flows/pick");
const { mayTalk, parseTo } = await import("../core/threads/thread");
const { TOOLS } = await import("../core/runtimes/tools");
const { readChartFolder } = await import("../packages/sdk/src/node");
const PH = await import("../core/phones/phone");
const lease = await import("../server/phones/lease.mjs" as any);
const adb = await import("../server/phones/adb.mjs" as any);
const { phoneTools } = await import("../server/alta-mcp/tools/phone.mjs" as any);
const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
const { prepareAnswer } = await import("../server/flows/execute.mjs" as any);
const store = await import("../server/flows/store.mjs" as any);

const ROOT = join(import.meta.dirname, "..");
const MODULE = join(ROOT, "modules/social-media");
const chart = () => chartAt(join(MODULE, "chart.json"));
const flowOf = (id: string) => JSON.parse(readFileSync(join(MODULE, "flows", id, "flow.json"), "utf8"));
const FLOWS = ["post", "performance", "watch", "social-week"];
const MISSIONS = ["performance", "watch"];
const TIKTOK = "com.zhiliaoapp.musically";

// The two contracts this chart holds: with the lead (team-lead), and with the video editor (video-editor, Eden).
const CONTRACT = {
  lead: { blocks: ["offer", "audience", "positioning", "goals", "voice", "material"], report: "chart.team-lead.report.requested" },
  member: {
    id: "social-media", agent: "social", name: "Sacha", requires: ["lead"], chartBlocks: ["accounts", "niche", "cadence"],
    kinds: ["week", "post", "performance", "watch"],
    events: { "report.ready": ["week", "file"], "post.published": ["network", "account"], "performance.ready": [], "watch.ready": [] } as Record<string, string[]>,
  },
  editor: {
    chart: "video-editor", agent: "editor", tasks: ["video", "motion"], ready: "chart.video-editor.video.ready",
    facts: ["file", "duration", "brief", "aiMade", "captions", "thread", "document", "run"],
  },
};

describe("the chart passes alta lint --strict", () => {
  it("no error and no warning, with its files", () => {
    const problems = chartProblems(chart(), { files: readChartFolder(MODULE), folder: "social-media" } as never);
    expect(problems.map(p => `${p.level ?? "error"} ${p.rule} ${p.field}: ${p.msg}`)).toEqual([]);
  });
  it("every flow passes, with its files and the chart's agent", () => {
    for (const id of FLOWS) {
      const dir = join(MODULE, "flows", id);
      const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(dir.length + 1));
      const flow = flowOf(id);
      expect(flow.id, id).toBe(id);
      expect(flow.chart, id).toBe("social-media");
      expect(checkFlow(flow, { files, agents: ["social"] }), id).toEqual([]);
    }
  });
  it("the protocol knows no network: the names of apps and networks live in this chart only", () => {
    for (const f of ["core/phones/phone.ts", "core/flows/flow.ts", "server/phones/adb.mjs", "server/flows/execute.mjs", "docs/standards/alta-flow-0.1.md", "rfcs/0036-phones.md"])
      expect(readFileSync(join(ROOT, f), "utf8"), f).not.toMatch(/tiktok|instagram|youtube|linkedin|musically/i);
  });
});

describe("the contract with the lead and with the video editor", () => {
  const c = chart();
  const m = CONTRACT.member;
  it("this chart holds its side: kind, scope, role, agent, blocks, kinds, events, the week flow", () => {
    expect(c.id).toBe(m.id);
    expect(c.kind).toBe("agent");
    expect(c.origin).toBe("alta");
    expect(c.space).toEqual({ scope: "space", requires: m.requires });
    expect(c.agents.map((a: any) => [a.id, a.name.en, a.name.fr])).toEqual([[m.agent, m.name, m.name]]);
    expect(c.knowledge.reads).toEqual(CONTRACT.lead.blocks);
    for (const b of m.chartBlocks) expect(c.knowledge.blocks.find((x: any) => x.id === b)?.scope, b).toBe("chart");
    expect(c.knowledge.writes.map((k: any) => k.kind)).toEqual(m.kinds);
    for (const [name, facts] of Object.entries(m.events)) {
      const e = c.events.find((x: any) => x.name === name);
      expect(e, name).toBeTruthy();
      for (const f of facts) expect(e.needs ?? [], `${name} ${f}`).toContain(f);
    }
    expect(flowOf("social-week").on).toEqual([{ event: CONTRACT.lead.report, inputs: { week: { from: "week" } } }]);
    expect(readFileSync(join(MODULE, "flows/social-week/briefs/write.md"), "utf8")).toMatch(/kind `week`[\s\S]*"name": "report\.ready"[\s\S]*"week"[\s\S]*"file"/);
  });
  it("Eden's side: post starts on video.ready with its file, its brief and aiMade; Sacha opens threads to video-editor/editor", () => {
    const post = flowOf("post");
    expect(post.on).toEqual([{ event: CONTRACT.editor.ready, inputs: { video: { from: "file" }, brief: { from: "brief" }, "ai-made": { from: "aiMade" } } }]);
    for (const k of ["file", "brief", "aiMade"]) expect(CONTRACT.editor.facts).toContain(k);
    expect(post.inputs["ai-made"].choices.map((x: any) => x.id)).toEqual(["true", "false"]);
    const social = c.agents[0];
    expect(social.threads.open).toContainEqual({ chart: CONTRACT.editor.chart, agent: CONTRACT.editor.agent });
    // A video editor that answers this chart with the two tasks of the contract: both tasks may be asked.
    const eden = { answer: [{ chart: "social-media" }], tasks: CONTRACT.editor.tasks.map(name => ({ name, title: { en: name, fr: name }, result: "files" })) };
    const from = { space: "atelier", chart: "social-media", agent: "social", role: "member", threads: social.threads };
    const to = { space: "atelier", chart: "video-editor", agent: "editor", role: "member", threads: eden };
    for (const task of CONTRACT.editor.tasks) expect(mayTalk(from as never, to as never, { task }), task).toMatchObject({ ok: true, kind: "task" });
    expect(parseTo("video-editor/editor")).toEqual({ chart: "video-editor", agent: "editor" });
  });
  // The video editor is written apart; once it is in this checkout, its side is checked here too.
  const editorDir = join(ROOT, "modules", CONTRACT.editor.chart);
  describe.runIf(existsSync(join(editorDir, "chart.json")))("the video editor's side, once video-editor is in this checkout", () => {
    it("video-editor answers this chart with the tasks video and motion, and says video.ready with the facts", () => {
      const ed = chartAt(join(editorDir, "chart.json"));
      const agent = ed.agents.find((a: any) => a.id === CONTRACT.editor.agent);
      const from = { space: "atelier", chart: "social-media", agent: "social", role: "member", threads: chart().agents[0].threads };
      const to = { space: "atelier", chart: "video-editor", agent: "editor", role: "member", threads: agent.threads };
      for (const task of CONTRACT.editor.tasks) expect(mayTalk(from as never, to as never, { task }), task).toMatchObject({ ok: true });
      const e = ed.events.find((x: any) => x.name === "video.ready");
      for (const f of ["file", "brief", "aiMade"]) expect([...(e.needs ?? []), ...(e.may ?? [])], f).toContain(f);
    });
  });
});

describe("the install plan follows the missions", () => {
  const on = Object.fromEntries(MISSIONS.map(x => [x, true]));
  const off = Object.fromEntries(MISSIONS.map(x => [x, false]));
  const parts = (values: Record<string, boolean>) => installPlan(chart(), { values, space: "atelier" } as never).install.steps
    .filter((s: any) => s.run?.do === "flow.add").map((s: any) => s.run.args.flow);
  it("by default every flow; a mission off installs nothing that runs; post and week always", () => {
    expect(parts({}).sort()).toEqual([...FLOWS].sort());
    expect(parts(on).sort()).toEqual([...FLOWS].sort());
    expect(parts(off).sort()).toEqual(["post", "social-week"]);
    for (const x of MISSIONS) expect(parts({ ...off, [x]: true }).sort(), x).toEqual([x, "post", "social-week"].sort());
  });
  it("the agent and the instance's Alta server come before the flows; the consent names the services in both languages", () => {
    const plan = installPlan(chart(), { values: on, space: "atelier" } as never).install.steps;
    const ids = plan.map((s: any) => s.id);
    expect(ids.indexOf("part-alta")).toBeLessThan(ids.indexOf("part-agent-social"));
    for (const f of FLOWS) expect(ids.indexOf("part-agent-social")).toBeLessThan(ids.indexOf(`part-flow-${f}`));
    const consent = plan.find((s: any) => s.id === "consent") as any;
    expect(consent.hint.en).toMatch(/YouTube Analytics[\s\S]*TikTok Creative Center/);
    expect(consent.hint.fr).toBeTruthy();
    const offConsent = (installPlan(chart(), { values: off, space: "atelier" } as never).install.steps.find((s: any) => s.id === "consent") as any).hint.en;
    expect(offConsent).not.toMatch(/TikTok Creative Center|YouTube Data API/);
  });
});

describe("the guard rails held outside the agent's words", () => {
  const c = chart();
  const agent = c.agents[0];
  it("the agent reaches a phone only through Alta's two tools; no web, no command, no runtime node tool, no thread to answer", () => {
    const allow = agent.permissions.tools.allow as string[];
    expect(allow).toEqual(expect.arrayContaining(["phone.see", "phone.act"]));
    for (const t of ["shell.run", "web.fetch", "web.browse", "web.search", "channel.send", "devices.use"]) expect(allow, t).not.toContain(t);
    expect(agent.permissions.tools.deny).toContain("devices.use");
    expect(allow.every(t => TOOLS.some((x: any) => x.id === t) || t.startsWith("mcp.alta."))).toBe(true);
    expect(agent.threads.answer).toBeUndefined();
  });
  it("every step that drives a phone: one network's app (and the photo picker), a budget of acts, a phone from a list a script wrote", () => {
    const post = flowOf("post");
    for (const s of post.steps.filter((x: any) => x.phone)) {
      expect(s.phone.node, s.id).toEqual({ item: "phone" });
      const writer = post.steps.find((x: any) => (x.writes ?? []).includes(s.each));
      expect(writer.by, s.id).toBe("script");
      expect(s.phone.apps.length, s.id).toBeLessThanOrEqual(3);
      expect(s.phone.acts, s.id).toBeLessThanOrEqual(40);
      if (s.id.startsWith("publish-")) expect(s.phone, s.id).toMatchObject({ covers: "targets", files: "video" });
      else expect(s.phone.covers, s.id).toBeUndefined();
    }
    const apps = (id: string) => post.steps.find((x: any) => x.id === id).phone.apps;
    expect(apps("publish-tiktok")).toContain(TIKTOK);
    expect(apps("publish-tiktok")).not.toContain("com.instagram.android");
    for (const s of flowOf("performance").steps.filter((x: any) => x.phone)) expect(s.phone.covers, s.id).toBeUndefined();
  });
  it("the publish decision is a pick of the owner, after which the cadence script runs before any phone", () => {
    const post = flowOf("post");
    const decide = post.steps.find((s: any) => s.id === "decide");
    expect(decide).toMatchObject({ by: "human", ask: "pick", items: "targets" });
    expect(post.steps.find((s: any) => s.id === "schedule")).toMatchObject({ by: "script", after: ["decide"] });
    for (const s of post.steps.filter((x: any) => x.phone)) expect(s.after.some((a: string) => a === "schedule" || a.startsWith("publish-")), s.id).toBe(true);
  });
  it("the skills say what stops a step and what is never done", () => {
    for (const app of ["tiktok", "instagram", "youtube", "linkedin"]) {
      const s = readFileSync(join(MODULE, "plugins/social-publishing/skills", `publish-${app}`, "SKILL.md"), "utf8");
      expect(s, app).toMatch(/An unexpected screen[\s\S]*refused/);
      expect(s, app).toMatch(/Never[\s\S]*Like, follow, comment/);
      expect(s, app).toMatch(/aiMade/);
    }
    expect(readFileSync(join(MODULE, "plugins/social-publishing/skills/publish-instagram/SKILL.md"), "utf8")).toMatch(/Share to Facebook/);
  });
  it("the risk is said", () => {
    expect(riskOf(chart() as never).level).toMatch(/medium|high/);
  });
});

// ---- The scripts, run as the engine runs them: node, the step's input on stdin, a temporary HOME. ----

const FAKE_NET = join(HOME, "fake-net.mjs");
// The network, faked: each call is written to calls.jsonl (method, address, whether a key went in a header), and
// answered from answers.json by the first rule whose `match` is in "<method> <address>" (JSON, or `html` as text).
writeFileSync(FAKE_NET, `
import { appendFileSync, readFileSync } from "node:fs";
const dir = process.env.FAKE_NET_DIR;
globalThis.fetch = async (url, init = {}) => {
  const method = init.method ?? "GET";
  const auth = Object.entries(init.headers ?? {}).some(([k]) => /authorization|x-goog-api-key/i.test(k));
  appendFileSync(dir + "/calls.jsonl", JSON.stringify({ method, url: String(url), auth }) + "\\n");
  const rules = JSON.parse(readFileSync(dir + "/answers.json", "utf8"));
  const r = rules.find(x => (method + " " + url).includes(x.match)) ?? { status: 404, json: { error: { message: "no fake answer" } } };
  if (r.html !== undefined) return new Response(r.html, { status: r.status ?? 200, headers: { "content-type": "text/html" } });
  return new Response(JSON.stringify(r.json), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
};
`);

let n = 0;
/** Runs one script step of a flow: its exit code, its last line, its folders and the calls it made. */
function runStep(flow: string, script: string, o: { reads?: Record<string, unknown>; writes: string[]; inputs?: Record<string, unknown>; answers?: unknown[]; env?: Record<string, string>; dir?: string; run?: string }) {
  const dir = o.dir ?? join(HOME, "steps", `run-${++n}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "answers.json"), JSON.stringify(o.answers ?? []));
  writeFileSync(join(dir, "calls.jsonl"), "");
  const writes = Object.fromEntries(o.writes.map(w => [w, join(dir, "work", w)]));
  const input = { schema: "alta.flow-step/0.1", run: o.run ?? `r-test-${n}`, flow: { id: flow, version: "0.1.0" }, step: script, round: 1, inputs: o.inputs ?? {}, reads: o.reads ?? {}, writes, comments: [], dir };
  const r = spawnSync(process.execPath, ["--import", FAKE_NET, join(MODULE, "flows", flow, "scripts", script)], {
    input: JSON.stringify(input), encoding: "utf8", cwd: dir,
    env: { PATH: o.env?.PATH ?? process.env.PATH, HOME, LANG: "C", FAKE_NET_DIR: dir, ...o.env },
  });
  const made = readFileSync(join(dir, "calls.jsonl"), "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l));
  return { code: r.status, last: (r.stdout ?? "").trim().split("\n").pop() ?? "", err: r.stderr, writes, calls: made };
}
const folderWith = (name: string, files: Record<string, unknown>) => {
  const d = join(HOME, "given", `${name}-${++n}`);
  mkdirSync(d, { recursive: true });
  for (const [f, v] of Object.entries(files)) writeFileSync(join(d, f), typeof v === "string" ? v : JSON.stringify(v));
  return d;
};
const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));

/** A run of the flow `post` already on the machine: one account of a list, its publishing step in that state. */
function pastRun(runs: string, id: string, o: { list?: string; network?: string; handle?: string; state?: string; at?: string; space?: string; link?: string } = {}) {
  const list = o.list ?? "tiktok", network = o.network ?? "tiktok", handle = o.handle ?? "@altacross";
  const dir = join(runs, id);
  const item = `${network}-${handle.replace(/^@/, "")}`.toLowerCase();
  mkdirSync(join(dir, "flow"), { recursive: true });
  mkdirSync(join(dir, "work", list), { recursive: true });
  mkdirSync(join(dir, "inputs", "video"), { recursive: true });
  writeFileSync(join(dir, "inputs", "video", "day-one.mp4"), "fake video");
  writeFileSync(join(dir, "flow", "flow.json"), JSON.stringify({ id: "post", chart: "social-media" }));
  writeFileSync(join(dir, "work", list, "items.json"), JSON.stringify({ items: [{ id: item, network, handle, phone: "fake-phone-1", package: TIKTOK }] }));
  if (o.link) { mkdirSync(join(dir, "work", `link-${list}@${item}`), { recursive: true }); writeFileSync(join(dir, "work", `link-${list}@${item}`, "post.json"), JSON.stringify({ link: o.link })); }
  const at = o.at ?? new Date().toISOString();
  writeFileSync(join(dir, "run.json"), JSON.stringify({ id, flow: { id: "post", version: "0.1.0" }, ...(o.space ? { space: o.space } : {}), state: "done", startedAt: at, steps: { [`publish-${list}@${item}`]: { state: o.state ?? "done", startedAt: at, endedAt: at } } }));
  return dir;
}

describe("post: the owner's decision laid out by a script, then the cadence before any phone", () => {
  const draft = (posts: any[], at = "00:00") => folderWith("draft", { "draft.json": { at, posts } });
  const tt = { network: "tiktok", handle: "@altacross", phone: "fake-phone-1", package: TIKTOK, caption: "Day one: 3 mistakes", hashtags: ["#crosstraining"] };
  it("propose: one item per account, titled by the script, a caption file each, and the texts the phone may type", () => {
    const ig = { network: "instagram", handle: "@altacross", phone: "phone-02", package: "com.instagram.android", facebook: "AltaCross", caption: "Reel text" };
    const r = runStep("post", "propose.mjs", { reads: { draft: draft([tt, ig], "18:00") }, writes: ["targets"] });
    expect(r.code, r.last).toBe(0);
    const items = json(join(r.writes.targets, "items.json"));
    expect(itemsProblems(items)).toEqual([]);
    expect(items.items.map((i: any) => [i.id, i.title, i.file])).toEqual([
      ["tiktok-altacross", "TikTok · @altacross · fake-phone-1 · 18:00", "tiktok-altacross.md"],
      ["instagram-altacross", "Instagram · @altacross and Facebook AltaCross · phone-02 · 18:00", "instagram-altacross.md"],
    ]);
    expect(json(join(r.writes.targets, "targets.json")).targets).toEqual([
      { id: "tiktok-altacross", network: "tiktok", handle: "@altacross", phone: "fake-phone-1", package: TIKTOK, at: "18:00", cover: 0 },
      { id: "instagram-altacross", network: "instagram", handle: "@altacross", phone: "phone-02", package: "com.instagram.android", facebook: "AltaCross", at: "18:00", cover: 1 },
    ]);
    expect(json(join(r.writes.targets, "covers.json"))).toEqual({ texts: ["Day one: 3 mistakes\n\n#crosstraining", "Reel text"] });
    expect(readFileSync(join(r.writes.targets, "tiktok-altacross.md"), "utf8")).toContain("#crosstraining");
  });
  it("propose refuses what the owner could not trust: Facebook alone, an app that is not the network's, a phone with a shell in it", () => {
    expect(runStep("post", "propose.mjs", { reads: { draft: draft([{ ...tt, network: "facebook" }]) }, writes: ["targets"] }).last).toMatch(/Facebook goes with an Instagram account/);
    expect(runStep("post", "propose.mjs", { reads: { draft: draft([{ ...tt, package: "com.example.other" }]) }, writes: ["targets"] }).last).toMatch(/package is the app of TikTok/);
    expect(runStep("post", "propose.mjs", { reads: { draft: draft([{ ...tt, phone: "p1; rm -rf /" }]) }, writes: ["targets"] }).code).toBe(1);
  });

  function schedule(runs: string, kept: string[], inputs: Record<string, unknown> = {}) {
    const targets = runStep("post", "propose.mjs", { reads: { draft: draft([tt, { ...tt, network: "youtube", package: "com.google.android.youtube", handle: "AltaCross" }]) }, writes: ["targets"] });
    const dir = join(runs, `this-${++n}`);
    return runStep("post", "schedule.mjs", { dir, run: `this-${n}`, inputs, reads: { targets: targets.writes.targets, kept: folderWith("kept", { "picked.json": { picked: kept.map(id => ({ id, title: id })), left: [] } }) }, writes: ["tiktok", "instagram", "youtube", "linkedin", "plan"] });
  }
  it("schedule: the accounts kept go to their network's list, on their phone; the others stay out", () => {
    const runs = join(HOME, "runs-a");
    const r = schedule(runs, ["tiktok-altacross"]);
    expect(r.code, r.last).toBe(0);
    expect(json(join(r.writes.tiktok, "items.json")).items).toMatchObject([{ id: "tiktok-altacross", phone: "fake-phone-1", package: TIKTOK, aiMade: false }]);
    expect(json(join(r.writes.youtube, "items.json")).items).toEqual([]);
    expect(json(join(r.writes.plan, "plan.json"))).toMatchObject({ perDay: 2, kept: ["tiktok-altacross"], refused: [] });
  });
  it("the cadence: a third post of the day on an account is refused, whatever the agent says; other days and other spaces do not count", () => {
    const runs = join(HOME, "runs-b");
    pastRun(runs, "past-1");
    pastRun(runs, "past-2", { handle: "@AltaCross", state: "failed" });
    pastRun(runs, "past-3", { at: new Date(Date.now() - 3 * 864e5).toISOString() });
    pastRun(runs, "past-4", { space: "elsewhere" });
    const r = schedule(runs, ["tiktok-altacross", "youtube-altacross"]);
    expect(r.code, r.last).toBe(0);
    expect(json(join(r.writes.tiktok, "items.json")).items).toEqual([]);
    expect(json(join(r.writes.youtube, "items.json")).items.map((i: any) => i.id)).toEqual(["youtube-altacross"]);
    expect(json(join(r.writes.plan, "plan.json")).refused).toEqual([{ id: "tiktok-altacross", why: "TikTok @altacross already has 2 posts today (at most 2 a day)" }]);
    expect(r.last).toMatch(/refused by the cadence/);
    const one = join(HOME, "runs-c");
    pastRun(one, "past-1");
    expect(json(join(schedule(one, ["tiktok-altacross"], { "per-day": "one" }).writes.tiktok, "items.json")).items).toEqual([]);
    expect(json(join(schedule(join(HOME, "runs-d"), ["tiktok-altacross"], { "ai-made": "true" }).writes.tiktok, "items.json")).items[0].aiMade).toBe(true);
  });  it("the cadence counts what is planned: a post waiting for its next try, and the runs that wake at the same minute", async () => {
    const runs = join(HOME, "runs-planned", "runs");
    pastRun(runs, "past-1", { state: "waiting" });
    const list = (handle: string, id: string) => json(join(runs, id, "work", "tiktok", "items.json")).items.filter((i: any) => i.handle === handle).length;
    // Four runs at once, each alive: with the one waiting for the phone, one place is left.
    const targets = runStep("post", "propose.mjs", { reads: { draft: draft([tt]) }, writes: ["targets"] }).writes.targets;
    const kept = folderWith("kept", { "picked.json": { picked: [{ id: "tiktok-altacross" }] } });
    const ids = ["w1", "w2", "w3", "w4"];
    const codes = await Promise.all(ids.map(id => new Promise<number | null>(ok => {
      const dir = join(runs, id);
      mkdirSync(join(dir, "flow"), { recursive: true });
      writeFileSync(join(dir, "flow", "flow.json"), JSON.stringify({ id: "post", chart: "social-media" }));
      writeFileSync(join(dir, "run.json"), JSON.stringify({ id, flow: { id: "post" }, state: "running", startedAt: new Date().toISOString(), steps: {} }));
      const p = spawn(process.execPath, [join(MODULE, "flows/post/scripts/schedule.mjs")], { env: { PATH: process.env.PATH, HOME }, stdio: ["pipe", "ignore", "ignore"] });
      p.on("close", ok);
      p.stdin.end(JSON.stringify({ run: id, inputs: {}, reads: { targets, kept }, writes: Object.fromEntries(["tiktok", "instagram", "youtube", "linkedin", "plan"].map(w => [w, join(dir, "work", w)])), dir }));
    })));
    expect(codes).toEqual([0, 0, 0, 0]);
    expect(ids.reduce((n, id) => n + list("@altacross", id), 0)).toBe(1);
    expect(readdirSync(join(HOME, "runs-planned"))).toEqual(["runs"]);
    // A run cancelled before its post began holds no place.
    const cancelled = json(join(runs, "w1", "run.json"));
    for (const id of ids) writeFileSync(join(runs, id, "run.json"), JSON.stringify({ ...cancelled, id, state: "cancelled" }));
    expect(json(join(schedule(runs, ["tiktok-altacross"]).writes.tiktok, "items.json")).items).toHaveLength(1);
  });
  it("two accounts whose names differ by a dot or by their end are two items", () => {
    const names = ["@altacross", "@alta.cross", "@alta_cross", `@${"long".repeat(10)}a`, `@${"long".repeat(10)}b`];
    const r = runStep("post", "propose.mjs", { reads: { draft: draft(names.map(handle => ({ ...tt, handle }))) }, writes: ["targets"] });
    expect(r.code, r.last).toBe(0);
    const items = json(join(r.writes.targets, "items.json"));
    expect(itemsProblems(items)).toEqual([]);
    expect(items.items[0].id).toBe("tiktok-altacross");
    expect(runStep("post", "propose.mjs", { reads: { draft: draft([{ ...tt, handle: "@Alta.Cross" }, { ...tt, handle: "alta.cross" }]) }, writes: ["targets"] }).last).toMatch(/named twice/);
  });

});

// ---- The flow post, end to end on the local engine: the fake phone (tests/fakes/openclaw/lib/phone.mjs) plays the
// network's app, the fake adb puts the video in its gallery. The agent is played by the test, through Alta's tools.

const who = { scope: "machine", chart: "social-media", agent: "social" };
const tools = Object.fromEntries(phoneTools().map((t: any) => [t.name, t]));
const resetPhone = () => writeFileSync(join(HOME, ".fake-openclaw-phone.json"), JSON.stringify({ screen: "launcher", back: [], n: 0, caption: "", posted: null, acts: 0, gallery: [] }));

/** The flow as the module ships it, in a folder of its own, approved; its `requires` left out (no space here). */
function postFolder() {
  const dir = join(mkdtempSync(join(tmpdir(), "alta-social-post-")), "post");
  cpSync(join(MODULE, "flows/post"), dir, { recursive: true });
  const f = json(join(dir, "flow.json"));
  delete f.requires;
  writeFileSync(join(dir, "flow.json"), JSON.stringify(f, null, 2));
  store.approve(dir);
  return dir;
}

type Look = () => Promise<any>;
type Act = (s: any, a: any) => Promise<any>;
/** The agent of the run: writes the draft, then drives the phone in the publishing and link steps as `drive` says. */
function sacha(drive: (step: string, look: Look, act: Act, c: any) => Promise<string>) {
  return async (id: string, _text: string, c: any) => {
    const step = c.input.step;
    if (step === "prepare") {
      writeFileSync(join(c.input.writes.draft, "draft.json"), JSON.stringify({ at: "00:00", posts: [{ network: "tiktok", handle: "@altacross", phone: "fake-phone-1", package: TIKTOK, caption: "Day one: 3 mistakes", hashtags: ["#crosstraining"] }] }));
      return { ok: true, reply: '{"note":"1 account"}' };
    }
    if (step === "record") { writeFileSync(join(c.input.writes.record, "record.md"), "published"); return { ok: true, reply: '{"note":"1 post"}' }; }
    const tctx = { home: HOME, space: null, chart: "social-media", instance: "machine/social-media", agent: id, now: new Date() };
    const look = () => tools.phone_see.handler(tctx);
    const act = (s: any, a: any) => tools.phone_act.handler(tctx, { snapshotId: s.snapshotId, action: a }).catch((e: any) => ({ refused: e.code }));
    const said = await drive(step, look, act, c);
    const out = Object.values(c.input.writes)[0] as string;
    writeFileSync(join(out, "post.json"), JSON.stringify(step === "link" ? { link: said } : { posted: true }));
    return { ok: true, reply: `{"note":${JSON.stringify(said)}}` };
  };
}

/** The folder of the runs of the engine of these tests: emptied before each test, so that the cadence starts at zero. */
let runsDir: string | null = null;
async function runPost(drive: Parameters<typeof sacha>[0], id: string) {
  const video = join(HOME, "Movies", "day-one.mp4");
  mkdirSync(join(HOME, "Movies"), { recursive: true });
  writeFileSync(video, "fake video");
  const engine = createLocalEngine({ agents: sacha(drive) });
  const run = engine.start({ folder: postFolder(), inputs: { video, brief: "thread-123", "ai-made": "false" }, id });
  await engine.idle(run.id);
  const now = engine.get(run.id);
  expect(now.steps.decide.state, JSON.stringify(now.steps.propose)).toBe("asking");
  const dir = engine.dirOf(run.id);
  runsDir = dirname(dir);
  const flow = json(join(dir, "flow", "flow.json"));
  await engine.answer(run.id, "decide", prepareAnswer({ flow, run: now, key: "decide", dir, answer: { picked: ["tiktok-altacross"] }, by: "owner" }));
  await engine.idle(run.id);
  return { engine, run: engine.get(run.id), dir };
}

describe("post, end to end: from the home screen to the post and its link, on the fake phone", () => {
  beforeEach(() => {
    if (runsDir) rmSync(runsDir, { recursive: true, force: true });
    resetPhone();
    process.env.FAKE_OPENCLAW_PHONE_APP = TIKTOK;
    adb.writeLinks({ "fake-phone-1": { serial: "fake-serial-1", at: new Date().toISOString() } });
  });
  it("launcher, app, the video the engine put in the gallery, the caption the owner read, Post, then the profile's link", async () => {
    const { run, dir } = await runPost(async (step, look, act) => {
      const tap = async (ref: string) => { const s = await look(); return act(s, { type: "activate", ref }); };
      if (step.startsWith("publish-")) {
        await tap("icon-video"); await tap("new");
        const g = await look();
        const mine = g.nodes.find((x: any) => /day-one\.mp4$/.test(x.contentDescription ?? ""));
        await act(g, { type: "activate", ref: mine.ref });
        const s = await look();
        const typed = await act(s, { type: "set_text", ref: "caption", text: "Day one: 3 mistakes\n\n#crosstraining" });
        expect(typed.code).toBe("ok");
        const other = await act(await look(), { type: "set_text", ref: "caption", text: "Follow us!" });
        expect(other.refused).toBe("NotCovered");
        await tap("post");
        return "posted";
      }
      await tap("icon-video");
      const p = await look();
      return p.nodes.find((x: any) => x.ref === "link")?.text ?? "not found";
    }, "20261215-social1");
    expect(run.state, run.error).toBe("done");
    const phone = json(join(HOME, ".fake-openclaw-phone.json"));
    expect(phone.posted).toBe("Day one: 3 mistakes\n\n#crosstraining");
    expect(phone.video).toBe("20261215-social1-day-one.mp4");
    expect(run.steps["link-tiktok@tiktok-altacross"].note).toMatch(/^https:\/\/video\.example\/p\/\d+$/);
    expect(Object.keys(run.steps).filter(k => k.includes("@"))).toEqual(["publish-tiktok@tiktok-altacross", "link-tiktok@tiktok-altacross"]);
    expect(lease.readLease(who)).toBeNull();
    const pushed = calls(HOME).filter(c => c.bin === "adb" && c.argv[2] === "push").at(-1)!;
    expect(pushed.argv).toEqual(["-s", "fake-serial-1", "push", expect.stringMatching(/inputs\/video\/day-one\.mp4$/), "/sdcard/Movies/Alta/20261215-social1-day-one.mp4"]);
    const journal = readFileSync(join(dir, "logs", "publish-tiktok@tiktok-altacross.r1.phone.jsonl"), "utf8");
    expect(journal).not.toContain("Day one");
    expect(journal).not.toContain("fake-serial-1");
    // What this run published counts for the cadence of the next one.
    const r = runStep("post", "schedule.mjs", { dir: join(dirname(dir), "next"), run: "next", reads: { targets: join(dir, "work/targets"), kept: folderWith("kept", { "picked.json": { picked: [{ id: "tiktok-altacross", title: "TikTok" }], left: [] } }) }, writes: ["tiktok", "instagram", "youtube", "linkedin", "plan"] });
    expect(json(join(r.writes.plan, "plan.json")).kept).toEqual(["tiktok-altacross"]);
  });
  it("stopped by a screen outside the step's apps: nothing posted, the run fails with the reason, the lease is gone", async () => {
    const { run } = await runPost(async (step, look, act) => {
      let s = await look();
      await act(s, { type: "activate", ref: "icon-messages" });
      s = await look();
      const r = await act(s, { type: "activate", ref: "send" });
      return `tried: ${r.refused}`;
    }, "20261215-social2");
    expect(run.state).toBe("failed");
    expect(run.steps["publish-tiktok@tiktok-altacross"].error.en).toMatch(/the phone stopped: the phone shows com\.example\.messages, not an app of the step/);
    expect(run.steps["link-tiktok@tiktok-altacross"].state).toBe("waiting");
    expect(json(join(HOME, ".fake-openclaw-phone.json")).posted).toBeNull();
    expect(lease.readLease(who)).toBeNull();
  });
  it("a phone not linked to adb: the step fails before the agent is asked", async () => {
    adb.writeLinks({});
    let asked = 0;
    const { run } = await runPost(async () => { asked++; return "x"; }, "20261215-social3");
    expect(run.steps["publish-tiktok@tiktok-altacross"].error.en).toMatch(/not linked to this machine/);
    expect(asked).toBe(0);
  });
});

// ---- performance and watch: the scripts against a fake network, read only ----

describe("performance: read only, a token in a header, the own videos from the runs, the hooks on this machine", () => {
  it("own: the posts of the last 30 days and the accounts to read on their phones, from the runs of post", () => {
    const runs = join(HOME, "runs-own");
    pastRun(runs, "p1", { link: "https://video.example/p/1" });
    pastRun(runs, "p2", { list: "linkedin", network: "linkedin-page", handle: "AltaCross" });
    pastRun(runs, "p3", { list: "linkedin", network: "linkedin-profile", handle: "Cedric" });
    pastRun(runs, "p4", { at: new Date(Date.now() - 40 * 864e5).toISOString() });
    const r = runStep("performance", "own.mjs", { dir: join(runs, "perf"), run: "perf", writes: ["videos", "tiktok", "linkedin"] });
    expect(r.code, r.last).toBe(0);
    expect(json(join(r.writes.videos, "videos.json")).videos).toHaveLength(3);
    expect(json(join(r.writes.tiktok, "items.json")).items).toMatchObject([{ id: "tiktok-altacross", phone: "fake-phone-1", links: ["https://video.example/p/1"] }]);
    expect(json(join(r.writes.linkedin, "items.json")).items.map((i: any) => i.id)).toEqual(["linkedin-page-altacross"]);
  });
  it("Instagram and Facebook: GET only, the token in a header, never in an address", () => {
    const answers = [
      { match: "/media?", json: { data: [{ id: "111", caption: "Day one", media_product_type: "REELS", timestamp: "2026-12-14T18:00:00+0000" }] } },
      { match: "/111/insights", json: { data: [{ name: "views", values: [{ value: 1200 }] }, { name: "ig_reels_avg_watch_time", values: [{ value: 6100 }] }] } },
      { match: "video_reels", json: { data: [{ id: "222", description: "Day one" }] } },
      { match: "/222/video_insights", json: { data: [{ name: "blue_reels_play_count", values: [{ value: 300 }] }] } },
      { match: "GET", json: { username: "altacross", followers_count: 10 } },
    ];
    const r = runStep("performance", "fetch-instagram.mjs", { reads: { accounts: folderWith("a", { "accounts.json": { instagram: [{ handle: "@altacross", userId: "17841400000000000" }], facebook: [{ name: "AltaCross", pageId: "100000000000000" }] } }) }, writes: ["meta"], answers, env: { INSTAGRAM_TOKEN: "secret-token-1" } });
    expect(r.code, r.last).toBe(0);
    const meta = json(join(r.writes.meta, "meta.json"));
    expect(meta.instagram[0].posts[0].insights).toEqual({ views: 1200, ig_reels_avg_watch_time: 6100 });
    expect(meta.facebook[0].posts[0].insights).toEqual({ blue_reels_play_count: 300 });
    expect(r.calls.every(c => c.method === "GET" && c.auth && !c.url.includes("secret-token-1"))).toBe(true);
  });
  it("YouTube Analytics: the channel of the token, its videos' retention, GET only", () => {
    const answers = [
      { match: "youtubeanalytics.googleapis.com/v2/reports", json: { columnHeaders: [{ name: "video" }, { name: "views" }, { name: "averageViewPercentage" }], rows: [["abcdefghijk", 900, 71.5]] } },
      { match: "youtube/v3/videos", json: { items: [{ id: "abcdefghijk", snippet: { title: "3 mistakes" }, contentDetails: { duration: "PT27S" } }] } },
    ];
    const r = runStep("performance", "fetch-youtube.mjs", { writes: ["youtube"], answers, env: { YOUTUBE_TOKEN: "ya29.fake" } });
    expect(r.code, r.last).toBe(0);
    expect(json(join(r.writes.youtube, "youtube.json")).videos).toMatchObject([{ video: "abcdefghijk", views: 900, averageViewPercentage: 71.5, title: "3 mistakes" }]);
    expect(r.calls.every(c => c.method === "GET" && c.auth && !c.url.includes("ya29"))).toBe(true);
  });
  it("a missing secret fails the step and says where it goes, calling nothing", () => {
    const r = runStep("performance", "fetch-youtube.mjs", { writes: ["youtube"] });
    expect(r.code).toBe(1);
    expect(r.last).toMatch(/YOUTUBE_TOKEN is not set/);
    expect(r.calls).toEqual([]);
  });
  it("hooks: without ffmpeg, whisper-cli or the model it says so; with them, the first 3 seconds of each video in words", () => {
    const videos = folderWith("v", { "videos.json": { videos: [{ run: "p1", network: "tiktok", handle: "@altacross", file: join(HOME, "Movies", "day-one.mp4") }] } });
    mkdirSync(join(HOME, "Movies"), { recursive: true });
    writeFileSync(join(HOME, "Movies", "day-one.mp4"), "fake video");
    const none = runStep("performance", "hooks.mjs", { reads: { videos }, writes: ["hooks"], env: { PATH: "/usr/bin:/bin" } });
    expect(none.code, none.last).toBe(0);
    expect(json(join(none.writes.hooks, "hooks.json"))).toMatchObject({ available: false, why: expect.stringMatching(/whisper-cli, the whisper model/) });
    // A fake ffmpeg of this test only (it writes the file it is asked for), the fake whisper-cli of tests/fakes, the model.
    const bin = join(HOME, "bin");
    mkdirSync(bin, { recursive: true });
    writeFileSync(join(bin, "ffmpeg"), `#!/usr/bin/env node\nrequire("node:fs").appendFileSync(process.env.HOME + "/ffmpeg.jsonl", JSON.stringify(process.argv.slice(2)) + "\\n");\nrequire("node:fs").writeFileSync(process.argv.at(-1), "RIFF");\n`);
    chmodSync(join(bin, "ffmpeg"), 0o755);
    mkdirSync(join(HOME, ".local/share/alta/models/whisper"), { recursive: true });
    writeFileSync(join(HOME, ".local/share/alta/models/whisper/ggml-large-v3-turbo-q5_0.bin"), "model");
    const heard = runStep("performance", "hooks.mjs", { reads: { videos }, writes: ["hooks"], env: { PATH: `${bin}:${join(ROOT, "tests/fakes/bin")}:${dirname(process.execPath)}:/usr/bin:/bin`, FAKE_WHISPER_HEARD: "Three mistakes everyone makes" } });
    expect(heard.code, heard.last).toBe(0);
    expect(json(join(heard.writes.hooks, "hooks.json"))).toMatchObject({ available: true, hooks: [{ network: "tiktok", words: "Three mistakes everyone makes" }] });
    const cut = readFileSync(join(HOME, "ffmpeg.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)).at(-1);
    expect(cut.slice(0, 6)).toEqual(["-nostdin", "-y", "-v", "error", "-t", "3"]);
  });
});

describe("watch: public sources only, then the requests to the video editor", () => {
  const query = () => folderWith("q", { "query.json": { keywords: ["crosstraining beginner"], hashtags: ["crosstraining"], accounts: ["otherbrand"], language: "fr", region: "FR", instagramUserId: "17841400000000000" } });
  it("YouTube: a search of public Shorts with the key in a header, then their figures", () => {
    const answers = [
      { match: "youtube/v3/search", json: { items: [{ id: { videoId: "zzzzzzzzzzz" }, snippet: { title: "Day one", channelTitle: "Gym" } }] } },
      { match: "youtube/v3/videos", json: { items: [{ id: "zzzzzzzzzzz", statistics: { viewCount: "50000", likeCount: "900" } }] } },
    ];
    const r = runStep("watch", "fetch-youtube.mjs", { reads: { query: query() }, writes: ["youtube"], answers, env: { YOUTUBE_API_KEY: "AIza-fake" } });
    expect(r.code, r.last).toBe(0);
    expect(json(join(r.writes.youtube, "youtube.json")).videos).toMatchObject([{ id: "zzzzzzzzzzz", views: 50000, link: "https://youtube.com/shorts/zzzzzzzzzzz" }]);
    expect(r.calls.every(c => c.method === "GET" && c.auth && !c.url.includes("AIza"))).toBe(true);
    expect(r.calls[0].url).toMatch(/videoDuration=short[\s\S]*relevanceLanguage=fr/);
  });
  it("Instagram: business discovery for the named accounts and the top posts of the hashtags, GET only", () => {
    const answers = [
      { match: "business_discovery", json: { business_discovery: { followers_count: 10, media: { data: [{ caption: "x", like_count: 3 }] } } } },
      { match: "ig_hashtag_search", json: { data: [{ id: "999" }] } },
      { match: "/999/top_media", json: { data: [{ caption: "top", like_count: 40 }] } },
    ];
    const r = runStep("watch", "fetch-instagram.mjs", { reads: { query: query() }, writes: ["instagram"], answers, env: { INSTAGRAM_TOKEN: "t" } });
    expect(r.code, r.last).toBe(0);
    const ig = json(join(r.writes.instagram, "instagram.json"));
    expect(ig.accounts[0]).toMatchObject({ instagram: "otherbrand", followers: 10 });
    expect(ig.hashtags[0].posts[0]).toMatchObject({ caption: "top", like_count: 40 });
    expect(r.calls.every(c => c.method === "GET")).toBe(true);
  });
  it("TikTok Creative Center: its public pages only, no token; the data the page carries, or why not", () => {
    const page = `<html><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps: { data: { list: [{ hashtagName: "crosstraining", publishCnt: 1200, rank: 1 }, { title: "Song", author: "Band", rank: 2 }] } } } })}</script></html>`;
    const r = runStep("watch", "fetch-tiktok.mjs", { reads: { query: query() }, writes: ["tiktok"], answers: [{ match: "ads.tiktok.com", html: page }] });
    expect(r.code, r.last).toBe(0);
    const t = json(join(r.writes.tiktok, "tiktok.json"));
    expect(t.hashtags).toEqual([{ hashtag: "crosstraining", posts: 1200, views: null, rank: 1 }]);
    expect(t.songs).toEqual([{ title: "Song", author: "Band", rank: 2 }]);
    expect(r.calls.every(c => c.method === "GET" && !c.auth && new URL(c.url).host === "ads.tiktok.com")).toBe(true);
    expect(r.calls.map(c => new URL(c.url).searchParams.get("region"))).toEqual(["FR", "FR"]);
    const bad = runStep("watch", "fetch-tiktok.mjs", { reads: { query: query() }, writes: ["tiktok"], answers: [{ match: "ads.tiktok.com", html: "<html>no data</html>" }] });
    expect(bad.code).toBe(1);
    expect(bad.last).toMatch(/the page carries no data/);
  });
  it("the ideas kept become one request each to video-editor/editor, task video or motion, the hook, the subject, the length, the networks", () => {
    const ideas = folderWith("i", {
      "items.json": { items: [{ id: "three-mistakes", title: "Hook: 3 mistakes" }, { id: "warm-up", title: "The one warm-up" }, { id: "left", title: "Not kept" }] },
      "ideas.json": { ideas: [
        { id: "three-mistakes", kind: "video", hook: "3 mistakes everyone makes on day one", subject: "The first week of a beginner", duration: 27, networks: ["tiktok", "instagram"] },
        { id: "warm-up", kind: "motion", hook: "The one warm-up that changed everything", subject: "A warm-up in 4 moves", duration: 19, networks: ["youtube"] },
        { id: "left", kind: "video", hook: "x", subject: "y" },
      ] },
    });
    expect(itemsProblems(json(join(ideas, "items.json")))).toEqual([]);
    const r = runStep("watch", "asks.mjs", { reads: { ideas, chosen: folderWith("c", { "picked.json": { picked: [{ id: "three-mistakes", title: "Hook: 3 mistakes" }, { id: "warm-up", title: "The one warm-up" }], left: ["left"] } }) }, writes: ["asks"] });
    expect(r.code, r.last).toBe(0);
    const asks = json(join(r.writes.asks, "asks.json")).asks;
    expect(asks.map((a: any) => [a.idea, a.to, a.task])).toEqual([["three-mistakes", "video-editor/editor", "video"], ["warm-up", "video-editor/editor", "motion"]]);
    expect(asks[0].text).toBe("Hook: 3 mistakes everyone makes on day one\nSubject: The first week of a beginner\nDuration: 27 seconds\nNetworks: TikTok, Instagram");
    for (const a of asks) expect(parseTo(a.to)).toEqual({ chart: "video-editor", agent: "editor" });
    const watch = flowOf("watch");
    const send = watch.steps.find((s: any) => s.id === "send");
    expect(send.tools).toContain("thread.open");
    expect(send.after).toEqual(["asks"]);
    expect(watch.steps.find((s: any) => s.id === "choose")).toMatchObject({ by: "human", ask: "pick", items: "ideas" });
    expect(readFileSync(join(MODULE, "flows/watch/briefs/send.md"), "utf8")).toMatch(/`task` its `task` \(`video` or `motion`\)[\s\S]*word for word/);
  });
});

function dirname(p: string) { return p.slice(0, p.lastIndexOf("/")); }
