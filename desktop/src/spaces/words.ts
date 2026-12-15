// The words of one part of the pages of spaces, in English and French with the same keys (the impersonal register:
// nobody is addressed, French instructions in the infinitive). Each part keeps its own file of words (strings.ts,
// strings-knowledge.ts, strings-decisions.ts, strings-threads.ts, strings-instance.ts, strings-add.ts), each made
// with `wordsOf`, so that parts written apart never edit one another's words. desktop/tests/spaces.test.ts checks
// every file: the same keys in both languages, and words that address nobody.
import type { Lang } from "../i18n/strings";

export interface Words<K extends string> {
  /** The words of a key in a language, `{name}` replaced by `vars.name`. */
  (lang: Lang, key: K, vars?: Record<string, string | number>): string;
  /** The tables, for the tests. */
  readonly tables: Record<Lang, Record<K, string>>;
}

export function wordsOf<K extends string>(en: Record<K, string>, fr: Record<K, string>): Words<K> {
  const tables = { en, fr } as Record<Lang, Record<K, string>>;
  const w = (lang: Lang, key: K, vars: Record<string, string | number> = {}) =>
    (tables[lang][key] ?? en[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
  return Object.assign(w, { tables });
}
