// The memory of this server's spaces (server/memory/store.mjs), over the charts installed on this machine; with
// `--demo`, the example space's invented memory (content/demo/memory.demo.json), and nothing of the machine is read.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DEMO } from "../lib/args.mjs";
import { core } from "../lib/core.mjs";
import { HOME, ROOT } from "../lib/paths.mjs";
import { createMemory, folderIn } from "./store.mjs";

const M = await core("memory/memory.ts");
export const DEMO_MEMORY = join(ROOT, "content/demo/memory.demo.json");

/** The demo's memory: the example's document in the example's space, no memory and one chart that keeps one elsewhere. */
export function demoMemory(file = DEMO_MEMORY) {
  const { space, chart, title, flows, memory, says } = JSON.parse(readFileSync(file, "utf8"));
  const index = M.memoryIndex(memory);
  return {
    index: s => (s === space ? { state: "ready", chart, title, flows, ...index } : { state: "none", offers: [{ chart, title }] }),
    page: (s, id) => (s === space && M.memoryPage(memory, id)) || null,
    source: (s, id) => (s === space && M.memorySaid(memory, says, id)) || null,
    moments: (s, from, to) => (s === space ? M.memoryMoments(memory, from, to) : []),
  };
}

async function real() {
  const { instances, release } = await import("../lib/charts.mjs");
  const { releaseChart } = await import("../lib/release-folder.mjs");
  const { catalogPlaces } = await import("../lib/catalog.mjs");
  const { readChart } = await import("../lib/chart-file.mjs");
  const { spaceHome } = await import("../spaces/paths.mjs");
  const { bin } = await import("../lib/bins.mjs");
  const { run } = await import("../checks/run.mjs");
  const { osMemoryOf } = await core("os/extension.ts");
  const rowOf = c => { const memory = osMemoryOf(c); return memory ? [{ chart: c.id, title: c.title, memory }] : []; };
  return createMemory({
    chartsOf: space => instances(HOME).filter(x => x.scope === space).flatMap(x => rowOf(releaseChart(release(x.id, space)))),
    offersOf: () => [...catalogPlaces().values()].filter(p => !p.off).flatMap(p => rowOf(readChart(p.folder))).map(({ chart, title }) => ({ chart, title })),
    instanceOf: (space, chart) => join(spaceHome(space, HOME), "charts", chart),
    folderOf: async source => {
      const program = bin("gbrain");
      if (!program.includes("/")) throw new Error("is not installed on this machine");
      const r = await run(program, ["sources", "list", "--json"], 20_000);
      if (!r.ok) throw new Error("does not answer");
      return folderIn(r.out.slice(r.out.indexOf("{")), source);
    },
  });
}

let store;
/** The memory of this server: the demo's with `--demo`, else the machine's. Nothing is read until a route asks. */
export const memory = async () => (store ??= DEMO ? demoMemory() : await real());
