// Shared by the quest sources (lot Q2): texts given by the caller, slugs that the save accepts, the window an
// incident stays visible after it was solved. Pure: no DOM, no clock of its own, no file.

import type { Act, Branch, Save, Text } from "../standard";
import { INCIDENT_MERGE_MS } from "../standard";

/** Texts of a source, by key, in every language (the client reads them from content/copy/<lang>/generated.json). */
export type Say = (key: string, vars?: Record<string, string>) => Text;

/** A `Say` over copy tables: `{name}` is filled with vars; a key missing in a language falls back to English. */
export function sayFrom(copy: Partial<Record<"en" | "fr", Record<string, string>>>): Say {
  const fill = (s: string, vars: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
  return (key, vars = {}) => {
    const en = copy.en?.[key] ?? key;
    return { en: fill(en, vars), fr: fill(copy.fr?.[key] ?? en, vars) };
  };
}

/** The text of `key.variant` when the copy has it, the text of `key` otherwise. */
export function sayOwn(say: Say, key: string, variant: string, vars?: Record<string, string>) {
  const own = say(`${key}.${variant}`, vars);
  return own?.en && own.en !== `${key}.${variant}` ? own : say(key, vars);
}

/** The same text in every language (a name read on the machine is never translated). */
export const same = (s: string): Text => ({ en: s, fr: s });

/** A part of a uid: lower case, digits and dashes, at most 60 characters (the bounds of server/save.mjs). */
export function slug(id: string): string {
  const s = id.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return s || "x";
}

/** An incident solved less than 24 h ago stays visible (done); a relapse in that time is the same incident. */
export function recentlySolved(save: Save, id: string, now: number): boolean {
  const inc = save.incidents?.[id];
  return !!inc?.doneAt && now - Date.parse(inc.doneAt) <= INCIDENT_MERGE_MS;
}
/** An incident still open in the save. */
export const stillOpen = (save: Save, id: string): boolean => !!save.incidents?.[id] && !save.incidents[id].doneAt;

/** A generated branch: reserved id, one act, no skills; null when it has no quest. */
export function generatedBranch(id: string, title: Text, act: Text, quests: Branch["quests"]): Branch | null {
  if (!quests.length) return null;
  const acts: Act[] = [{ id: 1, title: act }];
  return { id, version: "1", generated: true, title, acts, skills: [], quests };
}
