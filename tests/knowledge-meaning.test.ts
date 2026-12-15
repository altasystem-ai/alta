// The search by meaning of a space (docs/standards/alta-knowledge-0.1.md §4): the executor knowledge.meaning (its card,
// blocked until the database and the provider are ready, a constant argv, the owner's agreement), the documents queued
// by id and sent to the Engine command, a search that adds the documents near in meaning after the word hits, the
// machine's document that says so, and a failing command that leaves the search by words. A temporary home and the
// fakes of tests/fakes (alta-knowledge-meaning, alta-database, alta-memory-key, ollama): no database, no provider.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mkdtempSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calls, sandboxEnv } from "./helpers/server";
import { MEANING_MIN, paragraphsOf, searchAll } from "../core/knowledge/search";
import { indexRows } from "../core/knowledge/index";

const home = mkdtempSync(join(tmpdir(), "alta-knowledge-meaning-"));
Object.assign(process.env, sandboxEnv(home));
const S = await import("../server/knowledge/store.mjs" as any);
const M = await import("../server/knowledge/meaning.mjs" as any);
const { default: exec, meaningArgv } = await import("../server/exec/knowledge-meaning.mjs" as any);
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const TOOLS = (await import("../server/alta-mcp/tools/knowledge.mjs" as any)).default as any[];

const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
const caps = { ask: true, install: true, setup: false, forge: false, pay: false, repair: false };
const engine = () => createEngine({ caps, host: mac });
const bakery = () => S.openSpace("bakery", { home });
const fakeState = () => { try { return JSON.parse(readFileSync(join(home, ".fake-knowledge-meaning.json"), "utf8")); } catch { return {}; } };
const ran = () => calls(home).filter((c: any) => c.bin === "alta-knowledge-meaning").map((c: any) => c.argv);
const NOW = "2026-12-14T10:00:00.000Z";

beforeAll(() => {
  mkdirSync(join(home, ".config/alta"), { recursive: true });
  writeFileSync(join(home, ".config/alta/spaces.json"), JSON.stringify({ schema: "alta.spaces/0.1", spaces: [{ id: "default", title: "Default" }, { id: "bakery", title: "Bakery" }] }));
  S.ensureKnowledge(bakery());
  S.ownerNote(bakery(), { kind: "owner.note", title: "Morning", body: "Croissant and pain au chocolat, every morning.\n\nWith butter from the farm." }, { now: NOW });
  S.ownerNote(bakery(), { kind: "owner.note", title: "Prices", body: "Sourdough loaf: 6 euros." }, { now: NOW });
});
afterAll(() => rmSync(home, { recursive: true, force: true }));

describe("the pure parts", () => {
  it("a document is cut into paragraphs: the title first, short ones joined, long ones cut", () => {
    expect(paragraphsOf("Prices", "Loaf: 6.\n\nRye: 7.")).toEqual(["Prices\nLoaf: 6.\nRye: 7."]);
    const long = paragraphsOf("T", `${"a".repeat(1500)}\n\nshort`);
    expect(long.length).toBe(3);
    expect(long.every(p => p.length <= 1200)).toBe(true);
    expect(paragraphsOf("T", Array.from({ length: 200 }, () => "x".repeat(1100)).join("\n\n"))).toHaveLength(64);
  });
  it("the hits by meaning follow the word hits, nearest first, within the filters, never twice, never below the floor", () => {
    const row = (id: string, o = {}) => ({ id, title: id, kind: "owner.note", by: "owner", at: "2026-12-14T00:00:00Z", confirmed: false, bytes: 1, path: "", excerpt: "", ...o });
    const rows = indexRows([row("d-20261214-aaaaa1"), row("d-20261214-bbbbb2"), row("d-20261214-ccccc3", { kind: "x.y" }), row("d-20261214-ddddd4")], { now: NOW, confirmed: new Set(), markedStale: new Set(), gestures: {} } as any);
    const index = { croissant: { "d-20261214-aaaaa1": 1 } };
    const hits = [{ id: "d-20261214-aaaaa1", score: 0.95 }, { id: "d-20261214-ddddd4", score: 0.5 }, { id: "d-20261214-bbbbb2", score: 0.8 }, { id: "d-20261214-ccccc3", score: 0.9 }, { id: "d-20261214-eeeee5", score: 0.99 }];
    const found = searchAll(index, rows, { q: "croissant", kind: "owner.note" }, [...hits, { id: "d-20261214-ddddd4", score: MEANING_MIN - 0.01 }]);
    expect(found.map(r => [r.id, r.found])).toEqual([["d-20261214-aaaaa1", undefined], ["d-20261214-bbbbb2", "meaning"], ["d-20261214-ddddd4", "meaning"]]);
    expect(searchAll(index, rows, { q: "croissant" }, [{ id: "d-20261214-ddddd4", score: 0.2 }]).map(r => r.id)).toEqual(["d-20261214-aaaaa1"]);
    // Without words, no hit by meaning is added.
    expect(searchAll(index, rows, {}, hits).every(r => !r.found)).toBe(true);
  });
});

describe("the executor knowledge.meaning", () => {
  it("validates its arguments; the argv is constant", () => {
    expect(exec.validate({ space: "bakery", state: "on", provider: "ollama" })).toEqual([]);
    expect(exec.validate({ space: "bakery", state: "off" })).toEqual([]);
    expect(exec.validate({ space: "bakery", state: "on" })).toHaveLength(1);
    expect(exec.validate({ space: "bakery", state: "off", provider: "ollama" })).toHaveLength(1);
    expect(exec.validate({ space: "Bakery!", state: "on", provider: "gemini", extra: 1 })).toHaveLength(3);
    expect(meaningArgv({ space: "bakery", state: "on", provider: "openai" })).toEqual(["on", "bakery", "openai"]);
  });

  it("is blocked while the provider is not ready: Ollama without its model, a cloud provider without its key", async () => {
    const e = engine();
    const local = await e.plan("knowledge.meaning", { space: "bakery", state: "on", provider: "ollama" });
    expect(local.card.blocked?.en).toMatch(/Ollama is not ready/);
    const cloud = await e.plan("knowledge.meaning", { space: "bakery", state: "on", provider: "openai" });
    expect(cloud.card.blocked?.fr).toMatch(/aucune clé OpenAI/);
    expect(cloud.card.notice.en).toMatch(/sent to OpenAI online/);
    expect(cloud.card.notice.fr).toMatch(/envoyés à OpenAI en ligne/);
    expect((await e.plan("knowledge.meaning", { space: "nowhere", state: "off" })).card.blocked?.en).toMatch(/no space nowhere/);
    expect(ran().filter((a: string[]) => a[0] !== "status")).toEqual([]);
  });

  it("turned on with the owner's agreement: the database made, every document indexed behind, the machine's document says so", async () => {
    mkdirSync(join(home, ".gbrain"), { recursive: true });
    writeFileSync(join(home, ".gbrain/config.json"), JSON.stringify({ openai_api_key: "sk-fake-good-meaning-key-0000" }));
    const e = engine();
    const plan = await e.plan("knowledge.meaning", { space: "bakery", state: "on", provider: "openai" });
    expect(plan.card.blocked).toBeUndefined();
    expect(plan.card.command).toBe("alta-knowledge-meaning on bakery openai");
    expect(ran().filter((a: string[]) => a[0] === "on")).toEqual([]);
    const r = await e.run(plan.planId, { agree: true, wait: true });
    expect(r.state, JSON.stringify(r)).toBe("ok");
    expect(ran().filter((a: string[]) => a[0] === "on")).toEqual([["on", "bakery", "openai"]]);
    expect(S.readMeaning(bakery())).toMatchObject({ provider: "openai", pending: expect.arrayContaining([expect.stringMatching(/^d-/)]) });
    expect(await M.flush("bakery", { home })).toMatchObject({ ok: true, indexed: 2, left: 0 });
    expect(Object.keys(fakeState().bakery.docs)).toHaveLength(2);
    expect(S.spaceSummary(bakery())).toMatchObject({ search: "meaning", meaning: { provider: "openai", pending: 0 } });
    // The key never in an argument.
    expect(JSON.stringify(calls(home))).not.toContain("sk-fake-good-meaning-key");
  });

  it("a search adds the documents near in meaning after the word hits, in the route's and the tool's answers", async () => {
    const hits = await M.meaningHits(bakery(), "pastry");
    expect(hits[0]).toMatchObject({ score: 0.9 });
    const page = S.searchDocuments(bakery(), { q: "pastry" }, { meaning: hits });
    expect(page.rows.map((r: any) => [r.title, r.found])).toEqual([["Morning", "meaning"]]);
    const tool = TOOLS.find(t => t.name === "knowledge_search");
    // The tool reads the space from its instance; a chart of the space that declares knowledge.
    expect(tool.inputSchema.properties.q).toBeTruthy();
    const words = S.searchDocuments(bakery(), { q: "loaf" }, { meaning: await M.meaningHits(bakery(), "loaf") });
    expect(words.rows[0].title).toBe("Prices");
    expect(words.rows[0].found).toBeUndefined();
  });

  it("a document added or removed is queued by id and sent; a failing command keeps it queued and the search is by words", async () => {
    const n = S.ownerNote(bakery(), { kind: "owner.note", title: "Delivery", body: "Shipping within 5 km." }, { now: NOW });
    expect(S.readMeaning(bakery()).pending).toEqual([n.id]);
    await M.flush("bakery", { home });
    expect(fakeState().bakery.docs[n.id]).toEqual(["Delivery\nShipping within 5 km."]);
    expect(S.documentGesture(bakery(), n.id, { do: "remove" }).ok).toBe(true);
    expect(S.readMeaning(bakery()).pending).toEqual([`-${n.id}`]);
    writeFileSync(join(home, ".fake-knowledge-meaning-fail"), "");
    expect(await M.flush("bakery", { home })).toMatchObject({ ok: false, left: 1 });
    expect(S.readMeaning(bakery()).pending).toEqual([`-${n.id}`]);
    expect(await M.meaningHits(bakery(), "pastry")).toEqual([]);
    rmSync(join(home, ".fake-knowledge-meaning-fail"));
    expect(await M.flush("bakery", { home })).toMatchObject({ ok: true, left: 0 });
    expect(fakeState().bakery.docs[n.id]).toBeUndefined();
    // The state keeps ids, never a text.
    expect(readFileSync(join(home, ".local/state/alta/spaces/bakery/knowledge.json"), "utf8")).not.toMatch(/Shipping|Croissant/);
  });

  it("turned off: the database dropped, nothing queued, the search by words again", async () => {
    const e = engine();
    const plan = await e.plan("knowledge.meaning", { space: "bakery", state: "off" });
    expect(plan.card.command).toBe("alta-knowledge-meaning off bakery");
    expect((await e.run(plan.planId, { agree: true, wait: true })).state).toBe("ok");
    expect(fakeState().bakery).toBeUndefined();
    expect(S.readMeaning(bakery())).toBeNull();
    expect(S.spaceSummary(bakery()).search).toBe("words");
    expect(await M.meaningHits(bakery(), "pastry")).toEqual([]);
    const again = await e.plan("knowledge.meaning", { space: "bakery", state: "off" });
    expect(again.card.already?.en).toMatch(/by words only/);
  });
});
