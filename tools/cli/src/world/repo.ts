// What `alta lint` and `alta world dev` read from this repository to check Alta World's content against the real
// game: the game (content/branches.json and the fragments of content/quests/), the neutral words, the universes
// already there.

import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Game, QuestFragment } from "../../../../packages/sdk/src/world/index";
import { readJson, real } from "../repo";

/** The repository's game and its fragments, leaving out the files given (they are the ones being checked). */
export function repoGame(root: string, leaveOut: Set<string> = new Set()): { game?: Game; fragments: QuestFragment[] } {
  const g = join(root, "content", "branches.json");
  if (!existsSync(g)) return { fragments: [] };
  const dir = join(root, "content", "quests");
  const fragments: QuestFragment[] = [];
  if (existsSync(dir)) for (const f of readdirSync(dir).filter((x: string) => x.endsWith(".json")).sort()) {
    const p = join(dir, f);
    if (leaveOut.has(real(p))) continue;
    try { const j = readJson(p) as QuestFragment; if (j?.schema === "alta.quests/0.2" || j?.schema === "alta.quests/0.3") fragments.push(j); } catch { /* reported when checked */ }
  }
  return { game: readJson(g) as Game, fragments };
}

let neutralCache: { root: string; words: Set<string> } | undefined;
/** Every word of the neutral layers, by the build's own script (scripts/neutral-words.mjs). */
export async function neutralWords(root: string): Promise<Set<string> | undefined> {
  if (neutralCache?.root === root) return neutralCache.words;
  const script = join(root, "scripts", "neutral-words.mjs");
  if (!existsSync(script)) return undefined;
  const m = await import(pathToFileURL(script).href);
  neutralCache = { root, words: new Set(m.neutralWords(root) as string[]) };
  return neutralCache.words;
}

/** Ids and names of the universes of the repository (a pack must not take one). */
export function universeNames(root: string): string[] {
  const dir = join(root, "universes");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((d: string) => !d.startsWith("_") && existsSync(join(dir, d, "universe.json"))).flatMap((d: string) => {
    try { const m = readJson(join(dir, d, "universe.json")) as { id?: string; name?: string }; return [m.id, m.name].filter((x): x is string => !!x); } catch { return [d]; }
  });
}

