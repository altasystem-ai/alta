// The words of the UI library (packages/ui-core/src/strings): the same keys in English and French, the same
// {variables}, French with "tu" (never "vous"), the impersonal register, the fallback rules of t(), and overrides by page and by element.
import { describe, expect, it, vi } from "vitest";
import { en } from "../packages/ui-core/src/strings/en";
import { fr } from "../packages/ui-core/src/strings/fr";
import { configureStrings, fill, t } from "../packages/ui-core/src/strings/index";
import { VARIANTS, enImpersonal, enNeutral, frImpersonal, frImpersonalNeutral, frNeutral } from "../packages/ui-core/src/strings/variants";
import { addressWords } from "../core/charts/chart";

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
  it("a progress reads right whatever its count: no number before its noun", () => {
    for (const k of ["flows.progress.label", "journey.progressLong", "rail.progressLong"] as const) {
      expect(en[k], k).toMatch(/: \{done\} of \{total\}$/);
      expect(fr[k], k).toMatch(/ : \{done\} sur \{total\}$/);
    }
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
  it("the variants: keys of en.ts, the same variables, nobody addressed in the impersonal tables, no game word in the neutral ones", () => {
    for (const [name, table] of Object.entries(VARIANTS)) for (const [k, v] of Object.entries(table)) {
      expect(k in en, `${name}: ${k}`).toBe(true);
      expect(vars(v!), `${name}: ${k}`).toEqual(vars(en[k as keyof typeof en]));
    }
    // A sentence addresses the person when it says you/your/I, tu/vous and their kin, "je", or a French imperative.
    const W = (words: string) => `(?<![\\p{L}])(${words})(?![\\p{L}])`;
    const frImperative = new RegExp(`-toi${W("")}|-le${W("")}|(?<![\\p{L}])[Jj]'(?=\\p{L})|${W("[Jj]e|Relis|Réessaie|réessaie|Remplis|Attends|Termine|Connecte|Utilise|Tape|tape|Commence|Choisis|Rouvre|Ouvre|Recopie|Colle|colle|Fais|Installe|Lis|lance|Scanne|scanne")}`, "u");
    const addresses = (k: string, en_: string | undefined, fr_: string | undefined) => {
      const w = addressWords({ en: en_, fr: fr_ });
      return { en: w.en.length > 0 || /(?<![\p{L}])I(?![\p{L}])/u.test(en_ ?? ""), fr: w.fr.length > 0 || frImperative.test(fr_ ?? "") };
    };
    // Every sentence that addresses the person, with the game's words or the neutral ones, has its impersonal one.
    for (const words of [{ en: {}, fr: {} }, { en: enNeutral, fr: { ...frNeutral, ...frImpersonalNeutral } }]) {
      for (const k of Object.keys(en) as (keyof typeof en)[]) {
        const a = addresses(k, (words.en as Record<string, string>)[k] ?? en[k], undefined);
        if (a.en) expect(k in enImpersonal, `en ${k}: ${en[k]}`).toBe(true);
      }
      for (const k of Object.keys(fr) as (keyof typeof en)[]) {
        const neutral = (words.fr as Record<string, string>)[k];
        if (neutral !== undefined && k in frImpersonalNeutral) continue;
        const a = addresses(k, undefined, neutral ?? fr[k]);
        // Buttons stay infinitive verbs in the shipped table already ("Lancer"); the two left are a choice's own name.
        if (a.fr && !/^(agree\.verb|signin\.alternative)/.test(k)) expect(k in frImpersonal, `fr ${k}: ${fr[k]}`).toBe(true);
      }
    }
    for (const [k, v] of Object.entries(enImpersonal)) expect(addresses(k, v, undefined).en, `${k}: ${v}`).toBe(false);
    for (const [k, v] of Object.entries({ ...frImpersonal, ...frImpersonalNeutral })) expect(addresses(k, undefined, v).fr, `${k}: ${v}`).toBe(false);
    for (const [k, v] of Object.entries({ ...enNeutral, ...frNeutral, ...frImpersonalNeutral })) expect(/quest|quête|world|monde|\bgame\b|\bjeu\b|daemon|xp\b/i.test(v!), `${k}: ${v}`).toBe(false);
    // And the words that name the game have a neutral one.
    for (const [k, v] of Object.entries(en)) if (/quest|world|\bgame\b/i.test(v)) expect(k in enNeutral, k).toBe(true);
    for (const [k, v] of Object.entries(fr)) if (/quête|monde|\bjeu\b/i.test(v)) expect(k in frNeutral, k).toBe(true);
  });
  it("t() with a style: register and word set, most specific first; the default stays the game's", () => {
    expect(t("plan.undo", undefined, "fr")).toBe("Si tu changes d'avis");
    expect(t("plan.undo", undefined, "fr", undefined, { register: "impersonal" })).toBe("Pour revenir en arrière");
    expect(t("plan.undo", undefined, "en", undefined, { register: "impersonal" })).toBe("To go back");
    expect(t("rail.label", undefined, "en", undefined, { register: "impersonal" })).toBe("Quest");
    expect(t("rail.label", undefined, "en", undefined, { words: "neutral" })).toBe("Steps");
    expect(t("rail.label", undefined, "de", undefined, { words: "neutral" })).toBe("Steps");
    expect(t("signin.problem.local", undefined, "fr", undefined, { register: "impersonal", words: "neutral" })).toMatch(/serveur\. Passer plutôt/);
    expect(t("signin.problem.local", undefined, "fr", undefined, { words: "neutral" })).toMatch(/serveur\. Utilise /);
    configureStrings({ style: { register: "impersonal" } });
    expect(t("journey.error", undefined, "fr")).toBe("Le serveur n'a pas répondu. Nouvel essai possible dans un instant.");
    // A page's own words still come first.
    expect(t("plan.undo", undefined, "fr", { fr: { "plan.undo": "Autre" } })).toBe("Autre");
    configureStrings({ style: {} });
    expect(t("journey.error", undefined, "fr")).toBe("Le serveur n'a pas répondu. Réessaie dans un instant.");
  });
});
