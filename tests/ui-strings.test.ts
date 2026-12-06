// The words of the UI library (packages/ui-core/src/strings): the same keys in English and French, the same
// {variables}, French with "tu" (never "vous"), the fallback rules of t(), and overrides by page and by element.
import { describe, expect, it, vi } from "vitest";
import { en } from "../packages/ui-core/src/strings/en";
import { fr } from "../packages/ui-core/src/strings/fr";
import { configureStrings, fill, t } from "../packages/ui-core/src/strings/index";

const vars = (s: string) => [...s.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map(m => m[1]).sort();

describe("UI strings", () => {
  it("English and French have exactly the same keys, and each sentence the same variables", () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en) as (keyof typeof en)[]) expect(vars(fr[k]), k).toEqual(vars(en[k]));
  });
  it("no sentence is empty; French says tu, never vous", () => {
    for (const [k, v] of [...Object.entries(en), ...Object.entries(fr)]) expect(v.trim().length, k).toBeGreaterThan(0);
    for (const [k, v] of Object.entries(fr)) expect(/\bvous\b|\bvotre\b|\bvos\b/i.test(v), k).toBe(false);
  });
  it("no internal name reaches a sentence", () => {
    for (const [k, v] of [...Object.entries(en), ...Object.entries(fr)]) expect(/\b(lot|WP\d|P\d{1,2}|TODO|gap)\b/.test(v), `${k}: ${v}`).toBe(false);
  });
  it("t(): the language, then English key by key, then the key itself (said once)", () => {
    expect(t("rail.size.wide", undefined, "fr")).toBe("Large");
    expect(t("rail.size.wide", undefined, "fr-CA")).toBe("Large");
    expect(t("rail.size.wide", undefined, "de")).toBe("Wide");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(t("no.such.key", undefined, "en")).toBe("no.such.key");
    t("no.such.key", undefined, "fr");
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
    expect(t("rail.progress", { done: 2, total: 6 }, "fr")).toBe("2 sur 6");
    expect(fill("{a} and {b}", { a: 1 })).toBe("1 and {b}");
  });
  it("overrides: the element's own, then the page's, then the host's translator, then the shipped words", () => {
    configureStrings({ strings: { fr: { "agree.verb": "C'est parti" } }, t: (k, _v, l) => (k === "agree.decline" && l === "en" ? "Later" : undefined) });
    expect(t("agree.verb", undefined, "fr")).toBe("C'est parti");
    expect(t("agree.verb", undefined, "fr", { fr: { "agree.verb": "Vas-y" } })).toBe("Vas-y");
    expect(t("agree.decline", undefined, "en")).toBe("Later");
    expect(t("agree.decline", undefined, "fr")).toBe("Pas maintenant");
    configureStrings({ strings: {}, t: null });
    expect(t("agree.verb", undefined, "fr")).toBe("Lancer");
  });
});
