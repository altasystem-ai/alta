// Words by key, in a language, with the overrides of a page or of one element (docs/ui/DESIGN.md §6.2).
// Order: the element's overrides, the page's overrides (`configureStrings`), the game's own T() when plugged in
// (`configureStrings({ t })`), the shipped language, then English. A key missing in every table is said once in the
// console and shown as the key itself, so nothing is ever blank.
import { en, type StringKey } from "./en";
import { fr } from "./fr";

export { en, fr, type StringKey };
export type Strings = Partial<Record<string, string>>;
export type StringTables = Partial<Record<string, Strings>>;
/** A translator the host app plugs in: returns a sentence, or undefined to let the library decide. */
export type HostT = (key: string, vars: Record<string, string | number> | undefined, lang: string) => string | undefined;

export const LANGS: Readonly<Record<string, Readonly<Record<string, string>>>> = { en, fr };

let page: StringTables = {};
let hostT: HostT | undefined;
const reported = new Set<string>();

/** Page-wide overrides, by language, and the host app's translator. Called again, it replaces what it was given. */
export function configureStrings(o: { strings?: StringTables; t?: HostT | null }) {
  if (o.strings) page = o.strings;
  if (o.t !== undefined) hostT = o.t ?? undefined;
}

/** `{name}` replaced by its value; an unknown name stays as written. */
export function fill(s: string, vars?: Record<string, string | number>): string {
  if (!vars) return s;
  return s.replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
}

/** The base language of a tag ("fr-CA" → "fr"). */
export const baseLang = (lang: string | undefined | null) => (lang || "en").toLowerCase().split(/[-_]/)[0];

/** The sentence of a key in a language. */
export function t(key: StringKey | string, vars?: Record<string, string | number>, lang = "en", own?: StringTables): string {
  const l = baseLang(lang);
  const pick = (tables: StringTables | undefined) => tables?.[l]?.[key] ?? tables?.[lang]?.[key];
  const s = pick(own) ?? pick(page) ?? hostT?.(key, vars, l) ?? LANGS[l]?.[key] ?? en[key as StringKey];
  if (s === undefined) {
    if (!reported.has(key)) { reported.add(key); console.warn(`alta-ui: no words for "${key}"`); }
    return key;
  }
  return fill(s, vars);
}

/** Whether a key exists in the shipped English table. */
export const hasKey = (key: string): key is StringKey => key in en;
