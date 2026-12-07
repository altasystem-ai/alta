// What the CLI reads from this repository to check content against the real game: the root, the game
// (content/branches.json and the fragments of content/quests/), the neutral words, the universes already there.
// The SDK stays pure; this is the CLI's side.

import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Game, QuestFragment } from "../../../packages/sdk/src/index";

/** The repository root: ALTA_ROOT, else three folders above this file (tools/cli/src or tools/cli/dist). */
export function repoRoot(): string | undefined {
  const env = process.env.ALTA_ROOT;
  const guess = env ? resolve(env) : resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
  return existsSync(join(guess, "core")) && existsSync(join(guess, "content")) ? guess : undefined;
}

export const readJson = (p: string): unknown => JSON.parse(readFileSync(p, "utf8"));
export const real = (p: string) => { try { return realpathSync(p); } catch { return resolve(p); } };
export const inside = (p: string, dir: string) => { const a = real(p), b = real(dir); return a === b || a.startsWith(b + sep); };

/**
 * The charts of the build's catalog (the chart folders of modules/, agents/ and engine/, as the server offers them):
 * what a quest's `from` may name.
 */
export function repoCharts(root: string): { id: string }[] {
  const out = new Map<string, { id: string }>();
  const take = (d: string) => { try { const c = readJson(join(d, "chart.json")) as { schema?: string; id?: unknown }; if (c?.schema === "alta.chart/0.1" && typeof c.id === "string" && !out.has(c.id)) out.set(c.id, c as { id: string }); } catch { /* reported when checked */ } };
  for (const f of ["modules", "agents", "engine"]) {
    const r = join(root, f);
    if (!existsSync(r)) continue;
    if (existsSync(join(r, "chart.json"))) take(r);
    for (const n of readdirSync(r)) { const d = join(r, n); try { if (statSync(d).isDirectory() && existsSync(join(d, "chart.json"))) take(d); } catch { /* not a folder */ } }
  }
  return [...out.values()];
}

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

/** JSON files under a path (a file is itself), without dependencies, version control and build output. */
export function jsonFiles(path: string): string[] {
  const st = statSync(path, { throwIfNoEntry: false });
  if (!st) return [];
  if (st.isFile()) return [path];
  const out: string[] = [];
  for (const name of readdirSync(path).sort()) {
    // Left out of a folder walk: dependencies, builds, hidden files, and "_" folders (universes/_kit, examples/_wanted:
    // not content, or content kept invalid on purpose). Named explicitly, they are checked.
    if (name === "node_modules" || name === "dist" || name.startsWith(".")) continue;
    const p = join(path, name);
    const s = statSync(p, { throwIfNoEntry: false });
    if (s?.isDirectory()) { if (!name.startsWith("_")) out.push(...jsonFiles(p)); }
    else if (s?.isFile() && name.endsWith(".json")) out.push(p);
  }
  return out;
}
