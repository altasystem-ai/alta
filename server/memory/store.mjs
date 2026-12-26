// The memory a chart of a space keeps for its owner (alta-memory-0.1, RFC 0082): `memory/memory.json` in the folder of
// the chart's instance, written by the scripts of its flows. This file finds the chart (one installed in the space
// whose chart.json declares `extensions["alta.os"].memory`), reads its document and gives it in two parts. It writes
// nothing and runs nothing. The document is read only when it is a regular file reached through no link, within the
// size limit, and passes `checkMemory`; it is kept parsed until the file changes.
//
//   createMemory(deps)     the store over what the server lends it: tests give their own; index.mjs wires the real ones
//     index(space)         { state: "none", offers } | { state: "empty" | "ready" | "broken", chart, title, flows, … }
//     page(space, id)      one page whole, or null
//     moments(space, a, b) the moments of the months a to b, or []
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { core } from "../lib/core.mjs";

const M = await core("memory/memory.ts");
const { isSpaceId } = await core("spaces/space-id.ts");

/**
 * @param {{
 *   chartsOf: (space: string) => { chart: string, title: unknown, memory: { import: string, follow?: string, ask?: string[] } }[],
 *   offersOf: (space: string) => { chart: string, title: unknown }[],
 *   instanceOf: (space: string, chart: string) => string,
 * }} deps `chartsOf`: the installed charts of the space that keep a memory; `offersOf`: those of the catalog that would.
 */
export function createMemory({ chartsOf, offersOf, instanceOf }) {
  const kept = new Map();

  /** The document of an instance: `{ doc, index }`, `{ problems }` when it does not pass, or null when there is none. */
  function read(dir) {
    const file = join(dir, M.MEMORY_FILE);
    let st;
    try {
      st = lstatSync(file);
      if (!st.isFile() || realpathSync(dirname(file)) !== join(realpathSync(dir), dirname(M.MEMORY_FILE))) return null;
    } catch { return null; }
    if (st.size > M.MAX_MEMORY_BYTES) return { problems: [`the document is larger than ${M.MAX_MEMORY_BYTES} bytes`] };
    const mark = `${st.ino} ${st.size} ${st.mtimeMs}`, was = kept.get(file);
    if (was?.mark === mark) return was.got;
    let got;
    try {
      const doc = JSON.parse(readFileSync(file, "utf8")), problems = M.checkMemory(doc);
      got = problems.length ? { problems } : { doc, index: M.memoryIndex(doc) };
    } catch { got = { problems: ["memory: not JSON (memory.schema)"] }; }
    kept.set(file, { mark, got });
    return got;
  }
  const docOf = space => { const at = chartOf(space); return at ? read(instanceOf(space, at.chart))?.doc : undefined; };
  const chartOf = space => (isSpaceId(space) ? chartsOf(space)[0] : undefined);

  return {
    index(space) {
      const at = chartOf(space);
      if (!at) return { state: "none", offers: isSpaceId(space) ? offersOf(space) : [] };
      const got = read(instanceOf(space, at.chart)), head = { chart: at.chart, title: at.title, flows: at.memory };
      if (got?.problems) return { state: "broken", ...head, problems: got.problems.slice(0, 5) };
      return { state: got?.index.pages.length ? "ready" : "empty", ...head, ...(got ? got.index : {}) };
    },
    page: (space, id) => { const doc = docOf(space); return (doc && M.memoryPage(doc, id)) ?? null; },
    moments: (space, from, to) => { const doc = docOf(space); return doc ? M.memoryMoments(doc, from, to) : []; },
  };
}
