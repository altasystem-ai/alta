// The Flows console of @altasystem/ui-core (packages/ui-core/src/flows/flows.ts): a flow laid out top to bottom for a
// graph library (rows by the longest path over `after`, the flow's order in a row, no overlap, forward and loop-back
// edges, with a run the state of each node and of each item), the source over the server's routes, the switch to the
// demo, the words, and the demo itself (runs made by the core's own run rules, actions simulated in memory).
import { describe, expect, it } from "vitest";
import {
  GRAPH, START_NODE, aggregateState, durationWords, shownState, flowGraph, flowsLiveOrDemo, flowsSourceOver, instancesOf, isFolderChanged, itemLabel, pollEvery,
  stateWord, stepsWords, whenWords, whoWords, type FlowGraph, type GraphNode,
} from "../packages/ui-core/src/index";
import { DEMO_FLOWS, flowsDemo } from "../packages/ui-core/src/testing/fake-client";
import { checkFlow } from "../core/flows/flow";
import { en } from "../packages/ui-core/src/strings/en";
import { fr } from "../packages/ui-core/src/strings/fr";

const NOW = Date.parse("2026-12-10T16:50:00Z");
const course = DEMO_FLOWS.find(f => f.id === "course-localization")!;
const translate = DEMO_FLOWS.find(f => f.id === "translate-review")!;
const node = (g: FlowGraph, id: string) => g.nodes.find(n => n.id === id)!;
const overlap = (a: GraphNode, b: GraphNode) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("flowGraph(): the flow top to bottom", () => {
  for (const f of [course, translate]) it(`${f.id}: every step placed once, no two nodes overlap, rows centred`, () => {
    const g = flowGraph(f);
    expect(g.nodes.map(n => n.id).sort()).toEqual([START_NODE, ...f.steps.map(s => s.id)].sort());
    for (const a of g.nodes) for (const b of g.nodes) if (a !== b) expect(overlap(a, b), `${a.id} / ${b.id}`).toBe(false);
    for (const n of g.nodes) {
      expect(n.y).toBe(n.layer * (GRAPH.nodeH + GRAPH.gapY));
      expect(n.x >= 0 && n.x + n.w <= g.width).toBe(true);
    }
    // Every row is centred on the same line.
    const mid = new Set([...new Set(g.nodes.map(n => n.layer))].map(l => {
      const row = g.nodes.filter(n => n.layer === l);
      return Math.min(...row.map(n => n.x)) + Math.max(...row.map(n => n.x + n.w));
    }));
    expect(mid.size).toBe(1);
    // A step is always below every step it comes after.
    for (const s of f.steps) for (const a of s.after ?? []) expect(node(g, s.id).layer, `${a} → ${s.id}`).toBeGreaterThan(node(g, a).layer);
  });
  it("course-localization: the start, the three translations side by side, the join, the side branch beside the avatar", () => {
    const g = flowGraph(course);
    const row = (l: number) => g.nodes.filter(n => n.layer === l).sort((a, b) => a.index - b.index).map(n => n.id);
    expect(row(0)).toEqual([START_NODE]);
    expect(row(1)).toEqual(["profile", "transcribe", "motion"]);
    expect(row(2)).toEqual(["translate-a", "translate-b", "translate-c"]);
    expect(row(3)).toEqual(["pick"]);
    // The film excerpts come right after the transcript, but are drawn just above the edit they feed.
    expect(row(5)).toEqual(["avatar", "excerpts", "course"]);
    expect(row(6)).toEqual(["edit"]);
    expect(g.layers).toBe(11);
    expect(Math.max(...[...Array(g.layers).keys()].map(l => row(l).length))).toBe(3);
    expect(g.edges.filter(e => e.kind === "forward" && e.long).map(e => e.id)).toEqual(expect.arrayContaining(["transcribe->excerpts", "motion->edit"]));
  });
  it("the loop backs: one per verdict, dashed lanes on the left, the nested one outside", () => {
    const g = flowGraph(course);
    const backs = Object.fromEntries(g.edges.filter(e => e.kind === "back").map(e => [e.id, e]));
    expect(Object.keys(backs).sort()).toEqual(["check-language->pick:back", "check-video->edit:back", "client-review->edit:back", "text-review->pick:back"]);
    expect(backs["text-review->pick:back"]).toMatchObject({ from: "text-review", to: "pick", max: 5, lane: 0 });
    expect(backs["check-video->edit:back"]).toMatchObject({ max: 3, lane: 0 });
    // Two loop backs over the same rows never share a lane.
    const span = (id: string) => [node(g, backs[id].to).layer, node(g, backs[id].from).layer];
    for (const a of Object.keys(backs)) for (const b of Object.keys(backs)) {
      if (a === b || backs[a].lane !== backs[b].lane) continue;
      const [a0, a1] = span(a), [b0, b1] = span(b);
      expect(a1 < b0 || b1 < a0, `${a} / ${b}`).toBe(true);
    }
    expect(flowGraph(translate).edges.filter(e => e.kind === "back").map(e => [e.from, e.to, e.lane])).toEqual([["check", "translate", 0], ["approve", "translate", 1]]);
  });
  it("forward edges: along `after`, a step with none comes from the start", () => {
    const g = flowGraph(translate);
    expect(g.edges.filter(e => e.kind === "forward").map(e => e.id)).toEqual([`${START_NODE}->measure`, "measure->translate", "translate->check", "check->approve", "approve->bundle"]);
    expect(node(g, "translate")).toMatchObject({ by: "agent", who: "translator", each: "languages" });
    expect(node(g, "measure")).toMatchObject({ by: "script", who: "scripts/measure.mjs" });
  });
  it("with a run: the state of each node, one per item for `each`, the idle ones, the edges passed", async () => {
    const d = await flowsDemo({ now: NOW }).run("20261208-incend");
    const g = flowGraph(d.flow, d.run);
    expect(node(g, START_NODE).state).toBe("done");
    expect(node(g, "motion")).toMatchObject({ state: "done", key: "motion", idle: false });
    expect(node(g, "transcribe").state).toBe("skipped");
    expect(node(g, "profile").state).toBe("skipped");
    expect(node(g, "avatar").items).toEqual([{ item: "en", key: "avatar@en", state: "running" }, { item: "de", key: "avatar@de", state: "waiting" }]);
    expect(node(g, "avatar").state).toBe("running");
    expect(node(g, "text-review").state).toBe("asking");
    expect(node(g, "excerpts").items!.map(i => i.state)).toEqual(["asking", "asking"]);
    expect(node(g, "edit")).toMatchObject({ state: "waiting", idle: true });
    expect(g.edges.find(e => e.id === "pick->text-review")!.passed).toBe(true);
    expect(g.edges.find(e => e.id === "edit->check-language")!.passed).toBe(false);
  });
  it("a step per item waits until its list is written; an empty list skips it", async () => {
    const d = await flowsDemo({ now: NOW }).run("20261208-incend");
    const steps = Object.fromEntries(Object.entries(d.run.steps).filter(([, r]) => r.step !== "avatar"));
    const list = d.flow.steps.find(s => s.id === "avatar")!.each!;
    const { [list]: _list, ...lists } = d.run.lists ?? {};
    expect(node(flowGraph(d.flow, { ...d.run, steps, lists }), "avatar")).toMatchObject({ state: "waiting", idle: true, items: [] });
    expect(node(flowGraph(d.flow, { ...d.run, steps, lists: { ...lists, [list]: [] } }), "avatar").state).toBe("skipped");
  });
  it("the state of a step's items together", () => {
    expect(aggregateState(["done", "failed", "asking"])).toBe("failed");
    expect(aggregateState(["done", "asking"])).toBe("asking");
    expect(aggregateState(["done", "skipped"])).toBe("done");
    expect(aggregateState(["skipped", "skipped"])).toBe("skipped");
    expect(aggregateState(["done", "waiting"])).toBe("waiting");
    expect(aggregateState(["done", "stopped", "waiting"])).toBe("stopped");
    expect(aggregateState(["failed", "stopped"])).toBe("failed");
  });
  it("a run that ended: an instance still running or asking is shown stopped, the document unchanged (§6)", async () => {
    expect([shownState("running", "cancelled"), shownState("asking", "failed"), shownState("asking", "asking"), shownState("running", "running"), shownState("waiting", "cancelled"), shownState("done", "cancelled")])
      .toEqual(["stopped", "stopped", "asking", "running", "waiting", "done"]);
    const d = await flowsDemo({ now: NOW }).run("20261203-secinfo");
    expect(d.run.state).toBe("cancelled");
    expect(Object.values(d.run.steps).filter(r => r.state === "running" || r.state === "asking").length).toBeGreaterThan(0);
    const g = flowGraph(d.flow, d.run);
    const shown = g.nodes.flatMap(n => [n.state, ...(n.items ?? []).map(i => i.state)]);
    expect(shown).toContain("stopped");
    expect(shown.filter(s => s === "running" || s === "asking")).toEqual([]);
    // Nobody is waited for in it: neither its summary nor the index's people asked count it.
    const demo = flowsDemo({ now: NOW });
    expect((await demo.runs("course-localization")).find(r => r.id === "20261203-secinfo")!.asking).toBe(0);
    expect((await demo.index()).asking.filter(a => a.run === "20261203-secinfo")).toEqual([]);
  });
});

describe("the demo: content/demo/flows.demo.json, the actions in memory", () => {
  it("the two example flows, valid", () => {
    for (const f of DEMO_FLOWS) expect(checkFlow(f)).toEqual([]);
  });
  it("the document as the server serves it in demo: moving, waiting for people, failed after 3 rounds, cancelled, done", async () => {
    const d = flowsDemo({ now: NOW });
    const runs = await d.runs("course-localization");
    expect(runs.map(r => r.state)).toEqual(["running", "asking", "failed", "cancelled", "done"]);
    expect(runs[0]).toMatchObject({ id: "20261208-incend", title: "Cours incendie", asking: 3, progress: { done: 14, total: 30 }, engine: "local" });
    expect(runs[2]).toMatchObject({ failedStep: "check-video@nl-nl", error: { en: "3 rounds without a yes" } });
    const r = (await d.run("20261208-incend")).run;
    expect(r.steps["avatar@en"]).toMatchObject({ state: "running", attempt: 2, tries: 1 });
    expect(r.steps["pick@de"]).toMatchObject({ round: 2, comments: [expect.objectContaining({ from: "text-review@de" })] });
    const idx = await d.index();
    expect(idx.asking.map(a => a.key)).toEqual(["client-review@en", "client-review@nl-be", "excerpts@de", "excerpts@en", "text-review@de", "choose", "golive"]);
    expect(idx.flows.filter(f => f.runs.total || !f.space).map(f => [f.id, f.steps, f.by, f.runs.total])).toEqual([["course-localization", 16, { agent: 7, script: 5, human: 4 }, 5], ["translate-review", 5, { agent: 2, script: 2, human: 1 }, 0], ["seo-audit", 9, { agent: 4, script: 4, human: 1 }, 1], ["ads-create", 4, { agent: 1, script: 2, human: 1 }, 1]]);
    // The other flows the space's instance adds are listed, with no run yet.
    expect(idx.flows.filter(f => f.space === "bakery" && !f.runs.total).map(f => f.id)).toEqual(["blog-daily", "ai-visibility", "ads-review", "marketing-week"]);
    expect(idx.flows[1].unapproved).toEqual(["briefs/check.md", "briefs/translate.md", "flow.json", "scripts/bundle.mjs", "scripts/measure.mjs"]);
    expect((await d.flowFile("course-localization", "scripts/avatar.mjs")).text).toContain("HeyGen");
    expect((await d.runFile("20261208-incend", "work/course-text@en/text.md")).path).toBe("work/course-text@en/text.md");
    expect(instancesOf(r, course.steps.find(s => s.id === "avatar")!).map(i => i.key)).toEqual(["avatar@en", "avatar@de"]);
  });
  it("the actions, in memory: answer, cancel, approve (refused when the digests differ), start (refused, not approved, then approved), turned off", async () => {
    const d = flowsDemo({ now: NOW });
    await expect(d.answer("20261208-incend", { key: "text-review@de", decision: "no" })).rejects.toMatchObject({ status: 400, problems: ["comment: required with a no"] });
    const a = await d.answer("20261208-incend", { key: "text-review@de", decision: "yes" });
    expect(a.asking).toBe(2);
    expect((await d.run("20261208-incend")).run.steps["avatar@de"].state).toBe("running");
    expect((await d.cancel("20261208-incend")).state).toBe("cancelled");
    await expect(d.cancel("20261208-incend")).rejects.toMatchObject({ status: 409 });
    await expect(d.start("translate-review", { inputs: {} })).rejects.toMatchObject({ status: 409, code: "not approved", unapproved: expect.arrayContaining(["scripts/measure.mjs"]) });
    const digests = await d.digests("translate-review");
    await expect(d.approve("translate-review", { ...digests, "scripts/measure.mjs": "0".repeat(64) })).rejects.toMatchObject({ status: 409, files: digests });
    await d.approve("translate-review", digests);
    await expect(d.start("translate-review", { inputs: { source: "/tmp/a.md", languages: ["en"] }, engine: "inngest" })).rejects.toMatchObject({ status: 409, code: "engine not available", engine: "inngest" });
    await expect(d.start("translate-review", { inputs: {} })).rejects.toMatchObject({ status: 400, problems: expect.arrayContaining(["source: required"]) });
    const s = await d.start("translate-review", { inputs: { source: "/tmp/a.md", languages: ["en"] }, title: "Essai" });
    expect(s).toMatchObject({ title: "Essai", state: "running", flow: { id: "translate-review" } });
    expect((await d.runs("translate-review"))[0].id).toBe(s.id);
    await expect(flowsDemo({ readonly: true }).cancel("20261208-incend")).rejects.toMatchObject({ status: 403, code: "turned off" });
    expect((await flowsDemo({ readonly: true }).index()).can.write).toBe(false);
    expect((await flowsDemo({ empty: true }).index()).flows).toEqual([]);
    await expect(flowsDemo({ fail: true }).index()).rejects.toMatchObject({ code: "network" });
  });
});

describe("the sources", () => {
  it("the routes of /api/flows, with the token", async () => {
    const seen: string[] = [];
    const s = flowsSourceOver(async (path, init) => {
      seen.push(`${init.method} ${path} ${init.headers["X-Alta-Token"] ?? ""} ${init.body ?? ""}`.trim());
      if (path.endsWith("/runs") && init.method === "POST") return { status: 201, json: { run: { id: "r1" } } };
      if (path.startsWith("/api/flows/runs?")) return { status: 200, json: { runs: [{ id: "r1" }] } };
      if (path.endsWith("/digests")) return { status: 200, json: { files: { "a.mjs": "x" } } };
      if (path.includes("/answer") || path.includes("/cancel")) return { status: 200, json: { run: { id: "r1" } } };
      if (path === "/api/flows/nope") return { status: 404, json: { error: "unknown flow" } };
      return { status: 200, json: {} };
    }, { token: () => "tk" });
    await s.index(); await s.flow("course-localization"); await s.flowFile("course-localization", "scripts/a b.mjs");
    expect(await s.runs("course-localization")).toEqual([{ id: "r1" }]);
    await s.run("r1"); await s.runFile("r1", "work/x/y.json");
    expect(await s.start("f", { inputs: { a: "b" }, title: "T" })).toEqual({ id: "r1" });
    await s.answer("r1", { key: "k", decision: "yes" }); await s.cancel("r1");
    expect(await s.digests("f")).toEqual({ "a.mjs": "x" });
    await s.approve("f", { "a.mjs": "x" });
    await expect(s.flow("nope")).rejects.toMatchObject({ status: 404, code: "unknown flow" });
    expect(seen).toEqual([
      "GET /api/flows tk", "GET /api/flows/course-localization tk", "GET /api/flows/course-localization/file?path=scripts%2Fa%20b.mjs tk",
      "GET /api/flows/runs?flow=course-localization tk", "GET /api/flows/runs/r1 tk", "GET /api/flows/runs/r1/file?path=work%2Fx%2Fy.json tk",
      'POST /api/flows/f/runs tk {"inputs":{"a":"b"},"title":"T"}', 'POST /api/flows/runs/r1/answer tk {"key":"k","decision":"yes"}',
      "POST /api/flows/runs/r1/cancel tk {}", "GET /api/flows/f/digests tk", 'POST /api/flows/f/approve tk {"files":{"a.mjs":"x"}}', "GET /api/flows/nope tk",
    ]);
  });
  it("a refusal keeps what the server gave beside its error: unapproved, engine, the new digests, problems", async () => {
    const answers: Record<string, { status: number; json: unknown }> = {
      "POST /api/flows/a/runs": { status: 409, json: { error: "not approved", unapproved: ["scripts/x.mjs", 3] } },
      "POST /api/flows/b/runs": { status: 409, json: { error: "engine not available", engine: "inngest" } },
      "POST /api/flows/c/runs": { status: 400, json: { error: "bad input", problems: ["source: required"] } },
      "POST /api/flows/a/approve": { status: 409, json: { error: "the folder changed since it was shown: read it again", files: { "scripts/x.mjs": "ab" } } },
    };
    const s = flowsSourceOver(async (path, init) => answers[`${init.method} ${path}`] ?? { status: 200, json: {} });
    await expect(s.start("a", { inputs: {} })).rejects.toMatchObject({ status: 409, code: "not approved", unapproved: ["scripts/x.mjs"] });
    await expect(s.start("b", { inputs: {} })).rejects.toMatchObject({ status: 409, code: "engine not available", engine: "inngest" });
    await expect(s.start("c", { inputs: {} })).rejects.toMatchObject({ status: 400, problems: ["source: required"] });
    const e = await s.approve("a", {}).catch(x => x);
    expect([e.files, isFolderChanged(e)]).toEqual([{ "scripts/x.mjs": "ab" }, true]);
  });
  it("the demo while the server has no /api/flows (a bare 404), the server as soon as it answers; another failure stays", async () => {
    const said: string[] = [];
    const off = flowsSourceOver(async () => ({ status: 404, json: {} }));
    const s = flowsLiveOrDemo(off, flowsDemo({ now: NOW }), m => said.push(m));
    expect((await s.index()).demo).toBe(true);
    expect((await s.runs()).length).toBe(7);
    expect([said, s.mode?.()]).toEqual([["demo"], "demo"]);
    const live = flowsLiveOrDemo(flowsSourceOver(async () => ({ status: 200, json: { flows: [], engines: [], asking: [], can: { write: true } } })), flowsDemo(), m => said.push(m));
    expect((await live.index()).demo).toBeUndefined();
    expect(live.mode?.()).toBe("live");
    const broken = flowsLiveOrDemo(flowsSourceOver(async () => ({ status: 500, json: { error: "boom" } })), flowsDemo());
    await expect(broken.index()).rejects.toMatchObject({ status: 500 });
  });
  it("polls every 2 s while a run moves, 10 s while it waits for people, never once it ended", () => {
    expect([pollEvery("running"), pollEvery("asking"), pollEvery("done"), pollEvery("failed")]).toEqual([2000, 10_000, null, null]);
  });
});

describe("the words", () => {
  it("durations, states, steps, who, items, when; every state has words in both languages", () => {
    expect([durationWords(45_000, "en"), durationWords(12 * 60_000, "fr"), durationWords((7 * 60 + 38) * 60_000, "fr"), durationWords(28 * 3_600_000, "fr"), durationWords(28 * 3_600_000, "en"), durationWords(2 * 3_600_000, "en")])
      .toEqual(["45 s", "12 min", "7 h 38", "1 j 4 h", "1 d 4 h", "2 h"]);
    expect([stateWord("asking", "fr", "run"), stateWord("done", "fr"), stateWord("done", "fr", "run"), stateWord("waiting", "en"), stateWord("stopped", "fr"), stateWord("stopped", "en")]).toEqual(["Attend quelqu'un", "Fait", "Terminé", "Not yet", "Arrêtée", "Stopped"]);
    for (const st of ["running", "asking", "done", "failed", "cancelled"]) { expect(en).toHaveProperty([`flows.run.${st}`]); expect(fr).toHaveProperty([`flows.run.${st}`]); }
    for (const st of ["waiting", "running", "asking", "done", "skipped", "failed", "stopped"]) { expect(en).toHaveProperty([`flows.step.${st}`]); expect(fr).toHaveProperty([`flows.step.${st}`]); }
    expect(stepsWords({ steps: 16, by: { agent: 7, script: 5, human: 4 } }, "fr")).toBe("16 étapes · 7 agents, 5 scripts, 4 personnes");
    expect(stepsWords({ steps: 5, by: { agent: 2, script: 0, human: 1 } }, "en")).toBe("5 steps · 2 agents, 1 person");
    const review = course.steps.find(s => s.id === "client-review")!;
    expect(whoWords(review, "fr")).toBe("Une personne : la cliente");
    expect(whoWords(course.steps.find(s => s.id === "avatar")!, "en")).toBe("Script scripts/avatar.mjs");
    expect(itemLabel(course, review, "nl-be", "fr")).toBe("Flamand");
    expect(whenWords("2026-12-10T08:12:00Z", NOW, "en")).toMatch(/^Today, /);
    expect(whenWords("2026-12-09T08:12:00Z", NOW, "fr")).toMatch(/^Hier, /);
    expect(whenWords("2026-12-02T08:12:00Z", NOW, "fr")).toMatch(/^2 déc\.?, /);
  });
});
