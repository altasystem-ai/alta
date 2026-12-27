// What a step says to people (alta-flow-0.1 §5.3): its note, and why it failed or refused. In English and in French
// ({ en, fr }), or one string for words that are the same in both: a name, a path, what a program or a service answered.
// Pure: no disk, no clock, no network.

export type Said = string | { en: string; fr: string };

const isWords = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

/** What was said, read from an answer: one string, or both languages; undefined for anything else. */
export function readSaid(v: unknown): Said | undefined {
  if (isWords(v)) return v;
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  const { en, fr } = v as { en?: unknown; fr?: unknown };
  return isWords(en) && isWords(fr) ? { en, fr } : undefined;
}

/** Said in a language: French when it is asked for, English for every other. */
export const saidIn = (said: Said, lang: string): string => (typeof said === "string" ? said : lang.startsWith("fr") ? said.fr : said.en);

/** Said in English: what an agent, an event and a log read. */
export const saidEn = (said: Said): string => saidIn(said, "en");

/** The same change made to each language ("<step>: <why>"). One string stays one, when the change is the same in both. */
export function mapSaid(said: Said, change: (words: string, lang: "en" | "fr") => string): Said {
  const en = change(saidIn(said, "en"), "en"), fr = change(saidIn(said, "fr"), "fr");
  return en === fr ? en : { en, fr };
}

/** Said in `max` characters at most, in each language. */
export const cutSaid = (said: Said, max: number): Said => mapSaid(said, w => w.slice(0, max));
