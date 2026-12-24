// The agents and the skills of a machine closest to what its owner says (docs/standards/alta-agent-draft-0.1.md §3). A
// catalog may hold hundreds of them: an agent is told a few, never all of it. Words are compared without accents nor
// endings, and a word that many entries share counts for little. Pure.

export interface Entry { id: string; title?: string; summary: string; /** The same in the other languages: compared, never told. */ also?: string }

/** The words of a text by what they begin with: "spirituel" and "spiritual" are the same one here. */
const roots = (text: string): string[] =>
  (text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(w => w.length > 2 || /\p{Script=Han}/u.test(w)).map(w => w.slice(0, 5));

/** The entries that share words with `words`, the closest first; [] when none does. A name counts more than a summary. */
export function closest<T extends Entry>(entries: readonly T[], words: string, max: number): T[] {
  const asked = new Set(roots(words));
  if (!asked.size) return [];
  const read = entries.map(e => ({ e, name: new Set(roots(`${e.id} ${e.title ?? ""}`)), all: new Set(roots(`${e.id} ${e.title ?? ""} ${e.summary} ${e.also ?? ""}`)) }));
  const shared = new Map<string, number>();
  for (const r of read) for (const w of r.all) if (asked.has(w)) shared.set(w, (shared.get(w) ?? 0) + 1);
  const worth = (w: string) => Math.log(1 + entries.length / shared.get(w)!);
  return read.map(r => ({ e: r.e, score: [...r.all].filter(w => asked.has(w)).reduce((n, w) => n + worth(w) * (r.name.has(w) ? 3 : 1), 0) }))
    .filter(r => r.score > 0).sort((a, b) => b.score - a.score).slice(0, max).map(r => r.e);
}
