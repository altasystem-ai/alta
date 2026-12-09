// Words, not ids (RFC 0004 §7): the standard sentence of every check type, the words of the statuses and reasons, in
// English and French (content/copy/<lang>/system.json), and the title of a proof (core/system/titles.ts).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CHECK_TYPES } from "../packages/sdk/src/steps";
import { CHECK_TYPE_IDS } from "../core/steps/checks";
import { CONDITION_REASONS } from "../core/charts/conditions";
import { HEALTH_STATUSES, SYNC_REASONS, SYNC_STATUSES, SYSTEM_REASONS } from "../core/system/document";
// The game's check types bring their own sentences when the game registers them (core/world/checks.ts).
import { WORLD_CHECK_INFO } from "../packages/sdk/src/world/checks";
import { WORLD_CHECK_TYPE_IDS } from "../core/world/checks";
import { CHECK_SENTENCES, sentencesOf, checkSentence, checkSentenceKey, checkVariant, proofTitle, reasonKey, reasonWords, statusWords } from "../core/system/titles";

const json = (lang: string, f: string) => JSON.parse(readFileSync(join(import.meta.dirname, "..", "content", "copy", lang, f), "utf8")) as Record<string, string>;
const copy = { en: json("en", "system.json"), fr: json("fr", "system.json") };
const withConditions = { en: { ...copy.en, ...json("en", "conditions.json") }, fr: { ...copy.fr, ...json("fr", "conditions.json") } };

describe("the words of alta.system/1", () => {
  it("English and French have the same keys, none empty", () => {
    expect(Object.keys(copy.fr).sort()).toEqual(Object.keys(copy.en).sort());
    for (const lang of ["en", "fr"] as const) for (const [k, v] of Object.entries(copy[lang])) expect(v.trim(), `${lang} ${k}`).not.toBe("");
  });

  it("every check type of the catalogue has a sentence, in each of its variants, in both languages", () => {
    const types = new Set<string>([...CHECK_TYPE_IDS, ...WORLD_CHECK_TYPE_IDS, ...CHECK_TYPES.map(c => c.type)]);
    expect(Object.keys(CHECK_SENTENCES).sort()).toEqual([...CHECK_TYPE_IDS].sort());
    for (const t of types) {
      expect(sentencesOf(t), t).toBeDefined();
      for (const v of sentencesOf(t)!) for (const lang of ["en", "fr"] as const) expect(copy[lang][checkSentenceKey(t, v)], `${lang} ${checkSentenceKey(t, v)}`).toBeTruthy();
    }
    // No sentence for a type the standard does not have.
    const keys = Object.keys(copy.en).filter(k => k.startsWith("system.check."));
    const known = new Set([...types].flatMap(t => sentencesOf(t)!.map(v => checkSentenceKey(t, v))));
    expect(keys.filter(k => !known.has(k))).toEqual([]);
  });

  it("each example of the catalogue gets a whole sentence, its fields filled in", () => {
    for (const c of [...CHECK_TYPES, ...WORLD_CHECK_INFO]) {
      expect(sentencesOf(c.type)).toContain(checkVariant(c.example as any));
      const t = checkSentence(c.example as any, copy);
      expect(t, c.type).toBeDefined();
      expect(`${t!.en} ${t!.fr}`, c.type).not.toMatch(/[{}]/);
    }
  });

  it("the sentence says what the optional fields add", () => {
    expect(checkSentence({ type: "automation", key: "morning-brief", ranWithinHours: 80 }, copy)).toEqual({ en: "The automation morning-brief ran in the last 80 h", fr: "L'automatisation morning-brief a tourné dans les dernières 80 h" });
    expect(checkSentence({ type: "automation", key: "a", enabled: false }, copy)?.en).toBe("The automation a is off");
    expect(checkSentence({ type: "world", kind: "automation", state: ["running", "idle"], max: 3 }, copy)?.en).toBe("Between 1 and 3 automation in state running, idle");
    expect(checkSentence({ type: "backup", maxAgeHours: 26, restoreTested: true }, copy)?.en).toBe("A backup younger than 26 h exists and its restore test passed");
    expect(checkSentence({ type: "runtime", id: "hermes", state: "alive" }, copy)?.en).toBe("The runtime hermes answers");
    // The value a setting must have is never said.
    expect(checkSentence({ type: "config", path: "talk.provider", equals: "secret-ish" }, copy)?.en).not.toContain("secret-ish");
  });

  it("no half sentence: a missing field or an unknown type gives nothing", () => {
    expect(checkSentence({ type: "file" }, copy)).toBeUndefined();
    expect(checkSentence({ type: "nope", id: "x" }, copy)).toBeUndefined();
    expect(checkSentence(null, copy)).toBeUndefined();
  });

  it("a proof's own title comes first, else the sentence of its check", () => {
    const check = { type: "skill", name: "weather" };
    expect(proofTitle({ title: { en: "Weather is there", fr: "La météo est là" }, check }, copy)).toEqual({ en: "Weather is there", fr: "La météo est là" });
    expect(proofTitle({ title: { en: "Only English" }, check }, copy)).toEqual({ en: "The skill weather is installed", fr: "La compétence weather est installée" });
    expect(proofTitle({ check }, copy)?.fr).toBe("La compétence weather est installée");
    expect(proofTitle({}, copy)).toBeUndefined();
  });

  it("every status and every reason has its words", () => {
    for (const s of SYNC_STATUSES) expect(statusWords("sync", s, copy).en).not.toMatch(/^system\./);
    for (const s of HEALTH_STATUSES) expect(statusWords("health", s, copy).fr).not.toMatch(/^system\./);
    for (const r of SYSTEM_REASONS) {
      const w = reasonWords(r, withConditions);
      expect(w.en, r).not.toBe(reasonKey(r));
      expect(w.fr, r).not.toBe(reasonKey(r));
    }
    for (const r of SYNC_REASONS) expect(reasonKey(r)).toBe(`system.reason.${r}`);
    for (const r of CONDITION_REASONS) expect(reasonKey(r)).toBe(`condition.reason.${r}`);
  });

  it("the texts address nobody", () => {
    for (const v of Object.values(copy.en)) expect(v).not.toMatch(/\b(you|your)\b/i);
    for (const v of Object.values(copy.fr)) expect(v).not.toMatch(/\b(tu|te|toi|ton|ta|tes|vous|votre|vos)\b/i);
  });
});
