// What a space knows, as the owner's server keeps it (server/knowledge/, rfcs/0021): a temporary home with two spaces,
// the example charts of examples/space installed in them (a lead in `bakery`, a member in `atelier` then in `bakery`),
// the four tools called as Alta's MCP server of an instance calls them (server/alta-mcp/tools/knowledge.mjs), the
// owner's gestures, the seal, the documents and their status, the limits, a step that waits for a block, the routes,
// the demo. Nothing here reads the developer's home: ALTA_USER_HOME, ALTA_SANDBOX=1, the events in the temporary home.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, ROOT, sandboxEnv, startServer, type Running } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "alta-knowledge-"));
process.env.ALTA_USER_HOME = home;
process.env.ALTA_SANDBOX = "1";
process.env.ALTA_EVENTS_HOME = join(home, "events");

const S = await import("../server/knowledge/store.mjs" as any);
const TOOLS = (await import("../server/alta-mcp/tools/knowledge.mjs" as any)).default as any[];
const { waitingBlocks, flowWaitLines } = await import("../server/knowledge/requires.mjs" as any);
const { blockConflictOf, knowledgePlanOptions } = await import("../server/knowledge/install.mjs" as any);
const { keyFile, fromKeychain } = await import("../server/knowledge/key.mjs" as any);
const R = await import("../core/flows/run");
const { checkSystem } = await import("../core/system/document").then(m => ({ checkSystem: (d: unknown) => m.systemProblems(d) }));

const EX = join(ROOT, "examples/space");
const NOW = "2026-12-14T10:00:00.000Z";
const tool = (name: string) => TOOLS.find(t => t.name === name)!;
const ctx = (space: string, chart: string, agent: string | null = null, now = NOW) => ({ home, space, chart, instance: `${space}-${chart}`, agent, now: new Date(now) });
async function call(name: string, c: ReturnType<typeof ctx>, args: Record<string, unknown> = {}) {
  try { return { ok: true, value: await tool(name).handler(c, args) }; } catch (e: any) { return { ok: false, code: e.code, message: e.message }; }
}
const events = () => { const f = join(home, "events/events.jsonl"); return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map(l => JSON.parse(l)) : []; };

// A release record lives under its space (RFC 0020 §2): moving a chart to another space here takes its record out of
// the one before, so that each chart of these tests has one instance.
function install(id: string, space: string, at: string, folder = join(EX, id)) {
  uninstall(id);
  const dir = join(home, ".local/state/alta/spaces", space, "charts", id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "release.json"), JSON.stringify({ chart: id, version: "0.1.0", revision: 1, folder, installedAt: at, space }));
}
function uninstall(id: string) {
  for (const space of ["default", "bakery", "atelier"]) rmSync(join(home, ".local/state/alta/spaces", space, "charts", id), { recursive: true, force: true });
}

beforeAll(() => {
  mkdirSync(join(home, ".config/alta"), { recursive: true });
  writeFileSync(join(home, ".config/alta/spaces.json"), JSON.stringify({ schema: "alta.spaces/0.1", spaces: [{ id: "default", title: "Default" }, { id: "bakery", title: "Bakery" }, { id: "atelier", title: "Atelier" }] }));
  install("director", "bakery", "2026-12-01T00:00:00Z");
  install("marketing", "atelier", "2026-12-02T00:00:00Z");
});
afterAll(() => rmSync(home, { recursive: true, force: true }));

describe("the tools of an instance, in its own space only", () => {
  it("a lead proposes a block of its chart; another chart's proposal or an undeclared block is refused", async () => {
    const r = await call("knowledge_propose", ctx("bakery", "director", "director"), { block: "offer", text: "Sourdough bread and pastries.", why: "Said in the interview." });
    expect(r).toEqual({ ok: true, value: { block: "offer", rev: 1 } });
    expect((await call("knowledge_propose", ctx("bakery", "director"), { block: "channels", text: "x x x" })).code).toBe("NotDeclared");
    // marketing is installed in atelier: in bakery it declares nothing.
    expect((await call("knowledge_propose", ctx("bakery", "marketing"), { block: "channels", text: "Instagram." })).code).toBe("NoKnowledge");
    expect((await call("knowledge_propose", ctx("bakery", "director"), { block: "voice", text: "A key: sk-abcdefgh1234" })).code).toBe("BadText");
    const e = events().find(x => x.name === "knowledge.block.proposed");
    expect(e).toMatchObject({ source: "knowledge", data: { block: "offer", chart: "director", rev: 1 } });
    expect(JSON.stringify(e)).not.toContain("Sourdough");
  });

  it("two spaces never see each other: the other space's profile and documents stay out of reach", async () => {
    const w = await call("knowledge_write", ctx("bakery", "director", "director"), { kind: "weekly-report", title: "Week 50", body: "The brunch box sold out on Sunday." });
    expect(w.ok).toBe(true);
    expect((w.value as any).id).toMatch(/^d-20261214-[a-z0-9]{6}$/);
    const read = await call("knowledge_read", ctx("atelier", "marketing", "marketer"));
    expect((read.value as any).blocks.map((b: any) => [b.key, b.state])).toEqual([["marketing/channels", "empty"], ["offer", "empty"], ["voice", "empty"]]);
    expect((await call("knowledge_search", ctx("atelier", "marketing"), { q: "brunch" })).value).toEqual({ rows: [], total: 0 });
    expect((await call("knowledge_read", ctx("atelier", "marketing"), { document: (w.value as any).id })).code).toBe("NoDocument");
    expect((await call("knowledge_search", ctx("bakery", "director"), { q: "BRUNCH" })).value.rows.map((r: any) => r.title)).toEqual(["Week 50"]);
    expect(existsSync(join(home, ".local/share/alta/spaces/atelier/knowledge/documents"))).toBe(false);
  });

  it("an agent writes only its chart's kinds or owner.said, never an engine kind, a secret or another chart's new version", async () => {
    const c = ctx("bakery", "director", "director");
    expect((await call("knowledge_write", c, { kind: "owner.note", title: "x", body: "y" })).code).toBe("EngineKind");
    expect((await call("knowledge_write", c, { kind: "campaign-plan", title: "x", body: "y" })).code).toBe("NotDeclared");
    expect((await call("knowledge_write", c, { kind: "weekly-report", title: "x", body: "password: hunter2 token=abc" })).code).toBe("BadDocument");
    const said = await call("knowledge_write", c, { kind: "owner.said", title: "About Sundays", body: "A brunch box every Sunday.", about: ["offer"] });
    expect(said.ok).toBe(true);
    install("marketing", "bakery", "2026-12-03T00:00:00Z");
    const m = await call("knowledge_write", ctx("bakery", "marketing", "marketer"), { kind: "campaign-plan", title: "Plan", body: "Three posts.", supersedes: (said.value as any).id });
    expect(m.code).toBe("BadLink");
    const doc = await call("knowledge_read", ctx("bakery", "marketing"), { document: (said.value as any).id });
    expect(doc.value).toMatchObject({ header: { kind: "owner.said", by: "director", agent: "director", confirmed: false }, status: "current" });
    install("marketing", "atelier", "2026-12-02T00:00:00Z");
  });

  it("a proposal of one block by one chart is accepted 3 times in 7 days", async () => {
    const c = ctx("bakery", "director", "director", "2026-12-14T11:00:00.000Z");
    expect((await call("knowledge_propose", c, { block: "offer", text: "Bread." })).ok).toBe(true);
    expect((await call("knowledge_propose", c, { block: "offer", text: "Bread and cakes." })).ok).toBe(true);
    const r = await call("knowledge_propose", c, { block: "offer", text: "Bread, cakes, coffee." });
    expect(r.code).toBe("TooManyProposals");
    expect((await call("knowledge_propose", ctx("bakery", "director", null, "2026-12-22T11:00:00.000Z"), { block: "offer", text: "Sourdough bread and pastries." })).ok).toBe(true);
  });
});

describe("the owner's gestures", () => {
  const bakery = () => S.openSpace("bakery", { home });
  it("confirm seals the proposal; a gesture on an old rev is refused with the block as it is now", () => {
    const view = S.profileView(bakery()).blocks.offer;
    expect(view).toMatchObject({ state: "proposed", declared: ["director"], max: 1500 });
    const stale = S.ownerGesture(bakery(), "offer", { do: "confirm", rev: view.rev - 1 });
    expect(stale).toMatchObject({ ok: false, status: 409, code: "StaleRev", block: { rev: view.rev } });
    const ok = S.ownerGesture(bakery(), "offer", { do: "confirm", rev: view.rev }, { now: "2026-12-22T12:00:00.000Z" });
    expect(ok).toMatchObject({ ok: true, block: { state: "confirmed", confirmed: { text: "Sourdough bread and pastries.", by: "owner" } } });
    const file = join(home, ".local/share/alta/spaces/bakery/knowledge/profile.json");
    expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(statSync(keyFile(home)).mode & 0o777).toBe(0o600);
    expect(events().filter(e => e.name === "knowledge.block.confirmed").at(-1)?.data).toEqual({ block: "offer", rev: view.rev + 1 });
  });

  it("a forged seal is read as proposed (SealInvalid), and the machine's document says so", () => {
    const file = join(home, ".local/share/alta/spaces/bakery/knowledge/profile.json");
    const before = readFileSync(file, "utf8");
    const p = JSON.parse(before);
    p.blocks.offer.confirmed.text = "Free bread for everyone.";
    writeFileSync(file, JSON.stringify(p));
    expect(S.profileView(bakery()).blocks.offer).toMatchObject({ state: "proposed", reason: "SealInvalid" });
    const k = S.spaceSummary(bakery(), { now: NOW });
    expect(k.blocks.find((b: any) => b.key === "offer")).toMatchObject({ state: "proposed", reason: "SealInvalid" });
    writeFileSync(file, before);
    expect(S.profileView(bakery()).blocks.offer.state).toBe("confirmed");
  });

  it("write, decline (of a dispute), clear; a malformed gesture or an unknown block is refused", async () => {
    const st = S.profileView(bakery()).blocks.voice;
    expect(S.ownerGesture(bakery(), "voice", { do: "write", rev: st.rev, text: "Warm, short, no jargon." }, { now: "2026-12-22T13:00:00.000Z" })).toMatchObject({ ok: true, block: { state: "confirmed" } });
    expect(S.ownerGesture(bakery(), "voice", { do: "confirm", rev: 0, extra: 1 })).toMatchObject({ status: 400 });
    expect(S.ownerGesture(bakery(), "nothing", { do: "clear", rev: 0 })).toMatchObject({ status: 404, code: "NoBlock" });
    // (Each gesture has its date: with the real clock, a dispute dated here would come before the text it disputes.)
    // An agent disputes the confirmed voice: the document is disputed until the owner's gesture on the block.
    const d = await call("knowledge_write", ctx("bakery", "director", "director", "2026-12-23T08:00:00.000Z"), { kind: "weekly-report", title: "Customers find the tone cold", body: "Three said so.", disputes: "voice" });
    const status = () => S.searchDocuments(bakery(), { q: "tone" }, { now: "2026-12-23T09:00:00.000Z" }).rows[0].status;
    expect(status()).toBe("disputed");
    expect(S.spaceSummary(bakery(), { now: "2026-12-23T09:00:00.000Z" }).documents.disputed).toBe(1);
    const v = S.profileView(bakery()).blocks.voice;
    const decl = S.ownerGesture(bakery(), "voice", { do: "decline", rev: v.rev }, { now: "2026-12-23T08:30:00.000Z" });
    expect(decl).toMatchObject({ ok: true, block: { state: "confirmed" } });
    expect(events().filter(e => e.name === "knowledge.block.declined").at(-1)?.data).toMatchObject({ block: "voice", chart: "director" });
    expect(status()).toBe("current");
    expect((d.value as any).id).toBeTruthy();
    const c = S.ownerGesture(bakery(), "voice", { do: "clear", rev: decl.block.rev }, { now: "2026-12-23T08:45:00.000Z" });
    expect(c).toMatchObject({ ok: true, block: { state: "empty" } });
  });

  it("documents: the owner's note, confirm and unconfirm, stale, remove; owner.said is never confirmed", () => {
    const n = S.ownerNote(bakery(), { kind: "owner.note", title: "Prices", body: "Brunch box: 18 euros." }, { now: NOW });
    expect(n.ok).toBe(true);
    const conf = S.documentGesture(bakery(), n.id, { do: "confirm" });
    expect(conf.document).toMatchObject({ header: { confirmed: true }, status: "current" });
    expect(S.searchDocuments(bakery(), { q: "brunch" }).rows[0]).toMatchObject({ id: n.id, confirmed: true });
    const said = S.searchDocuments(bakery(), { kind: "owner.said" }).rows[0];
    expect(S.documentGesture(bakery(), said.id, { do: "confirm" })).toMatchObject({ status: 409, code: "NeverConfirmed" });
    expect(S.documentGesture(bakery(), n.id, { do: "stale" }).document.status).toBe("stale");
    expect(S.documentGesture(bakery(), n.id, { do: "unconfirm" }).document).toMatchObject({ header: { confirmed: false }, status: "stale" });
    expect(S.documentGesture(bakery(), n.id, { do: "confirm" }).document).toMatchObject({ header: { confirmed: true }, status: "current" });
    expect(S.documentGesture(bakery(), n.id, { do: "remove" })).toEqual({ ok: true, removed: n.id });
    expect(S.readDocument(bakery(), n.id).code).toBe("NoDocument");
    expect(existsSync(join(home, ".local/share/alta/spaces/bakery/knowledge/removed", `${n.id}.md`))).toBe(true);
  });

  it("a document written long ago is kept 30 days from its removal, with its file; what was removed earlier goes", () => {
    const dir = join(home, ".local/share/alta/spaces/bakery/knowledge"), gone = join(dir, "removed");
    const old = new Date(Date.now() - 40 * 86_400_000);
    const f = S.ownerFile(bakery(), { name: "old.pdf", title: "An old menu", bytes: Buffer.from("%PDF-1.4 old") }, { now: old.toISOString() });
    const doc = join(dir, "documents", old.toISOString().slice(0, 4), `${f.id}.md`);
    for (const p of [doc, join(dir, "files", `${f.id}.pdf`)]) utimesSync(p, old, old);
    writeFileSync(join(gone, "d-earlier.md"), "removed 40 days ago");
    utimesSync(join(gone, "d-earlier.md"), old, old);
    expect(S.documentGesture(bakery(), f.id, { do: "remove" }).ok).toBe(true);
    expect(readdirSync(gone)).toEqual(expect.arrayContaining([`${f.id}.md`, `${f.id}.pdf`]));
    expect(readdirSync(gone)).not.toContain("d-earlier.md");
  });

  it("a profile that does not read is set aside, never written over", () => {
    const dir = join(home, ".local/share/alta/spaces/bakery/knowledge"), file = join(dir, "profile.json");
    const before = readFileSync(file, "utf8");
    const torn = before.slice(0, -20);
    writeFileSync(file, torn);
    try {
      expect(S.ownerGesture(bakery(), "voice", { do: "write", rev: 0, text: "Warm." }).ok).toBe(true);
      const aside = readdirSync(join(dir, "removed")).filter(n => n.startsWith("profile."));
      expect(aside).toHaveLength(1);
      expect(readFileSync(join(dir, "removed", aside[0]), "utf8")).toBe(torn);
    } finally { writeFileSync(file, before); }
  });

  it("the seal key is made only when the keychain says there is none", () => {
    const KEY = "a".repeat(64);
    /** A keychain: `item` what it holds, `locked` when it answers nothing of it, `keeps` false when a write is lost. */
    const chain = (o: { item?: string; locked?: boolean; keeps?: boolean }) => {
      const writes: string[] = [];
      const exec = (_: string, args: string[], opts: { input?: string }) => {
        if (args[0] === "-i") { writes.push(opts.input!); if (o.keeps !== false) o.item = /-w "([0-9a-f]{64})"/.exec(opts.input!)![1]; return ""; }
        if (o.locked) throw Object.assign(new Error("security"), { status: 36 });
        if (o.item === undefined) throw Object.assign(new Error("security"), { status: 44 });
        return `${o.item}\n`;
      };
      return { exec, writes };
    };
    const there = chain({ item: KEY });
    expect(fromKeychain(there.exec)).toBe(KEY);
    for (const o of [{ item: KEY, locked: true }, { item: "something else" }]) {
      const c = chain(o);
      expect(() => fromKeychain(c.exec)).toThrow(/key of the confirmed texts/);
      expect(c.writes).toEqual([]);
    }
    expect(there.writes).toEqual([]);
    expect(fromKeychain(chain({}).exec)).toMatch(/^[0-9a-f]{64}$/);
    expect(() => fromKeychain(chain({ keeps: false }).exec)).toThrow(/did not keep/);
  });

  it("an owner's file is kept with its header; reindex rebuilds the index from the headers", () => {
    const f = S.ownerFile(bakery(), { name: "menu.pdf", title: "The menu", note: "Prices of December.", bytes: Buffer.from("%PDF-1.4 menu") });
    expect(f.ok).toBe(true);
    expect(S.readFile(bakery(), f.id)).toMatchObject({ ok: true, type: "application/pdf" });
    expect(S.ownerFile(bakery(), { name: "x.exe", bytes: Buffer.from("x") }).status).toBe(400);
    const dir = join(home, ".local/share/alta/spaces/bakery/knowledge");
    const count = JSON.parse(readFileSync(join(dir, "index.json"), "utf8")).rows.length;
    rmSync(join(dir, "index.json"));
    rmSync(join(dir, "words.json"));
    const r = S.reindex(bakery());
    expect(r).toMatchObject({ ok: true, documents: count, problems: [] });
    expect(S.searchDocuments(bakery(), { q: "december" }).rows.map((x: any) => x.id)).toEqual([f.id]);
  });

  it("past 20 documents, a list is read page by page: total, next, and every document once", () => {
    for (let i = 0; i < 25; i++) expect(S.ownerNote(bakery(), { kind: "owner.note", title: `Paged note ${i}`, body: `Shelf ${i}: pagedword.` }, { now: NOW }).ok).toBe(true);
    const seen: string[] = [];
    let from: number | undefined = 0;
    let pages = 0;
    while (from !== undefined) {
      const p = S.searchDocuments(bakery(), { q: "pagedword", n: 20, from }, { choices: true });
      expect(p.total).toBe(25);
      expect(p.choices.kinds).toContain("owner.note");
      seen.push(...p.rows.map((x: any) => x.id));
      from = p.next;
      pages++;
    }
    expect(pages).toBe(2);
    expect(new Set(seen).size).toBe(25);
    expect(S.searchDocuments(bakery(), { from: 5001 }).code).toBe("BadInput");
  });

  it("the limits: 200 documents per chart and per day", async () => {
    const st = join(home, ".local/state/alta/spaces/bakery/knowledge.json");
    const s = JSON.parse(readFileSync(st, "utf8"));
    s.written.director = { day: "2026-12-24", n: 200 };
    writeFileSync(st, JSON.stringify(s));
    expect((await call("knowledge_write", ctx("bakery", "director", null, "2026-12-24T10:00:00.000Z"), { kind: "weekly-report", title: "x", body: "y" })).code).toBe("TooManyDocuments");
    expect((await call("knowledge_write", ctx("bakery", "director", null, "2026-12-25T10:00:00.000Z"), { kind: "weekly-report", title: "x", body: "y" })).ok).toBe(true);
  });

  it("the machine's document carries each space's knowledge, valid, never a text", () => {
    const doc = S.withKnowledge({ format: "alta.system/1", at: NOW, target: "mac", repair: "auto", alert: { status: "none" }, releases: [], todo: [], connections: [], setup: { done: false, steps: 0, left: 0 }, defaults: [],
      spaces: ["default", "bakery", "atelier"].map(id => ({ id, title: id, sync: "unknown", health: "unknown", roles: {} })) }, { home, now: NOW });
    expect(doc.spaces[0].knowledge).toBeUndefined();
    expect(doc.spaces[1].knowledge).toMatchObject({ search: "words", documents: { total: expect.any(Number) } });
    expect(checkSystem(doc)).toEqual([]);
    expect(JSON.stringify(doc)).not.toContain("Sourdough");
    expect(checkSystem({ ...doc, spaces: [doc.spaces[0], { ...doc.spaces[1], knowledge: { ...doc.spaces[1].knowledge, search: "magic" } }] }).map((p: any) => p.rule)).toContain("system.status");
  });
});

describe("a flow or a step that waits for a block (§7)", () => {
  it("names the blocks that do not hold, by the flow's chart, in its space", () => {
    expect(waitingBlocks("director", { offer: "confirmed" }, { home })).toEqual([]);
    expect(waitingBlocks("director", { voice: "proposed" }, { home })).toEqual(["voice"]);
    expect(waitingBlocks("marketing", { channels: "proposed", offer: "confirmed" }, { home })).toEqual(["channels", "offer"]);
    expect(waitingBlocks("not-installed", { offer: "proposed" }, { home })).toEqual(["offer"]);
    expect(flowWaitLines({ chart: "marketing", requires: { blocks: { offer: "confirmed" } } }, { home })).toEqual([{ en: "Waits for the block offer to be confirmed.", fr: "Attend que le bloc offer soit confirmé." }]);
  });

  it("a step is held (asking, note block:<key>) and released once its block holds", () => {
    const flow = JSON.parse(readFileSync(join(EX, "marketing/flows/campaign/flow.json"), "utf8"));
    let run = R.startRun(flow, "20261214-abcdef", { topic: "brunch" }, NOW);
    const [key] = R.ready(flow, run);
    run = R.holdForBlocks(flow, run, key, ["channels"], NOW);
    expect(run.steps[key]).toMatchObject({ state: "asking", note: "block:channels", attempt: 0 });
    expect(run.state).toBe("asking");
    expect(R.heldForBlocks(run.steps[key])).toBe(true);
    expect(R.ready(flow, run)).toEqual([]);
    run = R.releaseBlocks(flow, run, key);
    expect(run.steps[key].state).toBe("waiting");
    expect(R.ready(flow, run)).toEqual([key]);
  });
});

describe("the local engine holds a step until its blocks hold", () => {
  it("a person's start waits for the flow's blocks; a step waits, then runs once the owner confirms", async () => {
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    process.env.ALTA_FLOW_CLAUDE = join(ROOT, "tests/fakes/flow-agent/claude");
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    const engine = createLocalEngine({ agents: "claude" });
    const folder = join(EX, "marketing/flows/campaign");
    // In atelier the offer is empty: the flow does not start, and says why.
    expect(() => engine.start({ folder, inputs: { topic: "brunch" } })).toThrow("Waits for the block offer to be confirmed.");
    install("marketing", "bakery", "2026-12-03T00:00:00Z");
    try {
      const bakery = S.openSpace("bakery", { home });
      const run = engine.start({ folder, inputs: { topic: "brunch" } });
      await engine.idle(run.id);
      const held = engine.get(run.id);
      expect(held.state).toBe("asking");
      expect(held.steps.plan).toMatchObject({ state: "asking", note: "block:channels", attempt: 0 });
      await expect(engine.answer(run.id, "plan", { text: "x" })).rejects.toThrow("waits for blocks");
      const ch = S.profileView(bakery).blocks["marketing/channels"];
      S.ownerGesture(bakery, "marketing/channels", { do: "write", rev: ch.rev, text: "Instagram." });
      engine.wakeHeld();
      await engine.idle(run.id);
      expect(engine.get(run.id).steps.plan).toMatchObject({ state: "asking", note: "block:voice" });
      const v = S.profileView(bakery).blocks.voice;
      S.ownerGesture(bakery, "voice", { do: "write", rev: v.rev, text: "Warm and short." });
      engine.wakeHeld();
      await engine.idle(run.id);
      const done = engine.get(run.id);
      expect(done.steps.plan.state).not.toBe("asking");
      expect(done.steps.plan.attempt).toBe(1);
    } finally { install("marketing", "atelier", "2026-12-02T00:00:00Z"); }
  }, 20000);
});

describe("the Inngest runner reads the same blocks", () => {
  it("blockStates: the ready step to hold, with the blocks it waits for", async () => {
    const { blockStates } = await import("../runners/inngest/function.mjs" as any);
    const flow = JSON.parse(readFileSync(join(EX, "marketing/flows/campaign/flow.json"), "utf8"));
    const run = R.startRun(flow, "20261214-inngst", { topic: "brunch" }, NOW);
    // marketing is installed in atelier, where nothing is filled.
    expect(blockStates(flow, run, R.ready(flow, run))).toEqual({ release: [], hold: { plan: ["channels", "voice"] } });
    const held = R.holdForBlocks(flow, run, "plan", ["voice"], NOW);
    expect(blockStates(flow, held, [])).toEqual({ release: ["plan"], hold: { plan: ["channels", "voice"] } });
  });
});

describe("the install", () => {
  it("refuses a space block another chart of the space declares with another max (BlockConflict)", () => {
    const director = JSON.parse(readFileSync(join(EX, "director/chart.json"), "utf8"));
    const other = { ...director, id: "lead-two", knowledge: { blocks: [{ id: "voice", scope: "space", max: 1200, title: { en: "Voice", fr: "Voix" } }] } };
    expect(blockConflictOf(other, { home, space: "bakery" })).toMatchObject({ reason: "BlockConflict", chart: "director", block: "voice", max: 800 });
    expect(blockConflictOf(other, { home, space: "atelier" })).toBeNull();
    expect(knowledgePlanOptions(JSON.parse(readFileSync(join(EX, "marketing/chart.json"), "utf8")), { home, space: "atelier" })).toEqual({ space: "atelier", filledBlocks: [] });
  });
});

describe("the routes", () => {
  let srv: Running;
  const T = { "X-Alta-Token": "test-token" };
  const call2 = async (method: string, path: string, body?: unknown) => {
    const h: Record<string, string> = { ...T };
    if (method !== "GET") { h.Origin = srv.base; h["Content-Type"] = "application/json"; }
    const r = await fetch(srv.base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  const GONE = join(home, ".local/share/alta/spaces/bakery/knowledge/removed/d-20260101-aaaaaa.md");
  beforeAll(async () => {
    writeFileSync(GONE, "removed 40 days ago");
    utimesSync(GONE, new Date(Date.now() - 40 * 86_400_000), new Date(Date.now() - 40 * 86_400_000));
    srv = await launchServer([], { env: sandboxEnv(home, { ALTA_EVENTS_HOME: join(home, "events") }), home });
  }, 20000);
  afterAll(() => srv?.stop());

  it("a server that starts cleans what was removed more than 30 days ago, with nothing else removed", async () => {
    for (let i = 0; i < 200 && existsSync(GONE); i++) await new Promise(r => setTimeout(r, 25));
    expect(existsSync(GONE)).toBe(false);
  });

  it("serves a space's profile and documents behind the token; a space that is not one answers 404", async () => {
    expect((await fetch(srv.base + "/api/spaces/bakery/profile")).status).toBe(403);
    const p = await call2("GET", "/api/spaces/bakery/profile");
    expect(p.status).toBe(200);
    expect(p.body.blocks.offer).toMatchObject({ state: "confirmed", declared: ["director"] });
    expect((await call2("GET", "/api/spaces/nowhere/profile")).status).toBe(404);
    expect((await call2("GET", "/api/spaces/bakery/documents?q=brunch")).body.rows.length).toBeGreaterThan(0);
    // The default space got its empty knowledge at the first start.
    expect(JSON.parse(readFileSync(join(home, ".local/share/alta/spaces/default/knowledge/profile.json"), "utf8"))).toEqual({ schema: "alta.profile/0.1", space: "default", blocks: {} });
  });

  it("a gesture names the rev it saw: an old one is 409 with the block; a chart block has its own path", async () => {
    const p = (await call2("GET", "/api/spaces/atelier/profile")).body.blocks["marketing/channels"];
    expect(p.state).toBe("empty");
    const w = await call2("POST", "/api/spaces/atelier/profile/marketing/channels", { do: "write", rev: p.rev, text: "Instagram and the shop window." });
    expect(w).toMatchObject({ status: 200, body: { block: { state: "confirmed", rev: p.rev + 1 } } });
    const again = await call2("POST", "/api/spaces/atelier/profile/marketing/channels", { do: "clear", rev: p.rev });
    expect(again).toMatchObject({ status: 409, body: { reason: "StaleRev", block: { rev: p.rev + 1 } } });
    const note = await call2("POST", "/api/spaces/atelier/documents", { kind: "owner.note", title: "Opening hours", body: "7 to 19." });
    expect(note.status).toBe(201);
    expect((await call2("GET", `/api/spaces/atelier/documents/${note.body.id}`)).body).toMatchObject({ header: { kind: "owner.note", by: "owner" }, body: "7 to 19." });
    const put = await fetch(`${srv.base}/api/spaces/atelier/files/plan.txt?title=Plan`, { method: "PUT", headers: { ...T, Origin: srv.base, "Content-Type": "text/plain" }, body: "a plan" });
    expect(put.status).toBe(201);
    const id = (await put.json()).id;
    expect(await (await fetch(`${srv.base}/api/spaces/atelier/documents/${id}?file=1`, { headers: T })).text()).toBe("a plan");
  });
  it("a file keeps the name its owner gave it: spaces, accents, parentheses; a path or a broken name is refused", async () => {
    const put = async (name: string) => {
      const r = await fetch(`${srv.base}/api/spaces/atelier/files/${name}`, { method: "PUT", headers: { ...T, Origin: srv.base, "Content-Type": "text/plain" }, body: "some text" });
      return { status: r.status, body: await r.json() };
    };
    for (const [name, title] of [["Compte rendu.txt", "Compte rendu"], ["été.md", "été"], ["report (1).txt", "report (1)"], ["100 % sûr.txt", "100 % sûr"]]) {
      const r = await put(encodeURIComponent(name));
      expect(r.status, name).toBe(201);
      expect((await call2("GET", `/api/spaces/atelier/documents/${r.body.id}`)).body.header.title).toBe(title);
    }
    for (const bad of ["", "%", "a%2Fb.txt", "a%5Cb.txt", "a%00.txt", "a/b.txt"]) expect(await put(bad), bad).toMatchObject({ status: 400, body: { reason: "BadInput" } });
  });
});

describe("the demo", () => {
  let srv: Running;
  beforeAll(async () => { srv = await startServer(); }, 20000);
  afterAll(() => srv?.stop());
  it("serves the example space's knowledge and keeps nothing", async () => {
    const T = { "X-Alta-Token": "test-token" };
    const p = await (await fetch(srv.base + "/api/spaces/bakery/profile", { headers: T })).json();
    // The three states: confirmed (its seal holds with the demo's key), proposed, empty; a chart block too.
    expect(p.blocks.offer).toMatchObject({ state: "confirmed" });
    expect(p.blocks.offer.change).toBeUndefined();
    expect(p.blocks.audience).toMatchObject({ state: "proposed" });
    expect(p.blocks.voice.state).toBe("empty");
    expect(p.blocks["marketing-machine/budget"].state).toBe("empty");
    const docs = await (await fetch(srv.base + "/api/spaces/bakery/documents", { headers: T })).json();
    // Three documents of its agents and the result of its closed thread (by the engine).
    expect(docs.rows).toHaveLength(8);
    const byThread = await (await fetch(srv.base + "/api/spaces/bakery/documents?thread=th-k3v9q2m7x1pa", { headers: T })).json();
    expect(byThread.rows.map((x: { id: string; kind: string; thread: string }) => [x.id, x.kind, x.thread])).toEqual([["d-20261214-t4r7nd", "thread.result", "th-k3v9q2m7x1pa"]]);
    const byChart = await (await fetch(srv.base + "/api/spaces/bakery/documents?by=team-lead", { headers: T })).json();
    expect(byChart.rows.map((x: { id: string }) => x.id)).toEqual(["d-20261213-q8m2rt", "d-20261207-w1r8ka"]);
    const r = await fetch(srv.base + "/api/spaces/bakery/profile/offer", { method: "POST", headers: { ...T, Origin: srv.base, "Content-Type": "application/json" }, body: JSON.stringify({ do: "confirm", rev: 4 }) });
    expect(r.status).toBe(403);
  });
});
