// The tab Threads of a space and the page of one instance (@altasystem/ui-core spaces-threads.ts): each call is the
// route its standard gives, with the token; the models only filter, sort and group what the routes and the machine's
// document answer. And the two filters of GET …/documents these pages read (`by`, `thread`), in the core's search.
import { describe, expect, it } from "vitest";
import {
  AltaError, documentsByKind, flowOfInstance, instanceDecisions, instanceFlows, kindTitle, resultDocument, sideOf, spaceInstances, spacesThreadsSourceOver,
  threadGestures, threadLine, threadsInOrder, threadsOfChart, type DocumentRow, type FlowSummary, type Thread, type Transport,
} from "../packages/ui-core/src/index";
import { DEMO_DECISIONS, DEMO_KNOWLEDGE, DEMO_THREADS, spacesDemo, spacesThreadsDemo } from "../packages/ui-core/src/testing/fake-client";
import { DEMO_SYSTEM } from "../packages/ui-core/src/testing/system-demo";
import { indexRow } from "../core/knowledge/index";
import { searchAll } from "../core/knowledge/search";

function fake(answer: (path: string, method: string, body: unknown) => { status: number; json: unknown }) {
  const calls: { path: string; method: string; body: unknown; token?: string }[] = [];
  const transport: Transport = async (path, init) => {
    const body = init.body ? JSON.parse(init.body) : undefined;
    calls.push({ path, method: init.method, body, token: init.headers["X-Alta-Token"] });
    return answer(path, init.method, body);
  };
  return { calls, source: spacesThreadsSourceOver(transport, { token: () => "tok" }) };
}

const thread = (o: Partial<Thread> & Pick<Thread, "id" | "opened">): Thread => ({
  schema: "alta.thread/0.1", space: "bakery", kind: "ask", subject: o.id, from: { chart: "team-lead", agent: "director" },
  to: { chart: "marketing-machine", agent: "marketer" }, depth: 0, state: "waiting", waiting: "to", limits: { turns: 6, timeout: "30m" },
  turns: [{ n: 1, by: "from", at: o.opened, chars: 10 }], ...o,
} as Thread);

describe("spacesThreadsSource", () => {
  it("calls each route with the token", async () => {
    const { calls, source } = fake(path => ({
      status: 200,
      json: path.endsWith("/stop") ? { thread: { id: "th-p7w2n5c8r4ze" } } : path === "/api/threads/pause" ? { space: "bakery", paused: true }
        : path.startsWith("/api/charts/history") ? { releases: [{ revision: 1 }] } : path.startsWith("/api/charts") ? { charts: [{ id: "team-lead" }] } : { flows: [] },
    }));
    expect((await source.stop("th-p7w2n5c8r4ze")).id).toBe("th-p7w2n5c8r4ze");
    expect(await source.pause("bakery", true)).toEqual({ space: "bakery", paused: true });
    await source.flows();
    expect(await source.charts("bakery")).toEqual([{ id: "team-lead" }]);
    expect(await source.history("team-lead", "bakery")).toEqual([{ revision: 1 }]);
    expect(calls.map(c => `${c.method} ${c.path}`)).toEqual([
      "POST /api/threads/th-p7w2n5c8r4ze/stop", "POST /api/threads/pause", "GET /api/flows", "GET /api/charts?space=bakery", "GET /api/charts/history?id=team-lead&space=bakery",
    ]);
    expect(calls[1].body).toEqual({ space: "bakery", paused: true });
    expect(calls.every(c => c.token === "tok")).toBe(true);
    expect(source.mode()).toBe("live");
  });

  it("says a refusal in the server's words", async () => {
    const { source } = fake(() => ({ status: 403, json: { error: "turned off", demo: true } }));
    await expect(source.stop("th-p7w2n5c8r4ze")).rejects.toMatchObject({ status: 403, code: "turned off" });
  });

  it("in the demo: stop and pause refused, the flows and the catalog of the demo", async () => {
    const d = spacesThreadsDemo();
    expect(d.mode()).toBe("demo");
    await expect(d.stop("th-p7w2n5c8r4ze")).rejects.toBeInstanceOf(AltaError);
    await expect(d.pause("bakery", true)).rejects.toMatchObject({ status: 403, code: "turned off" });
    expect((await d.flows()).flows.length).toBeGreaterThan(0);
    expect((await d.charts("bakery")).map(c => c.id)).toEqual(expect.arrayContaining(["team-lead", "marketing-machine"]));
    expect(await d.history("team-lead", "bakery")).toEqual([]);
  });
});

describe("threads", () => {
  it("lists the waiting threads first, then the closed, each newest first", () => {
    const list = [
      thread({ id: "th-aaaaaaaaaaa1", opened: "2026-12-10T09:00:00Z", state: "closed", waiting: undefined, result: { state: "done" }, closed: "2026-12-10T10:00:00Z" }),
      thread({ id: "th-aaaaaaaaaaa2", opened: "2026-12-11T09:00:00Z" }),
      thread({ id: "th-aaaaaaaaaaa3", opened: "2026-12-12T09:00:00Z", state: "closed", waiting: undefined, result: { state: "stopped" }, closed: "2026-12-12T09:05:00Z" }),
      thread({ id: "th-aaaaaaaaaaa4", opened: "2026-12-13T09:00:00Z" }),
    ];
    expect(threadsInOrder(list).map(t => t.id)).toEqual(["th-aaaaaaaaaaa4", "th-aaaaaaaaaaa2", "th-aaaaaaaaaaa3", "th-aaaaaaaaaaa1"]);
  });

  it("a line holds the thread's facts: who to whom, the task, the state and how it closed, turns against the limit", () => {
    const closed = DEMO_THREADS.threads.find(t => t.state === "closed")!;
    expect(threadLine(closed)).toEqual({
      id: "th-k3v9q2m7x1pa", kind: "task", task: "article", subject: "An article: why sourdough keeps longer",
      from: { chart: "team-lead", agent: "director" }, to: { chart: "marketing-machine", agent: "marketer" }, state: "closed", result: "done",
      turns: 4, limit: 6, opened: "2026-12-14T09:00:00Z", closed: "2026-12-14T09:12:40Z",
    });
    const open = threadLine(DEMO_THREADS.threads.find(t => t.state === "waiting")!);
    expect(open).toMatchObject({ state: "waiting", waiting: "to", turns: 1, limit: 6 });
    expect(open.result).toBeUndefined();
  });

  it("names a side by its agent's title in the document, else its id", () => {
    const instances = spaceInstances(DEMO_SYSTEM, "bakery");
    expect(sideOf(instances, { chart: "team-lead", agent: "director" }).name).toEqual(expect.objectContaining({ en: "Ada" }));
    expect(sideOf(instances, { chart: "gone", agent: "x" }).name).toBe("x");
  });

  it("offers only what the routes offer: stop a waiting thread, pause or resume the space", () => {
    expect(threadGestures({ paused: false }, { state: "waiting" })).toEqual({ stop: true, pause: true, resume: false });
    expect(threadGestures({ paused: true }, { state: "closed" })).toEqual({ stop: false, pause: false, resume: true });
  });

  it("finds a thread's result document among the rows, by its `thread`", async () => {
    const rows = await spacesDemo().documents("bakery", { thread: "th-k3v9q2m7x1pa" });
    expect(resultDocument(rows, "th-k3v9q2m7x1pa")?.id).toBe("d-20261214-t4r7nd");
    expect(resultDocument(DEMO_KNOWLEDGE.rows, "th-p7w2n5c8r4ze")).toBeUndefined();
  });

  it("the threads of one instance are those it opened or answered", () => {
    const list = { threads: [...DEMO_THREADS.threads, thread({ id: "th-aaaaaaaaaaa9", opened: "2026-12-01T09:00:00Z", from: { chart: "a", agent: "a" }, to: { chart: "b", agent: "b" } })] };
    expect(threadsOfChart(list, "team-lead").map(t => t.id)).toEqual(["th-p7w2n5c8r4ze", "th-k3v9q2m7x1pa"]);
    expect(threadsOfChart(null, "team-lead")).toEqual([]);
  });
});

describe("one instance", () => {
  const flow = (o: Partial<FlowSummary>): FlowSummary => ({ id: "f", version: "1.0.0", title: { en: "F" }, steps: 1, by: { agent: 1, script: 0, human: 0 }, problems: [], unapproved: [], runs: { total: 0, running: 0, asking: 0, failed: 0, done: 0, cancelled: 0 }, ...o });

  it("its flows are those whose space and chart say so (no space: default)", () => {
    expect(flowOfInstance({ chart: "marketing-machine", space: "bakery" }, "bakery", "marketing-machine")).toBe(true);
    expect(flowOfInstance({ chart: "marketing-machine" }, "bakery", "marketing-machine")).toBe(false);
    expect(flowOfInstance({ chart: "marketing-machine" }, "default", "marketing-machine")).toBe(true);
    expect(flowOfInstance({ space: "bakery" }, "bakery", "marketing-machine")).toBe(false);
    const index = { flows: [
      flow({ id: "seo-audit", key: "bakery--seo-audit", space: "bakery", chart: "marketing-machine" }),
      flow({ id: "week", key: "bakery--week", space: "bakery", chart: "marketing-machine", last: { id: "r1", flow: { id: "week", version: "1" }, state: "done", startedAt: "2026-12-14T08:00:00Z", progress: { done: 1, total: 1 }, asking: 0 } }),
      flow({ id: "week", key: "other--week", space: "other", chart: "marketing-machine" }),
      flow({ id: "ask-owner", key: "bakery--ask-owner", space: "bakery", chart: "team-lead" }),
    ] };
    expect(instanceFlows(index, "bakery", "marketing-machine").map(f => f.key)).toEqual(["bakery--week", "bakery--seo-audit"]);
    expect(instanceFlows(null, "bakery", "x")).toEqual([]);
  });

  it("what waits from it is the queue's decisions of its space and chart", () => {
    expect(instanceDecisions(DEMO_DECISIONS, "bakery", "marketing-machine").map(d => d.id)).toEqual(["step:wk51-bakery-seo:choose", "step:wk51-bakery-ads:golive"]);
    expect(instanceDecisions(DEMO_DECISIONS, "bakery", "team-lead")).toEqual([]);
  });

  it("groups what it wrote by kind, newest first", () => {
    const row = (id: string, kind: string, at: string) => ({ id, kind, at, title: id, by: "c", confirmed: false, bytes: 1, excerpt: "", status: "current" }) as DocumentRow;
    const groups = documentsByKind([row("d1", "c.report", "2026-12-01T00:00:00Z"), row("d2", "c.note", "2026-12-05T00:00:00Z"), row("d3", "c.report", "2026-12-07T00:00:00Z")]);
    expect(groups.map(g => [g.kind, g.rows.map(r => r.id)])).toEqual([["c.report", ["d3", "d1"]], ["c.note", ["d2"]]]);
    const titles = { kinds: { "c.report": { en: "Report", fr: "Rapport" } }, charts: {}, agents: {}, blocks: {} };
    expect(kindTitle("c.report", titles, "fr")).toBe("Rapport");
    // The kind of a chart that left the space: its own word.
    expect(kindTitle("gone.week-note", titles, "fr")).toBe("week-note");
  });
});

describe("the documents' filters `by` and `thread` (alta-knowledge-0.1 §9)", () => {
  it("a row keeps the thread of its header, and the search filters on it and on `by`", () => {
    const h = (id: string, by: string, kind: string, thread?: string) => ({ schema: "alta.document/0.1", id, title: id, kind, source: by === "engine" ? "thread" : "agent", by, at: `2026-12-1${id.slice(-1)}T00:00:00Z`, confirmed: false, ...(thread ? { thread } : {}) }) as never;
    const rows = [indexRow(h("d-20261214-aaaaa1", "engine", "thread.result", "th-k3v9q2m7x1pa"), "x"), indexRow(h("d-20261214-aaaaa2", "team-lead", "team-lead.report"), "y")]
      .map(r => ({ ...r, status: "current" as const }));
    expect(rows[0].thread).toBe("th-k3v9q2m7x1pa");
    expect(rows[1].thread).toBeUndefined();
    expect(searchAll({}, rows, { thread: "th-k3v9q2m7x1pa" }).map(r => r.id)).toEqual(["d-20261214-aaaaa1"]);
    expect(searchAll({}, rows, { by: "team-lead" }).map(r => r.id)).toEqual(["d-20261214-aaaaa2"]);
    expect(searchAll({}, rows, { by: "owner" })).toEqual([]);
  });
});
