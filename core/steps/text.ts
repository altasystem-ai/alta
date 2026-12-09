// The words of a step, a check or a chart, in the reader's language. A text is an object by language ({ en, fr }),
// read in English when the reader's language is missing. The base of every other file of core/steps/.

export type Lang = "en" | "fr";
export type Text = Partial<Record<Lang, string>> | null | undefined;

/** A text in the reader's language, English when that language is missing, empty when there is none. */
export const t = (x: Text, lang: Lang): string => (x && (x[lang] ?? x.en)) || "";
