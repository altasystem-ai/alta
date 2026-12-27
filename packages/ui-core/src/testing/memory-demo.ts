// The memory without a server (the static demo, the tests): the example space's invented one, from the same file a
// server started with --demo answers from (content/demo/memory.demo.json), and its French twin. Each is read when it
// is first asked for. Nothing talks to a server.
import { memoryIndex, memoryMoments, memoryPage, memorySaid, type Memory } from "../../../../core/memory/memory";
import { AltaError } from "../client";
import type { MemoryFlows, MemorySource } from "../flows/memory";
import type { Text } from "../model";

interface Demo { space: string; chart: string; title: Text; flows: MemoryFlows; memory: Memory; says: Record<string, string> }
const FILES = {
  en: () => import("../../../../content/demo/memory.demo.json"),
  fr: () => import("../../../../content/demo/memory.fr.demo.json"),
};

export function memoryDemo(lang: "en" | "fr" = "en"): MemorySource {
  let file: Promise<Demo> | undefined;
  const read = () => (file ??= FILES[lang]().then(m => m.default as unknown as Demo));
  return {
    index: async space => {
      const { chart, title, flows, memory, space: own } = await read();
      return space === own ? { state: "ready", chart, title, flows, ...memoryIndex(memory) } : { state: "none", offers: [{ chart, title }] };
    },
    page: async (space, id) => {
      const { memory, space: own } = await read(), page = space === own ? memoryPage(memory, id) : undefined;
      if (!page) throw new AltaError(404, "not found");
      return page;
    },
    source: async (space, id) => {
      const { memory, says, space: own } = await read(), source = space === own ? memorySaid(memory, says, id) : undefined;
      if (!source) throw new AltaError(404, "not found");
      return source;
    },
    moments: async (space, from, to) => { const { memory, space: own } = await read(); return space === own ? memoryMoments(memory, from, to) : []; },
    mode: () => "demo",
  };
}
