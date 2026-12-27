// The memory of a space, in GBrain (alta.memory/0.2, RFC 0084): the state's rules, a page of GBrain read, what the
// routes give (the index, one page, some months), the chart that declares one (`extensions["alta.os"].memory`), the
// store over temporary folders (a page written, changed, gone; a link; a brain that does not answer), and the demo
// server. Invented data only.
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MAX_MEMORY_LINES, checkMemory, memoryIndex, memoryMoments, memoryPage, type Memory, type MemoryState } from "../core/memory/memory";
import { brainMemory, brainPage, frontmatter } from "../core/memory/brain";
import { osMemoryOf, osProblems, osViewsOf } from "../core/os/extension";
import { validate } from "../packages/sdk/src/index";
import { startServer, type Running } from "./helpers/server";

const state = (extra: Partial<MemoryState> = {}): MemoryState => ({
  schema: "alta.memory/0.2", at: "2026-12-24T08:00:00Z", source: "alta-memory", counts: { sources: 3, read: 2, kinds: [["note", 1], ["audio", 2]] }, ...extra,
});
const doc = (extra: Partial<Memory> = {}): Memory => ({
  at: "2026-12-24T08:00:00Z", counts: state().counts,
  sources: [{ id: "s1", kind: "audio", title: "A walk" }, { id: "s2", kind: "note", title: "A note" }],
  pages: [
    { id: "bread", kind: "idea", title: "Bread", path: [{ date: "2024-01-05", source: "s1", said: "A first loaf.", quote: "It holds.", who: "owner" }] },
    { id: "shop", kind: "project", title: "The shop", whose: { is: "person", person: "Ada", sure: false }, path: [
      { date: "2024-01-05", source: "s1", said: "An idea.", quote: "Why not.", who: "Speaker 2" }, { date: "2024-01-20", source: "s2", said: "A place." }, { date: "2024-04-02", source: "s2", said: "A price.", quote: "Too much." }] },
  ],
  links: [["bread", "shop", 1]], ...extra,
});
const rulesOf = (x: unknown) => checkMemory(x).map(p => /\((memory\.[a-z]+)\)$/.exec(p)?.[1] + " " + p.split(":")[0]);

describe("the state, beside the brain", () => {
  it("passes, before the first page too", () => {
    expect(checkMemory(state())).toEqual([]);
    expect(checkMemory(state({ source: undefined, stopped: true, followed: [{ id: "inbox", title: "Inbox", on: true, taken: 0, waiting: 3 }], questions: [{ statement: "Two names, one person" }] }))).toEqual([]);
  });
  it("says what is wrong, where, and by which rule", () => {
    for (const bad of [null, [], "x", {}, { schema: "alta.memory/0.1" }]) expect(rulesOf(bad)[0]).toContain("memory.schema");
    expect(rulesOf({ ...state(), pages: [] })).toEqual(["memory.field pages"]);
    expect(rulesOf(state({ source: "../brain" }))).toEqual(["memory.field source"]);
    expect(rulesOf(state({ stopped: false as never }))).toEqual(["memory.field stopped"]);
    expect(rulesOf(state({ counts: { sources: 1, read: 0, kinds: [["audio", -1]] } }))).toEqual(["memory.field counts.kinds"]);
    const inbox = { id: "inbox", title: "Inbox", on: true, taken: 0, waiting: 0 };
    expect(rulesOf(state({ followed: [inbox, inbox] }))).toEqual(["memory.ref followed[1].id"]);
  });
  it("alta lint knows it, and names the rule and the field", () => {
    expect(validate(state())).toMatchObject({ kind: "memory", ok: true });
    expect(validate(state({ source: "A b" })).problems[0]).toMatchObject({ rule: "memory.field", field: expect.stringContaining("source") });
  });
});

// As GBrain 0.60 writes a page back: its own fields, the table of the facts, the Timeline with the latest first.
const NADIA = `---
type: person
title: 'Nadia Ferrand: baker''s friend'
aliases:
  - Nad
alta_kind: person
source_kind: put_page
ingested_at: '2026-12-26T10:12:13.895Z'
trust_tier: agent_written
---

An architect.

*Not confirmed.*

## Executive Summary

*Written by an AI.*

Runs [[projects/night-oven|the night oven]] with the owner.

## How it changed
From supplier to partner.

## Facts

<!--- gbrain:facts:begin -->

| # | claim | kind |
|---|-------|------|
| 1 | Likes rye | fact |
<!--- gbrain:facts:end -->

<!-- timeline -->

## Timeline
- **2026-12-21** | [[sources/audio/2026/rec-0042]] — Becomes a partner — at last.
  « On y va ensemble » (owner)
  Change: partner of the shop.
- **2026-12-21** | [[sources/audio/2026/rec-0042]] — Talks of flour \\| \\[\\[no/link\\]\\].
  « Demain » (?)
- **2026-11-02** | [[sources/audio/2026/rec-0041]] — Offers to supply the flour.
- **2026-10-02** | sources/audio/2026/rec-0041 — A bare source.
- **2026-10-01** | manual — Met at the market.

## Takes
- **2026-01-01** | [[sources/x]] — Not a moment.
`;
const page = (slug: string, front: string, body = "") => brainPage(slug, `---\n${front}\n---\n\n${body}`);

describe("a page of GBrain", () => {
  it("its title, its summary, its moments from the oldest, with their quote, who says it and what changes", () => {
    const r = brainPage("people/nadia-ferrand", NADIA) as any;
    expect(r.page).toEqual({
      id: "people/nadia-ferrand", kind: "person", title: "Nadia Ferrand: baker's friend", about: "An architect.", today: "Runs the night oven with the owner.", evolution: "From supplier to partner.", written: "2026-12-26", names: ["Nad"], facts: [{ said: "Likes rye", by: "brain" }],
      path: [
        { date: "2026-10-01", source: "people/nadia-ferrand#manual", said: "Met at the market." },
        { date: "2026-10-02", source: "sources/audio/2026/rec-0041", said: "A bare source." },
        { date: "2026-11-02", source: "sources/audio/2026/rec-0041", said: "Offers to supply the flour." },
        { date: "2026-12-21", source: "sources/audio/2026/rec-0042", said: "Talks of flour | [[no/link]].", quote: "Demain" },
        { date: "2026-12-21", source: "sources/audio/2026/rec-0042", said: "Becomes a partner — at last.", quote: "On y va ensemble", who: "owner", change: "partner of the shop." },
      ],
    });
    expect(r.loose).toEqual([{ id: "people/nadia-ferrand#manual", kind: "brain", title: "GBrain" }]);
    expect(r.names).toContain("projects/night-oven");
  });
  it("its kind: ours, else the one GBrain's type tells; anything else is no page of the memory", () => {
    const kind = (front: string) => { const r = page("a/b", front) as any; return r?.page?.kind ?? (r?.source ? "source" : undefined); };
    expect(["type: note\nalta_kind: experience", "type: concept", "type: media\nsubtype: book", "type: media", "type: company", "type: person\nalta_kind: place", "type: source"].map(kind)).toEqual(["experience", "idea", "book", undefined, undefined, undefined, "source"]);
    expect(brainPage("a/b", "No frontmatter.")).toBeUndefined();
  });
  it("its other names, as GBrain writes a list, and the facts GBrain keeps of it: the owner's words first, what was replaced left out", () => {
    const body = ["## Facts", "", "<!--- gbrain:facts:begin -->", "",
      "| # | claim | kind | confidence | visibility | notability | valid_from | valid_until | source | context |",
      "|---|-------|------|------------|------------|------------|------------|-------------|--------|---------|",
      "| 1 | Nadia draws the plans \\| of the house | fact | 0.6 | world | medium | 2026-11-08 |  | sources/audio/2026/rec-0040 |  |",
      "| 2 | Nadia Ferrand is the owner's sister | fact | 1.0 | world | medium |  |  | user_said |  |",
      "| 3 | Nadia works in a firm | fact | 1.0 | world | medium |  | 2023-03-14 | user_said |  |",
      "| 4 | ~~(removed)~~ | fact | 0.0 | world | low |  |  |  |  |",
      "<!--- gbrain:facts:end -->", "", "<!-- timeline -->", "", "## Timeline", ""].join("\n");
    const block = (brainPage("people/nadia-ferrand", `---\ntype: person\ntitle: Nadia Ferrand\naliases:\n  - nad\n  - 'Nadia F.'\n  - nadia ferrand\nalta_kind: person\n---\n\n${body}`) as any).page;
    expect(block.names).toEqual(["nad", "Nadia F."]);
    expect(block.facts).toEqual([{ said: "Nadia Ferrand is the owner's sister", by: "owner", row: 2 }, { said: "Nadia draws the plans | of the house", by: "brain", since: "2026-11-08" }]);
    expect((page("people/ada", 'type: person\ntitle: Ada\naliases: ["Countess", "ada"]') as any).page).toMatchObject({ names: ["Countess"] });
    const bare = (page("people/ada", "type: person\ntitle: Ada") as any).page;
    expect("names" in bare || "facts" in bare).toBe(false);
  });
  it("where a fact comes from says who stands behind it: read as said, understood, contested, or another agent's; only a fact read in a source has its line", () => {
    const body = ["## Facts", "", "<!--- gbrain:facts:begin -->", "",
      "| # | claim | kind | confidence | visibility | notability | valid_from | valid_until | source | context |",
      "|---|-------|------|------------|------------|------------|------------|-------------|--------|---------|",
      "| 1 | Understood by an AI from a source, said by no one: Nadia may move to the lake | belief | 1.0 | world | medium | 2026-11-08 |  | sources/audio/2026/rec-0040 · none · understood |  |",
      "| 2 | ~~Nadia Ferrand said: she draws houses~~ | fact | 1.0 | world | medium | 2026-11-08 |  | sources/audio/2026/rec-0040 · people/nadia-ferrand · said; superseded by #5 |  |",
      "| 3 | Nadia Ferrand said: she opened her own practice | event | 1.0 | world | medium | 2023-03-14 |  | sources/note/2023/note-0007 · people/nadia-ferrand · said |  |",
      "| 4 | Contested: Nadia sells the house | belief | 1.0 | world | medium |  |  | sources/audio/2026/rec-0040 · owner · contested |  |",
      "| 5 | The owner confirmed: Nadia draws the plans of the house | fact | 1.0 | world | medium | 2026-12-26 |  | user_said |  |",
      "| 6 | Nadia likes rye | fact | 1.0 | world | medium |  |  | a session of another agent |  |",
      "| 7 | Not a line of ours | fact | 1.0 | world | medium |  |  | sources/x · someone · said |  |",
      "| 8 | The owner said this is false: Nadia sells her practice | fact | 1.0 | world | medium |  |  | user_said · false |  |",
      "| 9 | No longer current since 2026-12-01, ended by: Nadia moved to Nantes. Before: Nadia Ferrand said: she lives in Saint-Malo | fact | 1.0 | world | medium | 2024-05-02 |  | sources/note/2024/note-0002 · people/nadia-ferrand · ended |  |",
      "| 10 | No longer current since 2026-12-01, ended by: Nadia moved to Nantes. Before: The owner confirmed: Nadia works in Saint-Malo | fact | 1.0 | world | medium |  |  | user_said · ended |  |",
      "<!--- gbrain:facts:end -->", "", "<!-- timeline -->", "", "## Timeline", ""].join("\n");
    expect((page("people/nadia-ferrand", "type: person\ntitle: Nadia Ferrand\nalta_kind: person", body) as any).page.facts).toEqual([
      { said: "The owner confirmed: Nadia draws the plans of the house", by: "owner", since: "2026-12-26", row: 5 },
      { said: "The owner said this is false: Nadia sells her practice", by: "owner", row: 8, denied: true },
      { said: "Nadia Ferrand said: she opened her own practice", by: "sources", since: "2023-03-14", row: 3 },
      { said: "Understood by an AI from a source, said by no one: Nadia may move to the lake", by: "brain", since: "2026-11-08", row: 1, open: true },
      { said: "Contested: Nadia sells the house", by: "brain", row: 4, open: true, contested: true },
      { said: "Nadia likes rye", by: "brain" },
      { said: "Not a line of ours", by: "brain" },
      { said: "No longer current since 2026-12-01, ended by: Nadia moved to Nantes. Before: The owner confirmed: Nadia works in Saint-Malo", by: "owner", row: 10, ended: true },
      { said: "No longer current since 2026-12-01, ended by: Nadia moved to Nantes. Before: Nadia Ferrand said: she lives in Saint-Malo", by: "sources", since: "2024-05-02", row: 9, ended: true },
    ]);
  });
  it("whose it is, and whether that is sure", () => {
    const whose = (front: string) => (page("projects/x", `alta_kind: project\n${front}`) as any).page.whose;
    expect(whose("whose: person\nwhose_person: Ada\nwhose_by: reading")).toEqual({ is: "person", person: "Ada", sure: false });
    expect(whose("whose: owner\nwhose_by: words")).toEqual({ is: "owner", sure: true });
    expect(whose("whose: me")).toBeUndefined();
  });
  it("a long title GBrain folds on several lines is one line, and a page of someone else says what it is by its first paragraph", () => {
    expect(frontmatter("---\ntitle: >-\n  A long title: that\n  goes on\ntags:\n  - a\nmeta:\n  title: no\n---\nx").fields).toEqual({ title: "A long title: that goes on" });
    expect((page("ideas/rye", "type: concept\ntitle: Rye", "# Rye\n\nA grain for [[people/ada|Ada]].\n") as any).page).toMatchObject({ about: "A grain for Ada.", path: [] });
  });
  it("put together: the weight of a link is the sources two pages share, and one more when one names the other", () => {
    const line = (d: string, s: string) => `- **${d}** | [[${s}]] — Said.`;
    const m = brainMemory([
      page("sources/s1", "alta_kind: source\nkind: audio\ntitle: A walk"),
      page("ideas/a", "alta_kind: idea\ntitle: A", `See [[ideas/b]] and [[ideas/gone]].\n\n## Timeline\n${line("2024-01-01", "sources/s1")}\n${line("2024-01-02", "sources/s2")}`),
      page("ideas/b", "alta_kind: idea\ntitle: B", `## Timeline\n${line("2024-01-01", "sources/s1")}\n${line("2024-01-02", "sources/s2")}`),
      page("ideas/c", "alta_kind: idea\ntitle: C", `## Timeline\n${line("2024-01-01", "sources/s1")}`), undefined,
    ]);
    expect(m.links).toEqual([["ideas/a", "ideas/b", 3], ["ideas/a", "ideas/c", 1], ["ideas/b", "ideas/c", 1]]);
    expect(m.sources).toEqual([{ id: "sources/s1", kind: "audio", title: "A walk", text: true }, { id: "sources/s2", kind: "note", title: "s2" }]);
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
    const alone = memoryIndex(doc({ links: [], pages: [{ id: "a", kind: "idea", title: "A", path: [], written: "2025-02-03" }] }));
    expect(alone.pages).toEqual([{ id: "a", kind: "idea", title: "A", first: "2025-02-03", last: "2025-02-03", moments: 0, months: [] }]);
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
  const root = mkdtempSync(join(tmpdir(), "alta-memory-view-")), at = join(root, "keeper/memory"), brain = join(root, "brain");
  const put = (x: unknown) => { mkdirSync(at, { recursive: true }); writeFileSync(join(at, "new"), typeof x === "string" ? x : JSON.stringify(x)); renameSync(join(at, "new"), join(at, "state.json")); };
  const write = (slug: string, text: string) => { mkdirSync(dirname(join(brain, slug)), { recursive: true }); writeFileSync(join(brain, `${slug}.md`), text); };
  let store: any, folderIn: any, now = 0, asked = 0, charts: object[] = [{ chart: "keeper", title: "Keeper", memory: { import: "read" } }];
  let folder = async () => { asked++; return brain; };
  beforeAll(async () => {
    // @ts-expect-error a module of the server, plain JavaScript
    const m = await import("../server/memory/store.mjs");
    folderIn = m.folderIn;
    store = m.createMemory({ chartsOf: () => charts, offersOf: () => [{ chart: "keeper", title: "Keeper" }], instanceOf: (_: string, c: string) => join(root, c), folderOf: () => folder(), now: () => now });
  });
  afterAll(() => rmSync(root, { recursive: true, force: true }));
  it("empty before a page, then its index, and a page written, changed or gone is seen at the next look", async () => {
    expect(await store.index("default")).toEqual({ state: "empty", chart: "keeper", title: "Keeper", flows: { import: "read" } });
    put(state({ source: undefined }));
    expect(await store.index("default")).toMatchObject({ state: "empty", counts: { sources: 3, read: 2 } });
    expect(asked).toBe(0);
    put(state());
    write("people/nadia-ferrand", NADIA);
    write("ideas/rye", "---\ntype: concept\ntitle: Rye\n---\n\nA grain.\n");
    write(".trash/old", "---\ntype: concept\ntitle: Old\n---\n");
    expect(await store.index("default")).toMatchObject({ state: "ready", pages: [{ id: "people/nadia-ferrand", moments: 5 }, { id: "ideas/rye", about: "A grain." }] });
    expect((await store.page("default", "people/nadia-ferrand")).path).toHaveLength(5);
    expect(await store.page("default", "gone")).toBeNull();
    expect(await store.moments("default", "2026-12", "2026-12")).toHaveLength(2);
    // A source is read whole, without the table GBrain keeps under it; one that has no page, a page, and a path are refused.
    write("sources/audio/2026/rec-0042", "---\nalta_kind: source\nkind: audio\ntitle: A walk\n---\n\n[00:00] Speaker 1: On y va ensemble.\n\n## Facts\n\n<!--- gbrain:facts:begin -->\n| # | claim |\n|---|---|\n| 1 | x |\n<!--- gbrain:facts:end -->\n");
    await store.index("default");
    expect(await store.source("default", "sources/audio/2026/rec-0042")).toEqual({ id: "sources/audio/2026/rec-0042", kind: "audio", title: "A walk", says: "[00:00] Speaker 1: On y va ensemble." });
    for (const id of ["sources/audio/2026/rec-0041", "people/nadia-ferrand", "../state", ""]) expect(await store.source("default", id), id).toBeNull();
    write("ideas/rye", "---\ntype: concept\ntitle: Rye bread\n---\n\nA grain.\n");
    expect((await store.index("default")).pages[1].title).toBe("Rye bread");
    rmSync(join(brain, "ideas/rye.md"));
    expect((await store.index("default")).pages).toHaveLength(1);
    expect(asked).toBe(1);
  });
  it("a state that does not pass is said, and nothing is given", async () => {
    put({ ...state(), pages: [] });
    expect(await store.index("default")).toMatchObject({ state: "broken", problems: [expect.stringContaining("memory.field")] });
    expect(await store.page("default", "people/nadia-ferrand")).toBeNull();
    put("{");
    expect((await store.index("default")).state).toBe("broken");
  });
  it("a brain that does not answer is said, then asked again", async () => {
    put(state());
    now += 60 * 60_000;
    const was = folder;
    folder = async () => { throw new Error("does not answer"); };
    expect(await store.index("default")).toMatchObject({ state: "broken", problems: ["gbrain: does not answer"] });
    folder = was;
    expect((await store.index("default")).state).toBe("ready");
  });
  it("the folder is the one GBrain names for the source", () => {
    const out = (x: object) => JSON.stringify({ sources: [{ id: "default", local_path: "/x" }, { id: "alta-memory", local_path: "/m/brain", ...x }] });
    expect(folderIn(out({}), "alta-memory")).toBe("/m/brain");
    expect(() => folderIn(out({}), "other")).toThrow("has no source other");
    expect(() => folderIn(out({ archived: true }), "alta-memory")).toThrow("archived");
    expect(() => folderIn(out({ local_path: null }), "alta-memory")).toThrow("no folder");
    expect(() => folderIn("no", "alta-memory")).toThrow("did not list");
  });
  it("a link is not followed, and a space without such a chart has the charts that would keep one", async () => {
    writeFileSync(join(root, "elsewhere.md"), "---\ntype: concept\ntitle: Elsewhere\n---\n");
    symlinkSync(join(root, "elsewhere.md"), join(brain, "linked.md"));
    expect((await store.index("default")).pages).toHaveLength(1);
    writeFileSync(join(root, "elsewhere.json"), JSON.stringify(state()));
    renameSync(join(at, "state.json"), join(at, "old.json"));
    symlinkSync(join(root, "elsewhere.json"), join(at, "state.json"));
    expect((await store.index("default")).state).toBe("empty");
    charts = [];
    expect(await store.index("default")).toEqual({ state: "none", offers: [{ chart: "keeper", title: "Keeper" }] });
  });
});

describe("the servers", () => {
  let demo: Running, blank: Running;
  const get = async (s: Running, path: string, token = "test-token") => { const r = await fetch(`${s.base}${path}`, { headers: { "X-Alta-Token": token } }); return { status: r.status, body: await r.json() as any }; };
  beforeAll(async () => { [demo, blank] = await Promise.all([startServer(["--demo"]), startServer([])]); });
  afterAll(() => { demo?.stop(); blank?.stop(); });
  it("the demo's files hold together, in both languages with the same pages", () => {
    const [en, fr] = ["memory.demo.json", "memory.fr.demo.json"].map(f => JSON.parse(readFileSync(join(import.meta.dirname, "../content/demo", f), "utf8")).memory as Memory);
    for (const m of [en, fr]) {
      expect(checkMemory({ schema: "alta.memory/0.2", at: m.at, counts: m.counts, followed: m.followed, questions: m.questions })).toEqual([]);
      const sources = new Set(m.sources.map(x => x.id)), pages = new Set(m.pages.map(x => x.id));
      expect(m.pages.flatMap(p => p.path).filter(x => !sources.has(x.source))).toEqual([]);
      expect(m.links.filter(l => !pages.has(l[0]) || !pages.has(l[1]))).toEqual([]);
    }
    const said = ["memory.demo.json", "memory.fr.demo.json"].map(f => Object.keys(JSON.parse(readFileSync(join(import.meta.dirname, "../content/demo", f), "utf8")).says));
    [en, fr].forEach((m, i) => expect(m.sources.filter(s => s.text).map(s => s.id)).toEqual(said[i]));
    expect(fr.pages.map(p => p.id)).toEqual(en.pages.map(p => p.id));
  });
  it("answers the example space's memory, behind the token", async () => {
    expect((await get(demo, "/api/memory?space=bakery", "no")).status).toBeGreaterThanOrEqual(401);
    const { body } = await get(demo, "/api/memory?space=bakery");
    expect(body).toMatchObject({ state: "ready", chart: "memory-wiki", flows: { import: "import-sources" } });
    expect((await get(demo, `/api/memory/page?space=bakery&id=${body.pages[0].id}`)).body.page.path[0].source.title).toBeTruthy();
    expect((await get(demo, "/api/memory/page?space=bakery&id=gone")).status).toBe(404);
    expect((await get(demo, "/api/memory/source?space=bakery&id=claude-2019-03-01-0")).body.source.says).toContain("I want a bread that keeps five days.");
    expect((await get(demo, "/api/memory/source?space=bakery&id=constructor")).status).toBe(404);
    expect((await get(demo, "/api/memory/moments?space=bakery&from=2024-01&to=2024-03")).body.moments.length).toBeGreaterThan(0);
    expect((await get(demo, "/api/memory/moments?space=bakery&from=x&to=2024-03")).status).toBe(400);
    expect((await get(demo, "/api/memory?space=../x")).status).toBe(400);
  });
  it("a machine without the chart is offered memory-wiki", async () => {
    expect((await get(blank, "/api/memory?space=default")).body).toEqual({ state: "none", offers: [{ chart: "memory-wiki", title: { en: "Memory wiki", fr: "Wiki de la mémoire" } }] });
  });
});
