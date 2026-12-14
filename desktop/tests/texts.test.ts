// Alta OS's page addresses nobody (decision of 8 December 2026: no "tu" or "vous" outside World, no "you" either): its
// own words (src/i18n/strings.ts), its guide (setup/journey.json) and the UI library's words in the style the app
// sets (register "impersonal", neutral words). Address words are the chart lint's (`addressWords` of Alta OS's core),
// plus "I"/"je" and French imperatives.
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import { en as libEn, t } from "@altasystem/ui-core";
import { TABLES } from "../src/i18n/strings";
import journeyFile from "../setup/journey.json";

const W = (words: string) => `(?<![\\p{L}])(${words})(?![\\p{L}])`;
const FR_MORE = new RegExp(`-toi${W("")}|-le${W("")}|(?<![\\p{L}])[Jj]'(?=\\p{L})|${W("[Jj]e|Relis|Réessaie|Réessayez|Remplis|Attends|Termine|Connecte|Utilise|Utilisez|Tape|Commence|Choisis|Choisissez|Rouvre|Ouvre|Ouvrez|Recopie|Colle|Collez|Fais|Installe|Lis|Lisez|Scanne|Filtrez")}`, "u");
const addressing = (s: { en?: string; fr?: string }) => {
  const w = addressWords(s);
  return [...w.en, ...w.fr, ...(/(?<![\p{L}])I(?![\p{L}])/u.test(s.en ?? "") ? ["I"] : []), ...((s.fr ?? "").match(FR_MORE) ?? [])];
};

/** Every { en, fr } text of a JSON value, with where it is. */
function texts(x: unknown, at = "$"): [string, { en?: string; fr?: string }][] {
  if (!x || typeof x !== "object") return [];
  if (Array.isArray(x)) return x.flatMap((v, i) => texts(v, `${at}[${i}]`));
  const o = x as Record<string, unknown>;
  if (typeof o.en === "string" || typeof o.fr === "string") return [[at, o as { en?: string; fr?: string }]];
  return Object.entries(o).flatMap(([k, v]) => texts(v, `${at}.${k}`));
}

describe("the words address nobody", () => {
  it("Alta OS's own words", () => {
    for (const k of Object.keys(TABLES.en) as (keyof typeof TABLES.en)[])
      expect(addressing({ en: TABLES.en[k], fr: TABLES.fr[k] }), k).toEqual([]);
  });
  it("the guide", () => {
    const all = texts(journeyFile);
    expect(all.length).toBeGreaterThan(20);
    // The one line the person says of themself: the name field's own label, in front of what they type.
    const said = all.filter(([, s]) => s.fr === "Je m'appelle");
    expect(said.map(([at]) => at)).toEqual(["$.beats[1].steps.value-display-name.title"]);
    for (const [at, s] of all.filter(x => !said.includes(x))) expect(addressing(s), at).toEqual([]);
  });
  it("the UI library's words, in the style the app sets", () => {
    const style = { register: "impersonal", words: "neutral" } as const;
    for (const k of Object.keys(libEn) as (keyof typeof libEn)[])
      expect(addressing({ en: t(k, undefined, "en", undefined, style), fr: t(k, undefined, "fr", undefined, style) }), k).toEqual([]);
  });
});
