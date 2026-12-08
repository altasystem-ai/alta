// Words by key, in a language, with the overrides of a page or of one element (docs/ui/DESIGN.md §6.2).
// Order: the element's overrides, the page's overrides (`configureStrings`), the game's own T() when plugged in
// (`configureStrings({ t })`), the shipped language, then English. A key missing in every table is said once in the
// console and shown as the key itself, so nothing is ever blank. A style picks the register (impersonal: addresses nobody) and the
// word set (neutral words outside the game) of the shipped words (./variants.ts).
import { en, type StringKey } from "./en";
import { fr } from "./fr";
import { variantChain, type WordStyle } from "./variants";

export { en, fr, type StringKey };
export { REGISTERS, VARIANTS, WORD_SETS, enImpersonal, enNeutral, frImpersonal, frImpersonalNeutral, frNeutral, variantChain } from "./variants";
export type { Register, WordSet, WordStyle } from "./variants";
export type Strings = Partial<Record<string, string>>;
export type StringTables = Partial<Record<string, Strings>>;
/** A translator the host app plugs in: returns a sentence, or undefined to let the library decide. */
export type HostT = (key: string, vars: Record<string, string | number> | undefined, lang: string) => string | undefined;

export const LANGS: Readonly<Record<string, Readonly<Record<string, string>>>> = { en, fr };

let page: StringTables = {};
let hostT: HostT | undefined;
let pageStyle: WordStyle = {};
const reported = new Set<string>();

/**
 * Page-wide overrides, by language, the host app's translator, and the style of the shipped words (`register`:
 * "impersonal" addresses nobody, no "you", "tu" or "vous"; `words`: "neutral" never names a quest, a world or the game). Called again, it
 * replaces what it was given.
 */
export function configureStrings(o: { strings?: StringTables; t?: HostT | null; style?: WordStyle }) {
  if (o.strings) page = o.strings;
  if (o.t !== undefined) hostT = o.t ?? undefined;
  if (o.style) pageStyle = { ...o.style };
}
/** The page's style of the shipped words. */
export const stringStyle = (): Readonly<WordStyle> => pageStyle;

/** `{name}` replaced by its value; an unknown name stays as written. */
export function fill(s: string, vars?: Record<string, string | number>): string {
  if (!vars) return s;
  return s.replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
}

/** The base language of a tag ("fr-CA" → "fr"). */
export const baseLang = (lang: string | undefined | null) => (lang || "en").toLowerCase().split(/[-_]/)[0];

/** The sentence of a key in a language, in a style (default: the page's, see configureStrings). */
export function t(key: StringKey | string, vars?: Record<string, string | number>, lang = "en", own?: StringTables, style?: WordStyle): string {
  const l = baseLang(lang);
  const pick = (tables: StringTables | undefined) => tables?.[l]?.[key] ?? tables?.[lang]?.[key];
  const st = { ...pageStyle, ...(style ?? {}) };
  const shipped = (lg: string) => {
    for (const tb of variantChain(lg, st)) { const v = (tb as Record<string, string | undefined>)[key]; if (v !== undefined) return v; }
    return LANGS[lg]?.[key];
  };
  const s = pick(own) ?? pick(page) ?? hostT?.(key, vars, l) ?? shipped(l) ?? shipped("en") ?? en[key as StringKey];
  if (s === undefined) {
    if (!reported.has(key)) { reported.add(key); console.warn(`alta-ui: no words for "${key}"`); }
    return key;
  }
  return fill(s, vars);
}

/** Whether a key exists in the shipped English table. */
export const hasKey = (key: string): key is StringKey => key in en;
