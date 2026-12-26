// The memory a chart keeps for its owner (alta.memory/0.1, RFC 0083): the document's rules, what the routes give of it
// (the index, one page, some months), the chart that declares one (`extensions["alta.os"].memory`), the store over
// temporary folders (a link, a broken document, a document written again), and the demo server. Invented data only.
import { mkdirSync, mkdtempSync, readFileSync, renameSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MAX_MEMORY_LINES, checkMemory, memoryIndex, memoryMoments, memoryPage, type MemoryDocument } from "../core/memory/memory";
import { osMemoryOf, osProblems, osViewsOf } from "../core/os/extension";
import { validate } from "../packages/sdk/src/index";
import { startServer, type Running } from "./helpers/server";

const doc = (extra: Partial<MemoryDocument> = {}): MemoryDocument => ({
  schema: "alta.memory/0.1", at: "2026-12-24T08:00:00Z", counts: { sources: 3, read: 2 },
  sources: [{ id: "s1", kind: "audio", title: "A walk" }, { id: "s2", kind: "note", title: "A note" }, { id: "s3", kind: "audio", title: "Not read yet" }],
  pages: [
    { id: "bread", kind: "idea", title: "Bread", path: [{ date: "2024-01-05", source: "s1", said: "A first loaf.", quote: "It holds.", who: "owner" }] },
    { id: "shop", kind: "project", title: "The shop", whose: { is: "person", person: "Ada", sure: false }, path: [
      { date: "2024-01-05", source: "s1", said: "An idea.", quote: "Why not.", who: "Speaker 2" }, { date: "2024-01-20", source: "s2", said: "A place." }, { date: "2024-04-02", source: "s2", said: "A price.", quote: "Too much." }] },
  ],
  links: [["bread", "shop", 1]], ...extra,
});
const rulesOf = (x: unknown) => checkMemory(x).map(p => /\((memory\.[a-z]+)\)$/.exec(p)?.[1] + " " + p.split(":")[0]);

describe("the document", () => {
  it("passes, with and without a page", () => {
    expect(checkMemory(doc())).toEqual([]);
    expect(checkMemory(doc({ pages: [], links: [], followed: [{ id: "inbox", title: "Inbox", on: true, taken: 0, waiting: 3 }], questions: [{ statement: "Two names, one person" }] }))).toEqual([]);
  });
  it("says what is wrong, where, and by which rule", () => {
    for (const bad of [null, [], "x", {}, { schema: "alta.memory/9" }]) expect(rulesOf(bad)[0]).toContain("memory.schema");
    expect(rulesOf({ ...doc(), more: 1 })).toEqual(["memory.field more"]);
    const page = doc().pages[1], one = (p: object) => rulesOf(doc({ pages: [doc().pages[0], { ...page, ...p } as never] }));
    expect(one({ kind: "place" })).toEqual(["memory.field pages[1].kind"]);
    expect(one({ path: [] })).toEqual(["memory.field pages[1].path"]);
    expect(one({ path: [...page.path].reverse() })).toEqual(["memory.field pages[1].path[1].date", "memory.field pages[1].path[2].date"]);
    expect(one({ path: [{ date: "2024-02-31", source: "s9", said: "x" }] })).toEqual(["memory.field pages[1].path[0].date", "memory.ref pages[1].path[0].source"]);
    expect(one({ whose: { is: "me", sure: true } })).toEqual(["memory.field pages[1].whose.is"]);
    expect(rulesOf(doc({ links: [["bread", "gone", 1], ["bread", "shop", 0]] }))).toEqual(["memory.ref links[0]", "memory.field links[1]"]);
    expect(rulesOf(doc({ pages: [doc().pages[0], doc().pages[0]], links: [] }))).toEqual(["memory.ref pages[1].id"]);
  });
  it("alta lint knows it, and names the rule and the field", () => {
    expect(validate(doc())).toMatchObject({ kind: "memory", ok: true });
    expect(validate(doc({ links: [["bread", "gone", 1]] })).problems[0]).toMatchObject({ rule: "memory.ref", field: expect.stringContaining("links[0]") });
  });
});

describe("what the routes give of it", () => {
  it("the index: the pages with the most moments first, counted by month, without their path", () => {
    const x = memoryIndex(doc());
    expect(x.pages.map(p => [p.id, p.first, p.last, p.moments, p.months])).toEqual([["shop", "2024-01-05", "2024-04-02", 3, [["2024-01", 2], ["2024-04", 1]]], ["bread", "2024-01-05", "2024-01-05", 1, [["2024-01", 1]]]]);
    expect(x.counts).toEqual({ sources: 3, read: 2, kinds: [["audio", 2], ["note", 1]] });
    // What a page is, else where it is now, else its latest moment.
    expect(x.pages.map(p => p.about)).toEqual(["A price.", "A first loaf."]);
    expect(JSON.stringify(x)).not.toContain("It holds.");
    expect([x.stopped, memoryIndex(doc({ stopped: true })).stopped]).toEqual([undefined, true]);
    expect(rulesOf(doc({ stopped: false as never }))).toEqual(["memory.field stopped"]);
  });
  it("one page: each moment with its source, and whose words it holds", () => {
    expect(memoryPage(doc(), "shop")).toMatchObject({ path: [{ source: { kind: "audio", title: "A walk" } }, {}, {}], spoken: { owner: 0, others: 2, voices: ["Speaker 2"] } });
    expect(memoryPage(doc(), "bread")!.spoken).toEqual({ owner: 1, others: 0, voices: [] });
    expect(memoryPage(doc(), "gone")).toBeUndefined();
  });
  it("the moments of some months, oldest first, no more than the most", () => {
    expect(memoryMoments(doc(), "2024-01", "2024-03").map(m => [m.date, m.page, m.source.id])).toEqual([["2024-01-05", "bread", "s1"], ["2024-01-05", "shop", "s1"], ["2024-01-20", "shop", "s2"]]);
    const long = doc({ links: [], pages: [{ id: "a", kind: "idea", title: "A", path: Array.from({ length: MAX_MEMORY_LINES + 5 }, () => ({ date: "2024-01-01", source: "s1", said: "x" })) }] });
    expect(memoryMoments(long, "2024-01", "2024-01")).toHaveLength(MAX_MEMORY_LINES);
  });
});

describe("the chart that keeps one", () => {
  const chart = (memory: unknown, more: object = {}) => ({ flows: ["flows/read", "flows/look", "flows/ask"], extensions: { "alta.os": { memory, ...more } } });
  const rules = (memory: unknown) => osProblems({ memory }, chart(memory)).map(p => `${p.rule} ${p.field}`);
  it("names flows it ships; views are then optional", () => {
    expect(osMemoryOf(chart({ import: "read", follow: "look", ask: ["ask"] }))).toEqual({ import: "read", follow: "look", ask: ["ask"] });
    expect(osViewsOf(chart({ import: "read" }))).toBeUndefined();
    expect(osProblems({}, chart(undefined)).map(p => p.rule)).toEqual(["os.extension"]);
    expect(rules({ follow: "look" })).toEqual([`os.memory extensions["alta.os"].memory.import`]);
    expect(rules({ import: "gone", ask: ["ask", "ask"], other: 1 })).toEqual([`os.memory extensions["alta.os"].memory.other`, `os.memory extensions["alta.os"].memory.ask`, `os.flow extensions["alta.os"].memory.import`]);
    expect(osMemoryOf(chart({ import: "gone" }))).toBeUndefined();
  });
});

describe("the store, over temporary folders", () => {
  const root = mkdtempSync(join(tmpdir(), "alta-memory-view-")), at = join(root, "keeper/memory");
  const put = (x: unknown) => { mkdirSync(at, { recursive: true }); writeFileSync(join(at, "new"), typeof x === "string" ? x : JSON.stringify(x)); renameSync(join(at, "new"), join(at, "memory.json")); };
  let store: any, charts: object[] = [{ chart: "keeper", title: "Keeper", memory: { import: "read" } }];
  beforeAll(async () => {
    // @ts-expect-error a module of the server, plain JavaScript
    const { createMemory } = await import("../server/memory/store.mjs");
    store = createMemory({ chartsOf: () => charts, offersOf: () => [{ chart: "keeper", title: "Keeper" }], instanceOf: (_: string, c: string) => join(root, c) });
  });
  it("empty before a document, then its index, read again once it is written again", () => {
    expect(store.index("default")).toEqual({ state: "empty", chart: "keeper", title: "Keeper", flows: { import: "read" } });
    put(doc({ pages: [], links: [] }));
    expect(store.index("default")).toMatchObject({ state: "empty", counts: { sources: 3, read: 2 } });
    put(doc());
    expect(store.index("default")).toMatchObject({ state: "ready", pages: [{ id: "shop" }, { id: "bread" }] });
    expect(store.page("default", "bread").title).toBe("Bread");
    expect(store.page("default", "gone")).toBeNull();
    expect(store.moments("default", "2024-04", "2024-04")).toHaveLength(1);
  });
  it("a document that does not pass is said, and none of it is given", () => {
    put(doc({ links: [["bread", "gone", 1]] }));
    expect(store.index("default")).toMatchObject({ state: "broken", problems: [expect.stringContaining("memory.ref")] });
    expect(store.page("default", "bread")).toBeNull();
    put("{");
    expect(store.index("default").state).toBe("broken");
  });
  it("a link is not followed, and a space without such a chart has the charts that would keep one", () => {
    writeFileSync(join(root, "elsewhere.json"), JSON.stringify(doc()));
    renameSync(join(at, "memory.json"), join(at, "old.json"));
    symlinkSync(join(root, "elsewhere.json"), join(at, "memory.json"));
    expect(store.index("default").state).toBe("empty");
    charts = [];
    expect(store.index("default")).toEqual({ state: "none", offers: [{ chart: "keeper", title: "Keeper" }] });
  });
});

describe("the servers", () => {
  let demo: Running, blank: Running;
  const get = async (s: Running, path: string, token = "test-token") => { const r = await fetch(`${s.base}${path}`, { headers: { "X-Alta-Token": token } }); return { status: r.status, body: await r.json() as any }; };
  beforeAll(async () => { [demo, blank] = await Promise.all([startServer(["--demo"]), startServer([])]); });
  afterAll(() => { demo?.stop(); blank?.stop(); });
  it("the demo's files pass, in both languages with the same pages", () => {
    const [en, fr] = ["memory.demo.json", "memory.fr.demo.json"].map(f => JSON.parse(readFileSync(join(import.meta.dirname, "../content/demo", f), "utf8")).memory as MemoryDocument);
    expect([...checkMemory(en), ...checkMemory(fr)]).toEqual([]);
    expect(fr.pages.map(p => p.id)).toEqual(en.pages.map(p => p.id));
  });
  it("answers the example space's memory, behind the token", async () => {
    expect((await get(demo, "/api/memory?space=bakery", "no")).status).toBeGreaterThanOrEqual(401);
    const { body } = await get(demo, "/api/memory?space=bakery");
    expect(body).toMatchObject({ state: "ready", chart: "memory-wiki", flows: { import: "import-sources" } });
    expect((await get(demo, `/api/memory/page?space=bakery&id=${body.pages[0].id}`)).body.page.path[0].source.title).toBeTruthy();
    expect((await get(demo, "/api/memory/page?space=bakery&id=gone")).status).toBe(404);
    expect((await get(demo, "/api/memory/moments?space=bakery&from=2024-01&to=2024-03")).body.moments.length).toBeGreaterThan(0);
    expect((await get(demo, "/api/memory/moments?space=bakery&from=x&to=2024-03")).status).toBe(400);
    expect((await get(demo, "/api/memory?space=../x")).status).toBe(400);
  });
  it("a machine without the chart is offered memory-wiki", async () => {
    expect((await get(blank, "/api/memory?space=default")).body).toEqual({ state: "none", offers: [{ chart: "memory-wiki", title: { en: "Memory wiki", fr: "Wiki de la mémoire" } }] });
  });
});
