// The memory a chart of a space keeps for its owner (alta-memory-0.2), over the owner's server: every page of it
// without its path (what a graph and a timeline draw), one page whole, the moments of some months.
//
//   GET /api/memory?space=…                      none (with the charts that would keep one), empty, ready or broken
//   GET /api/memory/page?space=…&id=…            one page with its path, each moment with its source
//   GET /api/memory/moments?space=…&from=…&to=…  the moments of the months from … to …
//
//   memorySource({ token })   the owner's server; memoryDemo() (testing/) without one.
import type { MemoryFollowed, MemoryIndex, MemoryIndexPage, MemoryKind, MemoryLine, MemoryPageWhole, MemoryQuestion, MemorySource as MemorySourceOf, MemorySourceText, MemoryWhose } from "../../../../core/memory/memory";
import { callerOver, fetchTransport, type ClientOptions, type Transport } from "../client";
import type { Text } from "../model";

export type { MemoryFollowed, MemoryIndex, MemoryIndexPage, MemoryKind, MemoryLine, MemoryPageWhole, MemoryQuestion, MemorySourceOf, MemorySourceText, MemoryWhose };

/** The flows of the chart the page starts, by what they do (alta-os-extension-0.1 §1a). */
export interface MemoryFlows { import: string; follow?: string; ask?: string[]; /** Keeps a sentence the owner adds to a page. */ note?: string; /** Applies what the owner decides of a line of a page. */ settle?: string }
type Kept = { chart: string; title: Text; flows: MemoryFlows };
/** What GET /api/memory answers. `empty`: the chart is there and has no page yet (the index, when it wrote one, says how far the reading is). */
export type MemoryView =
  | { state: "none"; offers: { chart: string; title: Text }[] }
  | ({ state: "broken"; problems: string[] } & Kept)
  | ({ state: "empty" } & Kept & Partial<MemoryIndex>)
  | ({ state: "ready" } & Kept & MemoryIndex);

export interface MemorySource {
  index(space: string): Promise<MemoryView>;
  page(space: string, id: string): Promise<MemoryPageWhole>;
  /** What a source says (one whose `text` is true). */
  source(space: string, id: string): Promise<MemorySourceText>;
  moments(space: string, from: string, to: string): Promise<MemoryLine[]>;
  mode(): "live" | "demo";
}

export function memorySource(o: ClientOptions = {}): MemorySource {
  const token = () => (typeof o.token === "function" ? o.token() : o.token) ?? "";
  return memorySourceOver(fetchTransport(o), { token });
}
/** The same over any transport. A refusal is an AltaError: the server's `error` as written. */
export function memorySourceOver(transport: Transport, o: { token?: () => string } = {}): MemorySource {
  const call = callerOver(transport, o), e = encodeURIComponent;
  return {
    index: space => call<MemoryView>("GET", `/api/memory?space=${e(space)}`),
    page: (space, id) => call<{ page: MemoryPageWhole }>("GET", `/api/memory/page?space=${e(space)}&id=${e(id)}`).then(r => r.page),
    source: (space, id) => call<{ source: MemorySourceText }>("GET", `/api/memory/source?space=${e(space)}&id=${e(id)}`).then(r => r.source),
    moments: (space, from, to) => call<{ moments: MemoryLine[] }>("GET", `/api/memory/moments?space=${e(space)}&from=${e(from)}&to=${e(to)}`).then(r => r.moments),
    mode: () => "live",
  };
}
