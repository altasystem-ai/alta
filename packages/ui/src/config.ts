// What a page gives every element at once (docs/ui/DESIGN.md §3.4): the client of its server, the language, the
// machine it runs on, word overrides, classes per part, the host app's translator. An element reads its own value
// first, then the nearest <alta-provider>, then this.
import { configureStrings, type HostT, type Register, type StringTables, type WordSet } from "../../ui-core/src/index";
import type { AltaClient } from "../../ui-core/src/client";
import type { Host } from "../../../core/platform/platform";

/** Classes per component and part: `{ "plan-card": { root: "border", action: "bg-black text-white" } }`. */
export type ClassMap = Partial<Record<string, Partial<Record<string, string>>>>;

export interface PageConfig {
  client?: AltaClient;
  lang?: string;
  host?: Host;
  strings?: StringTables;
  classes?: ClassMap;
  t?: HostT | null;
  /** "formal": French says "vous" (default "informal": "tu", the game's). */
  register?: Register;
  /** "neutral": no quest, world or game in the shipped words (default "game"). */
  words?: WordSet;
}

let page: PageConfig = {};

/** Sets the page-wide defaults. Fields not given keep their value. */
export function configure(c: PageConfig) {
  page = { ...page, ...c };
  if (c.strings || c.t !== undefined) configureStrings({ strings: c.strings, t: c.t });
  if (c.register !== undefined || c.words !== undefined) configureStrings({ style: { register: page.register, words: page.words } });
  document.dispatchEvent(new CustomEvent("alta-configure"));
}
export const pageConfig = (): Readonly<PageConfig> => page;
