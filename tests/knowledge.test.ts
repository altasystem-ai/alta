// RFC 0021, the knowledge of a space (docs/standards/alta-knowledge-0.1.md): the profile and its blocks (states, seal,
// gestures, a requirement), a document's header and status, the index and the word search, the chart's `knowledge`
// and its rules, a flow's `requires`, the four tools and the six events. Pure functions, and `alta lint` on the
// example of examples/space/ and on refused files. Nothing here touches a real home.
import { createHash, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { applyGesture, blockState, blocksHold, checkProfile, proposalAllowed, textProblem, waitLine, type Block, type Profile } from "../core/knowledge/profile";
import { bodyProblems, checkDocument, checkDocumentHeader, documentStatus, parseDocument, writeDocument, type DocumentHeader } from "../core/knowledge/document";
import { documentCounts, documentPath, indexRow, indexRows, linkProblems } from "../core/knowledge/index";
import { pageOf, queryProblem, searchAll, searchRows, wordIndex, words } from "../core/knowledge/search";
import { hmacSha256, sealHolds, sealOf } from "../core/knowledge/seal";
import { sha256 } from "../core/platform/sha256";
import { blockConflict, knowledgeLines, knowledgeWidenings, profileKey, readableBlocks, requirableBlocks } from "../core/charts/knowledge";
import { chartScope } from "../core/spaces/spaces";
import { chartProblems, widenings, type Chart } from "../core/charts/chart";
import { checkFlow } from "../core/flows/flow";
import { checkEventData, EVENTS, saidByEngine } from "../core/events/events";
import { isAltaTool, multiTools, netTools, TOOLS, toolsFloor } from "../core/runtimes/tools";
import { isSpaceId } from "../core/spaces/space-id";
import { validate } from "../packages/sdk/src/index";
import { ruleInfo } from "../packages/sdk/src/rules";
import { check } from "../tools/cli/src/check";
import { readJson } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const EX = join(ROOT, "examples/space");
const json = (p: string) => readJson(join(EX, p));
const director = (): Chart => json("director/chart.json");
const marketing = (): Chart => json("marketing/chart.json");
const profile = (): Profile => json("knowledge/profile.json");
/** The key the example's seals are made with (never a real one). */
const KEY = "the key of the examples, never a real one";
const SEAL = { space: "bakery", secret: KEY };
const errors = (c: unknown) => [...new Set(chartProblems(c).filter(p => p.level !== "warning").map(p => p.rule))];
const warnings = (c: unknown) => chartProblems(c).filter(p => p.level === "warning").map(p => p.rule);
const T = (en: string, fr: string) => ({ en, fr });

describe("the space id (RFC 0020 §1)", () => {
  it("a word of 2 to 32 characters, no double or trailing dash, never a reserved word", () => {
    for (const ok of ["default", "bakery", "atelier-nord"]) expect(isSpaceId(ok), ok).toBe(true);
    for (const no of ["machine", "all", "a", "a--b", "b-", "Bakery", 3]) expect(isSpaceId(no), String(no)).toBe(false);
  });
});

describe("the seal (§6)", () => {
  it("SHA-256 and HMAC-SHA256 agree with node:crypto, on short and long inputs and keys", () => {
    for (const m of ["", "abc", "x".repeat(55), "x".repeat(56), "x".repeat(64), "é".repeat(200)]) {
      expect(sha256(new TextEncoder().encode(m)), m.slice(0, 8)).toBe(createHash("sha256").update(m).digest("hex"));
      for (const k of ["k", "y".repeat(64), "z".repeat(100)]) expect(hmacSha256(k, m)).toBe(createHmac("sha256", k).update(m).digest("hex"));
    }
  });
  it("a seal holds for exactly what was confirmed, with the same key, in the same space", () => {
    const s = { space: "bakery", key: "offer", rev: 3, text: "Bread.", at: "2026-12-10T08:02:11Z" };
    const seal = sealOf(KEY, s);
    expect(seal).toMatch(/^hs256:[0-9a-f]{64}$/);
    expect(sealHolds(KEY, s, seal)).toBe(true);
    for (const other of [{ ...s, text: "Bread!" }, { ...s, rev: 4 }, { ...s, space: "atelier-nord" }, { ...s, key: "voice" }, { ...s, at: "2026-12-10T08:02:12Z" }]) expect(sealHolds(KEY, other, seal)).toBe(false);
    expect(sealHolds("another key", s, seal)).toBe(false);
    expect(sealHolds(KEY, s, "hs256:nope")).toBe(false);
  });
});

describe("the profile (§1)", () => {
  it("the example passes, and its confirmed block's seal holds with the example key", () => {
    expect(checkProfile(profile())).toEqual([]);
    expect(validate(profile()).problems).toEqual([]);
    expect(blockState(profile().blocks.offer, "offer", { seal: SEAL })).toEqual({ state: "confirmed", change: true });
  });
  it("refuses a malformed file: shape, keys, a confirmed text without seal, a text over its max, a secret", () => {
    const p = profile();
    const rules = (doc: unknown, max?: Record<string, number>) => checkProfile(doc, { max });
    expect(rules({ ...p, schema: "alta.profile/0.2" }).join()).toMatch(/schema/);
    expect(rules({ ...p, space: "machine" }).join()).toMatch(/space/);
    expect(rules({ ...p, extra: 1 }).join()).toMatch(/extra: unknown key/);
    const noSeal = structuredClone(p); delete (noSeal.blocks.offer.confirmed as Partial<Block["confirmed"]>)!.seal;
    expect(rules(noSeal).join()).toMatch(/blocks\.offer\.confirmed\.seal/);
    expect(rules(p, { offer: 100 })).toEqual([]);
    const long = structuredClone(p); long.blocks.offer.proposed!.text = "x".repeat(101);
    expect(rules(long, { offer: 100 }).join()).toMatch(/more than the block's max 100/);
    expect(rules(long)).toEqual([]);
    const other = structuredClone(p); other.blocks["marketing/channels"] = { rev: 1, proposed: { text: "Posts.", by: "director", at: "2026-12-13T17:40:00Z" } };
    expect(rules(other).join()).toMatch(/proposed by that chart only/);
    expect(textProblem("my api_key is here")).toMatch(/key or a token/);
    for (const m of checkProfile(noSeal)) expect(m).toMatch(/\(profile\.format\)$/);
  });
  it("blockState: empty, proposed, confirmed with a change; a forged or edited text reads as proposed (SealInvalid)", () => {
    expect(blockState(undefined, "x")).toEqual({ state: "empty" });
    expect(blockState({ rev: 0 }, "x")).toEqual({ state: "empty" });
    expect(blockState(profile().blocks.voice, "voice")).toEqual({ state: "empty" });
    expect(blockState({ rev: 1, proposed: { text: "t", by: "director", at: "2026-12-13T17:40:00Z" } }, "x")).toEqual({ state: "proposed" });
    const edited = structuredClone(profile().blocks.offer); edited.confirmed!.text = "Pizza.";
    expect(blockState(edited, "offer", { seal: SEAL })).toEqual({ state: "proposed", reason: "SealInvalid" });
    // Another space's server cannot read this space's confirmed text as confirmed.
    expect(blockState(profile().blocks.offer, "offer", { seal: { space: "atelier-nord", secret: KEY } }).reason).toBe("SealInvalid");
    expect(blockState(profile().blocks.offer, "offer", { seal: SEAL, declared: false }).reason).toBe("NoDeclarer");
  });
  it("applyGesture: propose, confirm (sealed), a stale rev refused, write, decline, clear; each says a valid event", () => {
    const ctx = { at: "2026-12-14T10:00:00Z", seal: SEAL };
    const ok = (r: ReturnType<typeof applyGesture>) => { if (!r.ok) throw new Error(r.reason); expect(checkEventData(r.event.name, r.event.data)).toEqual([]); return r; };
    const p1 = ok(applyGesture(undefined, "voice", { do: "propose", text: "Warm and short.", by: "director", agent: "director", why: "From the interview." }, ctx));
    expect(p1.block.rev).toBe(1);
    expect(blockState(p1.block, "voice")).toEqual({ state: "proposed" });
    expect(applyGesture(p1.block, "voice", { do: "confirm", rev: 0 }, ctx)).toEqual({ ok: false, reason: "StaleRev", detail: "the block is at rev 1" });
    const c1 = ok(applyGesture(p1.block, "voice", { do: "confirm", rev: 1 }, ctx));
    expect(blockState(c1.block, "voice", { seal: SEAL })).toEqual({ state: "confirmed" });
    expect(checkProfile({ schema: "alta.profile/0.1", space: "bakery", blocks: { voice: c1.block } })).toEqual([]);
    // A later proposal raises the block's rev and keeps the confirmed text and its seal.
    const p2 = ok(applyGesture(c1.block, "voice", { do: "propose", text: "Warm, short, no emoji.", by: "director" }, ctx));
    expect(p2.event.data).toMatchObject({ change: true, rev: 3 });
    expect(blockState(p2.block, "voice", { seal: SEAL })).toEqual({ state: "confirmed", change: true });
    const d = ok(applyGesture(p2.block, "voice", { do: "decline", rev: 3 }, ctx));
    expect(d.block.declined).toEqual({ at: ctx.at, by: "director" });
    expect(blockState(d.block, "voice", { seal: SEAL })).toEqual({ state: "confirmed" });
    expect(applyGesture(d.block, "voice", { do: "decline", rev: 4 }, ctx)).toMatchObject({ ok: false, reason: "NothingProposed" });
    expect(ok(applyGesture(d.block, "voice", { do: "decline", rev: 4, disputedBy: "marketing" }, ctx)).event.data.chart).toBe("marketing");
    const w = ok(applyGesture(d.block, "voice", { do: "write", rev: 4, text: "Plain words." }, ctx));
    expect(w.event.data.written).toBe(true);
    expect(blockState(w.block, "voice", { seal: SEAL }).state).toBe("confirmed");
    expect(applyGesture(w.block, "voice", { do: "write", rev: 5, text: "x".repeat(801) }, { ...ctx, max: 800 })).toMatchObject({ ok: false, reason: "BadText" });
    expect(ok(applyGesture(w.block, "voice", { do: "clear", rev: 5 }, ctx)).block).toEqual({ rev: 6 });
  });
  it("a chart proposes one block 3 times in 7 days at most", () => {
    const now = "2026-12-14T10:00:00Z";
    expect(proposalAllowed(["2026-12-13T10:00:00Z", "2026-12-12T10:00:00Z"], now)).toBe(true);
    expect(proposalAllowed(["2026-12-13T10:00:00Z", "2026-12-12T10:00:00Z", "2026-12-08T11:00:00Z"], now)).toBe(false);
    expect(proposalAllowed(["2026-12-13T10:00:00Z", "2026-12-12T10:00:00Z", "2026-12-07T09:00:00Z"], now)).toBe(true);
  });
  it("blocksHold: proposed means at least proposed; a chart block named by its id; the lines of a refused start", () => {
    const m = marketing();
    const keyOf = (k: string) => profileKey(m, k);
    expect(blocksHold({ offer: "confirmed" }, profile(), { seal: SEAL, keyOf })).toEqual([]);
    expect(blocksHold({ offer: "proposed" }, profile(), { keyOf })).toEqual([]);
    expect(blocksHold({ voice: "proposed", channels: "proposed", offer: "confirmed" }, profile(), { keyOf })).toEqual(["voice", "channels"]);
    expect(keyOf("channels")).toBe("marketing/channels");
    expect(blocksHold(undefined, profile())).toEqual([]);
    expect(waitLine("offer", "confirmed")).toEqual({ en: "Waits for the block offer to be confirmed.", fr: "Attend que le bloc offer soit confirmé." });
  });
});

describe("a document (§2)", () => {
  const text = readFileSync(join(EX, "knowledge/documents/2026/d-20261214-k3p9qa.md"), "utf8");
  const header = (): DocumentHeader => parseDocument(text).header as unknown as DocumentHeader;
  it("reads and writes a header: one JSON value per line, the same file back", () => {
    const d = parseDocument(text);
    expect(d.problems).toEqual([]);
    expect(d.header).toMatchObject({ id: "d-20261214-k3p9qa", kind: "marketing.campaign-plan", about: ["offer", "marketing/channels"], confirmed: false });
    expect(writeDocument(header(), d.body)).toBe(text);
    expect(checkDocument(text)).toEqual([]);
  });
  it("cannot read a file without its two --- lines, a line that is not key: value, a value that is not JSON, a key twice", () => {
    expect(parseDocument("hello").problems.join()).toMatch(/starts with a line ---/);
    expect(parseDocument("---\nschema: \"x\"\nbody").problems.join()).toMatch(/no closing line/);
    expect(parseDocument("---\nnot a pair\n---\n").problems.join()).toMatch(/line 2 is not key: value/);
    expect(parseDocument("---\ntitle: plain words\n---\n").problems.join()).toMatch(/title: the value is not one JSON value/);
    expect(parseDocument("---\nid: \"a\"\nid: \"b\"\n---\n").problems.join()).toMatch(/id: written twice/);
  });
  it("who writes what: an agent never writes an engine kind, another chart's kind, a confirmed or sealed document", () => {
    const h = header();
    const msgs = (x: unknown) => checkDocumentHeader(x).join("\n");
    expect(checkDocumentHeader(h)).toEqual([]);
    expect(msgs({ ...h, kind: "owner.note" })).toMatch(/kind: owner\.note is the engine's/);
    expect(msgs({ ...h, kind: "director.weekly-report" })).toMatch(/a chart writes its own kinds only/);
    expect(msgs({ ...h, confirmed: true })).toMatch(/seal: a confirmed document is sealed/);
    expect(msgs({ ...h, seal: `hs256:${"0".repeat(64)}` })).toMatch(/only a confirmed document has a seal/);
    expect(msgs({ ...h, kind: "owner.said", confirmed: true, seal: `hs256:${"0".repeat(64)}` })).toMatch(/owner\.said is never confirmed/);
    expect(msgs({ ...h, source: "owner" })).toMatch(/by: owner, for a document the owner added/);
    expect(msgs({ ...h, source: "thread", by: "engine", kind: "thread.result" })).toMatch(/thread: the result of a thread names it/);
    expect(checkDocumentHeader({ ...h, source: "thread", by: "engine", kind: "thread.result", agent: undefined, thread: "th-0123456789ab" })).toEqual([]);
    expect(checkDocumentHeader({ ...h, source: "owner", by: "owner", kind: "owner.file", agent: undefined, about: undefined, file: "files/d-20261214-k3p9qa.pdf" })).toEqual([]);
    expect(msgs({ ...h, source: "owner", by: "owner", kind: "owner.file", agent: undefined, file: "files/other.pdf" })).toMatch(/file: files\/<the document's id>/);
    expect(msgs({ ...h, title: "two\nlines" })).toMatch(/title/);
    expect(msgs({ ...h, id: "doc-1" })).toMatch(/^id:/m);
    expect(msgs({ ...h, about: ["offer", "offer"] })).toMatch(/about/);
    expect(msgs({ ...h, supersedes: h.id })).toMatch(/supersedes/);
    expect(msgs({ ...h, disputes: "offer" })).toBe("");
    expect(msgs({ ...h, color: "red" })).toMatch(/color: unknown key/);
    for (const m of checkDocumentHeader({ ...h, color: "red" })) expect(m).toMatch(/\(document\.header\)$/);
  });
  it("a text is at most its kind's max, and never holds a secret", () => {
    expect(bodyProblems("x".repeat(2048), 1024).join()).toMatch(/2048 bytes, more than its kind's max 1024/);
    expect(bodyProblems("password=hunter2").join()).toMatch(/key or a token/);
    expect(bodyProblems("Three posts a week.")).toEqual([]);
  });
  it("its status: replaced, then disputed, then stale, else current", () => {
    const base = { now: "2026-12-14T12:00:00Z", superseded: new Set<string>(), confirmed: new Set(["offer"]) };
    const h = { id: "d-20261201-a7c2pd", at: "2026-12-01T09:00:00Z" };
    expect(documentStatus(h, base)).toBe("current");
    expect(documentStatus(h, { ...base, superseded: new Set([h.id]) })).toBe("replaced");
    expect(documentStatus(h, { ...base, freshMs: 8 * 86_400_000 })).toBe("stale");
    expect(documentStatus(h, { ...base, markedStale: new Set([h.id]) })).toBe("stale");
    const d = { ...h, disputes: "offer" };
    expect(documentStatus(d, { ...base, freshMs: 86_400_000 })).toBe("disputed");
    expect(documentStatus(d, { ...base, gestures: { offer: "2026-12-02T09:00:00Z" } })).toBe("current");
    expect(documentStatus(d, { ...base, gestures: { offer: "2026-11-30T09:00:00Z" } })).toBe("disputed");
    expect(documentStatus(d, { ...base, confirmed: new Set() })).toBe("current");
  });
});

describe("the index and the word search (§4, §5)", () => {
  const docs = [
    { h: parseDocument(readFileSync(join(EX, "knowledge/documents/2026/d-20261207-w1r8ka.md"), "utf8")), confirmed: false },
    { h: parseDocument(readFileSync(join(EX, "knowledge/documents/2026/d-20261213-q8m2rt.md"), "utf8")), confirmed: false },
    { h: parseDocument(readFileSync(join(EX, "knowledge/documents/2026/d-20261214-k3p9qa.md"), "utf8")), confirmed: false },
  ];
  const rows = docs.map(d => indexRow(d.h.header as unknown as DocumentHeader, d.h.body));
  const index = wordIndex(docs.map(d => ({ id: String(d.h.header!.id), title: String(d.h.header!.title), body: d.h.body })));
  const ctx = { now: "2026-12-20T12:00:00Z", confirmed: new Set<string>(), freshMs: { "director.weekly-report": 8 * 86_400_000 } };
  it("a row per document: where it is kept, its size, an excerpt", () => {
    expect(documentPath("d-20261214-k3p9qa")).toBe("documents/2026/d-20261214-k3p9qa.md");
    expect(rows[2]).toMatchObject({ id: "d-20261214-k3p9qa", path: "documents/2026/d-20261214-k3p9qa.md", confirmed: false, by: "marketing", agent: "marketer" });
    expect(rows[2].excerpt.length).toBeLessThanOrEqual(300);
    expect(indexRow(docs[0].h.header as unknown as DocumentHeader, "x".repeat(400)).excerpt).toHaveLength(300);
    // Its headings are words, without their marks.
    expect(indexRow(docs[0].h.header as unknown as DocumentHeader, "# Week 50\n\nThe #1 bread.").excerpt).toBe("Week 50 The #1 bread.");
  });
  it("statuses and counts, newest first", () => {
    const all = indexRows(rows, ctx);
    expect(all.map(r => r.id)).toEqual(["d-20261214-k3p9qa", "d-20261213-q8m2rt", "d-20261207-w1r8ka"]);
    expect(all.find(r => r.id === "d-20261207-w1r8ka")!.status).toBe("stale");
    expect(documentCounts(all)).toMatchObject({ total: 3, stale: 1, disputed: 0 });
  });
  it("what a new document says of the others: a new version of the same kind by the same chart, once; a dispute of something there", () => {
    const h = { id: "d-20261220-n3w1ab", kind: "marketing.campaign-plan", by: "marketing" };
    expect(linkProblems({ ...h, supersedes: "d-20261214-k3p9qa" }, rows)).toEqual([]);
    expect(linkProblems({ ...h, by: "director", kind: "director.weekly-report", supersedes: "d-20261214-k3p9qa" }, rows).join()).toMatch(/same kind, by the same chart/);
    expect(linkProblems({ ...h, supersedes: "d-20261101-gone00" }, rows).join()).toMatch(/not a document of this space/);
    const replaced = [...rows, { ...rows[2], id: "d-20261215-v2v2v2", supersedes: "d-20261214-k3p9qa" }];
    expect(linkProblems({ ...h, supersedes: "d-20261214-k3p9qa" }, replaced).join()).toMatch(/already replaced/);
    expect(linkProblems({ ...h, disputes: "offer" }, rows, ["offer"])).toEqual([]);
    expect(linkProblems({ ...h, disputes: "price" }, rows, ["offer"]).join()).toMatch(/neither a document nor a block/);
  });
  it("words are folded: case, accents, punctuation", () => {
    expect(words("Pâtisserie, BRUNCH-box! a")).toEqual(["patisserie", "brunch", "box"]);
  });
  it("search: confirmed first, then the words matched, then newest; replaced left out; filters", () => {
    const all = indexRows(rows, ctx);
    expect(searchAll(index, all, { q: "brunch box" }).map(r => r.id)).toEqual(["d-20261214-k3p9qa", "d-20261213-q8m2rt", "d-20261207-w1r8ka"]);
    const confirmed = all.map(r => (r.id === "d-20261207-w1r8ka" ? { ...r, confirmed: true } : r));
    expect(searchAll(index, confirmed, { q: "brunch box" })[0].id).toBe("d-20261207-w1r8ka");
    expect(searchAll(index, all, { q: "Monday" }).map(r => r.id)).toEqual(["d-20261214-k3p9qa"]);
    expect(searchAll(index, all, { q: "pizza" })).toEqual([]);
    expect(searchAll(index, all, { kind: "owner.said" }).map(r => r.id)).toEqual(["d-20261213-q8m2rt"]);
    expect(searchAll(index, all, { about: "marketing/channels" }).map(r => r.id)).toEqual(["d-20261214-k3p9qa"]);
    expect(searchRows(index, all, { since: "2026-12-13T00:00:00Z", n: 1 }).rows.map(r => r.id)).toEqual(["d-20261214-k3p9qa"]);
    const replaced = all.map(r => (r.id === "d-20261214-k3p9qa" ? { ...r, status: "replaced" as const } : r));
    expect(searchAll(index, replaced, { q: "Monday" })).toEqual([]);
    expect(queryProblem({ q: "x".repeat(201) })).toMatch(/200/);
    expect(queryProblem({ n: 21 })).toMatch(/1 to 20/);
    expect(queryProblem({ q: "bread", n: 5 })).toBeUndefined();
    expect(queryProblem({ from: -1 })).toMatch(/from/);
    expect(queryProblem({ from: 1.5 })).toMatch(/from/);
    expect(queryProblem({ from: 40, n: 20 })).toBeUndefined();
  });
  it("a search is read page by page: n rows from `from`, the total, and where the next page starts", () => {
    const list = Array.from({ length: 45 }, (_, i) => i);
    expect(pageOf(list, {})).toEqual({ rows: list.slice(0, 10), total: 45, next: 10 });
    expect(pageOf(list, { n: 20, from: 20 })).toEqual({ rows: list.slice(20, 40), total: 45, next: 40 });
    expect(pageOf(list, { n: 20, from: 40 })).toEqual({ rows: list.slice(40), total: 45 });
    expect(pageOf(list, { n: 20, from: 60 })).toEqual({ rows: [], total: 45 });
    const all = indexRows(rows, ctx);
    const first = searchRows(index, all, { n: 1 });
    expect(first.total).toBe(all.length);
    const second = searchRows(index, all, { n: 1, from: first.next });
    expect(second.rows[0].id).not.toBe(first.rows[0].id);
  });
});

describe("a chart declares its knowledge (§3)", () => {
  it("the lead and the member of the example are clean, and say what they read", () => {
    expect(chartProblems(director())).toEqual([]);
    expect(chartProblems(marketing())).toEqual([]);
    expect(readableBlocks(marketing())).toEqual(["marketing/channels", "offer", "voice"]);
    expect(requirableBlocks(marketing())).toEqual(["channels", "marketing/channels", "offer", "voice"]);
  });
  it("chart.knowledge: ids, scopes, ranges, texts, a block in blocks and reads, a read of its own chart block", () => {
    const k = (knowledge: unknown) => errors({ ...director(), knowledge });
    const block = { id: "offer", scope: "space", title: T("What is sold", "Ce qui est vendu") };
    expect(k({ blocks: [block, block] })).toContain("chart.knowledge");
    expect(k({ blocks: [{ ...block, id: "Offer" }] })).toContain("chart.knowledge");
    expect(k({ blocks: [{ ...block, scope: "machine" }] })).toContain("chart.knowledge");
    expect(k({ blocks: [{ ...block, max: 50 }] })).toContain("chart.knowledge");
    expect(k({ blocks: [{ ...block, max: 4000 }] })).not.toContain("chart.knowledge");
    expect(k({ blocks: [{ ...block, title: { en: "What is sold" } }] })).toContain("chart.knowledge");
    expect(k({ blocks: [block], reads: ["offer"] })).toContain("chart.knowledge");
    expect(k({ blocks: [{ ...block, id: "mine", scope: "chart" }], reads: ["mine"] })).toContain("chart.knowledge");
    expect(k({ blocks: [block], writes: [{ kind: "weekly-report", title: T("Report", "Rapport"), fresh: "400d" }] })).toContain("chart.knowledge");
    expect(k({ blocks: [block], writes: [{ kind: "weekly-report", title: T("Report", "Rapport"), max: 100 }] })).toContain("chart.knowledge");
    expect(k({ blocks: [block], writes: [{ kind: "r", title: T("R", "R") }, { kind: "r", title: T("R", "R") }] })).toContain("chart.knowledge");
    expect(k({})).toContain("chart.knowledge");
    expect(k({ blocks: [block], color: 1 })).toContain("chart.unknown-key");
    expect(k({ blocks: Array.from({ length: 13 }, (_, i) => ({ ...block, id: `b${i}` })) })).toContain("chart.knowledge");
  });
  it("chart.knowledge-kind: only a chart installed per space; never content or runtime", () => {
    expect(errors({ ...director(), kind: "module" })).toContain("chart.knowledge-kind");
    expect(errors({ ...director(), kind: "team" })).not.toContain("chart.knowledge-kind");
    // Installed per space is RFC 0020's scope (core/spaces/spaces.ts `chartScope`), read through the whole chart.
    expect(chartScope({ kind: "agent" })).toBe("space");
    expect(chartScope({ kind: "agent", space: { scope: "machine" } })).toBe("machine");
    expect(chartScope({ kind: "module", space: { scope: "space" } })).toBe("space");
    expect(chartScope({ kind: "system" })).toBe("machine");
    expect(errors({ ...director(), space: { scope: "machine" } })).toContain("chart.knowledge-kind");
    expect(errors({ ...director(), kind: "module", space: { scope: "space" } })).not.toContain("chart.knowledge-kind");
  });
  it("chart.knowledge-tool and chart.tool: a tool needs its declaration; never the MCP name", () => {
    const c = director();
    expect(errors({ ...c, knowledge: { writes: c.knowledge!.writes } })).toContain("chart.knowledge-tool");
    expect(errors({ ...c, knowledge: { blocks: c.knowledge!.blocks } })).toContain("chart.knowledge-tool");
    const { knowledge: _k, ...none } = c;
    expect(errors(none)).toEqual(["chart.knowledge-tool"]);
    const mcp = structuredClone(c); mcp.agents![0].permissions.tools.allow.push("mcp.alta.knowledge_read");
    const p = chartProblems(mcp).find(x => x.rule === "chart.tool")!;
    expect(p.msg).toMatch(/write knowledge\.read \(an Alta tool\)/);
  });
  it("chart.knowledge-unused: declared, and no agent allows a knowledge tool (a warning)", () => {
    const c = structuredClone(director());
    c.agents![0].permissions.tools.allow = ["fs.read"];
    expect(errors(c)).toEqual([]);
    expect(warnings(c)).toContain("chart.knowledge-unused");
  });
  it("a new block, read or kind is a widening; a wider max is not", () => {
    const old = director();
    const next = structuredClone(old);
    next.knowledge!.blocks!.push({ id: "hours", scope: "space", title: T("Opening hours", "Horaires") });
    next.knowledge!.blocks![0].max = 3000;
    expect(knowledgeWidenings(old, next)).toEqual(["knowledge block hours"]);
    expect(widenings(old, next)).toContain("knowledge block hours");
    const m = structuredClone(marketing()); m.knowledge!.reads!.push("hours"); m.knowledge!.writes!.push({ kind: "post", title: T("Post", "Post") });
    expect(knowledgeWidenings(marketing(), m)).toEqual(["knowledge read hours", "knowledge kind post"]);
  });
  it("two charts of a space agree on the max of a space block", () => {
    const lead = director();
    const other = { id: "sales", knowledge: { blocks: [{ id: "voice", scope: "space" as const, title: T("Voice", "Voix") }] } };
    expect(blockConflict(other, [lead])).toEqual({ block: "voice", chart: "director", max: 800 });
    expect(blockConflict({ ...other, knowledge: { blocks: [{ ...other.knowledge.blocks[0], max: 800 }] } }, [lead])).toBeUndefined();
    expect(blockConflict(marketing(), [lead])).toBeUndefined();
  });
  it("the consent lines, in both languages", () => {
    const l = knowledgeLines(marketing(), "bakery", new Set(["offer"]));
    expect(l.en).toEqual([
      "Reads the profile of the space: channels, offer, voice.", "Can propose: Where it posts. Only the owner confirms.", "Writes documents: Campaign plan.",
      "Reads what the space bakery knows: its profile and its documents.", "Reads the block voice, which no chart of this space fills yet.",
    ]);
    expect(l.fr[1]).toBe("Peut proposer : Où il publie. Seul le propriétaire confirme.");
    expect(l.fr.length).toBe(l.en.length);
  });
});

describe("a flow or a step requires a block (§7)", () => {
  const flow = () => json("marketing/flows/campaign/flow.json");
  const blocks = requirableBlocks(marketing());
  const rules = (f: unknown, env: object = { blocks }) => checkFlow(f, env).filter(m => m.endsWith("(flow.requires)"));
  it("the example passes, with its chart's blocks", () => {
    expect(checkFlow(flow(), { blocks, files: ["briefs/plan.md"], agents: ["marketer"] })).toEqual([]);
  });
  it("refuses a malformed requires, a block the chart neither declares nor reads, a step not an agent's, a flow without chart", () => {
    expect(rules({ ...flow(), requires: { blocks: {} } })).toHaveLength(1);
    expect(rules({ ...flow(), requires: { blocks: { offer: "maybe" } } }).join()).toMatch(/proposed \(at least proposed\) or confirmed/);
    expect(rules({ ...flow(), requires: { offer: "confirmed" } })).toHaveLength(1);
    expect(rules({ ...flow(), requires: { blocks: { price: "confirmed" } } }).join()).toMatch(/neither declares nor reads/);
    expect(rules({ ...flow(), requires: { blocks: { price: "confirmed" } } }, {})).toEqual([]);
    expect(rules({ ...flow(), requires: { blocks: Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`b${i}`, "proposed"])) } }, {}).join()).toMatch(/1 to 8/);
    const { chart: _c, ...noChart } = flow();
    expect(rules(noChart, {}).join()).toMatch(/names its chart/);
    const human = flow(); human.steps[0] = { ...human.steps[0], by: "human", ask: "text", agent: undefined, brief: undefined, tools: undefined };
    expect(rules(human).join()).toMatch(/requires is for an agent step/);
  });
  it("a chart that ships the flow checks its blocks against its own knowledge", () => {
    const m = structuredClone(marketing());
    const files: Record<string, { size: number; text?: string }> = { "chart.json": { size: 1 }, "flows/campaign/briefs/plan.md": { size: 1 } };
    for (const a of ["SOUL.md", "IDENTITY.md", "AGENTS.md"]) files[`agents/marketer/${a}`] = { size: 1 };
    const f = flow(); f.requires.blocks.price = "confirmed";
    files["flows/campaign/flow.json"] = { size: 1, text: JSON.stringify(f) };
    const p = chartProblems(m, { files, folder: "marketing" }).filter(x => x.rule === "chart.flows");
    expect(p.map(x => x.msg).join()).toMatch(/price: a block the chart marketing neither declares nor reads/);
  });
});

describe("the tools (§4) and the events (§8)", () => {
  it("four Alta tools, none floor, net or multi", () => {
    for (const t of ["knowledge.read", "knowledge.search", "knowledge.write", "knowledge.propose"]) {
      expect(isAltaTool(t), t).toBe(true);
      expect(toolsFloor().includes(t) || netTools().includes(t) || multiTools().includes(t), t).toBe(false);
      expect(TOOLS.find(x => x.id === t)?.inner, t).toBeUndefined();
    }
  });
  it("six events of the engine's: facts only, refused from a program or an agent", () => {
    const names = ["knowledge.block.proposed", "knowledge.block.confirmed", "knowledge.block.declined", "knowledge.block.cleared", "knowledge.document.added", "knowledge.document.confirmed"];
    for (const n of names) { expect(Object.hasOwn(EVENTS, n), n).toBe(true); expect(saidByEngine(n), n).toBe(true); }
    expect(checkEventData("knowledge.block.proposed", { block: "offer", chart: "director", rev: 5, change: true })).toEqual([]);
    expect(checkEventData("knowledge.block.proposed", { block: "offer" })).toContain("data.chart: knowledge.block.proposed says it");
    expect(checkEventData("knowledge.document.added", { document: "d-20261214-k3p9qa", kind: "marketing.campaign-plan", by: "marketing", about: "offer,marketing/channels" })).toEqual([]);
    expect(checkEventData("knowledge.block.confirmed", { block: "offer", text: "Bread." })).toHaveLength(1);
  });
});

describe("alta lint (§10)", () => {
  it("the example of a space passes: two charts, a flow, a profile and three documents", async () => {
    const r = await check([EX], { cwd: ROOT });
    expect(r.files.map(f => [f.path, f.kind, f.ok])).toEqual([
      ["examples/space/director", "chart", true], ["examples/space/knowledge/profile.json", "profile", true], ["examples/space/marketing", "chart", true],
      ["examples/space/marketing/flows/campaign/flow.json", "flow", true],
      ["examples/space/knowledge/documents/2026/d-20261207-w1r8ka.md", "document", true], ["examples/space/knowledge/documents/2026/d-20261213-q8m2rt.md", "document", true],
      ["examples/space/knowledge/documents/2026/d-20261214-k3p9qa.md", "document", true],
    ]);
    expect(r.files.flatMap(f => f.warnings)).toEqual([]);
  });
  it("a document an agent wrote as the owner's note, confirmed without a seal, is refused (document.header)", async () => {
    const r = await check([join(ROOT, "tests/fixtures/knowledge/document-owner-note-by-agent.md")], { cwd: ROOT });
    expect(r.ok).toBe(false);
    expect(r.files[0].problems.map(p => [p.field, p.rule])).toEqual([["kind", "document.header"], ["seal", "document.header"]]);
    expect(ruleInfo("document.header")!.fix).toMatch(/owner\.note/);
  });
  it("a Markdown file that is no document is said so when named, skipped in a folder", async () => {
    const r = await check([join(ROOT, "examples/space/marketing/flows/campaign/briefs/plan.md")], { cwd: ROOT });
    expect(r.ok).toBe(false);
    expect(r.files[0].problems[0].rule).toBe("document.header");
  });
  it("every new rule has its fix", () => {
    for (const id of ["chart.knowledge", "chart.knowledge-kind", "chart.knowledge-tool", "chart.knowledge-unused", "flow.requires", "document.header", "profile.format"]) expect(ruleInfo(id)?.fix.length, id).toBeGreaterThan(10);
  });
});
