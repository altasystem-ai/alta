// Small helpers of the words of System's accounts and sources: an agent's name from the document (its chart's title,
// with its space's outside the machine and the default space), and a list said as a sentence ("A, B and C").
import { userOf, type CatalogChart, type SystemDocument } from "@altasystem/ui-core";
import { textIn, type Lang } from "../i18n/strings";

/** An instance's name as the page says it. */
export function nameOf(ref: string, doc: SystemDocument | null, catalog: readonly CatalogChart[], lang: Lang): string {
  const u = userOf(ref, doc, new Map(catalog.map(c => [c.id, c.title ?? c.id] as const)));
  const own = textIn(u.title, lang) || u.chart;
  return u.spaceTitle ? `${own} (${textIn(u.spaceTitle, lang)})` : own;
}

/** "A, B and C" / "A, B et C". */
export const listIn = (lang: Lang, items: readonly string[]): string =>
  new Intl.ListFormat(lang, { style: "long", type: "conjunction" }).format(items);

/** A provider's title inside a sentence: a name keeps its capital, words ("A model on this machine") lose theirs. */
export const inSentence = (title: string): string => title.replace(/^(A|An|Un|Une) /, w => w.toLowerCase());
