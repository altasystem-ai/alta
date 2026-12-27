// What the graph, the timeline and the lists of the page Memory share: the colour of each kind, the months counted as
// numbers, what a filter and a search leave.
import type { MemoryIndexPage, MemoryKind } from "@altasystem/ui-core";

/** The kinds in the order they are shown, each with its light. */
export const KINDS: readonly { kind: MemoryKind; color: string }[] = [
  { kind: "idea", color: "#9d8cff" }, { kind: "project", color: "#ffb454" }, { kind: "person", color: "#ff6fa3" }, { kind: "experience", color: "#3fe0d0" }, { kind: "book", color: "#8be37a" },
];
export const colorOf = (kind: MemoryKind): string => KINDS.find(k => k.kind === kind)!.color;

/** `2024-03` as a number of months, and back. */
export const monthNumber = (m: string): number => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1;
export const monthText = (n: number): string => `${String(Math.floor(n / 12)).padStart(4, "0")}-${String(n % 12 + 1).padStart(2, "0")}`;

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** The pages a search finds, those whose title holds the words first; undefined for an empty search. */
export function searched(pages: readonly MemoryIndexPage[], query: string): MemoryIndexPage[] | undefined {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return undefined;
  const has = (s: string) => { const p = plain(s); return words.every(w => p.includes(w)); };
  const named = pages.filter(p => has(p.title));
  return [...named, ...pages.filter(p => !named.includes(p) && has(`${p.title} ${p.about ?? ""}`))];
}

export interface Quarter { first: number; year: number; quarter: number }
/** Every quarter from the first moment of the pages to the last one. */
export function quartersOf(pages: readonly MemoryIndexPage[]): Quarter[] {
  const all = pages.flatMap(p => [monthNumber(p.first), monthNumber(p.last)]);
  if (!all.length) return [];
  const out: Quarter[] = [];
  for (let q = Math.floor(Math.min(...all) / 3); q <= Math.floor(Math.max(...all) / 3); q++) out.push({ first: q * 3, year: Math.floor(q / 4), quarter: q % 4 });
  return out;
}
/** How many moments of a page fall in each quarter, by the quarter's first month. */
export function byQuarter(p: MemoryIndexPage): Map<number, number> {
  const out = new Map<number, number>();
  for (const [m, n] of p.months) { const q = Math.floor(monthNumber(m) / 3) * 3; out.set(q, (out.get(q) ?? 0) + n); }
  return out;
}
/** The pages linked to one, the strongest link first. */
export function linkedTo(id: string, pages: readonly MemoryIndexPage[], links: readonly [string, string, number][]): { page: MemoryIndexPage; weight: number }[] {
  const at = new Map(pages.map(p => [p.id, p]));
  return links.flatMap(([a, b, weight]) => { const page = a === id ? at.get(b) : b === id ? at.get(a) : undefined; return page ? [{ page, weight }] : []; }).sort((a, b) => b.weight - a.weight);
}
