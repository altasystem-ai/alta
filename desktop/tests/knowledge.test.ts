// The tab Knowledge of a space: how a block is shown from the state the server computed (a change beside a confirmed
// text, a seal that does not hold), its gestures, who wrote a document, a page of documents, the documents that
// dispute a block, the steps held for one, and a Markdown text cut into plain-text blocks (never markup).
import { describe, expect, it } from "vitest";
import type { DocumentRow, HeldRow, ProfileBlock } from "@altasystem/ui-core";
import { DEMO_KNOWLEDGE, spacesDemo } from "@altasystem/ui-core/testing";
import { blockGestures, blockLook, disputing, heldFor, markdownBlocks, whoWrote } from "../src/spaces/knowledge-model";
import { t } from "../src/spaces/strings-knowledge";

const row = (o: Partial<DocumentRow>): DocumentRow => ({ id: "d-20261214-aaaaaa", title: "T", kind: "team-lead.weekly-report", by: "team-lead", at: "2026-12-14T00:00:00Z", confirmed: false, bytes: 1, path: "", excerpt: "", status: "current", ...o });

describe("a block as the tab shows it", () => {
  it("follows the server's state, change and reason", () => {
    expect(blockLook({ state: "empty" })).toBe("empty");
    expect(blockLook({ state: "proposed" })).toBe("proposed");
    expect(blockLook({ state: "confirmed" })).toBe("confirmed");
    expect(blockLook({ state: "confirmed", change: true })).toBe("change");
    expect(blockLook({ state: "proposed", reason: "SealInvalid" })).toBe("unsealed");
    expect(blockLook({ state: "confirmed", reason: "NoDeclarer" })).toBe("confirmed");
  });
  it("the demo's profile: offer confirmed, audience proposed, voice declined and empty", () => {
    const b = DEMO_KNOWLEDGE.profile.blocks;
    expect([blockLook(b.offer), blockLook(b.audience), blockLook(b.voice)]).toEqual(["confirmed", "proposed", "empty"]);
    expect(b.voice.declined).toBeDefined();
  });
  it("offers confirm and decline with a proposal, decline alone to answer a dispute, and always a text to write", () => {
    const p = { proposed: { text: "x", by: "team-lead", at: "2026-12-14T00:00:00Z" } } as Pick<ProfileBlock, "proposed">;
    expect(blockGestures(p, false)).toEqual({ confirm: true, decline: true, write: true });
    expect(blockGestures({}, true)).toEqual({ confirm: false, decline: true, write: true });
    expect(blockGestures({}, false)).toEqual({ confirm: false, decline: false, write: true });
  });
  it("the words of each look exist", () => {
    for (const l of ["empty", "proposed", "confirmed", "change", "unsealed"] as const) expect(t("fr", `block.state.${l}`)).not.toBe(`block.state.${l}`);
    expect(t("en", "block.state.change")).toBe("A change is proposed");
    expect(t("fr", "block.state.change")).toBe("Un changement est proposé");
  });
});

describe("the documents", () => {
  it("who wrote one, from its kind and by", () => {
    expect(whoWrote(row({ kind: "owner.said", by: "team-lead" }))).toEqual({ key: "who.said", by: "team-lead" });
    expect(whoWrote(row({ kind: "owner.note", by: "owner" }))).toEqual({ key: "who.note" });
    expect(whoWrote(row({ kind: "owner.file", by: "owner" }))).toEqual({ key: "who.file" });
    expect(whoWrote(row({ kind: "thread.result", by: "engine" }))).toEqual({ key: "who.thread" });
    expect(whoWrote(row({ agent: "director" }))).toEqual({ key: "who.agent", by: "team-lead", agent: "director" });
    expect(t("en", "who.said")).toBe("Said by the owner, not confirmed");
  });
  it("a page of documents: its rows, the total, the next page, and the filters' choices from every document", async () => {
    const s = spacesDemo();
    const first = await s.documentPage("bakery", { n: 3 });
    expect(first.rows).toHaveLength(3);
    expect(first.total).toBe(8);
    expect(first.next).toBe(3);
    expect(first.choices.kinds).toEqual([...new Set(DEMO_KNOWLEDGE.rows.map(r => r.kind))].sort());
    expect(first.choices.by).toContain("team-lead");
    const last = await s.documentPage("bakery", { n: 3, from: 6 });
    expect(last.rows).toHaveLength(2);
    expect(last.next).toBeUndefined();
    expect((await s.documentPage("bakery", { by: "team-lead" })).rows.every(r => r.by === "team-lead")).toBe(true);
  });
  it("the documents that dispute a block are those the server marked disputed", () => {
    const rows = [row({ id: "d-20261214-aaaaa1", disputes: "offer", status: "disputed" }), row({ id: "d-20261214-aaaaa2", disputes: "offer", status: "current" }), row({ id: "d-20261214-aaaaa3", disputes: "voice", status: "disputed" })];
    expect(disputing(rows, "offer").map(r => r.id)).toEqual(["d-20261214-aaaaa1"]);
  });
  it("the steps held for a block", () => {
    const h = (block: string) => ({ run: "r", flow: "f", flowTitle: { en: "F" }, key: "k", step: "s", title: { en: "S" }, block, since: "" }) as HeldRow;
    expect(heldFor([h("offer"), h("voice")], "voice").map(x => x.block)).toEqual(["voice"]);
  });
});

describe("a Markdown text, as plain-text blocks", () => {
  it("headings, paragraphs, lists, quotes and code", () => {
    const md = "# Title\n\nA line\nand its next.\n\n- one\n- two\ncontinued\n\n1. first\n2) second\n\n> said\n> again\n\n```js\n<b>kept</b>\n```\n#### deep";
    expect(markdownBlocks(md)).toEqual([
      { kind: "heading", level: 1, text: "Title" },
      { kind: "para", text: "A line and its next." },
      { kind: "list", ordered: false, items: ["one", "two continued"] },
      { kind: "list", ordered: true, items: ["first", "second"] },
      { kind: "quote", text: "said again" },
      { kind: "code", text: "<b>kept</b>" },
      { kind: "heading", level: 3, text: "deep" },
    ]);
  });
  it("keeps HTML as text, never as markup", () => {
    expect(markdownBlocks('<img src=x onerror="alert(1)">')).toEqual([{ kind: "para", text: '<img src=x onerror="alert(1)">' }]);
    expect(markdownBlocks("")).toEqual([]);
  });
});
