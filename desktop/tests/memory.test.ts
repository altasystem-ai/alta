// The page Memory: its addresses, its words (the same keys in both languages, nobody addressed), the months and the
// quarters it draws, its search, what is linked to a page, and the demo's source.
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import type { MemoryIndexPage } from "@altasystem/ui-core";
import { memoryDemo } from "@altasystem/ui-core/testing";
import { MEMORY_TABS, memoryHash, memoryRouteOf, pageOf } from "../src/chrome/pages";
import { byQuarter, linkedTo, monthNumber, monthText, quartersOf, searched } from "../src/memory/kinds";
import { agoWords, dayWords, monthWords, t, tn, unnamed, wordOr } from "../src/memory/strings";

const page = (id: string, title: string, months: [string, number][], about = ""): MemoryIndexPage => ({ id, kind: "idea", title, about, first: `${months[0][0]}-02`, last: `${months.at(-1)![0]}-02`, moments: months.reduce((n, m) => n + m[1], 0), months });

describe("the addresses", () => {
  it("each view has its own, a page open in one is named, and the inverse gives it back", () => {
    expect(pageOf("#memory/timeline")).toBe("memory");
    expect(memoryRouteOf("#memory")).toEqual({ tab: "graph" });
    expect(memoryRouteOf("#system")).toBeUndefined();
    expect(memoryRouteOf("#memory/nothing/like/it")).toEqual({ tab: "graph" });
    for (const tab of MEMORY_TABS) expect(memoryRouteOf(memoryHash({ tab }))).toEqual({ tab });
    for (const tab of ["graph", "timeline", "pages", "questions"] as const) expect(memoryRouteOf(memoryHash({ tab, id: "flow/a b@é" }))).toEqual({ tab, id: "flow/a b@é" });
  });
});

describe("the words", () => {
  it("the same keys in both languages, none empty, nobody addressed", () => {
    const en = t.tables.en as Record<string, string>, fr = t.tables.fr as Record<string, string>;
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(en[k].trim() && fr[k].trim(), k).toBeTruthy();
      expect(addressWords({ en: en[k], fr: fr[k] }), k).toEqual({ fr: [], en: [] });
      expect([...en[k].matchAll(/\{\w+\}/g)].map(String).sort(), k).toEqual([...fr[k].matchAll(/\{\w+\}/g)].map(String).sort());
    }
  });
  it("one is singular, and none too in French", () => {
    expect([0, 1, 2].map(n => tn("fr", "timeline.moments", n))).toEqual(["0 moment", "1 moment", "2 moments"]);
    expect([0, 1, 2].map(n => tn("en", "timeline.moments", n))).toEqual(["0 moments", "1 moment", "2 moments"]);
  });
  it("a voice a transcript only numbers is nobody's name", () => {
    expect(["Speaker 5", "voix 2", "Intervenant 1", "Ada", "Speaker"].map(unnamed)).toEqual([true, true, true, false, false]);
  });
  it("days, months, how long ago, and a kind of source without a word of its own", () => {
    expect(dayWords("2023-08-14", "fr")).toBe("14 août 2023");
    expect(monthWords(monthNumber("2023-08"), "en")).toBe("August 2023");
    expect(agoWords("2026-12-24T08:00:00Z", Date.parse("2026-12-24T10:00:00Z"), "en")).toBe("2 hours ago");
    expect([wordOr("fr", "source", "audio"), wordOr("fr", "source", "letter")]).toEqual(["Enregistrements", "letter"]);
  });
});

describe("what is drawn", () => {
  const pages = [page("a", "Pain au levain", [["2023-12", 1], ["2024-02", 2], ["2024-03", 1]]), page("b", "Élan", [["2024-07", 1]], "un pain")];
  it("months and quarters", () => {
    expect(monthText(monthNumber("2024-01"))).toBe("2024-01");
    expect(quartersOf(pages).map(q => `${q.year}/${q.quarter}`)).toEqual(["2023/3", "2024/0", "2024/1", "2024/2"]);
    expect(quartersOf([])).toEqual([]);
    expect([...byQuarter(pages[0]).values()]).toEqual([1, 3]);
  });
  it("a search ignores accents and case, the titles first", () => {
    expect(searched(pages, " ")).toBeUndefined();
    expect(searched(pages, "elan")!.map(p => p.id)).toEqual(["b"]);
    expect(searched([...pages].reverse(), "PAIN")!.map(p => p.id)).toEqual(["a", "b"]);
    expect(searched(pages, "rien")).toEqual([]);
  });
  it("what is linked to a page, the strongest first; a link to a page not shown is left out", () => {
    expect(linkedTo("a", [...pages, page("c", "C", [["2024-01", 1]])], [["a", "b", 1], ["c", "a", 4], ["a", "gone", 9]]).map(l => l.page.id)).toEqual(["c", "b"]);
  });
  it("the demo has a memory in each language, in the example space only", async () => {
    const [en, fr] = await Promise.all([memoryDemo("en").index("bakery"), memoryDemo("fr").index("bakery")]);
    expect([en.state, fr.state]).toEqual(["ready", "ready"]);
    expect((await memoryDemo().index("default")).state).toBe("none");
    expect((await memoryDemo().page("bakery", "sourdough")).title).toBe("Natural sourdough");
    await expect(memoryDemo().page("bakery", "gone")).rejects.toThrow("not found");
  });
});
